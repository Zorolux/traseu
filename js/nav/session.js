/* Limită de viteză, pornire/oprire navigare, poziție, ultimul punct atins */
/* ---------- limită de viteză (OpenStreetMap / Overpass) ---------- */
const IMPL={"RO:urban":50,"RO:rural":90,"RO:motorway":130};
function parseLimit(v){
  if(v==null||v==="")return null;
  const raw=String(v).split(";")[0].trim();if(IMPL[raw])return IMPL[raw];
  const m=raw.match(/^(\d+(?:[.,]\d+)?)\s*(mph|km\/?h|kmh)?$/i);if(!m)return null;
  const n=Number(m[1].replace(",","."));return Number.isFinite(n)?Math.round(n*(/^mph$/i.test(m[2]||"")?1.609344:1)):null;
}
function limitBearing(a,b){
  const r=Math.PI/180,p1=a.lat*r,p2=b.lat*r,dl=(b.lon-a.lon)*r;
  const y=Math.sin(dl)*Math.cos(p2),x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);
  return(Math.atan2(y,x)/r+360)%360;
}
function limitForWay(w,heading){
  const t=w.tags||{},base=parseLimit(t.maxspeed),fw=parseLimit(t["maxspeed:forward"]),bw=parseLimit(t["maxspeed:backward"]);
  if(fw==null&&bw==null)return base;
  if(heading==null)return base??fw??bw;
  const g=w.geometry;if(!g||g.length<2)return base;
  const bearing=limitBearing({lat:g[0].lat,lon:g[0].lon},{lat:g[1].lat,lon:g[1].lon});
  const delta=Math.abs(((heading-bearing+540)%360)-180);
  return delta<=90?(fw??base):(bw??base);
}
function nearestWayLimit(ways,p,heading){
  let best=null,bd=Infinity;
  ways.forEach(w=>{
    if(!w.geometry||!w.geometry.length)return;
    const limit=limitForWay(w,heading);if(!limit)return;
    const sn=snapTo(p,w.geometry.map(g=>[g.lat,g.lon]));
    if(sn&&sn.d<bd){bd=sn.d;best={limit,way:w,d:sn.d}}
  });
  return best&&bd<=30?best:null;
}
function nearbySignLimit(elements,p,heading){
  let best=null;
  elements.forEach(el=>{
    if(el.type!=="node"||typeof el.lon!=="number"||typeof el.lat!=="number")return;
    const tags=el.tags||{},limit=parseLimit(tags["traffic_sign:maxspeed"]||tags.maxspeed);if(!limit)return;
    const pos={lat:el.lat,lon:el.lon},d=hav(p,pos);if(d>15||best&&d>=best.d)return;
    if(heading!=null&&d>3&&Math.abs(((heading-limitBearing(p,pos)+540)%360)-180)>100)return;
    best={limit,d};
  });
  return best;
}
/* Limite TomTom (Snap to Roads): o singură cerere pentru tot traseul; OpenStreetMap rămâne rezerva */
let ttSeg=[],ttSegGeo=null,ttSegAt=0,ttSegBusy=false,ttSegOff="";
function ttLimit(p){
  let best=null,bd=25;
  ttSeg.forEach(x=>{const sn=snapTo(p,x.g);if(sn&&sn.d<bd){bd=sn.d;best=x.v}});
  return best;
}
function ttPoints(geo,from){
  const pts=[];let len=0;
  for(let i=from;i<geo.length-1&&len<95000&&pts.length<4900;i++){
    const a=geo[i],b=geo[i+1],A={lat:a[0],lon:a[1]},B={lat:b[0],lon:b[1]},d=hav(A,B);
    if(!d)continue;
    const n=Math.max(1,Math.ceil(d/40)),h=Math.round(limitBearing(A,B));
    for(let k=0;k<n;k++)pts.push({type:"Feature",geometry:{type:"Point",coordinates:[+(a[1]+(b[1]-a[1])*k/n).toFixed(6),+(a[0]+(b[0]-a[0])*k/n).toFixed(6)]},properties:{heading:h}});
    len+=d;
  }
  return pts;
}
async function ttLoad(p){
  const geo=nav.geo;
  if(!ttKey||ttSegOff===ttKey||ttSegBusy||!geo||geo.length<2||Date.now()-ttSegAt<60000)return;
  if(geo===ttSegGeo&&(ttLimit(p)||Date.now()-ttSegAt<300000))return;
  /* traseu nou, dar deja acoperit: nu consum altă cerere */
  if(geo!==ttSegGeo&&ttSeg.length&&[0,.2,.4,.6,.8].every(f=>{const g=geo[Math.floor(f*(geo.length-1))];return ttLimit({lat:g[0],lon:g[1]})})){ttSegGeo=geo;return}
  const points=ttPoints(geo,Math.max(0,(nav.si0||0)-1));
  if(points.length<2)return;
  ttSegBusy=true;ttSegAt=Date.now();ttSegGeo=geo;
  const key=ttKey,ac=new AbortController(),timer=setTimeout(()=>ac.abort(),20000);
  try{
    const fields="{route{type,geometry{type,coordinates},properties{speedLimits{value,unit,type}}}}";
    const r=await fetch("https://api.tomtom.com/snapToRoads/1?key="+encodeURIComponent(key)+"&fields="+encodeURIComponent(fields)+"&vehicleType=PassengerCar&measurementSystem=metric",
      {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({points}),signal:ac.signal});
    if(r.status===403){ttSegOff=key;toast("Limite TomTom: cheia nu are acces la Snap to Roads API. Folosesc OpenStreetMap.",9000);return}
    if(!r.ok){toast("Limite TomTom indisponibile (HTTP "+r.status+"). Folosesc OpenStreetMap.",7000);return}
    const j=await r.json();
    ttSeg=(j.route||[]).map(x=>{const l=x.properties&&x.properties.speedLimits;
      return l&&l.value>0&&l.type!=="Recommended"&&x.geometry?{v:Math.round(l.value*(l.unit==="mph"?1.609344:1)),g:x.geometry.coordinates.map(c=>[c[1],c[0]])}:null}).filter(Boolean);
    toast(ttSeg.length?"Limite de viteză TomTom încărcate pentru traseu.":"TomTom nu are limite pe acest traseu. Folosesc OpenStreetMap.",4000);
  }catch(e){toast("Limite TomTom: eroare de rețea. Folosesc OpenStreetMap.",6000)}
  finally{clearTimeout(timer);ttSegBusy=false}
}
/* Limitele se calculează local din zona descărcată (vezi loadZone în road/signs.js) */
async function fetchLimit(p,heading){
  if(!nav.on||cfg.sl==="0")return;
  ttLoad(p);
  const tv=ttLimit(p);if(tv){nav.lim=tv;paintLim(nav.sp||0);return}
  await roadReady;
  let hit=zoneNear(p);
  if(!hit||hit.d>300){
    const wait=loadZone(p);
    if(hit)wait.then(z=>{if(z)applyLimit(z,nav.pos||p,heading)});
    else{
      const z=await wait;
      if(z)hit={z};
      else if(nav.on&&!zoneNear(p)&&roadError&&Date.now()-(nav.limitWarn||0)>60000){nav.limitWarn=Date.now();toast("Limita de viteză nu s-a putut actualiza acum: "+roadError+".",7000)}
    }
  }
  if(hit)applyLimit(hit.z,p,heading);else{nav.lim=null;paintLim(nav.sp||0)}
}
function applyLimit(z,p,heading){
  if(!nav.on||ttLimit(p))return;
  const ways=z.elements.filter(el=>el.type==="way"&&el.tags&&!/^(footway|path|steps|cycleway|pedestrian|track|bridleway|service)$/.test(el.tags.highway||""));
  const sign=nearbySignLimit(z.elements,p,heading),way=nearestWayLimit(ways,p,heading);
  nav.lim=sign?sign.limit:way?way.limit:null;
  paintLim(nav.sp||0);
}
function paintLim(sp){
  const L=nav.lim,show=!!L&&cfg.sl!=="0"&&nav.on;
  $("lim").hidden=!show;$("lim").classList.remove("over");if(!show){$("spd").classList.remove("over");return}
  const disp=cfg.units==="mi"?Math.round(L/1.609):L,over=sp*3.6>L;
  $("lim").textContent=disp;$("spd").classList.toggle("over",over);
  if(over&&Date.now()-(nav.al||0)>25000){nav.al=Date.now();speak("Limita de viteză este "+disp);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}}
}
async function startNav(t){
  const one=t&&typeof t.lat==="number"?t:null,m=M();
  if(!m||(!one&&(!m.last||!m.last.route[1]))||!navigator.geolocation)return;
  if(one){if(!manual)await getLoc(true);if(!start){toast("Setează mai întâi locația de start.",6000);openSheet();return}}
  closePc();try{exitGps()}catch(e){}document.body.classList.add("navon");nav.lim=null;nav.limitWarn=0;nav.al=0;nav.fx=0;nav.pv=null;nav.dOff=0;nav.on=1;try{gDraw()}catch(e){}nav.busy=0;nav.mute=cfg.voice!=="1"?1:0;nav.ov=0;nav.fit=0;nav.zo=0;nav.zk=0;nav.d3=1;nav.last=null;$("n3").textContent="3D";$("nvm").textContent=nav.mute?"🔇":"🔊";$("sheet").hidden=true;$("fab").hidden=true;$("f4").hidden=$("f3").hidden=true;nav.tgt=one||m.last.route[1];nav.hgL=null;nav.single=!!one;nav.gq=one&&one.gq?one.gq.slice():null;nav.pos=start;nav.v=0;nav.vf=0;nav.free=0;nav.s=0;nav.sf=0;nav.cum=[0];nav.L=0;nav.sM=[];nav.lt=0;nav.ui=0;nav.pi=-1;nav.stillT=0;nav.rr=0;nav.wrong=0;nav.off=0;
  $("nv").hidden=false;$("mapc").classList.add("fs");$("mx").hidden=true;$("nvd").textContent="Se calculează…";$("nvx").textContent="";$("nvn").textContent=nav.tgt.name||"Start";
  nav.tf=1;nav.tfAt=0;nav.hot=null;nav.dl0=0;nav.o0=0;nav.oLast=0;lastD=null;try{hideDly()}catch(e){}
  try{$("nvf").hidden=true;nvfK=nvfP="";nvfN=0}catch(e){}
  try{nav.wl=await navigator.wakeLock.request("screen")}catch(e){}
  try{await navLeg()}catch(e){$("nvd").textContent="Rută indisponibilă";$("nvx").textContent="Verifică internetul";return}
  enterNav(nav.pos||start);
  nav.w=navigator.geolocation.watchPosition(onPos,()=>{$("nvx").textContent="Semnal GPS slab"},{enableHighAccuracy:true,maximumAge:1000,timeout:20000});
  speak("Navigarea a pornit. "+instr(nav.steps[nav.si]));
  saveNav();navTraffic(true);
  /* limita pentru punctul de plecare, fără să aștept prima actualizare GPS */
  fetchLimit(nav.pos||start,null);
}
/* ca snapTo, dar preferă porțiunea de traseu parcursă în sensul în care merg (dus și întors pe aceeași stradă) */
function snapDir(p,geo,lo,hi,hg){
  if(hg==null)return snapTo(p,geo,lo,hi);
  let best=null,score=Infinity;
  for(let i=lo||0,e=Math.min(geo.length-1,hi==null?1e9:hi);i<e;i++){
    const x=snapTo(p,geo,i,i+1);if(!x)continue;
    const v=x.d+(Math.abs(((hg-x.brg+540)%360)-180)>100?40:0);
    if(v<score){score=v;best=x}
  }
  return best;
}
/* Ajuns = la capătul traseului și din sensul corect, nu doar aproape de punct (ex. pe sensul opus) */
function arrived(dist,hg){
  if(nav.geo.length<2)return dist<16;
  const left=nav.L-nav.sf,still=nav.stillT&&Date.now()-nav.stillT>5000;
  if(hg!=null)nav.hgL=hg;
  const a=ptAt(Math.max(0,nav.L-25)),b=ptAt(nav.L);
  if(nav.hgL!=null&&Math.abs(((nav.hgL-bear(a,b)+540)%360)-180)>100)return false;
  return(!nav.free&&left<=15&&dist<90)||(left<=60&&dist<30&&!!still);
}
async function onPos(pos){
  if(!nav.on||nav.busy)return;
  const acc=pos.coords.accuracy||20,now=Date.now();
  if(acc>80&&nav.fx&&now-nav.fx<8000)return;
  nav.fx=now;
  let p={lat:pos.coords.latitude,lon:pos.coords.longitude};
  let sp=pos.coords.speed;if(sp==null||sp<0)sp=nav.pv?hav(nav.pv.p,p)/Math.max(1,(now-nav.pv.t)/1000):0;
  const pvp=nav.pv&&nav.pv.p,rawP=p;nav.pv={p,t:now};
  let sn=null;if(nav.geo.length){const h0=pos.coords.heading,h1=h0!=null&&!isNaN(h0)&&sp>2.5?h0:(pvp&&sp>2.5&&hav(pvp,rawP)>6?bear(pvp,rawP):null);sn=snapDir(p,nav.geo,Math.max(0,(nav.si0||0)-25),(nav.si0||0)+500,h1);if(!sn||sn.d>60)sn=snapDir(p,nav.geo,0,null,h1)}nav.dOff=sn?sn.d:0;
  const hh=pos.coords.heading;
  const hg=(hh!=null&&!isNaN(hh)&&hh>=0&&sp>2.5)?hh:(pvp&&sp>2.5&&hav(pvp,rawP)>6?bear(pvp,rawP):null);
  if(sn&&sn.d<Math.max(35,acc)){
    p={lat:sn.lat,lon:sn.lon};nav.si0=sn.i;
    const sfn=nav.cum[sn.i]+hav({lat:sn.a[0],lon:sn.a[1]},p);
    if(nav.free||Math.abs(sfn-nav.s)>80)nav.s=sfn;
    nav.free=0;nav.sf=sfn;
  }else{
    if(nav.pos)p={lat:nav.pos.lat+(p.lat-nav.pos.lat)*.6,lon:nav.pos.lon+(p.lon-nav.pos.lon)*.6};
    nav.fh=(hh!=null&&!isNaN(hh)&&sp>1.5)?hh:(nav.pos&&hav(nav.pos,p)>4?bear(nav.pos,p):(nav.fh||hd));
    nav.fp=p;nav.free=1;
  }
  nav.ft=performance.now();nav.vf=sp<.8?0:sp;
  nav.pos=p;
  $("spd").innerHTML="<b>"+Math.round(sp*(cfg.units==="mi"?2.237:3.6))+"</b><small>"+(cfg.units==="mi"?"mph":"km/h")+"</small>";
  const m=M(),T=nav.tgt;
  const dT0=hav(p,T);nav.stillT=sp<1.2?(nav.stillT||now):0;
  if(arrived(dT0,hg)){
    nav.busy=1;speak("Ai ajuns la "+(T.name||"punctul de start"));reached(T.name);setStart(p.lat,p.lon,"GPS");
    if(nav.single){
      if(owners(T).some(o=>o.mm.sel.has(o.i)))markDone(m,T);
      try{gMark(T)}catch(e){}
      const gn=nav.gq&&nav.gq.length?nav.gq.shift():null;
      if(gn){speak("Următoarea oprire: "+(gn.name||"destinația"));nav.tgt=gn;nav.tf=1;nav.tfAt=0;nav.hot=null;nav.dl0=0;nav.o0=0;lastD=null;try{hideDly()}catch(e){}$("nvn").textContent=gn.name||"Destinație";saveNav();try{await navLeg(p)}catch(e){}nav.busy=0;return}
      stopNav();return}
    if(T.name)markDone(m,T);clearTimeout(tm);await compute();
    const n=m.last&&m.last.route[1];
    if(!n){stopNav();speak("Toate opririle sunt terminate");return}
    nav.tgt=n;nav.tf=1;nav.tfAt=0;nav.hot=null;nav.dl0=0;nav.o0=0;lastD=null;try{hideDly()}catch(e){}$("nvn").textContent=n.name||"Start";try{await navLeg(p)}catch(e){}nav.busy=0;return}
  nav.sp=sp;fetchLimit(p,hg);paintLim(sp);
  const dir=(hg!=null&&sn&&sp>3)?Math.abs(((hg-sn.brg+540)%360)-180):0;
  nav.wrong=(dir>120&&sn.d<35)?(nav.wrong||0)+1:0;
  const od=nav.dOff,farOff=od>Math.max(45,acc*1.6),turned=dir>50&&od>14;
  nav.off=od>Math.max(25,acc*1.3)?(nav.off||0)+1:0;
  if(nav.rr&&Date.now()-nav.rrT>12000)nav.rr=0;
  if(!nav.rr&&Date.now()-nav.t>1500&&(farOff||turned||nav.off>=2||nav.wrong>=2)){
    nav.rr=1;nav.rrT=Date.now();nav.off=0;nav.wrong=0;$("nvx").textContent="Recalculez traseul…";speak("Recalculez traseul");
    const from=(hg!=null&&sp>3)?mvp(rawP,hg,Math.min(40,sp*.7)):rawP;
    navLeg(from,hg).catch(()=>{}).finally(()=>{nav.rr=0});
  }
}
function stopNav(){try{localStorage.removeItem("traseu_nav")}catch(e){}try{hideDly()}catch(e){}nav.single=false;nav.gq=null;nav.on=0;nav.busy=0;if(nav.w!=null)navigator.geolocation.clearWatch(nav.w);nav.w=null;try{nav.wl&&nav.wl.release()}catch(e){}
  cancelAnimationFrame(nav.raf);cancelAnimationFrame(nav.raf2);clearTimeout(nav.ovt);$("lim").hidden=true;$("spd").classList.remove("over");if(mk3){mk3.remove();mk3=null}if(mkT){mkT.remove();mkT=null}nav.tgtM=null;m3=null;if(gm&&gmReady){gm.getSource("nrt").setData(EMPTY);gm.getSource("ndone").setData(EMPTY);["rt-c","rt-l"].forEach(id=>{try{gm.setLayoutProperty(id,"visibility","visible")}catch(e){}});nav.tfs=[];applyTf();gm.easeTo({pitch:0,bearing:0,padding:{top:0,bottom:0,left:0,right:0},duration:600})}nav.last=null;nav.ov=0;nav.fit=0;nav.zo=0;document.body.classList.remove("navon");try{gDraw();if(gst.length)gCalc()}catch(e){}$("nvo").classList.remove("on");$("sheet").hidden=false;$("fab").hidden=false;$("f4").hidden=$("f3").hidden=false;$("f3").textContent="3D";setSnap(snap,false);$("nv").hidden=true;$("mapc").classList.remove("fs");$("mx").hidden=false;$("mx").textContent="⤢";setTimeout(()=>gm&&gm.resize(),60);try{speechSynthesis.cancel()}catch(e){}}
$("nvs").onclick=()=>nav.demo?stopTrafficDemo():stopNav();$("n3").onclick=()=>{nav.d3=!nav.d3;$("n3").textContent=nav.d3?"3D":"2D"};$("nvm").onclick=()=>{nav.mute=!nav.mute;$("nvm").textContent=nav.mute?"🔇":"🔊"};
$("mx").onclick=()=>{const c=$("mapc").classList.toggle("fs");$("mx").textContent=c?"✕":"⤢";setTimeout(()=>gm&&gm.resize(),60)};
paintNav();

document.addEventListener("visibilitychange",async()=>{if(nav.on&&!document.hidden){try{nav.wl=await navigator.wakeLock.request("screen")}catch(e){}}});
/* ---------- ultimul punct atins ---------- */
let reachedT=0;
function showLast(){
  const el=$("lastp");if(!el)return;
  let o=null;try{o=JSON.parse(localStorage.getItem("t2last")||"null")}catch(e){}
  if(!o||!o.n){el.hidden=true;return}
  const d=new Date(o.t),hh=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  el.textContent="📍 Ultimul punct: "+o.n+" · "+hh;el.hidden=false;
}
function reached(name){
  const n=name||"punctul de start";
  try{localStorage.setItem("t2last",JSON.stringify({n,t:Date.now()}))}catch(e){}
  const a=$("arr");if(a){a.textContent="✅ Ai ajuns la: "+n;a.hidden=false;clearTimeout(reachedT);reachedT=setTimeout(()=>{a.hidden=true},25000)}
  toast("Ai ajuns la: "+n,6000);showLast();
}
try{$("lastp").onclick=()=>{$("lastp").hidden=true};showLast()}catch(e){}
