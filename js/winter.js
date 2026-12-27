// ================= Winterpause zwischen dem 17. und 18. Spieltag: Urlaub, Hallenturnier, Trainingslager, Testspiele (ohne Oberfläche, in Node ladbar) =================
// S.winter = {saison, schritt, urlaub, lager, tests, einsatz, halle, feier, fans, fertig, log}: Stand der Planung, gehört dem Manager.
// Offen ist die Pause, solange S.spieltag 18 ist und die Trainingswoche noch nicht läuft. winterDurchfuehren rechnet sie auf einmal und schreibt das Protokoll,
// wer nicht plant, bekommt am Montag eine einfache Pause (winterNachholen). Die Computervereine erholen sich in winterLiga.
// Die Nachwirkung des Lagers rechnet lagerStand in js/saison.js. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.winter.
const URLAUB = {
  kurz:  {name:'Eine gute Woche', text:'Zwischen Gans und Raketen, dann wird wieder gelaufen. Die Beine bleiben im Rhythmus, die Laune eher nicht.', wirkt:'kaum Verlust an Eingespieltheit, Trainingspunkte für die nächste Aufwertung, drei Termine für Testspiele. Dafür müde Beine und bei manchen schlechtere Moral', zurueck:17},
  normal:{name:'Zwei Wochen', text:'Weihnachten und Silvester zu Hause, im neuen Jahr geht es los.', wirkt:'etwas Moral, etwas Rost, zwei Termine für Testspiele', zurueck:13},
  lang:  {name:'Knapp drei Wochen', text:'Die Familien der Spieler schicken dir Blumen, der Fitnesstrainer eine Beschwerde.', wirkt:'frische Beine und gute Moral, dafür deutlich weniger eingespielt, nur ein Testspiel und mehr Weihnachtsspeck', zurueck:10}};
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
  ['rueckkehr', p=>p.charakter!=='Ehrgeizig', p=>`${p.name} kommt einen Tag zu spät aus dem Urlaub. Der Flug sei ausgefallen. Der Flughafen weiß davon nichts.`, p=>{ p.stamm = Math.max(0, p.stamm-1); }],
  ['rueckkehr', p=>p.alter<=28, p=>`${p.name} kehrt mit Schnauzbart zurück. Der Mannschaftsrat berät.`],
  ['fest', p=>p.pos!=='TW', p=>`${p.name} postet ein Bild von der Skipiste. Laut Vertrag verboten, laut ${p.name} ein sehr steiler Spaziergang.`],
  ['fest', p=>p.alter>=24 && p.moral<3, p=>`${p.vorname} ${p.name} ist über Weihnachten Vater geworden und strahlt, soweit die Augenringe es zulassen.`, p=>{ p.moral++; }],
  ['rueckkehr', p=>p.alter<=21 && p.form<2, p=>`${p.vorname} ${p.name} hat im Urlaub jeden Tag allein trainiert. Die Nachbarn haben es per Video dokumentiert.`, p=>{ p.form++; }],
  ['rueckkehr', p=>p.alter>=31, p=>`${p.name} schenkt jedem Mitspieler eine Faszienrolle. Mit Widmung.`],
  ['advent', null, ()=>'Beim Wichteln zieht Frau Behrens aus der Geschäftsstelle eine Taktiktafel. Zum dritten Mal.'],
  ['neujahr', null, ()=>'Der Präsident braucht für die Neujahrsansprache 48 Minuten. Die drei Minuten Nachspielzeit gehen in Ordnung.'],
  ['advent', null, ()=>'Der Platzwart hat die Eckfahnen mit Lichterketten geschmückt. Abnehmen darf sie nur er.'],
  ['fest', null, ()=>'Ein Fan hat dir einen Schal gestrickt. Er ist vier Meter lang und in den Farben des Nachbarvereins.']];

const winterOffen = S => S.spieltag===18 && !amSpieltag(S) && !wocheDa(S) && !(S.winter && S.winter.saison===S.saison && S.winter.fertig);
function winterVon(S){
  if(!S.winter || S.winter.saison!==S.saison) S.winter = {saison:S.saison, schritt:0, urlaub:'normal', lager:'heim', tests:['dorf','zweite','dorf'], einsatz:'elf', halle:false, feier:'kegeln', fans:[], fertig:false};
  return S.winter;
}
// Termine der Testspiele in Tagen vor dem 18. Spieltag. Ein langer Urlaub kostet die früheren
const WINTERTEST = [13,10,7];
const winterTests = x => { const ab = WINTERTEST.length - BALANCE.winter.urlaub[x.urlaub].tests; return WINTERTEST.map((tag,i)=>({tag, i, art:x.tests[i]})).slice(ab); };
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
  return Math.max(0, B.urlaub[x.urlaub].last + B.lager[x.lager].last + (x.halle ? B.halle.last : 0) + winterTests(x).reduce((a,t)=>a+BALANCE.saison.test[t.art].last,0)*(x.einsatz==='alle' ? BALANCE.saison.alleLast : 1));
}
// Fünf Wochen ohne Spiel: Verletzungen heilen, Topform und Formtief verblassen. Liefert, wer wieder fit ist
function winterRuhe(ps){
  return ps.filter(p=>{ p.form = Math.trunc(p.form/2); delete p.rf; if(!(p.verl>0)) return false;
    p.verl = Math.max(0, p.verl-BALANCE.winter.heilt); if(p.verl) return false;
    delete p.vl; return true; });
}
// Pause der Computervereine, einmal je Saison nach dem 17. Spieltag
function winterLiga(S){
  if(S.spieltag!==18 || S.winterLiga===S.saison || amSpieltag(S) || !S.manager.some(m=>{ const w = feldVon(S, m.verein, 'woche'); return !(w && w.t===18); })) return;
  S.winterLiga = S.saison;
  const ps = S.spieler.filter(p=>!istMensch(S, p.verein)); winterRuhe(ps);
  ps.forEach(p=>{ p.frische = Math.max(p.frische, BALANCE.winter.ligaFrische); });
}

// ----- Bausteine für Winter- und Sommerpause -----
// chance über null hebt die Moral, unter null senkt sie. Liefert die Zahl der Spieler
function launeAendern(ps, chance){ let n = 0; ps.forEach(p=>{ if(Math.random()<Math.abs(chance) && (chance>0 ? p.moral<3 : p.moral>-3)){ p.moral = begrenzt(p.moral+Math.sign(chance), -3, 3); n++; } }); return n; }
const launeText = (n, auf) => n ? `Bei ${n===1 ? 'einem Spieler' : n+' Spielern'} ${auf?'steigt':'sinkt'} die Moral.` : '';
// Wählt n Geschichten, die zum Kader passen, wendet ihre Wirkung an und liefert [[wann, Text]]
function geschichten(liste, kader, n){
  return mischen(liste).map(([k, passt, text, folge])=>{ if(!passt) return [k, text()]; const w = kader.filter(p=>!(p.verl>0) && passt(p)); if(!w.length) return null; const p = wahl(w); return [k, text(p), folge, p]; })
    .filter(Boolean).slice(0, n).map(([k, text, folge, p])=>{ if(folge) folge(p); return [k, text]; });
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

function winterDurchfuehren(S, v){
  const x = winterVon(S), B = BALANCE.winter, U = B.urlaub[x.urlaub], L = B.lager[x.lager], kader = spielerVon(S,v.id), f = fansVon(S,v), log = [], nm = p => `${p.vorname} ${p.name}`;
  if(x.fertig) return x.log;
  const start = datumVon(S,18), am = (monat, tag) => Math.round((start - Date.UTC(monat===11 ? S.saison : S.saison+1, monat, tag))/864e5); // Tage vor dem 18. Spieltag
  const buch = (text, betrag)=>{ if(!betrag) return; v.konto += betrag; S.buchungen.push({t:18, text, betrag, k:'Winterpause'}); };
  const merken = (tag, art, titel, texte) => log.push({tag, art, titel, texte:texte.filter(Boolean)});
  const stamm = (p, n) => { p.stamm = begrenzt(p.stamm+n, 0, 10); };
  const verletzt = (chance, wer, max) => { const w = wer.filter(p=>!(p.verl>0)); if(!w.length || Math.random()>=chance) return ''; const p = wahl(w), n = ganz(1,max), was = vorbVerletzung(S, p, n); return `${nm(p)} verletzt sich${was?` (${was})`:''} und fehlt zum Rückrundenstart ${n===1?'ein Spiel':n+' Spiele'}.`; };
  const last = winterLast(S), tests = winterTests(x), erloes = testErloes(S, v, tests.map(t=>t.art)), sf = trainingVon(S).sf;
  // Dezember: Hallenturnier, Fans, Feier
  if(x.halle){ const b = B.halle, r = vierTurnier(S, v, b), i = r.platz-1; buch('Hallenturnier, Antrittsgeld', b.antritt); buch(`Hallenturnier, Preisgeld für Platz ${r.platz}`, b.preis[i]);
    fanGefuehl(f, b.wirkung[i]); const n = r.platz===1 ? launeAendern(r.feld, b.moral) : 0; let pech = '';
    if(Math.random()<b.verletzung && r.feld.length){ const p = wahl(r.feld), was = vorbVerletzung(S, p, B.heilt+ganz(1,3)); pech = `${nm(p)} verletzt sich an der Bande${was?` (${was})`:''}. Das zieht sich bis in die Rückrunde.`; }
    merken(35, r.platz===1?'plus':'bericht', `Hallenturnier: Platz ${r.platz}`, [`Halbfinale ${r.halb.text}, ${r.halb.sieg?'Finale':'Spiel um Platz drei'} ${r.ende.text}.`, r.best && r.best.n>1 && `${nm(r.best.p)} trifft ${r.best.n}-mal.`,
      ['Der Pokal ist hässlich und bekommt einen Ehrenplatz.','Im Finale fehlte ein Tor oder ein Schiedsrichter mit Brille, je nachdem, wen man fragt.','Immerhin durftet ihr am längsten duschen.','Der Hallenboden war zu hart, der Ball zu rund und das Catering ausgezeichnet.'][i], `${tsdT(b.antritt+b.preis[i])} für die Vereinskasse.`, launeText(n, true), pech]); }
  x.fans.forEach((k,i)=>{ fanGefuehl(f, B.fans[k].wirkung); buch(WINTERFANS[k].name, -B.fans[k].kosten); merken(33-i, 'fans', WINTERFANS[k].name, [WINTERFANS[k].log]); });
  { const b = B.feier[x.feier], n = launeAendern(kader, b.moral), presse = b.presse && Math.random()<b.presse; buch(FEIER[x.feier].name, -b.kosten); if(presse) fanGefuehl(f, b.wirkung);
    merken(30, b.moral>0?'plus':'bericht', x.feier==='keine' ? 'Weihnachten naht' : FEIER[x.feier].name, [FEIER[x.feier].log, launeText(n, b.moral>0), presse && 'Am nächsten Morgen titelt der Boulevard „Trüffel statt Tore“. Die Kurve hat die Rechnung nachgerechnet.']); }
  // Urlaub
  const fit = winterRuhe(kader); if(S.betreut) S.betreut = S.betreut.filter(id=>!fit.some(p=>p.id===id));
  kader.forEach(p=>{ stamm(p, -U.stamm); if(U.tp) p.tp = (p.tp||0) + U.tp*(0.15+p.talent*0.05)/0.3; });
  const n = launeAendern(kader, U.moral), rund = kader.filter(p=>p.charakter!=='Ehrgeizig' && !(p.verl>0) && Math.random()<U.pfunde);
  merken(URLAUB[x.urlaub].zurueck, rund.length?'bericht':'plus', 'Zurück aus dem Urlaub', [
    rund.length ? `Auf der Waage: ${rund.map(p=>`${nm(p)} plus ${ganz(3,6)} Kilo`).join(', ')}. ${rund.length===1?'Es liege an der Waage, sagt er.':'Es liege an der Waage, sagen sie.'}` : 'Alle haben ihr Kampfgewicht gehalten. Der Fitnesstrainer kontrolliert die Waage zweimal.',
    launeText(n, U.moral>0), fit.length && `Wieder fit: ${fit.map(nm).join(', ')}.`]);
  // Kleine Geschichten rund um den Jahreswechsel
  const wann = {advent:am(11,18), fest:am(11,28), neujahr:am(0,2), rueckkehr:URLAUB[x.urlaub].zurueck-1};
  geschichten(WINTERGESCHICHTE, kader.filter(p=>!rund.includes(p)), B.ereignisse).forEach(([k, text])=> merken(wann[k], 'geschichte', 'Aus dem Vereinsleben', [text]));
  // Trainingslager
  const texte = []; buch(WINTERLAGER[x.lager].name, -L.kosten);
  if(L.stamm) kader.forEach(p=>stamm(p, L.stamm));
  const gut = L.moral ? launeAendern(kader, L.moral) : 0;
  if(x.lager==='heim') texte.push('Der Kunstrasen war gefroren, der Tee nicht. Alle haben sich an eins von beiden gewöhnt.');
  if(x.lager==='sonne') texte.push('Zwei Einheiten am Tag, dazwischen Sonnencreme. Nur der Schlussmann hat sie vergessen.');
  if(x.lager==='kondition') texte.push('Die Spieler haben vier Raummeter Holz gehackt. Der Hüttenwirt möchte euch wieder einladen.', verletzt(L.verletzung, kader, 3));
  if(x.lager==='klausur'){ const rauf = kader.filter(p=>!(p.verl>0) && SF[sf][1].includes(GRUPPE[p.pos]) && spezialLernen(p, sf, L.sf)); texte.push(`Schwerpunkt ${SF[sf][0]}. Nach drei Tagen träumen die Ersten in Pfeilen und Kreisen.`, rauf.length && `Eine Stufe besser in ${SF[sf][0]}: ${rauf.map(nm).join(', ')}.`); }
  if(x.lager==='golf'){ const e = golfErloes(v); buch('Einnahmen aus der Reise an den Golf', e); fanGefuehl(f, L.wirkung); texte.push(`${mioT(e)} Einnahmen. Gewonnen habt ihr auch, gegen eine Auswahl des Hotelpersonals. Die Kurve malt schon am Banner.`); }
  texte.push(launeText(gut, L.moral>0)); merken(lagerBeginn(x), 'training', WINTERLAGER[x.lager].name, texte);
  // Testspiele
  const tor = {};
  tests.forEach((t,i)=>{ if(t.art==='frei') return; const r = testspielAustragen(S, v, t.art, {einsatz:x.einsatz, geld:erloes[i], tor, verletzt}); buch(`Testspiel gegen ${r.name}`, erloes[i]); merken(t.tag, ...r.bericht); });
  // Frische zum Rückrundenstart
  const elf = new Set(besteElf(S, v.id, v.formation, true));
  kader.forEach(p=>{ p.frische = Math.round(begrenzt(100 - last*(x.einsatz==='alle' || elf.has(p.id) ? 1 : 0.6)*(p.alter>=31 ? 1.15 : 1) - (rund.includes(p) ? B.pfundeFrische : 0), 30, 100)); });
  merken(6, 'bericht', 'Fazit vor der Rückrunde', [`Die Elf startet mit Frische ${Math.round([...elf].reduce((a,id)=>a+kader.find(p=>p.id===id).frische,0)/Math.max(1,elf.size))}. Topform und Formtief aus der Hinrunde sind zur Hälfte verflogen.`]);
  x.log = log.sort((a,b)=>b.tag-a.tag); x.fertig = true;
  S.nachrichten.push({t:S.spieltag, text:'Die Winterpause ist vorbei. Hier steht, was zwischen Hallenturnier und Neujahr alles passiert ist.', typ:'winter'});
  return x.log;
}
const winterZuTeuer = (S, v) => winterKosten(S,v).aus > Math.max(0, freiesGeld(S));
// Vorschlag des Teams. Was schon geplant ist, bleibt
function winterSchnell(S, v){
  const x = winterVon(S), reich = v.konto > BALANCE.winter.schnellAb;
  if(!x.schritt) Object.assign(x, {urlaub:'normal', lager:reich ? 'sonne' : 'heim', tests:['dorf','dorf','zweite'], halle:true, feier:'kegeln', fans:['klinik']});
  if(winterZuTeuer(S,v)) Object.assign(x, {lager:'heim', tests:['frei','frei','frei'], feier:'keine', fans:x.fans.filter(k=>!BALANCE.winter.fans[k].kosten)});
  return winterDurchfuehren(S, v);
}
// Wer die Pause übergeht, bekommt eine einfache zu Hause (Aufruf am ersten Montag der Rückrunde)
function winterNachholen(S){
  if(!winterOffen(S)) return; const v = vereinVon(S,S.eigen); winterVon(S);
  if(winterZuTeuer(S,v)) winterSchnell(S,v); else winterDurchfuehren(S,v);
}
