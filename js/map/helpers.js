/* Helperi hartă: GeoJSON, straturi de linii, trafic pe traseu */
const FALLBACK={version:8,glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",sources:{osm:{type:"raster",tiles:["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],tileSize:256,maxzoom:19,attribution:"© OpenStreetMap"}},layers:[{id:"osm",type:"raster",source:"osm"}]};
let gm,gmReady=false,pend=null,lastKey="",lastR=null,gpsAcc=25,lastDraw=null,recolored=false;
const FC=f=>({type:"FeatureCollection",features:f}),EMPTY=FC([]);
const pt=(c,p)=>({type:"Feature",properties:p||{},geometry:{type:"Point",coordinates:c}});
const LN=(co,p)=>({type:"Feature",properties:p||{},geometry:{type:"LineString",coordinates:co}});
const routeW=a=>["interpolate",["linear"],["zoom"],8,3+a,12,5+a,15,8+a,17,12+a,19,18+a];
function lineLayers(src,col){
  const L1={"line-join":"round","line-cap":"round"};
  gm.addLayer({id:src+"-c",type:"line",source:src,layout:L1,paint:{"line-color":"#0e0a3a","line-opacity":.75,"line-width":routeW(4)}});
  gm.addLayer({id:src+"-l",type:"line",source:src,layout:L1,paint:{"line-color":col,"line-width":routeW(0)}});
}
/* trafic pe traseu: segmente colorate direct pe linia traseului, doar în sensul de mers */
let tfPlan=EMPTY;
const TFC=m=>m>=4?"#7a0a14":m>=3?"#e5262b":m>=2?"#ff8a00":"#ffc02e";
function sliceRoute(d0,d1){const a=ptAt(d0),b=ptAt(d1),co=[[a.lon,a.lat]];for(let i=a.i+1;i<=b.i;i++)co.push(nav.ll[i]);co.push([b.lon,b.lat]);return co}
function navTfData(){
  if(!nav.tfs||!nav.tfs.length||!nav.cum)return EMPTY;
  const dp=nav.dpS||0;
  return FC(nav.tfs.filter(x=>x.e>dp+5).map(x=>LN(sliceRoute(Math.max(x.s,dp),x.e),{c:x.c})));
}
function tfNow(){return cfg.tr==="0"?EMPTY:(typeof nav!=="undefined"&&nav.on)?navTfData():tfPlan}
function applyTf(){try{if(!gm||!gmReady)return;const s=gm.getSource("tf");if(s)s.setData(tfNow())}catch(e){}try{flowVis()}catch(e){}}
/* traficul stilului TomTom se desenează pe axa șoselei, în ambele sensuri, deci nu se suprapune cu linia traseului (care e pe banda de mers).
   Cât există un traseu, traficul se vede doar pe linia traseului (banda mea, aceleași vârfuri și curbe); fără traseu rămâne cel al stilului. */
function flowVis(){
  if(!gm||!gmReady)return;
  const r0=lastDraw&&lastDraw[1],on=(typeof nav!=="undefined"&&nav.on&&nav.geo.length>0)||!!(r0&&r0.geo&&r0.geo.length>1);
  const hide=cfg.tr==="0"||(on&&!!ttKey&&!ttOff);
  flowLayerIds().forEach(id=>{try{gm.setLayoutProperty(id,"visibility",hide?"none":"visible")}catch(e){}});
}
const alongD=p=>{const q=snapTo(p,nav.geo);return q?nav.cum[q.i]+hav({lat:q.a[0],lon:q.a[1]},{lat:q.lat,lon:q.lon}):0};
async function navSegs(a,b,gen){
  if(!ttKey||ttOff||!b||!nav.geo.length)return;
  try{
    const rr=await ttRoute([a,b],true);if(ttBad(rr)||!rr.ok)return;
    const j=await rr.json(),R=j.routes&&j.routes[0];if(!R||gen!==nav.tfGen||!nav.geo.length)return;
    const sB=Math.max(0,Math.min(nav.L,nav.free?alongD(a):nav.s));
    nav.tfs=tfOnGeo(ttSegs(R),nav.geo,sB).map(x=>({s:x.s,e:x.e,c:x.c}));
    applyTf();
  }catch(e){}
}
