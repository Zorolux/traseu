/* Setări și temă */
/* ---------- setări ---------- */
function applyTheme(){const R=document.documentElement,t=cfg.theme,h=new Date().getHours();
  if(t==="sys")R.removeAttribute("data-theme");else R.setAttribute("data-theme",t==="time"?(h>=19||h<7?"dark":"light"):t);applyMapStyle()}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>applyMapStyle());
function paintCfg(){[["cu","units"],["cs","sl"],["csg","sg"],["ctr","tr"],["cord","ord"],["cv","voice"],["cr","rt"],["ct","theme"]].forEach(([id,k])=>document.querySelectorAll("#"+id+" .pill").forEach(b=>{
  b.classList.toggle("on",b.dataset.v===cfg[k]);
  b.onclick=()=>{cfg[k]=b.dataset.v;try{localStorage.setItem("traseu_cfg",JSON.stringify(cfg))}catch(e){}paintCfg();applyTheme();applyMapStyle();const m=M();if(m)render()}}))}
setInterval(applyTheme,600000);
$("stg").onclick=()=>openSheet("v-set");
$("tdemo").onclick=startTrafficDemo;
$("sgrefresh").onclick=refreshRoadData;
$("gd").onclick=()=>openSheet("v-ob");
$("obk").onclick=()=>{try{localStorage.setItem("traseu_seen","1")}catch(e){}closeSheet()};
try{$("b3o").onclick=()=>{if(!gm||!curSU){toast("Harta TomTom nu e activă (lipsește cheia sau nu s-a încărcat).",5000);return}closeSheet();osmBuildings("");gm.easeTo({pitch:Math.max(gm.getPitch(),55),zoom:Math.max(gm.getZoom(),16),duration:700})}}catch(e){}
try{$("dbg").onclick=()=>{let t;try{t=gm?diag3d():"Harta nu e pornită încă."}catch(e){t="Eroare diagnostic: "+e.message}const o=$("dbgo");o.style.display="block";o.value=t;o.focus();o.select();try{navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}}}catch(e){}
$("rm").onclick=()=>{if(confirm("Ștergi hărțile, progresul și setările?")){try{localStorage.clear()}catch(e){}location.reload()}};
