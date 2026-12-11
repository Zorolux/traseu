/* Inițializare hartă MapLibre și desenarea punctelor/rutei */
function toast(t,ms){const e=$("mt");e.textContent=t;e.classList.add("on");clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove("on"),ms||9000)}
function initMap(){
  if(gm)return;
  if(typeof maplibregl==="undefined"){if(!initMap.w){initMap.w=1;toast("Biblioteca hărții nu s-a încărcat. Verifică internetul sau dezactivează blocantele de conținut.",20000)}return}
  try{
    gm=new maplibregl.Map({container:"map",style:baseStyle(),center:[25,45.9],zoom:5.5,attributionControl:false,maxPitch:75,fadeDuration:150});
    gm.addControl(new maplibregl.AttributionControl({compact:true}),"top-left");
    gm.on("error",e=>{
      const eu=(e&&e.error&&e.error.url)||"";
      try{const a=window.__errs=window.__errs||[];a.push(((e&&e.error&&e.error.message)||"?").slice(0,80)+(eu?" @"+eu.replace(/key=[^&]+/,"key=***").slice(0,80):"")+((e&&e.error&&e.error.status)?" st="+e.error.status:""));if(a.length>20)a.shift()}catch(x){}
      if(curSU&&/style\.json/.test(eu)&&!gm._ttf){gm._ttf=1;ttOff=true;curSU=null;gmReady=false;gm.setStyle(FALLBACK,{diff:false});toast("Harta TomTom nu s-a putut încărca (cheie invalidă sau fără acces la Map Display / Assets). Folosesc harta de rezervă OpenStreetMap.",10000);return}
      if(e&&e.sourceId==="sat"&&cfg.earth==="1"&&++earthErr>=3)revertEarth("Imaginile din satelit nu se încarcă. Am revenit la harta obișnuită.");
      const m=(e&&e.error&&e.error.message)||"";gm._lastErr=m;if(!gmReady||/pbf|sprite|style|json/i.test(m))toast("Hartă: "+m.slice(0,150),9000)});
    gm.on("idle",()=>{try{b3dCheck();scheduleFacadeWindows()}catch(e){}});
    setInterval(()=>{try{b3dCheck();if(nav.on)scheduleFacadeWindows()}catch(e){}},3000);
    if(!ttKey)setTimeout(()=>toast("Harta TomTom cere cheia TomTom: Setări → Hartă TomTom și trafic live. Până atunci văd harta de rezervă OpenStreetMap.",12000),1500);
    setTimeout(()=>{if(gm&&!gmReady&&!gm._fb){gm._fb=1;toast("Stilul hărții nu s-a încărcat. Folosesc harta de rezervă (OpenStreetMap).",12000);gm.setStyle(FALLBACK,{diff:false})}},10000);
    gm.addControl(new maplibregl.NavigationControl({showZoom:false,visualizePitch:true}),"top-right");
    gm.on("style.load",()=>{try{
      const lay=gm.getStyle().layers,ff=(lay.find(l=>l.type==="symbol"&&l.layout&&l.layout["text-font"])||{layout:{}}).layout["text-font"]||["Noto Sans Regular"];
      ["rt","nrt","ndone","tf","sel","stops","me"].forEach(id=>gm.addSource(id,{type:"geojson",data:EMPTY}));gm.addSource("pts",{type:"geojson",data:EMPTY,cluster:true,clusterRadius:42,clusterMaxZoom:13});
      lineLayers("rt","#007aff");lineLayers("ndone","#8e8e93");lineLayers("nrt","#007aff");gm.addLayer({id:"tf-l",type:"line",source:"tf",layout:{"line-join":"round","line-cap":"butt"},paint:{"line-color":["get","c"],"line-width":routeW(0)}});try{gm.getSource("tf").setData(tfNow())}catch(e){}
      try{["rt-c","rt-l","nrt-c","nrt-l","ndone-c","ndone-l","tf-l"].forEach(id=>gm.setPaintProperty(id,"line-offset",laneStops(laneLat=gm.getCenter().lat)))}catch(e){}
      gm.addLayer({id:"me-a",type:"circle",source:"me",paint:{"circle-color":"#007aff","circle-opacity":.14,"circle-radius":["interpolate",["exponential",2],["zoom"],0,["get","k0"],22,["*",["get","k0"],4194304]]}});
      const NC=["!",["has","point_count"]];
      gm.addLayer({id:"cl-c",type:"circle",source:"pts",filter:["has","point_count"],paint:{"circle-color":"#8e8e93","circle-opacity":.92,"circle-radius":["step",["get","point_count"],16,10,20,50,25],"circle-stroke-color":"#ffffff","circle-stroke-width":2.5}});
      gm.addLayer({id:"cl-n",type:"symbol",source:"pts",filter:["has","point_count"],layout:{"text-field":["get","point_count_abbreviated"],"text-font":ff,"text-size":13,"text-allow-overlap":true},paint:{"text-color":"#ffffff"}});
      gm.addLayer({id:"pts-h",type:"circle",source:"pts",filter:NC,paint:{"circle-radius":20,"circle-opacity":0,"circle-stroke-opacity":0}});
      gm.addLayer({id:"pts-c",type:"circle",source:"pts",filter:NC,paint:{"circle-radius":["interpolate",["linear"],["zoom"],6,3,16,7],"circle-color":"#8e8e93","circle-stroke-color":"#ffffff","circle-stroke-width":2}});
      gm.addLayer({id:"pts-l",type:"symbol",source:"pts",filter:NC,minzoom:13,layout:{"text-field":["get","n"],"text-font":ff,"text-size":12,"text-anchor":"top","text-offset":[0,1.1],"text-optional":true,"text-max-width":9},paint:{"text-color":"#1c1c1e","text-halo-color":"#ffffff","text-halo-width":1.6}});
      gm.addLayer({id:"sel-c",type:"circle",source:"sel",paint:{"circle-radius":["interpolate",["linear"],["zoom"],6,7,16,13],"circle-color":["case",["==",["get","d"],1],"#34c759","#007aff"],"circle-stroke-color":"#ffffff","circle-stroke-width":3}});
      gm.addLayer({id:"sel-l",type:"symbol",source:"sel",minzoom:10,layout:{"text-field":["get","n"],"text-font":ff,"text-size":12.5,"text-anchor":"top","text-offset":[0,1.3],"text-optional":true,"text-max-width":9},paint:{"text-color":"#1c1c1e","text-halo-color":"#ffffff","text-halo-width":1.6}});
      gm.addLayer({id:"stops-c",type:"circle",source:"stops",paint:{"circle-radius":14,"circle-color":"#007aff","circle-stroke-color":"#ffffff","circle-stroke-width":3}});
      gm.addLayer({id:"stops-n",type:"symbol",source:"stops",layout:{"text-field":["get","n"],"text-font":ff,"text-size":13,"text-allow-overlap":true,"text-ignore-placement":true},paint:{"text-color":"#ffffff"}});
      gm.addLayer({id:"me-d",type:"circle",source:"me",paint:{"circle-radius":8,"circle-color":"#007aff","circle-stroke-color":"#ffffff","circle-stroke-width":3}});
      try{addSg(ff)}catch(e){toast("Semne: "+e.message,8000)}
      try{if(cfg.earth==="1")applyEarth();else build3d(false)}catch(e){toast("Clădiri 3D: "+e.message,12000)}
      try{trafficApply()}catch(e){}
      try{ensureGp(true);gDraw()}catch(e){}
      gmReady=true;
      if(typeof nav!=="undefined"&&nav.on&&nav.geo.length){gm.getSource("nrt").setData(rtData());["rt-c","rt-l"].forEach(id=>{try{gm.setLayoutProperty(id,"visibility","none")}catch(e){}})}
      const q=pend||lastDraw;pend=null;if(q)drawMap(q[0],q[1]);
    }catch(e){toast("Eroare straturi hartă: "+e.message,15000);try{if(cfg.earth!=="1")build3d(false)}catch(x){}gmReady=true;const q2=pend||lastDraw;pend=null;if(q2)try{drawMap(q2[0],q2[1])}catch(x){}}});
    ["pts-h","sel-c"].forEach(id=>gm.on("click",id,e=>{if(e.features&&e.features.length)openPc(e.features[0].properties.i,true)}));
    gm.on("move",sgTrackMove);
    gm.on("moveend",()=>{clearTimeout(sgT);sgT=setTimeout(sgFetch,700)});
    gm.on("error",e=>{const st=e&&e.error&&e.error.status;if(e&&e.sourceId==="tt"&&(st===403||st===429)&&!ttTrOff){ttTrOff=true;toast("Trafic: cheie TomTom fără acces la Traffic API sau limita zilnică atinsă.",8000);trafficApply()}});
    ["sg-i","sg-c"].forEach(id=>gm.on("click",id,e=>{const f=e.features&&e.features[0];if(f)toast(SGNAME[f.properties.k]||"Semn",3500)}));
    gm.on("click","sp-c",e=>{const f=e.features&&e.features[0];if(f)toast("Limită de viteză: "+f.properties.v+" km/h",3500)});
    gm.on("click","cl-c",e=>{gm.easeTo({center:e.features[0].geometry.coordinates,zoom:gm.getZoom()+2.2})});
    gm.on("click",e=>{const f=gm.queryRenderedFeatures(e.point,{layers:["pts-h","sel-c","cl-c"]});if(!f.length)closePc()});
    gm.on("click",e=>{if(!pick)return;const f=gm.queryRenderedFeatures(e.point,{layers:["pts-h","sel-c","cl-c"]});if(f.length)return;dropDest(e.point)});
    gm.on("contextmenu",e=>{if(!nav.on)dropDest(e.point)});
    (function(){
      const el=gm.getCanvasContainer();let lt=null,sx=0,sy=0;
      const cancel=()=>{clearTimeout(lt);lt=null};
      el.addEventListener("touchstart",ev=>{cancel();if(nav.on||ev.touches.length!==1)return;const t=ev.touches[0];sx=t.clientX;sy=t.clientY;
        lt=setTimeout(()=>{lt=null;const r=el.getBoundingClientRect();try{navigator.vibrate&&navigator.vibrate(15)}catch(x){}dropDest({x:sx-r.left,y:sy-r.top})},550)},{passive:true});
      el.addEventListener("touchmove",ev=>{const t=ev.touches[0];if(lt&&t&&Math.hypot(t.clientX-sx,t.clientY-sy)>10)cancel()},{passive:true});
      ["touchend","touchcancel"].forEach(n=>el.addEventListener(n,cancel,{passive:true}));
    })();
    
  }catch(e){gm=null;toast("Harta nu poate porni: "+e.message,20000)}
}
function paintMe(){if(!gmReady)return;gm.getSource("me").setData(start?FC([pt([start.lon,start.lat],{k0:gpsAcc/(156543.03*Math.cos(start.lat*Math.PI/180))})]):EMPTY)}
function drawMap(m,r){try{drawMap0(m,r)}catch(e){toast("Eroare hartă: "+e.message,12000)}}
function drawMap0(m,r){
  lastDraw=[m,r];initMap();if(!gm)return;
  if(!gmReady){pend=[m,r];return}
  const un=[],se=[];m.pts.forEach((p,i)=>{const sl=m.sel.has(i),dn=m.done.includes(i);(sl||dn?se:un).push(pt([p.lon,p.lat],{i,n:p.name,d:dn?1:0}))});
  maps.forEach(mm=>{if(mm!==m)mm.pts.forEach((p,i)=>{const sl=mm.sel.has(i),dn=mm.done.includes(i);if(sl||dn)se.push(pt([p.lon,p.lat],{i:-1,n:p.name,d:dn?1:0}))})});
  gm.getSource("pts").setData(FC(un));gm.getSource("sel").setData(FC(se));
  gm.getSource("rt").setData(r?LN((r.geo||r.route.map(p=>[p.lat,p.lon])).map(c=>[c[1],c[0]])):EMPTY);
  try{if(r){const g0=r.geo||r.route.map(p=>[p.lat,p.lon]);applyLane(g0[g0.length>>1][0])}}catch(e){}
  tfPlan=tfPlanFrom(r);applyTf();
  gm.getSource("stops").setData(FC(r?r.route.map((p,i)=>({p,i})).filter(o=>o.i>0&&!(start&&o.p.lat===start.lat&&o.p.lon===start.lon)).map(o=>pt([o.p.lon,o.p.lat],{n:String(o.i)})):[]));
  paintMe();
  if(nav.on)return;
  const key=m.id+(r?"r":"p");
  if(key!==lastKey||r!==lastR){lastKey=key;lastR=r;
    const b=new maplibregl.LngLatBounds();
    if(r){r.route.forEach(p=>b.extend([p.lon,p.lat]));(r.geo||[]).forEach(c=>b.extend([c[1],c[0]]));if(start)b.extend([start.lon,start.lat])}
    else m.pts.forEach(p=>b.extend([p.lon,p.lat]));
    if(!b.isEmpty()){gm.resize();gm.fitBounds(b,{padding:LS()?{top:50,bottom:50,left:Math.min(innerWidth*.44,400)+30,right:50}:{top:130,bottom:sheetPx()+40,left:36,right:36},maxZoom:16,duration:700,pitch:0,bearing:0})}else if(start){gm.resize();gm.jumpTo({center:[start.lon,start.lat],zoom:14})}
  }
}
