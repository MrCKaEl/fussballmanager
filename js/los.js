// ================= Auslosung und Gegnerporträt ohne Oberfläche =================
// Die Paarungen stehen längst fest (auslosen, js/pokal.js), die Auslosung zeigt sie nur in einer spannenden Reihenfolge. Gezeigt wird je Manager und Runde einmal:
// S.manager[i].los = {pokal|cl|el|ec: 'Saison-Runde'}. Fehlt der Eintrag (ältere Stände), kommt die laufende Runde noch einmal dran. Keine neue Formatnummer.
// art: 'los' aus dem Topf, 'fest' ohne Ziehung (Finale, Achtelfinale der internationalen Wettbewerbe), 'phase' die Gegner der Ligaphase.
const LOSFEE = ['Gelost wird von einem früheren Nationaltorwart. Danebengegriffen hat er schon öfter, heute geht es nicht.','Es lost der Landesmeister im Kugelstoßen. Die Kugeln sind ihm eindeutig zu leicht.','Es lost ein Lottomoderator im Ruhestand. Aus Gewohnheit kündigt er eine Zusatzzahl an.',
  'Es lost ein Schiedsrichter aus der Kreisliga. Vor jeder Kugel schaut er auf die Uhr.','Es lost der Hausmeister des Verbands. Nur er hat den Schlüssel zur Lostrommel.','Es lost der Gewinner eines Preisausschreibens. Eigentlich wollte er den Rasenmäher.','Es lost ein Schlagersänger. Er hat schriftlich zugesagt, nicht zu singen.',
  'Es lost ein Bäckermeister. Er knetet jede Kugel kurz durch, das ist erlaubt.','Es lost ein Zauberkünstler. Der Notar sitzt heute näher dran als sonst.','Es lost ein Bergsteiger. Aus dieser Höhe hat er noch nie gelost, sagt er, und meint die Bühne.','Es lost ein Tierpfleger. Er greift hinein, ohne zu zögern.','Es lost ein pensionierter Lehrer. Gezogen wird nach Sitzordnung, behauptet er.'];
const losKey = C => `${C.saison}-${C.runde}`;
const losArt = (C, R) => R.liga ? 'phase' : R.s===4 || R.achtel ? 'fest' : 'los';
const losRunde = (C, R) => R.liga ? 'Ligaphase' : rundeKurz(R);
const losName = C => C.w ? EURO[C.w].name : 'Pokal';
// Das eigene offene Spiel der laufenden Runde. Relegation und Rückspiele werden nicht gelost
function losSpiel(S, C, vid){ const R = !C || C.w==='rel' || C.sieger || !C.termine ? null : planVon(C)[C.runde]; return R && R.bein!==2 && !(R.liga>1) ? C.spiele.find(sp=>sp.pk===C.runde && sp.th===null && spieltMit(sp, vid)) : undefined; }
const losGesehen = (S, C) => ((S.manager[S.aktiv].los||{})[C.w||'pokal'])===losKey(C);
// Der nächste Wettbewerb, dessen Auslosung der Manager noch nicht gesehen hat
const losOffen = S => bewerbe(S).find(C=>losSpiel(S, C, S.eigen) && !losGesehen(S, C));
function losMerken(S, C){ const m = S.manager[S.aktiv]; m.los = {...m.los, [C.w||'pokal']:losKey(C)}; }

// Reihenfolge der Ziehung: fest je Runde, die eigene Paarung weder ganz am Anfang noch am Schluss, wenn genug Lose da sind
function losFolge(S, C, vid){
  const r = trainerSaat(`los${losKey(C)}${C.w||''}${vid}`), alle = C.spiele.filter(sp=>sp.pk===C.runde), meins = alle.find(sp=>spieltMit(sp, vid)), rest = alle.filter(sp=>sp!==meins).map(sp=>[r(), sp]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const n = alle.length, platz = n<4 ? Math.floor(r()*n) : 2+Math.floor(r()*Math.min(n-3, Math.ceil(n*0.6))); rest.splice(platz, 0, meins);
  return {folge:rest, platz, fee:LOSFEE[Math.floor(r()*LOSFEE.length)]};
}
// Gegner der Ligaphase in der Reihenfolge der Spieltage: [{r: Runde, heim, vid}]
function losPhase(S, C, vid){
  const erste = planVon(C).findIndex(R=>R.liga); return (C.folge||[]).map((l,i)=>{ const p = l.map(x=>x.map(j=>C.liste[j])).find(x=>x.includes(vid)); return p && {r:erste+i, heim:p[0]===vid, vid:p[0]===vid ? p[1] : p[0]}; }).filter(Boolean);
}

// ----- Porträt -----
// Wie das Duell auf dem Papier aussieht. d: Vorsprung des Managers in Stärkepunkten
const LOSDUELL = [[9,'Klare Sache, sagt das Papier. Papier hat noch nie einen Zweikampf gewonnen.'],[4,'Ihr seid Favorit. Das wissen die auch und freuen sich schon.'],[-4,'Ein Duell auf Augenhöhe.'],[-9,'Sie sind stärker besetzt. Ein guter Tag müsste her, am besten eurer.'],[-99,'Auf dem Papier habt ihr keine Chance. Genau für solche Spiele wurde der Pokal erfunden.']];
// Tabellenplatz in der eigenen oder einer schlanken Liga: {platz, von, z} oder null
function gegnerPlatz(S, v){
  const id = v.src||v.id, L = ligaVon(S, id), tab = L ? L.klubs.some(x=>x.id===id) && auslandTabelle(L) : id[0]==='v' && tabelle(S), i = tab ? tab.findIndex(x=>x.id===id) : -1; return i<0 || !tab[i].sp ? null : {platz:i+1, von:tab.length, z:tab[i]};
}
const gegnerLiga = (S, v) => { const L = v.src && ligaVon(S, v.src); return L && LAND[L.land] ? (L.klubs.some(x=>x.id===v.src) ? LAND[L.land].name : v.liga) : v.liga || LAND[ligaKey(S)].name; };
function gegnerInfo(S, C, vid, ich){
  const v = vereinVon(S, vid), id = v.src||v.id, L = ligaVon(S, id), ort = ortVon(v), b = [], name = x => vereinVon(S, x).name, hat = (sym, text) => b.push([sym, text]), voriges = S.saison-1, landHier = pyramide(ligaKey(S))[0];
  const eigen = vereinVon(S, ich), d = kraftVon(S, ich)-kraftVon(S, vid), land = v.gleich ? v.land : landHier;
  if(istDerby(eigen, v)) hat('fans', 'Ein Derby. Mehr Vorbereitung braucht die Kurve nicht.');
  // Titel
  const titel = (S.eurosieger||[]).filter(x=>x.name===v.name), T = titel.find(x=>x.saison===voriges); if(T) hat('schale', T.w===C.w ? 'Titelverteidiger in diesem Wettbewerb.' : `Hat in der letzten Saison ${EURO[T.w].die} gewonnen.`);
  const pokale = (S.pokalsieger||[]).filter(x=>x.name===v.name && (x.land||'GER')===land); if(pokale.some(x=>x.saison===voriges)) hat('pokal', C.w ? 'Amtierender Pokalsieger seines Landes.' : 'Der Titelverteidiger.'); else if(pokale.length) hat('pokal', `Pokalsieger ${saisonText(pokale.at(-1).saison)}.`);
  const letzte = S.historie.at(-1), meister = L ? (L.chronik.at(-1)||[])[1]===id && L.chronik.at(-1)[0]===voriges : id[0]==='v' && letzte && letzte.saison===voriges && vereinVon(S, letzte.meister)===v; if(meister) hat('schale', L && L.land!==landHier && !v.gleich ? `${meisterVon(L.land)} der letzten Saison.` : v.gleich ? `Amtierender Meister ${landInfo(v.land).aus}.` : 'Amtierender Meister.');
  // Was in diesem Wettbewerb bisher geschah
  const weg = C.spiele.filter(sp=>sp.pk<C.runde && sp.th!==null && spieltMit(sp, vid)); let opfer = null, elf = 0;
  weg.forEach(sp=>{ const g = sp.h===vid ? sp.g : sp.h, R = planVon(C)[sp.pk]; if(R.liga || sp.bein===1 || pokalSieger(sp)!==vid) return; if(sp.elf) elf++; const x = kraftVon(S, g)-kraftVon(S, vid); if(x>3 && (!opfer || x>opfer.x)) opfer = {x, g, sp, R}; });
  if(opfer){ const h = opfer.sp.h===vid, e = opfer.sp; hat('blitz', `Favoritenschreck: ${rundeKurz(opfer.R)}, ${h ? e.th : e.tg}:${h ? e.tg : e.th} gegen ${name(opfer.g)}${e.elf ? ', nach Elfmeterschießen' : ''}.`); }
  if(elf>1 || elf && !(opfer && opfer.sp.elf)) hat('ball', elf>1 ? `Schon ${elf} Elfmeterschießen in diesem Wettbewerb gewonnen.` : 'Hat hier schon ein Elfmeterschießen gewonnen. Üben schadet nicht.');
  const zu0 = weg.filter(sp=>(sp.h===vid ? sp.tg : sp.th)===0).length; if(!C.w && weg.length>1 && zu0===weg.length) hat('elf', 'In diesem Pokal noch ohne Gegentor.');
  // Bekannte aus der eigenen Liga
  const duelle = S.spiele.filter(sp=>sp.th!==null && spieltMit(sp, ich) && spieltMit(sp, vid)); if(duelle.length) hat('tabelle', `In der Liga diese Saison: ${duelle.map(sp=>sp.h===ich ? `${sp.th}:${sp.tg} zu Hause` : `${sp.tg}:${sp.th} auswärts`).join(', ')}.`);
  const P = gegnerPlatz(S, v); if(P && P.z.sp>4){ if(P.platz===1) hat('schale', 'Tabellenführer seiner Liga.'); else if(P.platz>P.von-3) hat('training', 'Steckt tief im Abstiegskampf. Für den Kopf ist so ein Spiel eine Pause.'); if(P.z.tp/P.z.sp>=2.2) hat('ball', `Trifft gern: ${P.z.tp} Tore in ${P.z.sp} Ligaspielen.`); else if(P.z.tm/P.z.sp<=0.8) hat('elf', `Schwer zu knacken: ${P.z.tm} Gegentore in ${P.z.sp} Ligaspielen.`); }
  if(klein(v) && v.plaetze<=eigen.plaetze/5) hat('stadion', `${v.plaetze.toLocaleString('de-DE')} Plätze. Bei euch wäre das ein Block.`); else if(v.plaetze>=60000 && v.plaetze>eigen.plaetze*1.3) hat('stadion', `${v.plaetze.toLocaleString('de-DE')} Plätze. Dagegen wirkt euer Stadion gemütlich.`);
  const kader = v.elf && v.elf.length!==undefined ? spielerVon(S, vid) : [], alter = kader.length ? mittel(kader.map(p=>p.alter)) : 0, star = kader.filter(p=>!fehltHeute(S,p)).sort((a,b)=>b.staerke-a.staerke)[0], mensch = istMensch(S, vid);
  if(alter && alter<24) hat('jugend', 'Eine sehr junge Mannschaft. Nervös werden sie erst, wenn man es ihnen erklärt.'); else if(alter>28) hat('uhr', 'Eine erfahrene Mannschaft. Die Beine sind langsamer, die Tricks nicht.');
  const trainer = kader.length && !mensch && v.stil ? trainerVon(S, v) : null; if(b.length<2 && trainer) hat('leute', `Trainer ${trainerName(trainer)}: ${TRAINERTYP[trainer.c].text}`);
  return {v, ort, liga:gegnerLiga(S, v), platz:P, trainer, stil:mensch ? null : v.stil, star, alter, duell:LOSDUELL.find(([ab])=>d>=ab || ab===-99)[1], besonders:b.slice(0,4)};
}
