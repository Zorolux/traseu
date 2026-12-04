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
/* Keep the app header available even if a preview left its hidden flag set. */
const header=$("top");
if(header){
  header.hidden=false;
  const headerVisibilityFix=document.createElement("style");
  headerVisibilityFix.textContent="#top[hidden]{display:block!important}";
  document.head.appendChild(headerVisibilityFix);
}
/* Bind the primary action before optional controls so missing markup can't disable Settings. */
const settingsButton=$("stg");
if(settingsButton)settingsButton.onclick=()=>openSheet("v-set");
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
