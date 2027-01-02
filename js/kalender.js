// ================= Kalender: an welchem Tag ein Spieltag liegt, Länderspielpausen, Winterpause, englische Wochen (ohne Oberfläche) =================
// Vorbild sind die Rahmenterminkalender 2026/27. kalenderBauen verteilt die Spieltage einer Saison auf die freien Samstage. Fehlen Samstage, kommen englische Wochen am Mittwoch dazu.
// Daraus folgt WINTER, der letzte Spieltag des Kalenderjahres. Das ist meistens nicht der letzte der Hinrunde (HINRUNDE, gleich Zahl der Gegner).
// WINTERTAGE: Tage zwischen diesem und dem nächsten Spieltag. Ab PAUSEAB gibt es eine Winterpause mit Planung (js/winter.js), darunter nur freie Tage.
// Saisons, die vor dem 31.12.2026 begonnen haben, laufen notfalls mit den alten Terminen zu Ende (S.kalAlt, kalUmstellen).
// ab: erster Samstag frühestens an diesem Tag, wm: nach einem WM-Sommer. wochen: Samstage bis zum letzten Spieltag. winter: [letzter Tag vorher, erster Tag danach].
// frei: Samstage ohne Liga wegen des Pokals. mitte: So liegen die englischen Wochen am liebsten. Alle Daten [Monat ab 0, Tag]
const KALENDER = {
 GER:{ab:[7,20], wm:[7,28], wochen:39, winter:[[11,21],[0,8]], frei:[], mitte:[[0,13],[2,3],[11,16]]},
 GE2:{ab:[6,30], wm:[7,7], wochen:42, winter:[[11,21],[0,15]], frei:['pokal'], mitte:[[2,3],[8,16]]},
 GE3:{ab:[6,30], wm:[7,7], wochen:42, winter:[[11,21],[0,15]], frei:['pokal'], mitte:[[8,16],[9,14],[2,3],[3,28],[2,17]]},
 ENG:{ab:[7,14], wm:[7,21], wochen:41, frei:[[0,9],[1,13],[3,3],[3,24]], mitte:[[11,2],[11,30],[0,6],[1,10],[2,3]]},
 EN2:{ab:[7,7], wm:[7,7], wochen:40, frei:[], mitte:[[7,19],[8,16],[9,21],[10,4],[10,25],[11,9],[11,30],[0,20],[1,17],[2,10]]},
 ESP:{ab:[7,14], wm:[7,14], wochen:42, winter:[[11,22],[0,1]], frei:[[3,24]], mitte:[[8,16],[3,21]]},
 ES2:{ab:[7,14], wm:[7,14], wochen:43, winter:[[11,22],[0,1]], frei:[], mitte:[[8,16],[10,4],[0,20],[3,7]]},
 ITA:{ab:[7,19], wm:[7,21], wochen:41, winter:[[11,22],[0,1]], frei:[], mitte:[[9,28],[0,6]]},
 IT2:{ab:[7,19], wm:[7,21], wochen:41, winter:[[11,22],[0,1]], frei:[], mitte:[[9,28],[0,6]]},
 FRA:{ab:[7,15], wm:[7,21], wochen:41, winter:[[11,14],[0,1]], frei:[[0,9]], mitte:[]},
 FR2:{ab:[7,7], wm:[7,7], wochen:42, winter:[[11,14],[0,1]], frei:[[0,9]], mitte:[]}};
// Länderspielpausen wie seit 2026: im Herbst zwei Wochenenden am Stück, dazu eines im November und eines im März. [Monat, Tag, Samstage]
const LAENDERPAUSEN = [[8,24,2],[10,10,1],[2,24,1]];
const TAG = 864e5, WOCHE = 7*TAG, PAUSEAB = 20;
let WINTER = 17, WINTERTAGE = 41;

function samstagAb(y, m, d){ const x = new Date(Date.UTC(y, m, d)); while(x.getUTCDay()!==6) x.setUTCDate(x.getUTCDate()+1); return x; }
const samstag = (saison, [m, d]) => +samstagAb(saison+(m<6 ? 1 : 0), m, d);
const mittwochBei = (saison, wann) => samstag(saison, wann)-3*TAG; // der Mittwoch der Woche, in die der Tag fällt
const kalMerk = {};
// Liefert {tage: Datum je Spieltag ab 0, winter: letzter Spieltag des Jahres, frei: {Spieltag: Samstage ohne Liga davor}, laender: {Spieltag: davon wegen Länderspielen}}
function kalenderBauen(saison, liga, n){
  const key = `${saison}|${liga}|${n}`; if(kalMerk[key]) return kalMerk[key];
  const K = KALENDER[liga]||KALENDER.GER, wm = saison%4===2, start = samstag(saison, wm ? K.wm : K.ab), pokal = samstag(saison, wm ? KALENDER.GER.wm : KALENDER.GER.ab)-WOCHE;
  const lsp = new Set(LAENDERPAUSEN.flatMap(([m,d,z])=>Array.from({length:z}, (_,i)=>samstag(saison, [m,d])+i*WOCHE))), frei = new Set(K.frei.map(x=>x==='pokal' ? pokal : samstag(saison, x)));
  const [von, bis] = K.winter ? [Date.UTC(saison, ...K.winter[0]), Date.UTC(saison+1, ...K.winter[1])] : [0,0], zu = d => lsp.has(d) || frei.has(d) || d>von && d<bis;
  let sa = Array.from({length:K.wochen}, (_,i)=>start+i*WOCHE).filter(d=>!zu(d)).slice(0, n);
  const da = new Set(sa), mi = [], geht = d => da.has(d-4*TAG) && da.has(d+3*TAG) && !mi.includes(d);
  for(const x of K.mitte){ const d = mittwochBei(saison, x); if(sa.length+mi.length<n && geht(d)) mi.push(d); }
  const euro = new Set(EURO_WANN.map(x=>mittwochBei(saison, x)));
  for(const streng of [true,false]) while(sa.length+mi.length<n){ // noch mehr englische Wochen: möglichst weit weg von den anderen, erst einmal außerhalb der Europawochen
    const l = sa.map(d=>d+4*TAG).filter(d=>geht(d) && !(streng && euro.has(d))).map(d=>[Math.min(d-sa[0], sa.at(-1)-d, ...mi.map(x=>Math.abs(x-d))), d]).sort((a,b)=>b[0]-a[0]); if(!l.length) break; mi.push(l[0][1]); }
  for(let d = start+K.wochen*WOCHE; sa.length+mi.length<n; d += WOCHE) sa.push(d);
  const tage = [...sa, ...mi].sort((a,b)=>a-b), jahr = Date.UTC(saison+1,0,1), k = {tage, winter:Math.max(1, tage.filter(d=>d<jahr).length), frei:{}, laender:{}};
  tage.forEach((d,i)=>{ if(!i) return; const w = Math.ceil((d-tage[i-1])/WOCHE)-1; if(w>0){ k.frei[i+1] = w; const l = [...lsp].filter(x=>x>tage[i-1] && x<d).length; if(l) k.laender[i+1] = l; } });
  return kalMerk[key] = k;
}
const mitPause = () => WINTERTAGE>=PAUSEAB, zumWinter = () => mitPause() ? 'zur Winterpause' : 'zum Jahreswechsel'; // England spielt durch, Spanien und Italien pausieren meist nur kurz
const altKalender = S => !!S.kalAlt && S.kalAlt===S.saison;
const kalenderVon = S => { const k = ligaKey(S); return kalenderBauen(S.saison, k, S.vereine ? SPIELTAGE : 2*(GROESSE[k]-1)); };
function datumVon(S, t){ if(altKalender(S)) return datumAlt(S, t); const T = kalenderVon(S).tage; return new Date(T[begrenzt(t, 1, T.length)-1]); }
const englischeWoche = (S, t) => datumVon(S,t).getUTCDay()!==6; // dieser Spieltag liegt an einem Mittwoch
// Datum eines Trainingstags vor Spieltag t. tag wie in js/termine.js: −1 Sonntag, 0 Montag bis 4 Freitag, 5 Spieltag.
// Eine Trainingswoche hat immer fünf Trainingstage. In englischen Wochen liegen weniger Tage zwischen den Spielen, dann fallen mehrere davon auf denselben Tag
function tagDatum(S, t, tag){
  const d = datumVon(S,t), n = t>1 ? Math.round((d-datumVon(S,t-1))/TAG) : 7;
  return new Date(+d - (tag>=5 ? 0 : n>=7 ? 5-tag : n-1-Math.floor(Math.max(0,tag)*(n-1)/5))*TAG);
}
// Samstage ohne Liga vor diesem Spieltag, die Winterpause zählt nicht mit
const freieSamstage = (S, t) => altKalender(S) || t===WINTER+1 && mitPause() ? 0 : kalenderVon(S).frei[t]||0;
const laenderpauseVor = (S, t) => altKalender(S) ? 0 : kalenderVon(S).laender[t]||0;
// Erster Spieltag der nächsten Saison, sobald die laufende vorbei ist. Auf- und Abstieg zählen schon
function naechsteSaison(S){
  const k = ligaKey(S), P = pyramide(k), f = S.spieltag>SPIELTAGE && S.eigen ? folgeAmEnde(S, S.eigen, platzVon(tabelle(S), S.eigen)) : '', neu = P[P.indexOf(k)+(f==='auf' ? -1 : f==='ab' ? 1 : 0)];
  return {saison:S.saison+1, liga:neu||k};
}
// Aufruf aus ligaMass: alles, was am Jahreswechsel hängt
function kalenderMass(S){
  WINTER = altKalender(S) ? HINRUNDE : kalenderVon(S).winter; WINTERTAGE = Math.round((datumVon(S,WINTER+1)-datumVon(S,WINTER))/TAG);
  if(altKalender(S)){ BALANCE.transferFenster = [[1,4],[WINTER,WINTER+3]]; BALANCE.frei.ab = WINTER; return; }
  const zu = Date.UTC(S.saison+1,1,3); let bis = WINTER+3; while(bis<SPIELTAGE && +datumVon(S,bis+1)<=zu) bis++; // das Winterfenster schließt Anfang Februar
  BALANCE.transferFenster = [[1,4],[WINTER+1,bis]]; BALANCE.frei.ab = WINTER+1;
}

// ----- Laufende Saison auf die neuen Termine umstellen, sobald es gefahrlos geht: vor dem letzten Spieltag des Jahres, zwischen zwei Wochen, ohne Pokalspiel und ohne laufenden Zeitraffer -----
// Aufruf beim Laden und nach jedem Spieltag. Klappt es bis zum Winter nicht, bleibt es bis zum Saisonende beim alten Kalender
function kalUmstellen(S){
  if(!altKalender(S)) return false;
  const neu = kalenderBauen(S.saison, ligaKey(S), SPIELTAGE), alt = WINTER, offen = bewerbe(S).filter(C=>C.w!=='rel' && C.termine && !C.sieger);
  if(S.spieltag>neu.winter || amSpieltag(S) || S.nachspiel || pokalDran(S) || S.manager.some(m=>{ const w = feldVon(S, m.verein, 'woche'), v = feldVon(S, m.verein, 'vorb'); return w && w.t===S.spieltag || v && v.lauf; })) return false;
  // Offene Runden in der richtigen Reihenfolge auf die neuen Mittwoche legen. Pokal und Europa teilen sich die Wochen
  const l = []; offen.forEach(C=>planVon(C).forEach((R,r)=>{ if(r<C.runde || C.termine[r]>SPIELTAGE) return; const wann = C.w ? R.e===undefined ? null : EURO_WANN[R.e] : R.wann; if(wann) l.push({C, r, wann, k:C.w ? 'e'+R.e : 'p'+r}); }));
  const runden = [...new Map(l.map(x=>[x.k, {k:x.k, wann:x.wann}])).values()].sort((a,b)=>saisonTag(a.wann)-saisonTag(b.wann));
  const lief = S.kalAlt; delete S.kalAlt; ligaMass(S);
  const T = runden.length ? pokalTermine(S, runden, S.spieltag+1) || pokalTermine(S, runden, S.spieltag+1, true) : [];
  if(!T){ S.kalAlt = lief; ligaMass(S); return false; }
  l.forEach(x=>{ x.C.termine[x.r] = T[runden.findIndex(R=>R.k===x.k)]; });
  offen.forEach(C=>C.spiele.forEach(sp=>{ if(sp.th===null) sp.t = C.termine[sp.pk]; }));
  S.spieler.forEach(p=>{ const b = p.leihe && p.leihe.bis; if(b && b.saison===S.saison && b.t===alt) b.t = WINTER; });
  jederManager(S, ()=>{ (S.vorvertraege||[]).forEach(x=>{ if(x.ab===S.saison*100+alt) x.ab = S.saison*100+WINTER+1; });
    S.nachrichten.push({t:S.spieltag, text:`Der Verband hat den Spielplan überarbeitet. Es gibt jetzt Länderspielpausen, und das Jahr endet erst nach dem ${WINTER}. Spieltag am ${datumVon(S,WINTER).getUTCDate()}. Dezember. Auch Pokal und Europa haben neue Termine. Die Gegner bleiben, der Verband ist ja kein Unmensch.`, typ:'woche'}); });
  return true;
}
const saisonTag = ([m, d]) => (m<6 ? 400 : 0)+m*31+d;

// ----- Wochenenden ohne Liga: Wer dableibt, erholt sich, Verletzte haben mehr Zeit. Nationalspieler sind unterwegs -----
const nationalspieler = p => p.staerke>=BALANCE.laenderpause.ab && !(p.verl>0);
function freieTage(S){
  const n = freieSamstage(S, S.spieltag), l = laenderpauseVor(S, S.spieltag), B = BALANCE.laenderpause, reise = nmTag(S); if(!n) return; // reise: Einsätze aus js/national.js, null ohne Nationalmannschaften
  const weg = {}, dabei = {}, fit = {}, pech = {}, zu = (o, p, x) => (o[p.verein] = o[p.verein]||[]).push(x||`${p.vorname} ${p.name}`);
  S.spieler.forEach(p=>{
    if(p.verl>0){ p.verl = Math.max(0, p.verl-n); if(!p.verl){ genesen(S, p); zu(fit, p); } }
    const reist = l>0 && (reise ? !!reise[p.id] : nationalspieler(p));
    p.frische = Math.min(100, Math.round(p.frische + (reist ? B.reise : B.frisch)*n));
    if(!reist) return; zu(weg, p); if(reise) zu(dabei, p, [p, reise[p.id]]);
    if(Math.random()<B.verletzt*l){ const k = ganz(...B.dauer), was = vorbVerletzung(S, p, k); zu(pech, p, `${p.vorname} ${p.name} kommt verletzt zurück${was ? ` (${was})` : ''} und fehlt ${k===1 ? 'ein Spiel' : k+' Spiele'}.`); }
    else if(Math.random()<B.moral && p.moral<3) p.moral++;
  });
  const wer = a => a.length>6 ? `${a.slice(0,5).join(', ')} und ${a.length-5} weitere` : a.length>1 ? `${a.slice(0,-1).join(', ')} und ${a.at(-1)}` : a[0];
  S.manager.forEach(m=>{ const a = weg[m.verein]||[], v = pech[m.verein]||[], f = fit[m.verein]||[]; if(!l && !f.length) return;
    const text = [l ? `Länderspielpause, ${n===1 ? 'ein Wochenende' : n+' Wochenenden'} ohne Liga.` : `${n===1 ? 'Ein Wochenende' : n+' Wochenenden'} ohne Liga.`,
      l && (reise ? nmReiseText(dabei[m.verein]||[]) : a.length ? `${wer(a)} ${a.length===1 ? 'war' : 'waren'} bei der Nationalmannschaft und ${a.length===1 ? 'kommt' : 'kommen'} mit müden Beinen zurück. Der Rest hat sich erholt.` : 'Kein Nationaltrainer hat angerufen, alle haben sich erholt. Zeugwart Pahl hat zur Sicherheit neben dem Telefon gewartet.'),
      ...v, f.length && `Wieder fit: ${wer(f)}.`].filter(Boolean).join(' ');
    nachrichtAn(S, m.verein, text, v.length ? 'medizin' : 'elf'); });
}
