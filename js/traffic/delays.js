/* Întârzieri din trafic: afișare, verificare periodică, demo */
/* ---------- întârzieri din trafic: afișare + verificare periodică + alertă ---------- */
function legTxt(lg,cum,T0,hm){return (lg.duration?hm(T0+cum*1000)+" · ":"")+km(lg.distance)+(lg.duration?" · "+mn(lg.duration):"")+(lg.delay>=60?" · 🚦 +"+mn(lg.delay):"")}
function sumHtml(r){
  const n=r.route.length-1;
  let d="";
  if(r.delay>=60){const c=r.delay>=900?"var(--r)":r.delay>=300?"var(--o)":"inherit";d='<span style="color:'+c+'">🚦 +'+mn(r.delay)+' întârziere</span>'}
  else if(r.live)d="<span>🟢 fără întârzieri pe sensul tău</span>";
  else if(!ttKey)d="<span>ℹ️ fără trafic live (cheie TomTom în Setări)</span>";
  return "<span><b>"+n+"</b> opriri</span><span><b>"+km(r.dist)+"</b></span>"+(r.dur?"<span><b>"+mn(r.dur)+"</b></span>":"")+d+(r.approx?"<span>≈ linie dreaptă</span>":"");
}
function paintLive(r){
  const T0=Date.now(),hm=t=>new Date(t).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});
  $("sum").innerHTML=sumHtml(r);
  const st=$("stats").children[2];if(st&&r.dur)st.innerHTML="<b>"+mn(r.dur)+"</b><span>sosire "+hm(T0+r.dur*1000)+"</span>";
  let cum=0;const els=[...$("res").querySelectorAll("a.stop")];
  r.route.slice(1).forEach((p,i)=>{const lg=r.legs[i];if(!lg)return;cum+=lg.duration||0;const e=els[i],mm=e&&e.querySelector(".m");if(mm)mm.textContent=legTxt(lg,cum,T0,hm)});
}
var lastD=null,lcBusy=false,lcAt=0,dlyT=null;
function showDly(html,cls,keep){
  ["dly","dlyn"].forEach(id=>{const e=$(id);if(!e)return;e.className="dly"+(cls?" "+cls:"");e.innerHTML=html;e.hidden=false});
  try{$("nv").classList.add("hasd")}catch(e){}
  clearTimeout(dlyT);if(!keep)dlyT=setTimeout(hideDly,25000);
}
function hideDly(){clearTimeout(dlyT);try{$("nv").classList.remove("hasd")}catch(e){}["dly","dlyn"].forEach(id=>{const e=$(id);if(e)e.hidden=true})}
["dly","dlyn"].forEach(id=>{const e=$(id);if(e)e.onclick=hideDly});
function trafficBannerHtml(delay,hot){
  const street=hot&&hot.street?String(hot.street).replace(/[<>&]/g,""):"traseu";
  const why=reasonGen(hot&&hot.cat);
  return '<span class="t">🚦 <b>+'+mn(delay)+' întârziere</b> din cauza '+why+' pe <b>'+street+'</b></span>';
}
function paintNavDelay(tv){
  if(!nav.on){nav._dlySig="";return}
  if(!nav.dl0||nav.dl0<60){nav._dlySig="";if(!$("dlyn").hidden&&!$("dlyn").classList.contains("ok"))hideDly();return}
  const hot=nav.hot||{street:"traseu",cat:""};
  const factor=nav.o0&&nav.oLast?Math.min(1,nav.oLast/nav.o0):1,delay=nav.dl0*factor;
  const eta=new Date(Date.now()+tv*1000).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});
  const sig=[Math.round(delay/60),Math.ceil(tv/60),eta,hot.street||"",hot.cat||""].join("|");
  if(nav._dlySig===sig)return;
  nav._dlySig=sig;
  showDly(trafficBannerHtml(delay,hot),delay>=900?"hi":"",true);
}
/* când se schimbă ora de sosire din cauza traficului: mesaj încadrat în bara de rută / cardul de navigare */
function delayWatch(r,fromCompute){
  if(!r||!r.live)return;
  if(nav.on&&!r._nav)return;
  const d=r.delay||0,first=lastD==null,diff=first?d:d-lastD;
  if(fromCompute&&!first&&diff<120){if(d<lastD)lastD=d;return}
  if(!first&&diff>-180&&diff<120)return;
  lastD=d;
  const eta=new Date(Date.now()+(r.dur||0)*1000).toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});
  if(nav.on&&d>=60){nav._dlySig="";paintNavDelay(r.dur||nav.oLast*(nav.tf||1));return}
  if(diff<=-180){showDly('<span class="t">🟢 Traficul s-a liberat: <b>−'+mn(-diff)+'</b><span class="s">Sosire estimată '+eta+'</span></span>',"ok");return}
  if(d<(nav.on?60:120)){if(nav.on){nav._dlySig="";hideDly()}return}
  const st=r.hot&&r.hot.street?String(r.hot.street).replace(/[<>&]/g,""):"",why=reasonGen(r.hot&&r.hot.cat);
  if(nav.on){nav._dlySig="";paintNavDelay(r.dur||nav.oLast*(nav.tf||1));return}
  const inc=first?d:diff,tot=inc<d-30?" · întârziere totală "+mn(d):"";
  showDly('<span class="t">🚦 <b>+'+mn(inc)+'</b> din cauza '+why+(st?' de pe <b>'+st+'</b>':'')+'<span class="s">Sosire estimată '+eta+tot+'</span></span>',d>=900?"hi":"",!!nav.on);
  try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}
  try{if(nav.on)speak("Atenție, încă "+mn(inc)+" întârziere din cauza "+why+(st?" de pe "+st:"")+".")}catch(e){}
}
let trafficDemoTimer=null;
function renderTrafficDemo(step){
  const stages=[
    {delay:420,remaining:29,street:"Bulevardul Mamaia"},
    {delay:600,remaining:31,street:"Bulevardul Mamaia"},
    {delay:780,remaining:33,street:"Bulevardul Mamaia"},
    {delay:480,remaining:30,street:"Bulevardul Mamaia"}
  ];
  const s=stages[step%stages.length],dur=s.remaining*60,eta=new Date(Date.now()+dur*1000);
  $("nvd").textContent="350 m";$("nvv").textContent="înainte";$("nvx").textContent="Bulevardul Mamaia";$("nvp").textContent="Apoi: virează dreapta spre Piața Ovidiu";
  $("nvn").textContent="Spre Piața Ovidiu";$("nve").textContent=eta.toLocaleTimeString("ro-RO",{hour:"2-digit",minute:"2-digit"});$("nvq").textContent=mn(dur);$("nvk").textContent="8,4 km";
  $("spd").innerHTML="<b>32</b><small>km/h</small>";
  showDly(trafficBannerHtml(s.delay,{street:s.street,cat:"JAM"}),s.delay>=600?"hi":"",true);
}
function startTrafficDemo(){
  clearInterval(trafficDemoTimer);nav.demo=1;nav.demoTopHidden=$("top").hidden;
  closeSheet();$("top").hidden=true;$("empty").hidden=true;$("sheet").hidden=true;$("fab").hidden=true;$("f4").hidden=$("f3").hidden=true;$("mapc").classList.add("fs");$("mx").hidden=true;
  $("nv").hidden=false;$("nvs").textContent="Închide preview";$("nvmn").classList.remove("open");
  renderTrafficDemo(0);let step=1;trafficDemoTimer=setInterval(()=>renderTrafficDemo(step++),4500);
}
function stopTrafficDemo(){
  clearInterval(trafficDemoTimer);trafficDemoTimer=null;nav.demo=0;hideDly();
  $("nv").hidden=true;$("nvs").textContent="Oprește";$("top").hidden=!!nav.demoTopHidden;delete nav.demoTopHidden;$("empty").hidden=!!M();$("sheet").hidden=false;$("fab").hidden=false;$("f4").hidden=$("f3").hidden=false;$("mapc").classList.remove("fs");$("mx").hidden=false;
  setTimeout(()=>gm&&gm.resize(),60);
}
/* navigare: ora de sosire și timpul rămas urmează traficul live (TomTom), nu doar durata OSRM */
async function navTraffic(force){
  if(!nav.on||nav.busy||!ttKey||ttOff||!nav.tgt||!nav.dp||nav.tfBusy)return;
  if(!force&&Date.now()-(nav.tfAt||0)<120000)return;
  nav.tfBusy=1;nav.tfAt=Date.now();
  try{
    if(!nav.oLast){try{uiStep()}catch(e){}}
    const a={lat:nav.dp.lat,lon:nav.dp.lon},b=nav.tgt;
    if(hav(a,b)<40)return;
    const rr=await ttRoute([a,b],true);
    if(ttBad(rr)||!rr.ok)return;
    const jj=await rr.json(),R=jj.routes&&jj.routes[0];
    if(!R||!R.summary||!nav.on||nav.tgt!==b)return;
    const tt=R.summary.travelTimeInSeconds,o=nav.oLast||0;
    if(o>20&&tt>0){nav.tf=Math.max(.4,Math.min(5,tt/o));nav.o0=o}
    nav.dl0=R.summary.trafficDelayInSeconds||0;nav.hot=ttHot(R);
    uiStep();
    const f=nav.o0&&nav.oLast?Math.min(1,nav.oLast/nav.o0):1;
    delayWatch({live:true,_nav:true,delay:nav.dl0*f,dur:nav.oLast*(nav.tf||1),hot:nav.hot});
  }catch(e){}finally{nav.tfBusy=0}
}
