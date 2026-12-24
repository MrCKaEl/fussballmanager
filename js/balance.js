// ================= BALANCE: alle Stellschrauben an einer Stelle =================
const BALANCE = {
  torBasis: 1.15,          // erwartete Tore je Team bei gleicher Stärke
  staerkeExponent: 1.8,   // wie stark Stärkeunterschiede durchschlagen
  heimvorteil: 1.12,      // Faktor auf die Torerwartung des Heimteams
  tagesform: 0.12,        // Zufallsschwankung je Spiel (±12 %)
  vereinStreuung: 1.5,    // Zufall auf das Vereinsniveau bei Spielbeginn
  spielerStreuung: 7,     // Abweichung der Spieler vom Vereinsniveau
  formWert: 0.6,          // interne Stärkepunkte je Formstufe (-3 bis +3)
  moralWert: 0.5,         // je Moralstufe; Form und Moral zusammen höchstens etwa ±1 auf der Anzeigeskala
  beidfuessig: 0.5,       // Bonus für beidfüßige Spieler
  skalaNull: 40, skalaSchritt: 3.6, // Anzeige: (intern − 40) / 3,6 ergibt die Skala 1 bis 15
  spezial: {stufe: 0.02,  // +2 % auf den Beitrag des Spielers je Stufe einer passenden Fähigkeit
    taktik: 0.008,        // je Fähigkeitsstufe im Team: Tempo stärkt Konter, Passspiel Kurzpass, Kopfball Flügelspiel, Zweikampf Pressing
    freistoss: 0.03,      // +3 % Torerwartung je Stufe des besten Freistoßschützen
    elfer: 0.05, reflexe: 0.06, // Elfmeter: +5 % Trefferquote je Schützenstufe, −6 % je Torwartstufe
    schwelle: 12},        // Trainingspunkte für Stufe 1; Stufe 2 braucht 24, Stufe 3 36
  training: {erholung:2, spielform:-1, athletik:-2, spezial:-1, frei:1, // Frischeänderung je Einheit
    stamm: 0.5,           // Einsatzserie (Eingespieltheit) je Spielform-Einheit für die Elf
    spielformBonus: 0.015,// +1,5 % Angriff und Abwehr im nächsten Spiel je Spielform-Einheit
    kondition: 0.06,      // −6 % Frischeverbrauch im nächsten Spiel je Athletik-Einheit
    entwicklung: 0.3,     // Entwicklungsbonus bei der Auf- und Abwertung je Trainingspunkt
    verletzung: 0.004},   // Verletzungsrisiko je Spieler und Athletik-Einheit
  gespraeche: 2,          // Spielergespräche je Woche
  stab: {training:[0,20000,40000,70000], scout:[0,15000,30000,55000], // Gehalt je Spieltag für Stufe 0 bis 3
    trainerBonus: 0.12,   // je Stufe +12 % Trainingsfortschritt (Entwicklung und Spezialtraining)
    trainerSchutz: 0.2},  // je Stufe −20 % Verletzungsrisiko bei Athletik
  frischeWirkung: 0.2,    // Frische 0 kostet 20 % Stärke
  frischeKosten: 16,      // Frischeverlust je 90 Minuten (ab 31 Jahren +2), läuft im Spiel ab
  frischeErholung: 10,    // Erholung je Woche
  erholungMuede: 0.1,     // zusätzliche Erholung je fehlendem Frischepunkt
  eingWirkung: 0.12,      // Eingespieltheit 0 kostet 12 % im Mannschaftsteil
  wechselMax: 5,          // Auswechslungen pro Spiel
  chancenFaktor: 1.6,     // vergebene Chancen je erwartetem Tor (nur Liveticker)
  szenenRate: 0.18,       // Wahrscheinlichkeit einer Spielszene je Minute (nur Liveticker)
  malusNachbar: 0.12,     // Stärkeverlust eine Reihe neben der gelernten Position
  malusFremd: 0.3,        // Stärkeverlust zwei Reihen entfernt (Verteidiger im Sturm)
  gelbRate: 2.0,          // gelbe Karten je Team und Spiel bei mittlerer Strenge
  rotRate: 0.035,         // glatt Rot je Team und Spiel
  verletzungRate: 0.13,   // Verletzungen je Team und Spiel
  einsatzKarten: 1.4, pressingKarten: 1.25,       // hoher Einsatz und hohes Pressing: mehr Karten
  einsatzVerletzung: 1.5, pressingVerletzung: 1.2,// und mehr Verletzungen
  gelbSperre: 5, rotSperre: 2, gelbRotSperre: 1,  // Sperre nach jeder 5. Gelben, Spiele Sperre für Rot und Gelb-Rot
  schiriFehler: 0.025,    // Chance je Tor und fehlender Kompetenzstufe, dass es zu Unrecht aberkannt wird
  schiriElfer: 0.0004,    // Chance je Minute und fehlender Kompetenzstufe auf einen strittigen Elfmeter
  spielerTagesform: 0.06, // Tagesform einzelner Spieler (±6 %), zeigt sich in der Note
  schwierigkeit: {leicht:1.07, mittel:1, schwer:0.93}, // Faktor auf Angriff und Abwehr des eigenen Teams
  taktik: {               // Wirkung der Taktikeinstellungen (Faktoren auf Angriff a oder Abwehr d)
    konterJeStufe: 0.05,      // Konter: je Offensivstufe des Gegners +5 % Angriff
    konterGegenPressing: 0.06,// Konter gegen hohes Pressing: +6 % Angriff
    konterAbwehr: 1.02,       // Konter: tiefe Grundordnung
    kurzpassGut: 1.06,        // Kurzpass ohne Störung
    kurzpassGegenPressing: 0.92,
    kurzpassGegenTief: 1.0,
    fluegelGegenDreier: 1.10, fluegelGegenFuenfer: 0.92, fluegelGegenTief: 1.06, fluegelSonst: 1.02,
    pressingAbwehr: 1.04, pressingGegenKurzpass: 1.10, pressingGegenKonter: 0.92, pressingFrische: 1.3,
    tiefAbwehr: 1.03, tiefAngriff: 0.96, tiefFrische: 0.9,
    abseitsEingespielt: 70,   // Abseitsfalle braucht eine eingespielte Abwehr
    abseitsGut: 1.04, abseitsGegenKonter: 1.10, abseitsSchlecht: 0.93,
    einsatz: 1.04, einsatzFrische: 1.35,
    manndeckungGegner: 0.7,   // der gedeckte Spieler bringt nur 70 % seiner Stärke
    manndeckungLuecke: 0.97   // dafür fehlt der eigenen Abwehr etwas Ordnung
  },
  gehaltBasis: 400000,    // Jahresgehalt (€) bei Stärke 60
  gehaltExponent: 3,
  ticketpreis: 18,        // € je Zuschauer (Standard, selbst einstellbar)
  preisElastizitaet: 0.7, // wie stark ein höherer Ticketpreis Zuschauer kostet
  sponsorBasis: 80000,    // € je Spieltag bei mittlerem Ansehen (Festbetrag-Angebot)
  marktwertBasis: 400000, // € Marktwert bei Stärke 60, 25 Jahre
  marktwertSteigung: 1.13,// Faktor je Stärkepunkt
  marktGroesse: 45,       // Spieler auf der Transferliste der Liga
  verhandlungen: 3,       // Geduld des Vereins in Verhandlungsrunden (bei Konkurrenz eine weniger)
  beraterGeduld: 3,       // Geduld des Spielerberaters
  konkurrenzChance: 0.25, // Chance, dass ein anderer Verein mitbietet
  transferFenster: [[1,4],[17,20]], // Spieltage, vor denen Transfers möglich sind (dazu die Sommerpause)
  kaderMin: 18, kaderMax: 28,
  gebotChance: 0.35,      // Chance je Spieltag auf ein Gebot für einen eigenen Listenspieler (bei Preis = Marktwert)
  tvGeld: 300000,         // € je Spieltag (v11b: von 200.000 erhöht, kleine Vereine hatten kaum Spielraum)
  kreditBasis: 2000000,   // Kreditrahmen der Bank: Basis plus Ansehen mal kreditJeAnsehen
  kreditJeAnsehen: 40000,
  kreditZins: 0.08,       // Zinsen einmalig auf die Summe, getilgt in Raten über 34 Spieltage
  betriebskosten: 120000, // € je Spieltag
  startkapitalMin: 2000000, startkapitalMax: 9000000,
  gewichtAngriff: {TW:0, AB:0.1, MF:0.5, ST:1},
  gewichtAbwehr:  {TW:2, AB:1, MF:0.5, ST:0.1},
  torGewicht: {TW:0.02, AB:0.7, MF:2.5, ST:6},
  abschnitte: 6,          // Spiel in 6 Abschnitte zu 15 Minuten
  ausrichtung: {'-2':[0.85,1.15], '-1':[0.93,1.07], '0':[1,1], '1':[1.07,0.93], '2':[1.15,0.85]}
};
const SAISONSTART = 2027, SPIELTAGE = 34, KEY = 'fm_spielstand_v1', FORMAT = 8;
const FORMATIONEN = {'4-4-2':[4,4,2],'4-3-3':[4,3,3],'3-5-2':[3,5,2],'4-5-1':[4,5,1],'5-3-2':[5,3,2],'3-4-3':[3,4,3]};
const REF_A = 4*BALANCE.gewichtAngriff.AB + 4*BALANCE.gewichtAngriff.MF + 2*BALANCE.gewichtAngriff.ST + BALANCE.gewichtAngriff.TW;
const REF_D = 4*BALANCE.gewichtAbwehr.AB + 4*BALANCE.gewichtAbwehr.MF + 2*BALANCE.gewichtAbwehr.ST + BALANCE.gewichtAbwehr.TW;
const AUSRICHTUNG = {'-2':'sehr defensiv','-1':'defensiv','0':'ausgewogen','1':'offensiv','2':'sehr offensiv'};
const TEIL = {TW:'abwehr', AB:'abwehr', MF:'mittelfeld', ST:'angriff'};
const TAKTIK = {sw:{normal:'Normal', kurzpass:'Kurzpassspiel', fluegel:'Flügelspiel', konter:'Konter'},
  pr:{'-1':'tief stehen','0':'normal','1':'hohes Pressing'}, af:{'0':'aus','1':'an'}, ei:{'0':'normal','1':'hoch'}};
const TAKTIK_NAME = {sw:'Spielweise', pr:'Pressing', af:'Abseitsfalle', ei:'Einsatz'};
const tkVon = x => Object.assign({sw:'normal', pr:0, af:0, ei:0, md:null}, x||{});
const BALLBESITZ = {normal:0, kurzpass:0.08, fluegel:0.02, konter:-0.08};
const BAHNEN = {normal:[0.32,0.36,0.32], kurzpass:[0.27,0.46,0.27], fluegel:[0.39,0.22,0.39], konter:[0.3,0.4,0.3]}; // links, Mitte, rechts
const STUFE = {leicht:'Leicht', mittel:'Mittel', schwer:'Schwer'};
const skW = x => begrenzt((x-BALANCE.skalaNull)/BALANCE.skalaSchritt, 1, 15);
const sk = x => Math.round(skW(x)), sk1 = x => skW(x).toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1});
const SF = {freistoss:['Freistoß',['AB','MF','ST']], kopfball:['Kopfball',['AB','ST']], tempo:['Tempo',['MF','ST']], zweikampf:['Zweikampf',['AB','MF']], passspiel:['Passspiel',['MF']], reflexe:['Reflexe',['TW']]};
const EINHEIT = {erholung:'Erholung', spielform:'Spielform', athletik:'Athletik', spezial:'Spezialtraining', frei:'Frei'};
const sfStufe = (p, k) => (p.sf && p.sf[k]) || 0;
const STAB = {training:{titel:'Trainingsassistent', namen:['Jonas Brückner','Petra Lindqvist','Rainer Vosskamp'], stufen:['Nachwuchstrainer','erfahrener Co-Trainer','Spitzen-Co-Trainer']},
  scout:{titel:'Scout', namen:['Malte Ewers','Carla Bettencourt','Henning Strohmeyer'], stufen:['Teilzeit-Scout','Chefscout','Spitzenscout']}};
const stabVon = S => (S.stab = S.stab || {training:0, scout:0, auto:false});
const SCHIRI_NAMEN = ['Holger Brandt','Tobias Kranich','Sven Dahlke','Miriam Ostholt','Jens Paulsen','Ute Rehberg','Kai Winterberg','Dennis Fahrenkrog','Ole Martens','Sabine Kühnert','Lars Eckhorst','Fabian Riedl','Nina Albers','Marc Hollwede'];
const KARTEN_GEWICHT = {TW:0.2, AB:1.3, MF:1.2, ST:0.6}, KARTEN_CHARAKTER = {'Launisch':1.5, 'Egoist':1.2, 'Ruhig':0.7};
function schirisErzeugen(S){ S.schiris = SCHIRI_NAMEN.map(n=>({name:n, strenge:ganz(1,5), kompetenz:gewichtet([[1,8],[2,17],[3,35],[4,28],[5,12]])})); }
// Schiedsrichter eines Spiels: fest aus der Position im Spielplan, ohne Speicherplatz
const schiriVon = (S, sp) => { const i = S.spiele.indexOf(sp); return S.schiris[((Math.imul(i+1, 2654435761) ^ Math.imul(S.saison, 40503)) >>> 0) % S.schiris.length]; };
const fehltHeute = p => p.sperre>0 || p.verl>0;
const einsatzbereit = (S, p) => !(p.verl>0) && p.fehlt!==S.saison*100+S.spieltag;

