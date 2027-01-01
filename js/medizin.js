// ================= Medizinische Abteilung ohne Oberfläche: Verletzungen, Reha, Rückfälle, Einzelbetreuung =================
// p.verl: Spiele, die er noch fehlt (bei allen Vereinen). Dazu, nur solange es gilt und deshalb in älteren Spielständen nicht vorhanden:
// p.vl = {a: Diagnose, n: Spiele laut erster Diagnose, r: gewählter Rehaplan} und nach der Rückkehr p.rf = {r: Rückfallrisiko je Spiel, n: Spiele, die es noch gilt, d: Dauer damals, a}.
// S.betreut: Kennungen der Spieler in Einzelbetreuung, gehört dem Manager. Alle Werte stehen in BALANCE.medizin.
const REHA = {vorsichtig:'Vorsichtig', normal:'Normal', schnell:'Schnell'};
const medStufe = (S, vid) => { const s = feldVon(S, vid, 'stab'); return (s && s.medizin) || 0; };
const spieleText = n => n===1 ? 'ein Spiel' : n+' Spiele';

// Jede Verletzung läuft hier durch. Gibt den Namen der Verletzung zurück. rueckfall: Diagnose, die wieder aufbricht
function verletzen(S, p, spiele, rueckfall){
  const stufe = Object.keys(VERLETZUNG).map(Number).filter(n=>n<=spiele).pop() || 1;
  p.verl = spiele; p.vl = {a:rueckfall || wahl(VERLETZUNG[stufe]), n:spiele}; delete p.rf;
  p.bank = 0; // nach der Rückkehr beginnt seine Geduld von vorn
  return p.vl.a;
}
// Spielstände bis 27.12.2026 zählten Spiele, die ein Verletzter verpasste, als Bankplätze. Hier wird das einmalig zurückgenommen, samt der Beschwerden.
// Seitdem steht p.bank bei Verletzten immer auf 0 und nach der Rückkehr nie über den Spielen seither, ein zweiter Aufruf ändert also nichts.
function bankRichten(S){
  S.spieler.forEach(p=>{
    if(!(p.bank>0) || !(p.verl>0 || p.rf)) return;
    const seither = p.verl>0 ? 0 : Math.max(0, BALANCE.medizin.rueckfallSpiele - p.rf.n); if(p.bank<=seither) return;
    const verpasst = p.verl>0 ? (p.vl ? p.vl.n + (p.vl.r ? rehaDauer(p.vl.n, p.vl.r) : 0) - p.verl : p.bank) : p.rf.d;
    const kader = spielerVon(S, p.verein), schnitt = kader.reduce((a,q)=>a+q.staerke,0)/kader.length, geduld = geduldBank(p);
    let klagen = 0;
    for(let b = Math.max(geduld, p.bank - seither - verpasst + 1); b<=p.bank; b++) if((b-geduld)%2===0) klagen++;
    p.bank = seither;
    if(p.moral<0 && klagen && p.staerke>=schnitt){ p.moral = Math.min(0, p.moral+klagen);
      nachrichtAn(S, p.verein, `${p.vorname} ${p.name} nimmt seine Beschwerde zurück. Dass er verletzt nicht spielen konnte, sieht er inzwischen ein (Moral ${MORAL[p.moral]}).`, 'plus'); }
  });
}
const diagnose = p => p.vl ? p.vl.a : p.rf ? p.rf.a : 'Verletzung';

// Gewicht eines Spielers beim Würfeln der Verletzungen: müde und ältere trifft es öfter
function verlRisiko(p){
  const b = BALANCE.medizin;
  return (p.frische<b.muedeAb[1] ? b.muede[1] : p.frische<b.muedeAb[0] ? b.muede[0] : 1)*(p.alter>=31 ? b.alt : 1);
}
const vorbeugung = (S, vid) => (1 - BALANCE.medizin.schutz*medStufe(S, vid))*(1 - hausWirkung(vereinVon(S,vid),'reha'))*(coachStufe(S, vid, 'schl')>=3 ? BALANCE.coach.verletzung : 1);

// ----- Reha: wie viele Spiele der Plan gegenüber dem normalen spart (−) oder kostet (+) -----
function rehaDauer(n, plan){
  const b = BALANCE.medizin;
  return plan==='schnell' ? -Math.max(1, Math.round(n*b.schnellSpart)) : plan==='vorsichtig' ? (n>=b.langAb ? 2 : 1) : 0;
}
const rueckfallRisiko = (S, vid, plan) => BALANCE.medizin.rueckfall[plan]*(1 - BALANCE.medizin.rueckfallSchutz*medStufe(S, vid))*(1 - hausWirkung(vereinVon(S,vid),'reha'));
const rehaPlan = p => (p.vl && p.vl.r) || 'normal';
// So viele Spiele fehlt er noch, wenn er ab jetzt nach diesem Plan arbeitet
const rehaRest = (p, plan) => { const n = p.vl ? p.vl.n : p.verl; return Math.max(0, p.verl + rehaDauer(n, plan) - (p.vl && p.vl.r ? rehaDauer(n, p.vl.r) : 0)); };
const rehaGesperrt = S => amSpieltag(S); // während der Spiele entscheidet niemand über die Reha
function rehaWaehlen(S, p, plan){
  if(!(p.verl>0) || p.verein!==S.eigen || !REHA[plan] || rehaGesperrt(S)) return '';
  const rest = rehaRest(p, plan);
  p.vl = p.vl || {a:'Verletzung', n:p.verl}; p.vl.r = plan; p.verl = rest;
  if(!rest){ genesen(S, p); return `${p.vorname} ${p.name} beißt auf die Zähne und kann sofort spielen.`; }
  return `${p.vorname} ${p.name} fehlt voraussichtlich noch ${spieleText(rest)}.`;
}
// Wieder im Training: je länger die Pause, desto weniger Luft. extra: Das laufende Spiel zählt noch nicht mit
function genesen(S, p, extra){
  const b = BALANCE.medizin, plan = rehaPlan(p), n = p.vl ? p.vl.n : 1;
  p.verl = 0;
  p.frische = Math.round(Math.min(p.frische, 100 - b.rueckstand*Math.min(n, b.rueckstandMax) + b.fitness[plan]));
  p.rf = {r:rueckfallRisiko(S, p.verein, plan), n:b.rueckfallSpiele + (extra ? 1 : 0), d:n, a:diagnose(p)};
  delete p.vl;
  const L = feldVon(S, p.verein, 'betreut'); if(L && L.includes(p.id)) L.splice(L.indexOf(p.id), 1);
}
// Ein Spiel ausgesessen (aus antreten). In der Einzelbetreuung heilt es manchmal schneller
function rehaSpiel(S, p){
  p.verl--;
  const nm = `${p.vorname} ${p.name}`;
  if(p.verl>0 && istBetreut(S, p) && Math.random() < BALANCE.medizin.heilung){ p.verl--; if(p.verl>0) nachrichtAn(S, p.verein, `Die Reha von ${nm} läuft besser als gedacht, er fehlt nur noch ${spieleText(p.verl)}.`, 'medizin'); }
  if(p.verl>0) return;
  genesen(S, p, true);
  nachrichtAn(S, p.verein, `${nm} ist wieder fit und ab dem nächsten Spiel dabei. Rückfallrisiko anfangs ${Math.round(p.rf.r*100)} % je Spiel.`, 'medizin');
}
// Rückfallgefahr klingt mit jedem Spiel der Mannschaft ab, auch auf der Bank
function rueckfallAbbau(p){ if(p.rf && --p.rf.n<=0) delete p.rf; }
const rueckfallDauer = p => begrenzt(Math.round(p.rf.d*zufall(...BALANCE.medizin.rueckfallDauer)), 1, 30);
// Über den Sommer heilt fast alles
function medSommer(p){
  delete p.rf; if(!(p.verl>0)) return;
  p.verl = Math.max(0, p.verl - BALANCE.medizin.sommer); if(!p.verl) delete p.vl;
}

// ----- Einzelbetreuung: wenige Plätze, für Verletzte (heilen schneller) oder müde Spieler (erholen sich, trainieren aber nicht mit) -----
const betreuPlaetze = (S, vid) => BALANCE.medizin.plaetze[medStufe(S, vid)];
const betreute = (S, vid) => { const L = feldVon(S, vid, 'betreut') || []; return L.map(id=>S.spieler.find(p=>p.id===id)).filter(p=>p && p.verein===vid).slice(0, betreuPlaetze(S, vid)); };
const istBetreut = (S, p) => istMensch(S, p.verein) && (feldVon(S, p.verein, 'betreut')||[]).includes(p.id) && betreute(S, p.verein).includes(p);
function betreuen(S, p){
  const hier = betreute(S, S.eigen).map(q=>q.id), i = hier.indexOf(p.id);
  if(i>=0) hier.splice(i,1);
  else if(hier.length>=betreuPlaetze(S, S.eigen)) return 'Alle Plätze sind vergeben. Erst jemanden herausnehmen.';
  else hier.push(p.id);
  S.betreut = hier; return '';
}
const medOffen = S => spielerVon(S, S.eigen).filter(p=>p.verl>0 && p.vl && !p.vl.r);
// Montag: Wer erholt ist, macht seinen Platz frei. Auf Wunsch entscheidet die Abteilung selbst
function medWoche(S){
  const st = medStufe(S, S.eigen), b = BALANCE.medizin, nm = p => `${p.vorname} ${p.name}`, ev = [];
  if(!st) return ev;
  const v = vereinVon(S, S.eigen);
  if(S.stab.medAuto){
    medOffen(S).forEach(p=>{ rehaWaehlen(S, p, p.vl.n>=b.autoVorsichtig ? 'vorsichtig' : 'normal'); });
    const kader = spielerVon(S, S.eigen), krank = kader.filter(p=>p.verl>=2).sort((x,y)=>y.staerke-x.staerke), muede = kader.filter(p=>!p.verl && v.elf.includes(p.id) && p.frische<b.autoMuede).sort((x,y)=>x.frische-y.frische);
    S.betreut = krank.concat(muede).slice(0, betreuPlaetze(S, S.eigen)).map(p=>p.id);
    if(S.betreut.length) ev.push({typ:'medizin', text:`${STAB.medizin.namen[st-1]} betreut diese Woche ${betreute(S, S.eigen).map(nm).join(', ')}.`});
    return ev;
  }
  const fertig = betreute(S, S.eigen).filter(p=>!p.verl && p.frische>=b.erholtAb);
  S.betreut = betreute(S, S.eigen).filter(p=>!fertig.includes(p)).map(p=>p.id);
  if(fertig.length) ev.push({typ:'medizin', text:`Erholt aus der Einzelbetreuung zurück: ${fertig.map(nm).join(', ')}.`});
  return ev;
}
