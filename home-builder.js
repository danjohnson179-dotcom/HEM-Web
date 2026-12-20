"use strict";
const E=window.SunEnergy,U=window.SunUpgrades,$=id=>document.getElementById(id),NS="http://www.w3.org/2000/svg";
let storage;try{storage=sessionStorage;}catch{storage=null;}
const read=k=>storage?E.read(storage,k):null,write=(k,v)=>storage&&E.write(storage,k,v);
const key="sun-solutions-studio-v1",profile=read(E.sessionKey)?.result?.p,oldPlan=read(E.planKey);
const clone=o=>JSON.parse(JSON.stringify(o)),money=n=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0}).format(n===0?0:n);
const number=n=>Number(n).toLocaleString("en-GB",{maximumFractionDigits:1});
const paths={
 living:'<path d="M5 17v-5q0-3 3-3h8q3 0 3 3v5M3 14h3v5h12v-5h3v7H3z"/>',
 bedroom:'<path d="M3 19V7m18 12v-7H3m3 0V8h6v4m1 0V8h6v4"/>',
 kitchen:'<path d="M3 10h18v11H3zM4 6h16M6 13h4m4 0h4M8 3v3m8-3v3"/>',
 hallway:'<path d="M4 20V4h16v16M9 20V8h6v12m-2-6h1"/>',
 bathroom:'<path d="M3 13h18l-2 5H6zM6 13V6q0-3 3-3h2m-5 16v2m12-2v2"/>',
 stairs:'<path d="M3 20h5v-5h5v-5h5V5h3M3 15V4m0 0h5m-5 0 12 5"/>',
 boiler:'<rect x="5" y="3" width="14" height="17" rx="2"/><path d="M8 7h8m-8 5h8m-8 5h3m-2 3v3m6-3v3"/>',
 service:'<path d="M14 5a5 5 0 0 0-6 6L3 17l4 4 6-6a5 5 0 0 0 6-7l-4 4-3-3z"/>',
 solar:'<path d="M5 10h14l3 9H2zM7 10l-2 9m7-9v9m5-9 2 9M4 15h16M12 2v3M5 4l2 3m12-3-2 3"/>',
 ashp:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="10" cy="12" r="4"/><path d="M10 8v8m-4-4h8m2-4h3m-3 4h3m-3 4h3"/>',
 ev:'<path d="M4 16l2-6h12l3 6v4H3v-4zM7 16h2m6 0h2M12 2l-3 5h4l-2 4 5-6h-4z"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';}
const types={living:"Living room",bedroom:"Bedroom",kitchen:"Kitchen",hallway:"Hallway",bathroom:"Bathroom",stairs:"Stairs"};
const colors={living:"#e9b973",bedroom:"#e8c6a9",kitchen:"#b7c9a2",hallway:"#dfca9c",bathroom:"#a9caca",stairs:"#d7b288"};
const sizes={living:[4,3],bedroom:[3,3],kitchen:[3,3],hallway:[2,2],bathroom:[2,2],stairs:[2,3]};
const seed=[
 {id:1,type:"living",name:"Living room",x:0,y:0,w:4,d:3,f:0,temp:20,hours:8},
 {id:2,type:"kitchen",name:"Kitchen",x:4,y:0,w:3,d:3,f:0,temp:19,hours:6},
 {id:3,type:"hallway",name:"Hallway",x:7,y:0,w:2,d:2,f:0,temp:17,hours:6},
 {id:4,type:"bathroom",name:"Bathroom",x:4,y:3,w:2,d:2,f:0,temp:21,hours:3},
 {id:5,type:"stairs",name:"Stairs",x:6,y:3,w:2,d:3,f:0,temp:18,hours:0},
 {id:6,type:"bedroom",name:"Bedroom",x:0,y:0,w:4,d:3,f:1,temp:18,hours:6}
];
const saved=read(key);
let baseline={...U.defaults,...(saved?.baseline||{})};
if(!saved&&profile){
 const n=Math.max(1,(E.date(profile.end)-E.date(profile.start))/86400000+1);
 baseline={...baseline,system:profile.mode,electric:Math.round(profile.eu*365/n),gas:Math.round(profile.gu*365/n),er:profile.er,gr:profile.gr||baseline.gr};
}
let spaces=Array.isArray(saved?.spaces)?saved.spaces:clone(seed);
let settings=clone(U.upgrades);
if(saved?.settings)for(const k of Object.keys(settings))Object.assign(settings[k],saved.settings[k]||{});
let selected=(saved?.selected||[]).filter(k=>U.upgrades[k]&&U.compatible(k,baseline));
let epc=saved?.epc||profile?.epc||"D",floor=0,chosen=spaces.find(r=>r.f===0)?.id??null,history=[],drag=null,serial=Date.now();
let layoutHeat=!!saved?.layoutHeat;
$("layoutHeatToggle").checked=layoutHeat;
$("useLayout").checked=!!oldPlan?.useForForecast;
$("existingSolar").value=oldPlan?.month===E.nextMonth().start?oldPlan.solar:0;
function persist(){write(key,{baseline,spaces,settings,selected,epc,layoutHeat});}
function notice(s){$("sceneStatus").textContent=s;}
function checkpoint(){history.push(clone(spaces));if(history.length>40)history.shift();}
function changed(){persist();draw();editor();updateImpact();$("undo").disabled=!history.length;$("saveStatus").textContent="Layout changes are in the studio preview. Save to update the forecast.";}
function point(x,y,z=0){return [400+39*(x-y),95+19.5*(x+y)-48*z];}
function node(tag,attrs={},txt){let n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(txt!==undefined)n.textContent=txt;return n;}
function poly(parent,pts,fill,stroke="#a58158",sw=1.4,cls=""){
 parent.append(node("polygon",{points:pts.map(p=>p.join(",")).join(" "),fill,stroke,"stroke-width":sw,"stroke-linejoin":"round",class:cls}));
}
function rectPts(x,y,w,d,z){return [point(x,y,z),point(x+w,y,z),point(x+w,y+d,z),point(x,y+d,z)];}
function fits(r,x,y,f,ignore){return x>=0&&y>=0&&x+r.w<=10&&y+r.d<=8&&!spaces.some(o=>o.id!==ignore&&o.f===f&&x<o.x+o.w&&x+r.w>o.x&&y<o.y+o.d&&y+r.d>o.y);}
function findSpot(r,f){for(let y=0;y<=8-r.d;y++)for(let x=0;x<=10-r.w;x++)if(fits(r,x,y,f,r.id))return [x,y];return null;}
function block(g,x,y,w,d,z,h,top,side){
 const a=point(x,y,z+h),b=point(x+w,y,z+h),c=point(x+w,y+d,z+h),e=point(x,y+d,z+h);
 poly(g,[e,c,point(x+w,y+d,z),point(x,y+d,z)],side,"#92704a",.9);
 poly(g,[b,c,point(x+w,y+d,z),point(x+w,y,z)],"#b18a5c","#92704a",.9);
 poly(g,[a,b,c,e],top,"#92704a",.9);
}
function furnish(g,r){
 const {x,y,w,d,type}=r;
 if(w<2||d<2)return;
 if(type==="living"){
  block(g,x+.25,y+.25,w*.58,.55,.03,.28,"#b55c38","#984a2e");
  block(g,x+.25,y+.25,w*.58,.18,.31,.20,"#d78054","#a45331");
  block(g,x+w*.35,y+d*.64,.8,.5,.03,.16,"#f4d399","#aa8054");
 }else if(type==="bedroom"){
  block(g,x+.3,y+.3,w*.55,d*.55,.03,.23,"#f7e6cf","#b68a68");
  block(g,x+.4,y+.4,w*.4,.42,.26,.08,"#fff3dd","#d5b59b");
  block(g,x+.3,y+d*.5,w*.55,d*.3,.26,.04,"#b67c65","#a16a54");
 }else if(type==="kitchen"){
  block(g,x+.2,y+.2,w-.4,.55,.03,.42,"#f0ddbb","#a78e69");
  block(g,x+.4,y+.27,.52,.35,.45,.02,"#88a6a1","#74928d");
 }else if(type==="bathroom"){
  block(g,x+.25,y+.25,.7,Math.min(1.25,d-.5),.03,.22,"#e9f4ee","#8baaaa");
  block(g,x+.34,y+.34,.52,Math.min(1.05,d-.7),.25,.02,"#9ac3c3","#83a5a5");
 }
}
function layoutStats(){
 const heated=spaces.filter(r=>r.type!=="stairs"),rooms=heated.map(r=>({name:r.name,w:r.w,l:r.d,temp:r.temp,hours:r.hours}));
 const m=E.nextMonth(),r=E.estimateRooms({epc,system:"electric",efficiency:1,solar:0,rooms},E.outsideSeries(m.start,m.n,read(E.sessionKey)?.result));
 $("layoutArea").textContent=r?number(r.area)+" m²":"—";
 $("layoutHeat").textContent=r?number(r.thermal)+" kWh":"—";
 $("layoutLoss").textContent=r?number(r.loss)+" W/K":"—";
 const space=current(),index=heated.findIndex(x=>x.id===chosen);
 if(space&&space.type==="stairs")$("roomFact").textContent="Stairs are shown for layout only. Their heating demand is excluded from this estimate.";
 else if(space&&r&&index>=0){
  const heat=r.rooms[index].thermal,share=r.thermal?heat/r.thermal*100:0;
  $("roomFact").textContent="This space contributes about "+number(share)+"% of estimated layout heat demand ("+number(heat)+" kWh). Area, temperature and heating hours affect its share.";
 }
}
function sceneEquipment(s){
 const active=Object.keys(U.upgrades).filter(k=>selected.includes(k));
 if(!active.length){
  s.append(node("text",{x:894,y:34,"text-anchor":"end",fill:"#805c37","font-size":14},"Try upgrades below"));
  return;
 }
 const group=node("g",{"aria-label":"Scenario equipment"});
 group.append(node("text",{x:894,y:22,"text-anchor":"end",fill:"#805c37","font-size":12,"font-weight":700},"SCENARIO EQUIPMENT"));
 const short={boiler:"Boiler",service:"Service",solar:"Solar",ashp:"ASHP",ev:"EV"};
 active.forEach((k,i)=>{
  const x=894-(active.length-i)*53;
  group.append(node("rect",{x,y:28,width:46,height:48,rx:9,fill:"#fff0d1",stroke:"#bb8c51"}));
  const glyph=node("g",{transform:"translate("+(x+11)+" 31)",stroke:"#803719",fill:"none","stroke-width":1.7,"stroke-linecap":"round","stroke-linejoin":"round"});
  glyph.innerHTML=paths[k];group.append(glyph);
  group.append(node("text",{x:x+23,y:68,"text-anchor":"middle","font-size":10,fill:"#603d25","font-weight":700},short[k]));
 });
 s.append(group);
}
function draw(){
 const s=$("scene");s.replaceChildren();
 s.append(node("text",{x:24,y:34,fill:"#805c37","font-size":15,"font-weight":700},floor?"UPPER FLOOR":"GROUND FLOOR"));
 const shadow=node("g");poly(shadow,rectPts(0,0,10,8,-.55),"#c5a67d","#c5a67d",2);s.append(shadow);
 const base=node("g");poly(base,[point(0,8,0),point(10,8,0),point(10,8,-.35),point(0,8,-.35)],"#c39e71");
 poly(base,[point(10,0,0),point(10,8,0),point(10,8,-.35),point(10,0,-.35)],"#b48a5e");
 poly(base,rectPts(0,0,10,8,0),"#fff1d6","#bc9b6d");s.append(base);
 const grid=node("g",{stroke:"#dec7a3","stroke-width":1});
 for(let x=1;x<10;x++){let a=point(x,0),b=point(x,8);grid.append(node("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1]}));}
 for(let y=1;y<8;y++){let a=point(0,y),b=point(10,y);grid.append(node("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1]}));}s.append(grid);
 const list=spaces.filter(r=>r.f===floor).map(r=>drag?.id===r.id?{...r,x:drag.x,y:drag.y}:r).sort((a,b)=>(a.x+a.y)-(b.x+b.y));
 for(const r of list){
  const g=node("g",{class:"space","data-id":r.id,tabindex:0,role:"button","aria-label":r.name+", "+r.w*r.d+" square metres"});
  const x=r.x,y=r.y,w=r.w,d=r.d,z=.52,sel=chosen===r.id;
  if(drag?.id===r.id&&!drag.valid)g.setAttribute("opacity",".55");
  poly(g,[point(x,y,0),point(x+w,y,0),point(x+w,y,z),point(x,y,z)],"#f5dfb9");
  poly(g,[point(x,y,0),point(x,y+d,0),point(x,y+d,z),point(x,y,z)],"#e4c89e");
  poly(g,rectPts(x,y,w,d,0),colors[r.type],sel?"#a7431d":"#a58158",sel?3.6:1.5,"surface");
  furnish(g,r);
  if(r.type==="stairs"){
   for(let i=1;i<=5;i++){let yy=y+d*i/6,a=point(x,yy,.02),b=point(x+w,yy,.02);g.append(node("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#865b39","stroke-width":2}));}
  }
  const c=point(x+w*.62,y+d*.79,.08),label=r.name.length>15?r.name.slice(0,14)+"…":r.name;
  g.append(node("text",{x:c[0],y:c[1]-2,"text-anchor":"middle","font-size":w*d<=4?11:15,fill:"#422c1c","font-weight":700},label));
  if(w*d>4)g.append(node("text",{x:c[0],y:c[1]+14,"text-anchor":"middle","font-size":11,fill:"#61492f"},w*d+" m²"));
  s.append(g);
 }
 $("ground").classList.toggle("active",floor===0);$("upper").classList.toggle("active",floor===1);
 $("ground").setAttribute("aria-pressed",floor===0);$("upper").setAttribute("aria-pressed",floor===1);
 sceneEquipment(s);layoutStats();
 const area=spaces.filter(r=>r.type!=="stairs").reduce((a,r)=>a+r.w*r.d,0);
 $("areaSummary").textContent=number(area)+" m² heated layout · "+spaces.length+" spaces";
}
function current(){return spaces.find(r=>r.id===chosen);}
function editor(){
 const r=current();$("editor").hidden=!r;if(!r)return;
 for(const [id,k] of Object.entries({name:"name",type:"type",width:"w",depth:"d",temp:"temp",hours:"hours"}))$(id).value=r[k];
 $("temp").disabled=$("hours").disabled=r.type==="stairs";
}
function switchFloor(f){floor=f;chosen=null;draw();editor();notice(f?"Upper floor selected.":"Ground floor selected.");}
$("ground").onclick=()=>switchFloor(0);$("upper").onclick=()=>switchFloor(1);
for(const [t,label] of Object.entries(types)){
 const o=document.createElement("option");o.value=t;o.textContent=label;$("type").append(o);
 const b=document.createElement("button");b.type="button";b.draggable=true;b.innerHTML=icon(t)+"<span>"+label+"</span>";
 b.onclick=()=>add(t);b.ondragstart=e=>{e.dataTransfer.setData("text/plain",t);e.dataTransfer.effectAllowed="copy";};$("palette").append(b);
}
function add(t,pos){
 if(!types[t]||spaces.length>=12){notice("The studio supports up to 12 spaces.");return;}
 const [w,d]=sizes[t],r={id:++serial,type:t,name:types[t],w,d,f:floor,temp:20,hours:t==="stairs"?0:8,x:0,y:0};
 const p=pos&&fits(r,pos[0],pos[1],floor,r.id)?pos:pos?null:findSpot(r,floor);
 if(!p){notice("That space does not fit here. Try a clear area.");return;}
 checkpoint();[r.x,r.y]=p;spaces.push(r);chosen=r.id;changed();notice(types[t]+" added.");
}
function coords(e){
 const s=$("scene"),p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
 const q=p.matrixTransform(s.getScreenCTM().inverse()),a=(q.x-400)/39,b=(q.y-95)/19.5;
 return [(b+a)/2,(b-a)/2];
}
const scene=$("scene");
scene.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect="copy";};
scene.ondrop=e=>{e.preventDefault();const t=e.dataTransfer.getData("text/plain"),p=coords(e);add(t,p.map(Math.floor));};
scene.addEventListener("pointerdown",e=>{
 const g=e.target.closest("[data-id]");if(!g)return;
 chosen=+g.dataset.id;const r=current(),p=coords(e);drag={id:r.id,dx:p[0]-r.x,dy:p[1]-r.y,x:r.x,y:r.y,valid:true,pointer:e.pointerId};
 scene.setPointerCapture(e.pointerId);draw();editor();
});
scene.addEventListener("pointermove",e=>{
 if(!drag||drag.pointer!==e.pointerId)return;
 const p=coords(e),r=current();drag.x=Math.round(p[0]-drag.dx);drag.y=Math.round(p[1]-drag.dy);
 drag.valid=fits(r,drag.x,drag.y,floor,r.id);
 if(!drag.valid){drag.x=Math.max(0,Math.min(10-r.w,drag.x));drag.y=Math.max(0,Math.min(8-r.d,drag.y));}
 draw();
});
function endDrag(commit){
 if(!drag)return;const r=current(),d=drag;drag=null;
 if(commit&&d.valid&&(r.x!==d.x||r.y!==d.y)){checkpoint();r.x=d.x;r.y=d.y;changed();notice("Space moved.");}
 else {draw();if(commit&&!d.valid)notice("Spaces cannot overlap.");}
}
scene.addEventListener("pointerup",()=>endDrag(true));scene.addEventListener("pointercancel",()=>endDrag(false));
scene.addEventListener("keydown",e=>{
 const g=e.target.closest("[data-id]");if(!g)return;chosen=+g.dataset.id;const r=current();
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(dir){e.preventDefault();const x=r.x+dir[0],y=r.y+dir[1];if(fits(r,x,y,floor,r.id)){checkpoint();r.x=x;r.y=y;changed();}}
 else if(e.key==="Enter"||e.key===" "){e.preventDefault();draw();editor();}
 else return;
 scene.querySelector('[data-id="'+chosen+'"]')?.focus();
});
for(const [id,k] of Object.entries({name:"name",type:"type",width:"w",depth:"d",temp:"temp",hours:"hours"})){
 $(id).onchange=e=>{
  const r=current(),el=e.target;if(!r||!el.reportValidity())return;
  const v=["name","type"].includes(k)?el.value.trim():+el.value;if(v===""){editor();return;}
  const next={...r,[k]:v};if(!fits(next,r.x,r.y,r.f,r.id)){
   const p=findSpot(next,r.f);if(!p){notice("The new size does not fit.");editor();return;}[next.x,next.y]=p;
  }
  checkpoint();Object.assign(r,next);changed();
 };
}
$("remove").onclick=()=>{if(!current())return;checkpoint();spaces=spaces.filter(r=>r.id!==chosen);chosen=null;changed();notice("Space removed.");};
$("undo").onclick=()=>{if(!history.length)return;spaces=history.pop();chosen=null;changed();notice("Layout change undone.");};
const specs={
 boiler:[["cost","Installed cost (£)",0,100000,1],["eff","New boiler efficiency (%)",50,100,1]],
 service:[["cost","Annual service cost (£)",0,10000,1],["improvement","Assumed efficiency uplift (%)",0,20,.1]],
 solar:[["cost","Installed cost (£)",0,100000,1],["yield","Annual generation (kWh)",0,100000,1],["self","Self-use share (%)",0,100,1]],
 ashp:[["cost","Installed cost (£)",0,100000,1],["cop","Seasonal performance factor",1,6,.1]],
 ev:[["cost","Installed cost (£)",0,100000,1],["ev","Annual charging moved home (kWh)",0,50000,1],["publicRate","Avoided public rate (p/kWh)",0,200,1]]
};
function field(parent,label,value,min,max,step,handler){
 const l=document.createElement("label"),i=document.createElement("input");l.textContent=label;i.type="number";i.min=min;i.max=max;i.step=step;i.value=value;
 i.oninput=()=>{if(i.value!==""&&i.checkValidity()){handler(+i.value);persist();updateImpact();}};
 i.onchange=()=>{if(!i.checkValidity()||i.value==="")i.value=value;else value=+i.value;};
 l.append(i);parent.append(l);
}
function selectField(parent,label,values,value,handler){
 const l=document.createElement("label"),s=document.createElement("select");l.textContent=label;
 for(const [v,n] of Object.entries(values)){const o=document.createElement("option");o.value=v;o.textContent=n;s.append(o);}
 s.value=value;s.onchange=()=>{handler(s.value);persist();renderCatalogue();updateImpact();draw();};l.append(s);parent.append(l);
}
function baselineForm(){
 const box=$("baselineFields");box.replaceChildren();
 selectField(box,"Current heating",E.labels,baseline.system,v=>{
  baseline.system=v;selected=selected.filter(k=>U.compatible(k,baseline));
 });
 selectField(box,"EPC for room preview",{A:"A",B:"B",C:"C",D:"D",E:"E",F:"F",G:"G",unknown:"Don’t know"},epc,v=>{epc=v;layoutStats();});
 for(const [k,l,min,max,step] of [
 ["electric","Annual grid electricity (kWh)",0,1000000,1],["gas","Annual gas (kWh)",0,1000000,1],
 ["er","Electricity rate (p/kWh)",0,200,.01],["gr","Gas rate (p/kWh)",0,200,.01],
 ["share","Space-heating share of heating fuel (%)",0,100,1],["eff","Existing boiler efficiency (%)",50,100,1],
 ["cop","Existing heat pump seasonal factor",1,6,.1]
 ])field(box,l,baseline[k],min,max,step,v=>baseline[k]=v);
 $("baselineNote").textContent=profile?"Annual baseline extrapolates the saved bill period. Seasonal bills can distort it. Edit with annual totals where available.":"Example annual usage and rates are loaded. Replace them with your own figures for a more useful comparison.";
}
function renderCatalogue(){
 const box=$("catalogue");box.replaceChildren();
 for(const [k,u] of Object.entries(U.upgrades)){
  const card=document.createElement("article");card.className="upgrade";card.id="upgrade-"+k;
  const art=document.createElement("div");art.className="upgrade-icon";art.innerHTML=icon(k);
  const h=document.createElement("h3");h.textContent=u.name;
  const fact=document.createElement("p");fact.className="fact";fact.textContent=u.fact;
  const source=document.createElement("a");source.className="fact-source";source.textContent="Energy Saving Trust guidance ↗";
  source.href=({boiler:"https://energysavingtrust.org.uk/advice/boilers/",service:"https://energysavingtrust.org.uk/boiler-service-explained/",solar:"https://energysavingtrust.org.uk/solar-panel-installation",ashp:"https://energysavingtrust.org.uk/advice/in-depth-guide-to-heat-pumps/",ev:"https://energysavingtrust.org.uk/advice/charging-electric-vehicles"})[k];
  source.target="_blank";source.rel="noopener";
  const impact=document.createElement("div");impact.className="impact";impact.id="impact-"+k;
  const b=document.createElement("button");b.id="toggle-"+k;
  b.onclick=()=>{selected=U.toggle(selected,k);persist();updateImpact();draw();};
  const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="Adjust assumptions";details.append(summary);
  for(const [prop,l,min,max,step] of specs[k])field(details,l,settings[k][prop],min,max,step,v=>settings[k][prop]=v);
  card.append(art,h,fact,source,impact,b,details);box.append(card);
 }
}
function comparisonBaseline(){
 if(!layoutHeat||baseline.system==="none")return baseline;
 const rooms=spaces.filter(r=>r.type!=="stairs").map(r=>({name:r.name,w:r.w,l:r.d,temp:r.temp,hours:r.hours}));
 const year=new Date().getFullYear(),temps=E.climate.flatMap((t,m)=>Array(new Date(Date.UTC(year,m+1,0)).getUTCDate()).fill(t));
 const result=E.estimateRooms({epc,system:"electric",efficiency:1,solar:0,rooms},temps);
 if(!result)return baseline;
 const fuel=baseline.system==="gas"?"gas":"electric";
 const efficiency=baseline.system==="gas"?baseline.eff/100:baseline.system==="heatpump"?baseline.cop:1;
 const heatInput=result.thermal/efficiency,other=baseline[fuel]*(1-baseline.share/100),total=other+heatInput;
 return {...baseline,[fuel]:total,share:total?heatInput/total*100:0};
}
function updateImpact(){
 const comparison=comparisonBaseline(),result=U.calculate(comparison,selected,settings);
 $("heatModeNote").textContent=layoutHeat
  ?"Uses room dimensions, schedules, EPC and illustrative monthly outdoor temperatures for annual space heating. Other usage stays at the baseline estimate."
  :"Uses the heating share entered in the energy baseline.";
 $("net").textContent=money(result.net);
 const horizons=$("horizons");horizons.replaceChildren();
 for(const years of [5,10,20]){
  const row=document.createElement("div"),label=document.createElement("span"),value=document.createElement("b");
  label.textContent=years+" years";value.textContent=money(result.net*years-result.upfront);
  row.append(label,value);horizons.append(row);
 }
 
 $("netNote").textContent=selected.length?"Compared with your current setup":"Select an upgrade to compare";
 $("upfront").textContent=money(result.upfront);
 $("payback").textContent=result.payback===null?"—":number(result.payback)+" years";
 $("billChange").textContent=money(-result.billSaving)+"/yr";
 $("avoided").textContent=money(result.avoided)+"/yr";
 $("recurring").textContent=money(result.recurring)+"/yr";
 for(const k of Object.keys(U.upgrades)){
  const active=selected.includes(k),ok=U.compatible(k,comparison),one=U.calculate(comparison,[k],settings);
  $("upgrade-"+k).classList.toggle("on",active);
  $("impact-"+k).textContent=ok?("On its own · "+money(one.net)+"/yr net"+(one.payback===null?"":" · "+number(one.payback)+" yr payback")):("Requires "+(k==="ashp"?"space heating":"a gas boiler"));
  const b=$("toggle-"+k);b.disabled=!ok;b.textContent=active?"Remove from scenario":"Add to scenario";b.setAttribute("aria-pressed",String(active));
 }
 $("resetUpgrades").disabled=!selected.length;
}
$("layoutHeatToggle").onchange=e=>{layoutHeat=e.target.checked;persist();updateImpact();};
$("importBill").onclick=()=>{
 const p=read(E.sessionKey)?.result?.p;
 if(!p){$("baselineNote").textContent="Complete a forecast first to import a bill.";return;}
 const n=Math.max(1,(E.date(p.end)-E.date(p.start))/86400000+1);
 Object.assign(baseline,{system:p.mode,electric:Math.round(p.eu*365/n),gas:Math.round(p.gu*365/n),er:p.er,gr:p.gr||baseline.gr});
 epc=p.epc;selected=selected.filter(k=>U.compatible(k,baseline));persist();baselineForm();updateImpact();draw();
 $("baselineNote").textContent="Imported and annualised the latest bill. Adjust for seasonal differences.";
};
$("resetUpgrades").onclick=()=>{selected=[];persist();updateImpact();draw();};
$("save").onclick=()=>{
 const rooms=spaces.filter(r=>r.type!=="stairs").map(r=>({id:String(r.id),name:r.name,w:r.w,l:r.d,temp:r.temp,hours:r.hours,x:r.x,y:r.y}));
 const month=E.nextMonth().start;
 if(!$("existingSolar").reportValidity())return;
 const plan={epc,system:baseline.system,efficiency:baseline.system==="gas"?baseline.eff/100:baseline.system==="heatpump"?baseline.cop:1,
 solar:+$("existingSolar").value,useForForecast:$("useLayout").checked,month,rooms};
 if(!E.validPlan(plan)){$("saveStatus").textContent="Add at least one heated space before saving.";return;}
 if(!write(E.planKey,plan)){$("saveStatus").textContent="Session storage is unavailable.";return;}
 persist();$("saveStatus").textContent="Saved in this tab. Return to the forecast to see the layout if the heating system matches.";
};
$("useLayout").onchange=()=>{$("saveStatus").textContent="Save to apply this setting.";};
draw();editor();baselineForm();renderCatalogue();updateImpact();$("undo").disabled=true;



