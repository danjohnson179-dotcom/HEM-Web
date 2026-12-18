"use strict";
const $ = id => document.getElementById(id);
const DAY = 86400000;
const iso = d => d.toISOString().slice(0,10);
const today = () => iso(new Date());
const date = s => new Date(s+"T00:00:00Z");
const add = (s,n) => iso(new Date(date(s).getTime()+n*DAY));
const between = (a,b) => Math.round((date(b)-date(a))/DAY);
const normals = [4,4,6,8,11,14,16,16,13,10,7,4];
const normal = s => normals[date(s).getUTCMonth()];
const num = (n,d=1) => Number(n).toLocaleString("en-GB",{maximumFractionDigits:d});
const money = n => n.toLocaleString("en-GB",{style:"currency",currency:"GBP"});
function node(tag,cls,text) {
  const n=document.createElement(tag);
  if(cls) n.className=cls;
  if(text!==undefined) n.textContent=text;
  return n;
}
let selected=null, profile=null, gridRequest=0, run=0;
const form=$("profileForm");
const numeric=["electricRate","electricStanding","gasRate","gasStanding","area","thermostat","hours","electricUse","gasUse"];
function screen(id) {
  for(const name of ["profile","loading","results"]) $(name).hidden=name!==id;
  $("step").textContent=id==="profile"?"Step 1 of 2":id==="loading"?"Calculating":"Step 2 of 2";
  window.scrollTo(0,0);
}
async function json(url,timeout=9000) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try {
    const response=await fetch(url,{signal:controller.signal,cache:"no-store"});
    if(!response.ok) throw new Error("HTTP "+response.status);
    return await response.json();
  } finally {clearTimeout(timer);}
}
$("city").addEventListener("input",()=>{
  selected=null;
  $("chosen").textContent="Select a matching location after searching.";
  $("locations").replaceChildren();
});
let searchId=0;
$("search").addEventListener("click",async()=>{
  const q=$("city").value.trim(), id=++searchId;
  if(q.length<2) {$("locations").textContent="Enter at least two characters.";return;}
  $("locations").textContent="Searching…";
  try {
    const data=await json("https://geocoding-api.open-meteo.com/v1/search?count=20&language=en&name="+encodeURIComponent(q));
    if(id!==searchId || $("city").value.trim()!==q) return;
    $("locations").replaceChildren();
    const matches=(data.results||[]).filter(p=>p.country_code==="GB").slice(0,8);
    for(const p of matches) {
      const label=[p.name,p.admin1,p.country].filter(Boolean).join(", ");
      const b=node("button","",label);b.type="button";
      b.onclick=()=>{
        selected={place:label,latitude:p.latitude,longitude:p.longitude};
        $("city").value=label;$("chosen").textContent="Selected: "+label;
        $("locations").replaceChildren();
      };
      $("locations").append(b);
    }
    if(!matches.length) $("locations").textContent="No UK matches found. Try a nearby town.";
  } catch {
    if(id===searchId) $("locations").textContent="Location search is unavailable. Please try again.";
  }
});
function readProfile() {
  if(!selected || $("city").value!==selected.place) throw new Error("Find and select your location first.");
  const data=new FormData(form), p={...selected,gasConnected:data.has("gasConnected")};
  for(const [k,v] of data) if(k!=="gasConnected") p[k]=numeric.includes(k)?Number(v):v;
  if(numeric.some(k=>!Number.isFinite(p[k])||p[k]<0)) throw new Error("Enter valid, non-negative values.");
  if(p.end<p.start || p.end>=today() || between(p.start,p.end)>365)
    throw new Error("Enter a completed bill period of up to 366 days, ending before today.");
  if(!p.gasConnected && (p.gasUse || p.gasRate || p.gasStanding || p.mode==="gas"))
    throw new Error("For a home without gas, enter zero for gas rates and usage and select a non-gas heating system.");
  return p;
}
function targetMonth() {
  const d=date(today()), y=d.getUTCFullYear(), m=d.getUTCMonth();
  const start=iso(new Date(Date.UTC(y,m+1,1))), end=iso(new Date(Date.UTC(y,m+2,1)));
  return {start,end,days:between(start,end)};
}
async function getWeather(p) {
  const base="latitude="+p.latitude+"&longitude="+p.longitude;
  const forecast="https://api.open-meteo.com/v1/forecast?"+base+"&daily=temperature_2m_mean&timezone=auto&forecast_days=16";
  const archive="https://archive-api.open-meteo.com/v1/archive?"+base+"&start_date="+p.start+"&end_date="+p.end+"&daily=temperature_2m_mean&timezone=auto";
  const [f,a]=await Promise.allSettled([json(forecast),json(archive)]);
  const map=new Map();
  function collect(result) {
    const d=result.status==="fulfilled"?result.value.daily:null;
    if(!d || !Array.isArray(d.time) || !Array.isArray(d.temperature_2m_mean)) return;
    d.time.forEach((s,i)=>{if(Number.isFinite(d.temperature_2m_mean[i])) map.set(s,d.temperature_2m_mean[i]);});
  }
  collect(f);collect(a);
  return map;
}
function normaliseGrid(data) {
  const raw=data?.data;
  const list=Array.isArray(raw)?raw:[raw];
  return list.filter(r=>r && Array.isArray(r.generationmix) &&
    r.generationmix.some(x=>typeof x.fuel==="string" && Number.isFinite(x.perc)) &&
    Number.isFinite(Date.parse(r.from)))
    .sort((a,b)=>Date.parse(b.from)-Date.parse(a.from))[0]||null;
}
async function getGrid() {
  const urls=[
    "https://api.carbonintensity.org.uk/generation",
    "https://api.carbonintensity.org.uk/generation/"+new Date().toISOString().slice(0,16)+"Z/pt24h"
  ];
  for(const url of urls) {
    try {const record=normaliseGrid(await json(url,6000));if(record) return record;} catch {}
  }
  return null;
}
function calculate(p,temps) {
  const month=targetMonth(), billDays=between(p.start,p.end)+1;
  const base=Math.min(18,p.thermostat-2);
  const hdd=t=>Math.max(0,base-t);
  let billHdd=0,billLive=0,forecastHdd=0,forecastLive=0;
  for(let i=0;i<billDays;i++) {
    const d=add(p.start,i), t=temps.get(d);
    if(Number.isFinite(t)) billLive++;
    billHdd+=hdd(Number.isFinite(t)?t:normal(d));
  }
  for(let i=0;i<month.days;i++) {
    const d=add(month.start,i), t=temps.get(d);
    if(Number.isFinite(t)) forecastLive++;
    forecastHdd+=hdd(Number.isFinite(t)?t:normal(d));
  }
  const fuel=p.mode==="gas"?"gas":(["electric","heatpump"].includes(p.mode)?"electric":null);
  // Estimate the bill's heating share using the entered home characteristics.
  const insulation={good:.8,average:1,poor:1.25}[p.insulation];
  const size=Math.min(1.25,Math.max(.75,Math.pow(p.area/90,.25)));
  const system=p.mode==="heatpump"?.85:1;
  const share=fuel?Math.min(.8,Math.max(0,.65*(p.hours/8)*insulation*size*system)):0;
  const use={electric:p.electricUse/billDays*month.days,gas:p.gasUse/billDays*month.days};
  const canScale=!!fuel && billHdd/billDays>=.5;
  const ratio=canScale?forecastHdd/billHdd*billDays/month.days:1;
  let heat=0,other=0;
  if(canScale) {
    const daily=(fuel==="gas"?p.gasUse:p.electricUse)/billDays;
    other=daily*(1-share)*month.days;
    heat=daily*share*month.days*ratio;
    use[fuel]=other+heat;
  }
  const electricCost=(use.electric*p.electricRate+month.days*p.electricStanding)/100;
  const gasCost=p.gasConnected?(use.gas*p.gasRate+month.days*p.gasStanding)/100:0;
  return {...month,billDays,base,billHdd,forecastHdd,billLive,forecastLive,share,ratio,canScale,fuel,heat,other,use,electricCost,gasCost,total:electricCost+gasCost};
}
function renderGrid(record) {
  const target=$("gridInfo");
  if(!record) {
    target.replaceChildren(node("p","","Grid data could not be reached. Use Refresh grid data to try again."));
    return;
  }
  const mix=record.generationmix.filter(x=>typeof x.fuel==="string" && Number.isFinite(x.perc));
  const renewable=mix.filter(x=>["wind","solar","hydro","biomass"].includes(x.fuel)).reduce((a,x)=>a+x.perc,0);
  const stamp=new Date(record.from).toLocaleString("en-GB",{timeZone:"Europe/London",dateStyle:"medium",timeStyle:"short"});
  const rows=node("div");
  for(const x of [...mix].sort((a,b)=>b.perc-a.perc)) {
    const row=node("div","row");row.append(node("span","",x.fuel),node("span","",num(x.perc)+"%"));
    const bar=node("div","bar"), fill=node("i");
    fill.style.width=Math.max(0,Math.min(100,x.perc))+"%";
    bar.append(fill);rows.append(row,bar);
  }
  target.replaceChildren(node("div","big",num(renewable)+"%"),node("p","","Renewable share of reported GB generation"),
    node("p","muted","Period starting "+stamp+" (UK time). Grid mix does not change a fixed tariff."),rows);
}
$("retryGrid").addEventListener("click",async()=>{
  const id=++gridRequest;
  $("gridInfo").textContent="Refreshing grid data…";
  const record=await getGrid();
  if(id===gridRequest) renderGrid(record);
});
function renderResults(p,f) {
  const label=date(f.start).toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
  $("period").textContent=label+" · "+f.days+" days · "+p.place;
  const cards=[];
  for(const [title,cost,caption] of [
    ["Estimated total",f.total,"Includes standing charges"],
    ["Electricity",f.electricCost,num(f.use.electric)+" kWh"],
    ["Gas",f.gasCost,p.gasConnected?num(f.use.gas)+" kWh":"No gas supply"]
  ]) {
    const card=node("div","metric");
    card.append(node("h2","",title),node("div","big",money(cost)),node("p","muted",caption));
    cards.push(card);
  }
  $("metrics").replaceChildren(...cards);
  const mode={gas:"gas boiler",electric:"electric heating",heatpump:"heat pump",none:"no space heating"}[p.mode];
  $("story").textContent="For your "+num(p.area)+" m² home in "+p.place+", we used your "+f.billDays+
    "-day bill, "+p.insulation+" insulation and "+mode+" settings. Your tariff rates turn the estimated usage into the costs above.";
  const list=node("ol");
  function item(t) {list.append(node("li","",t));}
  item("Daily baseline: "+num(p.electricUse/f.billDays,2)+" kWh electricity and "+num(p.gasUse/f.billDays,2)+" kWh gas per day, from your bill.");
  item("Heating base temperature: "+num(f.base)+"°C, derived from your "+num(p.thermostat)+"°C thermostat. We sum the degrees below this base for each day.");
  item("Bill period: "+num(f.billHdd)+" heating degree days. Forecast period: "+num(f.forecastHdd)+" heating degree days.");
  if(f.canScale) {
    item("Estimated heating share of the bill’s heating fuel: "+num(f.share*100)+"%. This uses your heating hours, insulation, floor area and system. The share is capped at 80%.");
    item("We kept non-heating use at "+num(f.other)+" kWh for the month and scaled heating by "+num(f.ratio,2)+"× to "+num(f.heat)+" kWh. Other fuel usage follows its daily baseline.");
  } else {
    item("We retained the daily usage baseline because there is no space heating or the bill period has too few heating degree days to scale reliably.");
  }
  item("Electricity cost = "+num(f.use.electric,1)+" kWh × "+num(p.electricRate,2)+"p + "+f.days+" × "+num(p.electricStanding,2)+"p = "+money(f.electricCost)+".");
  if(p.gasConnected) item("Gas cost = "+num(f.use.gas,1)+" kWh × "+num(p.gasRate,2)+"p + "+f.days+" × "+num(p.gasStanding,2)+"p = "+money(f.gasCost)+".");
  $("working").replaceChildren(list,node("p","muted","Heating share and temperature scaling are modelling assumptions. Grid mix is contextual and does not change fixed rates. Rounded figures may differ slightly from the totals."));
  $("weatherInfo").replaceChildren(node("p","",f.forecastLive+" of "+f.days+" forecast days use Open-Meteo predictions. "+(f.days-f.forecastLive)+" days use illustrative UK monthly temperatures."),
    node("p","",f.billLive+" of "+f.billDays+" bill days use Open-Meteo historical temperatures. Remaining days use the same illustrative monthly averages."));
}
form.addEventListener("submit",async e=>{
  e.preventDefault();
  let p;
  try {p=readProfile();} catch(err) {$("formError").textContent=err.message;return;}
  $("formError").textContent="";
  profile=p;
  const id=++run;
  ++gridRequest;
  screen("loading");$("loadingText").textContent="Gathering local weather and GB grid data…";
  const minimum=new Promise(resolve=>setTimeout(resolve,800));
  const [weatherResult,gridResult]=await Promise.allSettled([getWeather(p),getGrid(),minimum]);
  if(id!==run) return;
  const temps=weatherResult.status==="fulfilled"?weatherResult.value:new Map();
  const grid=gridResult.status==="fulfilled"?gridResult.value:null;
  $("loadingText").textContent="Applying your home settings…";
  const forecast=calculate(p,temps);
  renderResults(p,forecast);renderGrid(grid);
  screen("results");
});
$("edit").addEventListener("click",()=>{++run;screen("profile");});
screen("profile");
