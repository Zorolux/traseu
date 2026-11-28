/* Pornirea aplicației */
/* ---------- pornire ---------- */
applyTheme();load();render();setSnap("half",false);fitTop();setTimeout(fitTop,400);paintLoc();paintAsk();try{if(!localStorage.getItem("traseu_seen"))setTimeout(()=>openSheet("v-ob"),700)}catch(e){}
let retried=false;
document.addEventListener("pointerdown",()=>{if(!retried&&gpsOk===false&&!manual){retried=true;getLoc(true).then(ok=>{if(ok&&M()&&anySel())plan(100)})}},{passive:true});
autoLoc().then(()=>{if(M()&&anySel())plan(100)});
