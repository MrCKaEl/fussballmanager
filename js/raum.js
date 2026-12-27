// ================= Raum: freie Positionen auf dem Feld, Raum- und Manndeckung (ohne Oberfläche) =================
// Ein Ort ist [x, y] in Prozent der Feldbreite und Feldhöhe aus Sicht der eigenen Mannschaft: x 0 links, y 0 ganz vorn, 91 im eigenen Tor.
// Verschobene Spieler stehen in v.ort oder L.ort[Seite] als {Spieler-ID: [x, y, Stammplatz]}, alle anderen stehen dort, wo ihr Platz in der Formation liegt.
// Deckung steht in der Taktik: zone {Spieler-ID: [dx, dy, Größe -1/0/1]}, mann {eigener Spieler: Gegenspieler}.
// Gerechnet wird immer der Unterschied zur Grundordnung. Wer nichts verschiebt, bekommt genau die Werte ohne diese Datei.
const FELD_Y = {TW:91, IV:75, LV:69, RV:69, DM:57, LM:42, RM:42, OM:38, LA:21, RA:21, ST:11};
const FELD_M = [0.68, 0.9]; // Meter je Prozent
const REIHE_MITTE = ['ST','OM','DM','IV'], REIHE_AUSSEN = ['A','M','V'];

// Plätze der Grundordnung: liste = [[Schlüssel, Platz]], Ergebnis {Schlüssel: [x, y]}
function grundOrte(liste){
  const gruppen = {}, aus = {}; liste.forEach(([k,r])=> (gruppen[r] = gruppen[r]||[]).push(k));
  const fuenf = (gruppen.IV||[]).length>2; // Fünferkette: Außen rücken vor
  for(const r in gruppen) gruppen[r].forEach((k,i,a)=>{ const n = a.length;
    aus[k] = [r[0]==='L' ? 11 : r[0]==='R' ? 89 : 50 + (i-(n-1)/2)*(n===2 ? 28 : n>3 ? 72/(n-1) : 24), FELD_Y[r] + (n===3 ? (i===1 ? -2 : 2) : 0) - (fuenf && (r==='LV'||r==='RV') ? 6 : 0)]; });
  return aus;
}
const stammplatz = (rolle, ort, p) => ort && ort[p.id] ? ort[p.id][2] : (rolle && rolle[p.id]) || p.pos;
// elf in der Reihenfolge der Aufstellung, daraus ergibt sich links und rechts bei gleichen Plätzen
function orteVon(elf, rolle, ort){
  const basis = grundOrte(elf.map(p=>[p.id, stammplatz(rolle, ort, p)])), orte = {...basis};
  if(ort) elf.forEach(p=>{ if(ort[p.id]) orte[p.id] = ort[p.id]; });
  return {basis, orte};
}
// Ein Ort zwischen den Plätzen ist eine Mischung daraus: [[Platz, Anteil], …], der größte Anteil zuerst
function mischung(x, y){
  const t0 = begrenzt((Math.abs(x-50)-25)/12, 0, 1), t = t0*t0*(3-2*t0), s = x<50 ? 'L' : 'R', m = {};
  const reihe = (plaetze, anteil) => { if(anteil<=0) return;
    let i = 0; while(i<plaetze.length-2 && y>FELD_Y[plaetze[i+1]]) i++;
    const a = plaetze[i], b = plaetze[i+1], w = begrenzt((y-FELD_Y[a])/(FELD_Y[b]-FELD_Y[a]), 0, 1);
    m[a] = (m[a]||0) + anteil*(1-w); m[b] = (m[b]||0) + anteil*w; };
  reihe(REIHE_MITTE, 1-t); reihe(REIHE_AUSSEN.map(r=>s+r), t);
  return Object.entries(m).filter(e=>e[1]>0.02).sort((a,b)=>b[1]-a[1]);
}
const mischungVon = (p, rolle, ort) => ort && ort[p.id] ? mischung(ort[p.id][0], ort[p.id][1]) : [[(rolle && rolle[p.id]) || p.pos, 1]];
const mischWert = (mix, f) => { let w = 0, s = 0; mix.forEach(([r,a])=>{ w += a*f(r); s += a; }); return w/s; };
const eignungFeld = (p, rolle, ort) => mischWert(mischungVon(p, rolle, ort), r=>eignung(p,r));
const platzName = mix => mix[1] && mix[1][1]>0.3 ? mix[0][0]+'/'+mix[1][0] : mix[0][0]; // „OM/ST“ heißt dazwischen

// Plätze mit den verschobenen Spielern: Wer weit genug weg steht, zählt als das, wo er steht
function feldRollen(S, v, m){
  const r = {...rollenVon(S, v, m)};
  for(const id in v.ort||{}) r[id] = mischung(v.ort[id][0], v.ort[id][1])[0][0];
  return r;
}

// ----- Deckung -----
const gegenueber = ([x,y]) => [100-x, 80-y]; // Ort eines Angreifers aus Sicht der verteidigenden Mannschaft, das Aufrücken beider Teams ist eingerechnet
const meter = (a, b) => Math.hypot((a[0]-b[0])*FELD_M[0], (a[1]-b[1])*FELD_M[1]);
const zoneVon = (T, id) => (T && T.zone && T.zone[id]) || [0,0,0];
const hatDeckung = T => !!T && (!!T.md || Object.keys(T.mann||{}).length>0 || Object.keys(T.zone||{}).length>0);
// Zonen einer Mannschaft: [{id, x, y, r (Meter), w (Gewicht)}]. frei: Spieler, die einem Mann folgen und deshalb keine Zone decken
function zonenVon(elf, rolle, ort, T, orte, frei){
  const b = BALANCE.raum;
  return elf.filter(p=>stammplatz(rolle, ort, p)!=='TW' && !(frei && frei[p.id])).map(p=>{
    const z = zoneVon(T, p.id), o = orte[p.id], r = b.zone[z[2]];
    return {id:p.id, x:o[0]+z[0], y:o[1]+z[1], r, w:mischWert(mischungVon(p, rolle, ort), q=>BALANCE.gewichtAbwehr[q])*Math.pow(b.zone[0]/r, b.dichte)}; });
}
const deckungAn = (zonen, ort) => zonen.reduce((s,z)=>{ const d = meter(ort, [z.x,z.y]); return s + z.w*Math.exp(-d*d/(2*z.r*z.r)); }, 0);
const raumFaktor = (jetzt, vorher) => 1 + BALANCE.raum.wirkung*begrenzt((vorher-jetzt)/BALANCE.raum.norm, -1, 1);
// Wer passt zu diesem Gegenspieler? Nähe und Stärke zählen
function besterDecker(elf, rolle, ort, T, ziel){
  const orte = orteVon(elf, rolle, ort).orte, z = gegenueber(ziel), wert = p => heute(p)*eignungFeld(p,rolle,ort)*1.1 - meter(orte[p.id], z);
  const frei = elf.filter(p=>{ const r = (rolle && rolle[p.id])||p.pos; return (GRUPPE[r]==='AB' || GRUPPE[r]==='MF') && !((T.mann||{})[p.id]); });
  return frei.sort((a,b)=>wert(b)-wert(a))[0] || null;
}
// Gültige Manndeckungen [[eigener Spieler, Gegenspieler]]. T.md stammt aus älteren Spielständen und vom Scout: Der passende Decker wird gesucht
function deckPaare(elf, rolle, ort, T, gElf, gOrte){
  if(!T) return [];
  const paare = [], eigen = {}, geg = {}; elf.forEach(p=>{ eigen[p.id] = p; }); gElf.forEach(p=>{ geg[p.id] = p; });
  for(const id in T.mann||{}) if(eigen[id] && geg[T.mann[id]] && !paare.some(x=>x[1].id===T.mann[id])) paare.push([eigen[id], geg[T.mann[id]]]);
  if(T.md && geg[T.md] && !paare.some(x=>x[1].id===T.md)){ const d = besterDecker(elf, rolle, ort, T, gOrte[T.md]); if(d) paare.push([d, geg[T.md]]); }
  return paare.slice(0, BALANCE.raum.mannMax);
}
// Beide Mannschaften gegeneinander. seiten: [{elf, rolle, ort, tk}], Ergebnis je Seite für werteVonIds:
// raum {id: Faktor auf den Angriff}, gedeckt {id: Faktor auf alles}, decker {id: Gegenspieler}, luecke: Faktor auf die eigene Abwehr
function raumLage(seiten){
  const aus = seiten.map(t=>({ort:t.ort, raum:{}, gedeckt:{}, decker:{}, luecke:1}));
  if(!seiten.some(t=>hatDeckung(t.tk) || Object.keys(t.ort||{}).length)) return aus;
  const b = BALANCE.raum, o = seiten.map(t=>orteVon(t.elf, t.rolle, t.ort)), k = BALANCE.taktik;
  seiten.forEach((t,s)=>{ const g = seiten[1-s];
    deckPaare(t.elf, t.rolle, t.ort, t.tk, g.elf, o[1-s].orte).forEach(([ich,er],i)=>{
      // Ein starker Decker in der Nähe nimmt mehr weg als ein schwacher, der weit laufen muss
      const q = heute(ich)*eignungFeld(ich,t.rolle,t.ort)/Math.max(1, heute(er)*eignungFeld(er,g.rolle,g.ort)), weit = meter(o[s].orte[ich.id], gegenueber(o[1-s].orte[er.id]));
      aus[1-s].gedeckt[er.id] = 1 - (1-k.manndeckungGegner)*begrenzt(1+(q-1)*2, 0.5, 1.3)*begrenzt(1.25-weit/60, 0.5, 1);
      aus[s].decker[ich.id] = er.id; aus[s].luecke *= k.manndeckungLuecke - i*b.mannMehr; }); });
  seiten.forEach((t,s)=>{ const g = seiten[1-s];
    const basis = zonenVon(g.elf, Object.fromEntries(g.elf.map(p=>[p.id, stammplatz(g.rolle, g.ort, p)])), null, null, o[1-s].basis), jetzt = zonenVon(g.elf, g.rolle, g.ort, g.tk, o[1-s].orte, aus[1-s].decker);
    t.elf.forEach(p=>{ if(stammplatz(t.rolle, t.ort, p)==='TW' || aus[s].gedeckt[p.id]) return;
      aus[s].raum[p.id] = raumFaktor(deckungAn(jetzt, gegenueber(o[s].orte[p.id])), deckungAn(basis, gegenueber(o[s].basis[p.id]))); }); });
  return aus;
}
function lageLive(L, m){
  const seiten = [0,1].map(s=>({elf:L.elf[s].map(id=>m[id]).filter(Boolean), rolle:L.rolle[s], ort:ortLive(L)[s], tk:L.tk && L.tk[s]})), lage = raumLage(seiten);
  anwLage(seiten, lage).forEach((x,s)=>{ lage[s].anw = x; }); // Anweisungen je Spieler
  return lage;
}
const ortLive = L => L.ort || (L.ort = [{},{}]); // laufende Spiele aus älteren Ständen kennen das Feld nicht
const wirdGedeckt = (L, s, id) => { const T = L.tk && L.tk[1-s]; return !!T && (T.md===id || Object.keys(T.mann||{}).some(d=>T.mann[d]===id && L.elf[1-s].includes(d))); };

// ----- Eingriffe des aktiven Managers, vor dem Spiel und im laufenden Spiel gleich -----
// Liefert alles, was zur eigenen Aufstellung gehört. bericht: schon gerechneter gegnerBericht, spart Zeit
function eigeneOrdnung(S, bericht){
  const m = spielerMap(S), fertig = k => Object.assign(k, {elf:k.ids.map(id=>m[id]).filter(Boolean), m});
  if(S.live){ const L = S.live.L, s = liveSeite_(S), g = 1-s; if(!L.tk) L.tk = [tkVon(),tkVon()];
    return fertig({L, s, v:vereinVon(S,S.eigen), ids:L.elf[s], rolle:L.rolle[s], ort:ortLive(L)[s], T:L.tk[s], geg:{elf:L.elf[g].map(id=>m[id]), rolle:L.rolle[g], ort:ortLive(L)[g], tk:L.tk[g], v:vereinVon(S, g ? liveSpiel(S).g : liveSpiel(S).h)}}); }
  const v = vereinVon(S,S.eigen); rollenVon(S, v, m); v.ort = v.ort||{};
  const r = bericht===undefined ? gegnerBericht(S) : bericht;
  const T = taktikVon(v); // Reste aufräumen: Zonen von Spielern, die nicht mehr spielen, und Manndeckungen gegen den letzten Gegner
  for(const id in T.zone||{}) if(!v.elf.includes(id)) delete T.zone[id];
  for(const id in T.anw||{}) if(!m[id] || m[id].verein!==v.id) delete T.anw[id]; // Anweisungen behalten auch die Spieler auf der Bank
  for(const a in T.std||{}) if(!m[T.std[a]] || m[T.std[a]].verein!==v.id) delete T.std[a];
  if(r) for(const id in T.mann||{}) if(!v.elf.includes(id) || !r.G.elf.some(p=>p.id===T.mann[id])) delete T.mann[id];
  if(r && T.md && !r.G.elf.some(p=>p.id===T.md)) T.md = null;
  return fertig({v, ids:v.elf, rolle:v.rolle, ort:v.ort, T:taktikVon(v), geg:r ? {elf:r.G.elf, rolle:r.G.rolle, ort:{}, tk:null, plan:r.tk, v:r.g} : null});
}
// Freiraum eines eigenen Spielers an einem Ort, verglichen mit seinem Platz in der Grundordnung (1 = wie dort)
function freiraum(k, id, ort){
  if(!k.geg) return 1;
  const g = k.geg, o = k.gOrte || (k.gOrte = orteVon(g.elf, g.rolle, g.ort)), p = k.m[id];
  k.gBasis = k.gBasis || zonenVon(g.elf, Object.fromEntries(g.elf.map(q=>[q.id, stammplatz(g.rolle, g.ort, q)])), null, null, o.basis);
  k.gJetzt = k.gJetzt || zonenVon(g.elf, g.rolle, g.ort, g.tk, o.orte, (g.tk && g.tk.mann)||null);
  const basis = orteVon(k.elf, k.rolle, k.ort).basis[id];
  return stammplatz(k.rolle, k.ort, p)==='TW' ? 1 : raumFaktor(deckungAn(k.gJetzt, gegenueber(ort)), deckungAn(k.gBasis, gegenueber(basis)));
}
const imTor = (k, id) => stammplatz(k.rolle, k.ort, k.m[id])==='TW';
function verschieben(k, id, x, y){
  if(imTor(k, id)) return false;
  x = Math.round(begrenzt(x, 8, 92)*10)/10; y = Math.round(begrenzt(y, 9, 80)*10)/10;
  const platz = stammplatz(k.rolle, k.ort, k.m[id]), b = orteVon(k.elf, k.rolle, k.ort).basis[id];
  umbauMerken(k);
  if(Math.hypot(b[0]-x, b[1]-y)<4) delete k.ort[id]; else k.ort[id] = [x, y, platz]; // nah am Stammplatz rastet er ein
  if(k.L) k.rolle[id] = k.ort[id] ? mischung(x,y)[0][0] : platz; // im laufenden Spiel ist rolle immer der Platz, auf dem er wirklich steht
  return true;
}
function grundstellung(k, id){ umbauMerken(k); (id ? [id] : Object.keys(k.ort)).forEach(i=>{ if(!k.ort[i]) return; if(k.L) k.rolle[i] = k.ort[i][2]; delete k.ort[i]; }); }
// Zwei Spieler tauschen alles, was am Platz hängt. Manndeckungen bleiben beim Spieler
function plaetzeTauschen(k, a, b){
  umbauMerken(k);
  const i = k.ids.indexOf(a), j = k.ids.indexOf(b); [k.ids[i], k.ids[j]] = [b, a];
  [k.rolle, k.ort, k.T.zone||{}].forEach(o=>{ const x = o[a], y = o[b]; if(y===undefined) delete o[a]; else o[a] = y; if(x===undefined) delete o[b]; else o[b] = x; });
}
// Ein neuer Mann übernimmt Ort und Deckungsaufgabe
function ordnungErben(ort, T, alt, neu){
  [ort, T && T.zone, T && T.mann].forEach(o=>{ if(o && o[alt]!==undefined){ o[neu] = o[alt]; delete o[alt]; } });
}
function mannSetzen(k, id, gegner){
  const M = k.T.mann = k.T.mann||{}; umbauMerken(k);
  mdAufloesen(k);
  if(k.geg) for(const i in M) if(!k.geg.elf.some(p=>p.id===M[i]) || !k.ids.includes(i)) delete M[i]; // Reste vom letzten Gegner
  if(!gegner){ delete M[id]; return ''; }
  if(imTor(k, id)) return 'Der Torwart kann niemanden decken.';
  for(const i in M) if(M[i]===gegner) delete M[i];
  if(!M[id] && Object.keys(M).length>=BALANCE.raum.mannMax) return `Mehr als ${BALANCE.raum.mannMax} Manndeckungen gehen nicht, sonst löst sich die Ordnung auf.`;
  M[id] = gegner; return '';
}
function mdAufloesen(k){ const T = k.T; if(!T.md || !k.geg) return;
  const o = orteVon(k.geg.elf, k.geg.rolle, k.geg.ort).orte, x = deckPaare(k.elf, k.rolle, k.ort, T, k.geg.elf, o).find(p=>p[1].id===T.md); T.md = null; if(x) (T.mann = T.mann||{})[x[0].id] = x[1].id; }
function zoneSetzen(k, id, dx, dy, r){
  umbauMerken(k);
  const Z = k.T.zone = k.T.zone||{}, w = Math.hypot(dx,dy), f = w>BALANCE.raum.zoneWeg ? BALANCE.raum.zoneWeg/w : 1;
  const z = [w<2.5 ? 0 : Math.round(dx*f*10)/10, w<2.5 ? 0 : Math.round(dy*f*10)/10, r];
  if(z.some(Boolean)) Z[id] = z; else delete Z[id];
}
// Umbauten in einer Pause landen gesammelt als eine Meldung im Ticker, sobald es weitergeht
const umbauStand = (L, s, m) => ({form:formationVon(L.elf[s].map(id=>m[id]), L.rolle[s]), platz:Object.fromEntries(L.elf[s].map(id=>[id, platzName(mischungVon(m[id], L.rolle[s], ortLive(L)[s]))])), mann:{...L.tk[s].mann}, anw:JSON.parse(JSON.stringify(L.tk[s].anw||{})), zone:JSON.stringify(L.tk[s].zone||{})});
function umbauMerken(k){ if(!k.L) return; const u = k.L.umbau = k.L.umbau || [null,null]; u[k.s] = u[k.s] || umbauStand(k.L, k.s, k.m); }
function umbauMelden(S, L){
  if(!L.umbau) return;
  const m = spielerMap(S);
  L.umbau.forEach((alt,s)=>{ if(!alt) return;
    const neu = umbauStand(L, s, m), text = [];
    if(neu.form!==alt.form) L.ticker.push([L.min,'formation',s,neu.form]);
    else { const w = Object.keys(neu.platz).filter(id=>alt.platz[id] && alt.platz[id]!==neu.platz[id]).map(id=>`${m[id].name} jetzt ${neu.platz[id]}`); if(w.length) text.push('stellt um: '+w.slice(0,4).join(', ')+(w.length>4?' und weitere':'')); }
    for(const id in neu.mann) if(alt.mann[id]!==neu.mann[id]) text.push(`setzt ${m[id].name} auf ${m[neu.mann[id]].name} an`);
    if(Object.keys(alt.mann).some(id=>!neu.mann[id] && L.elf[s].includes(id))) text.push('löst eine Manndeckung auf');
    if(neu.zone!==alt.zone) text.push('ordnet die Raumdeckung neu');
    const wer = L.elf[s].filter(id=>anwText(alt.anw && alt.anw[id])!==anwText(neu.anw[id])); // neue Anweisungen
    if(alt.anw && wer.length) text.push(wer.length>3 ? 'gibt mehreren Spielern neue Anweisungen' : wer.map(id=>`gibt ${m[id].name} eine neue Anweisung (${anwText(neu.anw[id]) || 'normal spielen'})`).join(' und '));
    if(text.length) L.ticker.push([L.min,'tk',s,text.join(' und ')]); });
  delete L.umbau;
}
// Computergegner reagieren: Wer sich zu viel Platz verschafft, bekommt irgendwann einen Bewacher
function kiDecken(S, L, s, m, min){
  const b = BALANCE.raum; if(L.kiDeckt) return;
  const T = L.tk[1-s], regie = L.elf[1-s].find(id=>(anwAktiv(T, id, L.rolle[1-s][id])||{}).b==='regie');
  const aufRegie = regie && Math.random()<BALANCE.anweisung.kiChance; // ein Spielmacher zieht Bewacher an
  const frei = aufRegie ? [regie] : Object.entries(lageLive(L, m)[1-s].raum).filter(([id,f])=>f>=b.kiAb && BALANCE.gewichtAngriff[L.rolle[1-s][id]]>=0.3).sort((x,y)=>y[1]-x[1])[0]; if(!frei || (!aufRegie && Math.random()>b.kiChance)) return;
  const g = L.elf[1-s].map(id=>m[id]), er = m[frei[0]], d = besterDecker(L.elf[s].map(id=>m[id]), L.rolle[s], ortLive(L)[s], L.tk[s], orteVon(g, L.rolle[1-s], ortLive(L)[1-s]).orte[er.id]); if(!d) return;
  L.tk[s].mann = {[d.id]:er.id}; L.kiDeckt = 1;
  if(L.ticker) L.ticker.push([min,'tk',s,`reagiert und setzt ${d.name} auf ${er.name} an`]);
}
