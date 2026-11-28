/* Revenire în aplicație și reluare navigare */
/* ---------- revenire în aplicație + reluare navigare ---------- */
function saveNav(){
  try{if(!nav.on||!nav.tgt)return;const m=M();localStorage.setItem("traseu_nav",JSON.stringify({ts:Date.now(),single:!!nav.single,mapId:m&&m.id,gq:(nav.gq||[]).map(x=>({lat:x.lat,lon:x.lon,name:x.name||""})),tgt:{lat:nav.tgt.lat,lon:nav.tgt.lon,name:nav.tgt.name||""}}))}catch(e){}
}
setInterval(()=>{if(nav.on)saveNav()},15000);
let resumeT=0;
function resumeApp(){
  if(Date.now()-resumeT<800)return;resumeT=Date.now();
  try{if(gm){gm.resize();gm.triggerRepaint()}}catch(e){}
  try{if(gm&&gmReady&&curSU&&!gm.getSource("rt")){gmReady=false;gm.setStyle(baseStyle(),{diff:false});styleWatch()}}catch(e){}
  if(!nav.on)return;
  /* pornesc din nou urmărirea GPS, resetez interpolarea și camera, apoi aliniez poziția la traseu */
  try{if(nav.w!=null)navigator.geolocation.clearWatch(nav.w)}catch(e){}
  nav.w=navigator.geolocation.watchPosition(onPos,()=>{$("nvx").textContent="Semnal GPS slab"},{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
  nav.lt=0;nav.ft=performance.now();nav.pv=null;nav.fx=0;nav.ov=0;nav.fit=0;nav.busy=0;clearTimeout(nav.ovt);try{zbPaint()}catch(e){}
  try{$("nvo").classList.remove("on")}catch(e){}
  cancelAnimationFrame(nav.raf2);nav.raf2=requestAnimationFrame(tick);
  try{navigator.geolocation.getCurrentPosition(pos=>{if(nav.on)onPos(pos)},()=>{},{enableHighAccuracy:true,maximumAge:5000,timeout:8000})}catch(e){}
  try{camIntro()}catch(e){}
  nav.tfAt=0;navTraffic(true);
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)resumeApp()});
window.addEventListener("pageshow",e=>{if(e.persisted)resumeApp()});
window.addEventListener("focus",()=>resumeApp());
/* dacă pagina a fost reîncărcată de sistem cât ai fost în altă aplicație, reiau navigarea singură (maxim 15 minute) */
setTimeout(async()=>{
  let o=null;try{o=JSON.parse(localStorage.getItem("traseu_nav")||"null")}catch(e){}
  if(!o||!o.tgt||Date.now()-o.ts>15*60000||nav.on)return;
  const m=maps.find(k=>k.id===o.mapId)||M();if(!m)return;cur=m.id;
  toast("Reiau navigarea către "+(o.tgt.name||"destinație")+"… (Oprește ca să renunți)",6000);
  try{
    if(!o.single){await autoLoc();await compute();if(m.last&&m.last.route[1]){await startNav();return}}
    await startNav(o.gq&&o.gq.length?{...o.tgt,gq:o.gq}:o.tgt);
  }catch(e){}
},1500);
async function liveCheck(){
  const m=M(),r=m&&m.last;
  if(!r||!r.live||!ttKey||ttOff||lcBusy||r.route.length<2||r.route.length>150)return;
  lcBusy=true;
  try{
    const q=r.route.map(p=>p.lat+","+p.lon).join(":");
    const rr=await ttRoute(r.route,true);
    if(ttBad(rr)||!rr.ok)return;
    const jj=await rr.json(),R=jj.routes&&jj.routes[0];
    if(!R||!R.summary||!R.legs||R.legs.length!==r.legs.length||M()!==m||m.last!==r)return;
    r.dur=R.summary.travelTimeInSeconds;r.delay=R.summary.trafficDelayInSeconds||0;r.hot=ttHot(R);try{r.tf=tfOnGeo(ttSegs(R),r.geo,0);tfPlan=tfPlanFrom(r);applyTf()}catch(e){}
    r.legs=r.legs.map((l,i)=>({...l,duration:R.legs[i].summary.travelTimeInSeconds,delay:R.legs[i].summary.trafficDelayInSeconds||0}));
    save();paintLive(r);delayWatch(r);
  }catch(e){}finally{lcBusy=false;lcAt=Date.now()}
}
setInterval(()=>{if(!document.hidden)liveCheck()},240000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-lcAt>120000)liveCheck()});
try{
  const k=$("ttk");k.value=ttKey;
  k.onchange=()=>{if(gm)gm._ttf=0;ttTrOff=false;ttKey=k.value.trim();try{localStorage.setItem("t2tt",ttKey)}catch(e){}ttOff=false;ttCache.clear();try{trafficApply();applyMapStyle()}catch(e){}plan(200)};
  $("ctr").addEventListener("click",()=>setTimeout(()=>{try{trafficApply();applyTf()}catch(e){}},60));
  $("cord").addEventListener("click",()=>setTimeout(()=>plan(150),60));
}catch(e){}
try{$("nvmb").onclick=()=>{const q=$("nvmn");q.classList.toggle("open");clearTimeout(q._t);if(q.classList.contains("open"))q._t=setTimeout(()=>q.classList.remove("open"),7000)}}catch(e){}
