/* Panou glisant cu 3 poziții */
/* ---------- panou glisant (3 poziții) ---------- */
const peek=()=>["sgr","stabs","ask","bar"].reduce((a,id)=>a+$(id).offsetHeight,0)+18;
const SN={peek:()=>peek(),half:()=>innerHeight*.5,full:()=>innerHeight*.88};
let snap="half",dg=null;
function sheetPx(){return $("sheet").hidden?0:SN[snap]()}
function setSnap(k,anim=true){snap=k;const sh=$("sheet");
  if(LS()){sh.style.height="";sh.style.transition="none";sh.style.transform="none";$("rb").style.bottom="14px";$("rb").style.display="";return}sh.style.height=Math.round(innerHeight*.88)+"px";sh.style.transition=anim?"":"none";sh.style.transform="translateY("+(innerHeight*.88-SN[k]())+"px)";
  $("rb").style.bottom=(SN[k]()+14)+"px";$("rb").style.display=k==="full"?"none":""}
["sgr","bar"].forEach(id=>{const el=$(id);
  el.addEventListener("touchstart",e=>{if(LS())return;dg={y:e.touches[0].clientY,t:SN[snap](),mv:0,v:null};$("sheet").style.transition="none"},{passive:true});
  el.addEventListener("touchmove",e=>{if(!dg)return;const dy=e.touches[0].clientY-dg.y;dg.mv=Math.max(dg.mv,Math.abs(dy));
    dg.v=Math.max(peek(),Math.min(innerHeight*.88,dg.t-dy));$("sheet").style.transform="translateY("+(innerHeight*.88-dg.v)+"px)"},{passive:true});
  el.addEventListener("touchend",()=>{if(!dg)return;const d=dg;dg=null;
    if(d.mv<8){setSnap(id==="sgr"?(snap==="full"?"half":snap==="half"?"peek":"half"):snap);return}
    const o=[["peek",peek()],["half",innerHeight*.5],["full",innerHeight*.88]].sort((a,b)=>Math.abs(a[1]-d.v)-Math.abs(b[1]-d.v));setSnap(o[0][0])})});
function fitTop(){const t=$("top");if(t)document.documentElement.style.setProperty("--th",t.offsetHeight+"px")}
addEventListener("resize",()=>{ORI=LS();setSnap(snap,false);fitTop()});
