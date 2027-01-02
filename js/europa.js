// ================= Internationale Wettbewerbe ohne Oberfläche: Qualifikation, Ligaphase, K.-o.-Runden =================
// S.cl, S.el und S.ec haben die Form eines Pokals (js/pokal.js), ihre Spiele tragen w:'cl', 'el' oder 'ec', in der Ligaphase dazu liga:1 (Unentschieden ist erlaubt).
// Zusätzlich: quali: Paarungen der Qualifikation, liste und folge: Teilnehmer der Ligaphase und ihr Spielplan [[Heim, Gast] je Spieltag], rang: Tabelle nach der Ligaphase.
// Teilnehmer außerhalb der eigenen Liga stehen in klubs mit gleich:1 (weder unter- noch höherklassig), land und src: Nummer in S.welt oder 'NED3' für den dritten Verein aus EUROPA.NED.
// Wer mitspielt, entscheidet euroQuali am Saisonende: S.welt.euroq = {cl, clq, el, ecq} mit schlanken Nummern. S.welt.euroTitel: Titelträger, euroExtra: Länder mit zusätzlichem Platz, pokale: Pokalsieger je Land.
// Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.europa, Startplätze und Termine: js/europa-daten.js
const EUROS = Object.keys(EURO), istEuro = w => !!EURO[w];
const euroVon = (S, vid) => EUROS.find(w=>S[w] && ((S[w].liste||[]).includes(vid) || (S[w].quali||[]).flat().includes(vid) || (S[w].dabei||[]).includes(vid)));
const landInfo = k => EUROPA[k] || (DEUTSCH.includes(k) ? {name:'Deutschland', aus:'aus Deutschland'} : LAND[k]);
const gegnerAus = v => v.gleich ? landInfo(v.land).aus : `aus der ${v.liga}`;

// ----- Wer sich qualifiziert -----
const euroPlaetze = (S, land) => EUROPLATZ[land].cl + (((S.welt||{}).euroExtra||EURO_EXTRA).includes(land) ? 1 : 0);
// Bedeutung eines Tabellenplatzes in einer ersten Liga, ohne den Pokalsieger gerechnet: 'cl', 'clq', 'el', 'ecq' oder ''
function euroPlatz(S, liga, platz){
  if(!EUROPLATZ[liga]) return ''; const n = euroPlaetze(S, liga), q = EUROPLATZ[liga].clq; return platz<=n ? 'cl' : platz<=n+q ? 'clq' : platz===n+q+1 ? 'el' : platz===n+q+2 ? 'ecq' : '';
}
// Pokalsieger eines Landes: aus dem gespielten Pokal, sonst ausgelost, die Starken kommen öfter durch
function euroPokalsieger(S, land){
  const P = S.pokal, eigen = pyramide(ligaKey(S))[0]===land;
  if(eigen && P && P.sieger){ const k = pokalKlub(S, P.sieger); return k ? k.src||null : schlankId(P.sieger); }
  if(eigen && P && P.termine) return null;
  const l = land===ligaKey(S) ? S.vereine.map(v=>[schlankId(v.id), kraftVon(S, v.id)]) : ligaIn(S, land).klubs.map(v=>[v.id, v.k]); return gewichtet(l.map(([id,k])=>[id, Math.exp((k-60)*BALANCE.europa.pokal)]));
}
function euroQuali(S, gespielt){ // gespielt: Abschlusstabelle der eigenen Liga, fehlt vor der allerersten Saison
  const W = S.welt, q = {cl:[], clq:[], el:[], ecq:[]}, T = gespielt ? W.euroTitel||{} : {}, da = () => [...q.cl, ...q.clq, ...q.el], weg = id => { for(const k in q) q[k] = q[k].filter(x=>x!==id); }; if(gespielt) W.pokale = {};
  Object.keys(EUROPLATZ).forEach(land=>{
    const rang = (gespielt ? (land===ligaKey(S) ? gespielt : auslandTabelle(ligaIn(S, land))) : rangliste(S, land)).map(r=>schlankId(r.id)), n = euroPlaetze(S, land), m = EUROPLATZ[land].clq, P = euroPokalsieger(S, land);
    if(gespielt && P) W.pokale[land] = P;
    q.cl.push(...rang.splice(0, n)); q.clq.push(...rang.splice(0, m)); let el = 2; if(P && !da().includes(P)){ q.el.push(P); el--; }
    for(;el>0;el--){ let id; do id = rang.shift(); while(da().includes(id)); q.el.push(id); }
    let id; do id = rang.shift(); while(da().includes(id)); q.ecq.push(id);
  });
  // Titelträger: Sternenliga und Europatrophäe berechtigen zur Sternenliga, der Brückencup zur Europatrophäe
  [T.cl, T.el].forEach(id=>{ if(id && !q.cl.includes(id)){ weg(id); q.cl.push(id); } });
  if(T.ec && !q.cl.includes(T.ec) && !q.clq.includes(T.ec) && !q.el.includes(T.ec)){ weg(T.ec); q.el.push(T.ec); }
  return q;
}
// Vor weltSaison und ligenTausch, solange die Tabellen der beendeten Saison stehen
function euroSaisonende(S, tab){
  if(!S.welt) return; const W = S.welt, P = {}, n = {};
  W.euroq = euroQuali(S, tab);
  EUROS.forEach(w=>{ const C = S[w]; if(!C) return; const land = id => id[0]==='v' ? pyramide(ligaKey(S))[0] : (pokalKlub(S, id)||{}).land, zaehlt = new Set();
    C.spiele.forEach(sp=>{ if(sp.th===null) return; [[sp.h,gesamt({th:sp.th, tg:sp.tg})],[sp.g,gesamt({th:sp.tg, tg:sp.th})]].forEach(([id,d])=>{ const l = land(id); P[l] = (P[l]||0)+(d>0 ? 2 : d===0 ? 1 : 0); if(!zaehlt.has(id)){ zaehlt.add(id); n[l] = (n[l]||0)+1; } }); }); });
  const l = Object.keys(EUROPLATZ).filter(k=>n[k]); if(l.length>1) W.euroExtra = l.sort((a,b)=>P[b]/n[b]-P[a]/n[a]).slice(0,2);
  delete W.euroTitel;
}

// ----- Neue Saison -----
function euroNeu(S, T){
  EUROS.forEach(w=>{ delete S[w]; }); if(!S.welt || !T) return;
  const q = S.welt.euroq || euroQuali(S), basis = ligaKraft(S)-starkMitte(ligaKey(S)), hier = S.vereine.map(v=>v.id);
  // Vereine aus den übrigen Ländern, mit etwas Glück gemischt. Je Land höchstens so viele wie grenze je Wettbewerb
  const pool = Object.entries(EUROPA).flatMap(([land,E])=>E.vereine.map(([name,kurz,plaetze,d],i)=>{ const rel = E.vereine.length>1 ? i/(E.vereine.length-1) : 0, k = basis+(d!==undefined ? d : E.stark[0]+(E.stark[1]-E.stark[0])*rel); return {id:land+(i+1), name, kurz, plaetze, land, k:Math.round((k+gauss())*10)/10, ansehen:Math.round(begrenzt(62+(k-basis)*3, 25, 85)), wert:k+gauss()*BALANCE.europa.streuung}; })).sort((a,b)=>b.wert-a.wert);
  const titel = [...q.cl, ...q.el].filter(id=>pool.some(v=>v.id===id)), nimm = (n, grenze) => { const l = [], je = {}; for(const streng of [true,false]) for(const v of pool.slice()) if(l.length<n && !titel.includes(v.id) && (!streng || (je[v.land]||0)<grenze)){ je[v.land] = (je[v.land]||0)+1; l.push(v.id); pool.splice(pool.indexOf(v),1); fertig.push(v); } return l; }, fertig = pool.filter(v=>titel.includes(v.id));
  const C = {}; EUROS.forEach(w=>{ const P = EURO[w].runden; C[w] = S[w] = {saison:S.saison, w, f:w, runde:0, termine:P.map(R=>R.e===undefined ? SPIELTAGE+1 : T[R.e]), spiele:[], klubs:[], spieler:[], dran:false, sieger:null}; });
  const rein = (w, id) => { const v = vollId(id); if(id[0]==='a' && hier.includes(v)) return v; const da = C[w].klubs.find(x=>x.src===id); if(da) return da.id; const x = id[0]==='a' ? auslandVerein(S, id) : fertig.find(y=>y.id===id); return neuerKlub(S, C[w], x, undefined, landInfo(x.land).name, 0).id; };
  const alle = (w, l) => l.map(id=>rein(w, id)), paare = (a, b) => a.map((x,i)=>Math.random()<0.5 ? [x,b[i]] : [b[i],x]);
  // Sternenliga: 32 direkt, vier Plätze aus der Qualifikation. Die Verlierer spielen in der Europatrophäe weiter
  const cl = [...q.cl, ...nimm(Math.max(0, 32-q.cl.length), 2)], clq = [...q.clq, ...nimm(8-q.clq.length, 2)], el = [...q.el, ...nimm(Math.max(0, 32-q.el.length), 2)], ecq = [...q.ecq, ...nimm(16-q.ecq.length, 3)], ec = nimm(28, 3);
  C.cl.dabei = alle('cl', cl); const x = alle('cl', clq); C.cl.quali = paare(x.slice(0,4), mischen(x.slice(4)));
  C.el.dabei = alle('el', el); C.ec.dabei = alle('ec', ec); const y = alle('ec', ecq); C.ec.quali = paare(y.slice(0,8), mischen(y.slice(8)));
  auslosen(S, C.cl); auslosen(S, C.ec); // die Europatrophäe folgt, wenn die Verlierer der Qualifikation feststehen
}

// ----- Ligaphase: acht (sechs) Gegner, kein Landsmann, gleich viele Heim- und Auswärtsspiele -----
function euroSpielplan(S, C){
  const ids = C.liste = mischen(C.dabei).slice(0,36), n = ids.length, tage = planVon(C).filter(R=>R.liga).length, land = ids.map(id=>id[0]==='v' ? pyramide(ligaKey(S))[0] : pokalKlub(S, id).land);
  const nachKraft = ids.map((id,i)=>[kraftVon(S, id), i]).sort((a,b)=>b[0]-a[0]), topf = []; nachKraft.forEach(([,i],p)=>{ topf[i] = Math.floor(p*4/n); });
  let beste = null;
  for(let versuch=0; versuch<30 && !(beste && beste.kosten===0); versuch++){ // Kreismethode: 35 Runden ohne Wiederholung, daraus die passendsten
    const o = mischen(ids.map((_,i)=>i)), runden = [];
    for(let r=0;r<n-1;r++){ const rot = o.slice(1), e = [o[0], ...rot.slice(r), ...rot.slice(0,r)], l = []; for(let i=0;i<n/2;i++) l.push([e[i], e[n-1-i]]); runden.push([l.filter(([a,b])=>land[a]===land[b]).length, l]); }
    runden.sort((a,b)=>a[0]-b[0]); const wahlR = runden.slice(0, tage), summe = ids.map(()=>0); wahlR.forEach(([,l])=>l.forEach(([a,b])=>{ summe[a] += topf[b]; summe[b] += topf[a]; }));
    const kosten = wahlR.reduce((a,x)=>a+x[0]*4, 0) + summe.reduce((a,x)=>a+Math.max(0, Math.abs(x-tage*1.5)-3), 0);
    if(!beste || kosten<beste.kosten) beste = {kosten, runden:mischen(wahlR.map(x=>x[1]))};
  }
  // Heimrecht: einmal rund um jede geschlossene Kette von Gegnern, so hat jeder gleich viele Heim- wie Auswärtsspiele
  const kanten = ids.map(()=>[]); beste.runden.forEach((l,r)=>l.forEach((p,i)=>{ const k = {p, r, i, weg:false}; kanten[p[0]].push(k); kanten[p[1]].push(k); }));
  C.folge = beste.runden.map(l=>l.map(()=>null));
  ids.forEach((_,start)=>{ let a = start, k; while((k = kanten[a].find(x=>!x.weg))){ k.weg = true; const b = k.p[0]===a ? k.p[1] : k.p[0]; C.folge[k.r][k.i] = [a,b]; a = b; } });
}
function euroTabelle(S, C){
  const Z = {}; (C.liste||[]).forEach(id=>{ Z[id] = {id, sp:0, s:0, u:0, n:0, tp:0, tm:0, pkt:0}; });
  C.spiele.forEach(sp=>{ if(!sp.liga || sp.th===null || amSpieltag(S) && C.dran && sp.pk===C.runde) return; [[sp.h,sp.th,sp.tg],[sp.g,sp.tg,sp.th]].forEach(([id,a,b])=>{ const z = Z[id]; z.sp++; z.tp += a; z.tm += b; z[a>b ? 's' : a===b ? 'u' : 'n']++; z.pkt += a>b ? 3 : a===b ? 1 : 0; }); });
  return Object.values(Z).sort((a,b)=>b.pkt-a.pkt || (b.tp-b.tm)-(a.tp-a.tm) || b.tp-a.tp);
}
// Wie tabelleVor, ohne den letzten gespielten Spieltag der Ligaphase
function euroTabelleVor(S, C){
  const da = [...new Set(C.spiele.filter(sp=>sp.liga && sp.th!==null && !(amSpieltag(S) && C.dran && sp.pk===C.runde)).map(sp=>sp.pk))], t = Math.max(...da);
  return da.length<2 ? null : euroTabelle(S, {...C, spiele:C.spiele.filter(sp=>sp.pk<t)});
}
// Paarungen je Runde. In den K.-o.-Runden hat der Bessere der Ligaphase das Rückspiel zu Hause
function euroPaare(S, C){
  const r = C.runde, R = planVon(C)[r]; if(R.quali) return C.quali.map(([h,g])=>({h,g}));
  if(R.liga){ if(!C.folge) euroSpielplan(S, C); return C.folge[R.liga-1].map(([a,b])=>({h:C.liste[a], g:C.liste[b], liga:1})); }
  if(R.zwischen){ C.rang = euroTabelle(S, C).map(x=>x.id); return [0,1,2,3].flatMap(p=>{ const oben = [C.rang[8+2*p], C.rang[9+2*p]], unten = mischen([C.rang[22-2*p], C.rang[23-2*p]]); return oben.map((g,i)=>({h:unten[i], g})); }); }
  const sieger = C.spiele.filter(sp=>sp.pk===r-1).map(pokalSieger), platz = id => C.rang.indexOf(id);
  if(R.achtel) return sieger.map((h,i)=>{ const p = Math.floor(i/2); return {h, g:C.rang[(i%2 ? 7 : 6)-2*p]}; });
  const topf = mischen(sieger), l = []; while(topf.length){ const [g,h] = [topf.pop(), topf.pop()].sort((a,b)=>platz(a)-platz(b)); l.push({h, g}); } return l;
}

// ----- Nach jeder Runde -----
function euroNach(S, C, R, runde){
  const w = C.w, E = EURO[w], b = BALANCE.europa[w];
  if(!R.liga && R.bein!==1 && R.s!==4) runde.forEach(sp=>{ const sieger = pokalSieger(sp), raus = sieger===sp.h ? sp.g : sp.h;
    if(sieger[0]==='v') fanGefuehl(fansVon(S,vereinVon(S,sieger)), alleGruppen(BALANCE.pokal.fansWeiter));
    pokalNachricht(S, sieger, `${rundeKurz(R)} überstanden! ${vereinVon(S,sieger).name} steht ${R.quali ? `in der Ligaphase ${w==='ec' ? 'des Brückencups' : 'der Sternenliga'}` : inRunde(planVon(C)[C.runde+1])}.`);
    pokalNachricht(S, raus, R.quali && w==='cl' ? `Die Qualifikation ist verloren, gegen ${vereinVon(S,sieger).name}. Weiter geht es in der Europatrophäe. Frau Behrens tauscht die Wimpel aus.` : `Aus ${E.im}: ${rundeKurz(R)} gegen ${vereinVon(S,sieger).name}. Der Koffer mit den Steckdosenadaptern kommt zurück in den Keller.`);
    const i = managerIdx(S, sieger); if(i>=0) mitManager(S, i, ()=>{ if(!vorstandVon(S).entlassen) vertrauenAendern(S, BALANCE.vorstand.pokalWeiter, `${E.name}: ${rundeKurz(R)} überstanden`); }); });
  if(R.quali && R.bein===2){ // Gewinner in die Ligaphase, Verlierer der Sternenliga in die Europatrophäe
    runde.forEach(sp=>{ const sieger = pokalSieger(sp), raus = sieger===sp.h ? sp.g : sp.h; C.dabei.push(sieger); if(w!=='cl' || !S.el) return;
      const k = pokalKlub(S, raus), x = k ? neuerKlub(S, S.el, {name:k.name, kurz:k.kurz, plaetze:k.plaetze, k:k.kraft, ansehen:k.ansehen, id:k.src, land:k.land}, undefined, k.liga, 0).id : raus; S.el.dabei.push(x); });
    if(w==='cl' && S.el) auslosen(S, S.el); }
  if(R.liga && !planVon(C)[C.runde+1].liga){ const tab = euroTabelle(S, C);
    S.manager.forEach(m=>{ const p = tab.findIndex(x=>x.id===m.verein)+1; if(!p) return;
      pokalNachricht(S, m.verein, p<=8 ? `Platz ${p} ${E.im}: Ihr steht direkt im Achtelfinale.` : p<=24 ? `Platz ${p} ${E.im}: Ihr spielt eine Zwischenrunde um den Einzug ins Achtelfinale.` : `Platz ${p} ${E.im}, damit ist die Reise vorbei. Busfahrer Lüdemann hatte die Mautstationen gerade auswendig.`);
      if(p<=24) praemieZahlen(S, m.verein, C, x=>x.einsaetze>0, `Ligaphase ${E.im} überstanden`, 'Europa');
      if(p<=8) euroBuchen(S, m.verein, `${E.name}: Prämie für Platz ${p}`, b.top); }); }
}
function euroBuchen(S, vid, text, betrag){ const B = feldVon(S, vid, 'buchungen'); if(!B || !betrag) return; vereinVon(S, vid).konto += betrag; B.push({t:S.spieltag, text, betrag, k:'Europa'}); }
// Prämien nach dem Spiel eines Managers: Antrittsgeld mit dem ersten Spiel der Ligaphase, dann je Punkt und je Runde
function euroPraemien(S, C, sp){
  const R = planVon(C)[sp.pk], b = BALANCE.europa[C.w], n = `${EURO[C.w].name}, ${rundeKurz(R)}`;
  [[sp.h,heimDiff(sp)],[sp.g,-heimDiff(sp)]].forEach(([vid,d])=>{
    if(R.liga){ if(R.liga===1) euroBuchen(S, vid, `${EURO[C.w].name}: Antrittsgeld`, b.start); euroBuchen(S, vid, `${n}: Prämie`, d>0 ? b.sieg : d===0 ? b.remis : 0); }
    else if(R.s && R.bein!==2) euroBuchen(S, vid, `${n}: Prämie`, b.runde[R.s-1]);
    if(R.s===4 && vid===pokalSieger(sp)) euroBuchen(S, vid, `Prämie für den Sieg ${EURO[C.w].im}`, b.titel); });
}
function euroEnde(S, C, sp){
  C.sieger = pokalSieger(sp); const v = vereinVon(S, C.sieger), E = EURO[C.w], echt = v.src ? auslandVerein(S, v.src) : v, i = managerIdx(S, C.sieger);
  if(echt) echt.ansehen = Math.min(100, echt.ansehen+E.ruhm); (S.welt.euroTitel = S.welt.euroTitel||{})[C.w] = v.src||schlankId(v.id);
  S.eurosieger = [...(S.eurosieger||[]), {saison:S.saison, w:C.w, name:v.name, land:v.src ? v.land : pyramide(ligaKey(S))[0]}].slice(-3*BALANCE.statistik.jahre);
  if(C.sieger[0]==='v') fanGefuehl(fansVon(S,v), alleGruppen(BALANCE.pokal.fansTitel*1.5));
  if(i>=0) mitManager(S, i, ()=>{ if(!vorstandVon(S).entlassen) vertrauenAendern(S, BALANCE.vorstand.pokalsieg, `${E.name} gewonnen`); });
  S.manager.forEach(m=> pokalNachricht(S, m.verein, m.verein===C.sieger ? `Ihr habt ${E.die} gewonnen! Der Präsident hält eine Rede, die niemand hört, und weint, was alle sehen.` : `${v.name} (${landInfo(v.src ? v.land : pyramide(ligaKey(S))[0]).name}) gewinnt ${E.die}.`));
}
// Wie weit ein Verein international gekommen ist, für Europaseite und Rückblick
function euroWeg(S, vid){
  const w = euroVon(S, vid); if(!w) return ''; const C = S[w], n = EURO[w].name; if(C.sieger===vid) return `${n}, gewonnen`;
  const letzte = C.spiele.filter(sp=>spieltMit(sp, vid)).pop(); if(!letzte) return n; const R = planVon(C)[letzte.pk], im = letzte.pk>=C.runde && !C.sieger;
  if(R.liga){ const p = euroTabelle(S, C).findIndex(x=>x.id===vid)+1; return im || C.runde<=letzte.pk+1 && !C.rang ? `${n}, Ligaphase` : p<=8 && !im && planVon(C)[C.runde].s<1 ? `${n}, im Achtelfinale` : `${n}, Aus als ${p}. der Ligaphase`; }
  return `${n}, ${im || pokalSieger(letzte)===vid ? '' : 'Aus '}${inRunde(R)}`;
}
// Zeilen für den Saisonstart
function euroZeilen(S, vid){
  const w = euroVon(S, vid); if(!w) return []; const C = S[w], q = (C.quali||[]).some(p=>p.includes(vid)), l = [];
  if(!q) return [`${vereinVon(S,vid).name} spielt ${EURO[w].im}: ${planVon(C).filter(R=>R.liga).length} Spiele in der Ligaphase, dann geht es K. o. weiter. Der Zeugwart sucht die Reisepässe.`];
  const p = C.quali.find(x=>x.includes(vid)), g = vereinVon(S, p[0]===vid ? p[1] : p[0]); l.push(`${vereinVon(S,vid).name} spielt die Qualifikation für ${EURO[w].die}: gegen ${g.name} ${g.liga ? gegnerAus(g) : ''}, mit Hin- und Rückspiel zu Beginn der Saison.${w==='cl' ? ' Wer verliert, spielt in der Europatrophäe weiter.' : ''}`); return l;
}
