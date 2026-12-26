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
  if(!gm||!gmReady){toast("Harta nu este gata încă.",5000);return}
  closeSheet();osmBuildings("");gm.easeTo({pitch:Math.max(gm.getPitch(),55),zoom:Math.max(gm.getZoom(),16),duration:700});
});
bind("dbg",()=>{
  let t;try{t=gm?diag3d():"Harta nu e pornită încă."}catch(e){t="Eroare diagnostic: "+e.message}
  const o=$("dbgo");if(!o)return;o.style.display="block";o.value=t;o.focus();o.select();
  try{navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}
});
bind("rm",()=>{if(confirm("Ștergi hărțile, progresul și setările?")){try{localStorage.clear()}catch(e){}try{caches.delete("traseu-road")}catch(e){}location.reload()}});
