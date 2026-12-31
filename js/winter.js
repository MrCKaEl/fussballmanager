// ================= Winterpause nach dem letzten Spieltag des Jahres (WINTER): Urlaub, Hallenturnier, Trainingslager, Testspiele (ohne Oberfläche, in Node ladbar) =================
// S.winter = {saison, schritt, urlaub, lager, pensum, tests, einsatz, halle, feier, fans, lauf, fertig, log}: Stand der Planung, gehört dem Manager.
// Offen ist die Pause, solange S.spieltag WINTER+1 ist und die Trainingswoche noch nicht läuft. Den Ablauf rechnet js/pause.js Tag für Tag aus winterSchritte und schreibt das Protokoll,
// wer nicht plant, bekommt am Montag eine einfache Pause (winterNachholen). Die Computervereine erholen sich in winterLiga.
// Die Nachwirkung des Lagers rechnet lagerStand in js/saison.js. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.winter.
// Je nach Länge der Pause passt anders viel hinein, winterMass liefert den passenden Plan: Tage vor dem ersten Spieltag des neuen Jahres.
// halle, fans, feier, frei (Urlaubsbeginn): Abstand zum letzten Spiel in Tagen. heilt: zählt für Verletzte wie so viele Spiele. zurueck und n (Zahl der Testspiele) in der Reihenfolge kurz, normal, lang
const WINTERMASS = [
  {ab:35, zurueck:[17,13,10], tests:[13,10,7], n:[3,2,1], halle:6, fans:8, feier:11, frei:14, heilt:4, name:['Eine gute Woche','Zwei Wochen','Knapp drei Wochen']}, // auch die alten Termine, js/kalender.js
  {ab:27, zurueck:[17,13,10], tests:[13,10,7], n:[3,2,1], halle:3, fans:2, feier:1, frei:4, heilt:3, name:['Eine Woche','Elf Tage','Zwei Wochen']},
  {ab:0,  zurueck:[13,10,7],  tests:[10,6],    n:[2,1,0], halle:3, fans:2, feier:1, frei:4, heilt:2, name:['Nur die Feiertage','Eine Woche','Zehn Tage']}];
const winterMass = () => WINTERMASS.find(m=>WINTERTAGE>=m.ab), URLAUBE = ['kurz','normal','lang'];
const urlaubStart = () => WINTERTAGE-winterMass().frei;
const URLAUB = {
  kurz:  {text:'Zwischen Gans und Raketen, dann wird wieder gelaufen. Die Beine bleiben im Rhythmus, die Laune eher nicht.', wirkt:'kaum Verlust an Eingespieltheit, Trainingspunkte für die nächste Aufwertung. Dafür müde Beine und bei manchen schlechtere Moral'},
  normal:{text:'Weihnachten zu Hause, dann geht es los, bevor der Baum nadelt.', wirkt:'etwas Moral, etwas Rost'},
  lang:  {text:'Die Familien der Spieler schicken dir Blumen, der Fitnesstrainer eine Beschwerde.', wirkt:'frische Beine und gute Moral, dafür deutlich weniger eingespielt und mehr Weihnachtsspeck'}};
URLAUBE.forEach((k,i)=>Object.defineProperties(URLAUB[k], {zurueck:{get:()=>winterMass().zurueck[i]}, tests:{get:()=>winterMass().n[i]}, name:{get:()=>winterMass().name[i]}}));
const WINTERLAGER = {
  heim:     {name:'Zu Hause bleiben', text:'Schneeregen, Kunstrasen, Tee aus der Thermoskanne.', wirkt:'keine besondere Wirkung, kostet nichts'},
  sonne:    {name:'Trainingslager in Andalusien', text:'Neunzehn Grad und ein Rasen wie ein Billardtisch. Zeugwart Pahl hat schon gepackt.', wirkt:'eingespielt, gute Moral und acht Spieltage lang etwas stärker'},
  kondition:{name:'Schneelager im Erzgebirge', text:'Skilanglauf, Holzhacken, Linseneintopf. Handyempfang nur auf dem Gipfel.', wirkt:'acht Spieltage lang in der letzten halben Stunde deutlich stärker und weniger Frischeverlust, dafür müde Beine und Verletzungsgefahr'},
  klausur:  {name:'Klausur in der Sportschule', text:'Videostudium, Laufwege, Etagenbetten. Um zehn geht das Licht aus.', wirkt:'etwas stärker und ein großer Schritt in der Fähigkeit, die gerade im Spezialtraining dran ist. Einigen schlägt es auf die Laune'},
  golf:     {name:'Einladung an den Golf', text:'Sieben Sterne, ein Kamelrennen und ein Testspiel vor 300 Zuschauern, davon 280 eingeladen.', wirkt:'bringt Geld, kostet Frische und viel Sympathie in der Kurve'}};
const FEIER = {
  keine: {name:'Keine Feier', text:'Du wünschst per Rundmail frohe Weihnachten.', log:'Die Rundmail zu Weihnachten hat zwei Antworten bekommen. Eine war eine Abwesenheitsnotiz.'},
  kegeln:{name:'Kegelabend im Vereinsheim', text:'Grünkohl, neun Kegel, ein Pokal aus Plastik.', log:'Zeugwart Pahl gewinnt das Kegeln zum sechsten Mal in Folge und hält eine Rede.'},
  nobel: {name:'Sternekoch im Schlosshotel', text:'Sieben Gänge, kleine Portionen. Die Boulevardpresse wartet am Parkplatz.', log:'Sieben Gänge, danach hält Busfahrer Lüdemann auf Wunsch der Mannschaft am Drive-in.'}};
const WINTERFANS = {
  singen:  {name:'Weihnachtssingen im Stadion', text:'Kerzen, Glühwein, zwanzigtausend schiefe Stimmen.', log:'Bei „Stille Nacht“ wird es im Stadion zum ersten Mal in dieser Saison still.'},
  klinik:  {name:'Besuch in der Kinderklinik', text:'Kostet nichts außer einem Nachmittag.', log:'Aus einer Stunde werden drei. Der Torwart verliert gegen eine Achtjährige im Tischkicker.'},
  kalender:{name:'Adventskalender der Kurve', text:'Hinter jedem Türchen ein Spieler mit einer Aufgabe der Fans.', log:'Hinter Türchen zwölf singt der Kapitän das Vereinslied. Allein. Alle vier Strophen.'}};
// Kleine Geschichten ohne große Folgen: [wann, für welche Spieler, Text, Wirkung]. Ohne Spieler betrifft es den Verein.
// wann: advent, fest (zwischen den Jahren), neujahr oder rueckkehr (kurz nach dem Urlaub)
const WINTERGESCHICHTE = [
  ['rueckkehr', p=>p.alter<=28, p=>`${p.name} kehrt mit Schnauzbart zurück. Der Mannschaftsrat berät.`],
  ['fest', p=>p.pos!=='TW', p=>`${p.name} postet ein Bild von der Skipiste. Laut Vertrag verboten, laut ${p.name} ein sehr steiler Spaziergang.`],
  ['fest', p=>p.alter>=24 && p.moral<3, p=>`${p.vorname} ${p.name} ist über Weihnachten Vater geworden und strahlt, soweit die Augenringe es zulassen.`, p=>{ p.moral++; }],
  ['rueckkehr', p=>p.alter<=21 && p.form<2, p=>`${p.vorname} ${p.name} hat im Urlaub jeden Tag allein trainiert. Die Nachbarn haben es per Video dokumentiert.`, p=>{ p.form++; }],
  ['rueckkehr', p=>p.alter>=31, p=>`${p.name} schenkt jedem Mitspieler eine Faszienrolle. Mit Widmung.`],
  ['advent', null, ()=>'Beim Wichteln zieht Frau Behrens aus der Geschäftsstelle eine Taktiktafel. Zum dritten Mal.'],
  ['neujahr', null, ()=>'Der Präsident braucht für die Neujahrsansprache 48 Minuten. Die drei Minuten Nachspielzeit gehen in Ordnung.'],
  ['advent', null, ()=>'Der Platzwart hat die Eckfahnen mit Lichterketten geschmückt. Abnehmen darf sie nur er.'],
  ['fest', null, ()=>'Ein Fan hat dir einen Schal gestrickt. Er ist vier Meter lang und in den Farben des Nachbarvereins.']];

const winterOffen = S => mitPause() && S.spieltag===WINTER+1 && !amSpieltag(S) && !wocheDa(S) && !(S.winter && S.winter.saison===S.saison && S.winter.fertig);
function winterVon(S){
  if(!S.winter || S.winter.saison!==S.saison) S.winter = {saison:S.saison, schritt:0, urlaub:'normal', lager:'heim', tests:['dorf','zweite','dorf'], einsatz:'elf', halle:false, feier:'kegeln', fans:[], fertig:false};
  return S.winter;
}
// Termine der Testspiele in Tagen vor dem nächsten Spieltag. Ein langer Urlaub kostet die früheren
const winterTests = x => { const T = winterMass().tests, ab = T.length - URLAUB[x.urlaub].tests; return T.map((tag,i)=>({tag, i, art:x.tests[i]})).slice(ab); };
const lagerBeginn = x => Math.min(12, URLAUB[x.urlaub].zurueck-1);
const golfErloes = v => tsdRund(BALANCE.winter.golfSockel + v.ansehen*BALANCE.winter.golfJeAnsehen);
function winterKosten(S, v){
  const x = winterVon(S), B = BALANCE.winter; let ein = 0, aus = B.lager[x.lager].kosten + B.feier[x.feier].kosten;
  if(x.lager==='golf') ein += golfErloes(v);
  if(x.halle) ein += B.halle.antritt;
  testErloes(S, v, winterTests(x).map(t=>t.art)).forEach(e=>{ if(e>0) ein += e; else aus -= e; });
  x.fans.forEach(k=>{ aus += B.fans[k].kosten; });
  return {ein, aus};
}
// So viel Frische fehlt dem Stamm am 18. Spieltag ungefähr
function winterLast(S){
  const x = winterVon(S), B = BALANCE.winter;
  return Math.max(0, B.urlaub[x.urlaub].last + B.lager[x.lager].last + vorbPensum(x).last + (x.halle ? B.halle.last : 0) + winterTests(x).reduce((a,t)=>a+BALANCE.saison.test[t.art].last,0)*(x.einsatz==='alle' ? BALANCE.saison.alleLast : 1));
}
// Wochen ohne Spiel: Verletzungen heilen, Topform und Formtief verblassen. Liefert, wer wieder fit ist
function winterRuhe(ps){
  return ps.filter(p=>{ p.form = Math.trunc(p.form/2); delete p.rf; if(!(p.verl>0)) return false;
    p.verl = Math.max(0, p.verl-winterMass().heilt); if(p.verl) return false;
    delete p.vl; return true; });
}
// Pause der Computervereine, einmal je Saison nach dem 17. Spieltag
function winterLiga(S){
  if(!mitPause() || S.spieltag!==WINTER+1 || S.winterLiga===S.saison || amSpieltag(S) || !S.manager.some(m=>{ const w = feldVon(S, m.verein, 'woche'); return !(w && w.t===WINTER+1); })) return;
  S.winterLiga = S.saison;
  const ps = S.spieler.filter(p=>!istMensch(S, p.verein)); winterRuhe(ps);
  ps.forEach(p=>{ p.frische = Math.max(p.frische, BALANCE.winter.ligaFrische); });
}

// ----- Bausteine für Winter- und Sommerpause -----
// chance über null hebt die Moral, unter null senkt sie. Liefert die Zahl der Spieler
function launeAendern(ps, chance){ let n = 0; ps.forEach(p=>{ if(Math.random()<Math.abs(chance) && (chance>0 ? p.moral<3 : p.moral>-3)){ p.moral = begrenzt(p.moral+Math.sign(chance), -3, 3); n++; } }); return n; }
const launeText = (n, auf) => n ? `Bei ${n===1 ? 'einem Spieler' : n+' Spielern'} ${auf?'steigt':'sinkt'} die Moral.` : '';
// Wählt n Geschichten, die zum Kader passen, und liefert ihre Nummern. Der Spieler steht erst fest, wenn sie erzählt wird
const passende = (g, kader) => kader.filter(p=>!(p.verl>0) && g[1](p));
const geschichtenWahl = (liste, kader, n) => mischen(liste.map((g,i)=>i)).filter(i=>!liste[i][1] || passende(liste[i], kader).length).slice(0, n);
function geschichteErzaehlen(K, g){
  const w = g[1] ? passende(g, K.kader.filter(p=>!(K.z.rund||[]).includes(p.id))) : null; if(w && !w.length) return;
  const p = w && wahl(w), text = g[2](p); if(g[3]) g[3](p); K.merken('geschichte', 'Aus dem Vereinsleben', [text]);
}
// Turnier mit drei anderen Vereinen der Liga: Halbfinale, dann Finale oder Spiel um Platz drei. B: BALANCE.winter.halle oder BALANCE.saison.blitz
function vierTurnier(S, v, B){
  const gegner = mischen(S.vereine.filter(g=>!istMensch(S,g.id))).slice(0,3), kraft = g => teamWerte(S, g.id).elf.reduce((a,p)=>a+p.staerke,0)/11 || g.niveau;
  const ich = kraft(v), feld = spielerVon(S,v.id).filter(p=>!(p.verl>0) && p.pos!=='TW').sort((a,b)=>b.staerke-a.staerke).slice(0,10), wer = {};
  const spiel = g => { const k = Math.pow(ich/kraft(g), 2); let a = poisson(B.tore*k), b = poisson(B.tore/k), zusatz = '';
    for(let i=0;i<a && feld.length;i++){ const p = wahl(feld); wer[p.id] = (wer[p.id]||0)+1; }
    if(a===b){ Math.random()<0.5 ? a++ : b++; zusatz = ` nach ${B.entscheid}`; }
    return {text:`${a}:${b}${zusatz} gegen ${g.name}`, sieg:a>b}; };
  const halb = spiel(gegner[0]), ende = spiel(gegner[1]), platz = (halb.sieg ? 1 : 3) + (ende.sieg ? 0 : 1);
  const best = Object.entries(wer).sort((a,b)=>b[1]-a[1])[0];
  return {platz, halb, ende, best:best && {p:feld.find(p=>p.id===best[0]), n:best[1]}, feld};
}

// ----- Ablauf im Zeitraffer, siehe js/pause.js -----
// Was beim Start feststeht: Last und Einnahmen der Testspiele, die kleinen Geschichten
function winterStart(S, v, x){
  const auftakt = URLAUB[x.urlaub].zurueck;
  return {von:tageBis(datumVon(S,WINTER+1), datumVon(S,WINTER))-1, bis:6, auftakt, lager:lagerBeginn(x), last:winterLast(S), erloes:testErloes(S, v, winterTests(x).map(t=>t.art)), rund:[], tor:{}, g:geschichtenWahl(WINTERGESCHICHTE, spielerVon(S,v.id), BALANCE.winter.ereignisse)};
}
// Alle Schritte des Plans: {tag: Tage vor dem 18. Spieltag, f(K), kosten, name: steht als Termin im Zeitraffer}
function winterSchritte(S, v, x){
  const B = BALANCE.winter, U = B.urlaub[x.urlaub], L = B.lager[x.lager], z = x.lauf.z, start = datumVon(S,WINTER+1), am = (monat, tag) => tageBis(start, Date.UTC(monat===11 ? S.saison : S.saison+1, monat, tag)), l = [];
  if(x.halle) l.push({tag:WINTERTAGE-winterMass().halle, name:'Hallenturnier', f:K=>{ const b = B.halle, r = vierTurnier(S, v, b), i = r.platz-1; K.buch('Hallenturnier, Antrittsgeld', b.antritt); K.buch(`Hallenturnier, Preisgeld für Platz ${r.platz}`, b.preis[i]);
    fanGefuehl(K.f, b.wirkung[i]); const n = r.platz===1 ? launeAendern(r.feld, b.moral) : 0; let pech = '';
    if(Math.random()<b.verletzung && r.feld.length){ const p = wahl(r.feld), was = vorbVerletzung(S, p, winterMass().heilt+ganz(1,3)); pech = `${K.nm(p)} verletzt sich an der Bande${was?` (${was})`:''}. Das zieht sich bis ins neue Jahr hinein.`; }
    K.merken(r.platz===1?'plus':'bericht', `Hallenturnier: Platz ${r.platz}`, [`Halbfinale ${r.halb.text}, ${r.halb.sieg?'Finale':'Spiel um Platz drei'} ${r.ende.text}.`, r.best && r.best.n>1 && `${K.nm(r.best.p)} trifft ${r.best.n}-mal.`,
      ['Der Pokal ist hässlich und bekommt einen Ehrenplatz.','Im Finale fehlte ein Tor oder ein Schiedsrichter mit Brille, je nachdem, wen man fragt.','Immerhin durftet ihr am längsten duschen.','Der Hallenboden war zu hart, der Ball zu rund und das Catering ausgezeichnet.'][i], `${tsdT(b.antritt+b.preis[i])} für die Vereinskasse.`, launeText(n, true), pech]); }});
  x.fans.forEach((k,i)=> l.push({tag:WINTERTAGE-winterMass().fans-(WINTERTAGE>=35 ? i : 0), name:WINTERFANS[k].name, kosten:B.fans[k].kosten, f:K=>{ fanGefuehl(K.f, B.fans[k].wirkung); K.buch(WINTERFANS[k].name, -B.fans[k].kosten); K.merken('fans', WINTERFANS[k].name, [WINTERFANS[k].log]); }}));
  l.push({tag:WINTERTAGE-winterMass().feier, name:x.feier==='keine' ? '' : FEIER[x.feier].name, kosten:B.feier[x.feier].kosten, f:K=>{ const b = B.feier[x.feier], n = launeAendern(K.kader, b.moral), presse = b.presse && Math.random()<b.presse; K.buch(FEIER[x.feier].name, -b.kosten); if(presse) fanGefuehl(K.f, b.wirkung);
    K.merken(b.moral>0?'plus':'bericht', x.feier==='keine' ? 'Weihnachten naht' : FEIER[x.feier].name, [FEIER[x.feier].log, launeText(n, b.moral>0), presse && 'Am nächsten Morgen titelt der Boulevard „Trüffel statt Tore“. Die Kurve hat die Rechnung nachgerechnet.']); }});
  l.push({tag:URLAUB[x.urlaub].zurueck, name:'Trainingsauftakt', f:K=>{ const kader = K.kader, fit = winterRuhe(kader); if(S.betreut) S.betreut = S.betreut.filter(id=>!fit.some(p=>p.id===id));
    kader.forEach(p=>{ K.stamm(p, -U.stamm); if(U.tp) p.tp = (p.tp||0) + U.tp*(0.15+p.talent*0.05)/0.3; });
    const n = launeAendern(kader, U.moral), rund = kader.filter(p=>p.charakter!=='Ehrgeizig' && !(p.verl>0) && Math.random()<U.pfunde); K.z.rund = rund.map(p=>p.id);
    K.merken(rund.length?'bericht':'plus', 'Zurück aus dem Urlaub', [
      rund.length ? `Auf der Waage: ${rund.map(p=>`${K.nm(p)} plus ${ganz(3,6)} Kilo`).join(', ')}. ${rund.length===1?'Es liege an der Waage, sagt er.':'Es liege an der Waage, sagen sie.'}` : 'Alle haben ihr Kampfgewicht gehalten. Der Fitnesstrainer kontrolliert die Waage zweimal.',
      launeText(n, U.moral>0), fit.length && `Wieder fit: ${fit.map(K.nm).join(', ')}.`]); }});
  const wann = {advent:am(11,18), fest:am(11,28), neujahr:am(0,2), rueckkehr:URLAUB[x.urlaub].zurueck-1};
  z.g.forEach(i=>{ const g = WINTERGESCHICHTE[i]; if(g) l.push({tag:wann[g[0]], f:K=>geschichteErzaehlen(K, g)}); });
  l.push({tag:Math.min(15, z.von), f:pausenMarkt});
  l.push({tag:lagerBeginn(x), name:x.lager==='heim' ? '' : WINTERLAGER[x.lager].name, kosten:L.kosten, f:K=>{ const texte = [], kader = K.kader, sf = trainingVon(S).sf; K.buch(WINTERLAGER[x.lager].name, -L.kosten);
    if(L.stamm) kader.forEach(p=>K.stamm(p, L.stamm));
    const gut = L.moral ? launeAendern(kader, L.moral) : 0;
    if(x.lager==='heim') texte.push('Der Kunstrasen war gefroren, der Tee nicht. Alle haben sich an eins von beiden gewöhnt.');
    if(x.lager==='sonne') texte.push('Zwei Einheiten am Tag, dazwischen Sonnencreme. Nur der Schlussmann hat sie vergessen.');
    if(x.lager==='kondition') texte.push('Die Spieler haben vier Raummeter Holz gehackt. Der Hüttenwirt möchte euch wieder einladen.', K.verletzt(L.verletzung, kader, 3));
    if(x.lager==='klausur'){ const rauf = kader.filter(p=>!(p.verl>0) && SF[sf][1].includes(GRUPPE[p.pos]) && spezialLernen(p, sf, L.sf)); texte.push(`Schwerpunkt ${SF[sf][0]}. Nach drei Tagen träumen die Ersten in Pfeilen und Kreisen.`, rauf.length && `Eine Stufe besser in ${SF[sf][0]}: ${rauf.map(K.nm).join(', ')}.`); }
    if(x.lager==='golf'){ const e = golfErloes(v); K.buch('Einnahmen aus der Reise an den Golf', e); fanGefuehl(K.f, L.wirkung); texte.push(`${mioT(e)} Einnahmen. Gewonnen habt ihr auch, gegen eine Auswahl des Hotelpersonals. Die Kurve malt schon am Banner.`); }
    texte.push(launeText(gut, L.moral>0), ...vorbPensumWirken(K, x)); K.merken('training', WINTERLAGER[x.lager].name, texte); }});
  winterTests(x).forEach((t,i)=> l.push(testSchritt(S, v, x, t, i)));
  // Frische zum Rückrundenstart
  l.push({tag:6, f:K=>{ frischeSetzen(K, B.pfundeFrische); K.merken('bericht', 'Fazit vor dem ersten Spiel im neuen Jahr', [`${frischeText(K)} Topform und Formtief aus dem alten Jahr sind zur Hälfte verflogen.`]); }});
  return l;
}
function winterEnde(S, v, x){
  x.fertig = true;
  S.nachrichten.push({t:S.spieltag, text:'Die Winterpause ist vorbei. Hier steht, was zwischen Hallenturnier und Neujahr alles passiert ist.', typ:'winter'});
}
// Ein Testspiel für Sommer und Winter. Nach einer Absage steht in z.test, was stattdessen kommt
function testSchritt(S, v, x, t, i){
  const z = x.lauf.z, neu = z.test && z.test[t.i], art = neu || t.art, geld = neu ? -BALANCE.saison.test[neu].kosten : z.erloes[i];
  return {tag:t.tag, name:art==='frei' ? '' : `Testspiel, ${TESTGEGNER[art].name}`, kosten:Math.max(0, -geld), f:K=>{ if(art==='frei') return;
    const r = testspielAustragen(S, v, art, {einsatz:x.einsatz, geld, tor:z.tor, verletzt:K.verletzt}); K.buch(`Testspiel gegen ${r.name}`, geld); K.merken(...r.bericht); }};
}
// Wer viel gespielt und geschuftet hat, beginnt müde. z.rund: hat im Urlaub zugelegt, z.mued: Einzelfälle
function frischeSetzen(K, pfunde){
  const {z, x} = K, elf = new Set(besteElf(K.S, K.v.id, K.v.formation, true));
  K.kader.forEach(p=>{ p.frische = Math.round(begrenzt(100 - Math.max(0, z.last)*(x.einsatz==='alle' || elf.has(p.id) ? 1 : 0.6)*(p.alter>=31 ? 1.15 : 1) - (z.rund.includes(p.id) ? pfunde : 0) + ((z.mued||{})[p.id]||0), 30, 100)); });
}
const frischeText = K => { const elf = besteElf(K.S, K.v.id, K.v.formation, true); return `Die Elf startet mit Frische ${Math.round(elf.reduce((a,id)=>a+K.p(id).frische,0)/Math.max(1,elf.length))}.`; };
function winterDurchfuehren(S){ const x = winterVon(S); if(!x.fertig) pausenDurch(S, 'winter'); return x.log; }
const winterZuTeuer = (S, v) => winterKosten(S,v).aus > Math.max(0, freiesGeld(S));
// Vorschlag des Teams. Was schon geplant ist, bleibt
function winterVorschlag(S, v){
  const x = winterVon(S), reich = v.konto > BALANCE.winter.schnellAb; if(x.lauf) return;
  if(!x.schritt) Object.assign(x, {urlaub:'normal', lager:reich ? 'sonne' : 'heim', tests:['dorf','dorf','zweite'], halle:true, feier:'kegeln', fans:['klinik']});
  if(winterZuTeuer(S,v)) Object.assign(x, {lager:'heim', tests:['frei','frei','frei'], feier:'keine', fans:x.fans.filter(k=>!BALANCE.winter.fans[k].kosten)});
}
// Wer die Pause übergeht, bekommt eine einfache zu Hause, wer mittendrin aufhört, den Rest ohne Halt (Aufruf am ersten Montag der Rückrunde)
function winterNachholen(S){
  if(!winterOffen(S)) return; const v = vereinVon(S,S.eigen);
  if(!winterVon(S).lauf && winterZuTeuer(S,v)) winterVorschlag(S,v);
  winterDurchfuehren(S);
}
