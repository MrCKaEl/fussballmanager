// ================= Spielernamen: möglichst jeder Nachname nur einmal =================
// Die Namen selbst stehen in NAMEN (js/daten.js). S.namen: über das Auffrischen ist entschieden (neue Spiele brauchen es nicht)
const NAMEN_GRENZE = 40; // ab so vielen gleichnamigen Spielern fragt das Spiel nach
const namenListe = p => (NAMEN[p.nat] || NAMEN[NATIONEN[p.nat][3]]).split('|').map(x=>x.split(' '));
const jugendAlle = S => S.vereine.flatMap(v=> v.jugend ? v.jugend.spieler : []);
const pokalAlle = S => S.pokal && S.pokal.spieler || [];

// Nimmt den Nachnamen, der am seltensten vorkommt. Im selben Verein zählt eine Wiederholung am schwersten, bei Pokalgegnern am wenigsten
function namenVergeben(S, p){
  const [vor, nach] = namenListe(p), last = {}, vorn = new Set();
  const zaehlen = (l, w) => l.forEach(q=>{ if(q===p) return; const hier = q.verein===p.verein; last[q.name] = (last[q.name]||0) + (hier ? 50 : w); if(hier) vorn.add(q.vorname); });
  zaehlen(S.spieler, 2); zaehlen(jugendAlle(S), 2); zaehlen(pokalAlle(S), 1);
  const min = Math.min(...nach.map(n=>last[n]||0)), frei = vor.filter(n=>!vorn.has(n));
  p.name = wahl(nach.filter(n=>(last[n]||0)===min)); p.vorname = wahl(frei.length ? frei : vor);
}

// Wer seinen Namen auf jeden Fall behält: eigene Spieler, alle, mit denen ein Manager gerade zu tun hat, und wer in gespeicherten Texten steht
function namenFest(S){
  const {spieler, spiele, pokal, vereine, markt, leihmarkt, bericht, letzterSpieltag, manager, welt, ...rest} = S;
  const daten = manager.map(m=>m.daten||{}), text = JSON.stringify([rest, daten.map(({markt, leihmarkt, bericht, ...d})=>d), vereine.map(({elf, rolle, ort, ...v})=>v)]);
  const ids = new Set(text.match(/\bp\d+\b/g));
  [S, ...daten].forEach(d=>{ (d.markt||[]).forEach(e=>{ if(e.vh) ids.add(e.id); }); Object.keys(d.vhs||{}).forEach(id=>ids.add(id)); });
  return p => istMensch(S, p.verein) || !!(p.leihe && istMensch(S, p.leihe.von)) || ids.has(p.id) || text.includes(`${p.vorname} ${p.name}`);
}
// Spieler, deren Nachname schon vergeben ist. Bei gleichen Namen behält ihn der Feste, sonst der Stärkere
function namenDoppelt(S){
  const fest = namenFest(S), da = new Set(), liste = [...S.spieler.map(p=>[p, fest(p) ? 0 : 1]), ...jugendAlle(S).map(p=>[p,0]), ...pokalAlle(S).map(p=>[p,2])];
  return liste.sort((a,b)=>a[1]-b[1] || b[0].staerke-a[0].staerke).filter(([p,r])=>{ const alt = da.has(p.name); da.add(p.name); return alt && r>0; }).map(x=>x[0]);
}
const namenOffen = S => !S.namen && namenDoppelt(S).length>=NAMEN_GRENZE;
function namenAuffrischen(S){
  const l = namenDoppelt(S);
  l.forEach(p=>{ p.gesicht = p.gesicht || `${p.vorname}|${p.name}`; namenVergeben(S, p); }); // gesicht: das Porträt hängt am ersten Namen (js/bilder.js)
  S.namen = 1; return l.length;
}
