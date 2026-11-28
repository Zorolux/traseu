/* Tab-uri, lista de puncte, căutare, selecție */
/* ---------- interfață ---------- */
function renderTabs(){
  const t=$("tabs");t.innerHTML="";
  maps.forEach(m=>{
    const b=document.createElement("button");b.className="tab"+(m.id===cur?" on":"");b.textContent=m.name;if(m.sel.size){const bd=document.createElement("span");bd.className="bdg";bd.textContent=m.sel.size;b.append(bd)}
    b.onclick=()=>{if(cur===m.id)return;cur=m.id;closePc();save();render();plan(300)};
    if(m.id===cur){const x=document.createElement("span");x.className="x";x.textContent="✕";
      x.onclick=e=>{e.stopPropagation();if(confirm("Închid harta „"+m.name+"”?")){maps=maps.filter(k=>k!==m);cur=maps.length?maps[0].id:null;save();render()}};
      b.append(x)}
    t.append(b);
  });
  const a=document.createElement("label");a.className="tab add";a.htmlFor="f";a.textContent="＋ Hartă";t.append(a);
}
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function filtered(m,q){q=norm((q??m.q).trim());return m.pts.map((p,i)=>({p,i})).filter(o=>!q||norm(o.p.name).includes(q))}
function render(){
  renderTabs();
  const m=M();$("empty").hidden=!!m;$("main").hidden=!m;$("sheet").hidden=!m||!!nav.on;$("mapc").hidden=!m;$("fab").hidden=!m||!!nav.on;$("f4").hidden=$("f3").hidden=!m||!!nav.on;
  if(!m){$("bar").hidden=true;return}
  $("q").value=m.q;setRt(m);
  const l=$("list");l.innerHTML="";const qq=(m.q||"").trim();
  if(qq){
    /* căutare generală: toate hărțile deodată, harta curentă prima */
    const nq=norm(qq),hits=[];
    [m,...maps.filter(k=>k!==m)].forEach(mm=>mm.pts.forEach((p,i)=>{if(norm(p.name).includes(nq))hits.push({mm,p,i})}));
    hits.slice(0,500).forEach(({mm,p,i})=>{
      const r=document.createElement("label");r.className="it"+(mm.sel.has(i)?" s":"");
      const cb=document.createElement("input");cb.type="checkbox";cb.checked=mm.sel.has(i);
      cb.onchange=()=>{
        cb.checked?mm.sel.add(i):mm.sel.delete(i);r.classList.toggle("s",cb.checked);changed()
      };
      const s=document.createElement("span");s.textContent=p.name;
      if(maps.length>1){const t=document.createElement("small");t.className="mtag";t.textContent=mm.name;s.append(t)}
      r.append(cb,s);l.append(r);
    });
    if(!hits.length)l.innerHTML='<div class="m" style="padding:14px 6px">Niciun punct găsit în nicio hartă.</div>';
  }else{
    const fl=filtered(m);
    fl.slice(0,500).forEach(({p,i})=>{
      const r=document.createElement("label");r.className="it"+(m.sel.has(i)?" s":"");
      const cb=document.createElement("input");cb.type="checkbox";cb.checked=m.sel.has(i);
      cb.onchange=()=>{cb.checked?m.sel.add(i):m.sel.delete(i);r.classList.toggle("s",cb.checked);changed()};
      const s=document.createElement("span");s.textContent=p.name;r.append(cb,s);l.append(r);
    });
    if(!fl.length)l.innerHTML='<div class="m" style="padding:14px 6px">Niciun punct găsit.</div>';
  }
  cnt();showRoute(m,m.last);
}
function cnt(){const m=M(),t=maps.reduce((a,k)=>a+k.sel.size,0),n=maps.filter(k=>k.sel.size).length;$("cnt").textContent=m.sel.size+" din "+m.pts.length+" selectate"+(maps.length>1&&t?" · în total "+t+(n>1?" din "+n+" hărți":""):"")}
function changed(){cnt();renderTabs();save();plan(700)}
$("q").oninput=()=>{M().q=$("q").value;render()};
$("all").onclick=()=>{const m=M();filtered(m).forEach(o=>m.sel.add(o.i));render();changed()};
$("none").onclick=()=>{tok++;maps.forEach(k=>{k.sel.clear();k.done=[];k.last=null});dlog=[];try{closePc()}catch(e){}render();changed();try{const m=M();if(m){pend=null;lastKey="";drawMap(m,null)}}catch(e){}toast("Selecția a fost ștearsă.",2500)};
function setRt(m){$("rt").checked=m.rt;$("rtx").textContent=m.rt?"Activ: se întoarce la punctul de start":"Oprit: traseul se termină la ultima oprire"}
$("rt").onchange=()=>{const m=M();m.rt=$("rt").checked;setRt(m);save();plan(200)};
