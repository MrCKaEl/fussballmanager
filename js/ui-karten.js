// ================= Gelbe Karten im laufenden Spiel: wer verwarnt ist und vom Platz fliegen könnte =================
// Reine Anzeige, die Regeln stehen in js/engine.js (L.gelb: Verwarnte beider Teams, L.karten: alle Karten mit Minute).
const hatGelb = p => !!(S.live && S.live.L.gelb && S.live.L.gelb[p.id]);
const gelbMarke = p => hatGelb(p) ? '<i class="tkarte g gelbmarke" role="img" aria-label="hat Gelb"></i>' : '';

// Leiste unter der Uhr: eigene Verwarnte, die noch auf dem Platz stehen. Antippen hält die Uhr an und wählt den Mann zum Auswechseln
function gelbLeiste(){
  const L = S.live.L, s = liveSeite_(S), m = spielerMap(S); if(L.es) return '';
  const liste = L.elf[s].map(id=>m[id]).filter(p=>p && hatGelb(p)).map(p=>[(L.karten.find(k=>k[1]===p.id)||[0])[0], p]).sort((a,b)=>a[0]-b[0]);
  return liste.length ? `<span>Verwarnt:</span>${liste.map(([min,p])=>`<button class="knopf gelbknopf" data-gelbraus="${p.id}" aria-label="${esc(p.vorname)} ${esc(p.name)}, Gelb in Minute ${min}, auswechseln"><i class="tkarte g"></i>${esc(p.name)}<small>${min}'</small></button>`).join('')}` : '';
}
// Nur bei Änderungen neu schreiben, sonst ginge ein Tippen während der laufenden Uhr verloren
let gelbStand = '';
const gelbHtml = () => `<div id="gelbLeiste" class="gelbleiste">${gelbStand = gelbLeiste()}</div>`;
function gelbZeigen(){ const e = $('gelbLeiste'), neu = gelbLeiste(); if(e && neu!==gelbStand) e.innerHTML = gelbStand = neu; }

function gelbKlick(d){
  if(!d.gelbraus) return false;
  if(!S.live || !S.live.L.elf[liveSeite_(S)].includes(d.gelbraus)) return true;
  if(uhr){ uhrStop(); speichern(); }
  deckModus = anwModus = platzTauschAn = false; bankWahl = null; wechselRaus = d.gelbraus; render();
  wechselOrt = ankerSetzen(eigenesFeld); wechselZeigen(); return true;
}
