/* GPS liber: căutare adrese, alegere pe hartă, destinație */
/* ---------- GPS liber: caută o stradă / un loc sau alege pe hartă, apoi navighează ---------- */
let dest=null,dmk=null,pick=false,snapBefore=null,gsTok=0;
function ensureMap(){if(!M()){const m=newMap("Locurile mele",[]);maps.push(m);cur=m.id;save();render()}}
function recents(){try{return JSON.parse(localStorage.getItem("t2recent")||"[]")}catch(e){return[]}}
function pushRecent(d){try{const r=recents().filter(x=>Math.abs(x.lat-d.lat)>1e-5||Math.abs(x.lon-d.lon)>1e-5);r.unshift({name:d.name,addr:d.addr||"",lat:d.lat,lon:d.lon});localStorage.setItem("t2recent",JSON.stringify(r.slice(0,8)))}catch(e){}}
function peekMap(){if(snapBefore==null)snapBefore=snap;try{setSnap("peek")}catch(e){}}
function exitGps(){
  pick=false;$("pkb").hidden=true;dest=null;try{dmk&&dmk.remove()}catch(e){}dmk=null;$("dc").classList.remove("on");
  const ok=M()&&!nav.on;$("fab").hidden=!ok;$("f4").hidden=$("f3").hidden=!ok;
  if(snapBefore!=null){const s0=snapBefore;snapBefore=null;try{setSnap(s0)}catch(e){}}
}
function startPick(){
  try{closePc()}catch(e){}
  if(dest)exitGps();
  ensureMap();closeSheet();pick=true;$("pkb").hidden=false;peekMap();
}
function paintDc(){
  if(!dest)return;
  $("dcn").textContent=dest.name;
  let a=(dest.addr&&dest.addr!==dest.name)?dest.addr:"";if(a.length>90)a=a.slice(0,88)+"…";
  const d=dest.dur?mn(dest.dur)+" · "+km(dest.dist):(start?"în linie dreaptă "+km(hav(start,dest)):"");
  $("dcs").textContent=[a,d].filter(Boolean).join(" · ");
  if(dmk){try{dmk.getElement().firstChild.textContent=dest.name}catch(e){}}
}
async function destEta(dd){
  if(!start)return;
  try{
    const r=await fetch("https://router.project-osrm.org/route/v1/driving/"+start.lon+","+start.lat+";"+dd.lon+","+dd.lat+"?overview=false"),j=await r.json();
    if(j.code==="Ok"&&dest===dd){dd.dist=j.routes[0].distance;dd.dur=j.routes[0].duration;paintDc()}
  }catch(e){}
}
function setDest(d,o){
  o=o||{};ensureMap();try{closePc()}catch(e){}
  pick=false;$("pkb").hidden=true;closeSheet();
  const dd={lat:d.lat,lon:d.lon,name:d.name||"Punct ales pe hartă",addr:d.addr||""};dest=dd;
  if(gm){
    try{dmk&&dmk.remove()}catch(e){}
    const el=document.createElement("div");el.className="dst";el.innerHTML="<span></span><i>📍</i>";el.firstChild.textContent=dd.name;
    dmk=new maplibregl.Marker({element:el,anchor:"bottom"}).setLngLat([dd.lon,dd.lat]).addTo(gm);
  }
  peekMap();
  if(gm&&o.fly)gm.easeTo({center:[dd.lon,dd.lat],zoom:o.keep?gm.getZoom():Math.max(gm.getZoom(),15),pitch:0,bearing:0,offset:[0,-70],duration:600});
  paintDc();
  $("dc").classList.add("on");$("fab").hidden=true;$("f4").hidden=$("f3").hidden=true;
  destEta(dd);
  return dd;
}
function featAt(pt){
  try{
    const fs=gm.queryRenderedFeatures([[pt.x-10,pt.y-10],[pt.x+10,pt.y+10]]);
    for(const f of fs){
      if(!f.layer||f.layer.type!=="symbol"||MINE_RE.test(f.layer.id)||/^(tt-3d|sg-|ow-|rd-|sp-)/.test(f.layer.id))continue;
      const p=f.properties||{},n=p["name:ro"]||p.name||p.name_en||p["name:en"];
      if(n&&f.geometry&&f.geometry.type==="Point"){const c=f.geometry.coordinates;return{name:String(n),lat:c[1],lon:c[0]}}
    }
  }catch(e){}
  return null;
}
function dropDest(pt){
  if(!gm||nav.on)return;
  const ll=gm.unproject([pt.x,pt.y]),f=featAt(pt);
  const dd=setDest({lat:f?f.lat:ll.lat,lon:f?f.lon:ll.lng,name:f?f.name:"Punct ales pe hartă",addr:""},{fly:true,keep:true});
  revGeo(dd.lat,dd.lon).then(r=>{if(!r||dest!==dd)return;if(!f&&r.name)dd.name=r.name;if(r.addr)dd.addr=r.addr;paintDc()});
}
const stName=a=>a.streetName?a.streetName+(a.streetNumber?" "+a.streetNumber:""):"";
async function revGeo(lat,lon){
  if(ttKey&&!ttOff){
    try{
      const r=await fetch("https://api.tomtom.com/search/2/reverseGeocode/"+lat.toFixed(6)+","+lon.toFixed(6)+".json?key="+encodeURIComponent(ttKey)+"&language=ro-RO&radius=60");
      if(r.ok){const j=await r.json(),a=j.addresses&&j.addresses[0]&&j.addresses[0].address;if(a)return{name:stName(a)||a.freeformAddress||"",addr:a.freeformAddress||""}}
    }catch(e){}
  }
  try{
    const r=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=ro&lat="+lat+"&lon="+lon);
    if(r.ok){const j=await r.json(),a=j.address||{},road=a.road||a.pedestrian||a.footway||"";
      return{name:j.name||(road?road+(a.house_number?" "+a.house_number:""):(j.display_name||"").split(",")[0]),addr:j.display_name||""}}
  }catch(e){}
  return null;
}
async function geoSearch(q,auto){
  const c=gm?gm.getCenter():(start?{lat:start.lat,lng:start.lon}:null);
  if(ttKey&&!ttOff){
    try{
      const r=await fetch("https://api.tomtom.com/search/2/search/"+encodeURIComponent(q)+".json?key="+encodeURIComponent(ttKey)+"&limit=8&language=ro-RO&typeahead="+(auto?"true":"false")+(c?"&lat="+c.lat.toFixed(4)+"&lon="+c.lng.toFixed(4):""));
      if(r.ok){
        const j=await r.json();
        return(j.results||[]).filter(x=>x.position).map(x=>{const a=x.address||{};return{name:(x.poi&&x.poi.name)||stName(a)||a.freeformAddress||"",addr:a.freeformAddress||"",lat:x.position.lat,lon:x.position.lon}});
      }
    }catch(e){}
  }
  try{
    const r=await fetch("https://photon.komoot.io/api/?limit=8&q="+encodeURIComponent(q)+(c?"&lat="+c.lat.toFixed(4)+"&lon="+c.lng.toFixed(4):""));
    if(r.ok){
      const j=await r.json(),out=(j.features||[]).filter(f=>f.geometry&&f.geometry.coordinates).map(f=>{
        const p=f.properties||{},st=p.street?p.street+(p.housenumber?" "+p.housenumber:""):"",nm=p.name||st||p.city||"";
        const addr=[st&&st!==nm?st:"",p.district,p.city&&p.city!==nm?p.city:"",p.state,p.country].filter(Boolean).join(", ");
        return{name:nm,addr,lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0]}});
      if(out.length||auto)return out;
    }
  }catch(e){if(auto)throw e}
  if(auto)return[];
  const vb=c?"&viewbox="+[c.lng-.7,c.lat+.7,c.lng+.7,c.lat-.7].map(v=>v.toFixed(4)).join(","):"";
  const r=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&accept-language=ro&q="+encodeURIComponent(q)+vb);
  if(!r.ok)throw new Error("HTTP "+r.status);
  const j=await r.json();
  return j.map(x=>{const a=x.address||{},road=a.road||a.pedestrian||"";return{name:x.name||(road?road+(a.house_number?" "+a.house_number:""):(x.display_name||"").split(",")[0]),addr:x.display_name||"",lat:+x.lat,lon:+x.lon}});
}
function gRes(list,box){
  box.innerHTML="";
  list.forEach(d=>{
    const e=document.createElement("div");e.className="gi";
    const x=document.createElement("div");x.className="gx";
    const b=document.createElement("b");b.textContent=d.name||"Fără nume";
    const sp=document.createElement("span");sp.className="m";sp.textContent=d.addr||"";
    x.append(b,sp);
    const a=document.createElement("button");a.className="ga";a.textContent="＋";a.setAttribute("aria-label","Adaugă în traseul GPS");
    a.onclick=ev=>{ev.stopPropagation();if(gAdd(d)){toast("Adăugat în traseul GPS ("+gst.length+")",2500);paintGroute();gCalc(false)}else toast("Era deja în traseul GPS",2000)};
    e.append(x,a);e.onclick=()=>setDest(d,{fly:true});box.append(e);
  });
}
async function gSearch(auto){
  auto=auto===true;
  const q=$("gq").value.trim(),t=++gsTok,msg=$("gmm"),box=$("gres");
  if(!q){msg.textContent="";box.innerHTML="";return}
  const pre=[],c=parseCoords(q);
  if(c)pre.push({name:"Coordonate "+c.lat.toFixed(5)+", "+c.lon.toFixed(5),addr:"Punct după coordonate",lat:c.lat,lon:c.lon});
  const nq=norm(q),loc=[];
  maps.forEach(mm=>mm.pts.forEach(p=>{if(loc.length<4&&norm(p.name).includes(nq))loc.push({name:p.name,addr:"📌 Punct din „"+mm.name+"”",lat:p.lat,lon:p.lon})}));
  if(auto){if(pre.length||loc.length){gRes([...pre,...loc],box);msg.textContent=""}if(q.length<3||c)return}
  else{msg.className="msg";msg.textContent="Se caută…";box.innerHTML=""}
  let net=[],err=null;
  if(!c){try{net=await geoSearch(q,auto)}catch(e){err=e}}
  if(t!==gsTok)return;
  const all=[...pre,...loc,...net];
  if(auto&&!all.length&&err)return;
  gRes(all,box);
  msg.className=all.length?"msg":"msg er";
  msg.textContent=all.length?"":(err?"Căutarea nu a mers (verifică internetul).":"Nimic găsit. Încearcă altfel, de exemplu „stradă, oraș”.");
}
function paintGps(){const r=recents(),w=$("grc");w.hidden=!r.length;gRes(r,$("grl"))}
async function goDest(){
  const d=dest;if(!d)return;
  pushRecent(d);exitGps();manual=false;gpsOk=null;
  await startNav({lat:d.lat,lon:d.lon,name:d.name});
}
function addDest(){
  const m=M();if(!m||!dest)return;
  const d=dest;let i=m.pts.findIndex(q=>Math.abs(q.lat-d.lat)<1e-6&&Math.abs(q.lon-d.lon)<1e-6);
  if(i<0){m.pts.push({name:d.name,lat:d.lat,lon:d.lon,desc:d.addr||"",folder:"Adăugat de mine"});i=m.pts.length-1}
  m.sel.add(i);pushRecent(d);exitGps();render();changed();toast("Adăugat la traseu: "+d.name,4000);
}
$("emg").onclick=()=>{ensureMap();sTab("gps");getLoc(true).then(ok=>{if(ok&&gm&&start)gm.easeTo({center:[start.lon,start.lat],zoom:14,duration:700})})};
$("gsb").onclick=gSearch;
$("gq").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();gSearch();try{$("gq").blur()}catch(x){}}});
