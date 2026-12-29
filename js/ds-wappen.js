// ================= Vereinswappen aus dem Datensatz =================
// Die Bilder liegen in IndexedDB statt in localStorage: Dort ist der Platz knapp und gehört den Spielständen. Es gibt höchstens einen Satz Bilder, abgelegt unter der Kennung des Datensatzes.
// Gelesen wird im Hintergrund. Bis die Bilder da sind, und überall, wo eines fehlt, stehen die gezeichneten Wappen aus js/optik.js.
let dsBilder = {id:null, b:{}}; // b: Kürzel -> Base64
function dsBild(kurz){ const x = dsId && dsBilder.id===dsId && Object.hasOwn(dsBilder.b, kurz) && dsBilder.b[kurz]; return x ? `data:image/${dsBildArt(x)};base64,${x}` : ''; }
function dsBilderLager(modus, tun){
  return new Promise((gut, schlecht)=>{
    const o = indexedDB.open('fm_wappen', 1); o.onupgradeneeded = ()=>o.result.createObjectStore('bilder'); o.onerror = ()=>schlecht(o.error);
    o.onsuccess = ()=>{ const db = o.result; let r; try{ const t = db.transaction('bilder', modus); r = tun(t.objectStore('bilder')); t.oncomplete = ()=>{ db.close(); gut(r && r.result); }; t.onabort = ()=>{ db.close(); schlecht(t.error); }; }catch(e){ db.close(); schlecht(e); } };
  });
}
// Schon gezeichnete Wappen an Ort und Stelle austauschen, die Seite selbst bleibt stehen
function dsBilderZeigen(){ document.querySelectorAll('symbol[id^="wappen-"]').forEach(s=>{ s.innerHTML = wappenInhalt({kurz:s.dataset.kurz}); }); }
async function dsBilderHolen(){
  const id = dsId; if(!id || dsBilder.id===id) return;
  try{ const b = await dsBilderLager('readonly', l=>l.get(id)); if(b && dsId===id && dsBilder.id!==id){ dsBilder = {id, b}; dsBilderZeigen(); } }catch(e){}
}
// Ersetzt den gespeicherten Satz. Ohne Bilder wird nur geleert. Liefert false, wenn das Gerät sie nicht behalten kann
async function dsBilderSichern(id, b){
  dsBilder = id && b ? {id, b} : {id:null, b:{}}; dsBilderZeigen();
  try{ await dsBilderLager('readwrite', l=>{ l.clear(); if(id && b) l.put(b, id); }); return true; }catch(e){ return !b; }
}
