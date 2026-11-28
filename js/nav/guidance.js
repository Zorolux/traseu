/* Instrucțiuni de navigare, pictograme, benzi, voce */
/* ---------- navigare proprie (voce + recalculare) ---------- */
let m3,mk3,mkT,hd=0;
const bear=(a,b)=>{const r=Math.PI/180,y=Math.sin((b.lon-a.lon)*r)*Math.cos(b.lat*r),x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lon-a.lon)*r);return(Math.atan2(y,x)/r+360)%360};
const rtData=()=>({type:"Feature",geometry:{type:"LineString",coordinates:nav.geo.map(c=>[c[1],c[0]])}});
const LS=()=>matchMedia("(orientation:landscape) and (max-height:600px)").matches;let ORI=LS();
const nav={d3:1,last:null,on:0,w:null,steps:[],geo:[],si:1,tgt:null,said:{},mute:0,off:0,t:0,wl:null,pos:null,busy:0,cum:[0],L:0,sM:[],s:0,sf:0,ft:0,v:0,vf:0,free:0,fh:0,dp:null,fp:null,cz:17,cp:60,cb:0,pad:0,padl:0,lt:0,lr:0,ui:0,i0:0};
const MODT={left:"la stânga","slight left":"ușor la stânga","sharp left":"strâns la stânga",right:"la dreapta","slight right":"ușor la dreapta","sharp right":"strâns la dreapta"};
const ARW={left:"←","slight left":"↖","sharp left":"↙",right:"→","slight right":"↗","sharp right":"↘",straight:"↑",uturn:"↩"};
const RB=/roundabout|rotary/;
const ORD=["","prima","a doua","a treia","a patra","a cincea","a șasea","a șaptea","a opta","a noua","a zecea"];
function instr(st){
  const m=st.maneuver,t=m.type,d=m.modifier,n=st.name?" pe "+st.name:"",dir=MODT[d];
  if(t==="arrive")return"Ai ajuns la destinație";
  if(/^exit (roundabout|rotary)/.test(t))return"Ieși din sensul giratoriu"+n;
  if(RB.test(t)){const ex=m.exit;return"Intră în sensul giratoriu"+(ex&&ORD[ex]?" și ia "+ORD[ex]+" ieșire":dir?" și ieși "+dir:"")+n}
  if(d==="uturn")return"Întoarce-te"+n;
  if(t==="fork")return"La bifurcație ține "+(/left/.test(d||"")?"stânga":/right/.test(d||"")?"dreapta":"înainte")+n;
  if(t==="end of road")return"La capătul drumului "+(dir?"virează "+dir:"continuă")+n;
  if(t==="merge")return"Intră în trafic"+n;
  if(t==="on ramp")return"Ia rampa"+(dir?" "+dir:"")+n;
  if(t==="off ramp")return"Ia ieșirea"+(dir?" "+dir:"")+n;
  return(dir?"Virează "+dir:"Continuă înainte")+n;
}
/* pictogramă de manevră: unghiul real al virajului, ieșirea din sens giratoriu, întoarcere */
const MANG={straight:0,"slight right":38,right:90,"sharp right":140,uturn:180,"sharp left":-140,left:-90,"slight left":-38};
function arrowSvg(st){
  const m=st.maneuver,t=m.type,d=m.modifier,a=MANG[d]!=null?MANG[d]:0;
  const W='<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">';
  if(t==="arrive")return"⚑";
  if(RB.test(t)&&!/^exit /.test(t))return W+'<path d="M24 45V33"/><circle cx="24" cy="23" r="9" stroke-width="4"/><g transform="rotate('+a+' 24 23)"><path d="M24 14V3M19 8l5-5 5 5"/></g>'+(m.exit?'<text x="24" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" stroke="none" font-family="-apple-system,Arial,sans-serif">'+m.exit+'</text>':"")+'</svg>';
  if(d==="uturn")return W+'<path d="M17 45V19a7 7 0 0 1 14 0v13M24 26l7 8 7-8"/></svg>';
  const I=st.intersections&&st.intersections[0];let g="",ang=a;
  if(I&&I.bearings&&m.bearing_before!=null&&I.bearings.length>=3){
    const rel=b=>((b-m.bearing_before+540)%360)-180;
    I.bearings.forEach((b,ix)=>{if(ix===I.in||ix===I.out)return;if(I.entry&&I.entry[ix]===false)return;g+='<g transform="rotate('+rel(b).toFixed(0)+' 24 27)"><path d="M24 27V11" stroke="rgba(255,255,255,.4)" stroke-width="4.5"/></g>'});
    if(I.out!=null&&I.bearings[I.out]!=null)ang=rel(I.bearings[I.out]);
  }
  return W+g+'<path d="M24 45V27"/><g transform="rotate('+ang.toFixed(0)+' 24 27)"><path d="M24 27V8M15 17l9-9 9 9"/></g></svg>';
}
/* bandă de ghidaj (benzi) din intersecția dinaintea manevrei, când OSM are datele */
function lanesHtml(prev){
  const I=prev&&prev.intersections&&prev.intersections[prev.intersections.length-1],ls=I&&I.lanes;
  if(!ls||!ls.length)return"";
  const AN={left:-90,"slight left":-45,"sharp left":-135,straight:0,"slight right":45,right:90,"sharp right":135,uturn:180};
  if(!ls.some(l=>(l.indications||[]).some(x=>AN[x]!=null)))return"";
  return ls.map(l=>{let g="";(l.indications||[]).forEach(ind=>{const a=AN[ind];if(a==null)return;g+='<g transform="rotate('+a+' 12 14)"><path d="M12 14V4M8 8l4-4 4 4"/></g>'});
    return'<svg viewBox="0 0 24 24" fill="none" stroke="'+(l.valid?"#fff":"rgba(255,255,255,.3)")+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 23V14"/>'+g+'</svg>'}).join("");
}
function turnWord(st){
  const m=st.maneuver,t=m.type,d=m.modifier;
  if(t==="arrive")return"destinația";
  if(/^exit (roundabout|rotary)/.test(t))return"ieși din giratoriu";
  if(RB.test(t))return m.exit&&ORD[m.exit]?ORD[m.exit]+" ieșire":"giratoriu";
  if(d==="uturn")return"întoarcere";
  if(t==="fork")return/left/.test(d||"")?"ține stânga":/right/.test(d||"")?"ține dreapta":"înainte";
  if(MODT[d])return MODT[d];
  return"înainte";
}
function short(st){if(st.maneuver.type==="arrive")return"Destinație";if(st.name)return st.name;return instr({...st,name:""})}
const arrow=st=>st.maneuver.type==="arrive"?"⚑":RB.test(st.maneuver.type)?"⟳":ARW[st.maneuver.modifier]||"↑";
const dm=m=>cfg.units==="mi"?(m>=160?(m/1609.34).toFixed(1)+" mi":Math.round(m*3.281/10)*10+" ft"):m>=1000?(m/1000).toFixed(1)+" km":Math.round(m/10)*10+" m";
const ml=st=>({lat:st.maneuver.location[1],lon:st.maneuver.location[0]});
function speak(t){if(nav.mute||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(t);u.lang="ro-RO";speechSynthesis.cancel();speechSynthesis.speak(u)}
async function navLeg(a,hg){
  a=a||nav.pos||start;const b=nav.tgt;
  const co=a.lon+","+a.lat+";"+b.lon+","+b.lat,q="?overview=full&geometries=geojson&steps=true";
  const SRV=["https://router.project-osrm.org/route/v1/driving/","https://routing.openstreetmap.de/routed-car/route/v1/driving/"];
  const get=async u=>{const c=new AbortController(),to=setTimeout(()=>c.abort(),7000);try{const r=await(await fetch(u,{signal:c.signal})).json();if(r.code!=="Ok")throw 0;return r}finally{clearTimeout(to)}};
  const any=suf=>Promise.any(SRV.map(u=>get(u+co+q+suf)));
  let j=null;
  if(hg!=null&&!isNaN(hg)){try{j=await any("&bearings="+Math.round((hg+360)%360)+",60;")}catch(e){j=null}}
  if(!j)j=await any("");
  if(j.code!=="Ok")throw 0;const R=j.routes[0];
  nav.geo=R.geometry.coordinates.map(c=>[c[1],c[0]]);nav.steps=R.legs[0].steps;nav.si=nav.steps.length>1?1:0;nav.said={};nav.off=0;nav.wrong=0;nav.t=Date.now();prepRoute();
  if(nav.dp){const q2=snapTo(nav.dp,nav.geo);if(q2&&q2.d<80){nav.s=nav.sf=nav.cum[q2.i]+hav({lat:q2.a[0],lon:q2.a[1]},{lat:q2.lat,lon:q2.lon})}}
  if(gm&&gmReady){nav.pi=-1;gm.getSource("nrt").setData(rtData());gm.getSource("ndone").setData(EMPTY)}
  nav.tfs=[];nav.tfGen=(nav.tfGen||0)+1;nav._tft=Date.now();nav.dpS=0;applyTf();navSegs(a,b,nav.tfGen);
}
function prepRoute(){
  const g=nav.geo,c=[0];nav.ll=g.map(x=>[x[1],x[0]]);for(let i=1;i<g.length;i++)c.push(c[i-1]+hav({lat:g[i-1][0],lon:g[i-1][1]},{lat:g[i][0],lon:g[i][1]}));
  nav.cum=c;nav.L=c[c.length-1]||0;
  let tot=0;nav.steps.forEach(x=>tot+=x.distance);const k=tot>0?nav.L/tot:1;
  let a=0;nav.sM=nav.steps.map(x=>{const v=a*k;a+=x.distance;return v});
  nav.s=0;nav.sf=0;nav.ft=performance.now();nav.free=0;nav.pi=-1;nav.si0=0;
}
function ptAt(s){
  const c=nav.cum,g=nav.geo;if(!g.length)return nav.dp;
  if(s<=0)return{lat:g[0][0],lon:g[0][1],i:0};
  if(s>=nav.L){const e=g[g.length-1];return{lat:e[0],lon:e[1],i:Math.max(0,g.length-2)}}
  let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s)lo=m;else hi=m}
  const t=(s-c[lo])/Math.max(.01,c[hi]-c[lo]),a=g[lo],b=g[hi];
  return{lat:a[0]+(b[0]-a[0])*t,lon:a[1]+(b[1]-a[1])*t,i:lo}
}
const mvp=(p,b,d)=>{const r=Math.PI/180;return{lat:p.lat+d*Math.cos(b*r)/111320,lon:p.lon+d*Math.sin(b*r)/(111320*Math.cos(p.lat*r))}};
