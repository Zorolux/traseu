/* Cameră, zoom după viteză, bucla de animație */
/* zoom după viteză (km/h → zoom) */
const ZT=[[0,18.6],[25,18.1],[50,17.5],[80,16.7],[110,16.1],[140,15.6]];
function zBase(kh){for(let i=1;i<ZT.length;i++)if(kh<=ZT[i][0]){const a=ZT[i-1],b=ZT[i];return a[1]+(b[1]-a[1])*(kh-a[0])/(b[0]-a[0])}return ZT[ZT.length-1][1]}
function camIntro(){if(!gm)return;const c=gm.getCenter();nav.c0={lng:c.lng,lat:c.lat};nav.cz=gm.getZoom();nav.cp=gm.getPitch();nav.cb=gm.getBearing();nav.pad=0;nav.padl=0;nav.i0=performance.now()}
function enterNav(a){
  if(!gm||!gmReady)return;m3=gm;
  gm.getSource("nrt").setData(rtData());["rt-c","rt-l"].forEach(id=>{try{gm.setLayoutProperty(id,"visibility","none")}catch(e){}});
  const el=document.createElement("div");el.className="ua";
  mk3=new maplibregl.Marker({element:el,rotationAlignment:"map",pitchAlignment:"map"}).setLngLat([a.lon,a.lat]).addTo(gm);
  const de=document.createElement("div");de.className="dst";de.innerHTML="<span></span><i>📍</i>";
  mkT=new maplibregl.Marker({element:de,anchor:"bottom"}).setLngLat([nav.tgt.lon,nav.tgt.lat]).addTo(gm);de.firstChild.textContent=nav.tgt.name||"Start";nav.tgtM=nav.tgt;
  if(!nav.hk){nav.hk=1;const pz=e=>{if(nav.on&&e.originalEvent)holdOv(true)};["dragstart","zoomstart","pitchstart","rotatestart","move"].forEach(n=>gm.on(n,pz));
    const cc=gm.getCanvasContainer(),dn=()=>{if(nav.on){nav.touch=1;nav.touchT=performance.now()}},up=e=>{if(!e.touches||e.touches.length===0)nav.touch=0};
    cc.addEventListener("touchstart",dn,{passive:true});cc.addEventListener("mousedown",dn);
    ["touchend","touchcancel"].forEach(n=>cc.addEventListener(n,up,{passive:true}));
    addEventListener("mouseup",()=>{nav.touch=0});
    cc.addEventListener("wheel",()=>{if(nav.on){nav.touch=1;nav.touchT=performance.now();clearTimeout(nav.wt);nav.wt=setTimeout(()=>{nav.touch=0},250)}},{passive:true})}
  nav.dp={lat:a.lat,lon:a.lon};nav.fp=nav.dp;
  if(nav.geo.length>1)hd=bear({lat:nav.geo[0][0],lon:nav.geo[0][1]},ptAt(Math.min(nav.L,15)));
  nav.fh=hd;
  gm.jumpTo({padding:{top:0,bottom:0,left:0,right:0}});
  camIntro();nav.lt=0;nav.lr=0;nav.ui=0;zbPaint();
  cancelAnimationFrame(nav.raf2);nav.raf2=requestAnimationFrame(tick);
}
/* buclă continuă: poziția avansează la viteza reală, camera o urmează cadru cu cadru */
function tick(t){
  if(!nav.on)return;
  nav.raf2=requestAnimationFrame(tick);
  const dt=Math.min(.1,Math.max(0,(t-(nav.lt||t))/1000));nav.lt=t;
  if(!dt||!nav.dp)return;
  const age=(t-nav.ft)/1000;
  const vt=nav.vf*(age>4?Math.max(0,1-(age-4)/4):1);
  nav.v+=(vt-nav.v)*Math.min(1,dt*2.5);
  let brg=hd;
  if(!nav.free&&nav.geo.length>1){
    nav.s+=nav.v*dt;
    nav.s+=(nav.sf+nav.vf*Math.min(age,5)-nav.s)*Math.min(1,dt*1.5);
    nav.s=Math.max(0,Math.min(nav.L,nav.s));
    const p=ptAt(nav.s),q=ptAt(Math.min(nav.L,nav.s+14)),o=ptAt(Math.max(0,nav.s-4));
    nav.dp={lat:p.lat,lon:p.lon};
    if(hav(o,q)>2)brg=bear(o,q);
    if(!nav.fit&&t-(nav.pst||0)>200&&Math.abs(nav.s-(nav.pss??-9))>.5){nav.pst=t;nav.pss=nav.s;showProg(ptAt(Math.min(nav.L,nav.s+Math.max(3,nav.v*.35))))}
  }else if(nav.free&&nav.fp){
    const ex=mvp(nav.fp,nav.fh,nav.vf*Math.min(age,3)),k=Math.min(1,dt*3);
    nav.dp={lat:nav.dp.lat+(ex.lat-nav.dp.lat)*k,lon:nav.dp.lon+(ex.lon-nav.dp.lon)*k};
    brg=nav.fh;
    if(!nav.fit&&nav.geo.length>1&&t-(nav.pst||0)>150){nav.pst=t;const q=snapTo(nav.dp,nav.geo,Math.max(0,(nav.si0||0)-25),(nav.si0||0)+500)||snapTo(nav.dp,nav.geo);if(q)showProg({i:q.i,lat:q.lat,lon:q.lon})}
  }
  hd=angLerp(hd,brg,1-Math.exp(-dt/.3));
  /* zoom pe intersecție înainte de manevră */
  const st=nav.steps[nav.si];let dM=1e9;
  if(st)dM=nav.free?hav(nav.dp,ml(st)):((nav.si===0?nav.L:nav.sM[nav.si])-nav.s);
  const arr=st&&st.maneuver.type==="arrive";
  const R=Math.max(140,Math.min(420,nav.v*14));
  let f=(!arr&&dM<R)?Math.min(1,Math.max(0,(R-dM)/(R-45))):0;f=f*f*(3-2*f);
  const T=nav.tgt,dT=T?hav(nav.dp,T):1e9,dF=nav.free?dT:Math.max(dT,nav.L-nav.s);
  let fe=Math.min(1,Math.max(0,(150-dF)/125));fe=fe*fe*(3-2*fe);
  const bz=zBase(nav.v*3.6),za=Math.min(19.1,Math.max(bz+.9,18.4)),z1=bz+f*(za-bz),zA=z1+fe*(Math.max(z1,19.5)-z1);nav.zA=zA;const zT=Math.max(7,Math.min(21,zA+(nav.zo||0)));
  const pb=ORI?58:66,pT=nav.d3?(pb-16*f)*(1-fe)+40*fe:0;
  nav.cz+=(zT-nav.cz)*(1-Math.exp(-dt/(t<(nav.zk||0)?.2:(zT>nav.cz?.7:1.4))));
  nav.cp+=(pT-nav.cp)*(1-Math.exp(-dt/.8));
  nav.cb=angLerp(nav.cb,nav.d3?hd:0,1-Math.exp(-dt/.15));
  const H=innerHeight,padT=nav.d3?2*H*.2*(1-.35*f)*(1-.6*fe):0,padL=ORI?Math.min(innerWidth*.40,340)+22:0,kp=1-Math.exp(-dt/.5);
  nav.pad+=(padT-nav.pad)*kp;nav.padl+=(padL-nav.padl)*kp;
  if(t-nav.lr>=32){
    nav.lr=t;
    if(mk3){const lp=nav.free?nav.dp:laneShift(nav.dp);mk3.setLngLat([lp.lon,lp.lat]);mk3.setRotation(hd)}
    if(mkT&&T&&nav.tgtM!==T){mkT.setLngLat([T.lon,T.lat]);mkT.getElement().firstChild.textContent=T.name||"Start";nav.tgtM=T}
    if(m3&&!nav.ov&&!(nav.touch&&t-(nav.touchT||0)<5000)){
      const k=Math.min(1,(t-nav.i0)/1100),e=k*k*(3-2*k),c0=nav.c0||{lng:nav.dp.lon,lat:nav.dp.lat};
      const tb=(T&&fe>.3)?Math.min(1,Math.max(0,(70-dT)/45))*.5:0,cx=nav.dp.lon+(tb?(T.lon-nav.dp.lon)*tb:0),cy=nav.dp.lat+(tb?(T.lat-nav.dp.lat)*tb:0);
      const lng=c0.lng+(cx-c0.lng)*e,lat=c0.lat+(cy-c0.lat)*e,c1=m3.getCenter();
      /* când camera nu se mișcă (stai pe loc) nu redesenez harta */
      if(Math.abs(c1.lng-lng)>2e-6||Math.abs(c1.lat-lat)>2e-6||Math.abs(m3.getZoom()-nav.cz)>.004||Math.abs(m3.getPitch()-nav.cp)>.15||Math.abs(((m3.getBearing()-nav.cb+540)%360)-180)>.2)
        m3.jumpTo({center:[lng,lat],zoom:nav.cz,pitch:nav.cp,bearing:nav.cb,padding:{top:nav.pad,bottom:0,left:nav.padl,right:0}});
    }
  }
  if(t-nav.ui>250){nav.ui=t;uiStep()}
}
/* text, voce, distanță rămasă */
function uiStep(){
  const p=nav.dp;if(!p||!nav.steps.length)return;
  const last=nav.steps.length-1,dist=k=>nav.free?hav(p,ml(nav.steps[k])):((k===0?nav.L:nav.sM[k])-nav.s);
  let st=nav.steps[nav.si];
  while(st&&nav.si<last&&dist(nav.si)<22){nav.si++;st=nav.steps[nav.si]}
  if(!st)return;const k=nav.si,d=Math.max(0,dist(k));
  const n2=nav.steps[k+1];$("nvp").textContent=n2?"Apoi: "+arrow(n2)+" "+instr(n2):"";
  {const ik=k+"|"+(st.maneuver.location||[]).join(",");if(nav._ik!==ik){nav._ik=ik;$("nvi").innerHTML=arrowSvg(st);const lh=lanesHtml(st),lv=$("nvl");lv.innerHTML=lh;lv.hidden=!lh}}$("nvd").textContent=dm(d);$("nvv").textContent=turnWord(st);$("nvx").textContent=nav.rr?"Recalculez traseul…":short(st);
  const arr=st.maneuver.type==="arrive",far=Math.max(160,Math.min(500,nav.v*14)),near=Math.max(45,Math.min(100,nav.v*4.5));
  if(!arr&&d<far&&d>near+30&&!nav.said[k+"f"]){nav.said[k+"f"]=1;speak("Peste "+(d>=200?Math.round(d/50)*50:Math.round(d/10)*10)+" de metri, "+instr(st))}
  if(!arr&&d<near&&!nav.said[k+"n"]){nav.said[k+"n"]=1;speak(instr(st))}
  const T=nav.tgt;if(arr&&T)$("nvx").textContent="Destinație: "+(T.name||"Start");
  if(T&&!nav.said.dst){const dT=hav(p,T);if(dT<85&&(arr||nav.si>=last-1)){nav.said.dst=1;const rel=((bear(p,T)-hd+540)%360)-180,sd=Math.abs(rel)<25?"în față":rel>0?"pe dreapta":"pe stânga";speak("Destinația este la "+Math.max(10,Math.round(dT/10)*10)+" de metri, "+sd)}}
  let rem=d,tt=d/(nav.v>3?nav.v:9);for(let j=k;j<nav.steps.length;j++){rem+=nav.steps[j].distance;tt+=nav.steps[j].duration}
  nav.oLast=tt;const tv=tt*(nav.tf||1);
  $("nve").textContent=new Date(Date.now()+tv*1000).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});$("nvq").textContent=mn(tv);$("nvk").textContent=dm(rem);
  paintNavDelay(tv);
  if(!nav.tfBusy&&Date.now()-(nav.tfAt||0)>120000)navTraffic();
}
function snapTo(p,geo,lo,hi){
  let best=null;const k=Math.cos(p.lat*Math.PI/180);
  for(let i=lo||0,e=Math.min(geo.length-1,hi==null?1e9:hi);i<e;i++){
    const a=geo[i],b=geo[i+1],ax=(a[1]-p.lon)*k,ay=a[0]-p.lat,bx=(b[1]-p.lon)*k,by=b[0]-p.lat,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
    let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));
    const x=ax+t*dx,y=ay+t*dy,d=Math.sqrt(x*x+y*y)*111320;
    if(!best||d<best.d)best={d,lat:p.lat+y,lon:p.lon+x/k,a,b,i};
  }
  if(best)best.brg=bear({lat:best.a[0],lon:best.a[1]},{lat:best.b[0],lon:best.b[1]});
  return best;
}
function showProg(a){
  if(!gm||!gmReady||!nav.ll)return;
  applyLane(a.lat);
  const e=ptAt(Math.min(nav.L,(nav.cum[a.i]||0)+3500)).i+2;
  gm.getSource("nrt").setData(LN([[a.lon,a.lat],...nav.ll.slice(a.i+1,e)]));
  try{
    const vi=nav.ll[a.i];nav.dpS=nav.cum[a.i]+hav({lat:vi[1],lon:vi[0]},a);
    const kk=Math.floor(nav.dpS/20);if(kk!==nav._tfk){nav._tfk=kk;applyTf()}
    if(ttKey&&!ttOff&&nav.tgt&&Date.now()-(nav._tft||0)>240000){nav._tft=Date.now();navSegs({lat:a.lat,lon:a.lon},nav.tgt,nav.tfGen=(nav.tfGen||0)+1)}
  }catch(x){}
}
const angLerp=(a,b,t)=>(a+(((b-a+540)%360)-180)*t+360)%360;
function animMarker(to){
  if(!mk3)return;const f=mk3.getLngLat(),t0=performance.now();cancelAnimationFrame(nav.raf);
  const st=t=>{const k=Math.min(1,(t-t0)/900);mk3.setLngLat([f.lng+(to.lon-f.lng)*k,f.lat+(to.lat-f.lat)*k]);if(k<1)nav.raf=requestAnimationFrame(st)};
  nav.raf=requestAnimationFrame(st);
}
