/* Stil hartă TomTom/OSM, clădiri 3D, satelit */
let curSU=null;
function isDark(){const t=document.documentElement.getAttribute("data-theme");return t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches}
/* hartă: doar TomTom (stil Orbis, cu traficul live din stil). Fără cheie sau dacă nu se încarcă → rezervă OpenStreetMap */
function styleUrl(){
  if(!ttKey||ttOff)return null;
  const d=isDark();
  return "https://api.tomtom.com/maps/orbis/assets/styles/0.*/style.json?key="+encodeURIComponent(ttKey)+"&apiVersion=1&map="+(d?"basic_street-dark":"basic_street-light")+"";
}
function baseStyle(){curSU=styleUrl();return curSU||FALLBACK}
/* culori și înălțimi pentru clădiri: pereți, acoperiș colorat, umbră */
/* ["to-number",null] dă 0, deci valorile de rezervă trebuie alese explicit: prima proprietate pozitivă, altfel fallback */
function bldNum(names,fallback){
  const e=["case"];names.forEach(k=>{const v=["to-number",["get",k],0];e.push([">",v,0],v)});e.push(fallback);return e;
}
function bldExprs(dark,hx,mhx){
  const levels=bldNum(["building:levels","levels"],0);
  const h=hx||["max",3.2,bldNum(["height","render_height"],["max",6,["*",levels,3.1]])];
  const mh=mhx||bldNum(["min_height","render_min_height","ground_height"],0);
  const wallLight=["step",h,"#e8dfd1",6,"#dfd4c4",12,"#d5d1c9",25,"#c9cdd0",45,"#bec5cc"];
  const wallDark=["step",h,"#625f5a",12,"#686b70",25,"#71757a",45,"#7a8087"];
  const roofLight=["step",h,"#8f6252",30,"#797d82"];
  const roofDark=["step",h,"#775348",30,"#686d74"];
  const wall=dark
    ?["to-color",["get","colour"],["to-color",["get","building:colour"],wallDark]]
    :["to-color",["get","colour"],["to-color",["get","building:colour"],wallLight]];
  const roof=["to-color",["get","roof:colour"],["to-color",["get","roof_colour"],dark?roofDark:roofLight]];
  const roofH=["to-number",["get","roof:height"],["to-number",["get","roof_height"],0]];
  const R=["max",.25,["min",["max",roofH,.45],["*",h,.15]]];
  const top=["max",["-",h,R],["+",mh,.1]];
  return{h,mh,wall,roof,top,roofTop:["max",h,["+",mh,.2]]}
}
/* clădiri 3D TomTom: nu mă bazez pe stratele 3D ale stilului. Ridic eu footprint-urile din datele de clădiri (tag «height», în metri) */
let b3dMsg=false;
const MINE_RE=/^(rt|nrt|ndone|pts|cl|sel|stops|me|ow|sg|sp|rd|tt)-/;
const FACADE_SOURCE="tt-facade-windows";
const FACADE_FRAME="tt-facade-frame";
const FACADE_GLASS="tt-facade-glass";
let facadeTimer=0,facadeErrorShown=false,facadeSignature="";
/* clădirile 3D se pun deasupra tuturor stratelor de geometrie (șosele, fill-uri) și sub etichete, ca drumurile să nu se deseneze peste ele */
function b3dAnchor(L){
  let g=-1;L.forEach((l,i)=>{if(!MINE_RE.test(l.id)&&l.type!=="symbol"&&l.type!=="background")g=i});
  for(let j=g+1;j<L.length;j++)if(!MINE_RE.test(L[j].id))return L[j].id;
  const m=L.find(l=>MINE_RE.test(l.id));return m&&m.id;
}
function clearFacadeLayers(){
  [FACADE_GLASS,FACADE_FRAME].forEach(id=>{if(gm.getLayer(id))gm.removeLayer(id)});
  facadeSignature="";const source=gm.getSource(FACADE_SOURCE);if(source)source.setData(EMPTY);
}
function addFacadeLayers(before){
  if(!gm.getSource(FACADE_SOURCE))gm.addSource(FACADE_SOURCE,{type:"geojson",data:EMPTY});
  if(!gm.getLayer(FACADE_FRAME))gm.addLayer({id:FACADE_FRAME,type:"fill-extrusion",source:FACADE_SOURCE,minzoom:15.5,filter:["==",["get","kind"],"frame"],paint:{"fill-extrusion-color":["get","c"],"fill-extrusion-base":["get","base"],"fill-extrusion-height":["get","height"],"fill-extrusion-opacity":cfg.earth==="1"?.72:1,"fill-extrusion-vertical-gradient":true}},before);
  if(!gm.getLayer(FACADE_GLASS))gm.addLayer({id:FACADE_GLASS,type:"fill-extrusion",source:FACADE_SOURCE,minzoom:15.5,filter:["==",["get","kind"],"glass"],paint:{"fill-extrusion-color":["get","c"],"fill-extrusion-base":["get","base"],"fill-extrusion-height":["get","height"],"fill-extrusion-opacity":cfg.earth==="1"?.72:1,"fill-extrusion-vertical-gradient":true}},before);
}
function facadeNum(props,names,fallback){
  for(const name of names){const value=Number(props[name]);if(Number.isFinite(value)&&value>0)return value}
  return fallback;
}
function facadeHash(text){
  let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return h>>>0;
}
function facadeWindow(edge,mid,width,normal,latScale,base,height,depth,color,kind){
  const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,len=Math.hypot(dx,dy),tx=dx/len,ty=dy/len;
  const cx=edge.a.x+tx*mid,cy=edge.a.y+ty*mid,half=width/2;
  const corners=[
    [cx-tx*half+normal.x*depth[0],cy-ty*half+normal.y*depth[0]],
    [cx+tx*half+normal.x*depth[0],cy+ty*half+normal.y*depth[0]],
    [cx+tx*half+normal.x*depth[1],cy+ty*half+normal.y*depth[1]],
    [cx-tx*half+normal.x*depth[1],cy-ty*half+normal.y*depth[1]]
  ];
  const ring=corners.map(([x,y])=>[x/latScale.lon,y/latScale.lat]);ring.push(ring[0]);
  return{type:"Feature",properties:{kind,c:color,base,height:base+height},geometry:{type:"Polygon",coordinates:[ring]}};
}
/* Estimare când harta nu are înălțime sau etaje, după forma amprentei. Este o presupunere, nu o măsurătoare. */
function estimateHeight(points){
  let area=0,long=0;
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y;long=Math.max(long,Math.hypot(b.x-a.x,b.y-a.y))}
  area=Math.abs(area)/2;
  if(area<120)return 4; /* casă mică, garaj */
  if(long>=30&&area>=350&&area<=2500)return 15.5; /* formă de bloc: P+4 */
  return 0;
}
function facadeFeatures(features){
  const out=[],seen=new Set(),dark=isDark(),maxWindows=7000;
  for(const feature of features){
    if(out.length>=maxWindows)break;
    const geometry=feature.geometry,props=feature.properties||{};
    if(!geometry||!["Polygon","MultiPolygon"].includes(geometry.type))continue;
    const polygons=geometry.type==="Polygon"?[geometry.coordinates]:geometry.coordinates;
    const rings=polygons.map(p=>p&&p[0]).filter(r=>r&&r.length>=4);
    if(!rings.length)continue;
    const signature=rings.map(r=>r.slice(0,5).map(p=>p.map(v=>Number(v).toFixed(5)).join(",")).join(";")).join("/");
    if(seen.has(signature))continue;seen.add(signature);
    /* aceeași înălțime ca pereții (vezi bldExprs), ca geamurile să nu treacă de acoperiș */
    const levels=facadeNum(props,["building:levels","levels"],0),real=facadeNum(props,["height"],0),render=facadeNum(props,["render_height"],0);
    const drawn=Math.max(3.2,real||render||Math.max(6,levels*3.1));
    const base=facadeNum(props,["min_height","render_min_height","ground_height"],0);
    const latScale={lat:111320,lon:111320*Math.cos((rings[0][0][1]||0)*Math.PI/180)};
    if(latScale.lon<1000)continue;
    let height=drawn;
    if(!real&&!levels&&render<=6&&!base&&rings.length===1){
      const est=estimateHeight(rings[0].slice(0,-1).map(p=>({x:p[0]*latScale.lon,y:p[1]*latScale.lat})));
      if(est&&est<drawn-1)height=drawn; /* nu cobor o clădire deja desenată */
      else if(est>drawn+1){
        height=est;
        /* prelungesc clădirea de la înălțimea implicită până la cea estimată */
        const body=(kind,c,from,to)=>({type:"Feature",properties:{kind,c,base:from,height:to},geometry:{type:"Polygon",coordinates:[rings[0]]}});
        out.push(body("frame",dark?"#625f5a":"#dfd4c4",drawn,est-.45),body("frame",dark?"#775348":"#8f6252",est-.45,est));
      }
    }
    const roofTag=facadeNum(props,["roof:height","roof_height"],0);
    const roof=Math.max(.25,Math.min(Math.max(roofTag,.45),height*.15));
    const wallHeight=Math.max(0,height-base-roof);
    const floors=Math.min(24,Math.round(wallHeight/3.1));
    if(floors<1||wallHeight<2.4)continue;
    const story=wallHeight/floors;
    const identity=signature+"|"+height;
    let buildingWindows=0;
    for(let ri=0;ri<rings.length&&out.length<maxWindows;ri++){
      const sourceRing=rings[ri],ring=sourceRing.length>1&&sourceRing[0][0]===sourceRing[sourceRing.length-1][0]&&sourceRing[0][1]===sourceRing[sourceRing.length-1][1]?sourceRing.slice(0,-1):sourceRing;
      if(ring.length<3)continue;
      const points=ring.map(p=>({x:p[0]*latScale.lon,y:p[1]*latScale.lat}));
      let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y}
      const outward=area>=0?1:-1;
      for(let ei=0;ei<points.length&&out.length<maxWindows;ei++){
        const a=points[ei],b=points[(ei+1)%points.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
        if(len<5)continue;
        const count=Math.min(12,Math.max(1,Math.floor(len/4.2))),spacing=len/(count+1),width=Math.min(1.35,spacing*.54);
        if(width<.7)continue;
        const normal={x:outward*dy/len,y:-outward*dx/len},edge={a,b};
        for(let floor=0;floor<floors&&out.length<maxWindows;floor++){
          const bottom=base+floor*story+story*.27,windowHeight=story*.46;
          for(let wi=0;wi<count&&out.length<maxWindows;wi++){
            const mid=spacing*(wi+1),hash=facadeHash(identity+"|"+ri+"|"+ei+"|"+floor+"|"+wi);
            const lit=hash%100<(dark?36:7),glass=lit?(dark?"#ffd99a":"#d7ad62"):(dark?"#263b50":"#45677a");
            out.push(facadeWindow(edge,mid,width*.8,normal,latScale,bottom,windowHeight,[.01,.05],glass,"glass"));
            if(++buildingWindows>=360)break;
          }
          if(buildingWindows>=360)break;
        }
      }
    }
  }
  return out;
}
function refreshFacadeWindows(){
  if(!gm||!gmReady)return;
  const source=gm.getSource(FACADE_SOURCE);if(!source)return;
  if(gm.getZoom()<15.5){if(facadeSignature){facadeSignature="";source.setData(EMPTY)}return}
  const layers=gm.getStyle().layers.filter(l=>/^tt-3d-(?:o-)?w/.test(l.id)).map(l=>l.id);
  if(!layers.length){if(facadeSignature){facadeSignature="";source.setData(EMPTY)}return}
  const features=gm.queryRenderedFeatures({layers});
  const data=FC(facadeFeatures(features)),signature=JSON.stringify(data.features);
  if(signature!==facadeSignature){facadeSignature=signature;source.setData(data)}
  facadeErrorShown=false;
}
function scheduleFacadeWindows(){
  if(!gm)return;clearTimeout(facadeTimer);
  facadeTimer=setTimeout(()=>{try{refreshFacadeWindows()}catch(e){if(!facadeErrorShown){facadeErrorShown=true;toast("Detaliile fațadelor 3D nu s-au putut actualiza: "+e.message,8000)}}},180);
}
/* rezervă: dacă TomTom nu dă clădiri cu înălțimi în zona vizibilă, ridic clădirile din datele OpenStreetMap (OpenFreeMap) */
function osmBuildings(why){
  if(!gm||!gmReady)return;
  try{
    const L=gm.getStyle().layers,earth=cfg.earth==="1",dark=isDark();
    clearFacadeLayers();
    L.filter(l=>/^tt-3d-/.test(l.id)).forEach(l=>{try{gm.removeLayer(l.id)}catch(e){}});
    if(!gm.getSource("ofm"))gm.addSource("ofm",{type:"vector",url:"https://tiles.openfreemap.org/planet",attribution:"© OpenStreetMap · OpenFreeMap"});
    const E=bldExprs(dark),before=b3dAnchor(gm.getStyle().layers),b={source:"ofm","source-layer":"building",filter:["!=",["get","hide_3d"],true]},op=earth?.72:1;
    if(!earth){
      const sh=Object.assign({id:"tt-3d-o-s",type:"fill",minzoom:15,paint:{"fill-color":dark?"#000000":"#3a2f25","fill-opacity":dark?.5:.2,"fill-translate-anchor":"map","fill-translate":["interpolate",["linear"],["zoom"],15,["literal",[1,1.5]],19,["literal",[9,11]]]}},b);
      try{gm.addLayer(sh,before)}catch(e){sh.paint["fill-translate"]=[4,5];gm.addLayer(sh,before)}
    }
    gm.addLayer(Object.assign({id:"tt-3d-o-w",type:"fill-extrusion",minzoom:15,paint:{"fill-extrusion-color":E.wall,"fill-extrusion-height":E.top,"fill-extrusion-base":E.mh,"fill-extrusion-opacity":op,"fill-extrusion-vertical-gradient":true}},b),before);
    gm.addLayer(Object.assign({id:"tt-3d-o-r",type:"fill-extrusion",minzoom:15,paint:{"fill-extrusion-color":E.roof,"fill-extrusion-height":E.roofTop,"fill-extrusion-base":E.top,"fill-extrusion-opacity":op,"fill-extrusion-vertical-gradient":true}},b),before);
    addFacadeLayers("tt-3d-o-r");
    L.forEach(l=>{if(l.type==="fill-extrusion"&&!/^tt-3d-/.test(l.id)){try{gm.setLayoutProperty(l.id,"visibility","none")}catch(e){}}});
    gm._b3d=1;
    scheduleFacadeWindows();
    toast((why?why+" ":"")+"Folosesc clădirile 3D din OpenStreetMap "+(curSU?"peste harta TomTom.":"pe harta OpenStreetMap.")+" Înclină harta și dă zoom ≥15.",9000);
  }catch(e){toast("Clădiri 3D: "+e.message,12000)}
}
/* după ce harta se liniștește la zoom ≥15 verific dacă clădirile TomTom chiar apar (cu înălțimi); dacă nu, trec pe rezervă */
function b3dCheck(){
  if(!gm||!gmReady||gm.getZoom()<14.5)return;
  /* reverific clădirile TomTom după ce m-am mutat peste 500 m; cele OSM rămân */
  const c=gm.getCenter(),here={lat:c.lat,lon:c.lng};
  if(gm._b3d&&(gm.getLayer("tt-3d-o-w")||!gm._b3dAt||hav(gm._b3dAt,here)<500)){if(!gm._b3dAt)gm._b3dAt=here;return}
  if(typeof gm.loaded==="function"&&!gm.loaded())return;
  if(!curSU){osmBuildings("Harta de rezervă");return}
  gm._b3d=1;gm._b3dAt=here;
  const ids=gm.getStyle().layers.filter(l=>/^tt-3d-w/.test(l.id)).map(l=>l.id);
  let f=[];try{f=ids.length?gm.queryRenderedFeatures({layers:ids}):[]}catch(e){}
  const withH=f.filter(x=>+(x.properties&&x.properties.height)>0).length;
  if(f.length>=5&&withH>=f.length*.3)return;
  osmBuildings(f.length?"Clădirile TomTom din zonă nu au înălțimi.":"TomTom nu are clădiri în zona asta.");
}
function build3d(earth){
  if(!gm||!curSU)return;
  const st=gm.getStyle(),L=st.layers,mine=/^(rt|nrt|ndone|pts|cl|sel|stops|me|ow|sg|sp|tt)-/;
  clearFacadeLayers();
  L.filter(l=>/^tt-3d-/.test(l.id)).forEach(l=>{try{gm.removeLayer(l.id)}catch(e){}});
  const BRE=/build|town block|station|worship|cultural|government|hospital|hotel|school|factory/i,found=new Map();
  L.forEach(l=>{if((l.type==="fill"||l.type==="fill-extrusion")&&l.source&&l["source-layer"]&&BRE.test(l["source-layer"]))found.set(l.source+"|"+l["source-layer"],{source:l.source,sl:l["source-layer"]})});
  if(!found.size){
    const cnt={};L.forEach(l=>{if(l.source&&l["source-layer"])cnt[l.source]=(cnt[l.source]||0)+1});
    const src=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0],sd=src&&(st.sources||{})[src];
    if(sd&&sd.type==="vector")["Other building","Other town block","School building","Hospital building","Hotel building","Factory building","Place of worship","Cultural Facility","Railway Station","Subway Station","Government Administration Office"].forEach(n=>found.set(src+"|"+n,{source:src,sl:n}));
  }
  if(!found.size){toast("Stilul TomTom nu are date de clădiri.",8000);return}
  const dark=isDark();
  const H=["max",3.2,bldNum(["height","render_height"],["max",6,["*",bldNum(["building:levels","levels"],0),3.1]])];
  const MH=bldNum(["ground_height","min_height","render_min_height"],0);
  const E=bldExprs(dark,H,MH);
  const before=b3dAnchor(L);
  gm._b3d=0;
  let i=0,ok=0;
  found.forEach(g=>{
    const b={source:g.source,"source-layer":g.sl};
    try{
      if(!earth){
        const sh=Object.assign({id:"tt-3d-s"+i,type:"fill",minzoom:15,paint:{"fill-color":dark?"#000000":"#3a2f25","fill-opacity":dark?.5:.2,"fill-translate-anchor":"map","fill-translate":["interpolate",["linear"],["zoom"],15,["literal",[1,1.5]],19,["literal",[9,11]]]}},b);
        try{gm.addLayer(sh,before)}catch(e){sh.paint["fill-translate"]=[4,5];gm.addLayer(sh,before)}
      }
      const op=earth?.72:1;
      gm.addLayer(Object.assign({id:"tt-3d-w"+i,type:"fill-extrusion",minzoom:14,paint:{"fill-extrusion-color":E.wall,"fill-extrusion-height":E.top,"fill-extrusion-base":E.mh,"fill-extrusion-opacity":op,"fill-extrusion-vertical-gradient":true}},b),before);
      gm.addLayer(Object.assign({id:"tt-3d-r"+i,type:"fill-extrusion",minzoom:14,paint:{"fill-extrusion-color":E.roof,"fill-extrusion-height":E.roofTop,"fill-extrusion-base":E.top,"fill-extrusion-opacity":op,"fill-extrusion-vertical-gradient":true}},b),before);
      if(gm.getLayer("tt-3d-w"+i))ok++;
    }catch(e){}
    i++;
  });
  if(!ok){osmBuildings("TomTom: straturile de clădiri nu au putut fi adăugate"+(gm._lastErr?" ("+String(gm._lastErr).slice(0,80)+")":"")+".");return}
  if(gm.getLayer("tt-3d-r0")){
    addFacadeLayers(before);
    gm.getStyle().layers.filter(l=>/^tt-3d-r\d+$/.test(l.id)).forEach(l=>{if(before)gm.moveLayer(l.id,before);else gm.moveLayer(l.id)});
  }
  /* ascund stratele 3D proprii ale stilului ca să nu se dubleze */
  L.forEach(l=>{if(l.type==="fill-extrusion"&&!/^tt-3d-/.test(l.id)){try{gm.setLayoutProperty(l.id,"visibility","none")}catch(e){}}});
  try{gm.setLight(earth?{anchor:"viewport",color:"#fff4e0",intensity:.7,position:[1.5,210,48]}:{anchor:"viewport",color:dark?"#c9d6f0":"#fff1d9",intensity:dark?.55:.62,position:[1.4,205,52]})}catch(e){}
  scheduleFacadeWindows();
  if(!b3dMsg){b3dMsg=true;toast("Clădiri 3D TomTom: "+ok+" straturi. Înclină harta (buton 3D) și dă zoom ≥15.",6000)}
}
function diag3d(){
  const o=[],st=gm.getStyle(),L=st.layers;
  o.push("Raport hartă · "+new Date().toISOString().slice(0,16));
  o.push("ready="+gmReady+" zoom="+gm.getZoom().toFixed(1)+" pitch="+Math.round(gm.getPitch())+" satelit="+cfg.earth+" tema="+(isDark()?"noapte":"zi")+" b3d="+gm._b3d+" osm3d="+(gm.getSource("ofm")?"da":"nu"));
  o.push("stil: "+(curSU?curSU.replace(/key=[^&]+/,"key=***"):"REZERVĂ OSM")+" · ttOff="+ttOff);
  o.push("erori: "+((window.__errs||[]).slice(-6).join(" | ")||"-"));
  o.push("surse: "+Object.keys(st.sources||{}).map(k=>k+":"+st.sources[k].type).join(", "));
  const ty={};L.forEach(l=>ty[l.type]=(ty[l.type]||0)+1);o.push("straturi: "+L.length+" "+JSON.stringify(ty));
  o.push("source-layers: "+[...new Set(L.filter(l=>l["source-layer"]).map(l=>l["source-layer"]))].slice(0,70).join(", "));
  const bl=L.filter(l=>l["source-layer"]&&/build|block|station|worship|cultural|government|hospital|hotel|school|factory/i.test(l["source-layer"]+" "+l.id)&&!/^tt-/.test(l.id));
  o.push("clădiri în stil: "+(bl.map(l=>l.id+"("+l.type+","+l["source-layer"]+",minz="+(l.minzoom||0)+","+((l.layout||{}).visibility||"vizibil")+")").join("; ")||"niciuna"));
  const mine=L.filter(l=>/^tt-3d-/.test(l.id)&&l.type==="fill-extrusion");
  const q=["straturi 3D proprii="+mine.length];
  try{const f=gm.queryRenderedFeatures({layers:mine.map(l=>l.id)});q.push("randate proprii="+f.length);if(f[0])q.push("ex="+JSON.stringify(f[0].properties).slice(0,200))}catch(e){q.push("err "+e.message)}
  try{const f2=gm.queryRenderedFeatures({layers:bl.map(l=>l.id)});q.push("randate din stil="+f2.length);if(f2[0])q.push("props="+JSON.stringify(f2[0].properties).slice(0,220))}catch(e){q.push("err2 "+e.message)}
  o.push(q.join(" · "));
  return o.join("\n");
}
let earthErr=0;
function revertEarth(msg){
  if(cfg.earth!=="1"||!gm)return;cfg.earth="0";try{localStorage.setItem("traseu_cfg",JSON.stringify(cfg))}catch(e){}
  $("f4").textContent="🛰";gmReady=false;gm.setStyle(baseStyle(),{diff:false});styleWatch();toast(msg,10000);
}
/* satelit: imagine Esri sub harta TomTom, cu clădirile 3D translucide deasupra */
function applyEarth(){
  try{
    gm.addSource("sat",{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,maxzoom:19,attribution:"Imagini © Esri, Maxar, Earthstar Geographics"});
    const L0=gm.getStyle().layers,mine=/^(rt|nrt|ndone|pts|cl|sel|stops|me|ow|sg|sp|tt)-/,first=L0.find(l=>l.type!=="background");
    gm.addLayer({id:"sat-r",type:"raster",source:"sat"},first&&first.id);
    L0.forEach(l=>{
      if(mine.test(l.id)||l.id==="sat-r"||l.type==="background"||isFlowLayer(l))return;
      if(l.type==="symbol"){try{gm.setPaintProperty(l.id,"text-color","#ffffff");gm.setPaintProperty(l.id,"text-halo-color","rgba(0,0,0,.7)");gm.setPaintProperty(l.id,"text-halo-width",1.4)}catch(e){}}
      else{try{gm.setLayoutProperty(l.id,"visibility","none")}catch(e){}}
    });
  }catch(e){}
  try{build3d(true)}catch(e){}
}
/* dacă style.load nu mai vine (rețea, stil blocat), nu las harta „înghețată": trec pe harta de rezervă */
function styleWatch(){
  if(!gm)return;clearTimeout(gm._sw);
  gm._sw=setTimeout(()=>{if(gm&&!gmReady){curSU=null;gm.setStyle(FALLBACK,{diff:false});toast("Stilul hărții nu s-a încărcat. Folosesc harta de rezervă.",10000)}},15000);
}
function applyMapStyle(){
  try{sgVis()}catch(e){}
  if(!gm||!gmReady)return;
  const su=styleUrl();
  if(su!==curSU){curSU=su;gmReady=false;gm.setStyle(su||FALLBACK,{diff:false});styleWatch()}
}
