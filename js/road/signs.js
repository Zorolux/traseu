/* Semne, restricții și sensuri unice (Overpass) */
/* ---------- semne, restricții și sensuri unice din OpenStreetMap / Overpass ---------- */
let sgData={s:EMPTY,o:EMPTY,p:EMPTY,r:EMPTY},sgBox=null,sgT=0,sgBusy=false,sgPending=false,sgForcePending=false,sgMoveAt=0;
const SGNAME={stop:"STOP",give_way:"Cedează trecerea",traffic_signals:"Semafor",crossing:"Trecere de pietoni",speed_camera:"Cameră de viteză",calming:"Limitator de viteză / prag"};
const SGEP=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"];
/* Cerere Overpass comună: verifică răspunsul, încearcă serverul următor, face pauză după eșec total */
let ovPauseUntil=0;
async function overpass(q,ms){
  if(Date.now()<ovPauseUntil)throw new Error("serverele sunt ocupate, reîncerc imediat");
  let err="eroare de rețea";
  for(const ep of SGEP){
    const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
    try{
      const r=await fetch(ep,{method:"POST",body:"data="+encodeURIComponent(q),signal:c.signal});
      if(!r.ok){err="server ocupat (HTTP "+r.status+")";continue}
      const j=await r.json();
      if(!Array.isArray(j.elements)||/error|timed out|out of memory/i.test(j.remark||"")){err="răspuns incomplet de la server";continue}
      return j;
    }catch(e){err=e.name==="AbortError"?"serverul nu a răspuns la timp":e.name==="SyntaxError"?"răspuns invalid de la server":"eroare de rețea"}
    finally{clearTimeout(t)}
  }
  ovPauseUntil=Date.now()+15000;
  throw new Error(err);
}
function speedChangePoints(ways,nodes){
  const speedAt=(w,atStart)=>parseLimit(w.tags[atStart?"maxspeed:forward":"maxspeed:backward"])??parseLimit(w.tags.maxspeed);
  const valid=ways.filter(w=>w.geometry&&w.geometry.length>1&&w.tags&&(parseLimit(w.tags.maxspeed)||parseLimit(w.tags["maxspeed:forward"])||parseLimit(w.tags["maxspeed:backward"])));
  const out=[],add=(lon,lat,v)=>{
    if(out.some(f=>+f.properties.v===v&&hav({lat,lon},{lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0]})<12))return;
    out.push(pt([lon,lat],{v:String(v)}));
  };
  (nodes||[]).forEach(n=>{
    const near=valid.map(w=>({w,s:snapTo({lat:n.lat,lon:n.lon},w.geometry.map(g=>[g.lat,g.lon]))})).filter(x=>x.s&&x.s.d<15);
    if(!near.length||near.some(x=>![x.w.tags.maxspeed,x.w.tags["maxspeed:forward"],x.w.tags["maxspeed:backward"]].some(v=>parseLimit(v)===n.v)))add(n.lon,n.lat,n.v);
  });
  const ends=new Map(),endpoint=(w,index)=>{
    const g=w.geometry,ref=w.nodes&&w.nodes[index],p=g[index===0?0:g.length-1];
    return{key:ref!=null?"n:"+ref:"c:"+p.lat.toFixed(5)+","+p.lon.toFixed(5),p,atStart:index===0};
  };
  valid.forEach((w,i)=>{
    const last=w.geometry.length-1;
    [endpoint(w,0),endpoint(w,last)].forEach(e=>{
      if(!ends.has(e.key))ends.set(e.key,[]);
      e.speed=speedAt(w,e.atStart);ends.get(e.key).push({w,i,e});
    });
  });
  valid.forEach((w,i)=>{
    const last=w.geometry.length-1;
    [endpoint(w,0),endpoint(w,last)].forEach(e=>{
      const neighbors=(ends.get(e.key)||[]).filter(n=>n.i!==i);
      const limit=speedAt(w,e.atStart);
      if(!limit||!neighbors.some(n=>n.e.speed!==limit))return;
      const g=w.geometry,from=g[e.atStart?0:last],next=g[e.atStart?1:last-1],d=hav({lat:from.lat,lon:from.lon},{lat:next.lat,lon:next.lon}),f=d?Math.min(6/d,.5):0;
      add(from.lon+(next.lon-from.lon)*f,from.lat+(next.lat-from.lat)*f,limit);
    });
  });
  return out;
}
function sgRR(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function sgImages(){
  const add=(n,d)=>{if(gm.hasImage(n))return;const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d");d(x);gm.addImage(n,x.getImageData(0,0,64,64),{pixelRatio:2})};
  add("sg-arrow",x=>{x.translate(32,32);x.beginPath();x.moveTo(-20,-11);x.lineTo(2,-11);x.lineTo(2,-21);x.lineTo(24,0);x.lineTo(2,21);x.lineTo(2,11);x.lineTo(-20,11);x.closePath();x.lineJoin="round";x.lineWidth=7;x.strokeStyle="#fff";x.stroke();x.fillStyle="#1e63c6";x.fill()});
  add("sg-stop",x=>{x.translate(32,32);x.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.lineTo(Math.cos(a)*29,Math.sin(a)*29)}x.closePath();x.fillStyle="#d32f2f";x.fill();x.lineWidth=4;x.strokeStyle="#fff";x.stroke();x.fillStyle="#fff";x.font="bold 17px -apple-system,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("STOP",0,1)});
  add("sg-yield",x=>{x.beginPath();x.moveTo(6,10);x.lineTo(58,10);x.lineTo(32,57);x.closePath();x.fillStyle="#fff";x.fill();x.lineWidth=8;x.lineJoin="round";x.strokeStyle="#d32f2f";x.stroke()});
  add("sg-lights",x=>{sgRR(x,17,3,30,58,8);x.fillStyle="#2b2b2e";x.fill();x.lineWidth=3;x.strokeStyle="#fff";x.stroke();[["#e53935",17],["#fbc02d",32],["#43a047",47]].forEach(([c,y])=>{x.beginPath();x.arc(32,y,6.5,0,7);x.fillStyle=c;x.fill()})});
  add("sg-cross",x=>{sgRR(x,5,5,54,54,10);x.fillStyle="#1565c0";x.fill();x.lineWidth=3;x.strokeStyle="#fff";x.stroke();x.fillStyle="#fff";for(let i=0;i<4;i++)x.fillRect(14+i*10,16,5,32)});
  add("sg-cam",x=>{sgRR(x,5,5,54,54,10);x.fillStyle="#fff";x.fill();x.lineWidth=5;x.strokeStyle="#d32f2f";x.stroke();x.font="28px -apple-system,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("📷",32,34)});
  add("sg-bump",x=>{x.beginPath();x.moveTo(32,6);x.lineTo(59,56);x.lineTo(5,56);x.closePath();x.fillStyle="#fff";x.fill();x.lineWidth=7;x.lineJoin="round";x.strokeStyle="#d32f2f";x.stroke();x.fillStyle="#111";x.font="bold 26px -apple-system,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("!",32,38)});
}
function addSg(ff){
  sgImages();
  gm.addSource("ow",{type:"geojson",data:sgData.o});gm.addSource("sg",{type:"geojson",data:sgData.s});gm.addSource("sp",{type:"geojson",data:sgData.p});gm.addSource("rd",{type:"geojson",data:sgData.r});
  const vis=cfg.sg==="0"?"none":"visible",NC=["!=",["get","k"],"crossing"];
  gm.addLayer({id:"ow-a",type:"symbol",source:"ow",minzoom:15.5,layout:{"symbol-placement":"line","symbol-spacing":85,"icon-image":"sg-arrow","icon-size":["interpolate",["linear"],["zoom"],15.5,.34,19,.58],"icon-rotation-alignment":"map","icon-pitch-alignment":"map","icon-allow-overlap":true,"icon-ignore-placement":true,visibility:vis}},"rt-c");
  gm.addLayer({id:"rd-l",type:"line",source:"rd",minzoom:15.5,layout:{"line-join":"round","line-cap":"round",visibility:vis},paint:{"line-color":["match",["get","k"],"works","#ff9f0a","restricted","#b26bff","#ff3b30"],"line-width":["interpolate",["linear"],["zoom"],15.5,2,18,5,20,8],"line-dasharray":[1.5,1],"line-opacity":.95}},"rt-c");
  gm.addLayer({id:"sg-c",type:"symbol",source:"sg",minzoom:17,filter:["==",["get","k"],"crossing"],layout:{"icon-image":["get","i"],"icon-size":["interpolate",["linear"],["zoom"],17,.34,19,.5],"icon-allow-overlap":false,"icon-padding":3,visibility:vis}},"cl-c");
  gm.addLayer({id:"sp-c",type:"circle",source:"sp",minzoom:16,layout:{visibility:vis},paint:{"circle-radius":["interpolate",["linear"],["zoom"],16,9,19,15],"circle-color":"#ffffff","circle-stroke-color":"#d32f2f","circle-stroke-width":["interpolate",["linear"],["zoom"],16,2.5,19,4]}},"cl-c");
  gm.addLayer({id:"sp-n",type:"symbol",source:"sp",minzoom:16,layout:{"text-field":["get","v"],"text-font":ff,"text-size":["interpolate",["linear"],["zoom"],16,10,19,15],"text-allow-overlap":true,"text-ignore-placement":true,visibility:vis},paint:{"text-color":"#111111"}},"cl-c");
  gm.addLayer({id:"sg-i",type:"symbol",source:"sg",minzoom:15.5,filter:NC,layout:{"icon-image":["get","i"],"icon-size":["interpolate",["linear"],["zoom"],15.5,.34,19,.64],"icon-allow-overlap":true,"icon-padding":2,visibility:vis}},"cl-c");
  setTimeout(sgFetch,400);
}
function sgVis(){
  if(!gm||!gmReady)return;
  ["ow-a","rd-l","sg-i","sg-c","sp-c","sp-n"].forEach(id=>{if(gm.getLayer(id))gm.setLayoutProperty(id,"visibility",cfg.sg==="0"?"none":"visible")});
  if(cfg.sg!=="0")sgFetch();
}
function sgTrackMove(){
  if(!nav.on||sgBusy)return;
  const now=Date.now();if(now-sgMoveAt<3000)return;
  sgMoveAt=now;sgFetch();
}
async function sgFetch(){
  if(sgBusy){sgPending=true;return}
  if(!gm||!gmReady||cfg.sg==="0"||gm.getZoom()<15.5||!gm.getSource("ow"))return;
  const b=gm.getBounds(),w=b.getWest(),s0=b.getSouth(),e=b.getEast(),n=b.getNorth();
  if(sgBox&&w>=sgBox[0]&&s0>=sgBox[1]&&e<=sgBox[2]&&n<=sgBox[3])return;
  const px=(e-w)*.35,py=(n-s0)*.35,bb=[w-px,s0-py,e+px,n+py];
  if(bb[2]-bb[0]>.05||bb[3]-bb[1]>.05)return;
  const bx=bb[1].toFixed(5)+","+bb[0].toFixed(5)+","+bb[3].toFixed(5)+","+bb[2].toFixed(5);
  const q='[out:json][timeout:25];('
    +'way[highway][oneway~"^(yes|-1|true|1)$"]('+bx+');'
    +'way[highway][junction=roundabout]('+bx+');'
    +'way[highway][maxspeed][highway!~"^(footway|path|steps|cycleway|pedestrian|track|bridleway|service)$"]('+bx+');'
    +'way[highway]["maxspeed:forward"]('+bx+');way[highway]["maxspeed:backward"]('+bx+');'
    +'way[highway=construction]('+bx+');way[highway][construction]('+bx+');'
    +'way[highway][access~"^(no|private)$"]('+bx+');'
    +'way[highway][vehicle~"^(no|private)$"]('+bx+');'
    +'way[highway][motor_vehicle~"^(no|private)$"]('+bx+');'
    +'way[highway][smoothness=impassable]('+bx+');'
    +'node[highway~"^(stop|give_way|traffic_signals|speed_camera|crossing)$"]('+bx+');'
    +'node[maxspeed]('+bx+');node["traffic_sign:maxspeed"]('+bx+');'
    +'node[traffic_calming]('+bx+');node[enforcement=maxspeed]('+bx+');'
    +');out body geom;';
  sgBusy=true;
  try{
    let j=null;
    try{j=await overpass(q,20000)}catch(x){}
    if(!j){if(!sgFetch.w){sgFetch.w=1;toast("Datele rutiere OpenStreetMap nu s-au putut încărca acum.",6000)}return}
    const ow=[],sg=[],speedNodes=[],speedWays=[],rd=[];
    j.elements.forEach(el=>{
      const t=el.tags||{};
      if(el.type==="node"){
        const speed=parseLimit(t["traffic_sign:maxspeed"]||t.maxspeed);
        if(speed&&typeof el.lon==="number"&&typeof el.lat==="number")speedNodes.push({lon:el.lon,lat:el.lat,v:speed});
        let k=null,i=null;
        if(t.highway==="stop"){k="stop";i="sg-stop"}
        else if(t.highway==="give_way"){k="give_way";i="sg-yield"}
        else if(t.highway==="traffic_signals"){k="traffic_signals";i="sg-lights"}
        else if(t.highway==="speed_camera"||t.enforcement==="maxspeed"){k="speed_camera";i="sg-cam"}
        else if(t.traffic_calming){k="calming";i="sg-bump"}
        else if(t.highway==="crossing"){k="crossing";i="sg-cross"}
        if(k&&typeof el.lon==="number")sg.push(pt([el.lon,el.lat],{k,i}));
      }else if(el.type==="way"&&el.geometry&&el.geometry.length>1){
        let co=el.geometry.map(g=>[g.lon,g.lat]);
        const rb=t.junction==="roundabout",one=/^(yes|true|1)$/.test(t.oneway||""),rev=t.oneway==="-1";
        if(one||rev||rb){if(rev)co=co.slice().reverse();ow.push(LN(co))}
        const work=t.highway==="construction"||!!t.construction;
        const mv=t.motor_vehicle,veh=t.vehicle,acc=t.access;
        const blocked=mv==="no"||(!mv&&veh==="no")||(!mv&&!veh&&acc==="no")||t.smoothness==="impassable";
        const privateAccess=mv==="private"||(!mv&&veh==="private")||(!mv&&!veh&&acc==="private");
        if(work||blocked||privateAccess)rd.push(LN(co,{k:work?"works":blocked?"blocked":"restricted"}));
        const v=parseLimit(t.maxspeed)||parseLimit(t["maxspeed:forward"])||parseLimit(t["maxspeed:backward"]);
        if(v&&!/^(footway|path|steps|cycleway|pedestrian|track|bridleway|service)$/.test(t.highway||""))speedWays.push(el);
      }
    });
    sgData={s:FC(sg),o:FC(ow),p:FC(speedChangePoints(speedWays,speedNodes)),r:FC(rd)};sgBox=bb;
    try{gm.getSource("ow").setData(sgData.o);gm.getSource("sg").setData(sgData.s);gm.getSource("sp").setData(sgData.p);gm.getSource("rd").setData(sgData.r)}catch(x){}
    try{const ts=j.osm3s&&j.osm3s.timestamp_osm_base;const el=$("sgt");if(ts&&el)el.textContent="Ultima actualizare a datelor OSM: "+new Date(ts).toLocaleString("ro-RO")+"."}catch(x){}
  }finally{
    sgBusy=false;
    if(sgPending){sgPending=false;if(sgForcePending)sgBox=null;sgForcePending=false;setTimeout(sgFetch,0)}
  }
}
function refreshRoadData(){
  if(!gm||!gmReady){toast("Deschide harta pentru a actualiza datele rutiere.");return}
  if(cfg.sg==="0"){toast("Pornește semnele și restricțiile ca să actualizezi datele OSM.");return}
  if(!gm.getSource("ow")){toast("Stratul rutier OpenStreetMap nu este gata.");return}
  if(gm.getZoom()<15.5){toast("Apropie harta la nivelul 16 pentru a actualiza datele rutiere.");return}
  sgBox=null;if(sgBusy){sgPending=true;sgForcePending=true}else sgFetch();toast("Solicit date rutiere actualizate din OpenStreetMap…",5000);
}
