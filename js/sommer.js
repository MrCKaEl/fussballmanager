// ================= Sommerpause, Teil 1: vom letzten Spieltag bis zum 30. Juni (ohne Oberfläche, in Node ladbar) =================
// S.sommer = {saison, schritt, fahrt, urlaub, log, rund}: gehört dem Manager, saison ist die abgelaufene. Teil 2 im Juli und August ist die Saisonplanung (js/saison.js).
// Geplant wird, solange S.spieltag hinter dem letzten Spieltag steht. sommerWechsel rechnet beim Saisonwechsel, was Fahrt und Urlaub mit dem Kader machen.
// Wer nicht plant, bekommt zwei Dinge, die nicht wehtun: Grillen und den üblichen Urlaub. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.sommer.
const SOMMERURLAUB = { // zurueck: Trainingsauftakt in Tagen vor dem ersten Spieltag
  kurz:  {name:'Gut fünf Wochen', text:'Trainingsauftakt, während andere noch am Buffet stehen. Der Mannschaftsrat hat einen Brief geschrieben.', wirkt:'weniger Rost und Trainingspunkte für die nächste Aufwertung, dafür etwas müdere Beine und bei manchen schlechtere Moral', zurueck:47},
  normal:{name:'Sechs Wochen', text:'So lang wie üblich. Alle finden es ein bisschen zu kurz, der Fitnesstrainer ein bisschen zu lang.', wirkt:'etwas Moral, üblicher Rost, alle vier Testspieltermine', zurueck:41},
  lang:  {name:'Knapp acht Wochen', text:'Genug Zeit für die Familie, den Garten und zwei Grillfeste je Wochenende.', wirkt:'frische Beine und gute Moral, dafür deutlich weniger eingespielt, nur drei Testspiele und mehr Urlaubsspeck', zurueck:30}};
const ABSCHLUSS = {
  keine:  {name:'Keine Abschlussfahrt', text:'Handschlag am Spind, schönen Sommer.', wirkt:'Drückt bei einigen die Moral', log:'Der Mannschaftsbus fährt genau bis zum Parkplatz. Dort verabschieden sich alle sehr höflich.'},
  grillen:{name:'Grillen am Vereinsheim', text:'Zeugwart Pahl steht am Rost und lässt niemanden ran.', wirkt:'Hebt bei einigen die Moral', log:'Zeugwart Pahl grillt vier Stunden und isst selbst nichts. Er habe schon beim Einkaufen probiert.'},
  insel:  {name:'Vier Tage auf die Insel', text:'Einheitliche Hemden, uneinheitliche Rückflüge.', wirkt:'Hebt bei vielen die Moral, kann bei den Fans schlecht ankommen', log:'26 Mann, ein Lied. Busfahrer Lüdemann hat es auf dem Heimweg verboten.'}};
// Kleine Geschichten wie WINTERGESCHICHTE. wann: juni, urlaub oder ende
const SOMMERGESCHICHTE = [
  ['urlaub', p=>p.pos!=='TW', p=>`${p.name} spielt am Strand mit ein paar Kindern und verliert 4:9. Das Video hat mehr Aufrufe als euer letztes Heimspiel.`],
  ['juni', p=>p.alter>=23 && p.moral<3, p=>`${p.vorname} ${p.name} hat geheiratet. Die Trauzeugen kamen aus der Viererkette und standen auf einer Linie.`, p=>{ p.moral++; }],
  ['urlaub', p=>p.alter<=22 && p.form<2, p=>`${p.vorname} ${p.name} hat sich im Urlaub einen Trainer genommen. Seine Mutter wollte ihn eigentlich zum Rasenmähen.`, p=>{ p.form++; }],
  ['urlaub', p=>p.alter>=30, p=>`${p.name} ist den Jakobsweg gegangen. Die letzten 40 Kilometer im Taxi, das sagt er aber nur auf Nachfrage.`],
  ['ende', p=>p.alter<=29, p=>`${p.name} hat jetzt eine Tätowierung mit eurem Aufstiegsjahr. Ihr seid in dem Jahr nicht aufgestiegen.`],
  ['ende', p=>p.pos==='TW', p=>`${p.name} hat im Urlaub Tischtennis für die Reflexe gespielt. Die Hotelmeisterschaft ging an eine Dame aus Zimmer 214.`],
  ['juni', null, ()=>'Der Platzwart sät den Strafraum neu ein und stellt ein Schild auf: „Betreten auch für den Trainer verboten“.'],
  ['juni', null, ()=>'Frau Behrens aus der Geschäftsstelle räumt das Fundbüro aus: 31 Schals, ein Gebiss, ein Kinderwagen ohne Kind.'],
  ['urlaub', null, ()=>'Der Präsident schickt eine Postkarte vom Campingplatz. Vorne ein Sonnenuntergang, hinten eine Aufstellung.'],
  ['urlaub', null, ()=>'Ein Fan bittet in seinem Urlaubsort um eine Schweigeminute für den letzten Spieltag. Das Restaurant macht mit.'],
  ['ende', null, ()=>'Die Waschmaschine im Kabinentrakt gibt nach elf Jahren auf. Zeugwart Pahl nimmt sich einen halben Tag frei.']];

const sommerOffen = S => S.spieltag>SPIELTAGE && !pokalDran(S) && !amSpieltag(S);
function sommerVon(S){
  if(!S.sommer || S.sommer.saison!==S.saison) S.sommer = {saison:S.saison, schritt:0, fahrt:'grillen', urlaub:'normal'};
  return S.sommer;
}
// Der Sommer vor der laufenden Saison, sobald er abgerechnet ist. In älteren Spielständen und in der ersten Saison gibt es keinen
const sommerVorher = S => S.sommer && S.sommer.log && S.sommer.saison===S.saison-1 ? S.sommer : null;
const sommerUrlaub = S => { const x = sommerVorher(S); return x ? x.urlaub : 'normal'; };
const fahrtGeht = (S, k) => BALANCE.sommer.fahrt[k].kosten<=Math.max(0, freiesGeld(S));

// Aufruf je Manager in planungSaisonwechsel, die Saison ist schon hochgezählt und die Buchungen sind geleert
function sommerWechsel(S, v){
  const x = S.sommer && S.sommer.saison===S.saison-1 ? S.sommer : S.sommer = {saison:S.saison-1, schritt:0, fahrt:'grillen', urlaub:'normal'};
  if(x.log) return;
  if(!fahrtGeht(S, x.fahrt)) x.fahrt = 'keine';
  const B = BALANCE.sommer, F = B.fahrt[x.fahrt], U = B.urlaub[x.urlaub], kader = spielerVon(S,v.id), log = [], start = datumVon(S,1), vor = d => Math.round((start-d)/864e5);
  const merken = (tag, art, titel, texte) => log.push({tag, art, titel, texte:texte.filter(Boolean)});
  // Abschlussfahrt
  const n = launeAendern(kader, F.moral), presse = F.presse && Math.random()<F.presse;
  if(F.kosten){ v.konto -= F.kosten; S.buchungen.push({t:0, text:ABSCHLUSS[x.fahrt].name, betrag:-F.kosten, k:'Vorbereitung'}); }
  if(presse) fanGefuehl(fansVon(S,v), F.wirkung);
  merken(vor(fahrtDatum({saison:S.saison-1})), F.moral>0?'plus':'bericht', x.fahrt==='keine' ? 'Der Letzte macht das Licht aus' : ABSCHLUSS[x.fahrt].name, [ABSCHLUSS[x.fahrt].log, launeText(n, F.moral>0), presse && 'Ein Foto mit Polonaise schafft es in die Zeitung. Die Kurve fragt, was genau gefeiert wurde.']);
  // Urlaub
  kader.forEach(p=>{ p.stamm = Math.max(0, p.stamm-U.rost); if(U.tp) p.tp = (p.tp||0) + U.tp*(0.15+p.talent*0.05)/0.3; });
  const m = launeAendern(kader, U.moral);
  x.rund = kader.filter(p=>p.charakter!=='Ehrgeizig' && !(p.verl>0) && Math.random()<U.pfunde).map(p=>p.id);
  // Kleine Geschichten aus den Wochen ohne Fußball
  const wann = {juni:62, urlaub:55, ende:49};
  geschichten(SOMMERGESCHICHTE, kader.filter(p=>!x.rund.includes(p.id)), B.ereignisse).forEach(([k, text])=> merken(wann[k], 'geschichte', 'Aus dem Vereinsleben', [text]));
  x.laune = m; x.log = log.sort((a,b)=>b.tag-a.tag);
}
const fahrtDatum = S => { const d = datumVon(S, SPIELTAGE); d.setUTCDate(d.getUTCDate()+9); return d; };
// Eintrag fürs Protokoll der Vorbereitung: der erste Trainingstag nach dem Urlaub
function sommerAuftakt(S, v){
  const x = sommerVorher(S); if(!x) return null;
  const rund = (x.rund||[]).map(id=>S.spieler.find(p=>p.id===id && p.verein===v.id)).filter(Boolean), neu = spielerVon(S,v.id).length;
  return {tag:SOMMERURLAUB[x.urlaub].zurueck, art:rund.length?'bericht':'plus', titel:'Trainingsauftakt', texte:[
    `${neu} Mann, ein Medizinball und 300 Zuschauer am Zaun.`,
    rund.length ? `Auf der Waage: ${rund.map(p=>`${p.vorname} ${p.name} plus ${ganz(3,6)} Kilo`).join(', ')}. ${rund.length===1?'Er spricht von Muskelmasse.':'Sie sprechen von Muskelmasse.'}` : 'Alle haben ihr Kampfgewicht gehalten. Der Fitnesstrainer lässt die Waage eichen.',
    launeText(x.laune, BALANCE.sommer.urlaub[x.urlaub].moral>0)].filter(Boolean)};
}
