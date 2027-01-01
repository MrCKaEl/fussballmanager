// ================= Eigener Matchplan ohne Oberfläche: Plan A je Gegner, Plan B für drei Lagen, Einstudieren, Auswertung =================
// Nicht verwechseln: matchplan (js/engine.js) ist der wahre Plan des Gegners, hier geht es um den Plan des Managers.
// S.mplan  = {a: Idee, wen: Gegenspieler bei „star“, fuer: Kennung des Spiels, nr: gespeicherter Plan, b:{Lage:{f, aus, sw, pr, ei}}}. Plan A gilt nur für das Spiel in fuer, Plan B bleibt stehen.
// S.mplaene = [{id, a, f, tk, b, bil:[S,U,N]}]: gespeicherte Pläne. Beides gehört dem Manager und entsteht bei Bedarf, ohne neue Formatnummer.
// S.tw.mp = {Idee: geübte Einheiten}, S.tw.mpB: geübte Einheiten für Plan B. In S.akte steht die Idee an achter Stelle.
// Computertrainer kommen gegen einen Manager auch mit Matchplan (epKi, in plan.mp von matchplan), mit derselben Wirkung im Guten wie im Schlechten. Sie wählen nur, was zu ihrer Taktik passt.
// L.ep[Seite] läuft im Spiel mit, die Auswertung landet in sp.mp[Vereins-ID]. Ohne Plan rechnet das Spiel genau wie ohne diese Datei. Werte in BALANCE.eigenplan.
const EPIDEE = { // soll: was die Idee in der Taktik einstellt
  links:    {name:'Über ihre linke Seite', text:'Dein rechter Flügel gegen ihren Linksverteidiger.', soll:{sw:'fluegel'}},
  rechts:   {name:'Über ihre rechte Seite', text:'Dein linker Flügel gegen ihren Rechtsverteidiger.', soll:{sw:'fluegel'}},
  zentrum:  {name:'Durch die Mitte', text:'Kurze Pässe durch ihr Zentrum.', soll:{sw:'kurzpass'}},
  konter:   {name:'Tief stehen und kontern', text:'Den Gegner kommen lassen und schnell umschalten.', soll:{sw:'konter', pr:-1, aus:-1}},
  pressing: {name:'Früh draufgehen', text:'Ihren Spielaufbau schon am Strafraum stören.', soll:{pr:1}},
  standards:{name:'Auf Standards setzen', text:'Ecken und Freistöße holen und nutzen.', soll:{}},
  star:     {name:'Ihren besten Mann abmelden', text:'Manndeckung, bis er schlechte Laune bekommt.', soll:{}}};
const EPGEGEN = { // dieselben Ideen, wenn der Gegner sie gegen dich spielt, und was nach epPasst dagegen hilft
  links:    ['über eure linke Seite kommen', 'Dagegen hilft eine Fünferkette oder ein stärkerer Mann links hinten.'],
  rechts:   ['über eure rechte Seite kommen', 'Dagegen hilft eine Fünferkette oder ein stärkerer Mann rechts hinten.'],
  zentrum:  ['durch eure Mitte kommen', 'Dagegen hilft hohes Pressing oder ein stärkeres Zentrum.'],
  konter:   ['tief stehen und auf Konter warten', 'Dagegen hilft, nicht zu weit aufzurücken und auf hohes Pressing zu verzichten.'],
  pressing: ['euch früh unter Druck setzen', 'Dagegen helfen lange Bälle und Konter statt Kurzpassspiel.'],
  standards:['auf Ecken und Freistöße setzen', 'Dagegen helfen Kopfballspieler in der Innenverteidigung und normaler Einsatz.'],
  star:     ['euren besten Mann abmelden', 'Ohne ihn auf dem Feld läuft der Plan ins Leere.']};
const EPLAGE = {rueckstand:'Rückstand', fuehrung:'Führung', unterzahl:'Platzverweis', remis:'Gleichstand'};
const EPREMISAB = 60; // Gleichstand gilt erst ab dieser Minute
const epArten = (S, vid) => Object.keys(EPLAGE).filter(k=>k!=='remis' || coachStufe(S, vid, 'takt')>=1); // der Gleichstand gehört erfahrenen Taktikern, js/coach.js
const epMax = S => BALANCE.eigenplan.plaetze + (coachStufe(S, S.eigen, 'takt')>=2 ? BALANCE.coach.plaetze : 0);
const EPB_VORSCHLAG = {rueckstand:{f:'4-3-3', aus:'2', pr:'1', ei:'1'}, fuehrung:{aus:'-1', sw:'konter', pr:'-1'}, unterzahl:{aus:'-1', sw:'konter', pr:'-1'}, remis:{aus:'1', pr:'1'}};
const EPSPRUCH = { // ein Satz zur Auswertung
  auf:['Die Taktiktafel bekommt einen Ehrenplatz.','Der Co-Trainer behauptet, es sei seine Idee gewesen.','So stand es auf dem Zettel, und so kam es auch.'],
  halb:['Auf dem Papier sah es besser aus, aber auf Papier ist auch kein Gegner.','Manches stand so auf dem Zettel, manches eher auf dem Bierdeckel.','Die Idee war zu erkennen, man musste nur wissen, wonach man sucht.'],
  nicht:['Der Plan liegt jetzt im Altpapier, ordentlich gefaltet.','Der Gegner hatte den Zettel offenbar nicht gelesen.','Im Training hat es geklappt. Da stand allerdings auch niemand im Weg.']};

const epSpiel = (S, sp) => sp ? [S.saison, sp.h, sp.g, istPokal(sp) ? (sp.w||'p')+sp.pk : sp.t].join('-') : '';
// Plan A für dieses Spiel, sonst null
function epPlan(S, vid, sp){ const P = feldVon(S, vid, 'mplan'); return P && EPIDEE[P.a] && P.fuer===epSpiel(S, sp) ? P : null; }
const epHatB = B => !!B && Object.values(B).some(x=>x!=='' && x!==undefined);
const epB = (S, vid) => { const P = feldVon(S, vid, 'mplan'), b = (P && P.b)||{}; return Object.fromEntries(epArten(S, vid).filter(k=>epHatB(b[k])).map(k=>[k, {...b[k]}])); };

// ----- Üben und Gewöhnung -----
const epWoche = (S, vid) => { const w = feldVon(S, vid, 'woche'); return (w && w.t===S.spieltag && feldVon(S, vid, 'tw')) || {}; }; // die alte Woche zählt nicht mehr
// Ein Tag „Matchplan“. Liefert false, wenn es gar nichts einzuüben gibt
function epUeben(S, mit){
  const P = epPlan(S, S.eigen, spielVon(S, S.eigen)), b = Object.keys(epB(S, S.eigen)).length>0;
  if(P) (S.tw.mp = S.tw.mp||{})[P.a] = (S.tw.mp[P.a]||0) + mit;
  if(b) S.tw.mpB = (S.tw.mpB||0) + mit;
  return !!P || b;
}
// Einheiten „Matchplan“, die vor dem nächsten Spiel noch im Plan stehen. Für das Pokalspiel am Mittwoch zählen nur Montag und Dienstag
function epGeplant(S){
  if(S.live || wocheFertig(S) || pokalHalt(S)) return 0;
  const plan = planJetzt(S), mehr = mehrJetzt(S, plan), ab = wocheDa(S) ? S.woche.tage.length : 0, bis = pokalDran(S) ? 2 : 5;
  return plan.reduce((a,e,i)=> i<ab || i>=bis ? a : a + (e==='mplan' ? 1 : 0) + mehr[i].filter(z=>z==='mplan').length, 0);
}
// Wie gut sitzt die Idee, 0 bis 1. dazu: noch geplante Einheiten
function epGeuebt(S, vid, a, dazu = 0){
  const b = BALANCE.eigenplan.ueben, tw = epWoche(S, vid), n = Math.min(b.stufen.length-1, ((tw.mp||{})[a]||0) + dazu), g = Math.floor(n), oben = b.stufen[Math.min(g+1, b.stufen.length-1)];
  return Math.min(1, b.stufen[g] + (n-g)*(oben-b.stufen[g]) + b.video*Math.min(2, tw.vi||0) + (coachStufe(S, vid, 'takt')>=2 ? BALANCE.coach.geuebt : 0) + b.erfahrung*Math.min(b.erfahrungMax, (feldVon(S, vid, 'akte')||[]).filter(e=>e[7]===a).length));
}
// Rechnet der gegnerische Trainer mit der Idee? 0 bis 1
function epDurchschaut(S, vid, gid, a){
  if(istMensch(S, gid)) return 0;
  const b = BALANCE.eigenplan, v = vereinVon(S, gid), t = trainerVon(S, v), akte = feldVon(S, vid, 'akte')||[], n = akte.slice(-BALANCE.gegentrainer.fenster).filter(e=>e[7]===a).length, zuletzt = akte.filter(e=>e[2]===t.i).at(-1);
  return Math.min(1, b.durch[Math.min(n, b.durch.length-1)] + (zuletzt && zuletzt[7]===a && zuletzt[6]>0 ? b.rache : 0))*Math.min(1, typVon(S, v).merkt*(1+BALANCE.coach.ki.takt*coachMehr(S, v, 'takt')));
}

// ----- Passt die Idee? -----
// Eine Seite: elf (Spieler), rolle, T (Taktik), aus (Ausrichtung). Verglichen wird immer mit dem Schnitt der eigenen Mannschaft, es geht um Stärken und Schwächen, nicht um die Klasse
function epSeite(elf, rolle, T, aus){
  const rol = p => (rolle && rolle[p.id]) || p.pos, st = p => heute(p)*eignung(p, rol(p)), feld = elf.filter(p=>rol(p)!=='TW'), schnitt = feld.reduce((a,p)=>a+st(p),0)/Math.max(1,feld.length) || 1;
  const auf = plaetze => feld.filter(p=>plaetze.includes(rol(p))), q = ps => ps.length ? ps.reduce((a,p)=>a+st(p),0)/ps.length/schnitt : 0, sf = (ps, k) => ps.length ? ps.reduce((a,p)=>a+sfStufe(p,k),0)/ps.length : 0;
  return {elf, feld, rolle, T:T||tkVon(), aus:aus||0, rol, st, auf, q, sf, schnitt, ab:feld.filter(p=>GRUPPE[rol(p)]==='AB').length};
}
const epFluegel = (a, ich, er) => { const L = a==='links', V = er.auf([L?'LV':'RV']), M = er.auf(L?['LM','LA']:['RM','RA']); return {V, M, wir:ich.auf(L?['RM','RA']:['LM','LA'])}; };
function epDecker(ich, wen){ const M = ich.T.mann||{}, fest = ich.feld.find(p=>M[p.id]===wen); return fest || ich.auf(['IV','LV','RV','DM']).sort((x,y)=>ich.st(y)-ich.st(x))[0] || null; }
// geg: Gibt der Gegner das her? wir: Haben wir die Leute dafür? Beides 0 bis 1, 0,5 ist durchschnittlich
function epPasst(a, ich, er, wen){
  const b = BALANCE.eigenplan.passt, q = (x, k) => 0.5 + (1-x)*(k||b.q); let geg = 0.5, wir = 0.5;
  if(a==='links' || a==='rechts'){ const f = epFluegel(a, ich, er);
    geg = f.V.length ? q(er.q(f.V)*0.8 + (f.M.length ? er.q(f.M) : er.q(f.V))*0.2) - (er.ab>=5 ? b.fuenfer : 0) : 0.5 + b.dreier;
    wir = f.wir.length ? 1 - q(ich.q(f.wir)) + b.sf*(ich.sf(f.wir,'tempo')) : b.niemand; }
  else if(a==='zentrum'){ const Z = er.auf(['DM','OM']), W = ich.auf(['DM','OM']);
    geg = (Z.length ? q(er.q(Z)) : 0.7) - (+er.T.pr===1 ? b.gestoert : 0); wir = W.length ? 1 - q(ich.q(W)) + b.sf*ich.sf(W,'passspiel') : b.niemand; }
  else if(a==='konter'){ const W = ich.auf(['LA','RA','ST','LM','RM']);
    geg = b.konter + b.konterAus*er.aus + (+er.T.pr===1 ? b.konterHoch : +er.T.pr===-1 ? -b.konterHoch : 0); wir = 0.4 + (W.length ? (ich.q(W)-1)*b.q/2 + b.sf*1.5*ich.sf(W,'tempo') : -0.3); }
  else if(a==='pressing'){ const H = er.auf(['IV','LV','RV','DM']);
    geg = b.pressing + (er.T.sw==='kurzpass' ? b.pressKurz : er.T.sw==='konter' ? -b.pressKurz : 0) + (1-er.q(H))*b.q; wir = 0.5 + (ich.feld.reduce((x,p)=>x+p.frische,0)/Math.max(1,ich.feld.length) - b.frisch)/50 + b.sf*ich.sf(ich.feld,'zweikampf'); }
  else if(a==='standards'){ const H = er.auf(['IV','ST']), l = stdLage(ich.elf, ich.rolle, ich.T, null);
    geg = q(er.q(H), b.q/2) + 0.1 - b.sf*er.sf(H,'kopfball')*1.5 + (+er.T.ei===1 ? 0.15 : 0); wir = l ? 0.15 + (l.eckeWert-0.9)*b.ecke + b.sf*l.freiStufe*1.5 : 0; }
  else if(a==='star'){ const s = er.elf.find(p=>p.id===wen), d = s && epDecker(ich, wen);
    geg = s ? 0.4 + (er.st(s)/er.schnitt-b.star)*b.q : 0; wir = d ? 0.5 + (ich.st(d)/er.st(s)-1)*b.q/2 + b.sf*sfStufe(d,'zweikampf') : 0; }
  return {geg:begrenzt(geg,0,1), wir:begrenzt(wir,0,1)};
}
// Die Gründe dazu als zwei kurze Sätze [Gegner, wir]
function epGruende(a, ich, er, wen){
  const pz = x => Math.round(Math.abs(x-1)*100), gegen = x => pz(x)<2 ? 'so stark wie der Schnitt ihrer Elf' : `${pz(x)} % ${x<1 ? 'schwächer' : 'stärker'} als der Schnitt ihrer Elf`, wir = x => pz(x)<2 ? 'so stark wie der Schnitt deiner Elf' : `${pz(x)} % ${x<1 ? 'schwächer' : 'stärker'} als der Schnitt deiner Elf`;
  const namen = ps => ps.map(p=>p.name).join(', ');
  if(a==='links' || a==='rechts'){ const f = epFluegel(a, ich, er), s = a==='links' ? 'Links' : 'Rechts';
    return [f.V.length ? `${f.V[0].name}: ${gegen(er.q(f.V))}${er.ab>=5 ? ', dahinter hilft eine Fünferkette' : ''}.` : `${s} verteidigt bei ihnen niemand fest.`, f.wir.length ? `${namen(f.wir)}: ${wir(ich.q(f.wir))}.` : 'Auf diesem Flügel stürmt bei dir niemand.']; }
  if(a==='zentrum'){ const Z = er.auf(['DM','OM']), W = ich.auf(['DM','OM']); return [`${Z.length ? `Ihr Zentrum: ${gegen(er.q(Z))}` : 'Ihr Zentrum ist leer'}${+er.T.pr===1 ? ', aber sie pressen hoch' : ''}.`, W.length ? `${namen(W)}: ${wir(ich.q(W))}.` : 'In deinem Zentrum steht niemand.']; }
  if(a==='konter'){ const n = ich.auf(['LA','RA','ST','LM','RM']).filter(p=>sfStufe(p,'tempo')).length; return [`Sie spielen ${AUSRICHTUNG[er.aus]}${+er.T.pr===1 ? ' und pressen hoch' : +er.T.pr===-1 ? ' und stehen tief' : ''}.`, n ? `${n===1 ? 'Ein schneller Mann' : n+' schnelle Leute'} vorn und außen.` : 'Vorn und außen hat niemand besonderes Tempo.']; }
  if(a==='pressing'){ const fr = Math.round(ich.feld.reduce((x,p)=>x+p.frische,0)/Math.max(1,ich.feld.length)); return [er.T.sw==='kurzpass' ? 'Sie bauen mit kurzen Pässen auf.' : er.T.sw==='konter' ? 'Sie schlagen den Ball weit und kontern.' : `Ihre Abwehr: ${gegen(er.q(er.auf(['IV','LV','RV','DM'])))}.`, `Frische deiner Feldspieler: ${fr}.`]; }
  if(a==='standards'){ const l = stdLage(ich.elf, ich.rolle, ich.T, null), k = er.auf(['IV','ST']).filter(p=>sfStufe(p,'kopfball')).length; return [k ? `${k===1 ? 'Ein kopfballstarker Mann' : k+' kopfballstarke Leute'} in ihrem Strafraum.` : 'Kein ausgewiesener Kopfballspieler bei ihnen.', l ? `Ecken von ${l.ecke.name}, Freistöße von ${l.frei.name}${l.freiStufe ? ' ('+'★'.repeat(l.freiStufe)+')' : ''}.` : '']; }
  const s = er.elf.find(p=>p.id===wen), d = s && epDecker(ich, wen); return [s ? `${s.name}: ${gegen(er.st(s)/er.schnitt)}.` : 'Er steht nicht in der Elf.', d ? `Beste Wahl als Bewacher: ${d.name}.` : 'Niemand kann ihn decken.'];
}
// Spielt die Mannschaft noch, was die Idee verlangt?
const epGilt = (a, T, aus, wen) => a==='links' || a==='rechts' ? T.sw==='fluegel' : a==='zentrum' ? T.sw==='kurzpass' : a==='konter' ? T.sw==='konter' && +T.pr<=0 && aus<=0 : a==='pressing' ? +T.pr===1 : a==='star' ? T.md===wen || Object.values(T.mann||{}).includes(wen) : true;
// Wirkung als Zahl: über 0 hilft der Plan, unter 0 schadet er
function epWert(p, g, x){ const b = BALANCE.eigenplan, n = b.anteil; return begrenzt((n.geg*p.geg*(1-b.durchWirkung*x) + n.wir*p.wir + n.ueben*g - b.mitte)*b.wucht, b.min, b.max); }
const epUrteil = w => w>=BALANCE.eigenplan.auf ? 'auf' : w>=BALANCE.eigenplan.halb ? 'halb' : 'nicht';
const epFaktoren = (a, w) => BALANCE.eigenplan.wirkt[a].map(k=>1+k*w);

// ----- Taktik einstellen -----
// T: Taktik mit ausrichtung (vor dem Spiel) oder L.tk mit set(aus) im Spiel
function epEinstellen(T, a, wen, aus, setAus){
  const s = EPIDEE[a].soll; if(s.sw) T.sw = s.sw; if(s.pr!==undefined) T.pr = s.pr; if(s.aus!==undefined && aus>0) setAus(0);
  if(a==='star' && !Object.values(T.mann||{}).includes(wen)) T.md = wen;
}
const epStars = r => r.G.elf.filter(p=>p.pos!=='TW').sort((x,y)=>heute(y)+1.5*((y.sn||[])[1]||0)-heute(x)-1.5*((x.sn||[])[1]||0)).slice(0,5);
function epWaehlen(S, a, r, wen){
  const P = S.mplan = S.mplan||{}, T = taktikVon(vereinVon(S, S.eigen)); if(P.a==='star' && T.md===P.wen) T.md = null; // die alte Bewachung endet mit dem Plan
  delete P.nr; delete P.wen;
  if(!a){ delete P.a; delete P.fuer; return; }
  Object.assign(P, {a, fuer:epSpiel(S, r.sp)}); if(a==='star') P.wen = wen || epStars(r)[0].id;
  epEinstellen(T, a, P.wen, T.ausrichtung, x=>{ T.ausrichtung = x; });
}
function epBSetzen(S, lage, feld, wert){ const P = S.mplan = S.mplan||{}, b = P.b = P.b||{}, x = b[lage] = {...b[lage]}; if(wert==='') delete x[feld]; else x[feld] = wert; if(!epHatB(x)) delete b[lage]; }
// Gespeicherte Pläne
function epSpeichern(S){
  const P = S.mplan, v = vereinVon(S, S.eigen), T = tkVon(taktikVon(v)), L = S.mplaene = S.mplaene||[]; if(L.length>=epMax(S)) return null;
  const x = {id:1+Math.max(0, ...L.map(y=>y.id)), a:P.a, f:v.formation, tk:{sw:T.sw, pr:+T.pr, af:+T.af, ei:+T.ei, ausrichtung:taktikVon(v).ausrichtung}, b:epB(S, S.eigen), bil:[0,0,0]};
  L.push(x); P.nr = x.id; return x;
}
function epLaden(S, id, r){
  const x = (S.mplaene||[]).find(y=>y.id===id), v = vereinVon(S, S.eigen); if(!x) return false;
  epWaehlen(S, x.a, r); if(v.formation!==x.f) elfOrdnen(S, v, x.f); Object.assign(taktikVon(v), x.tk);
  S.mplan.b = JSON.parse(JSON.stringify(x.b||{})); S.mplan.nr = id; return true;
}

// ----- Vor dem Spiel: dieselbe Rechnung mit dem, was der Scout vermutet. r: gegnerBericht -----
function epVorschau(S, r, a, wen, dazu){
  const v = vereinVon(S, S.eigen), ich = epSeite(r.W.elf, feldRollen(S, v), tkVon(taktikVon(v)), taktikVon(v).ausrichtung), er = epSeite(r.G.elf, r.G.rolle, r.tk, r.ausG), p = epPasst(a, ich, er, wen), g = epGeuebt(S, S.eigen, a, dazu), x = epDurchschaut(S, S.eigen, r.gid, a);
  return {...p, g, x, w:epWert(p, g, x), gruende:epGruende(a, ich, er, wen)};
}
// Faktoren [Angriff, Abwehr, Standards] für die Prognose, noch geplante Einheiten zählen mit
function epPrognose(S, sp, gid, T, aus, W, rolle, G, gRolle, gT, gAus){
  const P = epPlan(S, S.eigen, sp); if(!P || !epGilt(P.a, T, aus, P.wen)) return [1,1,1];
  return epFaktoren(P.a, epWert(epPasst(P.a, epSeite(W.elf, rolle, T, aus), epSeite(G.elf, gRolle, gT, gAus), P.wen), epGeuebt(S, S.eigen, P.a, epGeplant(S)), epDurchschaut(S, S.eigen, gid, P.a)));
}

// Siegchance laut Bericht, wenn diese Idee gespielt wird und sonst alles bleibt
function epChance(S, r, a, wen){
  const T = taktikVon(vereinVon(S, S.eigen)), alt = JSON.stringify(T), P = S.mplan; S.mplan = {a, wen, fuer:epSpiel(S, r.sp)};
  epEinstellen(T, a, wen, T.ausrichtung, x=>{ T.ausrichtung = x; }); const x = gegnerBericht(S, r.G).prognose;
  Object.keys(T).forEach(k=>delete T[k]); Object.assign(T, JSON.parse(alt)); if(P) S.mplan = P; else delete S.mplan;
  return x;
}

// ----- Matchpläne der Computertrainer -----
// Mit welcher Idee kommt der Trainer von v gegen den Manager, sonst null. Er kennt dessen letztes Spiel und die übliche Elf, nicht die heutige Aufstellung. Nur fester Zufall (planZufall)
function epKi(S, v, plan){
  if(S.mini) return null; // im Länderspiel hat auch der Manager keinen Matchplan
  const b = BALANCE.eigenplan.ki, mid = gegnerMensch(S, v), typ = typVon(S, v), z = k => planZufall(S, v.id, 30+k); if(!mid || z(0)>=typ.plan) return null;
  const m = spielerMap(S), werte = (vid, f, ohne) => { const x = besteAufstellung(S, vid, f, true, ohne); return {...x, W:werteVonIds(S, x.elf, m, x.rolle)}; }, er = werte(mid, vereinVon(S, mid).formation), ich = werte(v.id, plan.formation, plan.ohne);
  const l = (feldVon(S, mid, 'akte')||[]).at(-1), T = tkVon(plan.tk), aus = kiAusrichtung(ich.W, er.W, 0, 0, plan), A = epSeite(ich.W.elf, ich.rolle, T, aus), B = epSeite(er.W.elf, er.rolle, tkVon(l ? {sw:l[3], pr:l[4]} : {}), l ? l[5] : 0);
  const star = B.feld.slice().sort((x,y)=>B.st(y)-B.st(x))[0]; let best = null;
  Object.keys(EPIDEE).forEach((a,i)=>{ const wen = a==='star' && star ? star.id : undefined; if(a==='star' ? !star : !epGilt(a, T, aus)) return;
    const p = epPasst(a, A, B, wen), w = (2*p.geg+p.wir)/3 + (z(i+1)-0.5)*b.irrtum*(1-typ.blick); if(!best || w>best.w) best = {w, a, wen}; });
  return best && best.w>=b.ab ? {a:best.a, ...(best.wen!==undefined ? {wen:best.wen} : {}), g:b.geuebt[0]+z(9)*(b.geuebt[1]-b.geuebt[0])} : null;
}
// Faktoren [Angriff, Abwehr, Standards] des Gegners für die Prognose, soweit der Scout den Plan kennt. W: wir, G: sie
function epPrognoseKi(mp, W, rolle, T, aus, G, gRolle, gT, gAus){
  if(!mp || !epGilt(mp.a, gT, gAus, mp.wen) || (mp.wen!==undefined && !W.elf.some(p=>p.id===mp.wen))) return [1,1,1];
  return epFaktoren(mp.a, epWert(epPasst(mp.a, epSeite(G.elf, gRolle, gT, gAus), epSeite(W.elf, rolle, T, aus), mp.wen), mp.g, 0));
}
// Im Spiel: Greift der Plan, lässt der Trainer die Finger von der Taktik. Greift er nicht, gibt er ihn auf
const epKiPlan = (L, s) => { const e = L.ep && L.ep[s]; return e && e.ki && !e.vorbei && e.jetzt!==undefined ? e : null; };
const epKiHaelt = (L, s) => { const e = epKiPlan(L, s); return !!e && e.jetzt>=BALANCE.eigenplan.halb; };
function epKiAufgeben(L, s, min, t){
  const e = epKiPlan(L, s); if(!e) return; e.vorbei = min; if(e.a==='star') L.tk[s].md = null;
  if(L.ticker) L.ticker.push([min, 'tk', s, `wirft den Matchplan über den Haufen. ${trainerName(t)} sucht den Papierkorb`]);
}

// ----- Im Spiel -----
// plan: wahre Pläne der Computergegner aus matchplan, null bei Managern
function epStart(S, sp, L, plan){
  const e = [sp.h, sp.g].map((vid,s)=>{ if(!istMensch(S, vid)){ const mp = plan && plan[s] && plan[s].mp; return mp ? {ki:1, a:mp.a, wen:mp.wen, g:mp.g, x:0, b:{}, z:[0,0,0,0], weg:[]} : null; } const P = epPlan(S, vid, sp), b = epB(S, vid); if(!P && !Object.keys(b).length) return null;
    return {...(P ? {a:P.a, wen:P.wen, nr:P.nr, g:epGeuebt(S, vid, P.a), x:epDurchschaut(S, vid, s ? sp.h : sp.g, P.a)} : {}), b, bg:(epWoche(S, vid).mpB||0)>0, z:[0,0,0,0], weg:[]}; });
  if(e.some(Boolean)) L.ep = e;
}
const epLagen = (sp, L, s) => { const d = (s ? -1 : 1)*(sp.th-sp.tg); return [d<0 && 'rueckstand', d>0 && 'fuehrung', L.elf[s].length<11 && L.elf[s].length<L.elf[1-s].length && 'unterzahl', d===0 && L.min>=EPREMISAB && 'remis'].filter(Boolean); };
// Läuft Plan A gerade? Steht der Mann nicht auf dem Feld, den er abmelden soll, ruht der Plan ohne Wirkung
const epLaeuft = (L, s) => { const e = L.ep && L.ep[s]; return !!e && !!e.a && !e.vorbei && epGilt(e.a, L.tk[s], L.aus[s], e.wen) && (e.a!=='star' || L.elf[1-s].includes(e.wen)); };
// Je Phase: Faktoren für Seite s, null ohne Plan. W: Werte beider Seiten
function epPhase(S, sp, L, s, W, len){
  const e = L.ep && L.ep[s], b = BALANCE.eigenplan; if(!e) return null;
  let f = [1,1,1]; const T = L.tk[s];
  delete e.jetzt;
  if(epLaeuft(L, s)){
    const p = epPasst(e.a, epSeite(W[s].elf, L.rolle[s], T, L.aus[s]), epSeite(W[1-s].elf, L.rolle[1-s], L.tk[1-s], L.aus[1-s]), e.wen), w = epWert(p, e.g, e.x), z = e.z;
    f = epFaktoren(e.a, w); z[0] += len; z[1] += p.geg*len; z[2] += p.wir*len; z[3] += w*len; e.jetzt = w;
    if(L.ticker && (L.min===b.meldet[0] || L.min===b.meldet[1])){ const u = epUrteil(w); if(u!==e.u){ e.u = u; L.ticker.push([L.min, 'tk', s, `${{auf:'kommt mit dem Matchplan durch', halb:'setzt den Matchplan nur teilweise um', nicht:'kommt mit dem Matchplan nicht durch'}[u]}: ${e.ki ? EPGEGEN[e.a][0] : EPIDEE[e.a].name}`]); } }
  }
  if(e.schub && L.min<e.schub.bis){ const x = 1 + b.schub*(e.bg ? 1 : b.ungeuebt), vorn = e.schub.k==='rueckstand' || e.schub.k==='remis'; f = [f[0]*(vorn ? x : 1), f[1]*(vorn ? 1 : x), f[2]]; }
  return f;
}
// Plan B auslösen oder mit k='a' zu Plan A zurück
function epAusloesen(S, k){
  const L = S.live.L, sp = liveSpiel(S), s = liveSeite_(S), e = L.ep && L.ep[s], T = L.tk[s], B = e && e.b[k]; if(!e || (k==='a' ? !e.a : !B)) return false;
  const setAus = a => { if(a!==L.aus[s]){ L.aus[s] = a; sp.taktik.push([L.min, s, a]); } };
  if(k==='a') epEinstellen(T, e.a, e.wen, L.aus[s], setAus);
  else {
    if(B.f && B.f!==formationVon(L.elf[s].map(id=>spielerMap(S)[id]), L.rolle[s])) umstellen(S, sp, L, s, B.f, L.min);
    if(B.aus!==undefined) setAus(+B.aus); if(B.sw) T.sw = B.sw; if(B.pr!==undefined) T.pr = +B.pr; if(B.ei!==undefined) T.ei = +B.ei;
    if(epLagen(sp, L, s).includes(k) && !e.weg.some(x=>x[1]===k)) e.schub = {k, bis:L.min+BALANCE.eigenplan.schubMinuten}; // nur einmal je Lage und nur, wenn die Lage auch da ist
  }
  e.weg.push([L.min, k, sp.th, sp.tg]);
  L.ticker.push([L.min, 'tk', s, k==='a' ? `kehrt zum Plan A zurück: ${EPIDEE[e.a].name}` : `zieht den Plan B für ${k==='unterzahl' ? 'den Platzverweis' : k==='fuehrung' ? 'die Führung' : k==='remis' ? 'den Gleichstand' : 'den Rückstand'} aus der Tasche`]);
  return true;
}
// Nach dem Abpfiff: Auswertung am Spiel, Bilanz am gespeicherten Plan
function epEnde(S, sp, L){
  (L.ep||[]).forEach((e,s)=>{ if(!e) return; const vid = s ? sp.g : sp.h, [n, geg, wir, w] = e.z, r = x => Math.round(x*1000)/1000;
    if(e.a || e.weg.length) (sp.mp = sp.mp||{})[vid] = {...(e.a ? {a:e.a, wen:e.wen, ...(e.vorbei ? {vorbei:e.vorbei} : {}), n, g:r(e.g), x:r(e.x), ...(n ? {geg:r(geg/n), wir:r(wir/n), w:r(w/n)} : {})} : {}), weg:e.weg};
    const x = e.nr && (feldVon(S, vid, 'mplaene')||[]).find(y=>y.id===e.nr), d = (s ? -1 : 1)*heimDiff(sp); if(x) x.bil[d>0 ? 0 : d===0 ? 1 : 2]++; });
}
