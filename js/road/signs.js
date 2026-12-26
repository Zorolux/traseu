/* Semne, restricții și sensuri unice (Overpass) */
/* ---------- semne, restricții și sensuri unice din OpenStreetMap / Overpass ---------- */
let sgData={s:EMPTY,r:EMPTY,l:EMPTY,d:EMPTY},sgShown=null,sgT=0,sgMoveAt=0;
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
function sgRR(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function sgImages(){
  const add=(n,d)=>{if(gm.hasImage(n))return;const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d");d(x);gm.addImage(n,x.getImageData(0,0,64,64),{pixelRatio:2})};
  add("sg-stop",x=>{x.translate(32,32);x.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;x.lineTo(Math.cos(a)*29,Math.sin(a)*29)}x.closePath();x.fillStyle="#d32f2f";x.fill();x.lineWidth=4;x.strokeStyle="#fff";x.stroke();x.fillStyle="#fff";x.font="bold 17px -apple-system,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("STOP",0,1)});
  add("sg-yield",x=>{x.beginPath();x.moveTo(6,10);x.lineTo(58,10);x.lineTo(32,57);x.closePath();x.fillStyle="#fff";x.fill();x.lineWidth=8;x.lineJoin="round";x.strokeStyle="#d32f2f";x.stroke()});
  add("sg-lights",x=>{sgRR(x,17,3,30,58,8);x.fillStyle="#2b2b2e";x.fill();x.lineWidth=3;x.strokeStyle="#fff";x.stroke();[["#e53935",17],["#fbc02d",32],["#43a047",47]].forEach(([c,y])=>{x.beginPath();x.arc(32,y,6.5,0,7);x.fillStyle=c;x.fill()})});
  add("sg-cross",x=>{sgRR(x,5,5,54,54,10);x.fillStyle="#1565c0";x.fill();x.lineWidth=3;x.strokeStyle="#fff";x.stroke();x.fillStyle="#fff";for(let i=0;i<4;i++)x.fillRect(14+i*10,16,5,32)});
  add("sg-cam",x=>{sgRR(x,5,5,54,54,10);x.fillStyle="#fff";x.fill();x.lineWidth=5;x.strokeStyle="#d32f2f";x.stroke();x.font="28px -apple-system,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("📷",32,34)});
  add("sg-bump",x=>{x.beginPath();x.moveTo(32,6);x.lineTo(59,56);x.lineTo(5,56);x.closePath();x.fillStyle="#fff";x.fill();x.lineWidth=7;x.lineJoin="round";x.strokeStyle="#d32f2f";x.stroke();x.fillStyle="#111";x.font="bold 26px -apple-system,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("!",32,38)});
}
function addSg(ff){
  sgImages();
  gm.addSource("sg",{type:"geojson",data:sgData.s});gm.addSource("rd",{type:"geojson",data:sgData.r});
  const vis=cfg.sg==="0"?"none":"visible",NC=["!=",["get","k"],"crossing"];
  /* benzi reale din OpenStreetMap (tag «lanes»), lățime la scară: 3,2 m pe bandă, sub etichetele hărții */
  gm.addSource("ln",{type:"geojson",data:sgData.l});gm.addSource("ld",{type:"geojson",data:sgData.d});
  const lbl=(gm.getStyle().layers.find(l=>l.type==="symbol")||{}).id;
  const px=k=>["interpolate",["exponential",2],["zoom"],15,["*",["get",k],1.87],20,["*",["get",k],59.8]];
  gm.addLayer({id:"ow-l",type:"line",source:"ln",minzoom:16,layout:{"line-join":"round","line-cap":"round",visibility:vis},paint:{"line-color":"#9aa8b6","line-width":px("n")}},lbl);
  gm.addLayer({id:"ow-d",type:"line",source:"ld",minzoom:16.5,layout:{visibility:vis},paint:{"line-color":"#ffffff","line-width":1.5,"line-offset":px("o"),"line-dasharray":[6,6]}},lbl);
  gm.addLayer({id:"rd-l",type:"line",source:"rd",minzoom:15.5,layout:{"line-join":"round","line-cap":"round",visibility:vis},paint:{"line-color":["match",["get","k"],"works","#ff9f0a","restricted","#b26bff","#ff3b30"],"line-width":["interpolate",["linear"],["zoom"],15.5,2,18,5,20,8],"line-dasharray":[1.5,1],"line-opacity":.95}},"rt-c");
  gm.addLayer({id:"sg-c",type:"symbol",source:"sg",minzoom:17,filter:["==",["get","k"],"crossing"],layout:{"icon-image":["get","i"],"icon-size":["interpolate",["linear"],["zoom"],17,.34,19,.5],"icon-allow-overlap":false,"icon-padding":3,visibility:vis}},"cl-c");
  gm.addLayer({id:"sg-i",type:"symbol",source:"sg",minzoom:15.5,filter:NC,layout:{"icon-image":["get","i"],"icon-size":["interpolate",["linear"],["zoom"],15.5,.34,19,.64],"icon-allow-overlap":true,"icon-padding":2,visibility:vis}},"cl-c");
  sgShown=null;setTimeout(sgFetch,400);
}
function sgVis(){
  if(!gm||!gmReady)return;
  ["ow-l","ow-d","rd-l","sg-i","sg-c"].forEach(id=>{if(gm.getLayer(id))gm.setLayoutProperty(id,"visibility",cfg.sg==="0"?"none":"visible")});
  if(cfg.sg!=="0"){sgShown=null;sgFetch()}
}
function sgTrackMove(){
  if(!nav.on||roadBusy)return;
  const now=Date.now();if(now-sgMoveAt<3000)return;
  sgMoveAt=now;sgFetch();
}
/* O singură descărcare pentru semne și limite: zone cu raza de 700 m, păstrate pe telefon */
let roadZones=[],roadBusy=null,roadTry=0;
const ZONE_CACHE="traseu-road",ZONE_AGE=7*864e5;
const roadReady=(async()=>{try{const r=await(await caches.open(ZONE_CACHE)).match("zones");if(r)roadZones=(await r.json()).filter(z=>Date.now()-z.at<ZONE_AGE)}catch(e){}})();
function zoneNear(p){
  let best=null,bd=650;
  roadZones.forEach(z=>{const d=hav(z,p);if(d<=bd){bd=d;best=z}});
  return best&&{z:best,d:bd};
}
function loadZone(p,force){
  if(roadBusy)return roadBusy;
  if(!force&&Date.now()-roadTry<10000)return Promise.resolve(null);
  roadTry=Date.now();
  const at="(around:700,"+p.lat+","+p.lon+")";
  const q='[out:json][timeout:20];('+[
    '[highway][oneway~"^(yes|-1|true|1)$"]','[highway][junction=roundabout]','[highway][maxspeed]','[highway][lanes]','[highway]["maxspeed:forward"]','[highway]["maxspeed:backward"]',
    '[highway=construction]','[highway][construction]','[highway][access~"^(no|private)$"]','[highway][vehicle~"^(no|private)$"]','[highway][motor_vehicle~"^(no|private)$"]','[highway][smoothness=impassable]'
  ].map(f=>"way"+at+f+";").join("")+[
    '[highway~"^(stop|give_way|traffic_signals|speed_camera|crossing)$"]','[maxspeed]','["traffic_sign:maxspeed"]','[traffic_calming]','[enforcement=maxspeed]'
  ].map(f=>"node"+at+f+";").join("")+');out body geom;';
  return roadBusy=(async()=>{
    try{
      const j=await overpass(q,20000);
      const z={lat:p.lat,lon:p.lon,at:Date.now(),osm:j.osm3s&&j.osm3s.timestamp_osm_base,elements:j.elements};
      roadZones=[z,...roadZones.filter(o=>hav(o,p)>300)].slice(0,4);
      try{caches.open(ZONE_CACHE).then(c=>c.put("zones",new Response(JSON.stringify(roadZones)))).catch(()=>{})}catch(e){}
      return z;
    }catch(e){roadError=e.message;return null}
    finally{roadBusy=null}
  })();
}
let roadError="";
async function sgFetch(force){
  if(!gm||!gmReady||cfg.sg==="0"||gm.getZoom()<15.5||!gm.getSource("ln"))return;
  await roadReady;
  const c=gm.getCenter(),p={lat:c.lat,lon:c.lng};
  const hit=zoneNear(p);
  if(hit&&force!==true)showZone(hit.z);
  if(!hit||hit.d>300||force===true){
    const z=await loadZone(p,force===true);
    if(z)showZone(z);
    else if(!hit&&!sgFetch.w){sgFetch.w=1;toast("Datele rutiere OpenStreetMap nu s-au putut încărca acum.",6000)}
  }
}
function showZone(j){
  if(sgShown===j||!gm||!gm.getSource("ln"))return;
    const ln=[],ld=[],sg=[],rd=[];
    j.elements.forEach(el=>{
      const t=el.tags||{};
      if(el.type==="node"){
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
        const rev=t.oneway==="-1";
        if(rev)co=co.slice().reverse();
        const nl=Math.min(8,parseInt(t.lanes,10)||0);
        if(nl>=2&&t.tunnel!=="yes"){ln.push(LN(co,{n:nl}));for(let i=1;i<nl;i++)ld.push(LN(co,{o:i-nl/2}))}
        const work=t.highway==="construction"||!!t.construction;
        const mv=t.motor_vehicle,veh=t.vehicle,acc=t.access;
        const blocked=mv==="no"||(!mv&&veh==="no")||(!mv&&!veh&&acc==="no")||t.smoothness==="impassable";
        const privateAccess=mv==="private"||(!mv&&veh==="private")||(!mv&&!veh&&acc==="private");
        if(work||blocked||privateAccess)rd.push(LN(co,{k:work?"works":blocked?"blocked":"restricted"}));
      }
    });
    sgData={s:FC(sg),r:FC(rd),l:FC(ln),d:FC(ld)};
    try{gm.getSource("ln").setData(sgData.l);gm.getSource("ld").setData(sgData.d);gm.getSource("sg").setData(sgData.s);gm.getSource("rd").setData(sgData.r);sgShown=j}catch(x){}
    try{const el=$("sgt");if(j.osm&&el)el.textContent="Ultima actualizare a datelor OSM: "+new Date(j.osm).toLocaleString("ro-RO")+"."}catch(x){}
}
function refreshRoadData(){
  if(!gm||!gmReady){toast("Deschide harta pentru a actualiza datele rutiere.");return}
  if(cfg.sg==="0"){toast("Pornește semnele și restricțiile ca să actualizezi datele OSM.");return}
  if(!gm.getSource("ln")){toast("Stratul rutier OpenStreetMap nu este gata.");return}
  if(gm.getZoom()<15.5){toast("Apropie harta la nivelul 16 pentru a actualiza datele rutiere.");return}
  sgFetch(true);toast("Solicit date rutiere actualizate din OpenStreetMap…",5000);
}
