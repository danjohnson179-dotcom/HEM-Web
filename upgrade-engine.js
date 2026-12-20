(function(root){
"use strict";
const upgrades={
 boiler:{name:"New gas boiler",cost:3500,eff:92,fact:"A condensing boiler can use less gas for the same useful heat. Actual savings depend on the old boiler and flow temperature."},
 service:{name:"Boiler service",cost:110,improvement:0,fact:"A service can identify faults and maintain safe operation. Energy savings are uncertain and may be zero."},
 solar:{name:"Solar panels",cost:6500,yield:3600,self:45,fact:"Solar output varies with roof direction, shading and season. Only electricity used at home offsets your import rate here."},
 ashp:{name:"Air-source heat pump",cost:11000,cop:3,fact:"A heat pump moves heat from outside air. Seasonal performance depends on temperatures and the heating system."},
 ev:{name:"EV charger",cost:1000,ev:2400,publicRate:55,fact:"Home charging can replace paid public charging. A charger does not itself reduce the home's electricity use."}
};
const defaults={system:"gas",electric:2900,gas:12000,er:25,gr:6.5,eff:85,share:80,cop:3};
function calculate(b,selected,settings){
 const on=new Set(selected),s=settings;
 const heatFuel=b.system==="gas"?"gas":b.system==="none"?null:"electric";
 const oldEff=b.system==="heatpump"?(b.cop||3):b.system==="electric"?1:b.eff/100;
 const heatInput=heatFuel?b[heatFuel]*b.share/100:0, useful=heatInput*oldEff;
 let electric=b.electric,gas=b.gas;
 if(heatFuel) {if(heatFuel==="gas")gas-=heatInput;else electric-=heatInput;}
 let newFuel=heatFuel,newInput=heatInput;
 if(on.has("ashp")&&heatFuel){newFuel="electric";newInput=useful/s.ashp.cop;}
 else if(on.has("boiler")&&b.system==="gas"){newInput=useful/(s.boiler.eff/100);}
 else if(on.has("service")&&b.system==="gas"){newInput=useful/Math.min(1,oldEff*(1+s.service.improvement/100));}
 if(newFuel==="gas")gas+=newInput;
 if(newFuel==="electric")electric+=newInput;
 const ev=on.has("ev")?s.ev.ev:0;
 electric+=ev;
 const solar=on.has("solar")?Math.min(electric,s.solar.yield*s.solar.self/100):0;
 const imports=Math.max(0,electric-solar),baseline=b.electric*b.er/100+b.gas*b.gr/100;
 const bill=imports*b.er/100+gas*b.gr/100;
 const recurring=on.has("service")?s.service.cost:0;
 const avoided=on.has("ev")?ev*s.ev.publicRate/100:0;
 const upfront=[...on].filter(k=>k!=="service").reduce((a,k)=>a+s[k].cost,0);
 const billSaving=baseline-bill,net=billSaving+avoided-recurring;
 return {imports,gas,solar,bill,baseline,billSaving,avoided,recurring,net,upfront,payback:net>0&&upfront>0?upfront/net:null,useful};
}
function compatible(key,base){if(key==="ashp")return base.system!=="none";return !["boiler","service"].includes(key)||base.system==="gas";}
function toggle(list,key){
 const a=new Set(list);
 if(a.has(key)){a.delete(key);return [...a];}
 if(["boiler","service","ashp"].includes(key))for(const k of ["boiler","service","ashp"])a.delete(k);
 a.add(key);return [...a];
}
const api={upgrades,defaults,calculate,compatible,toggle};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.SunUpgrades=api;
})(typeof window!=="undefined"?window:globalThis);


