// ================= Sommerpause, Teil 1: vom letzten Spieltag bis zum 30. Juni (ohne Oberfläche, in Node ladbar) =================
// S.sommer = {saison, schritt, fahrt, urlaub, lauf, log, rund}: gehört dem Manager, saison ist die abgelaufene. Teil 2 im Juli und August ist die Saisonplanung (js/saison.js).
// Geplant wird, solange S.spieltag hinter dem letzten Spieltag steht. Den Juni rechnet js/pause.js Tag für Tag aus juniSchritte (log ist da, sobald er vorbei ist), sommerWechsel beim Saisonwechsel, was der Urlaub mit dem Kader macht.
// Wer nicht plant, bekommt zwei Dinge, die nicht wehtun: Grillen und den üblichen Urlaub. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.sommer.
const SOMMERURLAUB = { // zurueck: Trainingsauftakt in Tagen vor dem ersten Spieltag
  kurz:  {text:'Trainingsauftakt, während andere noch am Buffet stehen. Der Mannschaftsrat hat einen Brief geschrieben.', wirkt:'weniger Rost und Trainingspunkte für die nächste Aufwertung, dafür etwas müdere Beine und bei manchen schlechtere Moral', zurueck:40},
  normal:{text:'So lang wie üblich. Alle finden es ein bisschen zu kurz, der Fitnesstrainer ein bisschen zu lang.', wirkt:'etwas Moral, üblicher Rost, alle vier Testspieltermine', zurueck:33},
  lang:  {text:'Genug Zeit für die Familie, den Garten und zwei Grillfeste je Wochenende.', wirkt:'frische Beine und gute Moral, dafür deutlich weniger eingespielt, nur drei Testspiele und mehr Urlaubsspeck', zurueck:26}};
// Beginnt die Saison schon Ende Juli (2. und 3. Liga), rückt der Auftakt auf den 1. Juli oder kurz danach. S0: {saison, liga} der Saison, auf die sich die Mannschaft vorbereitet
const auftaktTag = (S0, k) => Math.min(SOMMERURLAUB[k].zurueck, tageBis(datumVon(S0,1), Date.UTC(S0.saison,6,1)) - {kurz:0, normal:1, lang:6}[k]);
// Länge des Urlaubs in Worten: vom Ende der Abschlussfahrt bis zum Trainingsauftakt
const urlaubName = (S, k) => { const n = naechsteSaison(S), tage = tageBis(datumVon(n,1), fahrtDatum(S))-5-auftaktTag(n, k), w = Math.floor(tage/7+0.3); return `${tage<w*7 ? 'Knapp' : 'Gut'} ${['null','eine','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'][w]||w} Wochen`; };
const ABSCHLUSS = {
  keine:  {name:'Keine Abschlussfahrt', text:'Handschlag am Spind, schönen Sommer.', wirkt:'Drückt bei einigen die Moral', log:'Der Mannschaftsbus fährt genau bis zum Parkplatz. Dort verabschieden sich alle sehr höflich.'},
  grillen:{name:'Grillen am Vereinsheim', text:'Zeugwart Pahl steht am Rost und lässt niemanden ran.', wirkt:'Hebt bei einigen die Moral', log:'Zeugwart Pahl grillt vier Stunden und isst selbst nichts. Er habe schon beim Einkaufen probiert.'},
  insel:  {name:'Vier Tage auf die Insel', text:'Einheitliche Hemden, uneinheitliche Rückflüge.', wirkt:'Hebt bei vielen die Moral, kann bei den Fans schlecht ankommen', log:'26 Mann, ein Lied. Busfahrer Lüdemann hat es auf dem Heimweg verboten.'}};
// Kleine Geschichten wie WINTERGESCHICHTE. wann: juni, urlaub oder ende
const SOMMERGESCHICHTE = [
  ['urlaub', p=>p.pos!=='TW', p=>`${p.name} spielt am Strand mit ein paar Kindern und verliert 4:9. Das Video hat mehr Aufrufe als euer letztes Heimspiel.`],
  ['juni', p=>p.alter>=23 && p.moral<3, p=>`${p.vorname} ${p.name} hat geheiratet. Die Trauzeugen kamen aus der Viererkette und standen auf einer Linie.`, p=>{ p.moral++; }],
  ['urlaub', p=>p.alter<=22, p=>`${p.vorname} ${p.name} hat sich im Urlaub einen Trainer genommen. Seine Mutter wollte ihn eigentlich zum Rasenmähen.`, p=>{ p.tp = (p.tp||0)+0.5; }],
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

// ----- Ablauf im Zeitraffer bis zum 30. Juni, siehe js/pause.js. Gezählt wird bis zum ersten Spieltag der neuen Saison -----
function juniStart(S, v, x){
  if(!fahrtGeht(S, x.fahrt)) x.fahrt = 'keine';
  const start = pausenStart(S, 'juni'), fahrt = tageBis(start, fahrtDatum(S));
  return {von:fahrt+4, bis:tageBis(start, Date.UTC(S.saison+1, 5, 30)), fahrt, rund:[], g:geschichtenWahl(SOMMERGESCHICHTE, spielerVon(S,v.id), BALANCE.sommer.ereignisse)};
}
function juniSchritte(S, v, x){
  const F = BALANCE.sommer.fahrt[x.fahrt], z = x.lauf.z, wann = {juni:z.bis+16, urlaub:z.bis+9, ende:z.bis+3};
  return [
    {tag:z.fahrt, name:x.fahrt==='keine' ? '' : ABSCHLUSS[x.fahrt].name, kosten:F.kosten, f:K=>{ const n = launeAendern(K.kader, F.moral), presse = F.presse && Math.random()<F.presse;
      K.buch(ABSCHLUSS[x.fahrt].name, -F.kosten); if(presse) fanGefuehl(K.f, F.wirkung);
      K.merken(F.moral>0?'plus':'bericht', x.fahrt==='keine' ? 'Der Letzte macht das Licht aus' : ABSCHLUSS[x.fahrt].name, [ABSCHLUSS[x.fahrt].log, launeText(n, F.moral>0), presse && 'Ein Foto mit Polonaise schafft es in die Zeitung. Die Kurve fragt, was genau gefeiert wurde.']); }},
    {tag:z.fahrt-5, name:'Urlaub', f:K=>K.merken('bericht', 'Urlaub', ['Der Parkplatz leert sich in elf Minuten. Bei Trainingsende dauert das sonst zwanzig.'])},
    ...z.g.filter(i=>SOMMERGESCHICHTE[i]).map(i=>({tag:wann[SOMMERGESCHICHTE[i][0]], f:K=>geschichteErzaehlen(K, SOMMERGESCHICHTE[i])})),
    {tag:z.bis+12, f:pausenMarkt},
    {tag:z.bis, name:'Letzter Tag der Saison', f:K=>{ const l = K.kader.filter(p=>laeuftAus(S,p)); K.merken('bericht', 'Der letzte Tag der Saison', [l.length ? `Heute ${l.length===1?'endet ein Vertrag':`enden ${l.length} Verträge`}: ${l.map(K.nm).join(', ')}. Solange du hier stehst, kannst du noch verlängern.` : 'Kein Vertrag läuft aus. Frau Behrens macht pünktlich Feierabend.']); }}];
}
// Vor dem Saisonwechsel, je Manager: Wer nicht geplant oder mittendrin aufgehört hat, bekommt den Rest ohne Halt
function juniNachholen(S){ const x = sommerVon(S); if(x.log) return; if(sommerOffen(S)) pausenDurch(S, 'juni'); else x.log = []; }
// Aufruf je Manager in planungSaisonwechsel, die Saison ist schon hochgezählt: was der Urlaub mit dem Kader gemacht hat
function sommerWechsel(S, v){
  const x = S.sommer && S.sommer.saison===S.saison-1 ? S.sommer : S.sommer = {saison:S.saison-1, schritt:0, fahrt:'grillen', urlaub:'normal'};
  if(x.rund) return; if(!x.log) x.log = [];
  const U = BALANCE.sommer.urlaub[x.urlaub], kader = spielerVon(S,v.id);
  kader.forEach(p=>{ p.stamm = Math.max(0, p.stamm-U.rost); if(U.tp) p.tp = (p.tp||0) + U.tp*(0.15+p.talent*0.05)/0.3; });
  x.laune = launeAendern(kader, U.moral);
  x.rund = kader.filter(p=>p.charakter!=='Ehrgeizig' && !(p.verl>0) && Math.random()<U.pfunde).map(p=>p.id);
}
const fahrtDatum = S => { const d = datumVon(S, SPIELTAGE); d.setUTCDate(d.getUTCDate()+9); return d; };
// Eintrag fürs Protokoll der Vorbereitung: der erste Trainingstag nach dem Urlaub
function sommerAuftakt(S, v){
  const x = sommerVorher(S); if(!x) return null;
  const rund = (x.rund||[]).map(id=>S.spieler.find(p=>p.id===id && p.verein===v.id)).filter(Boolean), neu = spielerVon(S,v.id).length;
  return {tag:auftaktTag(S, x.urlaub), art:rund.length?'bericht':'plus', titel:'Trainingsauftakt', texte:[
    `${neu} Mann, ein Medizinball und 300 Zuschauer am Zaun.`,
    rund.length ? `Auf der Waage: ${rund.map(p=>`${p.vorname} ${p.name} plus ${ganz(3,6)} Kilo`).join(', ')}. ${rund.length===1?'Er spricht von Muskelmasse.':'Sie sprechen von Muskelmasse.'}` : 'Alle haben ihr Kampfgewicht gehalten. Der Fitnesstrainer lässt die Waage eichen.',
    launeText(x.laune, BALANCE.sommer.urlaub[x.urlaub].moral>0)].filter(Boolean)};
}
