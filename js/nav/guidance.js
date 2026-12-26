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
/* vârf plin de săgeată: baza în (x,y), orientat la «a» grade față de sus */
function arrowHead(x,y,a,size,fill){
  const r=a*Math.PI/180,ux=Math.sin(r),uy=-Math.cos(r),n=v=>v.toFixed(1);
  return'<path d="M'+n(x+ux*size)+" "+n(y+uy*size)+"L"+n(x-uy*size*.9)+" "+n(y+ux*size*.9)+"L"+n(x+uy*size*.9)+" "+n(y-ux*size*.9)+'Z" fill="'+fill+'" stroke="'+fill+'" stroke-width="2.5"/>';
}
function arrowSvg(st){
  const m=st.maneuver,t=m.type,d=m.modifier,a=MANG[d]!=null?MANG[d]:0,n=v=>v.toFixed(1);
  const W='<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">';
  const at=(x,y,deg,len)=>[x+Math.sin(deg*Math.PI/180)*len,y-Math.cos(deg*Math.PI/180)*len];
  if(t==="arrive")return W+'<path d="M24 44C16 34 11 27 11 19a13 13 0 0 1 26 0c0 8-5 15-13 25Z" stroke-width="4.5"/><circle cx="24" cy="19" r="4.5" fill="#fff" stroke="none"/></svg>';
  if(RB.test(t)&&!/^exit /.test(t)){
    /* circulație pe dreapta: parcurs în sens invers acelor de ceasornic, de jos până la ieșire */
    const span=(180-a+360)%360||359,p=at(24,23,a,9),e=at(24,23,a,15);
    return W+'<circle cx="24" cy="23" r="9" stroke="rgba(255,255,255,.35)" stroke-width="5"/><path d="M24 45V32A9 9 0 '+(span>180?1:0)+" 0 "+n(p[0])+" "+n(p[1])+"L"+n(e[0])+" "+n(e[1])+'" stroke-width="5"/>'+arrowHead(e[0],e[1],a,7,"#fff")+(m.exit?'<text x="24" y="27" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" stroke="none" font-family="-apple-system,Arial,sans-serif">'+m.exit+'</text>':"")+'</svg>';
  }
  if(d==="uturn")return W+'<path d="M33 44V18a9 9 0 0 0-18 0v11"/>'+arrowHead(15,30,180,9,"#fff")+'</svg>';
  const I=st.intersections&&st.intersections[0];let g="",ang=a;
  if(I&&I.bearings&&m.bearing_before!=null&&I.bearings.length>=3){
    const rel=b=>((b-m.bearing_before+540)%360)-180;
    I.bearings.forEach((b,ix)=>{if(ix===I.in||ix===I.out)return;if(I.entry&&I.entry[ix]===false)return;const e=at(24,25,rel(b),15);g+='<path d="M24 25L'+n(e[0])+" "+n(e[1])+'" stroke="rgba(255,255,255,.35)" stroke-width="5"/>'});
    if(I.out!=null&&I.bearings[I.out]!=null)ang=rel(I.bearings[I.out]);
  }
  if(Math.abs(ang)>115){
    /* viraj strâns: tulpina stă pe partea opusă, ca vârful să aibă loc */
    const k=ang>0?1:-1,x=24-k*9,e=[x+k*17,29];
    return W+g+'<path d="M'+x+' 44V15Q'+x+" 8 "+(x+k*5)+" 14L"+n(e[0])+" "+n(e[1])+'"/>'+arrowHead(e[0],e[1],k*140,9,"#fff")+'</svg>';
  }
  /* tulpină, cot rotunjit și vârf */
  const c=at(24,25,ang,8),e=at(24,25,ang,13);
  return W+g+'<path d="M24 44V33Q24 25 '+n(c[0])+" "+n(c[1])+"L"+n(e[0])+" "+n(e[1])+'"/>'+arrowHead(e[0],e[1],ang,9,"#fff")+'</svg>';
}
/* benzile din intersecția manevrei (de la stânga la dreapta), când OpenStreetMap le are.
   Săgeata direcției tale e albă, restul sunt gri. */
function lanesHtml(st){
  const I=st&&st.intersections&&st.intersections[0],ls=I&&I.lanes;
  if(!ls||ls.length<2)return"";
  const AN={none:0,straight:0,"slight left":-45,left:-90,"sharp left":-135,"slight right":45,right:90,"sharp right":135,uturn:180};
  const mod=st.maneuver.modifier||"straight",n=v=>v.toFixed(1);
  const side=x=>/left/.test(x)?-1:/right/.test(x)?1:0;
  /* toate săgețile ajung la aceeași înălțime (vârful la y≈4) */
  const draw=(ind,c)=>{
    const a=AN[ind],k=a<0?-1:1,w=Math.abs(a),line=(d,x,y,deg)=>'<path d="'+d+'" stroke="'+c+'"/>'+arrowHead(x,y,deg,4.5,c);
    if(a===180)return line("M21 29V11a5.5 5.5 0 0 0-11 0v7",10,19,180);
    if(!w)return line("M16 29V9",16,8.5,0);
    if(w===45)return line("M16 29V17Q16 13 "+(16+k*3)+" 11L"+(16+k*5)+" 9",16+k*5,9,a);
    if(w===90)return line("M16 29V14Q16 8.5 "+(16+k*6)+" 8.5",16+k*6.5,8.5,a);
    return line("M16 29V8Q16 4 "+(16+k*3)+" 7L"+(16+k*6)+" 11",16+k*6,11,a);
  };
  return ls.map(l=>{
    const inds=(l.indications&&l.indications.length?l.indications:["none"]).filter(x=>AN[x]!=null);
    if(!inds.length)inds.push("none");
    let mine=null;
    if(l.valid)mine=inds.includes(l.valid_indication)?l.valid_indication:inds.includes(mod)?mod:inds.find(x=>side(x)===side(mod))||inds[0];
    return'<svg viewBox="0 0 32 32" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">'
      +inds.filter(x=>x!==mine).map(x=>draw(x,"#7d848c")).join("")+(mine?draw(mine,"#fff"):"")+'</svg>';
  }).join("");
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
  let j=null;
  if(hg!=null&&!isNaN(hg)){try{j=await osrmCurb("/route/v1/driving/"+co+q+"&bearings="+Math.round((hg+360)%360)+",60;",2,5000)}catch(e){j=null}}
  if(!j)j=await osrmCurb("/route/v1/driving/"+co+q,2,7000);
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
