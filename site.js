"use strict";
(function(){
 const input=document.getElementById("siteQuery"),list=document.getElementById("searchResults"),status=document.getElementById("searchStatus");
 const navPage=location.pathname.endsWith("home-builder.html")?"home-builder.html":"index.html#builder";
 document.querySelectorAll(".site-nav a").forEach(a=>{if(a.getAttribute("href")===navPage&&!location.pathname.endsWith("legal.html"))a.setAttribute("aria-current","page");});
 const pages=[
 ["Forecast builder","index.html#builder","monthly bill usage tariff home estimate"],
 ["Calculation method","index.html#method","algorithm formulas heating degree days assumptions"],
 ["Data sources","index.html#sources","weather open meteo grid electricity generation neso api"],
 ["Home Studio","home-builder.html","beta interactive house rooms design"],
 ["Design your home","home-builder.html#design","floor plan rooms hallway bathroom stairs thermostat epc"],
 ["Explore upgrades","home-builder.html#upgrades","cost savings payback comparison"],
 ["New gas boiler","home-builder.html#upgrade-boiler","heating gas replacement efficiency"],
 ["Boiler service","home-builder.html#upgrade-service","maintenance heating"],
 ["Solar panels","home-builder.html#upgrade-solar","photovoltaic generation rooftop electricity"],
 ["Air-source heat pump","home-builder.html#upgrade-ashp","ashp heating cop"],
 ["EV charger","home-builder.html#upgrade-ev","electric vehicle car charging"],
 ["Use home layout","home-builder.html#layout-forecast","save room model solar forecast"],
 ["Terms & Conditions","legal.html#terms","legal agreement rules"],
 ["Acceptable Use Policy","legal.html#acceptable-use","legal prohibited behaviour"],
 ["Privacy Policy","legal.html#privacy","personal data storage cookies information rights"]
 ];
 let matches=[],active=-1;
 function close(){list.hidden=true;input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");active=-1;}
 function highlight(){
  [...list.querySelectorAll("a")].forEach((a,i)=>a.setAttribute("aria-selected",String(i===active)));
  if(active>=0)input.setAttribute("aria-activedescendant","search-option-"+active);else input.removeAttribute("aria-activedescendant");
 }
 function show(){
  const words=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  matches=words.length?pages.filter(p=>words.every(w=>(p[0]+" "+p[2]).toLowerCase().includes(w))).slice(0,8):pages.slice(0,5);
  list.replaceChildren();active=-1;
  if(!matches.length){const p=document.createElement("p");p.className="search-empty";p.textContent="No matching pages. Try “solar” or “forecast”.";list.append(p);}
  matches.forEach((p,i)=>{
   const a=document.createElement("a");a.href=p[1];a.id="search-option-"+i;a.setAttribute("role","option");a.setAttribute("aria-selected","false");a.textContent=p[0];
   a.addEventListener("click",()=>{close();input.value="";});list.append(a);
  });
  list.hidden=false;input.setAttribute("aria-expanded","true");status.textContent=matches.length+" results available.";
 }
 input.addEventListener("input",show);input.addEventListener("focus",show);
 input.addEventListener("keydown",e=>{
  if(e.key==="Escape"){close();return;}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
   e.preventDefault();if(list.hidden)show();if(!matches.length)return;
   active=active<0?(e.key==="ArrowDown"?0:matches.length-1):(active+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length;highlight();
  }else if(e.key==="Enter"&&!list.hidden&&matches.length){
   e.preventDefault();list.querySelectorAll("a")[active<0?0:active]?.click();
  }
 });
 document.addEventListener("pointerdown",e=>{if(!e.target.closest(".site-search"))close();});
 document.addEventListener("focusin",e=>{if(!e.target.closest(".site-search"))close();});
 document.addEventListener("keydown",e=>{
  if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName)&&!document.querySelector("dialog[open]")){
   e.preventDefault();input.focus();
  }
 });
 const keys=["sun-solutions-v32-session","sun-solutions-home-plan-v1","sun-solutions-home-draft-v1","sun-solutions-studio-v1","sun-solutions-agreement-v1"];
 document.querySelector("[data-clear-local]")?.addEventListener("click",()=>{
  if(!window.confirm("Clear this tab’s saved forecast, home layout and studio scenario?"))return;
  try{keys.forEach(k=>sessionStorage.removeItem(k));}catch{}
  location.reload();
 });
 if(/(?:^|\/)legal\.html$/.test(location.pathname))return;
 let agreed=false;try{agreed=sessionStorage.getItem(keys[4])==="accepted";}catch{}
 if(agreed)return;
 const dialog=document.createElement("dialog");dialog.className="agreement-dialog";dialog.setAttribute("aria-labelledby","agreementTitle");
 dialog.innerHTML='<h2 id="agreementTitle">Welcome to Sun Solutions</h2><p>To use the forecast and Home Studio, please agree to the <a href="legal.html#terms" target="_blank" rel="noopener">Terms &amp; Conditions</a> and <a href="legal.html#acceptable-use" target="_blank" rel="noopener">Acceptable Use Policy</a>.</p><p>Read how temporary data and external services are handled in the <a href="legal.html#privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p><div class="dialog-actions"><button type="button" class="primary" id="agreeButton">I agree and continue</button><a href="legal.html#terms">Read the policies</a></div>';
 document.body.append(dialog);
 dialog.addEventListener("cancel",e=>e.preventDefault());
 dialog.querySelector("#agreeButton").onclick=()=>{
  try{sessionStorage.setItem(keys[4],"accepted");}catch{}
  dialog.close();dialog.remove();
 };
 if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
})();

