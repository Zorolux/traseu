/* Stare globală, configurare și constante partajate */
const $=id=>document.getElementById(id);
let maps=[],cur=null,start=null,manual=false,gpsOk=null,tok=0,tm=null;
const KEY="traseu_v2";
const M=()=>maps.find(m=>m.id===cur);
const newMap=(name,pts)=>({id:Date.now()+Math.random(),name,pts,done:[],sel:new Set(),q:"",rt:cfg.rt==="1",last:null});

let navApp="google";try{navApp=localStorage.getItem("traseu_nav")||"google"}catch(e){}
let cfg={units:"km",voice:"1",rt:"0",theme:"sys",sl:"1",sg:"1",tr:"1",ord:"fast",earth:"0"};try{Object.assign(cfg,JSON.parse(localStorage.getItem("traseu_cfg")||"{}"))}catch(e){}
cfg.earth="0";
let ttKey="",ttOff=false,ttTrOff=false;try{ttKey=(localStorage.getItem("t2tt")||"").trim()}catch(e){}
