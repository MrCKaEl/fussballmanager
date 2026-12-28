// ================= Relegation und Aufstiegsplayoffs nach dem letzten Spieltag =================
// GRENZEN (js/ligen-daten.js) sagt, wer mitspielt, RELEGATION den Ablauf an der Grenze zwischen einer Liga und der darunter. S.rel hat die Form eines Pokals (js/pokal.js) und läuft nur,
// wenn ein Manager dabei ist, sonst steht das Ergebnis sofort in S.relErg = {Liga oben: {hoch, runter, txt}}, hoch und runter als schlanke Nummern (schlankId). Den Auf- und Abstieg vollzieht ligenTausch.
// C.platz = {Verein: Platz}, 0 ist der Verein aus der oberen Liga. paare(r, T, W): T(Platz) liefert den Verein, W(Runde) die Sieger, der Bessere der Tabelle zuerst. Der Zuerstgenannte hat Heimrecht.
// Rückspiele entstehen von selbst. platz: So kommt bei Gleichstand der Bessere der Tabelle weiter (regel in js/pokal.js)
const ZWEI = n => [{n:`${n}, Hinspiel`, s:3, bein:1}, {n:`${n}, Rückspiel`, s:3, bein:2}];
const RELEGATION = {
  GER:{runden:ZWEI('Relegation'), paare:(r,T)=>[[T(0),T(3)]]},
  GE2:{runden:ZWEI('Relegation'), paare:(r,T)=>[[T(3),T(0)]]},
  FR2:{runden:ZWEI('Relegation'), paare:(r,T)=>[[T(3),T(0)]]},
  IT2:{runden:ZWEI('Abstiegsspiel').map(x=>({...x, regel:'platz'})), paare:(r,T)=>[[T(17),T(16)]]},
  ENG:{runden:[{n:'Playoffs, 1. Runde', s:2}, ...ZWEI('Playoffs, Halbfinale'), {n:'Playoffs, Finale', s:4, neutral:1}], paare:(r,T,W)=>r===0 ? [[T(5),T(8)],[T(6),T(7)]] : r===1 ? [[W(0)[1],T(3)],[W(0)[0],T(4)]] : [W(2)]},
  ESP:{runden:[...ZWEI('Playoffs, Halbfinale'), ...ZWEI('Playoffs, Finale')].map(x=>({...x, regel:'platz'})), paare:(r,T,W)=>r===0 ? [[T(6),T(3)],[T(5),T(4)]] : [[W(1)[1],W(1)[0]]]},
  ITA:{runden:[{n:'Playoffs, 1. Runde', s:2, regel:'platz'}, ...[...ZWEI('Playoffs, Halbfinale'), ...ZWEI('Playoffs, Finale')].map(x=>({...x, regel:'platz0'}))],
    paare:(r,T,W)=>{ if(r===0) return [[T(5),T(8)],[T(6),T(7)]]; if(r===3) return [[W(2)[1],W(2)[0]]]; const x = W(0).find(id=>[T(6),T(7)].includes(id)); return [[x,T(3)],[W(0).find(id=>id!==x),T(4)]]; }},
  FRA:{runden:[{n:'Playoffs, 1. Runde', s:2}, {n:'Playoffs, 2. Runde', s:3}, ...ZWEI('Relegation')], paare:(r,T,W)=>r===0 ? [[T(4),T(5)]] : r===1 ? [[T(3),W(0)[0]]] : [[W(1)[0],T(0)]]}};

const relSieger = (C, r) => C.spiele.filter(sp=>sp.pk===r).map(pokalSieger).sort((a,b)=>C.platz[a]-C.platz[b]);
function relPaare(S, C){
  const T = p => Object.keys(C.platz).find(id=>C.platz[id]===p), regel = planVon(C)[C.runde].regel;
  return RELEGATION[C.f].paare(C.runde, T, r=>relSieger(C, r)).map(([h,g])=>({h, g, ...(regel ? {besser:C.platz[h]<C.platz[g] ? 1 : -1} : {})}));
}
// Wettbewerb an der Grenze key. oben und unten: Tabellen als [{v: Verein, pkt}], pkt darf fehlen. Liefert den Wettbewerb oder, wenn nichts zu spielen ist, das Ergebnis
function relAnlegen(S, key, oben, unten){
  const G = GRENZEN[key], B = BALANCE.ligen, P = pyramide(key), i = P.indexOf(key), eigen = P.includes(ligaKey(S)) ? P.indexOf(ligaKey(S)) : 9, vorn = (l, a, b) => a && b && a.pkt!==undefined && a.pkt-b.pkt>=l;
  const C = {saison:S.saison, w:'rel', f:key, runde:0, termine:planVon({w:'rel', f:key}).map(()=>SPIELTAGE+1), spiele:[], klubs:[], spieler:[], dran:false, sieger:null, platz:{}};
  const dazu = (v, platz, st) => { const id = v.id[0]==='v' ? v.id : neuerKlub(S, C, v, st, P[st] ? rangName(P[st]) : POKALE[P[0]].amateur, eigen).id; C.platz[id] = platz; };
  if(G.out){ const [a,b] = G.out; if(vorn(B.luecke, oben[a-1], oben[b-1])) return {fertig:{hoch:null, runter:schlankId(oben[b-1].v.id), txt:[]}}; [a,b].forEach(p=>dazu(oben[p-1].v, p, i)); return C; }
  if(G.rel) dazu(oben[G.rel-1].v, 0, i);
  if(G.po){ const [a,b] = G.po; if(key==='ITA' && vorn(B.vorsprung, unten[2], unten[3])) return {fertig:{hoch:schlankId(unten[2].v.id), runter:null, txt:[`${unten[2].v.name} steigt ohne Playoffs auf, der Vorsprung auf Platz 4 war groß genug.`]}}; for(let p=a;p<=b;p++) dazu(unten[p-1].v, p, i+1); }
  else dazu(unten[2] ? unten[2].v : unten[0].v, 3, i+1);
  return C;
}
const relText = (S, C) => { const l = [], P = planVon(C), N = id => vereinVon(S, id).name;
  C.spiele.forEach(sp=>{ const R = P[sp.pk]; if(R.bein===2){ const hin = C.spiele.find(x=>x.pk===sp.pk-1 && x.h===sp.g && x.g===sp.h); l.push(`${rundeKurz(R)}: ${N(sp.g)} gegen ${N(sp.h)} ${hin.th}:${hin.tg} und ${sp.tg}:${sp.th}${sp.nv ? ' n. V.' : ''}${sp.elf ? `${sp.nv ? ',' : ''} ${sp.elf[1]}:${sp.elf[0]} i. E.` : ''}, weiter ${N(pokalSieger(sp))}`); }
    else if(!R.bein) l.push(`${rundeKurz(R)}: ${N(sp.h)} gegen ${N(sp.g)} ${ergebnis(sp)}${sp.th===sp.tg && !sp.elf ? `, weiter ${N(pokalSieger(sp))}` : ''}`); });
  return l; };
function relErgebnisAus(S, C){
  const letzte = C.spiele.filter(sp=>sp.pk===planVon(C).length-1)[0], sieger = pokalSieger(letzte), raus = sieger===letzte.h ? letzte.g : letzte.h, nr = id => { const k = C.klubs.find(v=>v.id===id); return schlankId(k ? k.src : id); };
  const hoch = GRENZEN[C.f].out || C.platz[sieger]===0 ? null : nr(sieger), runter = GRENZEN[C.f].out || (hoch && C.platz[raus]===0) ? nr(raus) : null;
  C.sieger = sieger; return {hoch, runter, txt:relText(S, C)};
}
// Ohne Manager: alles auf einmal. Der Wettbewerb steht dafür kurz in S.rel, damit vereinVon seine Klubs findet
function relSofort(S, C){
  if(C.fertig) return C.fertig; const alt = S.rel; S.rel = C;
  for(C.runde=0; C.runde<planVon(C).length; C.runde++){ auslosen(S, C); C.spiele.filter(sp=>sp.pk===C.runde).forEach(sp=>leichtRechnen(S, sp)); }
  const e = relErgebnisAus(S, C); if(alt) S.rel = alt; else delete S.rel; return e;
}
const relWarte = (S, L) => ((L ? L.warte : (S.welt||{}).regional)||[]).slice().sort((a,b)=>b.niveau+zufall(0,4)-a.niveau-zufall(0,4)).slice(0,1).map(v=>({v}));
// Nach dem letzten Spieltag: Grenze für Grenze des eigenen Landes. true: Ein Manager ist an der Reihe
function relWeiter(S){
  const k = ligaKey(S), P = pyramide(k); if(!S.welt || !imTausch(S, k)) return false; const E = S.relErg = S.relErg||{};
  for(;;){
    const C = S.rel;
    if(C && !C.sieger){ C.dran = true; const runde = C.spiele.filter(sp=>sp.pk===C.runde);
      if(runde.some(sp=>managerImSpiel(S, sp).length)) return true;
      runde.forEach(sp=>leichtRechnen(S, sp)); C.dran = false;
      if(C.runde===planVon(C).length-1) relEnde(S, C); else { C.runde++; auslosen(S, C); relMelden(S, C); }
      continue; }
    const key = P.find(x=>RELEGATION[x] && !E[x]); if(!key) return false;
    const tab = x => x===k ? tabelle(S).map(r=>({v:vereinVon(S,r.id), pkt:r.pkt})) : auslandTabelle(ligaIn(S,x)).map(r=>({v:auslandVerein(S,r.id), pkt:r.pkt}));
    const u = P[P.indexOf(key)+1], neu = relAnlegen(S, key, tab(key), u ? tab(u) : relWarte(S, key===k ? null : ligaIn(S, key)));
    if(!neu.fertig && S.manager.some(m=>neu.platz[m.verein]!==undefined)){ S.rel = neu; auslosen(S, neu); relMelden(S, neu); }
    else { E[key] = relSofort(S, neu); S.manager.forEach(m=>relUrteil(S, key, m.verein, E[key])); }
  }
}
// Im Saisonwechsel für Länder, in denen niemand gespielt hat. tab: {Liga: [Vereine]}, warte: Vereine unter der untersten Liga
function relErgebnis(S, tab, P, warte){
  const E = S.relErg||{};
  P.forEach((k,i)=>{ if(!RELEGATION[k] || E[k]) return; const l = x => x.map(v=>({v})); E[k] = relSofort(S, relAnlegen(S, k, l(tab[k]), l(P[i+1] ? tab[P[i+1]] : warte))); });
  return E;
}
function relMelden(S, C){
  const R = planVon(C)[C.runde];
  S.manager.forEach(m=>{ const platz = C.platz[m.verein]; if(platz===undefined) return; const sp = C.spiele.find(x=>x.pk===C.runde && spieltMit(x, m.verein));
    if(!sp){ if(!C.runde) pokalNachricht(S, m.verein, platz ? `Platz ${platz} heißt Playoffs. Ihr steigt erst später ein, die erste Runde spielen die anderen unter sich aus. Der Platzwart mäht trotzdem schon.` : `Platz ${GRENZEN[C.f].rel} heißt Relegation. Den Gegner spielt die ${rangName(pyramide(C.f)[pyramide(C.f).indexOf(C.f)+1])} erst noch in Playoffs aus, der Scout sitzt schon mit Klappstuhl am Rand.`); return; }
    const heim = sp.h===m.verein, g = vereinVon(S, heim ? sp.g : sp.h);
    pokalNachricht(S, m.verein, `${R.n}: ${sp.neutral ? 'auf neutralem Platz gegen' : heim ? 'zu Hause gegen' : 'auswärts bei'} ${g.name}${g.liga ? ` (${g.liga})` : ''}.${R.bein===2 ? ` Das Hinspiel endete ${heim ? `${sp.vor[0]}:${sp.vor[1]}` : `${sp.vor[1]}:${sp.vor[0]}`} aus eurer Sicht.` : ''}${sp.besser ? ` Bei Gleichstand ${(sp.besser>0)===heim ? 'kommt ihr' : 'kommt der Gegner'} weiter.` : ''}`); });
}
function relEnde(S, C){ const e = relErgebnisAus(S, C); (S.relErg = S.relErg||{})[C.f] = e; S.manager.forEach(m=>{ if(C.platz[m.verein]!==undefined) relUrteil(S, C.f, m.verein, e, true); }); }
// Was das Ergebnis für einen Manager bedeutet
function relUrteil(S, key, vid, e, dabei){
  const id = schlankId(vid), i = managerIdx(S, vid), was = e.hoch===id ? 'auf' : e.runter===id ? 'ab' : ''; if(!was && !dabei) return;
  const satz = GRENZEN[key].out ? 'Nach dem Kampf gegen den Abstieg' : GRENZEN[key].po && ligaKey(S)!==key ? 'Nach den Playoffs' : 'Nach der Relegation';
  mitManager(S, i, ()=>{ const f = fansVon(S, vereinVon(S,vid)), b = BALANCE.pokal;
    if(was) folgeMelden(S, was, satz, dabei); else pokalNachricht(S, vid, ligaKey(S)===key ? 'Klassenerhalt! Der Busfahrer hat geweint und behauptet, es sei der Fahrtwind gewesen.' : 'Der Aufstieg ist verpasst. In der Kabine liegt ein T-Shirt mit einem Aufdruck, den jetzt niemand mehr braucht.');
    fanGefuehl(f, alleGruppen(was==='auf' || !was && ligaKey(S)===key ? b.fansTitel/2 : -b.fansBlamage)); });
}
