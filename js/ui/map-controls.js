/* Butoane hartă (satelit, 3D, locația mea) și recentrare în navigare */
$("f4").textContent=cfg.earth==="1"?"🗺":"🛰";
$("f4").onclick=()=>{
  if(!gm)return;cfg.earth=cfg.earth==="1"?"0":"1";try{localStorage.setItem("traseu_cfg",JSON.stringify(cfg))}catch(e){}
  const on=cfg.earth==="1";$("f4").textContent=on?"🗺":"🛰";
  if(on)toast("Satelit 3D: dă zoom ≥15 și înclină harta ca să vezi clădirile.",7000);
  gmReady=false;recolored=false;earthErr=0;gm.once("style.load",()=>gm.easeTo({pitch:on?55:0,duration:900}));gm.setStyle(baseStyle(),{diff:false});styleWatch();
  if(on)setTimeout(()=>{if(cfg.earth==="1"&&gm&&gmReady&&!(gm.getSource("sat")&&gm.isSourceLoaded("sat")))revertEarth("Imaginile din satelit nu s-au încărcat. Am revenit la harta obișnuită.")},14000);
};
$("f3").onclick=()=>{if(!gm)return;const on=gm.getPitch()<10;gm.easeTo({pitch:on?58:0,duration:600});$("f3").textContent=on?"2D":"3D"};
$("fab").onclick=async()=>{await getLoc(false);if(start&&gm)gm.easeTo({center:[start.lon,start.lat],zoom:15})};
function zbPaint(){const b=$("nzc");if(!b)return;b.hidden=!nav.ov}
function holdOv(user){if(user&&nav.fit){nav.fit=0;clearTimeout(nav.ovt);$("nvo").classList.remove("on")}if(!nav.ov){nav.ov=1;zbPaint()}}
function endOv(){clearTimeout(nav.ovt);nav.ov=0;nav.fit=0;$("nvo").classList.remove("on");camIntro();zbPaint()}
$("nvo").onclick=()=>{if(nav.fit){endOv();return}nav.ov=1;nav.fit=1;$("nvo").classList.add("on");zbPaint();
  if(nav.geo.length){
    if(m3){gm.getSource("nrt").setData(rtData());m3.jumpTo({padding:{top:0,bottom:0,left:0,right:0}});const b=new maplibregl.LngLatBounds();nav.geo.forEach(c=>b.extend([c[1],c[0]]));
      m3.fitBounds(b,ORI?{padding:{top:40,bottom:40,left:Math.min(innerWidth*.40,340)+34,right:40},pitch:0,bearing:0,duration:700}:{padding:{top:170,bottom:150,left:40,right:40},pitch:0,bearing:0,duration:700})}
  }
  clearTimeout(nav.ovt);nav.ovt=setTimeout(endOv,12000)};
