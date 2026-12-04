/* Setări și temă */
/* ---------- setări ---------- */
function applyTheme(){
  const R=document.documentElement,t=cfg.theme,h=new Date().getHours();
  if(t==="sys")R.removeAttribute("data-theme");
  else R.setAttribute("data-theme",t==="time"?(h>=19||h<7?"dark":"light"):t);
  applyMapStyle();
}
const darkMode=matchMedia("(prefers-color-scheme: dark)");
if(darkMode.addEventListener)darkMode.addEventListener("change",()=>applyMapStyle());
else if(darkMode.addListener)darkMode.addListener(()=>applyMapStyle());
function paintCfg(){
  [["cu","units"],["cs","sl"],["csg","sg"],["ctr","tr"],["cord","ord"],["cv","voice"],["cr","rt"],["ct","theme"]].forEach(([id,k])=>document.querySelectorAll("#"+id+" .pill").forEach(b=>{
    b.classList.toggle("on",b.dataset.v===cfg[k]);
    b.onclick=()=>{
      cfg[k]=b.dataset.v;
      try{localStorage.setItem("traseu_cfg",JSON.stringify(cfg))}catch(e){}
      paintCfg();applyTheme();applyMapStyle();
      const m=M();if(m)render();
    };
  }));
}
setInterval(applyTheme,600000);
function clearSheetInlineStyles(){
  const sh=$("sh");if(!sh)return;
  ["display","visibility","opacity","pointer-events","z-index"].forEach(p=>sh.style.removeProperty(p));
}
/* Older versions forced inline opacity on the backdrop; restore the CSS-driven close behavior. */
if(typeof closeSheet==="function"){
  const originalCloseSheet=closeSheet;
  closeSheet=function(){originalCloseSheet();clearSheetInlineStyles()};
}
function showSettings(){
  clearSheetInlineStyles();
  if(typeof openSheet==="function")openSheet("v-set");
}
const header=$("top");
if(header)header.hidden=false;
document.addEventListener("click",e=>{
  const button=e.target&&e.target.closest?e.target.closest("#stg"):null;
  if(!button)return;
  e.preventDefault();e.stopPropagation();
  if(e.stopImmediatePropagation)e.stopImmediatePropagation();
  showSettings();
},true);
document.addEventListener("pointerup",e=>{
  const button=e.target&&e.target.closest?e.target.closest("#stg"):null;
  if(!button)return;
  e.preventDefault();e.stopPropagation();
  if(e.stopImmediatePropagation)e.stopImmediatePropagation();
  showSettings();
},true);
const settingsButton=$("stg");
if(settingsButton)settingsButton.onclick=showSettings;
const bind=(id,fn)=>{const el=$(id);if(el)el.onclick=fn};
bind("tdemo",()=>{if(typeof startTrafficDemo==="function")startTrafficDemo()});
bind("sgrefresh",()=>{if(typeof refreshRoadData==="function")refreshRoadData()});
bind("gd",()=>openSheet("v-ob"));
bind("obk",()=>{try{localStorage.setItem("traseu_seen","1")}catch(e){}closeSheet()});
bind("b3o",()=>{
  if(!gm||!curSU){toast("Harta TomTom nu e activă (lipsește cheia sau nu s-a încărcat).",5000);return}
  closeSheet();osmBuildings("");gm.easeTo({pitch:Math.max(gm.getPitch(),55),zoom:Math.max(gm.getZoom(),16),duration:700});
});
bind("dbg",()=>{
  let t;try{t=gm?diag3d():"Harta nu e pornită încă."}catch(e){t="Eroare diagnostic: "+e.message}
  const o=$("dbgo");if(!o)return;o.style.display="block";o.value=t;o.focus();o.select();
  try{navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}
});
bind("rm",()=>{if(confirm("Ștergi hărțile, progresul și setările?")){try{localStorage.clear()}catch(e){}location.reload()}});
/* Overspeed alert: a separate red circular warning alongside the speedometer. */
const overspeed=document.createElement("div");
overspeed.id="overspeed";
overspeed.textContent="!";
overspeed.setAttribute("role","status");
overspeed.setAttribute("aria-label","Depășești limita de viteză pe sectorul curent");
overspeed.hidden=true;
document.body.appendChild(overspeed);
const alertStyle=document.createElement("style");
alertStyle.textContent="#overspeed{position:fixed;left:92px;bottom:calc(99px + env(safe-area-inset-bottom,0px));z-index:61;width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:#ff3b30;color:#fff;border:3px solid #fff;box-shadow:0 3px 14px rgba(0,0,0,.4);font:800 30px/1 system-ui,sans-serif;pointer-events:none}#overspeed[hidden]{display:none!important}@media (orientation:landscape) and (max-height:600px){#overspeed{left:auto;right:calc(14px + 78px + 12px + env(safe-area-inset-right,0px));bottom:calc(19px + env(safe-area-inset-bottom,0px));width:54px;height:54px}}";
document.head.appendChild(alertStyle);
if(typeof paintLim==="function"){
  const originalPaintLim=paintLim;
  paintLim=function(sp){
    originalPaintLim(sp);
    const over=!!(nav.on&&nav.lim&&cfg.sl!=="0"&&sp*3.6>nav.lim+3);
    overspeed.hidden=!over;
  };
}
