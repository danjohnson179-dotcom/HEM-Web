"use strict";
const $ = id => document.getElementById(id);
const DAY = 86400000;
const iso = d => d.toISOString().slice(0,10);
const today = () => new Date().toISOString().slice(0,10);
const dayDate = s => new Date(s + "T00:00:00Z");
const addDays = (s,n) => iso(new Date(dayDate(s).getTime()+n*DAY));
const daysBetween = (a,b) => Math.round((dayDate(b)-dayDate(a))/DAY);
const normal = [4,4,7,9,12,15,17,17,14,10,7,4]; // Illustrative UK monthly means, °C
const climate = s => normal[dayDate(s).getUTCMonth()];
const defaults = {
  electricRate:25, electricStanding:55, gasRate:6, gasStanding:30,
  area:90, insulation:"average", mode:"gas", thermostat:20, hours:8,
  electricUse:220, gasUse:900, start:addDays(today(),-30), end:addDays(today(),-1),
  place:"London, United Kingdom", latitude:51.5072, longitude:-0.1276
};
let settings = {...defaults};
try { settings = {...defaults,...JSON.parse(localStorage.getItem("home-energy-v1") || "{}")}; } catch {}
let selected = {place:settings.place,latitude:settings.latitude,longitude:settings.longitude};
let weather = null, grid = null, history = null, requestId = 0;
const number = (n,d=0) => Number(n).toLocaleString("en-GB",{maximumFractionDigits:d});
const money = n => n.toLocaleString("en-GB",{style:"currency",currency:"GBP"});
const el = (tag,cls,txt) => {const node=document.createElement(tag); if(cls) node.className=cls; if(txt!==undefined) node.textContent=txt; return node;};
function page(name) {
  document.querySelectorAll(".page").forEach(p=>p.hidden=p.id!==name);
  document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.page)));
function fillForm() {
  for (const [key,value] of Object.entries(settings)) {
    const field=$("form").elements.namedItem(key);
    if(field) field.value=value;
  }
  $("city").value=selected.place;
  $("location").textContent="Selected: "+selected.place;
}
async function getJSON(url) {
  const r=await fetch(url);
  if(!r.ok) throw new Error("Request failed ("+r.status+")");
  return r.json();
}
$("search").addEventListener("click",async()=>{
  const q=$("city").value.trim();
  if(q.length<2) {$("results").textContent="Enter at least two characters.";return;}
  $("results").textContent="Searching…";
  try {
    const data=await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name="+encodeURIComponent(q));
    $("results").replaceChildren();
    for(const p of data.results||[]) {
      const name=[p.name,p.admin1,p.country].filter(Boolean).join(", ");
      const b=el("button","",name);b.type="button";
      b.onclick=()=>{selected={place:name,latitude:p.latitude,longitude:p.longitude};$("city").value=name;$("location").textContent="Selected: "+name;$("results").replaceChildren();};
      $("results").append(b);
    }
    if(!$("results").children.length) $("results").textContent="No locations found.";
  } catch {$("results").textContent="Location search unavailable. Please try again.";}
});
$("form").addEventListener("submit",e=>{
  e.preventDefault();
  const fields=new FormData(e.target);
  const next={...settings,...selected};
  const numeric=["electricRate","electricStanding","gasRate","gasStanding","area","thermostat","hours","electricUse","gasUse"];
  for(const [k,v] of fields) next[k]=numeric.includes(k)?Number(v):v;
  if(next.end<next.start || next.end>=today() || daysBetween(next.start,next.end)>365) {
    $("status").textContent="Use a completed bill period of up to 366 days, ending before today.";return;
  }
  if($("city").value.trim()!==selected.place) {$("status").textContent="Find and select the location before saving.";return;}
  settings=next;
  try {localStorage.setItem("home-energy-v1",JSON.stringify(settings));$("status").textContent="Settings saved.";}
  catch {$("status").textContent="Settings updated for this session. Browser storage is unavailable.";}
  refresh(); page("forecast");
});
function targetMonth() {
  const d=dayDate(today());
  const start=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)));
  const end=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+2,1)));
  return {start,end,days:daysBetween(start,end)};
}
function degree(temp,base) {return Math.max(0,base-temp);}
function calculate() {
  const s=settings, month=targetMonth(), billDays=daysBetween(s.start,s.end)+1;
  const base=Math.min(18,s.thermostat-2);
  const billTemps=history && history.length===billDays ? history : Array.from({length:billDays},(_,i)=>climate(addDays(s.start,i)));
  const billHdd=billTemps.reduce((a,t)=>a+degree(t,base),0)/billDays;
  const forecastMap=new Map((weather?.daily?.time||[]).map((d,i)=>[d,weather.daily.temperature_2m_mean[i]]));
  let hdd=0, live=0;
  for(let i=0;i<month.days;i++) {
    const date=addDays(month.start,i), t=forecastMap.get(date);
    if(Number.isFinite(t)) live++;
    hdd+=degree(Number.isFinite(t)?t:climate(date),base);
  }
  // Estimate the heating portion of the bill, then scale by degree days.
  // Share is illustrative and reduced for short heating schedules.
  const share=Math.min(.8,.65*s.hours/8);
  const heatingFuel=s.mode==="gas"?"gas":(["electric","heatpump"].includes(s.mode)?"electric":null);
  const billFuel=heatingFuel==="gas"?s.gasUse:s.electricUse;
  const baseHeat=heatingFuel && billHdd>0 ? billFuel/billDays*share : 0;
  const insulation={good:.85,average:1,poor:1.2}[s.insulation]||1;
  // Adjust relative to a 90 m² average home. A heat pump's input is already
  // reflected in its measured electricity usage, so no second COP adjustment.
  const propertyFactor=Math.min(2,Math.max(.5,(s.area/90)**.25*insulation));
  const heat=heatingFuel && billHdd>0 ? baseHeat*month.days*(hdd/month.days)/billHdd*propertyFactor : 0;
  let electricity=s.electricUse/billDays*month.days;
  let gas=s.gasUse/billDays*month.days;
  if(heatingFuel==="gas") gas=Math.max(0,gas-baseHeat*month.days)+heat;
  if(heatingFuel==="electric") electricity=Math.max(0,electricity-baseHeat*month.days)+heat;
  const electricityCost=(electricity*s.electricRate+month.days*s.electricStanding)/100;
  const gasCost=(gas*s.gasRate+month.days*s.gasStanding)/100;
  return {...month,electricity,gas,electricityCost,gasCost,total:electricityCost+gasCost,live,hdd,billHdd};
}
function renderForecast() {
  const f=calculate();
  const label=dayDate(f.start).toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
  $("period").textContent=label+" · "+f.days+" days";
  $("summary").replaceChildren(el("div","big",money(f.total)),el("p","muted",label+" estimated total"));
  const cards=el("div","cards");
  for(const [title,amount,cost] of [["Electricity",f.electricity,f.electricityCost],["Gas",f.gas,f.gasCost]]) {
    const a=el("article");a.append(el("h2","",title),el("div","big",money(cost)),el("p","",number(amount)+" kWh estimated"));cards.append(a);
  }
  const a=el("article");a.append(el("h2","","Total"),el("div","big",money(f.total)),el("p","","Includes standing charges"));cards.append(a);
  const notes=el("article");notes.append(el("h2","","Forecast inputs"),el("p","",f.live+" of "+f.days+" days have weather forecasts. Remaining days use illustrative UK monthly temperatures."),el("p","",history?"Bill-period temperatures from Open-Meteo archive where available.":"Bill-period temperatures use illustrative UK monthly averages."),el("p","","Heating is estimated from bill usage, heating hours, thermostat, floor area and insulation. Grid generation provides context and does not affect fixed unit rates."),el("p","muted","If the bill has no heating degree days, the model retains daily average usage. Estimates may differ substantially from actual bills."));
  $("details").replaceChildren(cards,notes);
}
const descriptions = {0:"Clear sky",1:"Mostly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",48:"Fog",51:"Drizzle",53:"Drizzle",55:"Drizzle",61:"Rain",63:"Rain",65:"Heavy rain",71:"Snow",73:"Snow",75:"Heavy snow",80:"Rain showers",81:"Rain showers",82:"Heavy showers",95:"Thunderstorm"};
function renderWeather() {
  const c=weather.current;
  $("weather").replaceChildren(el("div","big",number(c.temperature_2m,1)+"°C"),el("p","",descriptions[c.weather_code]||"Weather conditions"),el("p","muted",settings.place));
  const days=el("div","days");
  weather.daily.time.slice(0,7).forEach((d,i)=>{
    const cell=el("div","day");
    cell.append(el("b","",dayDate(d).toLocaleDateString("en-GB",{weekday:"short",timeZone:"UTC"})),el("div","",number(weather.daily.temperature_2m_max[i])+"° / "+number(weather.daily.temperature_2m_min[i])+"°"));
    days.append(cell);
  });
  $("outlook").replaceChildren(days);
}
function renderGrid() {
  const mix=grid.generationmix||[];
  const renew=mix.filter(x=>["wind","solar","hydro","biomass"].includes(x.fuel)).reduce((a,x)=>a+x.perc,0);
  $("grid").replaceChildren(el("div","big",number(renew,1)+"%"),el("p","","Renewable share of reported mix"),el("p","muted","Great Britain · "+new Date(grid.from).toLocaleString("en-GB")));
  const rows=el("div");
  for(const x of [...mix].sort((a,b)=>b.perc-a.perc)) {
    const row=el("div","row");row.append(el("span","",x.fuel),el("span","",number(x.perc,1)+"%"));
    const bar=el("div","bar"), fill=el("i");fill.style.width=Math.max(0,Math.min(100,x.perc))+"%";bar.append(fill);rows.append(row,bar);
  }
  $("mix").replaceChildren(rows);
}
async function refresh() {
  const id=++requestId, s={...settings};
  weather=null;grid=null;history=null;
  $("weather").textContent="Loading…";$("grid").textContent="Loading…";
  $("outlook").textContent="Loading…";$("mix").textContent="Loading…";
  renderForecast();
  const url="https://api.open-meteo.com/v1/forecast?latitude="+s.latitude+"&longitude="+s.longitude+"&current=temperature_2m,weather_code&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=16";
  getJSON(url).then(data=>{if(id!==requestId)return;weather=data;renderWeather();renderForecast();}).catch(()=>{if(id===requestId){$("weather").textContent="Weather unavailable."; $("outlook").textContent="Weather forecast unavailable.";}});
  getJSON("https://api.carbonintensity.org.uk/generation").then(data=>{if(id!==requestId)return;grid=data.data[0];renderGrid();}).catch(()=>{if(id===requestId){$("grid").textContent="Grid data unavailable."; $("mix").textContent="Grid data unavailable.";}});
  const archive="https://archive-api.open-meteo.com/v1/archive?latitude="+s.latitude+"&longitude="+s.longitude+"&start_date="+s.start+"&end_date="+s.end+"&daily=temperature_2m_mean&timezone=auto";
  getJSON(archive).then(data=>{if(id!==requestId)return;const t=data.daily?.temperature_2m_mean;if(t && t.length===daysBetween(s.start,s.end)+1 && t.every(Number.isFinite)){history=t;renderForecast();}}).catch(()=>{});
}
fillForm();page("dashboard");refresh();
