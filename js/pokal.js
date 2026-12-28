// ================= Pokal: Auslosung, Runden, Verlängerung, Elfmeterschießen, Prämien =================
// S.pokal = {saison, runde, termine, spiele, klubs, spieler, dran, sieger}. Pokalspiele sehen aus wie Ligaspiele, haben aber pk (Runde ab 0)
// und stehen in S.pokal.spiele. Die 14 Klubs aus anderen Ligen und ihre Spieler leben nur hier, Tabelle, Markt und Statistik der Liga sehen sie nicht.
// Ein Pokalspiel liegt am Mittwoch der Woche vor dem Spieltag termine[runde], das Finale eine Woche nach dem letzten Spieltag.
// pokalDran: Diese Runde ist jetzt an der Reihe und mindestens ein Manager spielt mit. Ohne Manager wird die Runde sofort gerechnet.
const POKALRUNDE = ['1. Runde','Achtelfinale','Viertelfinale','Halbfinale','Finale'];
const POKALSTADION = {name:'Pokalstadion', kurz:'POKAL', plaetze:70000};
const istPokal = sp => !!sp && sp.pk!==undefined;
const pokalDran = S => !!(S.pokal && S.pokal.dran);
const pokalKlub = (S, vid) => S.pokal && S.pokal.klubs.find(v=>v.id===vid);
const alleVereine = S => S.pokal ? S.vereine.concat(S.pokal.klubs) : S.vereine;
const spielort = (S, sp) => sp.neutral ? POKALSTADION : vereinVon(S, sp.h);
const pokalSpiele = (S, runde) => S.pokal ? S.pokal.spiele.filter(sp=>sp.pk===runde) : [];
// Pokalspiel eines Vereins in der Woche vor dem Spieltag t (gespielt oder nicht)
const pokalSpielAm = (S, vid, t) => S.pokal ? S.pokal.spiele.find(sp=>sp.t===t && (sp.h===vid || sp.g===vid)) : undefined;
// Das nächste Spiel eines Vereins: im Pokal, wenn der gerade dran ist, sonst in der Liga
const spielVon = (S, vid) => pokalDran(S) ? pokalSpielAm(S, vid, S.spieltag) : S.spiele.find(sp=>sp.t===S.spieltag && (sp.h===vid || sp.g===vid));
// Laufende Nummer für den festen Zufall (Schiedsrichter, Matchplan)
const spielNr = (S, sp) => istPokal(sp) ? 400+S.pokal.spiele.indexOf(sp) : S.spiele.indexOf(sp);
// Tordifferenz aus Sicht der Heimelf, nach Elfmeterschießen zählt dessen Sieger
const heimDiff = sp => sp.th-sp.tg || (sp.elf ? Math.sign(sp.elf[0]-sp.elf[1]) : 0);
const pokalSieger = sp => heimDiff(sp)>0 ? sp.h : sp.g;
const ergebnis = sp => `${sp.th}:${sp.tg}${sp.elf ? ` n. V., ${sp.elf[0]}:${sp.elf[1]} i. E.` : sp.nv ? ' n. V.' : ''}`;
// Bis Dienstag trainieren, am Mittwoch hält die Woche für das Pokalspiel an
const pokalHalt = S => pokalDran(S) && (S.spieltag>SPIELTAGE || (wocheDa(S) && S.woche.tage && S.woche.tage.length>=2));

// ab: erster Spieltag, vor dem gespielt werden kann. Steigt der Pokal mitten in der Saison ein, rücken die Runden zusammen
function pokalTermine(ab){
  const T = BALANCE.pokal.termine; if(ab<=T[0]) return T.slice();
  if(ab>SPIELTAGE-8) return null;
  return [0,1,2,3].map(i=>Math.round(ab + i*(SPIELTAGE-1-ab)/3)).concat(T[4]);
}
function pokalNeu(S, ab){
  const P = S.pokal = {saison:S.saison, runde:0, termine:pokalTermine(ab), spiele:[], klubs:[], spieler:[], dran:false, sieger:null};
  if(!P.termine) return; // zu spät für diese Saison, der Pokal beginnt mit der nächsten
  // Aus den anderen Ligen kommen echte Vereine mit einer Kopie ihres Kaders, ein Regionalligist wird gewürfelt. hoch: spielt über der eigenen Liga
  const plan = {...BALANCE.kaderPlan, IV:3, ST:3}, meine = ligaKey(S), Y = pyramide(meine), eigen = Y.indexOf(meine), basis = ligaKraft(S)-starkMitte(meine); let i = 0;
  Object.entries(BALANCE.pokal.andere[meine] || {[Y[1-eigen]]:14}).forEach(([key,n])=>{
    const L = key!=='REG' && S.welt && ligaIn(S, key), kader = L && kaderAusland(L), liga = key==='REG' ? 'Regionalliga' : rangName(key);
    const pool = L ? L.klubs : POKALKLUBS.Regionalliga.map(([name,kurz,plaetze])=>({name, kurz, plaetze}));
    mischen(pool).slice(0,n).forEach(x=>{
      const niveau = L ? Math.round(x.k-3) : Math.round(basis-3-BALANCE.pokal.regional+zufall(-2,2));
      const v = {id:'k'+(++i), name:x.name, kurz:x.kurz, liga, ...(key!=='REG' && Y.indexOf(key)<eigen ? {hoch:1} : {}), niveau, plaetze:x.plaetze, ansehen:x.ansehen||Math.round(niveau/2), konto:0, elf:[]};
      stilWuerfeln(v); P.klubs.push(v);
      if(L) kader[x.id].forEach(z=>{ const p = auslandVoll(z); p.id = 'p'+S.naechsteId++; p.verein = v.id; p.stamm = ganz(3,8); P.spieler.push(p); });
      else for(const pos in plan) for(let k=0;k<plan[pos];k++){ const p = neuerSpieler(S, pos, niveau, ganz(18,34), v.id); p.stamm = ganz(3,8); P.spieler.push(p); }
    });
  });
  pokalAuslosen(S);
}
// Unterklassig: spielt unter der Liga des Managers. In der 2. und 3. Liga kommen auch höhere Gegner
const klein = v => !!v.liga && !v.hoch;
const mischen = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
// In der ersten Runde trifft jeder Klub aus einer anderen Liga auf einen aus der eigenen, danach ist alles offen. Der kleinere hat immer Heimrecht
function pokalAuslosen(S){
  const P = S.pokal, r = P.runde, paare = [];
  if(r===0){ const liga = mischen(S.vereine.map(v=>v.id));
    P.klubs.forEach(v=> paare.push(v.hoch ? [liga.pop(), v.id] : [v.id, liga.pop()]));
    while(liga.length) paare.push([liga.pop(), liga.pop()]);
  } else { const topf = mischen(pokalSpiele(S, r-1).map(pokalSieger)); while(topf.length) paare.push([topf.pop(), topf.pop()]); }
  mischen(paare).forEach(([h,g])=>{ const G = pokalKlub(S,g), H = pokalKlub(S,h); if((G && klein(G) && !(H && klein(H))) || (H && H.hoch && !(G && G.hoch))) [h,g] = [g,h];
    P.spiele.push({t:P.termine[r], pk:r, h, g, th:null, tg:null, ...(r===4 ? {neutral:1} : {})}); });
  if(r) S.manager.forEach(m=>{ const sp = pokalSpiele(S,r).find(x=>x.h===m.verein || x.g===m.verein); if(!sp) return;
    const heim = sp.h===m.verein, geg = vereinVon(S, heim ? sp.g : sp.h), wer = `${geg.name}${geg.liga ? ` (${geg.liga})` : ''}`;
    pokalNachricht(S, m.verein, r===4 ? `Finale! Der Gegner heißt ${wer}, gespielt wird im Pokalstadion.` : `Auslosung ${POKALRUNDE[r]}: ${heim ? 'Heimspiel gegen' : 'auswärts bei'} ${wer}, Mittwoch vor dem ${sp.t}. Spieltag.`); });
}
function pokalNachricht(S, vid, text){ const n = feldVon(S, vid, 'nachrichten'); if(n) n.push({t:S.spieltag, text, typ:'pokal', pk:1}); }

// Nach jedem Spieltag: Ist jetzt eine Pokalrunde an der Reihe?
function pokalPruefen(S){
  const P = S.pokal; if(!P || !P.termine || P.sieger || P.termine[P.runde]!==S.spieltag) return;
  P.dran = true;
  if(S.manager.some(m=>spielVon(S, m.verein))) return;
  const runde = pokalSpiele(S, P.runde);
  antreten(S, runde); runde.forEach(sp=>spielBerechnen(S, sp));
  pokaltagAbschliessen(S); delete P.zuletzt; // kein eigenes Spiel, also auch kein Bericht
}
function pokaltagAbschliessen(S){
  const P = S.pokal, r = P.runde, runde = pokalSpiele(S, r), b = BALANCE.pokal, dabei = new Set(runde.flatMap(sp=>[sp.h,sp.g]));
  if(S.manager.some(m=>dabei.has(m.verein))) rueckBauen(S, runde, true); else delete S.rueckRoh;
  runde.forEach(sp=> pokalKasse(S, sp));
  S.spieler.concat(P.spieler).forEach(p=>{ if(dabei.has(p.verein)) p.frische = p.verein[0]==='k' ? 100 : Math.min(100, Math.round(p.frische + b.erholung)); });
  runde.forEach(sp=>{ const sieger = pokalSieger(sp), raus = sieger===sp.h ? sp.g : sp.h, vS = vereinVon(S,sieger), vR = vereinVon(S,raus);
    fanGefuehl(fansVon(S,vS), alleGruppen(r===4 ? b.fansTitel : b.fansWeiter));
    if(klein(vS) && !vR.liga) fanGefuehl(fansVon(S,vR), alleGruppen(-b.fansBlamage));
    [sieger,raus].forEach(id=>{ const i = managerIdx(S,id); if(i>=0) mitManager(S, i, ()=>{ vorstandPokal(S, sp, id===raus); pressePokal(S, sp, id===raus); }); });
    if(r===4) return;
    pokalNachricht(S, sieger, `${POKALRUNDE[r]} überstanden, ${vS.name} steht im ${POKALRUNDE[r+1]}.`);
    pokalNachricht(S, raus, `Aus im Pokal: ${POKALRUNDE[r]} gegen ${vS.name}.${klein(vS) && !vR.liga ? ` Ein Klub aus der ${vS.liga}. Die Zeitungen haben ihre Überschrift.` : ''}`); });
  P.dran = false; P.zuletzt = r;
  if(S.spieltag<=SPIELTAGE) S.manager.forEach((m,i)=>{ if(dabei.has(m.verein)) mitManager(S, i, ()=>wochenTag(S)); }); // der Mittwoch ist gelaufen
  if(r===4){ P.sieger = pokalSieger(runde[0]); const v = vereinVon(S,P.sieger);
    v.ansehen = Math.min(100, v.ansehen + b.siegAnsehen);
    (S.pokalsieger = S.pokalsieger||[]).push({saison:S.saison, name:v.name});
    S.manager.forEach(m=> pokalNachricht(S, m.verein, m.verein===P.sieger ? 'POKALSIEGER! Der Pokal gehört euch, die Stadt schläft heute nicht.' : `${v.name} gewinnt den Pokal.`));
  } else { P.runde++; pokalAuslosen(S); }
  // Ausgeschiedene Kleine: Nur wer in einem Spielbericht vorkommt, bleibt gespeichert
  const noch = new Set(pokalSpiele(S, P.runde).flatMap(sp=>[sp.h,sp.g])), genannt = new Set();
  P.spiele.forEach(sp=>{ (sp.tore||[]).forEach(x=>genannt.add(x[1])); (sp.ticker||[]).forEach(e=>e.slice(3,8).forEach(x=>genannt.add(x))); });
  P.spieler = P.spieler.filter(p=> (noch.has(p.verein) && !P.sieger) || genannt.has(p.id));
  if(S.spieltag>SPIELTAGE) leihenBeenden(S, SPIELTAGE); // Leihspieler bleiben bis nach dem Finale
}
// Prämie je erreichter Runde, die Zuschauereinnahmen teilen sich beide Vereine
function pokalKasse(S, sp){
  const b = BALANCE.pokal, vH = vereinVon(S,sp.h), preis = sp.neutral ? b.finalpreis : eintrittVon(S, vH)*eintrittFaktor(vH), anteil = Math.round((sp.vv ? sp.vv.p*eintrittFaktor(vH) : sp.z*preis)/2), r = POKALRUNDE[sp.pk];
  [sp.h,sp.g].forEach(vid=>{ const v = vereinVon(S,vid), B = feldVon(S, vid, 'buchungen');
    const buch = (text, betrag)=>{ v.konto += betrag; if(B) B.push({t:S.spieltag, text, betrag, k:'Pokal'}); };
    buch(`Pokal, ${r}: Prämie`, b.praemie[sp.pk]);
    buch(`Pokal, ${r}: halbe Einnahmen (${sp.z.toLocaleString('de-DE')} Zuschauer)`, anteil);
    if(sp.pk===4 && vid===pokalSieger(sp)) buch('Prämie für den Pokalsieg', b.siegpraemie); });
  if(istMensch(S, sp.h) && !sp.neutral) heimBilanz(S, vH, sp, [], anteil);
}
// Zuschauer: Der Pokal zieht, vor allem in den späten Runden. Kleine Plätze sind gegen einen Erstligisten fast immer voll
function pokalAuslastung(S, sp, r = zufall(-0.05,0.05)){
  if(sp.neutral) return 1;
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g);
  if(klein(vH)) return zufall(0.98,1.1);
  return (0.4 + 0.3*vH.ansehen/100 + 0.2*vG.ansehen/100 + 0.08*sp.pk + r) * Math.pow(BALANCE.ticketpreis/eintrittVon(S,vH), BALANCE.preisElastizitaet) * fanAndrang(S,sp);
}
// Stellschraube für Sensationen: über 1 wachsen Unterklassige gegen Erstligisten über sich hinaus
const pokalFaktor = (S, sp, s) => istPokal(sp) && klein(vereinVon(S, s ? sp.g : sp.h)) && !vereinVon(S, s ? sp.h : sp.g).liga ? BALANCE.pokal.kampfgeist : 1;

// ----- Elfmeterschießen: ein Schuss je Schritt. L.es = {reihe:[Schützen Heim, Schützen Gast], n: Schüsse bisher, stand, erst: wer beginnt} -----
function elferQuote(p, tw){
  const b = BALANCE.pokal, c = {'Führungsspieler':0.03, 'Ruhig':0.02, 'Launisch':-0.04}[p.charakter]||0;
  return begrenzt(b.elferBasis + (heute(p)-65)*b.elferStaerke + BALANCE.spezial.elfer*sfStufe(p,'freistoss') + c - (p.pos==='TW' ? 0.12 : 0) - (p.frische<40 ? 0.05 : 0)
    - (tw ? (heute(tw)-65)*b.elferStaerke + BALANCE.spezial.reflexe*sfStufe(tw,'reflexe') + (tw.pos==='TW' ? 0 : -0.15) : -0.15), 0.4, 0.95);
}
const torwartVon = (L, s, m) => m[L.elf[s].find(id=>L.rolle[s][id]==='TW')];
function elferStart(S, sp, L){
  const m = spielerMap(S);
  L.es = {n:0, stand:[0,0], erst:ganz(0,1), reihe:[0,1].map(s=> L.elf[s].map(id=>m[id]).sort((a,b)=>elferQuote(b)-elferQuote(a)).map(p=>p.id))};
  if(L.ticker) L.ticker.push([120,'info',`Elfmeterschießen. ${vereinVon(S, L.es.erst ? sp.g : sp.h).name} beginnt`]);
}
// Führt einen Schuss aus; true, sobald alles entschieden ist
function elferSchuss(S, sp, L){
  const e = L.es, s = (e.erst+e.n)%2, m = spielerMap(S), i = Math.floor(e.n/2), p = m[e.reihe[s][i%e.reihe[s].length]];
  const drin = Math.random() < elferQuote(p, torwartVon(L, 1-s, m)) ? 1 : 0;
  e.stand[s] += drin; e.n++;
  if(L.ticker) L.ticker.push([120,'elfmeter',s,p.id,drin,...e.stand]);
  const je = [0,1].map(x=>Math.floor((e.n + (x===e.erst ? 1 : 0))/2)), rest = je.map(x=>Math.max(0,5-x)), d = e.stand[0]-e.stand[1];
  if(je[0]>5 || je[1]>5 ? je[0]===je[1] && d : d>rest[1] || -d>rest[0]) sp.elf = e.stand.slice();
  return !!sp.elf;
}
const elferDrankommen = L => { const s = (L.es.erst+L.es.n)%2; return {s, pid:L.es.reihe[s][Math.floor(L.es.n/2)%L.es.reihe[s].length]}; };

// Wie weit ein Verein gekommen ist, für Pokalseite und Rückblick
function pokalWeg(S, vid){
  const P = S.pokal; if(!P || !P.spiele.length) return '';
  if(P.sieger===vid) return 'Pokalsieger';
  const letzte = P.spiele.filter(sp=>sp.h===vid || sp.g===vid).pop();
  return !letzte ? '' : `${letzte.th===null ? '' : 'Aus '}${letzte.pk===0 ? 'in der 1. Runde' : `im ${POKALRUNDE[letzte.pk]}`}`;
}
