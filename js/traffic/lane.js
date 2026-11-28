/* Trafic live: banda din dreapta, flux pe sensul de mers */
/* ---------- trafic live: stratul TomTom din stil (neatins); aici doar banda mea ---------- */
/* LP = decalajul (px) al centrului benzii din dreapta față de axa șoselei (~1,8 m), la scara reală a hărții */
const LP=[8,0,11,0,13,.3,14,.5,15,1.1,16,2.2,17,4.3,18,8.6,19,17.3,20,34.6,22,138];
function stopsExpr(arr,f){const e=["interpolate",["linear"],["zoom"]];for(let i=0;i<arr.length;i+=2)e.push(arr[i],f(arr[i+1]));return e}
function lanePx(z){
  if(z<=LP[0])return LP[1];
  for(let i=0;i<LP.length-2;i+=2){if(z<=LP[i+2]){const k=(z-LP[i])/(LP[i+2]-LP[i]);return LP[i+1]+(LP[i+3]-LP[i+1])*k}}
  return LP[LP.length-1];
}
/* poziția mașinii, mutată pe banda din dreapta (aceiași pixeli ca la linia traseului) */
function laneShift(p){
  if(!gm)return p;
  return mvp(p,(hd+90)%360,LANE_M);
}
/* decalajul benzii = LANE_M metri la dreapta, convertit în pixeli exact la fiecare zoom și la latitudinea traseului;
   același decalaj pentru linia traseului, pentru banda de trafic și pentru mașină */
const LANE_M=1.8;let laneLat=null;
function laneStops(lat){
  const K=LANE_M/(78271.517*Math.cos(lat*Math.PI/180)),e=["interpolate",["exponential",2],["zoom"]];
  [8,10,12,13,14,15,16,17,18,19,20,21,22].forEach(z=>e.push(z,+(K*Math.pow(2,z)).toFixed(4)));
  return e;
}
function applyLane(lat){
  if(!gm||!gmReady||!isFinite(lat))return;
  if(laneLat!=null&&Math.abs(lat-laneLat)<.25)return;
  laneLat=lat;const e=laneStops(lat);
  ["rt-c","rt-l","nrt-c","nrt-l","ndone-c","ndone-l","tf-l"].forEach(id=>{try{gm.setPaintProperty(id,"line-offset",e)}catch(x){}});
}
const isFlowLayer=l=>l.type==="line"&&!/^tt-/.test(l.id)&&(/flow/i.test(l.id)||/flow/i.test(l["source-layer"]||""));
function flowLayerIds(){try{return gm.getStyle().layers.filter(isFlowLayer).map(l=>l.id)}catch(e){return[]}}
/* curăț eventualele benzi proprii din versiunile vechi */
function trafficApply(){try{if(!gm)return;["tt-slow","tt-flow"].forEach(id=>{if(gm.getLayer(id))gm.removeLayer(id)});if(gm.getSource("tt"))gm.removeSource("tt")}catch(e){}}
/* reîmprospătez dalele de trafic ale stilului (live) */
function trafficRefresh(){
  try{
    if(!gm||!gmReady)return;
    const src=[...new Set(gm.getStyle().layers.filter(isFlowLayer).map(l=>l.source))];
    src.forEach(id=>{try{const o=gm.getSource(id);o&&o.reload&&o.reload()}catch(e){}});
  }catch(e){}
}
/* traficul pe SENSUL meu: citesc din stratul de trafic desenat pe hartă segmentul care merge în direcția mea (nu sensul opus) */
function laneFlow(){
  try{
    if(!gm||!gmReady||!nav.on||!nav.dp||nav.free)return null;
    const ids=flowLayerIds();if(!ids.length)return null;
    const pt=gm.project([nav.dp.lon,nav.dp.lat]);
    const fs=gm.queryRenderedFeatures([[pt.x-16,pt.y-16],[pt.x+16,pt.y+16]],{layers:ids});
    if(!fs.length)return null;
    const k=Math.cos(nav.dp.lat*Math.PI/180);let best=null;
    fs.forEach(f=>{
      const pr=f.properties||{},lv=Number(pr.traffic_level!=null?pr.traffic_level:pr.trafficLevel),g=f.geometry;
      if(!g)return;
      const lines=g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[];
      lines.forEach(c=>{for(let i=0;i<c.length-1;i++){
        const ax=(c[i][0]-nav.dp.lon)*k,ay=c[i][1]-nav.dp.lat,bx=(c[i+1][0]-nav.dp.lon)*k,by=c[i+1][1]-nav.dp.lat,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
        let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));
        const x=ax+t*dx,y=ay+t*dy,d=Math.sqrt(x*x+y*y)*111320;
        const brg=(Math.atan2(dx,dy)*180/Math.PI+360)%360,df=Math.abs(((brg-hd+540)%360)-180);
        if(d<30&&(pr.traffic_road_coverage==="full"||df<80)&&(!best||d<best.d))best={d,lv,closed:!!pr.road_closure};
      }});
    });
    if(!best)return null;
    return (isFinite(best.lv)||best.closed)?best:null;
  }catch(e){return null}
}
let nvfK="",nvfP="",nvfN=0;
function nvFlow(){
  if(!nav.on)return;
  const el=$("nvf");if(!el)return;
  let k="",txt="",cl="";
  const lf=laneFlow();
  if(lf){
    const v=lf.lv;
    if(lf.closed){k="x";txt="⛔ Drum închis";cl="bad"}
    else if(v>=.75){k="g";txt="🟢 Fără întârzieri";cl=""}
    else if(v>=.35){k="m";txt="🟠 Trafic lent";cl="mid"}
    else{k="b";txt="🔴 Aglomerat";cl="bad"}
  }else if(nav.tfAt){
    if((nav.dl0||0)>=120){k="m2";txt="🟠 +"+mn(nav.dl0*(nav.o0&&nav.oLast?Math.min(1,nav.oLast/nav.o0):1))+" pe traseu";cl="mid"}
    else{k="g";txt="🟢 Fără întârzieri";cl=""}
  }
  if(!k){el.hidden=true;nvfK=nvfP="";nvfN=0;return}
  if(k===nvfK&&!el.hidden){nvfP=k;nvfN=0;return}
  if(k===nvfP){nvfN++}else{nvfP=k;nvfN=1}
  if(el.hidden||nvfN>=2){nvfK=k;el.textContent=txt;el.className=cl;el.hidden=false}
}
setInterval(()=>{try{nvFlow()}catch(e){}},1500);
setInterval(()=>{if(!document.hidden&&ttKey&&cfg.tr!=="0"&&!ttOff)trafficRefresh()},240000);
