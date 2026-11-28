/* Distanțe, ordonare, TomTom (matrice, rute, trafic pe traseu) */
/* ---------- rutare ---------- */
const hav=(a,b)=>{const R=6371e3,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lon-a.lon)*r;const h=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const km=m=>cfg.units==="mi"?(m/1609.34).toFixed(1)+" mi":(m/1000).toFixed(1)+" km";
const mn=s=>{const x=Math.round(s/60);return x>=60?Math.floor(x/60)+" h "+(x%60)+" min":x+" min"};
function nearest(list,rt){
  const left=list.slice(),route=[start];let c=start,d=0;
  while(left.length){let bi=0,bd=1e18;left.forEach((p,i)=>{const x=hav(c,p);if(x<bd){bd=x;bi=i}});c=left.splice(bi,1)[0];route.push(c);d+=bd}
  if(rt){d+=hav(c,start);route.push(start)}
  return{route,legs:route.slice(1).map((p,i)=>({distance:hav(route[i],p),duration:null})),dist:d,dur:null,approx:true,geo:route.map(p=>[p.lat,p.lon])};
}
function nearestOrder(all,T){
  const left=[];for(let i=1;i<all.length;i++)left.push(i);
  const ord=[0];let cur=0;
  while(left.length){let bi=0,bd=Infinity;left.forEach((k,x)=>{const t=T&&T[cur]&&T[cur][k],v=typeof t==="number"&&isFinite(t)?t:hav(all[cur],all[k])/9;if(v<bd){bd=v;bi=x}});cur=left.splice(bi,1)[0];ord.push(cur)}
  return ord;
}
const ttCache=new Map();
const ttKeyOf=a=>a.map(p=>p.lat.toFixed(4)+","+p.lon.toFixed(4)).join(";");
function ttBad(r){if(r.status===403||r.status===429){if(!ttOff){ttOff=true;toast("Trafic: cheie TomTom invalidă sau limita zilnică atinsă.",6000);try{trafficApply()}catch(e){}}return true}return false}
async function ttMatrix(all){
  if(!ttKey||ttOff||all.length>10)return null;
  const k="m|"+ttKeyOf(all),c=ttCache.get(k);if(c&&Date.now()-c.t<180000)return c.v;
  const pts=all.map(p=>({point:{latitude:p.lat,longitude:p.lon}}));
  try{
    const r=await fetch("https://api.tomtom.com/routing/matrix/2?key="+encodeURIComponent(ttKey),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({origins:pts,destinations:pts,options:{departAt:"now",traffic:"live",routeType:"fastest",travelMode:"car"}})});
    if(ttBad(r)||!r.ok)return null;
    const j=await r.json(),n=all.length,T=Array.from({length:n},()=>Array(n).fill(null));
    (j.data||[]).forEach(x=>{if(x.routeSummary)T[x.originIndex][x.destinationIndex]=x.routeSummary.travelTimeInSeconds});
    ttCache.set(k,{t:Date.now(),v:T});return T;
  }catch(e){return null}
}
async function ttRoute(seq,extra){
  const q=seq.map(p=>p.lat+","+p.lon).join(":"),base="https://api.tomtom.com/routing/1/calculateRoute/"+q+"/json?key="+encodeURIComponent(ttKey)+"&traffic=true&travelMode=car&routeType=fastest";
  let rr=await fetch(base+(extra?"&sectionType=traffic&instructionsType=text":""));
  if(!rr.ok&&extra&&rr.status!==403&&rr.status!==429)rr=await fetch(base);
  return rr;
}
/* strada cu cea mai mare întârziere din trafic live, pe traseu */
function ttHot(R){
  try{
    const secs=(R.sections||[]).filter(x=>x.sectionType==="TRAFFIC"&&x.delayInSeconds>0),ins=(R.guidance&&R.guidance.instructions)||[];
    if(!secs.length)return null;
    const by={},cat={};let top=null;
    secs.forEach(x=>{
      let st="";
      for(let i=0;i<ins.length;i++){if((ins[i].pointIndex||0)<=x.startPointIndex)st=ins[i].street||(ins[i].roadNumbers&&ins[i].roadNumbers[0])||"";else break}
      by[st]=(by[st]||0)+x.delayInSeconds;
      if(!cat[st]||x.delayInSeconds>cat[st].d)cat[st]={d:x.delayInSeconds,c:x.simpleCategory||""};
      if(!top||x.delayInSeconds>top.d)top={d:x.delayInSeconds,c:x.simpleCategory||""};
    });
    let best=null;Object.keys(by).forEach(k=>{if(k&&(!best||by[k]>by[best]))best=k});
    return best?{street:best,delay:by[best],cat:cat[best].c}:{street:"",delay:top.d,cat:top.c};
  }catch(e){return null}
}
function ttSegs(R){
  try{
    const pts=[];(R.legs||[]).forEach((lg,k)=>(lg.points||[]).forEach((p,i)=>{if(k>0&&i===0)return;pts.push([p.longitude,p.latitude])}));
    const pc=[0];for(let i=1;i<pts.length;i++)pc.push(pc[i-1]+hav({lat:pts[i-1][1],lon:pts[i-1][0]},{lat:pts[i][1],lon:pts[i][0]}));
    const tot=pc[pc.length-1]||1,out=[];
    (R.sections||[]).forEach(x=>{
      if(x.sectionType!=="TRAFFIC")return;
      const dl=x.delayInSeconds||0,closed=x.simpleCategory==="ROAD_CLOSURE",mag=closed?4:(x.magnitudeOfDelay||(dl>0?1:0));
      if(!(mag>=2||dl>=10||closed))return;
      if(x.endPointIndex>=pts.length||x.endPointIndex<=x.startPointIndex)return;
      out.push({co:pts.slice(x.startPointIndex,x.endPointIndex+1),c:TFC(mag),d:dl,f0:pc[x.startPointIndex]/tot,f1:pc[x.endPointIndex]/tot});
    });
    return out;
  }catch(e){return[]}
}
/* Traficul se desenează pe EXACT aceeași linie ca traseul: poziția segmentului (început/sfârșit) se proiectează
   pe linia afișată, apoi se decupează chiar din vârfurile acelei linii, cu aceleași curbe, fără geometria TomTom. */
function geoCumLL(g){const c=[0];for(let i=1;i<g.length;i++)c.push(c[i-1]+hav({lat:g[i-1][0],lon:g[i-1][1]},{lat:g[i][0],lon:g[i][1]}));return c}
function projWin(p,g,cum,s0,s1){
  const k=Math.cos(p.lat*Math.PI/180);let best=null,lo=0,hi=cum.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s0)lo=m;else hi=m}
  for(let i=lo;i<g.length-1&&cum[i]<=s1;i++){
    const a=g[i],b=g[i+1],ax=(a[1]-p.lon)*k,ay=a[0]-p.lat,bx=(b[1]-p.lon)*k,by=b[0]-p.lat,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
    let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));
    const x=ax+t*dx,y=ay+t*dy,d=Math.sqrt(x*x+y*y)*111320;
    if(!best||d<best.d)best={d,s:cum[i]+t*(cum[i+1]-cum[i])};
  }
  return best;
}
function tfOnGeo(segs,g,sB){
  if(!segs||!segs.length||!g||g.length<2)return[];
  sB=sB||0;const cum=geoCumLL(g),L=cum[cum.length-1],win=Math.max(400,L*.06),out=[];let prev=sB;
  segs.forEach(x=>{
    const p0=x.co[0],p1=x.co[x.co.length-1],e0=sB+x.f0*(L-sB),e1=sB+x.f1*(L-sB);
    const a=projWin({lat:p0[1],lon:p0[0]},g,cum,Math.max(prev-30,e0-win),e0+win),b=projWin({lat:p1[1],lon:p1[0]},g,cum,Math.max(prev-30,e1-win),e1+win);
    if(!a||!b||a.d>60||b.d>60)return;
    const s=Math.min(a.s,b.s),e=Math.max(a.s,b.s);if(e-s<8)return;
    out.push({s,e,c:x.c,d:x.d});prev=e;
  });
  return out;
}
function sliceLL(g,cum,s,e){
  const at=d=>{
    let lo=0,hi=cum.length-1;
    if(d<=0)return{i:0,ll:[g[0][1],g[0][0]]};
    if(d>=cum[hi])return{i:hi-1,ll:[g[hi][1],g[hi][0]]};
    while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=d)lo=m;else hi=m}
    const t=(d-cum[lo])/Math.max(.01,cum[hi]-cum[lo]),a=g[lo],b=g[hi];
    return{i:lo,ll:[a[1]+(b[1]-a[1])*t,a[0]+(b[0]-a[0])*t]};
  };
  const A=at(s),B=at(e),co=[A.ll];
  for(let i=A.i+1;i<=B.i;i++)co.push([g[i][1],g[i][0]]);
  co.push(B.ll);return co;
}
function tfPlanFrom(r){
  if(!r||!r.tf||!r.tf.length||!r.geo||r.geo.length<2||r.tf[0].co)return EMPTY;
  const cum=geoCumLL(r.geo);
  return FC(r.tf.map(x=>LN(sliceLL(r.geo,cum,x.s,x.e),{c:x.c})));
}
