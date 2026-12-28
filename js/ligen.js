// ================= Auf- und Abstieg in Deutschland, ohne Oberfläche =================
// S.liga: Schlüssel der Liga, in der gespielt wird (GER, GE2, GE3), fehlt bei der ersten. Sie steht ausführlich in S.vereine, S.spieler und S.spiele, alle anderen liegen schlank in S.welt.ligen.
// Steigt der Manager ab oder auf, tauschen die Ligen ihre Form (ligenTausch): Die neue eigene wird ausgebaut, die alte verschlankt. Es gibt immer nur eine ausführliche Liga,
// deshalb bleiben mehrere Manager zusammen: Es zählt die beste Liga, die einer von ihnen erreicht, die anderen rettet das Lizenzverfahren.
// Ein Verein hat ausführlich eine Nummer mit v, schlank eine mit a (schlankId, vollId). vereinVon findet ihn auch unter der alten Nummer, etwa in Laufbahnen und früheren Tabellen.
const ligaKey = S => S.liga||'GER';
const ligaTeil = S => BALANCE.ligen[ligaKey(S)];
const ligaName = S => LAND[ligaKey(S)].name;
const starkMitte = k => (LAND[k].stark[0]+LAND[k].stark[1])/2; // Abstand zum Schnitt der ersten Liga
const betriebskosten = S => Math.round(BALANCE.betriebskosten*ligaTeil(S).betrieb/1000)*1000;
const schlankId = vid => { if(vid[0]!=='v') return vid; const n = +vid.slice(1); return 'a'+(n>2000 ? n-2000 : n+1000); };
const vollId = vid => { if(vid[0]!=='a') return vid; const n = +vid.slice(1); return 'v'+(n>1000 ? n-1000 : n+2000); };
const verzogen = (S, vid) => !S.welt || typeof vid!=='string' ? undefined : vid[0]==='v' ? auslandVerein(S, schlankId(vid)) : vid[0]==='a' ? S.vereine.find(v=>v.id===vollId(vid)) : undefined;
// Was ein Tabellenplatz am Saisonende bedeutet: 'auf', 'ab' oder ''
function platzFolge(liga, platz, n = 18){ const auf = BALANCE.ligen.auf, i = DEUTSCH.indexOf(liga); return i>0 && platz<=auf ? 'auf' : i>=0 && platz>n-auf ? 'ab' : ''; }
const meisterVon = k => !k || k==='GER' ? 'Meister' : `Meister der ${LAND[k].name}`;
const saisonLiga = (S, saison) => saison===S.saison ? S.liga : (S.historie.find(h=>h.saison===saison)||{}).liga; // Liga, in der der aktive Manager eine Saison gespielt hat
const zielName = (S, platz) => platz===3 && ligaKey(S)!=='GER' ? 'Aufsteigen' : platz===15 ? 'Den Abstieg vermeiden' : ZIELNAME[platz];

function schlankerVerein(v, land){
  const x = {id:schlankId(v.id), name:v.name, kurz:v.kurz, land, plaetze:v.plaetze, niveau:v.niveau, ansehen:v.ansehen, konto:0, elf:[], stil:{formation:'4-4-2', ausrichtung:0}, b:[0,0,0,0,0,0]};
  auslandKasse(x); return x;
}
function vollerVerein(x){
  const v = {id:vollId(x.id), name:x.name, kurz:x.kurz, niveau:x.niveau, plaetze:x.plaetze, taktik:{ausrichtung:0}, ansehen:x.ansehen, konto:x.konto, elf:[]};
  stilWuerfeln(v); return v;
}
// Wer aus der ausführlichen Liga in eine schlanke zieht, wird zur Zeile, außer ein Manager hat noch mit ihm zu tun. Den Rest räumt gaesteHeim auf
function kaderSchlank(S, vid, fest){
  const neu = schlankId(vid), zeilen = [];
  S.spieler = S.spieler.filter(p=>{ if(p.verein!==vid) return true; p.verein = neu; p.stamm = 0; p.bank = 0; p.vk = null; delete p.leihe; if(fest(p)) return true; if(!p.ende) zeilen.push(auslandSchlank(p)); return false; });
  return zeilen;
}
// tabs: Reihenfolge der Vereine am Saisonende je deutscher Liga (mit den Nummern, die sie gerade haben). S.saison ist schon hochgezählt.
// Liefert {auf:{Liga:[Namen]}, ab:{Liga:[Namen]}, ich:{Verein-ID: {was:'auf'|'ab'|'', gerettet}}}
function ligenTausch(S, tabs){
  if(!S.welt || DEUTSCH.some(k=>!tabs[k])) return null;
  const n = BALANCE.ligen.auf, alt = ligaKey(S), W = S.welt, L = k => W.ligen.find(x=>x.land===k), drei = L('GE3') || {warte:W.regional||[]};
  const verein = {}; S.vereine.forEach(v=>{ verein[v.id] = v; }); DEUTSCH.forEach(k=>{ if(k!==alt) L(k).klubs.forEach(v=>{ verein[v.id] = v; }); });
  const tab = {}; DEUTSCH.forEach(k=>{ tab[k] = tabs[k].map(id=>verein[id]); });
  const regional = drei.warte.slice().sort((a,b)=>b.niveau+zufall(0,4)-a.niveau-zufall(0,4)), neu = regional.slice(0,n);
  const ab = k => tab[k].slice(-n), auf = k => tab[k].slice(0,n), rest = (k, oben) => tab[k].slice(oben ? n : 0, -n);
  const liste = {GER:[rest('GER'), auf('GE2')], GE2:[rest('GE2',1), ab('GER'), auf('GE3')], GE3:[rest('GE3',1), ab('GE2'), neu], REG:[regional.slice(n), ab('GE3')]};
  const ziel = new Map(); Object.entries(liste).forEach(([k,l])=>l.flat().forEach(v=>ziel.set(v, k)));
  // Alle Manager in eine Liga. Wer dafür weichen muss, ist der schlechteste Computerverein, der sonst drin geblieben wäre
  const ich = S.manager.map(m=>verein[m.verein]), stufe = k => (i=>i<0 ? 3 : i)(DEUTSCH.indexOf(k)), beste = DEUTSCH[Math.min(2, ...ich.map(v=>stufe(ziel.get(v))))], gerettet = new Set();
  ich.forEach(v=>{ const k = ziel.get(v); if(k===beste) return; const opfer = liste[beste][0].slice().reverse().find(x=>!ich.includes(x) && ziel.get(x)===beste); ziel.set(opfer, k); ziel.set(v, beste); gerettet.add(v.id); });
  // Niveau (Nachwuchs) wechselt mit der Liga: Aufsteiger übernehmen die Werte der Absteiger und umgekehrt. Vereine der Manager gehen den halben Weg
  [['GER','GE2'],['GE2','GE3'],['GE3','REG']].forEach(([o,u])=>{ const runter = [], rauf = [];
    ziel.forEach((k,v)=>{ const da = tab[o].includes(v) ? o : (u==='REG' ? drei.warte : tab[u]).includes(v) ? u : ''; if(da===o && k===u) runter.push(v); if(da===u && k===o) rauf.push(v); });
    const wert = l => l.map(v=>v.niveau).sort((a,b)=>b-a), wr = wert(rauf), wo = wert(runter), setze = (l, w, d) => l.sort((a,b)=>b.niveau-a.niveau).forEach((v,i)=>{ const x = w[i]===undefined ? v.niveau : w[i]; v.niveau = Math.round((ich.includes(v) ? (v.niveau+x)/2 : x)*10)/10; v.ansehen = Math.round(begrenzt(v.ansehen+d, BALANCE.ligen.ansehenMin, 100)); });
    setze(runter, wr, -BALANCE.ligen.ansehen); setze(rauf, wo, BALANCE.ligen.ansehen); });
  // Zeilen aller Spieler je Verein, dann neu verteilen
  const zeilen = new Map(), namen = l => l.map(v=>v.name), fest = mitManagern(S), wohin = new Map(ziel), bericht = {auf:{}, ab:{}, ich:{}};
  DEUTSCH.forEach((k,i)=>{ if(i) bericht.auf[k] = namen(tab[k].filter(v=>stufe(ziel.get(v))<i)); bericht.ab[k] = namen(tab[k].filter(v=>stufe(ziel.get(v))>i)); });
  S.manager.forEach(m=>{ const s = stufe(ziel.get(verein[m.verein]))-DEUTSCH.indexOf(alt); bericht.ich[m.verein] = {was:s<0 ? 'auf' : s>0 ? 'ab' : '', gerettet:gerettet.has(m.verein), liga:beste}; });
  DEUTSCH.forEach(k=>{ if(k!==alt) L(k).sp.forEach(z=>{ const id = 'a'+z[AZ.v]; if(!zeilen.has(id)) zeilen.set(id, []); zeilen.get(id).push(z); }); });
  const vorher = {}; DEUTSCH.forEach(k=>{ vorher[k] = k===alt ? (W.archiv||{})[k]||[] : L(k).chronik; });
  const schlank = {GER:[], GE2:[], GE3:[], REG:[]}, voll = [], sp = {GER:[], GE2:[], GE3:[]};
  wohin.forEach((k,v)=>{
    if(k===beste){ if(v.id[0]==='v'){ voll.push(v); return; }
      const x = vollerVerein(v), nr = v.id; voll.push(x); let da = zeilen.get(nr);
      if(!da){ const T = {land:'GE3', sp:[]}; auslandKader(S, T, v, v.niveau+1, {}); da = T.sp; } // Neuling aus der Regionalliga
      S.spieler.forEach(p=>{ if(p.verein===nr) p.verein = x.id; }); da.forEach(z=>S.spieler.push(Object.assign(auslandVoll(z), {verein:x.id}))); return; }
    const x = v.id[0]==='v' ? schlankerVerein(v, k==='REG' ? 'GE3' : k) : v; x.land = k==='REG' ? 'GE3' : k; x.b = [0,0,0,0,0,0]; schlank[k].push(x);
    const da = v.id[0]==='v' ? kaderSchlank(S, v.id, fest) : zeilen.get(v.id); if(k==='REG') return;
    if(da) sp[k].push(...da); else auslandKader(S, {land:k, sp:sp[k]}, x, x.niveau+1, {}); });
  // Ligen neu zusammensetzen
  const gewechselt = beste!==alt; if(gewechselt){ if(beste==='GER') delete S.liga; else S.liga = beste; }
  S.vereine = voll; delete W.regional; W.archiv = {};
  const neue = DEUTSCH.filter(k=>k!==beste).map(k=>({land:k, klubs:schlank[k], warte:k==='GE3' ? schlank.REG : [], sp:sp[k], folge:[], t:0, letzt:[], chronik:vorher[k]}));
  if(beste==='GE3') W.regional = schlank.REG;
  if(vorher[beste].length) W.archiv[beste] = vorher[beste];
  W.ligen = [...neue, ...W.ligen.filter(x=>!DEUTSCH.includes(x.land))];
  neue.forEach(x=>{ auslandAuffuellen(S, x, namenZahl(x)); kraftSetzen(x); auslandSaisonstart(x); });
  voll.forEach(v=>{ if(!v.elf.length) aufstellen(S, v, istMensch(S,v.id) ? v.formation||'4-4-2' : v.stil.formation, true); if(v.herkunft===undefined) v.herkunft = v.ansehen; });
  if(gewechselt){ delete S.niveauStufen; ansehenAnlegen(S);
    // Abstiegsklausel: In der tieferen Liga verdienen die Spieler der Manager weniger
    S.manager.forEach(m=>{ if(bericht.ich[m.verein].was==='ab') spielerVon(S, m.verein).forEach(p=>{ p.gehalt = Math.round(p.gehalt*(1-BALANCE.ligen.gehaltAb)/5000)*5000; }); }); }
  // Wer gerade entlassen ist, bekommt nur Angebote aus der Liga, die jetzt läuft
  S.manager.forEach(m=>{ const x = (feldVon(S, m.verein, 'vorstand')||{}).entlassen; if(!x) return; const da = x.vids.filter(id=>voll.some(v=>v.id===id)), frei = mischen(voll.filter(v=>!istMensch(S,v.id) && !da.includes(v.id)));
    while(da.length<3 && frei.length) da.push(frei.pop().id); x.vids = da; });
  return bericht;
}
// Spieler, mit denen ein Manager noch zu tun hat: Sie bleiben vollständig, auch wenn ihr Verein in einer schlanken Liga spielt
function mitManagern(S){
  const da = new Set([...(S.markt||[]), ...(S.leihmarkt||[])].filter(e=>e.anfrage || verhandlungen(S, e.id).some(v=>v.phase!=='aus')).map(e=>e.id)); alleVorvertraege(S).forEach(x=>da.add(x.pid));
  S.manager.forEach(m=>{ Object.entries(feldVon(S, m.verein, 'freigespraeche')||{}).forEach(([id,g])=>{ if(g.phase==='offen') da.add(id); }); });
  return p => da.has(p.id) || !!p.frei || !!p.leihe || !!p.nz || !!(p.wv && istMensch(S,p.wv.von)) || (p.hist||[]).some(h=>istMensch(S,h[1])) || !!hatTermin(S,p.id);
}
// Zeilen für den Bericht zum Saisonwechsel
function ligenBericht(S, vid, B){
  if(!B) return []; const x = B.ich[vid], k = ligaKey(S), v = vereinVon(S,vid), l = [];
  const satz = (a, t) => a && a.length ? l.push(`${t}: ${a.slice(0,-1).join(', ')}${a.length>1 ? ' und ' : ''}${a.at(-1)}.`) : 0;
  if(x.gerettet) l.push(`Lizenzverfahren: Ein Verein hat seine Unterlagen per Fax geschickt, das Gerät der Liga ist seit 2009 abgemeldet. ${v.name} rückt nach und spielt in der ${LAND[k].name}.`);
  else if(x.was==='auf') l.push(`Aufgestiegen! ${v.name} spielt jetzt in der ${LAND[k].name}. Fernsehgeld und Gegner wachsen, der Kader hoffentlich auch.`);
  else if(x.was==='ab') l.push(`${v.name} spielt jetzt in der ${LAND[k].name}. In den Verträgen steht eine Abstiegsklausel: Alle Gehälter sinken um ${Math.round(BALANCE.ligen.gehaltAb*100)} %, das Fernsehgeld leider auch.`);
  DEUTSCH.forEach(d=>{ satz(B.auf[d], `Aufsteiger aus der ${LAND[d].name}`); satz(B.ab[d], `Absteiger aus der ${LAND[d].name}`); });
  return l;
}
// Nach dem letzten Spieltag, für den aktiven Manager
function ligaMeldung(S){
  if(!S.welt) return; const platz = platzVon(tabelle(S), S.eigen), was = platzFolge(ligaKey(S), platz), i = DEUTSCH.indexOf(ligaKey(S)), v = vereinVon(S,S.eigen); if(!was) return;
  S.nachrichten.push({t:SPIELTAGE, typ:'liga', text:was==='auf' ? `Platz ${platz}: ${v.name} steigt in die ${LAND[DEUTSCH[i-1]].name} auf! Busfahrer Lüdemann hupt seit einer Stunde, inzwischen im Takt.`
    : i===2 ? `Platz ${platz} heißt sportlich Regionalliga. Der Verein klammert sich ans Lizenzverfahren.` : `Platz ${platz}: ${v.name} steigt in die ${LAND[DEUTSCH[i+1]].name} ab. In der Kabine hört man nur die Lüftung. Die Fans singen trotzdem.`});
}
