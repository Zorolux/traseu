/* Stare globală, configurare și constante partajate */
const $=id=>document.getElementById(id);
let maps=[],cur=null,start=null,manual=false,gpsOk=null,tok=0,tm=null;
const KEY="traseu_v2";
/* OSRM: serverul FOSSGIS are date OSM proaspete (sensuri unice la zi), așa că e primul.
   Serverul demo project-osrm.org are date vechi: rămâne doar rezervă, dacă FOSSGIS nu răspunde. */
const OSRM=["https://routing.openstreetmap.de/routed-car","https://router.project-osrm.org"];
async function osrmGet(path,ms){
  let err;
  for(const base of OSRM){
    const c=new AbortController(),to=setTimeout(()=>c.abort(),ms||8000);
    try{const j=await(await fetch(base+path,{signal:c.signal})).json();if(j.code==="Ok")return j;err=new Error(j.code)}
    catch(e){err=e}finally{clearTimeout(to)}
  }
  throw err;
}
const M=()=>maps.find(m=>m.id===cur);
const newMap=(name,pts)=>({id:Date.now()+Math.random(),name,pts,done:[],sel:new Set(),q:"",rt:cfg.rt==="1",last:null});

let navApp="google";try{navApp=localStorage.getItem("traseu_nav")||"google"}catch(e){}
let cfg={units:"km",voice:"1",rt:"0",theme:"sys",sl:"1",sg:"1",tr:"1",ord:"fast",earth:"0"};try{Object.assign(cfg,JSON.parse(localStorage.getItem("traseu_cfg")||"{}"))}catch(e){}
cfg.earth="0";
let ttKey="",ttOff=false,ttTrOff=false;try{ttKey=(localStorage.getItem("t2tt")||"").trim()}catch(e){}
