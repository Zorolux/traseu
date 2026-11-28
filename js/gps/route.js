/* Traseu GPS cu opriri proprii și legarea tab-urilor */
/* ---------- Traseu GPS: opriri proprii (adrese / puncte alese pe hartă / puncte selectate), separat de lista de puncte ---------- */
let gst=[],gLast=null,gTok=0,gcT=0,gFit=false;
try{gst=JSON.parse(localStorage.getItem("t2gstops")||"[]")}catch(e){gst=[]}
function gsSave(){try{localStorage.setItem("t2gstops",JSON.stringify(gst))}catch(e){}}
function gAdd(d){
  if(gst.some(x=>hav(x,d)<8))return false;
  gst.push({name:d.name||"Punct",addr:d.addr||"",lat:d.lat,lon:d.lon});gsSave();return true;
}
function selPts(){const o=[];maps.forEach(mm=>[...mm.sel].filter(i=>!mm.done.includes(i)&&mm.pts[i]).forEach(i=>{const p=mm.pts[i];o.push({name:p.name,addr:"📌 "+mm.name,lat:p.lat,lon:p.lon})}));return o}
function gAddSel(){
  let n=0;selPts().forEach(d=>{if(gAdd(d))n++});
  toast(n?"Adăugate "+n+(n===1?" punct":" puncte")+" în traseul GPS":"Nu ai puncte selectate noi de adăugat.",4000);
  paintGroute();if(n)gCalc(true);
}
function gMark(T){let ch=false;gst.forEach(x=>{if(!x.done&&hav(x,T)<40){x.done=1;ch=true}});if(ch){gsSave();paintGroute();gCalc(false)}}
function gMove(i,d){const j=i+d;if(j<0||j>=gst.length)return;const t=gst[i];gst[i]=gst[j];gst[j]=t;gsSave();paintGroute();gCalc(false)}
function gDel(i){gst.splice(i,1);gsSave();paintGroute();gCalc(false)}
function gsum(t){const e=$("gts");if(e)e.textContent=t}
function paintGroute(){
  const has=gst.length>0,rem=gst.filter(x=>!x.done).length,box=$("gtl");
  $("gte").hidden=has;$("gtn").textContent=has?(gst.length+(gst.length===1?" oprire":" opriri")):"";
  $("gtgo").hidden=!rem;$("gtopt").hidden=rem<3;$("gtfit").hidden=!rem;$("gtrs").hidden=!has||rem===gst.length;$("gtclr").hidden=!has;
  const n=selPts().length;$("gtsel").textContent="＋ Puncte selectate"+(n?" ("+n+")":"");
  box.innerHTML="";
  gst.forEach((d,i)=>{
    const e=document.createElement("div");e.className="gr"+(d.done?" dn":"");
    const nb=document.createElement("i");nb.textContent=d.done?"✓":String(i+1);
    const t=document.createElement("div");t.className="gt";
    const b=document.createElement("b");b.textContent=d.name||"Fără nume";
    const sp=document.createElement("span");sp.className="m";sp.textContent=(d.addr&&d.addr!==d.name)?(d.addr.length>70?d.addr.slice(0,68)+"…":d.addr):"";
    t.append(b,sp);t.onclick=()=>{if(gm)gm.easeTo({center:[d.lon,d.lat],zoom:Math.max(gm.getZoom(),14),duration:500})};
    const mk=(tx,fn,lb)=>{const x=document.createElement("button");x.textContent=tx;x.setAttribute("aria-label",lb);x.onclick=fn;return x};
    e.append(nb,t,mk("↑",()=>gMove(i,-1),"Mai sus"),mk("↓",()=>gMove(i,1),"Mai jos"),mk("✕",()=>gDel(i),"Șterge"));
    box.append(e);
  });
  if(!has)gsum("");
}
function ensureGp(force){
  if(!gm||(!gmReady&&!force)||gm.getSource("gp"))return !!(gm&&gm.getSource("gp"));
  const lay=gm.getStyle().layers,ff=(lay.find(l=>l.type==="symbol"&&l.layout&&l.layout["text-font"])||{layout:{}}).layout["text-font"]||["Noto Sans Regular"];
  gm.addSource("gp",{type:"geojson",data:EMPTY});gm.addSource("gps",{type:"geojson",data:EMPTY});
  const before=gm.getLayer("me-a")?"me-a":undefined,L1={"line-join":"round","line-cap":"round"};
  gm.addLayer({id:"me-gc",type:"line",source:"gp",layout:L1,paint:{"line-color":"#0e0a3a","line-opacity":.6,"line-width":routeW(4)}},before);
  gm.addLayer({id:"me-gl",type:"line",source:"gp",layout:L1,paint:{"line-color":"#af52de","line-width":routeW(0)}},before);
  gm.addLayer({id:"me-gs",type:"circle",source:"gps",paint:{"circle-radius":13,"circle-color":["case",["==",["get","d"],1],"#34c759","#af52de"],"circle-stroke-color":"#ffffff","circle-stroke-width":3}});
  gm.addLayer({id:"me-gn",type:"symbol",source:"gps",layout:{"text-field":["get","n"],"text-font":ff,"text-size":13,"text-allow-overlap":true,"text-ignore-placement":true},paint:{"text-color":"#ffffff"}});
  return true;
}
/* traseul GPS se vede doar în tab-ul GPS și nu în timpul navigării */
function gDraw(){
  if(!gm)return;
  if(!gm.getSource("gp")&&!ensureGp())return;
  const show=!nav.on&&$("sheet").classList.contains("tg");
  gm.getSource("gp").setData(show&&gLast?LN(gLast.geo.map(c=>[c[1],c[0]])):EMPTY);
  gm.getSource("gps").setData(show&&gst.length?FC(gst.map((d,i)=>pt([d.lon,d.lat],{n:String(i+1),d:d.done?1:0}))):EMPTY);
}
function gFitMap(){
  if(!gm||!gLast)return;
  const b=new maplibregl.LngLatBounds();gLast.geo.forEach(c=>b.extend([c[1],c[0]]));
  gm.resize();gm.fitBounds(b,{padding:LS()?{top:50,bottom:50,left:Math.min(innerWidth*.44,400)+30,right:50}:{top:130,bottom:sheetPx()+40,left:36,right:36},maxZoom:16,duration:700,pitch:0,bearing:0});
}
function gSumPaint(){
  const rem=gst.filter(x=>!x.done);
  if(!rem.length){gsum(gst.length?"Toate opririle sunt terminate 🎉":"");return}
  if(!gLast){gsum("");return}
  const r=gLast;
  gsum(rem.length+(rem.length===1?" oprire":" opriri")+" · "+km(r.dist)+(r.dur?" · "+mn(r.dur):"")+(r.delay>=120?" (+"+mn(r.delay)+" din trafic)":""));
}
function gCalc(fit){clearTimeout(gcT);if(fit)gFit=true;gcT=setTimeout(gRun,350)}
async function gRun(){
  if(nav.on)return;
  const rem=gst.filter(x=>!x.done),t=++gTok;
  if(!rem.length){gLast=null;gDraw();gSumPaint();return}
  if(rem.length>98){gsum("Maximum 98 de opriri.");return}
  if(!start){try{await getLoc(true)}catch(e){}}
  if(t!==gTok)return;
  if(!start){gsum("Setează locația ca să calculez traseul.");return}
  gsum("Se calculează…");
  try{
    const res=await osrm(rem,false,true);
    if(t!==gTok)return;
    gLast=res;gDraw();gSumPaint();
    if(gFit){gFit=false;gFitMap()}
  }catch(e){if(t===gTok){gLast=null;gDraw();gsum("Traseul nu a putut fi calculat (verifică internetul).")}}
}
async function gOptimize(){
  const rem=gst.filter(x=>!x.done);
  if(rem.length<3){toast("Sunt necesare cel puțin 3 opriri.",3500);return}
  if(!start){try{await getLoc(true)}catch(e){}}
  if(!start){toast("Setează locația de start.",4000);return}
  gsum("Se optimizează ordinea…");
  try{
    const res=await osrm(rem,false,false);
    gst=[...gst.filter(x=>x.done),...res.route.slice(1)];gsSave();
    gLast=res;paintGroute();gDraw();gSumPaint();gFitMap();
  }catch(e){gSumPaint();toast("Nu am putut optimiza ordinea.",5000)}
}
async function gGo(){
  const rem=gst.filter(x=>!x.done);
  if(!rem.length){toast("Nu ai opriri în traseu.",3500);return}
  ensureMap();manual=false;gpsOk=null;try{exitGps()}catch(e){}
  const f=rem[0];
  await startNav({lat:f.lat,lon:f.lon,name:f.name,gq:rem.slice(1).map(x=>({lat:x.lat,lon:x.lon,name:x.name}))});
}
$("gtgo").onclick=gGo;
$("gtsel").onclick=gAddSel;
$("gtopt").onclick=gOptimize;
$("gtfit").onclick=()=>{if(gLast)gFitMap();else gCalc(true)};
$("gtrs").onclick=()=>{gst.forEach(x=>{delete x.done});gsSave();paintGroute();gCalc(true)};
$("gtclr").onclick=()=>{if(!confirm("Golești traseul GPS?"))return;gst=[];gLast=null;gsSave();paintGroute();gDraw()};
$("dcg").onclick=()=>{
  const d=dest;if(!d)return;
  const ok=gAdd(d);exitGps();sTab("gps");paintGroute();
  toast(ok?"Adăugat în traseul GPS ("+gst.length+")":"Era deja în traseul GPS",3000);
  gCalc(ok);
};
paintGroute();
let gdT=0;
$("gq").addEventListener("input",()=>{clearTimeout(gdT);gdT=setTimeout(()=>gSearch(true),300)});
$("gq").addEventListener("focus",()=>{if(!LS()&&snap!=="full")setSnap("full")});
(function(){const v=window.visualViewport;if(!v)return;
  const f=()=>{const sh=$("sheet");if(LS())return;const kb=Math.max(0,innerHeight-v.height-v.offsetTop);
    if(kb>80&&sh.classList.contains("tg")){sh.style.transition="none";sh.style.bottom=kb+"px";sh.style.height=Math.round(v.height-8)+"px";sh.style.transform="none"}
    else if(sh.style.bottom){sh.style.bottom="";setSnap(snap,false)}};
  v.addEventListener("resize",f);v.addEventListener("scroll",f)})();
function sTab(t){
  const sh=$("sheet");sh.classList.toggle("tg",t==="gps");
  document.querySelectorAll("#stabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===t));
  if(t==="gps"){paintGps();paintGroute();if(snap==="peek")setSnap("half");if(gst.length&&!gLast)gCalc(false)}
  else{try{$("gq").blur()}catch(e){}}
  try{gDraw()}catch(e){}
}
document.querySelectorAll("#stabs button").forEach(b=>b.onclick=()=>sTab(b.dataset.t));
$("gpk").onclick=startPick;
$("pkx").onclick=exitGps;
$("dcx").onclick=exitGps;
$("dcn2").onclick=goDest;
$("dct").onclick=addDest;
$("nzc").onclick=()=>endOv();
