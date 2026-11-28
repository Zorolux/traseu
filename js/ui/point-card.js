/* Fișa unui punct */
/* ---------- fișa punctului ---------- */
let pcI=null;
function openPc(i,fly){
  const m=M(),p=m&&m.pts[i];if(!p)return;pcI=i;try{if(pick||dest)exitGps()}catch(e){}
  $("pcn").textContent=p.name;
  $("pcs").textContent=(p.folder||"Punct")+(start?" · la "+km(hav(start,p)):"");
  $("pcd").textContent=p.desc||"";
  const on=m.sel.has(i);$("pct").textContent=on?"Scoate din traseu":"Adaugă la traseu";$("pct").classList.add("l");
  const ph=(p.desc||"").match(/(\+?\d[\d\s().-]{7,}\d)/),a=$("pcp");a.hidden=!ph;if(ph)a.href="tel:"+ph[1].replace(/[^\d+]/g,"");
  $("pc").classList.add("on");$("fab").hidden=true;$("f4").hidden=$("f3").hidden=true;
  if(fly&&gm)gm.easeTo({center:[p.lon,p.lat],zoom:Math.max(gm.getZoom(),14),offset:[0,-90],duration:500});
}
function closePc(){pcI=null;$("pc").classList.remove("on");const ok=M()&&!nav.on;$("fab").hidden=!ok;$("f4").hidden=$("f3").hidden=!ok}
$("pcx").onclick=closePc;
$("pcn2").onclick=()=>{const m=M(),p=m&&m.pts[pcI];if(!p)return;closePc();startNav(p)};
$("pct").onclick=()=>{const m=M();if(pcI==null||!m)return;const i=pcI;m.sel.has(i)?m.sel.delete(i):m.sel.add(i);render();changed();openPc(i,false)};
$("pcb").onclick=()=>{const m=M(),p=m&&m.pts[pcI];if(!p)return;manual=true;setStart(p.lat,p.lon,"Punct: "+p.name);plan(100);closePc()};
