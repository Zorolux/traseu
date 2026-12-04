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
/* Keep the app header visible and above the map, even after a demo/navigation state. */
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
/* Make Settings work via a capture-phase listener, independently of other handlers. */
document.addEventListener("click",e=>{
  const button=e.target&&e.target.closest?e.target.closest("#stg"):null;
  if(!button)return;
  e.preventDefault();e.stopImmediatePropagation();
  const overlay=$("sh");
  if(!overlay)return;
  if(typeof openSheet==="function")openSheet("v-set");
  else{
    document.querySelectorAll(".vw").forEach(x=>x.hidden=x.id!=="v-set");
    overlay.classList.add("on");
  }
},true);
const settingsButton=$("stg");
if(settingsButton)settingsButton.onclick=()=>{if(typeof openSheet==="function")openSheet("v-set")};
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
