(function(root){
"use strict";
const DAY=86400000, climate=[4,4,6,8,11,14,16,16,13,10,7,4];
const losses={A:.45,B:.65,C:.85,D:1.05,E:1.35,F:1.65,G:2,unknown:1.1};
const labels={gas:"Gas boiler",electric:"Electric heating",heatpump:"Heat pump",none:"No space heating"};
const planKey="sun-solutions-home-plan-v1",draftKey="sun-solutions-home-draft-v1",sessionKey="sun-solutions-v32-session";
const iso=d=>d.toISOString().slice(0,10), date=s=>new Date(s+"T00:00:00Z");
const add=(s,n)=>iso(new Date(date(s).getTime()+n*DAY));
function nextMonth(now=new Date()){
 const y=now.getUTCFullYear(),m=now.getUTCMonth();
 const start=iso(new Date(Date.UTC(y,m+1,1))),end=iso(new Date(Date.UTC(y,m+2,1)));
 return {start,n:Math.round((date(end)-date(start))/DAY)};
}
function outsideSeries(start,n,record){
 const live=new Map(record?.temps||[]),season=new Map(record?.seasonal||[]);
 return Array.from({length:n},(_,i)=>{
  const d=add(start,i),a=live.get(d),b=season.get(d);
  return Number.isFinite(a)?a:Number.isFinite(b)?b:climate[date(d).getUTCMonth()];
 });
}
function validPlan(p){
 return !!p&&Object.hasOwn(losses,p.epc)&&Object.hasOwn(labels,p.system)&&Array.isArray(p.rooms)&&p.rooms.length>0&&p.rooms.length<=12&&
 p.rooms.every(r=>typeof r.name==="string"&&r.name.trim()&&Number.isFinite(r.w)&&r.w>=1&&r.w<=10&&Number.isFinite(r.l)&&r.l>=1&&r.l<=10&&
 Number.isFinite(r.temp)&&r.temp>=12&&r.temp<=30&&Number.isFinite(r.hours)&&r.hours>=0&&r.hours<=24)&&
 Number.isFinite(p.efficiency)&&p.efficiency>0&&Number.isFinite(p.solar)&&p.solar>=0;
}
function estimateRooms(p,temps,shift=0){
 if(!validPlan(p)||!temps.length||p.system==="none")return null;
 const factor=losses[p.epc],eff=p.system==="electric"?1:p.efficiency;
 const rooms=p.rooms.map(r=>{
  const area=r.w*r.l;
  const degreeHours=temps.reduce((sum,t)=>sum+Math.max(0,r.temp+shift-t)*r.hours,0);
  const thermal=area*factor*degreeHours/1000;
  return {name:r.name,area,thermal,input:thermal/eff,loss:area*factor};
 });
 const sum=k=>rooms.reduce((a,r)=>a+r[k],0);
 return {rooms,area:sum("area"),thermal:sum("thermal"),input:sum("input"),loss:sum("loss"),factor,eff};
}
function energyMix(electric,gas,solar=0){
 const values=[["Grid electricity",electric,"#b94c23"],["Gas",gas,"#e3a43d"],["Self-used solar",solar,"#396a50"]];
 const total=values.reduce((a,x)=>a+Math.max(0,x[1]||0),0);
 return {total,items:values.map(([label,kwh,color])=>({label,kwh:Math.max(0,kwh||0),color,percent:total?Math.max(0,kwh||0)/total*100:0}))};
}
function read(storage,key){
 try{return JSON.parse(storage.getItem(key)||"null");}catch{return null;}
}
function write(storage,key,value){
 try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}
function remove(storage,key){try{storage.removeItem(key);}catch{}}
const api={climate,losses,labels,planKey,draftKey,sessionKey,iso,date,add,nextMonth,outsideSeries,validPlan,estimateRooms,energyMix,read,write,remove};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.SunEnergy=api;
})(typeof window!=="undefined"?window:globalThis);
