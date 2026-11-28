/* Simplificare traseu, aplicație de navigare externă, progres (bifat/anulat) */
/* ---------- hartă, navigare, progres ---------- */
function dpSimp(c,tol){
  const n=c.length;if(n<3)return c.map(x=>[x[1],x[0]]);
  const ky=111320,kx=Math.cos(c[0][1]*Math.PI/180)*ky,X=new Float64Array(n),Y=new Float64Array(n);
  for(let i=0;i<n;i++){X[i]=c[i][0]*kx;Y[i]=c[i][1]*ky}
  const keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const st=[[0,n-1]];
  while(st.length){
    const[a,b]=st.pop();if(b<=a+1)continue;
    const ax=X[a],ay=Y[a],dx=X[b]-ax,dy=Y[b]-ay,L2=dx*dx+dy*dy;let md=-1,mi=-1;
    for(let i=a+1;i<b;i++){
      let d;
      if(L2===0)d=Math.hypot(X[i]-ax,Y[i]-ay);
      else{let t=((X[i]-ax)*dx+(Y[i]-ay)*dy)/L2;t=Math.max(0,Math.min(1,t));d=Math.hypot(X[i]-(ax+t*dx),Y[i]-(ay+t*dy))}
      if(d>md){md=d;mi=i}
    }
    if(md>tol){keep[mi]=1;st.push([a,mi],[mi,b])}
  }
  const o=[];for(let i=0;i<n;i++)if(keep[i])o.push([c[i][1],c[i][0]]);return o;
}
const simp=c=>{let t=.6,o=dpSimp(c,t);while(o.length>6000&&t<24){t*=2;o=dpSimp(c,t)}return o};
function navUrl(p){const ll=p.lat+","+p.lon;return navApp==="waze"?"https://waze.com/ul?ll="+ll+"&navigate=yes":navApp==="apple"?"https://maps.apple.com/?dirflg=d&daddr="+ll:"https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+ll}
function paintNav(){document.querySelectorAll("#navp .pill").forEach(b=>b.classList.toggle("on",b.dataset.n===navApp))}
document.querySelectorAll("#navp .pill").forEach(b=>b.onclick=()=>{navApp=b.dataset.n;try{localStorage.setItem("traseu_nav",navApp)}catch(e){}paintNav();const m=M();if(m&&m.last)showRoute(m,m.last)});
const anySel=()=>maps.some(k=>k.sel.size);
const owners=p=>{const r=[];maps.forEach(mm=>{const i=mm.pts.findIndex(q=>q.lat===p.lat&&q.lon===p.lon&&q.name===p.name);if(i>=0)r.push({mm,i})});return r};
let dlog=[];
function markDone(m,p){owners(p).forEach(({mm,i})=>{if(mm.sel.has(i)&&!mm.done.includes(i)){mm.done.push(i);dlog.push({mm,i})}});save();plan(150)}
$("undo").onclick=()=>{const e=dlog.pop();if(e){const k=e.mm.done.indexOf(e.i);if(k>=0)e.mm.done.splice(k,1)}else{const m=maps.find(k=>k.done.length);if(m)m.done.pop()}save();plan(100)};
