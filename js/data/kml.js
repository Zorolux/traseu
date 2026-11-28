/* Citire KMZ / KML (ZIP + parser) */
/* ---------- ZIP / KML ---------- */
async function readKmz(buf){
  const d=new DataView(buf),u=new Uint8Array(buf);let e=-1;
  for(let i=buf.byteLength-22;i>=0;i--){if(d.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error("ZIP invalid");
  const n=d.getUint16(e+10,true);let p=d.getUint32(e+16,true),best=null;
  for(let k=0;k<n;k++){
    if(d.getUint32(p,true)!==0x02014b50)break;
    const meth=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),el=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),lo=d.getUint32(p+42,true);
    const name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));
    if(/\.kml$/i.test(name)&&(!best||/(^|\/)doc\.kml$/i.test(name)))best={meth,cs,lo};
    p+=46+nl+el+cl;
  }
  if(!best)throw new Error("Nu e .kml în KMZ");
  const ln=d.getUint16(best.lo+26,true),le=d.getUint16(best.lo+28,true),s=best.lo+30+ln+le,raw=u.slice(s,s+best.cs);
  if(best.meth===0)return new TextDecoder().decode(raw);
  return await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
}
function parseKml(txt){
  const x=new DOMParser().parseFromString(txt,"text/xml"),out=[];
  x.querySelectorAll("Placemark").forEach(pm=>{
    const c=pm.querySelector("coordinates");if(!c)return;
    const f=c.textContent.trim().split(/\s+/)[0].split(","),lon=parseFloat(f[0]),lat=parseFloat(f[1]);
    if(isNaN(lat)||isNaN(lon))return;
    const ds=pm.querySelector("description"),desc=ds?ds.textContent.replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim().slice(0,600):"";
    const par=pm.parentElement,fn=par&&par.tagName==="Folder"?Array.from(par.children).find(c=>c.tagName==="name"):null;
    out.push({name:(pm.querySelector("name")?.textContent||"(fără nume)").trim(),lat,lon,desc,folder:fn?fn.textContent.trim():""});
  });
  return out;
}
$("f").onchange=async ev=>{
  for(const f of ev.target.files){
    try{
      const buf=await f.arrayBuffer();
      const txt=/\.kmz$/i.test(f.name)?await readKmz(buf):new TextDecoder().decode(buf);
      const pts=parseKml(txt);
      if(!pts.length){alert(f.name+": nu am găsit puncte");continue}
      const m=newMap(f.name.replace(/\.(kmz|kml)$/i,""),pts);maps.push(m);cur=m.id;
    }catch(e){alert(f.name+": "+e.message)}
  }
  ev.target.value="";save();render();
};
