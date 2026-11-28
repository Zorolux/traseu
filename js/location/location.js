/* Locația de start: GPS, IP, lipire coordonate, deschidere panou */
/* ---------- locație ---------- */
function parseCoords(s){
  s=s||"";try{s=decodeURIComponent(s)}catch(e){}
  const ok=(a,b)=>Math.abs(a)<=90&&Math.abs(b)<=180&&!(a===0&&b===0);
  const R=[/[?&](?:ll|sll|q|coordinate|daddr|saddr|center)=(-?\d+(?:\.\d+)?)[,\s+]+(-?\d+(?:\.\d+)?)/i,/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/];
  for(const r of R){const m=s.match(r);if(m&&ok(+m[1],+m[2]))return{lat:+m[1],lon:+m[2]}}
  const m=s.match(/(-?\d{1,3}\.\d+)\s*°?\s*([NS])?[\s,;]+(-?\d{1,3}\.\d+)\s*°?\s*([EW])?/i);
  if(m){let a=+m[1],b=+m[3];if(/s/i.test(m[2]||""))a=-Math.abs(a);if(/w/i.test(m[4]||""))b=-Math.abs(b);if(ok(a,b))return{lat:a,lon:b}}
  return null;
}
function ago(t){const s=(Date.now()-t)/1000;return s<60?"acum":s<3600?Math.round(s/60)+" min":s<86400?Math.round(s/3600)+" h":"zile"}
function setStart(lat,lon,src,t){start={lat,lon,src,t:t||Date.now()};try{paintMe()}catch(e){}save();paintLoc();paintAsk()}
function paintLoc(){
  const d=$("dot"),l=$("ls");
  if(!start){d.className="dot";l.textContent="Setează locația";$("cur").textContent="Nicio locație setată.";return}
  const age=(Date.now()-start.t)/60000;
  d.className="dot "+(start.src.startsWith("≈")?"o":age<30?"g":"o");
  l.textContent=start.src+" · "+(age<1?"acum":ago(start.t));
  $("cur").textContent=start.src+" — "+start.lat.toFixed(5)+", "+start.lon.toFixed(5)+" ("+(age<1?"acum":"acum "+ago(start.t))+")"+(age>=30?" ⚠️ locație veche":"");
}
setInterval(()=>{paintLoc();paintAsk()},30000);
let consent=false;try{consent=localStorage.getItem("traseu_consent")==="1"}catch(e){}
function setConsent(){consent=true;try{localStorage.setItem("traseu_consent","1")}catch(e){}}
async function permState(){try{return(await navigator.permissions.query({name:"geolocation"})).state}catch(e){return"unknown"}}
async function paintAsk(){
  const st=await permState(),fresh=start&&start.src==="GPS"&&Date.now()-start.t<30*60000;
  if(st==="granted"||fresh){$("ask").hidden=true;return}
  $("ask").hidden=false;
  if(st==="denied"){
    $("at").textContent="Locația este blocată pentru această pagină (permisiune: refuzată). Pagina rulează într-un cadru al aplicației Documents, care nu o lasă să ceară acces, iar din aplicație nu pot schimba asta. Folosește „Alte metode”.";
    $("ay").textContent="Încearcă totuși";
  }else{
    $("at").textContent="Aplicația are nevoie de locația ta ca să calculeze traseul din punctul în care ești. Apasă „Da” și acceptă fereastra iOS. Alegerea rămâne salvată și la următoarele deschideri.";
    $("ay").textContent="Da, permite locația";
  }
}
$("ay").onclick=async()=>{manual=false;gpsOk=null;const ok=await getLoc(false);paintAsk();if(ok&&M()&&anySel())plan(100);else if(!ok)$("at").textContent+=" — "+$("gm").textContent};
$("an").onclick=()=>openSheet();
function getLoc(quiet){
  return new Promise(res=>{
    if(!navigator.geolocation){gpsOk=false;$("gm").className="msg er";$("gm").textContent="Acest context nu oferă GPS. Folosește opțiunea 2 sau 3.";return res(false)}
    if(!quiet){setConsent();$("gm").className="msg";$("gm").textContent="Se caută locația…"}
    navigator.geolocation.getCurrentPosition(
      p=>{gpsAcc=p.coords.accuracy||25;gpsOk=true;manual=false;setStart(p.coords.latitude,p.coords.longitude,"GPS");$("gm").className="msg ok";$("gm").textContent="Locație GPS găsită (±"+Math.round(p.coords.accuracy)+" m).";res(true)},
      er=>{gpsOk=false;setTimeout(paintAsk,50);$("gm").className="msg er";
        $("gm").textContent=er.code===1?"Locația e refuzată pentru Documents sau pagină. Vezi Setări iPhone → Servicii de localizare → Documents.":er.code===3?"GPS-ul nu a răspuns la timp. Încearcă din nou, în aer liber.":"Poziția nu e disponibilă acum.";res(false)},
      {enableHighAccuracy:true,timeout:12000,maximumAge:20000});
  });
}
/* ultima soluție automată: locație aproximativă după IP */
async function ipLoc(){
  const U=[["https://ipwho.is/",j=>j.success!==false&&[j.latitude,j.longitude,j.city]],["https://ipapi.co/json/",j=>j.latitude&&[j.latitude,j.longitude,j.city]]];
  for(const [u,f] of U){
    try{
      const c=new AbortController();setTimeout(()=>c.abort(),6000);
      const j=await (await fetch(u,{signal:c.signal})).json(),v=f(j);
      if(v){setStart(+v[0],+v[1],"≈ IP"+(v[2]?" ("+v[2]+")":""));return true}
    }catch(e){}
  }
  return false;
}
async function autoLoc(){
  let ok=false;
  if(!manual&&gpsOk!==false&&consent)ok=await getLoc(true);
  if(!ok&&!manual&&(!start||start.src.startsWith("≈")||Date.now()-start.t>2*3600e3))ok=await ipLoc();
  return ok;
}
function openSheet(v){v=v||"v-loc";document.querySelectorAll(".vw").forEach(x=>x.hidden=x.id!==v);if(v==="v-loc")paintLoc();if(v==="v-set")paintCfg();if(v==="v-gps")paintGps();$("sh").classList.add("on")}
function closeSheet(){$("sh").classList.remove("on")}
$("chip").onclick=()=>{openSheet();manual=false;gpsOk=null;getLoc(false).then(ok=>{if(ok){setTimeout(closeSheet,700);plan(100)}})};$("close").onclick=closeSheet;
$("sh").onclick=e=>{if(e.target===$("sh"))closeSheet()};
$("gps").onclick=async()=>{manual=false;gpsOk=null;if(await getLoc(false)){setTimeout(closeSheet,700);plan(100)}};

$("ipb").onclick=async()=>{$("gm").className="msg";$("gm").textContent="Se caută…";if(await ipLoc()){$("gm").className="msg ok";$("gm").textContent="Locație aproximativă setată (poate fi greșită cu km).";manual=false;plan(100)}else{$("gm").className="msg er";$("gm").textContent="Nu am reușit (fără internet?)."}};
$("dgb").onclick=async()=>{
  const o=["Fișier: "+location.protocol+"//…/"+(location.pathname.split("/").pop()||""),"Context sigur (HTTPS): "+(window.isSecureContext?"da":"nu"),"API GPS: "+(navigator.geolocation?"da":"nu"),"Internet: "+(navigator.onLine?"da":"nu")];
  try{const p=await navigator.permissions.query({name:"geolocation"});o.push("Permisiune GPS: "+p.state)}catch(e){o.push("Permisiune GPS: necunoscută")}
  $("dg").textContent=o.join("\n");
};
function applyPaste(t){
  const c=parseCoords(t);
  if(c){manual=true;setStart(c.lat,c.lon,"Manual");$("pm").className="msg ok";$("pm").textContent="✓ Locație setată: "+c.lat.toFixed(5)+", "+c.lon.toFixed(5);setTimeout(closeSheet,700);plan(100)}
  else if(t.trim()){$("pm").className="msg er";$("pm").textContent=/goo\.gl|maps\.app/i.test(t)?"Linkurile scurte Google nu conțin coordonate. Folosește Scurtătura sau un link Apple Maps.":"Nu am găsit coordonate în text."}
}
$("pb").onclick=async()=>{
  try{const t=await navigator.clipboard.readText();$("pi").value=t;applyPaste(t)}
  catch(e){$("pi").focus();$("pm").className="msg";$("pm").textContent="Atinge câmpul de mai sus și alege „Lipește”."}
};
$("pi").onpaste=()=>setTimeout(()=>applyPaste($("pi").value),50);
$("pi").onchange=()=>applyPaste($("pi").value);
$("ps").oninput=()=>{
  const m=M(),r=$("pr");r.innerHTML="";if(!m||!$("ps").value.trim())return;
  filtered(m,$("ps").value).slice(0,6).forEach(({p})=>{
    const d=document.createElement("div");d.textContent="📌 "+p.name;
    d.onclick=()=>{manual=true;setStart(p.lat,p.lon,"Punct: "+p.name);closeSheet();plan(100)};r.append(d);
  });
};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&M()&&anySel())plan(200)});
