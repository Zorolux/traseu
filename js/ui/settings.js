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
function showSettings(){
  const overlay=$("sh");
  const view=$("v-set");
  if(!overlay||!view)return;
  document.querySelectorAll(".vw").forEach(x=>{x.hidden=x!==view});
  overlay.hidden=false;
  overlay.classList.add("on");
  overlay.style.setProperty("display","block","important");
  overlay.style.setProperty("visibility","visible","important");
  overlay.style.setProperty("opacity","1","important");
  overlay.style.setProperty("pointer-events","auto","important");
  overlay.style.setProperty("z-index","2000","important");
  try{paintCfg()}catch(e){console.error("Nu s-au putut inițializa setările",e)}
}
/* Keep the app header visible and above the map. */
const header=$("top");
if(header){
  header.hidden=false;
  header.style.setProperty("display","block","important");
  header.style.setProperty("visibility","visible","important");
  header.style.setProperty("position","fixed","important");
  header.style.setProperty("top","0","important");
  header.style.setProperty("left","0","important");
  header.style.setProperty("right","0","important");
  header.style.setProperty("z-index","1000","important");
}
/* Handle touch and click at document capture so other UI handlers can't swallow Settings. */
function handleSettingsActivation(e){
  const button=e.target&&e.target.closest?e.target.closest("#stg"):null;
  if(!button)return;
  e.preventDefault();
  e.stopPropagation();
  if(e.stopImmediatePropagation)e.stopImmediatePropagation();
  showSettings();
}
document.addEventListener("pointerup",handleSettingsActivation,true);
document.addEventListener("click",handleSettingsActivation,true);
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
