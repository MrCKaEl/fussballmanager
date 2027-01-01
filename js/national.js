// ================= Nationalmannschaften: Nominierungen, Länderspiele, Qualifikation, EM und WM (ohne Oberfläche, in Node ladbar) =================
// S.nm = {z, pkt, q, sp, dabei, T, titel, ls}, wird bei Bedarf angelegt (nmVon), ohne neue Formatnummer. Abschaltbar über S.nmAus, dann reisen wieder alle ab BALANCE.laenderpause.ab.
//   z: nächster Termin als Saison*10 + Nummer. 0 bis 7 sind die Länderspiele aus NMTAGE, 8 ist der Sommer. pkt: Punkte der Weltrangliste je Land, nach jedem Spiel wie beim Schach
//   q: Qualifikation {saison, gr:[[sechs Länder]], sp:[[Heim, Gast, Tore, Tore, Runde]]}. Sie beginnt in einer geraden Saison mit sechs Spieltagen und endet im Herbst darauf
//   sp: Freundschaftsspiele der Saison [[Heim, Gast, Tore, Tore, Nummer]], dabei: qualifizierte Länder, ls: {Spieler: [Länderspiele, Tore]}
//   T: Turnier {art, jahr, gr, sp:[[a, b, Tore, Tore, Runde, Zusatz]], ko:[[Länder in der Reihenfolge des Turnierbaums]], runde, kader:{Land:[Spieler]}, tore:{Spieler:[Tore, Name, Land]}, sieger}. Zusatz: 1 nach Verlängerung, [x,y] Elfmeterschießen
// Kader werden nie gespeichert, außer im Turnier. nmKader nominiert aus allen Ligen des Spiels, Lücken füllen erfundene Profis, die irgendwo im Ausland spielen (nmFremd, aus festem Zufall, jedes Jahr dieselben).
const nmAn = S => !S.nmAus && !!S.welt;
const nmLand = k => NMALLE[k] || (NATIONEN[k] ? [NATIONEN[k][0], '', NATIONEN[k][3], -15] : [k, '', 'en', -15]), nmName = k => nmLand(k)[0];
const nmHeimat = S => { const k = pyramide(ligaKey(S))[0]; return NMALLE[k] ? k : 'GER'; }; // Land, in dem gerade gespielt wird
const nmZeit = (saison, i) => samstag(saison, LAENDERPAUSEN[NMTAGE[i][0]].slice(0,2)) + NMTAGE[i][1]*TAG;
const nmTurnierArt = saison => (saison+1)%2 ? '' : (saison+1)%4 ? 'wm' : 'em'; // Turnier im Sommer nach dieser Saison
const nmTurnierName = T => `${NMTURNIER[T.art].kurz} ${T.jahr}`;
const nmErg = x => `${x[2]}:${x[3]}${Array.isArray(x[5]) ? ` (${x[5][0]}:${x[5][1]} i. E.)` : x[5] ? ' n. V.' : ''}`;
const nmSieger = x => x[2]-x[3] || (Array.isArray(x[5]) ? x[5][0]-x[5][1] : 0);

// ----- Wer spielen darf: Zeilen {id, vor, name, nat, pos, alt, st, form, v}, v ist der Verein, leer bei erfundenen Profis im Ausland -----
let nmMerk = {};
function nmMarke(S){ const k = `${S.saison}|${S.spieltag}|${S.spieler.length}`; if(nmMerk.S!==S || nmMerk.k!==k) nmMerk = {S, k, kader:{}}; return nmMerk; } // gilt nur innerhalb eines Spieltags
function nmBasis(S){ const M = nmMarke(S); return M.basis===undefined ? M.basis = ligaKraft(S)-starkMitte(ligaKey(S)) : M.basis; }
function nmPool(S){
  const M = nmMarke(S); if(M.pool) return M.pool; const P = M.pool = {}, zu = r => (P[r.nat] = P[r.nat]||[]).push(r);
  S.spieler.forEach(p=>zu({id:p.id, vor:p.vorname, name:p.name, nat:p.nat, pos:p.pos, alt:p.alter, st:p.staerke, form:p.form||0, v:p.verein, weg:p.verl>0 || !!p.ende}));
  S.welt.ligen.forEach(L=>L.sp.forEach(z=>zu({id:'p'+z[AZ.id], vor:z[AZ.vor], name:z[AZ.name], nat:z[AZ.nat], pos:z[AZ.pos], alt:z[AZ.alt], st:z[AZ.st], form:0, v:'a'+z[AZ.v]})));
  return P;
}
// Erfundene Profis: je Platz im Kader und für zwei weitere je Position eine Laufbahn von zwölf Jahren, danach kommt der Nächste. Nummern ab 9 Milliarden, damit sie nie einem echten Spieler gehören
function nmFremd(S, nat){
  const nr = NMLISTE.indexOf(nat), [, , pool, niv] = nmLand(nat), [vor, nach] = (NAMEN[nat]||NAMEN[pool]).split('|').map(x=>x.split(' ')), l = []; let slot = 0;
  [0,2].forEach(mehr=>NMPLATZ.forEach(([pos, n])=>{ for(let i=mehr ? n : 0;i<n+mehr;i++){ const s = slot++, r0 = festerWurf(nr*100+s), von = Math.floor(r0()*12), zeit = S.saison+von, gen = Math.floor(zeit/12), jahr = zeit%12, nummer = 9e9+nr*1e6+s*1e4+gen, r = festerWurf(nummer%4e9);
    for(let k=0;k<3;k++) r();
    const alt = 21+jahr, st = Math.round(begrenzt(nmBasis(S)+niv + 2-i*2.6 + (r()+r()-1)*3.5 - (jahr<3 ? (3-jahr)*1.3 : jahr>9 ? (jahr-9)*1.2 : 0), 25, 94));
    l.push({id:'p'+nummer, vor:vor[Math.floor(r()*vor.length)], name:nach[Math.floor(r()*nach.length)], nat, pos:pos[s%pos.length], alt, st, form:0, v:'', fremd:jahr}); } })); // erst der Stamm, dann je Position zwei zur Auswahl
  return l;
}
const nmStand = (S, r) => r.fremd!==undefined ? [Math.round(r.fremd*5.5), Math.round(r.fremd*5.5*BALANCE.torGewicht[r.pos]*BALANCE.national.toreJe)] : (S.nm && S.nm.ls[r.id]) || [0,0];
// Der Kader eines Landes. w: Länderspielpause, jeder Nationaltrainer hat dabei ein wenig seinen eigenen Kopf
function nmKader(S, nat, w = S.nm ? Math.floor(S.nm.z/10)*4+(S.nm.z%10<8 ? NMTAGE[S.nm.z%10][0] : 3) : 0){
  const M = nmMarke(S), k = nat+w; if(M.kader[k]) return M.kader[k];
  const B = BALANCE.national, alle = (nmPool(S)[nat]||[]).filter(r=>!r.weg).concat(nmFremd(S, nat)), wert = r => r.st + r.form*B.form + Math.min(B.treue, nmStand(S,r)[0]*0.05) + (festerWurf(+r.id.slice(1)%4e9 + w*7919)()-0.5)*B.laune;
  const rang = NMPLATZ.map(([pos], g)=>alle.filter(r=>pos.includes(r.pos)).map(r=>[wert(r), {...r, g}]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])), nt = ntVon(S, nat);
  if(!nt || !nt.kader) return M.kader[k] = rang.flatMap((l,g)=>l.slice(0,NMPLATZ[g][1]));
  const flach = rang.flat(), K = nt.kader.map(id=>flach.find(r=>r.id===id)).filter(Boolean); // selbst nominiert. Wer ausfällt, wird auf seiner Position ersetzt
  rang.forEach((l,g)=>{ for(const r of l){ if(K.length>=26 || K.filter(x=>x.g===g).length>=NMPLATZ[g][1]) break; if(!K.some(x=>x.id===r.id)) K.push(r); } });
  for(const r of flach) if(K.length<26 && !K.some(x=>x.id===r.id)) K.push(r);
  return M.kader[k] = K;
}
const nmKraft = (S, nat, K = nmKader(S, nat)) => besteVierzehn(K.map(r=>r.st));
function nmElf(K){
  const elf = NMPLATZ.flatMap(([, , n], g)=>K.filter(r=>r.g===g).map(r=>[r.st+gauss()*BALANCE.national.rotation, r]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1]));
  return elf.concat(K.filter(r=>!elf.includes(r) && r.pos!=='TW').sort((a,b)=>b.st-a.st).slice(0, 11-elf.length)); // eigenwillige Kader haben nicht auf jeder Position jemanden
}

// ----- Ein Länderspiel -----
// art: 'f' Freundschaft, 'q' Qualifikation, 't' Turnier auf neutralem Platz, 'k' dasselbe mit Entscheidung. KA, KB: Kader. merk: sammelt Einsätze für die Meldungen
function nmSpiel(S, a, b, art, KA, KB, merk){
  const N = S.nm, B = BALANCE.national, A = BALANCE.ausland, frei = art==='t' || art==='k', f = Math.exp((nmKraft(S,a,KA)-nmKraft(S,b,KB))*B.kraft/2), heim = frei ? 1 : A.heim;
  const tore = n => [Math.min(9, poisson(A.tore*heim*f*n)), Math.min(9, poisson(A.tore/heim/f*n))], x = [a, b, ...tore(1)]; let zus;
  if(art==='k' && x[2]===x[3]){ const [c,d] = tore(1/3); x[2] += c; x[3] += d; zus = 1; if(c===d){ const e = wahl([[4,2],[4,3],[5,3],[5,4],[3,1],[6,5]]); zus = Math.random()<0.5 ? e : [e[1],e[0]]; } }
  const seiten = [[KA,x[2]],[KB,x[3]]].map(([K,n])=>{ const elf = nmElf(K), bank = mischen(K.filter(r=>!elf.includes(r) && r.pos!=='TW')).slice(0,B.wechsel), da = elf.concat(bank), tore = [];
    const schuss = da.map(r=>[r, BALANCE.torGewicht[r.pos]*Math.pow(1.08, r.st-70)*(bank.includes(r) ? 0.35 : 1)]).filter(y=>y[1]>0); for(let i=0;i<n && schuss.length;i++) if(Math.random()>=B.eigentor) tore.push(gewichtet(schuss)); return [da, tore]; });
  return nmBuchen(S, a, b, art, x, zus, seiten, merk);
}
// Ergebnis eintragen: Länderspiele, Tore, Weltrangliste. seiten: je Mannschaft [wer gespielt hat, wer die Tore schoss], Zeilen aus dem Kader
function nmBuchen(S, a, b, art, x, zus, seiten, merk){
  const N = S.nm, B = BALANCE.national, frei = art==='t' || art==='k';
  [a,b].forEach((nat,s)=>{ const [da, tore] = seiten[s];
    da.forEach(r=>{ if(r.fremd===undefined){ const l = N.ls[r.id] = N.ls[r.id]||[0,0]; l[0]++; if(merk){ const m = merk[r.id] = merk[r.id]||{nat, sp:0, tore:0, neu:l[0]===1}; m.sp++; } } });
    tore.forEach(r=>{ if(r.fremd===undefined){ N.ls[r.id][1]++; if(merk && merk[r.id]) merk[r.id].tore++; }
      if(frei && N.T){ const t = N.T.tore[r.id] = N.T.tore[r.id]||[0, `${r.vor} ${r.name}`, nat]; t[0]++; } }); });
  const d = Math.sign(x[2]-x[3] || (Array.isArray(zus) ? (zus[0]-zus[1])*0.5 : 0)), erw = 1/(1+Math.pow(10, -(N.pkt[a]-N.pkt[b]+(frei ? 0 : 60))/400)), dp = Math.round(B.punkte[art]*((Array.isArray(zus) ? 0.5+d*0.1 : (d+1)/2)-erw)*(1+Math.max(0, Math.abs(x[2]-x[3])-1)*0.25));
  N.pkt[a] += dp; N.pkt[b] -= dp; return [x, zus];
}

// ----- Tabellen -----
function nmTabelle(S, gr, spiele){
  const T = Object.fromEntries(gr.map(id=>[id, {id, sp:0, s:0, u:0, n:0, tp:0, tm:0, pkt:0}]));
  spiele.forEach(([a,b,x,y])=>{ if(!T[a] || !T[b]) return; [[T[a],x,y],[T[b],y,x]].forEach(([r,p,m])=>{ r.sp++; r.tp += p; r.tm += m; if(p>m){ r.s++; r.pkt += 3; } else if(p===m){ r.u++; r.pkt++; } else r.n++; }); });
  return Object.values(T).sort(nmBesser(S));
}
const nmBesser = S => (a,b) => b.pkt-a.pkt || (b.tp-b.tm)-(a.tp-a.tm) || b.tp-a.tp || S.nm.pkt[b.id]-S.nm.pkt[a.id];
const nmRangliste = S => NMLISTE.slice().sort((a,b)=>S.nm.pkt[b]-S.nm.pkt[a]);
const nmRang = (S, nat) => nmRangliste(S).indexOf(nat)+1;
const nmTopf = (S, l, n) => { const r = l.slice().sort((a,b)=>S.nm.pkt[b]-S.nm.pkt[a]), t = []; while(r.length) t.push(mischen(r.splice(0,n))); return t; };
// Gruppen aus Töpfen. Bei der WM höchstens zwei Europäer je Gruppe und sonst möglichst keine zwei vom selben Kontinent
function nmGruppen(S, l, n, streng){
  const gr = Array.from({length:n}, ()=>[]), kont = k => Object.keys(NMLAND).find(x=>NMLAND[x][k]);
  nmTopf(S, l, n).forEach(topf=>topf.forEach(k=>{ const g = Math.min(...gr.map(x=>x.length)), frei = gr.filter(x=>x.length===g), voll = x => streng ? x.filter(y=>kont(y)===kont(k)).length/(kont(k)==='uefa' ? 2 : 1) : 0; wahl(frei.filter(x=>voll(x)===Math.min(...frei.map(voll)))).push(k); }));
  return gr;
}
function nmPaarungen(gr, r){ // Kreismethode, Rückrunde mit getauschtem Heimrecht
  const n = gr.length, t = r%(n-1), rot = gr.slice(1), l = [gr[0], ...rot.slice(t), ...rot.slice(0,t)], aus = [];
  for(let i=0;i<n/2;i++){ let p = [l[i], l[n-1-i]]; if((i ? i%2 : t%2) !== (r>=n-1 ? 1 : 0)) p.reverse(); aus.push(p); }
  return aus;
}

// ----- Ablauf: Termin für Termin -----
function nmStart(S){
  S.nm = {z:(S.saison-S.saison%2)*10, pkt:{}, q:null, sp:[], dabei:null, T:null, titel:[], ls:{}};
  NMLISTE.forEach(k=>{ const K = nmKader(S, k); S.nm.pkt[k] = Math.round(1500+(nmKraft(S,k,K)-nmBasis(S))*BALANCE.national.startPunkte); // wer schon länger dabei ist, hat eine Vorgeschichte
    K.forEach(r=>{ if(r.fremd!==undefined || r.alt<22) return; const n = Math.round((r.alt-20.5)*zufall(1.5,7)); S.nm.ls[r.id] = [n, Math.round(n*BALANCE.torGewicht[r.pos]*BALANCE.national.toreJe*zufall(0.5,1.2))]; }); });
  nmMerk = {};
}
// Legt an, was fehlt, und holt Vergangenes nach. Liefert die Einsätze der nachgeholten Spiele
function nmVon(S){ if(!S.nm){ nmStart(S); nmBis(S); } return S.nm; }
const nmFaellig = S => { const s = Math.floor(S.nm.z/10), i = S.nm.z%10; return s<S.saison || (s===S.saison && i<8 && (S.spieltag>SPIELTAGE || nmZeit(s,i)<+datumVon(S,S.spieltag))); };
function nmBis(S, merk, sofort){ // sofort: Spiele eines Managers übernimmt der Co-Trainer
  if(Math.floor(S.nm.z/10)<S.saison-3){ S.nm.z = (S.saison-S.saison%2)*10; S.nm.q = S.nm.dabei = S.nm.T = null; } // war jahrelang abgeschaltet
  while(nmFaellig(S)){ if((S.nm.offen||[]).length){ if(!sofort) break; ntRechnen(S, merk); continue; } nmTermin(S, merk, sofort); } // ein Spiel mit Nationaltrainer hält den Ablauf an, bis es gespielt ist
  if(sofort) ntRechnen(S, merk);
}
function nmTermin(S, merk, sofort){
  const N = S.nm, s = Math.floor(N.z/10), i = N.z%10, grad = s%2===0;
  if(i===8){ if(nmTurnierArt(s)){ if(!N.T || N.T.saison!==s) nmTurnierStart(S, s); while(!N.T.sieger) nmTurnierRunde(S, merk, true); } N.z = (s+1)*10; return; }
  if(i===0){ N.sp = []; if(grad){ N.q = {saison:s, gr:nmGruppen(S, NMEUROPA, 9), sp:[]}; N.dabei = null; ntZiele(S); } }
  if(!N.q) N.q = {saison:s-1, gr:nmGruppen(S, NMEUROPA, 9), sp:[]};
  const r = grad ? i-2 : i+6, quali = r>=0 && r<10, frei = mischen(quali ? NMLISTE.filter(k=>!NMEUROPA.includes(k)) : NMLISTE);
  if(quali) N.q.gr.forEach(gr=>nmPaarungen(gr, r).forEach(([a,b])=>{ if(!sofort && ntOffen(S, a, b, 'q', r, i)) return; const [x] = nmSpiel(S, a, b, 'q', nmKader(S,a), nmKader(S,b), merk); N.q.sp.push([...x, r]); }));
  while(frei.length>1){ const a = frei.pop(), b = frei.pop(); if(!sofort && ntOffen(S, a, b, 'f', i, i)) continue; const [x] = nmSpiel(S, a, b, 'f', nmKader(S,a), nmKader(S,b), merk); N.sp.push([...x, i]); }
  if(r===9 && !(N.offen||[]).length) nmQualifiziert(S, s);
  N.z++;
}
function nmQualiTabellen(S){ return S.nm.q.gr.map(gr=>nmTabelle(S, gr, S.nm.q.sp)); }
// EM: Erste, Zweite und die sechs besten Dritten. WM: Erste und die sieben besten Zweiten, dazu die anderen Kontinente
function nmQualifiziert(S, s){
  const art = nmTurnierArt(s), T = nmQualiTabellen(S), besten = (i, n) => T.map(t=>t[i]).sort(nmBesser(S)).slice(0,n).map(r=>r.id), l = art==='em' ? [...besten(0,9), ...besten(1,9), ...besten(2,6)] : [...besten(0,9), ...besten(1,7)];
  if(art==='wm') Object.keys(NMWM).filter(k=>k!=='uefa').forEach(k=>l.push(...Object.keys(NMLAND[k]).map(x=>[S.nm.pkt[x]+gauss()*BALANCE.national.fern, x]).sort((a,b)=>b[0]-a[0]).slice(0,NMWM[k]).map(x=>x[1])));
  S.nm.dabei = l; ntQuali(S, s, T); // Folgen für die Nationaltrainer, js/nationaltrainer.js
}

// ----- Turnier im Sommer -----
function nmTurnierStart(S, s){
  const N = S.nm, art = nmTurnierArt(s); if(!N.dabei) nmQualifiziert(S, s);
  N.T = {art, saison:s, jahr:s+1, gr:nmGruppen(S, N.dabei, NMTURNIER[art].gruppen, art==='wm'), sp:[], ko:[], runde:0, kader:{}, tore:{}, sieger:null};
  N.dabei.forEach(k=>{ N.T.kader[k] = nmKader(S, k, s*4+3).map(r=>r.id); }); ntTurnierZiel(S, N.T); return N.T;
}
// Die nominierten Spieler mit ihren heutigen Werten. Wer inzwischen verschwunden ist, fehlt
function nmTurnierKader(S, nat){
  const M = nmMarke(S), k = 'T'+nat; if(M.kader[k]) return M.kader[k]; const ids = S.nm.T.kader[nat], da = new Map((nmPool(S)[nat]||[]).concat(nmFremd(S, nat)).map(r=>[r.id, r]));
  return M.kader[k] = ids.map(id=>da.get(id)).filter(Boolean).map(r=>({...r, g:NMPLATZ.findIndex(([pos])=>pos.includes(r.pos))}));
}
const nmRundeName = (T, r) => r<3 ? `${r+1}. Gruppenspieltag` : NMTURNIER[T.art].runden[r-3];
const nmGruppenTab = (S, T = S.nm.T) => T.gr.map(gr=>nmTabelle(S, gr, T.sp.filter(x=>x[4]<3)));
const nmFolge = n => { let l = [1]; while(l.length<n){ const m = l.length*2+1; l = l.flatMap(x=>[x, m-x]); } return l; }; // Setzliste im Turnierbaum: Der Beste trifft zuletzt auf den Zweitbesten
function nmTurnierRunde(S, merk, sofort){
  if((S.nm.offen||[]).length){ ntRechnen(S, merk); return; } // die Runde läuft schon, es fehlen nur die Spiele der Nationaltrainer
  const N = S.nm, T = N.T, X = NMTURNIER[T.art], r = T.runde, K = k => nmTurnierKader(S, k), spiel = (a, b, art) => { if(!sofort && ntOffen(S, a, b, art, r)) return; const [x, zus] = nmSpiel(S, a, b, art, K(a), K(b), merk); T.sp.push([...x, r, ...(zus ? [zus] : [])]); return T.sp.at(-1); };
  if(r<3) T.gr.forEach(gr=>nmPaarungen(gr, r).forEach(([a,b])=>spiel(a, b, 't')));
  else { const l = T.ko[r-3]; for(let i=0;i<l.length;i+=2) spiel(l[i], l[i+1], 'k'); }
  if(!(N.offen||[]).length) nmRundeSchluss(S);
}
function nmRundeSchluss(S){
  const N = S.nm, T = N.T, X = NMTURNIER[T.art], r = T.runde;
  if(r>2){ const l = T.ko[r-3], weiter = []; for(let i=0;i<l.length;i+=2){ const x = T.sp.find(y=>y[4]===r && y[0]===l[i] && y[1]===l[i+1]); weiter.push(nmSieger(x)>0 ? x[0] : x[1]); } T.ko.push(weiter); }
  T.runde++;
  if(T.runde===3){ // K.-o.-Runde auslosen: nach der Gruppenphase gesetzt, in der ersten Runde kein Wiedersehen aus der Gruppe
    const G = nmGruppenTab(S, T), b = nmBesser(S), l = [...G.map(t=>t[0]).sort(b), ...G.map(t=>t[1]).sort(b), ...G.map(t=>t[2]).sort(b).slice(0, X.dritte)].map(x=>x.id), n = l.length, gr = k => T.gr.findIndex(g=>g.includes(k));
    for(let i=0;i<n/2;i++) if(gr(l[i])===gr(l[n-1-i])){ const j = Array.from({length:n/2}, (_,y)=>n/2+y).find(y=>gr(l[y])!==gr(l[i]) && gr(l[n-1-i])!==gr(l[n-1-y])); if(j) [l[j], l[n-1-i]] = [l[n-1-i], l[j]]; }
    T.ko = [nmFolge(n).map(x=>l[x-1])]; }
  const k = T.ko.at(-1); if(k && k.length===1){ T.sieger = k[0]; const f = T.sp.at(-1), tor = Object.values(T.tore).sort((a,b)=>b[0]-a[0])[0]; N.titel.push({j:T.jahr, art:T.art, s:T.sieger, f:f[0]===T.sieger ? f[1] : f[0], e:nmErg(f[0]===T.sieger ? f : [f[1],f[0],f[3],f[2],f[4],Array.isArray(f[5]) ? [f[5][1],f[5][0]] : f[5]]), ...(tor ? {tor} : {})}); ntTurnier(S, T); }
}
// Wie weit ein Land im Turnier gekommen ist. tief: 0 nicht dabei, 1 Gruppe, dann je Runde eins mehr, der Titel zählt noch eine
function nmTief(T, nat){ if(!T || !T.kader[nat]) return 0; const n = T.ko.filter(l=>l.includes(nat)).length; return 1+n; }
function nmWeg(T, nat){
  const t = nmTief(T, nat); if(!t) return 'nicht dabei'; if(T.sieger===nat) return T.art==='em' ? 'Europameister' : 'Weltmeister';
  const raus = T.runde>=3 && !T.ko.at(-1).includes(nat), R = NMTURNIER[T.art].runden; return t===1 ? (raus ? 'Aus in der Gruppe' : 'in der Gruppenphase') : `${raus ? 'Aus im' : 'im'} ${R[t-2]}`;
}

// ----- Im Ablauf der Saison -----
// Nach jedem Spieltag aus freieTage: spielt die Länderspiele bis zum nächsten Spieltag. Liefert {Spieler: {nat, sp, tore, neu}} oder null, wenn abgeschaltet
function nmTag(S){
  if(!nmAn(S) || !S.nm) return null; const merk = {};
  const N = S.nm, vor = N.z, hatte = N.dabei, q = N.q, alt = q ? q.sp.length : 0; nmBis(S, merk); if(N.z===vor) return merk; ntNeues(S); if((N.offen||[]).length){ ntReisende(S, merk); return merk; }
  const h = nmHeimat(S), meine = [...N.q.sp.slice(N.q===q ? alt : 0), ...N.sp.filter(x=>x[4]>=vor%10)].filter(x=>x[0]===h || x[1]===h), zeilen = meine.map(x=>x[0]===h ? `${x[2]}:${x[3]} gegen ${nmName(x[1])}` : `${x[3]}:${x[2]} ${nmIn(x[0])}`);
  let text = zeilen.length ? `${nmName(h)} spielt ${zeilen.length>1 ? zeilen.slice(0,-1).join(', ')+' und '+zeilen.at(-1) : zeilen[0]}.` : '';
  if(N.dabei && N.dabei!==hatte){ const art = nmTurnierArt(Math.floor(vor/10)), T = nmQualiTabellen(S).find(t=>t.some(r=>r.id===h)), p = T.findIndex(r=>r.id===h)+1; text += N.dabei.includes(h) ? ` Als ${['Gruppenerster','Gruppenzweiter','Gruppendritter'][p-1]} ist ${nmName(h)} bei der ${NMTURNIER[art].kurz} dabei.` : ` Als Gruppen${['erster','zweiter','dritter','vierter','fünfter','letzter'][p-1]} ist ${nmName(h)} bei der ${NMTURNIER[art].kurz} nur Zuschauer. Der Verband dankt für das Verständnis, das keiner hat.`; }
  if(text) S.manager.forEach(m=>nachrichtAn(S, m.verein, text, 'national'));
  return merk;
}
const nmIn = k => ({FAR:'auf den Färöern', IRN:'im Iran', IRQ:'im Irak', OMA:'im Oman', CUW:'auf Curaçao', MLT:'auf Malta', CYP:'auf Zypern'})[k] || `in ${({SUI:'der Schweiz', TUR:'der Türkei', NED:'den Niederlanden', SVK:'der Slowakei', UKR:'der Ukraine', CIV:'der Elfenbeinküste', COD:'der DR Kongo', USA:'den USA', VAE:'den Emiraten'})[k] || nmName(k)}`;
const nmVonwo = k => nmIn(k).replace(/^(in|im|auf den|auf) /, (x,a) => ({in:'aus ', im:'aus dem ', 'auf den':'von den ', auf:'aus '})[a]);
// Satz über die eigenen Nationalspieler: [[Spieler, Einsätze]]
function nmReiseText(l){
  if(!l.length) return 'Kein Nationaltrainer hat angerufen, alle haben sich erholt. Zeugwart Pahl hat zur Sicherheit neben dem Telefon gewartet.';
  const t = l.map(([p,m])=>`${p.vorname} ${p.name} (${nmName(m.nat)}${m.sp ? `, ${m.sp===1 ? 'ein Spiel' : m.sp+' Spiele'}` : ''}${m.tore ? `, ${m.tore===1 ? 'ein Tor' : m.tore+' Tore'}` : ''})`), neu = l.filter(([,m])=>m.neu).map(([p])=>p.name);
  return `${t.length>1 ? t.slice(0,-1).join(', ')+' und '+t.at(-1) : t[0]} ${t.length===1 ? 'war' : 'waren'} bei der Nationalmannschaft. Der Rest hat sich erholt.${neu.length ? ` Zum ersten Mal dabei: ${neu.join(', ')}. Das Trikot hängt schon gerahmt bei den Eltern.` : ''}`;
}
// Sommer: Ist ein Turnier offen? Bis zum Saisonwechsel lässt es sich Runde für Runde verfolgen
function nmSommerTurnier(S){ if(!nmAn(S) || !sommerOffen(S) || !nmTurnierArt(S.saison)) return null; const N = nmVon(S); nmBis(S); return N.T && N.T.saison===S.saison ? N.T : N.z===S.saison*10+8 ? nmTurnierStart(S, S.saison) : null; }
// Zu Beginn von neueSaison, solange Alter und Stärke noch gelten: was vom Turnier fehlt, und was es für die Vereine bedeutet
function nmSommer(S){
  if(!nmAn(S)) return null; const N = nmVon(S); ntRechnen(S); while(N.z<(S.saison+1)*10) nmTermin(S, null, true); const T = N.T, aus = {}; if(!T || T.saison!==S.saison) return aus;
  const B = BALANCE.national; S.manager.forEach(m=>{ const l = spielerVon(S, m.verein).filter(p=>(T.kader[p.nat]||[]).includes(p.id)).map(p=>({p, tief:nmTief(T, p.nat), t:(T.tore[p.id]||[0])[0], titel:T.sieger===p.nat}));
    aus[m.verein] = {l, geld:l.reduce((a,x)=>a+B.abstellung*(2+x.tief), 0), T}; });
  return aus;
}
// Nach dem Saisonwechsel: Geld, müde Beine, Laune. Liefert die Zeilen für den Bericht
function nmSommerBericht(S, vid, aus){
  const x = aus && aus[vid], N = S.nm, B = BALANCE.national; if(!x) return []; const T = x.T, t = N.titel.at(-1), h = nmHeimat(S), X = NMTURNIER[T.art];
  const z = [`${nmName(T.sieger)} ist ${T.art==='em' ? 'Europameister' : 'Weltmeister'}, das Finale gegen ${nmName(t.f)} endete ${t.e}.${T.sieger===h ? ' Das ganze Land hat frei, nur der Platzwart nicht.' : T.kader[h] ? ` ${nmName(h)}: ${nmWeg(T, h)}.` : ''}${t.tor ? ` Bester Torschütze: ${t.tor[1]} (${nmName(t.tor[2])}) mit ${t.tor[0]} Toren.` : ''}`];
  x.l.forEach(({p, tief, t:tore, titel})=>{ const q = S.spieler.find(y=>y.id===p.id && y.verein===vid); z.push(`${p.vorname} ${p.name}, ${nmName(p.nat)}: ${nmWeg(T, p.nat)}${tore ? `, ${tore===1 ? 'ein Tor' : tore+' Tore'}` : ''}.`); if(!q) return;
    if(tief>=4) q.frische = Math.min(q.frische, 100-B.sommerMuede*(tief-3)); if(titel) q.moral = 3; else if(tief===1 && Math.random()<B.frust) q.moral = Math.max(-3, q.moral-1); });
  if(x.geld){ vereinVon(S, vid).konto += x.geld; S.buchungen.push({t:1, text:`Abstellungsprämie ${X.kurz} ${T.jahr} (${x.l.length} Spieler)`, betrag:x.geld, k:'Abstellung'}); z.push(`Für ${x.l.length===1 ? 'den abgestellten Spieler' : `${x.l.length} abgestellte Spieler`} überweist der Verband ${x.geld.toLocaleString('de-DE')} €.`); }
  return z;
}
// Nach dem Saisonwechsel: Spieler vergessen, die es nicht mehr gibt, und den Turnierkader wegwerfen
function nmAufraeumen(S){ if(!S.nm) return; nmMerk = {}; const da = new Set(Object.values(nmPool(S)).flat().map(r=>r.id)); for(const id in S.nm.ls) if(!da.has(id)) delete S.nm.ls[id]; if(S.nm.T){ for(const k in S.nm.T.kader) S.nm.T.kader[k] = 1; } }
