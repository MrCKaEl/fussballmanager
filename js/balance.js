// ================= BALANCE: alle Stellschrauben an einer Stelle =================
const BALANCE = {
  torBasis: 1.27,          // erwartete Tore je Team bei gleicher Stärke
  staerkeExponent: 1.8,   // wie stark Stärkeunterschiede durchschlagen
  heimvorteil: 1.12,      // Faktor auf die Torerwartung des Heimteams
  tagesform: 0.12,        // Zufallsschwankung je Spiel (±12 %)
  vereinStreuung: 1.5,    // Zufall auf das Vereinsniveau bei Spielbeginn
  spielerStreuung: 7,     // Abweichung der Spieler vom Vereinsniveau
  formWert: 0.6,          // interne Stärkepunkte je Formstufe (-3 bis +3)
  moralWert: 0.5,         // je Moralstufe; Form und Moral zusammen höchstens etwa ±1 auf der Anzeigeskala
  beidfuessig: 0.5,       // Bonus für beidfüßige Spieler
  skalaNull: 40, skalaSchritt: 3.6, // Anzeige: (intern − 40) / 3,6 ergibt die Skala 1 bis 15
  sterneAb: [6, 8, 10, 12], // Talentsterne: ab dieser erreichbaren Endstärke (Anzeige 1 bis 15) gibt es 2, 3, 4 und 5 Sterne
  spezial: {stufe: 0.02,  // +2 % auf den Beitrag des Spielers je Stufe einer passenden Fähigkeit
    taktik: 0.008,        // je Fähigkeitsstufe im Team: Tempo stärkt Konter, Passspiel Kurzpass, Kopfball Flügelspiel, Zweikampf Pressing
    freistoss: 0.03,      // +3 % Torerwartung je Stufe des besten Freistoßschützen
    elfer: 0.05, reflexe: 0.06, // Elfmeter: +5 % Trefferquote je Schützenstufe, −6 % je Torwartstufe
    schwelle: 18},        // Trainingspunkte für Stufe 1; Stufe 2 braucht doppelt, Stufe 3 dreimal so viele. Geänderte Werte rechnet sfSchwelleRichten in Spielstände ein
  training: {              // Listen: Wirkung der ersten, zweiten, dritten … gleichen Einheit der Woche, danach gilt der letzte Wert
    frische: {erholung:[3,2,0], spielform:[-1], athletik:[-2], spezial:[-1], frei:[1,0], jugendtag:[1], angriff:[-1], abwehr:[-1], standards:[0], mplan:[0], video:[0], stabil:[0], team:[0]}, // Frischeänderung je Einheit
    zusatz: {erholung:[1,0], athletik:0.5}, // Nachmittag und Abend (js/einheiten.js): Frische durch Erholung, Anteil der Athletik an der Entwicklung
    pensum: {frei:7, frische:[1,1,2], verletzung:0.003, murrenAb:11, murren:0.04}, // so viele Einheiten je Woche ohne Aufschlag; Frischeverlust der ersten, zweiten, dritten … darüber, dabei Verletzungsrisiko je Spieler, ab der elften Chance auf sinkende Moral
    vorbereitung: [{last:0}, {last:4, tp:3, stamm:1, verletzung:0.1}, {last:12, tp:5, stamm:1.5, verletzung:0.25, moral:-0.12}], // eine, zwei, drei Einheiten am Tag in Sommer und Winter; last: fehlende Frische zum Start, tp: wie so viele Athletik-Einheiten
    teamMoral: [0.12,0.04,0], // Teamabend: Chance für jeden, dessen Moral nicht gut ist
    moral: [0.35,0.1,0], moralSauer: 1.5, // Chance je Spieler, dass die Moral an einem freien Tag steigt, und Faktor bei schlechter Laune
    stamm: 0.5,           // Einsatzserie (Eingespieltheit) je Spielform-Einheit für die Elf
    spielformBonus: [0.025,0.015,0.01,0], // mehr Angriff und Abwehr im nächsten Spiel je Spielform-Einheit
    angriffBonus: [0.04,0.02,0.01,0], abwehrBonus: [0.04,0.02,0.01,0], videoBonus: [0.01,0.005,0], // nur Angriff, nur Abwehr, beides
    standardBonus: [0.15,0.07,0], stabilBonus: [0.25,0.1,0], // mehr eigene Tore nach Ecken und Freistößen, weniger Verletzungen im nächsten Spiel
    kondition: 0.08, konditionMax: 5, // −8 % Frischeverbrauch im nächsten Spiel je Athletik-Einheit, höchstens so viele zählen
    entwicklung: 0.3,     // Entwicklungsbonus bei der Auf- und Abwertung je Trainingspunkt
    satt: 8, sattRest: 1/3, // ab so vielen Trainingspunkten je Halbserie zählt jeder weitere nur noch zu diesem Teil
    computer: 16,         // so viele Athletik-Einheiten je Halbserie rechnet die Auf- und Abwertung den Spielern der Computervereine an (0: sie trainieren nicht)
    verletzung: 0.004},   // Verletzungsrisiko je Spieler und Athletik-Einheit
  belastung: {            // Belastung je Spieler an Belastungstagen (js/belastung.js, itHarterTag). Belastende Zusatzeinheiten lässt aus, wer nicht voll trainiert
    anteil: {voll:1, dosiert:0.5, schonen:0}, // so viel vom Training kommt an (Eingespieltheit, Fähigkeiten, Entwicklung, Verletzungsrisiko)
    frische: {dosiert:{spielform:0, spezial:0, athletik:-1, angriff:0, abwehr:0, standards:0, mplan:0}, schonen:{spielform:1, spezial:1, athletik:1, angriff:1, abwehr:1, standards:1, mplan:1}}, // Frischeänderung statt der Werte in training.frische
    min: 70, schonen: 10, grenzen: [55,60,65,70,75,80,85]}, // Automatik: unter dieser Frische dosiert, noch einmal so viel darunter geschont
  einzeln: {              // Individualtraining (js/einzeln.js), je Extraschicht an Belastungstagen
    plaetze: [2,3,4,6],   // so viele Spieler zugleich, je Stufe des Trainingsassistenten
    frische: [1,1,0],     // Frischeverlust der ersten, zweiten, dritten … Extraschicht der Woche
    pauseUnter: 50, grenzen: [40,50,55,60,65,70,75,80,85,90], // Mindestfrische zu Beginn und zur Auswahl: müdere Spieler setzen aus und werden nicht gezogen
    staerke: [0.05,0.03], // Trainingspunkte für die Auf- und Abwertung: fester Teil und je Talentstufe (Athletik der Mannschaft: 0,15 und 0,05)
    faehigkeit: 0.4,      // Fortschritt im Verhältnis zu einer Einheit Spezialtraining
    position: 1, nah: 45, mittel: 90, jeWeitere: 0.25, // Umschulung: Punkte je Schicht, Bedarf bei nah und entfernt verwandten Positionen, je vorhandener Nebenposition 25 % mehr
    verletzung: 0.0015,   // Verletzungsrisiko je Extraschicht
    laune: 0.03},         // Chance je Extraschicht, dass Ehrgeizige Moral gewinnen oder Launische und Egoisten welche verlieren
  trainer: {              // Vorschlag des Trainingsassistenten: Nutzen je Einheit in Punkten, die höchsten kommen in den Plan
    grund: {erholung:1.6, spielform:1.5, athletik:1.5, spezial:1.4, frei:1.5},
    nochmal: {erholung:0.9, spielform:0.7, athletik:1, spezial:0.9, frei:2}, // so viel weniger bringt die gleiche Einheit noch einmal
    frischeZiel: 69, zielGegner: {leicht:-4, eng:0, stark:4}, zielPokal: 6, // gewünschte Frische am Montag
    frischeGrenze: 15, deutlich: 4,  // weiter zählt die Abweichung nicht, ab hier steht sie in der Begründung
    muede: 0.15, muedeAthletik: 0.09, // je fehlendem Frischepunkt mehr Erholung, weniger Athletik
    spielformGegner: {leicht:-0.5, eng:0.8, stark:0.4}, athletikGegner: {leicht:0.6, eng:-0.1, stark:-0.5},
    stammZiel: 6, stamm: 0.5,        // je fehlendem Einsatzpunkt mehr Spielform
    kurzDavor: 0.7, talent: 0.06, // Spieler vor der nächsten Stufe, je Talent im Kader
    moralZiel: 1, moral: 0.8, sauer: 0.2, // freier Tag: je fehlender Moralstufe im Kaderschnitt, je schlecht gelauntem Spieler (ab Stufe 3)
    zusatz: {jeStufe:[0,1,2,2], grund:{video:1.2, standards:1.1, erholung:0.9, stabil:0.9, team:0.8, spiel:1.35}, passt:0.3, muede:0.06, sauer:0.15}, // Zusatzeinheiten: höchstens so viele je Stufe des Assistenten, Nutzen wie oben
    klar: 4, heim: 2},               // ab diesem Stärkeunterschied ist ein Gegner klar schwächer oder stärker, Heimvorteil in Stärkepunkten
  gespraeche: {           // höchstens ein Gespräch am Tag, an Spieltagen keines (js/termine.js)
    sommer: 30, juli: 15, winter: 12, // so viele Gespräche passen in die Sommerpause bis zum 30. Juni, in die Wochen danach und in die Winterpause
    wirkung: [1,1,0.6,0.4,0.3,0.2], // Einzelgespräche nutzen sich ab: Wirkung des ersten, zweiten, dritten … einer Woche
    abstand: 3, wiederholt: 0.5},   // so viele Spieltage lang wirkt das nächste Gespräch mit demselben Spieler nur halb
  gespraechswunsch: 0.35, // Chance je Woche, dass ein unzufriedener Spieler von sich aus reden will
  notizen: {tag:[0.75,0.2], spiel:0.35, // Randnotizen ohne Auswirkung (js/randnotiz.js): Chance auf die erste und eine zweite je Trainingswoche, Chance nach dem Spiel
    reihe:0.4, teilAbstand:2, reihenAbstand:4, ruhe:34, // Chance auf eine Fortsetzungsgeschichte, Spieltage zwischen zwei Teilen und zwischen zwei Geschichten, so lange kommt kein Text doppelt
    ticker:0.12}, // Anteil der trockenen Bemerkungen an den Spielszenen im Liveticker
  privat: {               // Leben des Trainers neben dem Fußball (js/privat.js)
    tag: 3, start: 50, abend: 22, schwund: 0.13, // freier Abend am Donnerstag, Startwert der Bedürfnisse, Plus durch den Abend, wöchentlicher Verlust
    sieg: 3, niederlage: 5, jeGespraech: 1.5, sommer: 20, // Ergebnis wirkt auf „Kopf frei“, jedes Gespräch der Woche kostet Ruhe, Erholung zur neuen Saison
    gespraech: 0.1, mitte: 55, spanne: 25, // Lob, Kritik und Versprechen wirken höchstens so viel besser oder schlechter; volle Wirkung bei mitte ± spanne
    fall: 0.3, fallAbstand: 4, ruhe: 40, einzeln: 0.25, kater: [4,9,15,22,30], log: 30}, // Entscheidungen zu Hause: Chance je Woche, Mindestabstand, so lange keine doppelt; Anteil einzelner Abende; Abende bis zum nächsten Teil mit dem Kater
  rueck: {formationen:['4-4-2','4-3-3','3-5-2'], jeVerein:4, minuten:45, zuNull:0.2, staerke:0.6, // Elf des Spieltags: höchstens so viele je Verein, Mindestspielzeit, Notenbonus für Torwart und Abwehr ohne Gegentor, Anteil der Grundstärke, der nicht zählt
    texte:6, jeArt:2, tabelleAb:5, ueberraschung:8, kantersieg:4, torreich:6, spaet:86, frueh:3, // Besonderheiten: Anzahl, davon je Art, ab wann Tabellenplätze zählen, Platzunterschied, Tore Abstand, Tore gesamt, Minuten
    serie:4, ungeschlagen:8, sieglos:6, verletzt:5}, // Spiele am Stück, Verletzungen ab so vielen Spielen Pause
  wochenTempo: {ruhig:3600, normal:2400, schnell:1200}, // Trainingswoche: Millisekunden je Tag und je Ereignis
  stab: {training:[0,20000,40000,70000], scout:[0,15000,30000,55000], fanartikel:[0,6000,12000,22000], jugend:[0,8000,18000,35000], medizin:[0,6000,13000,25000],
    greenkeeper:[0,4000,8000,15000], bauleiter:[0,3000,6000,11000], ordnung:[0,3000,6000,10000], vertrieb:[0,4000,9000,16000], // Gehalt je Spieltag für Stufe 0 bis 3
    erkennt: [0,0.4,0.6,0.75],     // Chance je Scoutstufe, dass er einen geänderten Plan des Gegners bemerkt
    fehlalarm: [0,0.08,0.05,0.03], // Chance, dass er eine Umstellung ankündigt, die nicht kommt
    trainerBonus: 0.12,   // je Stufe +12 % Trainingsfortschritt (Entwicklung und Spezialtraining)
    trainerSchutz: 0.2},  // je Stufe −20 % Verletzungsrisiko bei Athletik
  medizin: {              // medizinische Abteilung (js/medizin.js)
    muedeAb: [60,45], muede: [1.5,2.5], alt: 1.3, // Verletzungsrisiko: Faktor unter Frische 60 und unter 45, ab 31 Jahren
    schutz: 0.08,         // je Stufe −8 % Verletzungen in Spiel und Training
    rueckfall: {vorsichtig:0.02, normal:0.12, schnell:0.3}, // Rückfallrisiko je vollem Spiel nach der Rückkehr
    rueckfallSpiele: 2, rueckfallSchutz: 0.15, rueckfallDauer: [0.8,1.7], // so viele Spiele gilt es, je Stufe −15 %, Dauer im Verhältnis zur ersten Verletzung
    schnellSpart: 0.3, langAb: 8, // schnelle Reha spart 30 % der Zeit (mindestens ein Spiel), vorsichtige kostet ein Spiel, ab 8 Spielen Pause zwei
    rueckstand: 8, rueckstandMax: 6, fitness: {vorsichtig:12, normal:0, schnell:-6}, // Frische bei der Rückkehr: 100 minus 8 je Spiel Pause (höchstens 6), dazu der Plan
    plaetze: [0,1,2,4],   // Einzelbetreuung: Plätze je Stufe
    heilung: 0.4,         // Chance je Spiel, dass ein betreuter Verletzter ein Spiel früher zurück ist
    frische: 2,           // betreute Spieler ohne Verletzung: zusätzliche Frische je Trainingstag
    erholtAb: 82, autoMuede: 66, autoVorsichtig: 6, // ab hier ist jemand erholt; wen die Abteilung selbst auswählt und ab welcher Dauer sie vorsichtig plant
    sommer: 8},           // Die Sommerpause zählt wie so viele Spiele
  frischeWirkung: 0.2,    // Frische 0 kostet 20 % Stärke
  frischeKosten: 16,      // Frischeverlust je 90 Minuten (ab 31 Jahren +2), läuft im Spiel ab
  frischeTorwart: 0.6,    // Torhüter verbrauchen nur diesen Anteil, unabhängig von Pressing und Einsatz
  frischeErholung: 10,    // Erholung je Woche
  erholungMuede: 0.1,     // zusätzliche Erholung je fehlendem Frischepunkt
  eingWirkung: 0.12,      // Eingespieltheit 0 kostet 12 % im Mannschaftsteil
  wechselMax: 5,          // Auswechslungen pro Spiel
  bank: {plaetze: 9,       // Ersatzspieler im Spieltagskader (Bundesliga und Pokal: 20 Spieler samt Elf)
    soll: {TW:1, AB:3, MF:3, ST:2}, doppelt: 0.95}, // so besetzt das Spiel freie Plätze, jeder weitere auf derselben Position zählt etwas weniger
  standard: {              // Ecken, Freistöße, Elfmeter (js/standard.js)
    anteil: {ecke:0.15, frei:0.03, freiStufe:0.025, freiMax:0.11, elfer:0.09}, // Anteil an den erwarteten Toren; Freistoß steigt je Stufe des Schützen
    normElfer: 0.81, normFlanke: 7.5, normKopf: 6.5, // was ein durchschnittlicher Schütze bringt, damit die Torzahl der Liga gleich bleibt
    passspiel: 4, technik: 3, kopfball: 5, gross: 3, // Stärkepunkte je Fähigkeitsstufe beim Flanken und Köpfen, Zuschlag für Innenverteidiger und Stürmer
    wucht: 0.03, min: 0.6, max: 1.5, // Wirkung je Stärkepunkt auf die Tore nach Ecken und Grenzen
    chancen: {ecke:0.22, frei:0.1}, eckenRate: 0.045}, // Anteil an den vergebenen Chancen und geklärte Ecken je Minute (nur Liveticker)
  chancenFaktor: 1.6,     // vergebene Chancen je erwartetem Tor, daraus folgt auch der xG-Wert je Schuss (nur Liveticker)
  szenenRate: 0.18,       // Wahrscheinlichkeit einer Spielszene je Minute (nur Liveticker)
  malusNeben: 0.04,       // Stärkeverlust auf einer Nebenposition
  malusNah: 0.12,         // auf einer verwandten Position (Linksverteidiger als Innenverteidiger)
  malusMittel: 0.2,       // auf einer entfernt verwandten Position (Linksverteidiger im defensiven Mittelfeld)
  malusFremd: 0.3,        // auf einer fremden Position (Verteidiger im Sturm)
  malusTor: 0.6,          // Feldspieler im Tor oder Torwart im Feld
  nebenChance: [0.5, 0.12], // Chance auf eine und auf eine zweite Nebenposition
  gelbRate: 2.0,          // gelbe Karten je Team und Spiel bei mittlerer Strenge
  rotRate: 0.035,         // glatt Rot je Team und Spiel
  verletzungRate: 0.13,   // Verletzungen je Team und Spiel, wenn alle frisch und unter 31 sind
  verletzungDauer: [[1,40],[2,25],[3,15],[4,8],[6,7],[10,4],[16,1],[24,0.7]], // Ausfall in Spielen und wie oft er vorkommt
  einsatzKarten: 1.4, pressingKarten: 1.25,       // hoher Einsatz und hohes Pressing: mehr Karten
  einsatzVerletzung: 1.5, pressingVerletzung: 1.2,// und mehr Verletzungen
  gelbSperre: 5, rotSperre: 2, gelbRotSperre: 1,  // Sperre nach jeder 5. Gelben, Spiele Sperre für Rot und Gelb-Rot
  schiriFehler: 0.025,    // Chance je Tor und fehlender Kompetenzstufe, dass es zu Unrecht aberkannt wird
  schiriElfer: 0.0004,    // Chance je Minute und fehlender Kompetenzstufe auf einen strittigen Elfmeter
  zweikampf: {jeMinute:1.5, wucht:7, min:0.12, max:0.88, abMinute:15, abAnzahl:4}, // Zweikämpfe im Liveticker-Spiel: Anzahl, wie stark Unterschiede durchschlagen, Grenzen der Siegchance, ab wann eine Schwachstelle gemeldet wird
  spielerTagesform: 0.06, // Tagesform einzelner Spieler (±6 %), zeigt sich in der Note
  schwierigkeit: {leicht:1.07, mittel:1, schwer:0.93}, // Faktor auf Angriff und Abwehr des eigenen Teams
  taktik: {               // Wirkung der Taktikeinstellungen (Faktoren auf Angriff a oder Abwehr d)
    konterJeStufe: 0.05,      // Konter: je Offensivstufe des Gegners +5 % Angriff
    konterGegenPressing: 0.06,// Konter gegen hohes Pressing: +6 % Angriff
    konterAbwehr: 1.02,       // Konter: tiefe Grundordnung
    konterRaum: [1, 0.5, 0],  // so viel vom Konterbonus bleibt, wenn die eigene Mannschaft 0, 1 oder mehr Stufen aufrückt (offensiv 1, sehr offensiv 2, hohes Pressing 1)
    aufrueckenLuecke: 0.5, aufrueckenMax: 0.15, // Aufrücken gegen einen überlegenen Angriff: Abzug auf die eigene Abwehr je Stufe mal Überlegenheit, höchstens 15 %
    kurzpassGut: 1.06,        // Kurzpass ohne Störung
    kurzpassGegenPressing: 0.92,
    kurzpassGegenTief: 1.0,
    fluegelGegenDreier: 1.10, fluegelGegenFuenfer: 0.92, fluegelGegenTief: 1.06, fluegelSonst: 1.02,
    pressingAbwehr: 1.04, pressingGegenKurzpass: 1.10, pressingGegenKonter: 0.92, pressingFrische: 1.3,
    tiefAbwehr: 1.03, tiefAngriff: 0.96, tiefFrische: 0.9,
    abseitsEingespielt: 70,   // Abseitsfalle braucht eine eingespielte Abwehr
    abseitsGut: 1.04, abseitsGegenKonter: 1.10, abseitsSchlecht: 0.93,
    einsatz: 1.04, einsatzFrische: 1.35,
    fluegelDuell: 0.35, fluegelMax: 0.08,   // Flügelspiel: eigene Außen gegen gegnerische Außenverteidiger, höchstens ±8 % Angriff
    zentrumDuell: 0.35, zentrumMax: 0.06,   // Kurzpassspiel: eigenes gegen gegnerisches Zentrum (DM, OM), höchstens ±6 % Angriff
    manndeckungGegner: 0.7,   // der gedeckte Spieler bringt nur 70 % seiner Stärke
    manndeckungLuecke: 0.97   // dafür fehlt der eigenen Abwehr etwas Ordnung
  },
  raum: {                 // freie Positionen und Deckung (js/raum.js)
    wirkung: 0.22, norm: 0.8, // Freiraum: höchstens ±22 % auf den Angriffsbeitrag eines Spielers, voll bei so viel weniger Deckung
    absicherung: [0.9,0.4],// wer Verteidiger nach vorn schiebt, öffnet hinten mehr, als der eine Mann wert ist; zusätzliche Verteidiger bringen weniger
    maximum: 0.09,        // für die ganze Mannschaft höchstens ±9 % Angriff
    zone: {'-1':6, '0':8, '1':11}, dichte: 1.3, // Zonengröße eng, normal, weit in Metern; große Zonen decken dünner
    zoneWeg: 22,          // so weit lässt sich eine Zone vom Spieler wegschieben (Prozent des Feldes)
    mannMax: 3, mannMehr: 0.02, // höchstens drei Manndeckungen, jede weitere kostet 2 % mehr Ordnung
    deckerAngriff: 0.8, deckerKarten: 1.4, // wer einen Mann deckt, trägt weniger zum Angriff bei und foult öfter
    kiChance: 0.35, kiAb: 1.06}, // Computergegner setzen je Viertelstunde mit 35 % einen Bewacher auf einen Spieler mit viel Freiraum an
  anweisung: {            // Anweisungen je Spieler (js/anweisung.js)
    vorn:   {IV:[0.09,0.2],  LV:[0.16,0.28], RV:[0.16,0.28], DM:[0.14,0.25], LM:[0.12,0.21], RM:[0.12,0.21], OM:[0.1,0.18], LA:[0.06,0.1], RA:[0.06,0.1], ST:[0.06,0.1]}, // Gewicht je Platz: mehr Angriff, weniger Abwehr
    hinten: {IV:[0.03,0.05], LV:[0.1,0.17],  RV:[0.1,0.17],  DM:[0.12,0.2],  LM:[0.14,0.24], RM:[0.14,0.24], OM:[0.16,0.28], LA:[0.18,0.31], RA:[0.18,0.31], ST:[0.18,0.31]}, // weniger Angriff, mehr Abwehr
    eignung: [0.65,1,1.35], // Gewinn, wenn ihm der Weg nicht liegt, wenn er geht, wenn er ihm liegt
    vornMehr: 0.12, vornKonter: 1.5, vornTief: 0.75, // Lücke hinten: je weiterem Mann ab dem dritten, gegen Konter, gegen tief stehende Gegner
    hart:  {a:1.02, d:1.05, frische:1.4, karten:2,    verletzung:1.4}, hartZweikampf: 0.015, // dazu je Stufe Zweikampf
    ruhig: {a:0.96, d:0.95, frische:0.7, karten:0.35, verletzung:0.6},
    einfachTagesform: 0.4, einfachAngriff: 0.96, // nur noch so viel der Tagesform zählt, im Guten wie im Schlechten
    ballVoll: 3, ballFrische: 1.15,              // so viele Spieler dürfen ohne Verlust das Dribbling oder den Abschluss suchen
    dribbelAb: 0.04, dribbelTempo: 0.03, dribbelWucht: 0.9, dribbelMax: 0.12, dribbelAbwehr: 0.97, dribbelDuelle: 1.7,
    schuss: -0.02, schussTechnik: 0.03, schussTief: 0.05, schussTor: 1.8,
    regieAb: 0.01, regiePass: 0.03, regieWucht: 0.5, regieMax: 0.05, regieGedeckt: 0.05, // wirkt auf den Angriff der ganzen Mannschaft
    kiChance: 0.25},      // Chance je Viertelstunde, dass ein Computergegner deinen Spielmacher in Manndeckung nimmt
  gegnerPlan: {           // Computergegner weichen manchmal von ihrer üblichen Spielweise ab
    anders: 0.31,         // Chance je Spiel auf einen anderen Matchplan im Schnitt, nur für die Anzeige beim Personal. Gerechnet wird mit BALANCE.gegentrainer.typ
    formation: 0.6, spielweise: 0.5, pressing: 0.35, haltung: 0.35, // was sich dann ändert (mindestens eins davon)
    schont: 0.12,         // Chance je Spiel, dass ein Stammspieler überraschend draußen bleibt
    formationMin: 0.96},  // andere Formation nur, wenn die Elf darin mindestens 96 % ihrer Stärke behält
  eigenplan: {            // eigener Matchplan (js/eigenplan.js)
    anteil: {geg:0.5, wir:0.25, ueben:0.25}, // was zählt: passt er zum Gegner, zu den eigenen Spielern, ist er eingeübt
    mitte: 0.49, wucht: 0.95, min: -0.22, max: 0.28, // Wirkung = (Summe − mitte) · wucht, in den Grenzen min und max
    wirkt: {links:[1,0,0], rechts:[1,0,0], zentrum:[1,0,0], konter:[0.7,0.5,0], pressing:[0.5,0.6,0], standards:[0,0,8], star:[0,1,0]}, // Anteil auf Angriff, Abwehr, Tore nach Standards
    auf: 0.06, halb: -0.01, // ab dieser Wirkung geht der Plan auf oder halb auf
    ueben: {stufen:[0.2,0.65,1], video:0.05, erfahrung:0.05, erfahrungMax:4}, // wie gut er nach 0, 1, 2 Einheiten sitzt, dazu je Videoanalyse und je früherem Spiel mit dieser Idee
    durch: [0,0.1,0.3,0.55,0.8,1], rache: 0.3, durchWirkung: 0.8, // wie sicher der Gegner nach so vielen gleichen Plänen aus fünf Spielen ist, Zuschlag nach einer Niederlage dagegen, so viel vom Überraschungsmoment geht verloren
    passt: {q:5, sf:0.08, fuenfer:0.15, dreier:0.15, niemand:0.1, gestoert:0.25, konter:0.45, konterAus:0.17, konterHoch:0.2, pressing:0.45, pressKurz:0.25, frisch:78, ecke:0.9, star:1.08}, // q: so stark schlägt ein Unterschied zum Mannschaftsschnitt durch
    ki: {ab:0.42, irrtum:0.5, geuebt:[0.3,1], erkennt:[0,0.35,0.6,0.8]}, // Matchpläne der Computertrainer: unter dieser Aussicht (Gegner und eigene Leute, 0 bis 1) lassen sie es, so weit verschätzen sie sich höchstens, wie gut er sitzt (von, bis), Chance je Scoutstufe, dass dein Scout den Plan herausbekommt
    schub: 0.07, ungeuebt: 0.5, schubMinuten: 20, // Plan B: kurzer Vorteil einer vorbereiteten Umstellung, ohne Üben die Hälfte
    meldet: [20,60], plaetze: 6}, // Minuten der Meldung im Ticker, so viele Pläne lassen sich speichern
  gegentrainer: {         // Trainer der Computervereine (js/trainer.js)
    typ: {                // plan: Chance, dass er mit eigenem Matchplan kommt, blick: wie gut er ihn auswählt. oft: Häufigkeit, anders: Chance je Spiel auf einen anderen Matchplan, merkt: wie gut er Wiederholungen nutzt, live: Chance je Gelegenheit, im Spiel umzustellen
      fuchs:    {plan:0.75, blick:0.8, oft:20, anders:0.35, merkt:0.9, live:0.85},
      daten:    {plan:0.8, blick:0.9, oft:18, anders:0.25, merkt:1, live:0.35, mehr:0.2}, // mehr: ist sich bei einem Muster früher sicher
      stur:     {plan:0.15, blick:0.3, oft:16, anders:0.1, merkt:0.1, live:0.1},
      zocker:   {plan:0.7, blick:0, oft:14, anders:0.65, merkt:0.4, live:0.6},
      maurer:   {plan:0.5, blick:0.5, oft:14, anders:0.25, merkt:0.55, live:0.4},
      motivator:{plan:0.3, blick:0.3, oft:18, anders:0.3, merkt:0.3, live:0.3, predigt:1.04}}, // predigt: Angriff und Abwehr nach der Halbzeit, wenn er nicht führt
    fenster: 5, ab: 3, abPressing: 4, // so viele Spiele schaut er zurück, ab so vielen gleichen erkennt er ein Muster, beim Pressing allein später
    sicher: [0,0,0,0.5,0.75,1], // wie sicher er dann ist, nach Zahl der gleichen Spiele
    rache: 0.4, racheDazu: 0.25, // er hat gegen diese Spielweise zuletzt verloren: Sicherheit allein deshalb, zusätzlich zum Muster
    vorbereitet: {angriff:0.93, abwehr:0.97, ueberrascht:1.04}, // dein Angriff und deine Abwehr, wenn du spielst, was er geübt hat, dein Angriff, wenn nicht
    geheim: 0.5,          // einen eigens geübten Gegenplan erkennt der Scout nur halb so oft wie andere Umstellungen
    fremd: 0.012,         // so viel muss eine Abweichung von der Lieblingstaktik im Gegenplan mindestens bringen
    wann: [30,45,60], umstellungen: 2, lohnt: 0.03, fuehrung: 0.4, // Zeitpunkte im Spiel (vor der Pause nur bei Rückstand), Höchstzahl, Mindestnutzen, seltener in Führung
    akte: 80, wartend: 12, bekannt: 0.45, rente: 67, heimisch: 0.75, // Länge des Gedächtnisses in Spielen, Trainer ohne Verein, Chance auf einen von ihnen, Ruhestand, Anteil aus dem eigenen Land
    raus: {ab:8, schluss:3, schonzeit:8, spiele:6, punkte:3, chance:0.4}, spruch:0.6}, // Entlassung: frühestens, nicht kurz vor Schluss, Schonzeit, höchstens so viele Punkte aus so vielen Spielen, Chance je Spieltag. spruch: Chance auf einen Satz nach dem Spiel
  coach: {                // Trainerprofil: Ruf und Schwerpunkte (js/coach.js)
    start: 8, startTitel: 8, spStart: 10, log: 12, verlauf: 12, // neuer Manager: so viel unter dem Ansehen des Vereins, je früherem Meistertitel in laufenden Spielständen dazu, Startwert der Schwerpunkte, gemerkte Einträge
    spiel: 0.9, jeStaerke: 0.04, heim: 0.06,     // Ruf je Ligaspiel: Ergebnis gegen die Erwartung aus der Kaderstärke
    tempo: 0.15, jePlatz: 0.35, sprung: 8,       // Saisonende: Anteil der Lücke zum Wert des Tabellenplatzes, je Platz über oder unter dem Ansehen des Vereins, höchstens
    titel: 3, pokal: 3, europa: [5,3,2], raus: 5, // Meister, Pokal, Sternenliga, Europatrophäe, Brückencup, Entlassung
    stufen: [25,50,75], fade: 0.94, kurs: 6,     // Schwellen der Stufen, so viel bleibt über den Sommer, Gewinn durch eine Fortbildung
    tun: {auf:1.2, halb:0.4, planB:0.3, sensation:0.6, aussen:0.4, jung:0.2, jungMax:4, versprechen:1, laune:0.3, gespraech:0.4, athletik:0.3, pensum:0.1, profi:1.5, kauf:2, verkauf:1.5, leihe:1, vertrag:0.8}, // was ein Schwerpunkt wächst
    rede: 1.03, redePause: [3,1,1],              // Ansprache: Angriff und Abwehr in der zweiten Hälfte, Spiele Pause danach je Stufe
    geuebt: 0.1, plaetze: 2, ermuedung: 0.96, verletzung: 0.92, ruhe: 0.85, abwerben: 0.5, nachlegen: 0.7, // Wirkung der höheren Stufen
    typ: {fuchs:['takt'], daten:['takt','verh'], stur:['schl'], zocker:['mot'], maurer:['schl','takt'], motivator:['mot']}, ueblich: [30,60], // Schwerpunkte der Computertrainer, üblicher Wert ohne und mit Begabung
    ki: {takt:0.12, tal:0.15, mot:0.15, schl:0.04, verh:0.04}, // so viel macht ein sehr guter oder schlechter Computertrainer höchstens aus
    ruf: 0.5, passt: 8, zuWeit: 20, mehrAb: 10, weltWechsel: 0.5, // Angebote: Anteil des Rufs gegenüber dem Ansehen des Vereins, Vorzug für passende Trainer, größter Abstand, ein Angebot mehr bei so viel Ruf über dem Verein
    sucht: {takt:0.45, jung:0.25, jungJe:6, alter:26, alterJe:0.6, geld:2, absturz:5}}, // Bedarf der Vereine
  gehaltBasis: 400000,    // Jahresgehalt (€) bei Stärke 60
  gehaltExponent: 3,
  ticketpreis: 18,        // € je Zuschauer, nur noch für sehr alte Spielstände. Üblich ist sonst der faire Preis, siehe fans.fairBasis
  preisElastizitaet: 0.7, // wie stark ein höherer Ticketpreis Zuschauer kostet
  sponsorBasis: 80000,    // € je Spieltag bei Ansehen 55 (Festbetrag-Angebot)
  sponsorSockel: 0.13, sponsorJeAnsehen: 63, // Faktor darauf: Sockel plus Ansehen geteilt durch 63
  preise: {               // Eintritt je Gegnerart (js/saison.js)
    anzahl: 4,            // so viele Vereine nach Ansehen gelten als Spitzenteams und als Abstiegskandidaten
    andrang: {derby:1, top:1.08, normal:1, keller:0.95},         // Zugkraft des Gegners (für Derbys kommt derbyAndrang dazu)
    elastizitaet: {derby:0.35, top:0.45, normal:0.7, keller:1.1}, // wie stark ein höherer Preis Zuschauer kostet
    duldung: {derby:1.2, top:1.3, normal:1, keller:0.9},          // fairer Preis im Verhältnis zum üblichen
    // Pokal, Relegation und Europa: fairer Preis im Verhältnis zum üblichen, dazu je Runde ab dem Achtelfinale, und wie stark ein höherer Preis Zuschauer kostet
    wettbewerb: {pokal:{duldung:1, runde:0.08, elastizitaet:0.7}, rel:{duldung:1.2, runde:0, elastizitaet:0.4}, cl:{duldung:1.4, runde:0.08, elastizitaet:0.45}, el:{duldung:1.3, runde:0.08, elastizitaet:0.5}, ec:{duldung:1.2, runde:0.08, elastizitaet:0.55}},
    wucher: 1.4,         // über dem fairen Preis bleiben zusätzlich so viel mehr Leute weg, Wucher lohnt sich nicht
    laut: 0.15, lautMax: 0.05},                                   // leerere oder vollere Ränge durch den Preis verändern den Heimvorteil
  saison: {               // Saisonplanung (js/saison.js)
    blitz: {last:3, stamm:0.5, verletzung:0.12, antritt:25000, preis:[50000,25000,12000,0], tore:1.6, moral:0.25, wirkung:[{kurve:3,familie:2},{familie:2},{familie:1},{kurve:-2}], entscheid:'Elfmeterschießen'}, // Blitzturnier, Werte nach Platzierung
    sponsor: {chance:{10:0.65, 20:0.35}, muede:0.2, jeJahr:0.04, zielVor:2, bonus:24}, // Chance auf so viel Prozent mehr, Abzug je Versuch, Aufschlag je weiterem Vertragsjahr, Zielplatz besser als der Kaderrang, Prämie in Spieltagsbeträgen
    arena: {anteil:0.3, jahre:3, ja:{kurve:-12, stamm:-5}, nein:2}, // Stadionname: Anteil am Sponsorenwert, Laufzeit, Stimmung
    shopVorsicht: 0.7,    // Haushaltsplan rechnet mit so viel des möglichen Gewinns im Fanshop
    lager: {              // last: fehlende Frische zum Saisonstart, schub: mehr Angriff und Abwehr am ersten Spieltag (abMinute: erst ab dieser Minute)
      heim:     {kosten:0,      last:3},
      kondition:{kosten:140000, last:14, verletzung:0.3, schub:0.18, abMinute:60},
      team:     {kosten:220000, last:5, stamm:3, moral:0.55, schub:0.08},
      technik:  {kosten:280000, last:8, tp:14, schub:0.05},
      reise:    {kosten:150000, last:16, wirkung:{kurve:-7, stamm:-3, familie:2}, mitglieder:0.05}},
    lagerSpiele: 10, lagerRest: 0.4,   // so viele Spieltage wirkt ein Trainingslager, am letzten davon noch mit diesem Anteil
    kondWirkung: 0.25,    // Konditionslager: so lange auch 25 % weniger Frischeverlust
    reiseSockel: 100000, reiseJeAnsehen: 11000, // Erlös der Marketingreise
    testExponent: 3, testTore: 1.35,   // Testspiele: wie stark Unterschiede durchschlagen, Tore bei gleicher Stärke
    test: {               // niveau: Stärke des Gegners von bis, stamm: Einsatzpunkte je Spieler der Elf
      frei:  {kosten:0,     last:-3},
      dorf:  {kosten:5000,  last:2, niveau:[36,44], stamm:0.5, moral:0.2,  verletzung:0.05, wirkung:{stamm:2, familie:3}},
      zweite:{kosten:15000, last:4, niveau:[54,60], stamm:1.5, moral:0.12, verletzung:0.08},
      europa:{kosten:0,     last:5, niveau:[76,82], stamm:1.5, moral:0.3,  verletzung:0.14, andrang:0.75, anteil:0.35, nochmal:0.6}},
    alleLast: 0.7, bankMoral: 0.2, jungTp: 0.5, // „Alle zeigen lassen“: weniger Last, Moral der Bank und Trainingspunkte für Spieler bis 21 je Test
    fans: {fest:{kosten:40000, last:2, wirkung:{stamm:3, familie:8}}, kurve:{kosten:12000, last:1, wirkung:{kurve:7, familie:-1}}, reise:{kosten:30000, last:0, wirkung:{kurve:4, stamm:4}},
      trikot:{kosten:18000, last:0, wirkung:{stamm:2, familie:3}}, benefiz:{kosten:0, last:3, wirkung:{kurve:2, stamm:3, familie:3}}},
    schnellAb: 1500000},  // Schnelldurchlauf: Trainingslager und Familienfest nur ab diesem Kontostand
  sommer: {               // Sommerpause vom letzten Spieltag bis zum 30. Juni (js/sommer.js)
    fahrt: {keine:{kosten:0, moral:-0.15}, grillen:{kosten:4000, moral:0.12}, insel:{kosten:60000, moral:0.35, presse:0.35, wirkung:{kurve:-3, stamm:-3}}},
    urlaub: {             // rost: Eingespieltheit geht verloren, last: fehlende Frische zum Saisonstart, tests: Termine für Testspiele, pfunde: Chance je Spieler auf Übergewicht
      kurz:  {rost:2,   last:3,  moral:-0.2, tp:1.5, tests:4, pfunde:0.02},
      normal:{rost:3,   last:0,  moral:0.08, tp:0,   tests:4, pfunde:0.03},
      lang:  {rost:4.5, last:-3, moral:0.3,  tp:0,   tests:3, pfunde:0.08}},
    pfundeFrische: 10, ereignisse: 3}, // so viel Frische fehlt dem, der zugelegt hat; so viele kleine Geschichten
  winter: {               // Winterpause (js/winter.js), Termine und Heilung je nach Länge in WINTERMASS. Testspiele rechnen mit saison.test
    ligaFrische: 93,      // Frische der Computervereine danach, so viel wie bei einer soliden Pause ohne Extras
    urlaub: {             // last: fehlende Frische zum Rückrundenstart, stamm: Eingespieltheit geht verloren, pfunde: Chance je Spieler auf Übergewicht
      kurz:  {last:4,  stamm:0.5, moral:-0.2, tp:1.5, pfunde:0.02},
      normal:{last:0,  stamm:1.5, moral:0.15, tp:0,   pfunde:0.04},
      lang:  {last:-3, stamm:3,   moral:0.4,  tp:0,   pfunde:0.09}},
    pfundeFrische: 12,    // so viel Frische fehlt dem, der zugelegt hat
    lager: {              // wie saison.lager
      heim:     {kosten:0,      last:2},
      sonne:    {kosten:230000, last:4,  stamm:2, moral:0.35, schub:0.07},
      kondition:{kosten:120000, last:12, verletzung:0.3, schub:0.17, abMinute:60},
      klausur:  {kosten:90000,  last:5,  stamm:1, moral:-0.2, sf:5, schub:0.045},
      golf:     {kosten:130000, last:12, wirkung:{kurve:-9, stamm:-4}}},
    lagerSpiele: 8, lagerRest: 0.4, golfSockel: 90000, golfJeAnsehen: 9000,
    halle: {last:2, verletzung:0.1, antritt:30000, preis:[60000,30000,15000,0], tore:4, moral:0.25, entscheid:'Neunmeterschießen', wirkung:[{kurve:3,familie:4},{familie:3},{familie:2},{kurve:-2,familie:2}]}, // Werte nach Platzierung
    feier: {keine:{kosten:0, moral:-0.15}, kegeln:{kosten:4000, moral:0.15}, nobel:{kosten:45000, moral:0.35, presse:0.35, wirkung:{kurve:-3, stamm:-3}}},
    fans: {singen:{kosten:20000, wirkung:{kurve:2, stamm:3, familie:6}}, klinik:{kosten:0, wirkung:{stamm:2, familie:2}}, kalender:{kosten:8000, wirkung:{kurve:4}}},
    ereignisse: 3,        // so viele kleine Geschichten erzählt der Bericht
    schnellAb: 1500000},  // „Vorschläge übernehmen“: Trainingslager in der Sonne nur ab diesem Kontostand
  laenderpause: {         // Wochenenden ohne Liga (js/kalender.js), Werte je Wochenende
    ab: 74,               // ab dieser Stärke ist ein Spieler Nationalspieler
    frisch: 8, reise: 2,  // zusätzliche Frische für alle, die dableiben, und für Nationalspieler
    verletzt: 0.012, dauer: [1,4], // Chance, dass ein Nationalspieler verletzt zurückkommt, und für wie viele Spiele
    moral: 0.12},         // Chance auf bessere Moral nach der Nationalmannschaft
  national: {             // Nationalmannschaften (js/national.js)
    kraft: 0.085, startPunkte: 15, // Wirkung des Stärkeunterschieds wie in den schlanken Ligen, Punkte der Weltrangliste je Stärkepunkt zu Beginn
    punkte: {f:12, q:30, t:45, k:45}, // so viele Punkte stehen höchstens auf dem Spiel: Freundschaft, Qualifikation, Turnier
    form: 0.5, treue: 1.5, laune: 3, rotation: 2, // Nominierung: Wirkung der Form, Bonus für viele Länderspiele, Eigensinn des Nationaltrainers, Wechsel in der Elf von Spiel zu Spiel
    wechsel: 4, eigentor: 0.03, toreJe: 0.05, // Einwechslungen, Anteil der Eigentore, Tore je Länderspiel und Punkt torGewicht in der Vorgeschichte
    fern: 40,             // Zufall in Punkten bei der WM-Qualifikation auf den anderen Kontinenten
    abstellung: 20000,    // € je Spieler und erreichter Runde bei EM und WM, dazu zwei Runden Grundbetrag
    amt: {                // Nationaltrainer (js/nationaltrainer.js)
      oben: 80, spanne: 55, heimat: 5, knapp: 8, // nötiger Ruf beim stärksten Verband Europas, so viel weniger beim schwächsten, Bonus im eigenen Land, so weit darunter bleibt eine kleine Chance
      besetzt: 0.4, anruf: 0.35, // je Länderspielpause: Chance, dass eine freie Stelle vergeben ist, und dass ein Verband von selbst anruft
      frische: [82,97], muede: 6, // Frische der Gäste aus anderen Ligen, Kosten eines selbst gecoachten Länderspiels für Spieler der eigenen Liga
      ruf: {ziel:2, fehl:-2, weg:-4, titel:8}}, // Ruf für ein erreichtes und ein verfehltes Ziel, Entlassung, zusätzlich für den Titel
    sommerMuede: 3, frust: 0.4}, // weniger Frische je Runde ab dem Viertelfinale, Chance auf schlechtere Moral nach dem Aus in der Gruppe
  pause: {                // Zeitraffer der Sommer- und Winterpause (js/pause.js)
    leer: {ruhig:320, normal:170, schnell:80},          // Millisekunden je Tag, an dem nichts passiert
    ereignis: {ruhig:6000, normal:4000, schnell:2000},  // und je Ereignis, damit man es lesen kann
    faelle: {winter:3, juni:2, juli:3}, // so viele besondere Fälle, dazu im Juni die auslaufenden Verträge
    markt: 4,             // so viele neue Spieler kommen unterwegs auf die Transferliste
    gebot: [0.95,1.3],    // Gebot für einen eigenen Spieler, Anteil am Marktwert
    strafe: 5000, arzt: 8000, halle: 6000, stadtfest: 5000, // € für einzelne Entscheidungen
    durchziehen: 0.35,    // Chance auf eine Verletzung, wenn ein Angeschlagener weitertrainiert
    talent: 0.9},         // Stärkepunkte für den Jugendspieler, der mit ins Trainingslager darf
  kabine: {               // Rangordnung, Grüppchen und Rivalen (js/kabine.js)
    fuehrer: 3, gruppeMin: 3, gardeAb: 32, meldungen: 2, // so viele Wortführer, Mindestgröße für Sprach- und Altersgruppen, Meldungen je Montag
    einfluss: {grund:4, alter:1.6, jahr:3, jahreMax:7, staerke:1.6, stamm:0.8, eigen:5, binde:8, leihe:15, // je Lebensjahr ab 18, je Jahr im Verein, je Punkt über dem Kaderschnitt, je gemeinsamen Einsatz zuletzt
      charakter:{'Führungsspieler':20, 'Teamplayer':4, 'Ehrgeizig':3, 'Egoist':2, 'Launisch':-3, 'Ruhig':-6}},
    runter: 0.15, hoch: 0.25, // Chance je Mitglied seines Grüppchens, dass ein saurer Wortführer es mitzieht oder ein gut gelaunter Schlechtgelaunte aufrichtet
    abgang: {gruppe:[0.9,0.75,0.65], gruppeRest:0.35, gewicht:8, rest:[0.5,0.3,0.2], // Chance auf eine Moralstufe weniger nach dem Abgang von Rang 1, 2, 3: im Grüppchen und bei allen anderen; gruppeRest gilt bis Rang gewicht
      wollteWeg:0.4, fremd:0.5, aufatmen:0.25, luecke:4}, // Anteil, wenn er unzufrieden war oder der Trainer nichts dafür kann; Chance auf bessere Laune nach einem Unruhestifter; Wochen ohne Wortführer
    lueckeErholung: 0,    // solange die Lücke besteht, bessert sich schlechte Moral mit diesem Anteil der üblichen Chance von selbst
    kapitaen: {rang:6, halt:0.65, sperre:6, murren:0.6}, // bis zu diesem Rang hört die Kabine auf ihn; Anteil der Moralverluste nach Niederlagen; Wochen bis zum nächsten Wechsel; Chance je Wortführer, dass ihn eine schwache Wahl ärgert
    gespraech: {rat:0.7, ratSauer:0.3, helfen:3, aussprache:0.8, hitzig:0.55, ab:4, lob:0.35},
    rivalen: {abstand:4, gespannt:3, streit:6, max:9, hitzig:1, ruhig:0.5, ruhe:1.5, zoff:0.35, ansporn:0.12}}, // Stärkepunkte Abstand; Spannung für die Stufen; Zuwachs je Spiel, in dem derselbe draußen bleibt; Abbau, wenn beide oder der andere spielt; Chancen je Woche
  marktwertBasis: 400000, // € Marktwert bei Stärke 60, 25 Jahre
  marktwertSteigung: 1.13,// Faktor je Stärkepunkt
  marktGroesse: 45,       // Spieler auf der Transferliste der Liga
  verhandlungen: 3,       // Geduld des Vereins in Verhandlungsrunden (bei Konkurrenz eine weniger)
  beraterGeduld: 3,       // Geduld des Spielerberaters
  konkurrenzChance: 0.25, // Chance, dass ein anderer Verein mitbietet
  transferFenster: [[1,4],[17,20]], // Spieltage, vor denen Transfers möglich sind (dazu die Sommerpause)
  kaderMin: 18, kaderMax: 28,
  leihe: {gebuehr: 0.12,  // Leihgebühr für eine ganze Saison als Anteil am Marktwert
    marktGroesse: 16, maxHolen: 3, geduld: 3, alterMax: 32, // Leihliste der Liga, Leihspieler je Verein, Verhandlungsrunden, Höchstalter
    optionAufschlag: 0.3, optionPreis: 1.2,  // Kaufoption beim Holen: +30 % Gebühr, Kaufpreis 120 % des Marktwerts
    chance: {Stamm:0.7, Rotation:0.45, 'Ergänzung':0.25},      // Chance je Verein, dass er einen Spieler leihen will
    anteil: {Stamm:[1,1,0.75], Rotation:[0.75,0.5], 'Ergänzung':[0.5,0.25]}, // Gehaltsanteil, den er übernimmt
    gebuehrFaktor: {Stamm:1, Rotation:0.6, 'Ergänzung':0},     // und wie viel Gebühr er zahlt
    optionChance: 0.35, optionZieht: 0.6,    // Chance auf eine Kaufoption und darauf, dass sie gezogen wird (ab 8 Einsätzen)
    entwicklung: 0.8, entwicklungAlter: 23, entwicklungSpiele: 8}, // Zusatzschub bei der Aufwertung für junge Leihspieler mit Spielpraxis
  anfrage: {stars: 3,     // Kaufanfragen für Spieler, die nicht auf dem Markt stehen; die besten 3 eines Vereins sind Leistungsträger
    faktor: {'Leistungsträger':1.9, Stammspieler:1.5, Rotation:1.2, 'Ergänzung':1}, // Preis im Verhältnis zum Marktwert
    vertragEnde: 0.8, streuung: 0.08, // Nachlass bei auslaufendem Vertrag, Zufall auf den Preis
    gleichzeitig: 3, dauer: 6, sperre: 6}, // laufende Anfragen je Manager, wie viele Spieltage eine gilt und ab wann man wieder fragen darf
  vertrag: {              // Laufzeiten nach Alter (Jahre: Gewicht). wunsch: was Spieler verlangen, computer: Jahre bei Computervereinen von bis
    alter: [{bis:22, wunsch:{2:35, 3:45, 4:20}, computer:[2,4]}, {bis:28, wunsch:{2:15, 3:50, 4:35}, computer:[2,4]}, {bis:30, wunsch:{2:55, 3:45}, computer:[2,3]},
      {bis:32, wunsch:{1:35, 2:55, 3:10}, computer:[1,2]}, {bis:99, wunsch:{1:75, 2:25}, computer:[1,2]}],
    torwart: 2,           // Torwarte gelten hier als so viele Jahre jünger
    kurz: 0.04, lang: 0.04, sicherheitAb: 29}, // Abzug je Jahr zu wenig oder zu viel (Anteil am Gehaltswunsch); ab diesem Alter stört ein längerer Vertrag nicht mehr
  frei: {ab: 17,          // Ablösefreie Wechsel: ab der Woche vor diesem Spieltag darf man mit Spielern reden, deren Vertrag im Sommer endet
    vorab: [0,0.7], winter: [0.2,0.8], woche: [0.01,0.09], // Chance auf eine Verlängerung vor der letzten Vertragssaison, zur Winterpause und danach je Spieltag: für den Verein entbehrlich bis unverzichtbar (halteEifer)
    perspektive: 0.5, perspektiveAlter: 23,    // bis zu diesem Alter sieht ein Verein schon diesen Teil der Entwicklung bis zum Potenzial
    wegwill: {grund:0.08, jePunkt:0.02, ab:4, jung:[21,0.5], charakter:{Ehrgeizig:0.08, Egoist:0.06, Teamplayer:-0.05}, faktor:0.12}, // Anteil der Spieler, die nicht verlängern wollen: mehr, wenn sie dem Verein entwachsen (je Punkt ab so vielen über dem Schnitt der besten Elf), weniger bis zum Alter jung; so viel der Chancen bleibt dann
    abwerben: [0.012,0.04], abwerbenKonkurrenz: 0.15, // Chance je Spieltag, dass er woanders unterschreibt; höher, wenn du verhandelst und jemand mitbietet
    handgeld: 0.15, handgeldJeStaerke: 0.008, handgeldMin: 0.1, handgeldMax: 0.35, // Handgeld als Anteil am Marktwert bei Stärke 60, Zuschlag je Punkt. Gezahlt wird in Jahresraten
    gehalt: 1.15, handgeldZaehlt: 0.5,         // Gehaltswunsch im Verhältnis zum üblichen Gehalt; ein Euro Handgeld zählt wie so viel Jahresgehalt
    geduld: 3, interesseMin: 0.25,             // Verhandlungsrunden, Wechselwille, unter dem er gar nicht redet
    konkurrenz: 0.35, konkurrenzJeStaerke: 0.02, konkurrenzSchnell: 0.2}, // Chance auf Mitbieter bei Stärke 65, Zuschlag je Punkt, Chance je Runde, dass sie schneller sind
  siegpraemie: {          // Prämie an die Mannschaft für einen Sieg oder das Weiterkommen (js/klausel.js), Stufen: keine, klein, ordentlich, üppig
    anteil: [0, 0.15, 0.35, 0.7],     // Summe als Anteil an den Gehältern eines Spieltags
    schub: [0, 0.01, 0.02, 0.035],    // so viel mehr Angriff und Abwehr
    gewohnt: 0.006, merkt: 0.4,       // Abzug je gewohnter Stufe, so schnell gewöhnt sich die Mannschaft um
    je: {sieg:1, bein:0.75, liga:0.5}, // so viel kostet jedes Spiel davon: einzelnes Spiel, Hin- und Rückspiel, Ligaphase in Europa
    moral: [0, 0.1, 0.2, 0.35]},      // Chance je eingesetztem Spieler auf bessere Moral nach der Auszahlung
  klausel: {              // Klauseln und Prämien in Verträgen und Ablösegesprächen (js/klausel.js)
    spiele: {Stamm:28, Rotation:18, 'Ergänzung':8}, // Einsätze je Saison, mit denen ein Spieler je Rolle rechnet
    toreJeGewicht: 0.055, zuNull: 0.28, // Tore je Spiel und Punkt torGewicht, Anteil der Spiele ohne Gegentor
    erfolgChance: [0.6,0.3,0.1],        // Platz 1 bis 3 bei Kaderrang bis 3, bis 6, darunter
    wert: {praemie:0.9, steig:0.9,      // Wert als Anteil am Gehaltswunsch: ein Euro Prämie, eine Gehaltssteigerung
      auto:[0.05,0.015,-0.02],          // automatische Verlängerung ab 29, ab 24 Jahren, darunter
      stamm:[0.09,0.065,0.04], stammBank:0.02, // Stammplatz für Ehrgeizige und Egoisten, normal, Ruhige; Zuschlag, wenn er sonst nicht gesetzt wäre
      aus:[0.09,0.055,0.025]},          // Ausstiegsklausel bis 130 %, bis 160 % des Marktwerts, darüber
    wunsch: 1.5,                        // so viel mehr zählt die Klausel, die sein Berater anspricht
    stammSpiele: 5, stammMindest: 3, stammMoral: 2, stammBrueche: 2, // Garantie: mindestens 3 von 5 möglichen Ligaspielen, Moralverlust, ab dem 2. Bruch endet der Vertrag im Sommer
    ausChance: 0.09,                    // Chance je Spieltag im Fenster, dass jemand die Ausstiegsklausel zieht, wenn Marktwert und Klausel gleich sind
    fremd: 0.14,                        // Anteil der Spieler bei Computervereinen mit Ausstiegsklausel
    zins: [0.06,0.14], zinsSchulden: 0.1, // Abschlag auf Raten je Jahr, normal und bei Vereinen, die Geld brauchen; Zuschlag, wenn schon viele Raten offen sind
    weiterWert: [0.55,0.45,0.3,0.12,0], rueckWert: [0.08,0.06,0.03,0,0], // Beteiligung und Rückkaufrecht bis 21, 24, 27, 30 Jahre, darüber
    rueckPreis: 1.4, rueckZieht: 0.45,  // Rückkauf für 140 % der Ablöse, Chance, dass er sich lohnt und gezogen wird
    nachSpiele: 20, nachChance: {Stamm:0.75, Rotation:0.45, 'Ergänzung':0.15}, // Nachzahlung nach so vielen Einsätzen, wie wahrscheinlich der Verein sie findet
    tausch: {Stamm:0.9, Rotation:0.75}, // Tauschspieler als Anteil am Marktwert, je nach Rolle beim neuen Verein
    weiterMarkt: 0.15,                  // Chance je Fenster, dass ein Computerverein einen Spieler weiterverkauft, an dem du beteiligt bist
    halten: {chance: [0.1,1], nochmal: 0.5, // Gegenangebot des alten Vereins bei ablösefreien Wechseln, für ihn entbehrlich bis unverzichtbar; Faktor für ein zweites
      von: [0.85,1.02], bis: [1.02,1.35], wegwill: [0.12,0.03], woche: 0.2}}, // Wert im Verhältnis zur Forderung, Abzug, wenn er ohnehin weg will, Chance je Spieltag, dass er danach verlängert
  bilanz: {mindest: 150000, anteil: 0.3, vergleich: 3, gleich: 20000, zeilen: 4}, // Ausschlag ab diesem Betrag oder Anteil an den laufenden Ausgaben, Vergleich ab so vielen gleichartigen Spielen, gilt als gleich, Zeilen in der Liste
  vorverkauf: {
    tage: 17,             // so viele Trainings- und Spieltage vorher gehen Karten in den Verkauf (eine Woche hat sechs)
    verlauf: {derby:[0.95,1.2], top:[0.92,1.4], normal:[0.8,2.2], keller:[0.7,3]}, // Anteil im Vorverkauf, Kurve (höher: die Leute kaufen später)
    familientag: 0.08,    // zusätzliche Zuschauer, wenn der Familientag am Montag feststeht
    tipps: 3, tippPause: 3, tippAb: 10000, tippSpiele: 68, preisRang: 4}, // Vorschläge je Heimspiel, Familientag und Ausbau frühestens nach so vielen Heimspielen wieder, ab so viel € je Spiel, Ausbau nur, wenn er sich in so vielen Heimspielen rechnet, Vorrang überhöhter Preise
  ausland: {              // schlanke Ligen im Ausland (js/ausland.js)
    plaetze: [1,3,5,8], breite: [9,6,4.5,3], // je Scoutstufe: Beobachtungen gleichzeitig, Unschärfe der Schätzung in Stärkepunkten
    dauer: [2,1,1,1], frisch: 35, // Spieltage bis zum Bericht, so viele Spieltage gilt er
    nah: 0.6,             // in den anderen deutschen Ligen schätzt der Scout genauer
    dossier: 40000,       // € für eine Datenmappe, die sofort Bescheid gibt
    gebot: 0.4,           // Anteil der Gebote für deine Spieler, die aus dem Ausland kommen, wenn dort jemand passt
    wechsel: 0.3, tausch: [4,7], tauschWinter: [1,3], // Anteil der auslaufenden Verträge, die zu einem Vereinswechsel führen, Wechsel zwischen deiner Liga und dem Ausland je Sommer und Winter
    tore: 1.33, heim: 1.12, kraft: 0.085, kader: 22}, // Tore je Mannschaft, Heimvorteil, Wirkung des Stärkeunterschieds, Kadergröße
  europa: {               // Internationale Wettbewerbe (js/europa.js), € je Verein, in den Verhältnissen der echten Prämien 2026/27 und rund ein Viertel davon, wie die Gehälter im Spiel: Antrittsgeld, Sieg und Remis in der Ligaphase, die ersten acht, Achtelfinale bis Finale, Titel
    cl: {start:3500000, sieg:500000, remis:170000, top:500000, runde:[1700000,2000000,2500000,3100000], titel:1200000},
    el: {start:900000, sieg:110000, remis:37000, top:140000, runde:[350000,500000,850000,1400000], titel:1100000},
    ec: {start:650000, sieg:95000, remis:32000, top:95000, runde:[180000,280000,480000,850000], titel:650000},
    streuung: 2.2, pokal: 0.18, andrang: 0.22}, // Zufall bei den Teilnehmern der übrigen Länder, Einfluss der Stärke auf die Pokalsieger anderer Länder, so viel voller ist das Stadion
  datensatz: {schnitt: 70, spreizung: 1.7, // Eigener Datensatz (js/datensatz.js): Schnitt der ersten Liga (beste 14 je Verein), so stark werden Unterschiede gestreckt
    stufeZwei: 76, jahre: 6}, // ab dieser Stärke beginnt eine Fähigkeit mit Stufe 2, so viele Jahre nach dem Datensatz kommen noch echte Kader dazu
  ligen: {vorsprung: 15, luecke: 5, // Italien: Keine Playoffs, wenn der Dritte so viele Punkte vor dem Vierten liegt, keine Ausspielung ab so vielen Punkten zwischen 16. und 17.
    ansehen: 6, ansehenMin: 20, gehaltAb: 0.25, // Ansehen durch den Aufstieg und Verlust durch den Abstieg, Gehaltskürzung nach dem Abstieg
    // spanne: Ansehen, das zu Platz 1 und Platz 18 passt. tv, betrieb: Anteil von Fernsehgeld und Betriebskosten der 1. Liga
    GER: {spanne:[90,40], tv:1, betrieb:1}, GE2: {spanne:[64,34], tv:0.5, betrieb:0.7}, GE3: {spanne:[44,22], tv:0.25, betrieb:0.45},
    ENG: {spanne:[95,50], tv:1.5, betrieb:1.2}, ESP: {spanne:[94,42], tv:1.05, betrieb:1}, ITA: {spanne:[93,42], tv:1.05, betrieb:1}, FRA: {spanne:[93,40], tv:0.95, betrieb:1},
    EN2: {spanne:[64,32], tv:0.65, betrieb:0.8}, ES2: {spanne:[64,32], tv:0.45, betrieb:0.7}, IT2: {spanne:[64,32], tv:0.45, betrieb:0.7}, FR2: {spanne:[64,32], tv:0.45, betrieb:0.7}},
  jobs: {zahl: [1,2,3], trotzdem: 0.3, // Angebote zu Saisonbeginn: Ziel verfehlt (nur mit dieser Chance), erreicht, Meister oder Aufsteiger
    meister: 12, aufstieg: 10, erfuellt: 5, verfehlt: -8, streuung: 10, jeLiga: 1}, // so viel mehr oder weniger Ansehen als der eigene Verein haben die Interessenten, Zufall, höchstens so viele je Liga
  statistik: {jahre: 5, zeilen: 30}, // so viele Saisons bleiben je Spieler gespeichert, Zeilen je Seite in der Spielersuche
  gebotChance: 0.35,      // Chance je Spieltag auf ein Gebot für einen eigenen Listenspieler (bei Preis = Marktwert)
  tvGeld: 300000,         // € je Spieltag im Mittel aller Plätze (v11b: von 200.000 erhöht, kleine Vereine hatten kaum Spielraum)
  tvPlatz: 60000,         // Platz 1 bekommt so viel mehr, Platz 18 so viel weniger, dazwischen gleichmäßig
  ansehen: {              // welches Ansehen zu Platz 1 und Platz 18 passt, steht je Liga in ligen
    tempo: 0.25, sprung: 7,      // Anteil der Lücke, der sich je Saison schließt, höchstens so viele Punkte
    herkunft: 0.2,               // so viel vom Ziel macht der Ruf zu Spielbeginn aus: bremst Höhenflug und Absturz
    niveauTempo: 0.5, niveauSprung: 2, // Niveau (Talente, Nachwuchs): Anteil der Lücke je Saison, höchstens so viele Punkte
    meister: 2, min: 20, max: 100, verlauf: 12}, // Zuschlag für den Titel, Grenzen, gemerkte Saisons
  kreditBasis: 2000000,   // Kreditrahmen der Bank: Basis plus Ansehen mal kreditJeAnsehen
  kreditJeAnsehen: 40000,
  kreditZins: 0.08,       // Zinsen einmalig auf die Summe, getilgt in Raten über 34 Spieltage
  betriebskosten: 120000, // € je Spieltag
  startkapitalMin: 2000000, startkapitalMax: 9000000,
  // Beitrag je Platz auf dem Feld zu Angriff und Abwehr, Gewicht als Torschütze
  gewichtAngriff: {TW:0, LV:0.15, IV:0.05, RV:0.15, DM:0.3, LM:0.5, RM:0.5, OM:0.7, LA:0.9, RA:0.9, ST:1},
  gewichtAbwehr:  {TW:2, LV:0.95, IV:1.05, RV:0.95, DM:0.7, LM:0.5, RM:0.5, OM:0.3, LA:0.15, RA:0.15, ST:0.1},
  torGewicht: {TW:0, LV:0.6, IV:0.8, RV:0.6, DM:1.5, LM:2.5, RM:2.5, OM:3.5, LA:5, RA:5, ST:6},
  kaderPlan: {TW:2, LV:2, IV:4, RV:2, DM:2, LM:2, RM:2, OM:2, ST:4}, // Kader zu Spielbeginn
  titel: {                // Titelkampf und Meisterfeier (js/titel.js)
    ab: 26, naehe: 6,     // ab diesem Spieltag (bei 34, ligaMass passt ihn an), bis zu so vielen Punkten Rückstand
    matchball: 0.85,      // so heiß ist es mindestens, wenn der Titel an diesem Tag fallen kann (1 ist das Höchste)
    andrang: 0.35, andrangGast: 0.08, // so viel mehr wollen im heißesten Fall ins Stadion: Gastgeber oder Gast im Titelkampf
    laune: 14, launeSicher: 30, radio: 12, radioNachhall: 8, // angezeigte Stimmung im Stadion: Titelkampf, Titel schon sicher, Tore der Konkurrenz und wie viele Minuten sie nachwirken
    zeigen: 0.3,          // ab hier Zeilen im Büro, Meldungen und Choreo
    rede: {fans:{kurve:5, stamm:4, familie:4}, moral:0.4, vorstand:4}}, // Wirkung der Rede bei der Feier
  fans: {
    ergebnis: 8,          // Stimmungspunkte zwischen Sieg und Niederlage, gemessen an der Erwartung
    derbyFaktor: 2, derbyAndrang: 1.1,
    beruhigung: 0.04,     // Anteil, um den sich die Stimmung je Spieltag der Mitte (50) nähert
    imStadion: {grund:0.6, voll:24, derby:6, choreo:6, tor:9, torSpaet:9, erwartung:16, jubel:14, nachhall:10}, // angezeigte Stimmung im laufenden Heimspiel: Laune der Fans, volle Ränge, Spielstand, Erwartung, Nachhall eines Tors in Minuten
    heimKurve: 0.08,      // Heimvorteil ±8 % bei bester oder schlechtester Laune der Kurve
    choreo: 0.05, sonderzug: 0.05, // Choreo: +5 % Heimvorteil, Sonderzug: −5 % für den Gastgeber
    andrangPlus: 0.12, andrangMinus: 0.55, familientagAndrang: 1.11, // Zuschauer nach Laune des Stammpublikums. Der Familientag wirkt nur auf Karten, die noch nicht verkauft sind, zusammen etwa 8 %
    fairBasis: 8, fairJeAnsehen: 0.37, // fairer Eintritt in €: Basis plus Ansehen mal Faktor
    preisAerger: 14,       // Stimmungsverlust je Heimspiel bei doppeltem fairem Preis
    mitgliederWachstum: 0.006, // je Spieltag bei voller Begeisterung
    dauerkarte: {guenstig:0.65, fair:0.75, teuer:0.9}, // Preis im Verhältnis zu 17 Einzelkarten
    dauerkartenAnteil: 0.5, dauerkartenMax: 0.65, dauerkartenElastizitaet: 1.4,
    postChance: 0.25,     // Fanpost je Woche
    abnutzung: 4,         // Wiederholung einer Aktion innerhalb so vieler Spieltage wirkt halb
    trainingFrische: 4,   // Frischeverlust durch das öffentliche Training
    aktion: {
      autogramm:  {kosten:8000,  wirkung:{kurve:0, stamm:2, familie:4}},
      stammtisch: {kosten:4000,  wirkung:{kurve:1.5, stamm:1.5, familie:0.5}},
      training:   {kosten:0,     wirkung:{kurve:1, stamm:2, familie:2.5}},
      choreo:     {kosten:25000, wirkung:{kurve:5, stamm:1, familie:0}},
      familientag:{kosten:30000, wirkung:{kurve:-0.5, stamm:1, familie:7}},
      sonderzug:  {kosten:25000, wirkung:{kurve:4, stamm:2, familie:0}}},
    artikel: {            // Einkauf und üblicher Preis in €, Käufe je Zuschauer
      trikot: {einkauf:28,  preis:69, rate:0.02},
      schal:  {einkauf:6,   preis:18, rate:0.048},
      muetze: {einkauf:7,   preis:20, rate:0.024},
      becher: {einkauf:2.5, preis:9,  rate:0.04},
      pluesch:{einkauf:8,   preis:22, rate:0.024}},
    neuheit: {            // entwickelte Artikel: dazu Entwurf in € bei 40.000 Plätzen, Dauer in Spieltagen, Jahreszeit
      ente:     {einkauf:2.5, preis:9,  rate:0.016, entwurf:36000, dauer:2, zeit:'immer'},
      brett:    {einkauf:4,   preis:14, rate:0.01,  entwurf:42000, dauer:2, zeit:'immer'},
      zwerg:    {einkauf:9,   preis:25, rate:0.008, entwurf:66000, dauer:3, zeit:'sommer'},
      schuerze: {einkauf:7,   preis:22, rate:0.009, entwurf:54000, dauer:3, zeit:'sommer'},
      latschen: {einkauf:6,   preis:19, rate:0.011, entwurf:60000, dauer:3, zeit:'sommer'},
      strampler:{einkauf:7,   preis:20, rate:0.007, entwurf:36000, dauer:3, zeit:'immer'},
      pulli:    {einkauf:15,  preis:45, rate:0.009, entwurf:90000, dauer:3, zeit:'weihnachten'},
      kalender: {einkauf:5,   preis:15, rate:0.014, entwurf:48000, dauer:3, zeit:'weihnachten'},
      bett:     {einkauf:16,  preis:45, rate:0.005, entwurf:78000, dauer:3, zeit:'immer'},
      puzzle:   {einkauf:6,   preis:20, rate:0.007, entwurf:48000, dauer:2, zeit:'winter'},
      hund:     {einkauf:6,   preis:19, rate:0.006, entwurf:34000, dauer:3, zeit:'immer'},
      toaster:  {einkauf:14,  preis:39, rate:0.005, entwurf:72000, dauer:4, zeit:'immer'},
      socken:   {einkauf:3,   preis:10, rate:0.018, entwurf:39000, dauer:2, zeit:'immer'},
      poncho:   {einkauf:3.5, preis:12, rate:0.014, entwurf:42000, dauer:2, zeit:'winter'},
      oeffner:  {einkauf:4,   preis:13, rate:0.012, entwurf:36000, dauer:3, zeit:'immer'},
      quartett: {einkauf:4,   preis:12, rate:0.01,  entwurf:30000, dauer:2, zeit:'immer'},
      kissen:   {einkauf:4,   preis:13, rate:0.011, entwurf:42000, dauer:2, zeit:'winter'}},
    entwicklung: {
      pause: 5,           // so viele Spieltage nach den letzten Ideen oder dem letzten Auftrag kommen neue
      plaetze: 4,         // so viele neue Artikel passen gleichzeitig ins Regal
      nachfrage: 0.8,     // Faktor auf alle Käufe neuer Artikel: höher heißt, Entwickeln lohnt sich mehr
      erstauflage: 1.6,   // erste Auflage: Käufe je Zuschauer mal Plätze mal diesem Wert
      reizVon: 0.4, reizBis: 1.7, renner: 1.3, flop: 0.75, // wie gut ein Artikel ankommt (1 = üblich), Grenzen für das Urteil
      schaetzung: [0.6,0.45,0.28,0.12], // so weit liegt die Einschätzung höchstens daneben, je Stufe des Assistenten
      reizStart: 1.5, reizDauer: 16, reizMin: 0.3, auslauf: 22}, // Reiz des Neuen: Beginn, Abklingen in Spieltagen, Rest; ab wann er ausläuft
    onlineAnteil: 0.6,    // Onlinekäufe je Mitglied im Verhältnis zu einem Zuschauer
    rabatt: [[1000,0.05],[2500,0.1],[5000,0.16]], // Mengenrabatt im Einkauf ab Stückzahl
    lagerkosten: 0.015,   // Anteil des Lagerwerts je Spieltag
    restposten: 0.4,      // alte Trikots bringen am Saisonende noch 40 % des Einkaufspreises
    vorrat: 4,            // Der Assistent plant so viele Spieltage voraus
    assistentVerkauf: 0.06, assistentEinkauf: 0.1}, // +6 % Verkäufe je Stufe, Stufe 3 kauft 10 % günstiger ein
  pokal: {
    kampfgeist: 1,        // Faktor auf Angriff und Abwehr eines Unterklassigen gegen einen Erstligisten
    praemie: [100000,200000,400000,800000,1500000], amateur: 3, siegpraemie: 1500000, // € je erreichter Runde, dazu für den Titel
    finalpreis: 45,       // € je Karte im Finale
    erholung: 6,          // Frische bis zum Wochenende, ein Pokalspiel kostet etwa 16
    gast: {frische:[[0.09,94,98],[0.24,81,91],[0.5,70,85],[0.59,88,95],[1,73,86]], streuung:10, min:35}, // Klubs aus anderen Ligen: Frische der ersten Elf und der Bank bis zu diesem Anteil der Saison. So gewählt, dass die aufgestellte Elf so frisch ist wie die der Computervereine in der eigenen Liga
    leicht: 0.5,          // Computervereine der eigenen Liga: Anteil der Müdigkeit aus Pokal- und Europaspielen, die nur überschlagen werden (sie wechseln durch)
    wechselExtra: 1,      // zusätzlicher Wechsel in der Verlängerung
    elferBasis: 0.76, elferStaerke: 0.004, // Trefferquote im Elfmeterschießen und Einfluss je Stärkepunkt
    fansWeiter: 1.5, fansTitel: 14, fansBlamage: 4, siegAnsehen: 2},
  stadion: {
    maximum: 90000, tribMax: 28000,           // Plätze insgesamt und je Tribüne
    preis: {sitz:800, steh:500},              // Baukosten je Platz, über 40.000 Plätzen teurer
    ausbau: {2000:{dauer:6, faktor:1.05}, 5000:{dauer:10, faktor:1}, 10000:{dauer:15, faktor:0.95}}, // Größe: Spieltage Bauzeit, Kostenfaktor
    sperrung: 0.5,                            // Anteil der Tribüne, der während des Baus gesperrt ist
    sommer: 8,                                // Die Sommerpause zählt wie so viele Spieltage Bauzeit
    pech: 0.07, glueck: 0.05,                 // Chance je Spieltag auf Verzug oder Vorsprung
    kredit: {anzahlung:0.4, zins:0.1, raten:68}, // Baukredit: Anzahlung, Zinsen einmalig, Raten in Spieltagen
    unterhalt: 1,                             // € je neuem Platz und Spieltag
    stehPreis: 0.5,                           // neue Stehplätze kosten den halben Eintritt
    gebietAb: 17, gebietJeAnsehen: 1100, gebietMin: 1.04, // Einzugsgebiet, also so viele Leute wollen im Mittel ins Stadion: (Ansehen − 17) mal 1.100, mindestens 4 % mehr als Plätze zu Spielbeginn
    andrang: {sockel:0.3, eigen:0.85, gast:0.2}, // Anteil des Einzugsgebiets, der zu einem Ligaspiel kommen will: Sockel, dazu je 100 Ansehen des Gastgebers und des Gegners
    spielbetrieb: 0.28,                       // Kosten je Zuschauer (Ordner, Nahverkehr, Reinigung) im Verhältnis zum fairen Eintritt
    zulaufJePlatz: 0.012, zulaufMax: 0.06,    // Wachstum des Einzugsgebiets je Tabellenplatz über der Erwartung und Saison
    zugAussen: 0.35, zugSteh: 1.15, // Plätze über dem Einzugsgebiet locken noch so viele zusätzliche Leute an, neue Stehplätze ziehen so viel stärker
    neugier: 0.06, neugierSpiele: 3,          // nach einer Eröffnung kommen drei Heimspiele lang 6 % mehr
    lautSteh: 0.002, lautMax: 0.03, lautDach: 0.01, lautEcken: 0.005, // Heimvorteil je 1.000 neue Stehplätze (höchstens +3 %) und je Dachstufe
    anbindung: 0.04, dachWinter: 0.04,        // mehr Zuschauer je Stufe, das Dach nur im Winter
    logen: [0,25000,60000,110000],            // € je Heimspiel bei 40.000 Plätzen und Ansehen 60
    gastro: [0,0.6,1.2,1.9],                  // € je Zuschauer
    einrichtung: {                            // Kosten bei 40.000 Plätzen, Dauer in Spieltagen
      logen:    {kosten:[1200000,2200000,3500000], dauer:[5,8,11]},
      gastro:   {kosten:[700000,1000000,1400000],  dauer:[4,6,8]},
      anbindung:{kosten:[900000,1400000,2000000],  dauer:[5,8,12]},
      dach:     {kosten:[900000,1300000,1900000,7500000],  dauer:[6,8,10,16]}, // das schließbare Dach ist das Prunkstück und rechnet sich kaum
      licht:    {kosten:[600000,900000,1300000],   dauer:[3,4,5]},
      ecken:    {kosten:[1100000,1200000],         dauer:[6,7]},
      tafel:    {kosten:[600000,1100000],          dauer:[3,4]},
      fassade:  {kosten:[1000000],                 dauer:[6]},
      vorplatz: {kosten:[400000,800000,1100000],   dauer:[3,5,6]}},
    form: {                                   // Bauarten: Preisfaktor, Lautstärke und Schatten auf dem Rasen (1 = wie Stahl)
      dach:{stahl:{preis:1, laut:1, schatten:1}, glas:{preis:1.2, laut:0.9, schatten:0}, zelt:{preis:0.85, laut:0.75, schatten:0.5}, solar:{preis:1.3, laut:0.9, schatten:1}},
      licht:{mast:{preis:1}, schraeg:{preis:1.15}, ring:{preis:1.3}},
      fassade:{klinker:{preis:1}, farben:{preis:0.9}, led:{preis:1.8}},
      vorplatz:{ball:{preis:1}, pokal:{preis:1}, kicker:{preis:1}}},
    umbau: {anteil:0.35, dauer:3},            // nur die Bauart wechseln: Anteil der bisherigen Baukosten, Spieltage
    schatten: [0,0,0,0.1,0.25],               // so viel langsamer wächst der Rasen je Dachstufe
    eckenPlaetze: 0.03,                       // neue Plätze je zwei geschlossene Ecken, Anteil am Bestand
    heimErloes: {licht:[0,9000,21000,36000], tafel:[0,9000,24000], vorplatz:[0,3000,12000,20000]}, // € je Heimspiel bei 40.000 Plätzen und Ansehen 60
    ledErloes: 20000, solarErloes: [0,2500,5000,7000,7000]}, // Leuchtfassade je Heimspiel, Solardach je Spieltag
  jugend: {
    etat: [0,15000,35000,70000],  // € je Spieltag für die vier Etatstufen
    jahrgang: [2,3,3,4],          // neue Spieler je Saison nach Etatstufe, dazu kommen Jugendtag und Talentsichter
    platz: 20,                    // so viele Spieler fasst die U19, wenn du selbst jemanden holst
    jugendtag: {klein:{kosten:25000, jungs:5, plus:-4.5, andrang:[31,58], fans:{familie:2}}, gross:{kosten:70000, jungs:8, plus:-3.5, andrang:[96,184], fans:{familie:5, stamm:1}}}, // plus: Endstärke gegenüber dem Sommerjahrgang ohne Etat
    jugendtagMax: 2, probeFrist: 2, // höchstens so viele je Jugendtag aufnehmen, so viele Spieltage warten die Jungs auf eine Antwort
    vageTag: 1.5, vageReise: 1.2, // Prognose vor der Aufnahme: Faktor auf unschaerfe
    fehlgriff: 10,                // so viel zu gut wirkt ein Fehlgriff des Talentsichters
    region: {umland:{kosten:8000, plus:0, fehl:0.12}, nachbarn:{kosten:15000, plus:1.5, fehl:0.18}, sued:{kosten:25000, plus:3, fehl:0.27}, uebersee:{kosten:40000, plus:4.5, fehl:0.38}}, // € je Spieltag, Zuschlag, Chance auf einen Fehlgriff
    reise: {jeSaison:2, dauer:[3,5,8], namen:[[1,1],[1,2],[1,3]], plus:[0,0.5,1], fehl:[1.3,1,0.7]}, // Reisen je Saison, Spieltage, Zahl der Namen, Zuschlag und Faktor auf die Fehlgriffe je Dauer
    entschaedigung: {ab:55, faktor:60000, min:10000}, // Ausbildungsentschädigung nach der Prognose
    potenzial: 61, jeNiveau: 0.6, // mittlere Endstärke (intern) eines Talents bei Vereinsniveau 60, dazu je Niveaupunkt
    potenzialJeStufe: 2, streuung: 8, // Zuschlag je Etatstufe, Zufall
    start: 42,                    // mittlere Stärke mit 15 Jahren
    wachstum: 0.22,               // Anteil der Lücke zur Endstärke, der sich je Saison schließt
    trainerWachstum: 0.12, etatWachstum: 0.04, mitWachstum: 1.6, mitPlaetze: 2, // Jugendtrainer und Etat je Stufe, Training bei den Profis
    unschaerfe: [10,6.5,4,2],     // Prognose ± je Stufe des Jugendtrainers (intern, 3,6 Punkte sind eine Stufe der Anzeige)
    fokus: 3,                     // so viel öfter kommt die gesuchte Position
    sprungChance: 0.08, sprung: 2.5, // Chance je Spieltag, dass ein Talent einen Satz macht
    angebotChance: 0.06, angebotAb: 70, halteAnteil: 0.15, // Abwerbeversuche: Chance je Spieltag, Mindesttalent, Kosten des Fördervertrags
    gegner: 49,                   // Stärke der U19 eines Computervereins bei Niveau 60
    profiAb: 17, vertragsjahre: 3, abschlussVor: 4, abgangAb: 66}, // so viele Spieltage vor Schluss erinnert das Büro an die 18-Jährigen
  karriereende: {chance:{32:0.05, 33:0.2, 34:0.45, 35:0.7}, torwart:2}, // Chance nach Alter, Torwarte hören zwei Jahre später auf, mit 36 ist Schluss
  gelaende: {
    plaetzeStart: 3, land: [600000,1000000,1600000], // Bauplätze zu Beginn, Preis der weiteren Grundstücke (alle Kosten bei 40.000 Plätzen)
    haus: {                                   // Kosten und Dauer in Spieltagen je Stufe
      shop:    {kosten:[900000,1500000,2400000],  dauer:[5,8,10]},
      museum:  {kosten:[700000,1300000,2000000],  dauer:[5,8,10]},
      hotel:   {kosten:[1800000,3200000,4600000], dauer:[9,13,16]},
      fanhaus: {kosten:[500000,900000,1500000],   dauer:[4,6,8]},
      solar:   {kosten:[700000,1000000,1600000],  dauer:[3,5,7]},
      parkhaus:{kosten:[900000,1200000,1500000],  dauer:[5,7,8]},
      soccer:  {kosten:[900000,1600000,2300000],  dauer:[4,7,9]},
      training:{kosten:[1500000,2600000,3900000], dauer:[7,11,14]},
      internat:{kosten:[1200000,2000000,3000000], dauer:[7,10,12]},
      reha:    {kosten:[1000000,1800000,2700000], dauer:[6,9,12]}},
    erloes: {museum:[0,7000,17000,30000], hotel:[0,17000,43000,76000], solar:[0,6000,14000,25000], parkhaus:[0,5000,11000,17000], soccer:[0,8000,21000,37000]}, stil: 100000, // € je Spieltag bei 40.000 Plätzen und Ansehen 60
    wirkung: {shop:[0,0.15,0.35,0.55], museum:[0,0.15,0.3,0.45], fanhaus:[0,0.3,0.6,0.9], parkhaus:[0,0.015,0.03,0.045],       // Verkäufe, Stimmungspunkte je Spieltag
      training:[0,0.06,0.14,0.21], internat:[0,0.08,0.18,0.27], reha:[0,0.08,0.16,0.24]},        // Trainingsfortschritt, Wachstum der Jugend, Schutz vor Verletzungen und Rückfällen
    vertrieb: 0.1,                            // je Stufe mehr aus Logen, Hotel, Museum und Veranstaltungen
    bauleiter: {rabatt:0.03, pech:0.3},       // je Stufe: Baukosten, Pannen auf der Baustelle
    ordnung: {risiko:0.08, derby:2.5, schutz:0.3, fanhaus:0.25, strafe:[20,60], familie:0.3}, // Chance auf Ärger je Heimspiel, Schutz je Stufe, Strafe in Tsd. €
    rasen: {start:75, sommer:92,
      spiel:[8,11],                           // Abnutzung je Heimspiel, im Winter
      wuchs:[0.12,0.07], keeper:[0.065,0.05], // Anteil des Schadens, der je Spieltag nachwächst: von allein und je Stufe des Greenkeepers, im Winter
      kurzpass:0.08, maehen:0.04,             // Angriff im Kurzpassspiel bei bestem oder schlechtestem Rasen und je nach Schnitthöhe, für beide Teams
      verletzung:0.9,                         // so viel mehr Verletzungen auf einem völlig kaputten Platz
      neuKosten:250000, heizungKosten:900000},
    event: {floh:{geld:25000, pause:3}, lauf:{geld:45000, rasen:4, familie:2, pause:6}, konzert:{geld:170000, rasen:28, pause:6, bis:7, ab:28}}},
  vorstand: {             // Saisonziele, Vertrauen, Schulden (js/vorstand.js)
    start: 60, kader: 0.6, stufe: {leicht:-1.5, mittel:0, schwer:1.5}, // Vertrauen zu Beginn; Erwartung: Anteil der Kaderstärke gegenüber dem Ansehen, Aufschlag in Plätzen je Schwierigkeit
    pokal: {1:3, 3:2, 6:2, 9:1, 12:1}, tore: [52,42], fansZiel: 55, jungSpiele: 12, // Pokalziel (Runde ab 0) je Platzziel, Zusatzwünsche
    zuschuss: 750000, praemie: {vor:0, normal:400000, kampf:1000000}, // € bei Ansehen 65: sofort bei der Kampfansage, nach erreichtem Platz
    bitte: 1000000, bitteAb: 65, bitteKostet: 15, zielRunter: 8, zielRauf: 4, // einmal je Saison um Geld bitten; Ziel im Winter senken oder erhöhen
    spiel: 6, jeStaerke: 0.04, heim: 0.06,           // Vertrauen je Spiel: Ergebnis gegen Erwartung
    zug: 0.06, zugAb: 5, zielGut: 72, zielSchlecht: 60, // so stark zieht der Tabellenplatz, ab Spieltag, Vertrauen bei erfülltem und knapp verfehltem Ziel
    pokalWeiter: 2, pokalsieg: 15, blamage: 5, kredit: 0.00625, // Kreditrahmen je Vertrauenspunkt über oder unter dem Start
    zins: 0.006, schulden: [0,1,2,3.5], schuldenDeckel: [95,70,45,10], // Überziehungszins je Spieltag; Vertrauensverlust je Schuldenstufe und Wert, über den es dann nicht mehr gezogen wird
    stufe2: [3,1500000], stufe3: [6,4000000], notPreis: 0.85, // ab so vielen Spieltagen im Minus oder so viel €; Erlös beim erzwungenen Verkauf
    abzugAb: 2000000, abzug: 3,                      // Schulden beim Saisonwechsel, ab denen der Verband Punkte abzieht
    ultUnter: 20, ultSpiele: 4, ultPunkte: 5, ultGeld: 6, ultDanach: 35, ultPause: 5, schonzeit: 8, sperreSpiele: 8, // Ultimatum; frühestens nach so vielen Spieltagen im Amt
    ende: {platz:[10,5], jePlatz:2, max:20, pokal:[4,-3], kasse:[3,-8], wunsch:[4,-1]}, gewicht: {vor:0.7, normal:1, kampf:1.4}, // Wertung am Saisonende
    gedaechtnis: 0.7, endeUnter: 12, abstieg: 10},   // so viel Vertrauen bleibt über den Sommer, Entlassung am Saisonende darunter, neue Vereine haben so viel weniger Ansehen
  presse: {               // Schlagzeilen, Pressekonferenzen, Interviews (js/presse.js)
    archiv: 24, ruhe: 9,  // so viele Schlagzeilen bleiben liegen, so viele Spieltage kommt dieselbe Frage nicht wieder
    abstand: {1:4, 2:3, 3:2}, chance: {1:0.35, 2:0.55, 3:0.9}, // Spieltage seit der letzten Einladung und Chance, je Wichtigkeit des Anlasses
    ansage: 6, pleite: 4, // angekündigter Sieg: höchster Lohn bei Fans und Vorstand (gegen einen gleich starken Gegner), Preis der Blamage
    verdrehtAb: 38, verdreht: 0.4, absage: 4, vergessen: 0.03, // ab dieser Laune verdreht Die Grätsche Sätze und wie oft; Ärger, wenn niemand kommt; Rückkehr zur Mitte je Woche
    stimmung: 0.8,        // so viel ändert die Presselaune je Spieltag höchstens an der Fanstimmung
    gebot: 0.7, gebotHoehe: [0.9,1.15], wortbruch: 6, strafe: 20000, // Chance und Höhe (Marktwert) eines angelockten Gebots; Verkauf trotz „unverkäuflich“; Schiedsrichterschelte
    rufAbstand: 4, fordern: 7, zuschuss: 400000}, // eigene Ansagen: Spieltage dazwischen, Vertrauen und Zuschuss (bei Ansehen 65) für die Forderung nach Verstärkung
  vorfall: {              // größere Zufallsereignisse mit Entscheidung (js/vorfall.js)
    ab: 4, bis: 29, chance: 0.2, abstand: 5, ruhe: 45, // Spieltage, Chance je Woche, Mindestabstand, so lange kommt derselbe Vorfall nicht wieder: ergibt etwa drei je Saison
    wildschwein: 35, sturmPlaetze: 0.15, abzug: 3, entdeckt: 0.35, erbeJugend: 1.2, reise: 18, bleibt: 9, praemie: 70000}, // Rasenverlust, gesperrte Plätze, Punktabzug und seine Wahrscheinlichkeit, Schub für die U19, Frische, Bleibeprämie in Spieltagsgehältern, Siegprämie
  managerMax: 6,          // Mitspieler an einem Gerät
  abschnitte: 6,          // Spiel in 6 Abschnitte zu 15 Minuten
  ausrichtung: {'-2':[0.85,1.15], '-1':[0.93,1.07], '0':[1,1], '1':[1.07,0.93], '2':[1.15,0.85]}
};
// Länge der Saison: folgt der Größe der ausführlichen Liga (ligaMass in js/ligen.js), 18 Vereine spielen 34 Spieltage, 20 spielen 38
let SPIELTAGE = 34, HINRUNDE = 17;
const kalTag = t => t<=WINTER ? t*17/WINTER : 17+(t-WINTER)*17/(SPIELTAGE-WINTER); // Spieltag auf eine Saison mit 34 und der Winterpause in der Mitte umgerechnet, für alles, was am Kalender hängt (Weihnachten, Winter)
const SAISONSTART = 2027, KEY = 'fm_spielstand_v1', FORMAT = 11;
// ----- Positionen: neun gelernte Positionen, dazu die Plätze LA und RA, auf denen LM und RM ohne Verlust spielen -----
// Schlüssel für einen späteren Datensatz-Import: Libero und Manndecker werden IV, alle anderen Positionen passen eins zu eins
const POSITION = {TW:'Torwart', LV:'Linksverteidiger', IV:'Innenverteidiger', RV:'Rechtsverteidiger', DM:'Defensives Mittelfeld', LM:'Linkes Mittelfeld', RM:'Rechtes Mittelfeld', OM:'Offensives Mittelfeld', LA:'Linksaußen', RA:'Rechtsaußen', ST:'Stürmer'};
const ORD = Object.fromEntries(Object.keys(POSITION).map((k,i)=>[k,i]));
const GRUPPE = {TW:'TW', LV:'AB', IV:'AB', RV:'AB', DM:'MF', LM:'MF', RM:'MF', OM:'MF', LA:'ST', RA:'ST', ST:'ST', AB:'AB', MF:'MF'}; // AB und MF: alte Spielstände
const GRUPPENNAME = {TW:'Torwart', AB:'Abwehr', MF:'Mittelfeld', ST:'Sturm'};
const IN_GRUPPE = {TW:['TW'], AB:['LV','IV','RV'], MF:['DM','LM','RM','OM'], ST:['ST']}; // gelernte Positionen je Mannschaftsteil
const BEDARF = {TW:1, LV:1, IV:2, RV:1, DM:1, LM:1, RM:1, OM:1, ST:2}; // Stammplätze je Position, für Transfers
const VERWANDT = {nah:['LV-IV','RV-IV','LV-RV','LV-LM','RV-RM','IV-DM','DM-OM','LM-OM','RM-OM','LM-RM','OM-ST','LM-ST','RM-ST'],
  mittel:['LV-DM','RV-DM','DM-LM','DM-RM']};
const FORMATIONEN = {
  '4-4-2':['TW','LV','IV','IV','RV','DM','LM','RM','OM','ST','ST'],
  '4-3-3':['TW','LV','IV','IV','RV','DM','DM','OM','LA','ST','RA'],
  '3-5-2':['TW','IV','IV','IV','DM','DM','LM','RM','OM','ST','ST'],
  '4-5-1':['TW','LV','IV','IV','RV','DM','DM','LM','RM','OM','ST'],
  '5-3-2':['TW','LV','IV','IV','IV','RV','DM','DM','OM','ST','ST'],
  '3-4-3':['TW','IV','IV','IV','DM','LM','RM','OM','LA','ST','RA']};
const REF_A = FORMATIONEN['4-4-2'].reduce((a,r)=>a+BALANCE.gewichtAngriff[r],0), REF_D = FORMATIONEN['4-4-2'].reduce((a,r)=>a+BALANCE.gewichtAbwehr[r],0);
const AUSRICHTUNG = {'-2':'sehr defensiv','-1':'defensiv','0':'ausgewogen','1':'offensiv','2':'sehr offensiv'};
const TEIL = {TW:'abwehr', AB:'abwehr', MF:'mittelfeld', ST:'angriff'}; // Schlüssel ist die GRUPPE des Platzes
const TAKTIK = {sw:{normal:'Normal', kurzpass:'Kurzpassspiel', fluegel:'Flügelspiel', konter:'Konter'},
  pr:{'-1':'tief stehen','0':'normal','1':'hohes Pressing'}, af:{'0':'aus','1':'an'}, ei:{'0':'normal','1':'hoch'}};
const TAKTIK_NAME = {sw:'Spielweise', pr:'Pressing', af:'Abseitsfalle', ei:'Einsatz'};
const tkVon = x => Object.assign({sw:'normal', pr:0, af:0, ei:0, md:null}, x||{}, {zone:{...((x||{}).zone)}, mann:{...((x||{}).mann)}, anw:JSON.parse(JSON.stringify((x||{}).anw||{})), std:{...((x||{}).std)}}); // eigene Kopie, im Spiel geänderte Deckung bleibt im Spiel
const BALLBESITZ = {normal:0, kurzpass:0.08, fluegel:0.02, konter:-0.08};
const BAHNEN = {normal:[0.32,0.36,0.32], kurzpass:[0.27,0.46,0.27], fluegel:[0.39,0.22,0.39], konter:[0.3,0.4,0.3]}; // links, Mitte, rechts
const STUFE = {leicht:'Leicht', mittel:'Mittel', schwer:'Schwer'};
const skW = x => begrenzt((x-BALANCE.skalaNull)/BALANCE.skalaSchritt, 1, 15);
const sk = x => Math.round(skW(x)), sk1 = x => skW(x).toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1});
const SF = {freistoss:['Freistoß',['AB','MF','ST']], kopfball:['Kopfball',['AB','ST']], tempo:['Tempo',['MF','ST']], zweikampf:['Zweikampf',['AB','MF']], passspiel:['Passspiel',['MF']], reflexe:['Reflexe',['TW']]};
const EINHEIT = {erholung:'Erholung', spielform:'Spielform', angriff:'Angriffsspiel', abwehr:'Abwehrarbeit', standards:'Standards', mplan:'Matchplan', athletik:'Athletik', spezial:'Spezialtraining', video:'Videoanalyse', stabil:'Stabilisation', team:'Teamabend', frei:'Frei'};
Object.defineProperty(EINHEIT, 'jugendtag', {value:'Jugendtag'});
Object.defineProperty(EINHEIT, 'pokal', {value:'Pokalspiel'}); // hat einen Namen, taucht aber in keiner Auswahl auf
const sfStufe = (p, k) => (p.sf && p.sf[k]) || 0;
const STAB = {training:{titel:'Trainingsassistent', namen:['Jonas Brückner','Petra Lindqvist','Rainer Vosskamp'], stufen:['Nachwuchstrainer','erfahrener Co-Trainer','Spitzen-Co-Trainer']},
  scout:{titel:'Scout', namen:['Malte Ewers','Carla Bettencourt','Henning Strohmeyer'], stufen:['Teilzeit-Scout','Chefscout','Spitzenscout']},
  fanartikel:{titel:'Fanartikel-Assistent', namen:['Wiebke Harmsen','Tarik Özdal','Leonie Falkenberg'], stufen:['Aushilfe im Fanshop','Fanshop-Leitung','Merchandising-Profi']},
  jugend:{titel:'Jugendtrainer', namen:['Gerrit Lohmann','Samira Holtkamp','Ruud Terhorst'], stufen:['Übungsleiter','A-Lizenz-Trainerin','Talentförderer']},
  medizin:{titel:'Medizinische Abteilung', namen:['Birte Claasen','Dr. Emre Yalman','Dr. Judith Sievers'], stufen:['Physiotherapeutin','Mannschaftsarzt','Chefärztin mit eigenem Team']},
  greenkeeper:{titel:'Greenkeeper', namen:['Uwe Plaggenborg','Marit Søndergaard','Ian McAllister'], stufen:['Platzwart mit Herz','geprüfte Greenkeeperin','Rasenflüsterer']},
  bauleiter:{titel:'Bauleiter', namen:['Detlef Kranz','Olga Baumeister','Friedhelm Senkblei'], stufen:['Polier im Ruhestand','Bauingenieurin','Projektleiter für Großbaustellen']},
  ordnung:{titel:'Ordnungsdienst', namen:['Bernd Zaunmüller','Aylin Torwacht','Kalle Eisermann'], stufen:['Truppe aus Freiwilligen','geschulter Ordnungsdienst','Sicherheitsteam mit Fanbetreuern']},
  vertrieb:{titel:'Vermarktung', namen:['Svenja Prosser','Konstantin Häppchen','Beatrix von Logenstein'], stufen:['Telefonvertrieb','Veranstaltungskaufmann','Netzwerkerin mit Adressbuch']}};
const stabVon = S => (S.stab = S.stab || {training:0, scout:0, fanartikel:0, jugend:0, auto:false});
const SCHIRI_NAMEN = ['Holger Brandt','Tobias Kranich','Sven Dahlke','Miriam Ostholt','Jens Paulsen','Ute Rehberg','Kai Winterberg','Dennis Fahrenkrog','Ole Martens','Sabine Kühnert','Lars Eckhorst','Fabian Riedl','Nina Albers','Marc Hollwede'];
const KARTEN_GEWICHT = {TW:0.2, LV:1.2, IV:1.4, RV:1.2, DM:1.6, LM:1, RM:1, OM:1.1, LA:0.6, RA:0.6, ST:0.6}, KARTEN_CHARAKTER = {'Launisch':1.5, 'Egoist':1.2, 'Ruhig':0.7};
function schirisErzeugen(S){ S.schiris = SCHIRI_NAMEN.map(n=>({name:n, strenge:ganz(1,5), kompetenz:gewichtet([[1,8],[2,17],[3,35],[4,28],[5,12]])})); }
// Schiedsrichter eines Spiels: fest aus der Position im Spielplan, ohne Speicherplatz
const schiriVon = (S, sp) => { const i = spielNr(S, sp); return S.schiris[((Math.imul(i+1, 2654435761) ^ Math.imul(S.saison, 40503)) >>> 0) % S.schiris.length]; };
const einsatzbereit = (S, p) => !(p.verl>0) && p.fehlt!==tagNr(S);

