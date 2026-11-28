/* Salvare / încărcare în localStorage */
/* ---------- memorie ---------- */
function save(){try{localStorage.setItem(KEY,JSON.stringify({cur,start,maps:maps.map(m=>({...m,sel:[...m.sel]}))}))}catch(e){}}
function load(){
  try{
    const s=JSON.parse(localStorage.getItem(KEY)||"null");
    if(s&&s.maps){maps=s.maps.map(m=>({done:[],...m,sel:new Set(m.sel)}));cur=s.cur;start=s.start}
  }catch(e){}
  if(maps.length&&!M())cur=maps[0].id;
}
