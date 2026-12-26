/* OSRM, calcul traseu, linkuri de navigare, afișare rută */
const reasonGen=c=>c==="ROAD_WORK"?"lucrărilor":c==="ROAD_CLOSURE"?"unui drum închis":c==="JAM"?"aglomerației":"traficului";
/* «curb»: la fiecare oprire se ajunge cu punctul pe partea dreaptă (OSRM ține cont și de sensurile unice).
   Dacă serverul nu găsește drum așa, se cere din nou fără restricție. */
const curbQ=n=>"&approaches=unrestricted"+";curb".repeat(n-1);
async function osrmCurb(path,n,ms){
  try{const j=await osrmGet(path+curbQ(n),ms);if(j&&j.code==="Ok")return j}catch(e){}
  return osrmGet(path,ms);
}
async function osrmMatrix(all,curb){
  if(all.length>100)return null;
  const path="/table/v1/driving/"+all.map(p=>p.lon+","+p.lat).join(";")+"?annotations=duration";
  try{const j=curb?await osrmCurb(path,all.length):await osrmGet(path);return j.durations}catch(e){return null}
}
/* timpi între opriri: partea de drum și sensurile (OSRM) plus întârzierea din trafic (TomTom, până la 9 opriri) */
async function stopMatrix(all){
  const[side,tt]=await Promise.all([osrmMatrix(all,true),ttMatrix(all)]);
  if(!side)return tt;
  const plain=tt&&await osrmMatrix(all);
  if(!plain)return side;
  return side.map((r,i)=>r.map((v,j)=>v==null?null:v+Math.max(0,(tt[i][j]||0)-(plain[i][j]||0))));
}
/* pornește de la cel mai apropiat vecin, apoi mută și inversează grupuri de opriri cât timp scade timpul total */
function bestOrder(all,T,rt){
  const cost=(i,j)=>{const t=T&&T[i]&&T[i][j];return typeof t==="number"&&isFinite(t)?t:hav(all[i],all[j])/9+(T?600:0)};
  const total=o=>{let c=0;for(let i=1;i<o.length;i++)c+=cost(o[i-1],o[i]);return rt?c+cost(o[o.length-1],0):c};
  let ord=nearestOrder(all,T),best=total(ord);
  const tryIt=o=>{const c=total(o);if(c<best-.5){ord=o;best=c;return true}return false};
  const t0=Date.now();
  for(let again=true;again&&Date.now()-t0<1500;){
    again=false;
    for(let len=1;len<=3;len++)for(let i=1;i+len<=ord.length;i++){
      for(let k=1;k<=ord.length-len;k++){
        if(k===i)continue;const o=ord.slice(),part=o.splice(i,len);o.splice(k,0,...part);
        if(tryIt(o)){again=true;break}
      }
    }
    for(let i=1;i<ord.length-1;i++)for(let k=i+1;k<ord.length;k++)
      if(tryIt([...ord.slice(0,i),...ord.slice(i,k+1).reverse(),...ord.slice(k+1)]))again=true;
  }
  return ord;
}
/* geometria rutei TomTom ([lon,lat]), fără punctele duplicate dintre tronsoane */
function ttPts(R){const o=[];try{(R.legs||[]).forEach(l=>(l.points||[]).forEach(p=>{const c=[p.longitude,p.latitude],q=o[o.length-1];if(!q||q[0]!==c[0]||q[1]!==c[1])o.push(c)}))}catch(e){}return o}
async function osrm(list,rt,fixed){
  const all=[start,...list];let ord;
  if(fixed)ord=all.map((_,i)=>i);
  else if(cfg.ord==="near")ord=nearestOrder(all);
  else{
    ord=bestOrder(all,await stopMatrix(all),rt);
  }
  const seq=ord.map(i=>all[i]);if(rt)seq.push(start);
  const j=await osrmCurb("/route/v1/driving/"+seq.map(p=>p.lon+","+p.lat).join(";")+"?overview=full&geometries=geojson&steps=false",seq.length);
  const t=j.routes[0],res={route:seq,legs:t.legs,dist:t.distance,dur:t.duration,approx:false,geo:simp(t.geometry.coordinates)};
  /* timp real cu trafic live (TomTom), dacă ai cheie */
  if(ttKey&&!ttOff&&seq.length<=150){
    const k="r|"+ttKeyOf(seq),c=ttCache.get(k);let s0=c&&Date.now()-c.t<180000?c.v:null;
    if(!s0){
      try{
        const rr=await ttRoute(seq,true);
        if(!ttBad(rr)&&rr.ok){const jj=await rr.json(),R=jj.routes&&jj.routes[0];if(R&&R.summary){s0={dur:R.summary.travelTimeInSeconds,delay:R.summary.trafficDelayInSeconds||0,legs:(R.legs||[]).map(l=>l.summary.travelTimeInSeconds),legD:(R.legs||[]).map(l=>l.summary.trafficDelayInSeconds||0),legL:(R.legs||[]).map(l=>l.summary.lengthInMeters),len:R.summary.lengthInMeters,pts:ttPts(R),hot:ttHot(R),tf:ttSegs(R)};ttCache.set(k,{t:Date.now(),v:s0})}}
      }catch(e){}
    }
    if(s0){res.dur=t.duration+(s0.delay||0);res.delay=s0.delay;res.live=true;res.hot=s0.hot||null;res.tf=s0.tf?tfOnGeo(s0.tf,res.geo,0):null;if(s0.legs.length===res.legs.length)res.legs=res.legs.map((l,i)=>({...l,duration:l.duration+((s0.legD||[])[i]||0),delay:(s0.legD||[])[i]||0}))}
  }
  return res;
}
function plan(d){clearTimeout(tm);tm=setTimeout(compute,d)}
async function compute(){
  const m=M();if(!m)return;const t=++tok;
  if(!anySel()){m.last=null;save();showRoute(m,null);return}
  $("bar").hidden=false;$("sum").innerHTML="<b>⏳ Se calculează traseul…</b>";$("links").innerHTML="";
  await autoLoc();
  if(t!==tok)return;
  if(!start){showRoute(m,null);openSheet();return}
  const list=[];maps.forEach(mm=>[...mm.sel].filter(i=>!mm.done.includes(i)&&mm.pts[i]).forEach(i=>list.push(mm.pts[i])));let res;
  if(!list.length){m.last=null;save();showRoute(m,null);$("bar").hidden=false;$("sum").innerHTML="<b>🎉 Toate opririle sunt terminate</b>";$("links").innerHTML='<button class="go s" id="rs">Resetează progresul</button>';$("rs").onclick=()=>{maps.forEach(k=>{k.done=[]});dlog=[];save();plan(100)};return}
  try{if(list.length>99)throw 0;res=await osrm(list,m.rt)}catch(e){res=nearest(list,m.rt)}
  if(t!==tok)return;
  m.last=res;save();if(M()===m){showRoute(m,res);try{delayWatch(res,true)}catch(e){}}
}
function gmUrls(route){
  const pr=route.map(p=>p.lat+","+p.lon),u=[];let s=0;
  while(s<pr.length-1){const e=Math.min(s+10,pr.length-1),wp=pr.slice(s+1,e).join("|");
    u.push("https://www.google.com/maps/dir/?api=1&travelmode=driving&origin="+pr[s]+"&destination="+pr[e]+(wp?"&waypoints="+encodeURIComponent(wp):""));s=e}
  return u;
}
function showRoute(m,r){
  const res=$("res"),rc=$("rc"),bar=$("bar");res.innerHTML="";
  if(!r){rc.hidden=true;bar.hidden=true;drawMap(m,null);setTimeout(()=>setSnap(snap),0);return}
  rc.hidden=false;bar.hidden=false;
  const n=r.route.length-1;const T0=Date.now(),hm=t=>new Date(t).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});
  $("sum").innerHTML=sumHtml(r);
  $("stats").innerHTML="<div><b>"+n+"</b><span>opriri</span></div><div><b>"+km(r.dist)+"</b><span>distanță</span></div><div><b>"+(r.dur?mn(r.dur):"—")+"</b><span>sosire "+(r.dur?hm(T0+r.dur*1000):"—")+"</span></div>";
  const first=r.route[0];
  const s0=document.createElement("div");s0.className="stop";s0.style.minHeight="48px";s0.style.cursor="default";
  s0.innerHTML='<div class="nd s">★</div><b>Start</b><span class="m"></span>';
  s0.querySelector(".m").textContent=start?start.src:"";
  s0.style.setProperty("--x","0");res.append(s0);
  let cum=0;
  r.route.forEach((p,i)=>{
    if(i===0)return;const lg=r.legs[i-1];cum+=lg.duration||0;
    const back=start&&p.lat===start.lat&&p.lon===start.lon;
    const a=document.createElement("a");a.className="stop";a.href="#";a.onclick=e=>{e.preventDefault();if(gm)gm.easeTo({center:[p.lon,p.lat],zoom:16,pitch:0});setSnap("peek")};a.style.setProperty("--i",Math.min(i,12));
    a.innerHTML='<div class="nd'+(back?" s":"")+'"></div><b></b><span class="m"></span>';
    a.querySelector(".nd").textContent=back?"⌂":i;
    a.querySelector("b").textContent=back?"Întoarcere la start":p.name;
    a.querySelector(".m").textContent=legTxt(lg,cum,T0,hm);
    if(!back){const ck=document.createElement("button");ck.className="ck";ck.textContent="✓";ck.onclick=e=>{e.preventDefault();e.stopPropagation();markDone(m,p)};a.append(ck)}
    if(i===1)a.classList.add("nx");
    res.append(a);
  });
  const dn=maps.reduce((a,k)=>a+k.done.filter(i=>k.sel.has(i)).length,0),tot=maps.reduce((a,k)=>a+k.sel.size,0);
  $("pgi").style.width=(tot?dn/tot*100:0)+"%";$("pgt").textContent=dn+" din "+tot+" terminate";$("undo").hidden=!maps.some(k=>k.done.length);
  const L=$("links");L.innerHTML="";
  if(r.route[1]){const g=document.createElement("button");g.className="go";g.style.cssText="width:100%;border:0";g.textContent="▶ Pornește navigarea";g.onclick=startNav;L.append(g)}
  if(ttKey&&!ttOff&&r.route[1]){const rb=document.createElement("button");rb.className="go s";rb.style.cssText="width:100%;border:0;margin-top:8px";rb.textContent="🔄 Recalculează cu traficul actual";rb.onclick=()=>{ttCache.clear();toast("Recalculez cu traficul live…",2500);plan(0)};L.append(rb)}
  drawMap(m,r);setTimeout(()=>setSnap(snap),0);
}
