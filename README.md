# Fußballmanager

Ein Fußballmanager im Geist der Klassiker, als Web-App für Tablet und Handy. Eigener Code, fiktive Vereine und Spieler.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Seitengerüst, lädt Stil und Skripte |
| `css/style.css` | Gestaltung, Farben hell und dunkel |
| `js/balance.js` | Alle Stellschrauben (BALANCE) und feste Tabellen wie Taktiken, Spezialfähigkeiten, Assistenten |
| `js/daten.js` | Vereine, Nationen, Namenspools, Charaktere, Reportertexte |
| `js/engine.js` | Spiellogik ohne Oberfläche: Spielerzeugung, Spielberechnung, Training, Transfers, Finanzen |
| `js/namen.js` | Spielernamen ohne Oberfläche: möglichst jeder Nachname nur einmal, Auffrischen in laufenden Spielständen |
| `js/ansehen.js` | Ansehen und Niveau der Vereine ohne Oberfläche: Entwicklung nach jeder Saison, Bericht |
| `js/randnotiz.js` | Randnotizen ohne Auswirkung: Texte, Auswahl, Fortsetzungsgeschichten |
| `js/privat.js` | Zuhause ohne Oberfläche: freier Abend des Trainers, Vorhaben, Entscheidungen, alle Texte |
| `js/ui-privat.js` | Seite „Zuhause“ (beim Trainer, Kopf neben dem Zahnrad) mit dem gezeichneten Wohnzimmer |
| `js/raum.js` | Freie Positionen, Freiraum, Raum- und Manndeckung ohne Oberfläche |
| `js/standard.js` | Ecken, Freistöße, Elfmeter: Schützen und ihre Wirkung, ohne Oberfläche |
| `js/ui-standard.js` | Karte „Standardschützen“ in der Taktik und in der Spielpause |
| `js/trainer.js` | Gegnerische Trainer ohne Oberfläche: Charakter, Gedächtnis, Gegenpläne, Umstellen im Spiel, Entlassungen |
| `js/ui-trainer.js` | Steckbrief des gegnerischen Trainers, Karte „Was die Gegner über dich wissen“ |
| `js/coach.js` | Trainerprofil ohne Oberfläche: Ruf und Schwerpunkte aller Trainer, Fortbildung, Rangliste, wen ein Verein sucht |
| `js/ui-coach.js` | Seite „Trainerprofil“, Rangliste in der Statistik, Ansprache zur Halbzeit, Schalter |
| `js/eigenplan.js` | Eigener Matchplan ohne Oberfläche: Plan A je Gegner, Plan B, Einstudieren, Wirkung, Auswertung |
| `js/ui-eigenplan.js` | Seite „Matchplan“, Knöpfe für Plan B im laufenden Spiel, Auswertung im Spielbericht |
| `js/anweisung.js` | Anweisungen je Spieler ohne Oberfläche: Laufwege, Einsatz, Spiel am Ball |
| `js/ui-anweisung.js` | Seite „Anweisungen“ und der gleichnamige Reiter im laufenden Spiel |
| `js/leihe.js` | Leihen ohne Oberfläche: Leihliste, Holen, Verleihen, Kaufoption, Rückkehr |
| `js/ui-leihe.js` | Reiter „Leihen“ im Markt, dazu Hinweise in Kader und Profil |
| `js/klausel.js` | Klauseln, Prämien und gestaffelte Ablösen ohne Oberfläche, Gegenangebot des alten Vereins |
| `js/ui-klausel.js` | Verhandlungstische für Verein, Berater, ablösefreie Wechsel und eigene Verträge, Anzeige der Klauseln |
| `js/mimik.js` | Gesichter und Szene am Verhandlungstisch, Laune, Reaktion auf den Zettel |
| `js/mimik-daten.js` | Berater, Sportchefs und ihre Regieanweisungen |
| `js/frei.js` | Ablösefreie Wechsel zum Vertragsende ohne Oberfläche |
| `js/ui-frei.js` | Verhandlung über ablösefreie Wechsel im Spielerprofil, Karte im Markt |
| `js/termine.js` | Gesprächstermine ohne Oberfläche: ein Gespräch am Tag, Vereinbaren, Führen, Verfallen |
| `js/ui-termine.js` | Tagesauswahl, Terminkalender im Reiter „Gespräche“, das Gespräch am Tag des Termins |
| `js/statistik.js` | Statistik ohne Oberfläche: Vereinszahlen, Rückblick auf Saisons, Merkliste, Kaufanfragen |
| `js/ui-statistik.js` | Seite „Statistik“ mit Vereinsprofilen und Bestenlisten, Spielersuche im Markt |
| `js/ausland-daten.js` | Länder, Vereine und Namen der vier Auslandsligen |
| `js/ligen-daten.js` | 1. bis 3. Liga in Deutschland: Vereine der 2. und 3. Liga |
| `js/ligen.js` | Auf- und Abstieg, Wechsel der eigenen Liga, ohne Oberfläche |
| `js/datensatz.js` | Eigener Datensatz ohne Oberfläche: prüfen, Welt tauschen, Kader und Stärken umrechnen |
| `js/ds-wappen.js` | Vereinswappen aus dem Datensatz: ablegen, holen, anzeigen |
| `js/ausland.js` | Auslandsligen ohne Oberfläche: Spieltage, Entwicklung, Transfers, Beobachten |
| `js/ui-ausland.js` | Ligaauswahl über der Tabelle, Vereine im Ausland, Suche im Ausland |
| `js/saison.js` | Saisonplanung ohne Oberfläche: Preise je Gegnerart, Sponsoren, Stadionname, Haushaltsplan, Trainingslager, Testspiele |
| `js/ui-saison.js` | Geführte Saisonplanung, Preise und Sponsor in den Finanzen |
| `js/nationaltrainer.js`, `js/ui-nationaltrainer.js` | Amt des Nationaltrainers: freie Stellen, Ziele, Nominierung, Länderspiele selbst coachen |
| `js/national-daten.js`, `js/national.js`, `js/ui-national.js` | Nationalmannschaften: Länder und Stärke, Nominierungen, Länderspiele, EM und WM, Seite „Länderspiele“ |
| `js/kalender.js` | Termine der Spieltage, Länderspielpausen, Winterpause, englische Wochen, Umstellung laufender Saisons |
| `js/winter.js` | Winterpause ohne Oberfläche: Urlaub, Hallenturnier, Trainingslager, Testspiele, kleine Geschichten |
| `js/ui-winter.js` | Geführte Planung der Winterpause und Bericht danach |
| `js/sommer.js` | Sommerpause bis zum 30. Juni ohne Oberfläche: Abschlussfahrt, Urlaub, kleine Geschichten |
| `js/ui-kalender.js` | Seite „Kalender“: heutiger Tag, nächstes Spiel, Woche, Monat |
| `js/ui-sommer.js` | Geführter erster Teil der Sommerpause, Kalendereinträge |
| `js/pause.js` | Zeitraffer beider Pausen ohne Oberfläche: rechnet Tag für Tag, besondere Fälle mit Entscheidung |
| `js/ui-pause.js` | Anzeige des Zeitraffers: Kalender, Protokoll, Anhalten, Entscheidungen |
| `js/vorstand.js` | Vorstand ohne Oberfläche: Saisonziele, Vertrauen, Folgen bei Schulden, Entlassung und Vereinswechsel |
| `js/ui-vorstand.js` | Reiter „Vorstand“ im Büro, dazu Zielwahl und Saisonurteil als Bausteine für andere Seiten |
| `js/vorverkauf.js` | Vorverkauf je Trainingstag und Bilanz der Heimspiele ohne Oberfläche |
| `js/ui-vorverkauf.js` | Seite „Heimspiele“, Vorverkaufszeile in Büro und Trainingswoche, Bilanz im Spielbericht |
| `js/rueckblick.js` | Rückblick auf den Spieltag ohne Oberfläche: Elf des Spieltags, Besonderheiten aller Spiele |
| `js/ui-rueckblick.js` | Fenster nach dem Spieltag |
| `js/titel.js` | Titelkampf ohne Oberfläche: Lage je Spieltag, Andrang, Stimmung, Zwischenstände der Konkurrenz, Daten und Rede der Meisterfeier |
| `js/ui-feier.js` | Meisterfeier in drei Bildern, Konfetti, goldenes Band im Büro |
| `js/presse.js` | Presse ohne Oberfläche: Medien, Fragen und Antworten, Schlagzeilen, eigene Ansagen |
| `js/vorfall.js` | Vorfälle ohne Oberfläche: größere Zufallsereignisse mit Entscheidung und späten Folgen |
| `js/ui-presse.js` | Reiter „Presse“ im Büro, Zeile im Rückblick, Karte für Vorfälle in der Trainingswoche |
| `js/bilanz.js` | Bilanz der Spieltage ohne Oberfläche: Ergebnis, Vergleich mit gleichartigen Spielen, Ausschläge |
| `js/ui-bilanz.js` | Säulen, Ausschläge und Einzelheiten je Spieltag im Reiter „Finanzen“ |
| `js/fans.js` | Fanarbeit ohne Oberfläche: Stimmung, Aktionen, Fanpost, Dauerkarten, Fanshop |
| `js/artikel.js` | Neue Fanartikel ohne Oberfläche: Ideen (`NEUHEIT`), Entwicklung, Reiz des Neuen, Auslauf |
| `js/ui-artikel.js` | Karte „Neue Artikel“ im Fanshop |
| `js/sperren.js` | Karten und Sperren je Wettbewerb, Neustart zur Saison |
| `js/pokal.js` | Pokal ohne Oberfläche: Teilnehmer, Auslosung, Runden, Hin- und Rückspiel, Elfmeterschießen, Prämien |
| `js/relegation.js` | Relegation und Aufstiegsplayoffs je Land |
| `js/stadion.js` | Stadionausbau ohne Oberfläche: Tribünen, Einrichtungen, Baustellen, Nachfrage |
| `js/gelaende.js` | Stadiongelände ohne Oberfläche: Bauplätze, Gebäude, Rasen, Angestellte, Veranstaltungen |
| `js/jugend.js` | Jugend ohne Oberfläche: U19, Prognosen, Profiverträge, Karriereende, neuer Jahrgang |
| `js/sichtung.js` | Talente finden ohne Oberfläche: Jugendtag, Talentsichter, Bewerber und Fehlgriffe |
| `js/kabine.js` | Kabine ohne Oberfläche: Rangordnung, Grüppchen, Rivalen, Kapitän, Folgen von Abgängen und Zugängen |
| `js/ui-kabine.js` | Reiter „Kabine“ im Bereich Kader, dazu Zeilen im Profil, bei Geboten, im Markt und im Einzelgespräch |
| `js/medizin.js` | Medizinische Abteilung ohne Oberfläche: Verletzungen, Reha, Rückfälle, Einzelbetreuung |
| `js/einheiten.js` | Trainingseinheiten ohne Oberfläche: Zusatzeinheiten, Pensum, Wirkung der Woche, Pensum der Vorbereitung |
| `js/ui-einheiten.js` | Reiter „Wochenplan“ im Bereich Training |
| `js/einzeln.js` | Individualtraining ohne Oberfläche: Programme, Fortschritt, Vorschlag des Assistenten |
| `js/belastung.js` | Belastung je Spieler ohne Oberfläche: voll, dosiert, geschont, Automatik nach Frische |
| `js/ui-belastung.js` | Karte „Belastung je Spieler“ im Wochenplan, Auswahl im Spielerprofil |
| `js/ui-einzeln.js` | Reiter „Individuell“ im Bereich Training, Auswahl im Spielerprofil |
| `js/ui-medizin.js` | Reiter „Medizin“ im Bereich Training |
| `js/ui-jugend.js` | Seite „Jugend“ |
| `js/ui-sichtung.js` | Karten „Jugendtag“ und „Talentsichter“ sowie die Bewerber auf der Seite „Jugend“ |
| `js/optik.js` | Wappen, Trikots und Symbole als SVG, Farben je Verein (`VEREINSFARBEN`) |
| `js/bilder.js` | Spielerporträts und die kurzen Szenen bei Toren und Karten |
| `js/ui-aufbau.js` | Aufbau der App: Bereiche der Leiste und ihre Reiter (`BEREICHE`), dazu die Seiten „Verträge“, „Gespräche“ und „Spieltag“ |
| `js/ui-buero.js` | Startseite „Büro“: Aufgaben, nächstes Spiel, Meldungen, Überblick |
| `js/ui-fans.js` | Seite „Fans“ mit Fanpost und Fanshop |
| `js/orte.js` | Stadtkunde: Ort und ein Satz dazu, gefunden über den Vereinsnamen |
| `js/los.js` | Auslosung ohne Oberfläche: Reihenfolge der Ziehung, wer sie gesehen hat, Daten des Gegnerporträts |
| `js/ui-los.js` | Fenster „Auslosung“ und „Gegner im Porträt“ |
| `js/ui-pokal.js` | Seite „Pokal“, Kalendereinträge, Reihenfolge der Elfmeterschützen |
| `js/stadion3d.js` | Räumliche, drehbare Ansicht von Stadion und Gelände als SVG, mit Vorschau geplanter Bauten |
| `js/ui-stadion.js` | Seite „Stadion“ mit Überblick, Ausbau, Gelände und Team |
| `js/ui-woche.js` | Ablauf der Trainingswoche Tag für Tag |
| `js/ui-taktik.js` | Seite „Taktik“ mit der Gegenüberstellung zum nächsten Gegner |
| `js/ui-raum.js` | Spieler auf dem Feld und von der Bank ziehen, Ansicht „Deckung“ |
| `js/bank.js` | Ersatzbank ohne Oberfläche: neun Plätze, Auffüllen, wer eingewechselt werden darf |
| `js/ui-karten.js` | Verwarnte Spieler im laufenden Spiel: Leiste unter der Uhr, Zeichen am Spieler |
| `js/ui-bank.js` | Ersatzbank neben dem Feld und Tribüne, vor dem Spiel und in der Pause |
| `js/spielfeld.js` | Das laufende Spiel auf dem Feld: Laufwege, Pässe, Szenen, dazu die schlichte Ansicht von oben. Reine Anzeige, wie man es ausbaut, steht am Dateianfang |
| `js/szenerie.js` | Dasselbe Spiel wie im Fernsehen: Stadion, Publikum, Wetter, Spielerfiguren, Kamera, entweder durchgehend oder nur für kurze Szenen (Voreinstellung „Tore in 3D“), dazu das Stadionbild auf den Seiten und die Bremse für langsame Geräte |
| `js/platzverweis.js` | Szene bei Rot und Gelb-Rot: Foul, Schiedsrichter, Karte in der Nahaufnahme, Abgang; dazu der Grund für Ticker und Einblendung |
| `js/ui-zurueck.js` | Zurück per langem Druck und Zurück-Geste, einmaliger Hinweis |
| `js/ui-datensatz.js` | Datensatz laden und wählen, zweiter Spielstand zum Beiseitelegen |
| `js/ui-app.js` | Installieren als App, Hinweis auf neue Versionen, Schutz bei zwei offenen Fenstern |
| `sw.js` | Hintergrundprogramm der App: ohne Internet spielen, neue Versionen vollständig holen und prüfen |
| `manifest.webmanifest`, `icons/` | Name, Farben und Symbole der installierten App |
| `js/ui.js` | Speichern, alle Seiten, Bedienung |
| `fonts/` | Schriften Barlow und Barlow Condensed (SIL Open Font License) |
| `werkzeuge/bauen.py` | Baut daraus eine einzelne HTML-Datei (für das Claude-Artefakt) |

Die Skripte werden in dieser Reihenfolge geladen und teilen sich den globalen Namensraum.
`js/engine.js` greift nicht auf die Seite zu und lässt sich deshalb auch in Node für Simulationen laden.

## Spielen und testen

`index.html` im Browser öffnen genügt, ein Server ist nicht nötig.
Einzeldatei bauen: `python3 werkzeuge/bauen.py` schreibt `../index.html`.

## Veröffentlichen

Vor jedem Pull Request `python3 werkzeuge/version.py` aufrufen, auch nach dem Zusammenführen mit `main`. Es hängt an jede Datei in `index.html` eine Kennung aus ihrem Inhalt (`?v=…`), damit der Browser nach einem Update keine alten Dateien aus dem Zwischenspeicher nimmt. `--pruefen` meldet veraltete Kennungen.
Startet das Spiel trotzdem nicht, holt das Notprogramm in `index.html` einmal alles neu und zeigt sonst eine Meldung mit Sicherung des Spielstands.

## Als App

`sw.js` prüft beim Start und beim Zurückkehren, ob es eine neue `index.html` gibt. Es lädt nur geänderte Dateien, vergleicht jede mit ihrer Kennung und schaltet erst um, wenn alles vollständig ist. Bis dahin läuft die alte Version, auch ohne Internet.
**Eine Datei, deren Kennung in `index.html` nicht stimmt, sperrt die neue Version für alle.** Die Kontrolle `kennungen.yml` meldet das am Pull Request. Neue Skripte brauchen in `sw.js` keinen Eintrag, neue Bilder oder Schriften nur, wenn sie weder in `index.html` noch in `css/style.css` stehen.
Vor der ersten Berührung lädt die Seite still neu, danach fragt ein Band (`#neuband`), im laufenden Spiel erst nach dem Abpfiff.
`speichern` schreibt nur, wenn kein anderes Fenster dazwischen gespeichert hat (`fm_spielstand_v1_fenster`). Wer den Spielstand an `speichern` vorbei schreibt, muss `fensterZeichnen` aufrufen.
Das Manifest bitte selten ändern, Android baut die installierte App dann jedes Mal neu.

Daneben gibt es eine Android-App mit eigenem Speicher (`app/fussballmanager.apk`), Aufbau und Bauen in `android/README.md`.

## Spielstände

Der Spielstand liegt im Browser (`localStorage`, Schlüssel `fm_spielstand_v1`) und ist an die Adresse der Seite gebunden.
Beim Wechsel der Adresse (Artefakt → GitHub Pages) unter Optionen exportieren und an der neuen Adresse importieren.
Das Format ist lesbares JSON mit Versionsnummer (`format`), ältere Stände werden beim Laden angehoben.

## Mehrere Manager an einem Gerät

`S.manager` ist die Liste der menschlichen Manager (`name`, `verein`), `S.aktiv` der Index dessen, der gerade dran ist. Ein Einzelspiel ist ein Spiel mit einem Manager.
Was einem Manager gehört (`MANAGER_FELDER` in `js/engine.js`), liegt für den aktiven direkt in `S`, für alle anderen in `S.manager[i].daten`. `aktivieren` tauscht beides aus, `jederManager` führt etwas für alle nacheinander aus. Neue Felder dieser Art gehören in die Liste.
Im Spiel und bei der Abrechnung kann ein anderer Manager aktiv sein als der des betroffenen Vereins. Dort `istMensch`, `feldVon` und `nachrichtAn` mit der Vereins-ID verwenden, nicht `S.eigen`.
Ablauf je Spieltag: alle Büros (`zugBeenden`), dann die eigenen Spiele nacheinander aus `S.schlange` (`weitergeben`), nach dem letzten `tagAbschliessen`. `S.uebergabe` und `S.nachspiel` steuern die geführten Seiten dazwischen.

## Aufbau der Seiten

Sieben Bereiche stehen in der Leiste, jeder hat oben seine Reiter. Beides steht in `BEREICHE` in `js/ui-aufbau.js`. Jede Seite gehört zu genau einem Bereich, Verweise von anderswo laufen über `data-nav`. Vier Reiter sind die Regel, fünf passen auf dem Handy nur mit kurzen Namen und ohne Zahlen (Liga).
Was dem Trainer gehört und nicht dem Verein, steht in `TRAINERSEITEN`: Profil, Zuhause, Nationaltrainer. Erreichbar sind sie im Büro über den Kopf neben dem Zahnrad, er öffnet die Seite, auf der etwas wartet. Abgeschaltete Teile fallen dort und in `REITER_DA` weg.
Eine Zahl am Reiter (`REITER_ZAHL`) heißt, dass dort eine Entscheidung wartet. Vorgesehen ist eine Ligaauswahl über der Tabelle.

## Zurück

`js/ui-zurueck.js` merkt sich vor jedem `render` den Ort (Seite, Unterseite, Scrollstelle, aufgeklappter Spieler). Ein langer Druck auf eine freie Stelle und die Zurück-Geste des Geräts rufen beide `zurueck()` auf. Neue Seiten laufen von selbst mit, eigene Unterseiten brauchen einen Eintrag in `ORT_TEIL`, Seiten ohne Reiter einen Namen in `ORT_NAME`.
Den Browserverlauf (`history`) fasst nur `tiefeStellen` an. Im laufenden Spiel, bei der Übergabe und beim Spielbericht im Mehrspieler führt nichts zurück, nur aus „Deckung“ und „Anweisungen“ geht es wieder zum Ticker.

## Stelle auf der Seite beim Spielerwechsel

In der Aufstellung und beim Coaching darf die Ansicht nach einem Wechsel nicht springen. Vor der Auswahl merkt sich `wechselOrtMerken` (`js/ui.js`), wo Feld oder Liste auf dem Bildschirm standen, `wechselZeigen` holt die Ersatzbank ins Bild, `wechselFertig` stellt die alte Stelle wieder her. Neue Wege, einen Spieler zu wechseln, bitte darüber führen und nicht mit `render` und `scrollTo(0,0)`. Das eigene Feld liefert `eigenesFeld`, denn im Live-Spiel liegt darüber eingeklappt das Feld des Gegners.

## Ersatzbank

Zum Spieltagskader gehören die Elf und höchstens `BALANCE.bank.plaetze` Ersatzspieler, für alle Vereine und im Pokal gleich. Wer sonst im Kader steht, sitzt auf der Tribüne. `v.bank` ist die Wahl des Managers, `bankVon` ergänzt freie Plätze (Ausfälle, keine eigene Wahl) nach `BALANCE.bank.soll`. Mit dem Anpfiff steht die Bank in `L.bank`, wer noch kommen darf, sagt `wechselbar`. Spiele ohne `L.bank` stammen aus der Zeit davor, dort gilt der ganze Kader. Keine neue Formatnummer.
`p.bank` ist etwas anderes: die Zahl der Spiele ohne Einsatz, auf der Bank wie auf der Tribüne.
In der Oberfläche laufen alle Wechsel vor und in dem Spiel über `ersetzen` (`js/ui-bank.js`), egal ob getippt oder gezogen. Ziehziele erkennt `zugZiel` in `js/ui-raum.js`.

## Verletzungen im Live-Spiel

Verletzt sich ein Spieler eines Managers, wechselt nichts von selbst. Er kommt in `L.wund[Seite]`, bleibt vorerst in `L.elf`, und die Uhr hält an. `wundKarten` (`js/ui-bank.js`) bietet Ersatz, eigene Auswahl und Umstellen an. Läuft das Spiel ohne Wechsel weiter, nimmt `verletzteRaus` ihn vom Feld, sein Platz lässt sich später noch besetzen (`wundHolen`). „Bis x. Minute“ hält ebenfalls an. Nur ohne Eingriffe (`L.auto`: sofort spielen, bis zum Abpfiff) und bei Computervereinen wechselt das Spiel selbst. `L.wund` entsteht bei Bedarf, keine neue Formatnummer.

## Büro und Meldungen

Das Büro hat feste Plätze: Was eine Entscheidung braucht, ist eine Zeile in `aufgaben()`, was nur passiert ist, eine Meldung, beides in `js/ui-buero.js`. Neue Seiten bekommen einen Reiter (siehe Aufbau der Seiten). Eigene Karten im Büro bitte vermeiden.
Meldungen schreibt `nachrichtAn(S, vereinsId, text, typ)`. `typ` bestimmt Symbol und Ziel beim Antippen (`MELDUNG`). Neu bleiben sie, bis die nächste Woche oder das nächste Spiel beginnt (`meldungenAblegen`), danach stehen sie eingeklappt unter „Ältere Meldungen“.

## Randnotizen

Kleine Meldungen zum Schmunzeln, die nichts bewirken (`typ` `notiz`, Tassensymbol, „Am Rande“). Texte und Bedingungen stehen in `js/randnotiz.js`: `NOTIZ_TAG` für die Trainingswoche, `NOTIZ_SPIEL` nach dem Ligaspiel, `NOTIZ_REIHE` für Geschichten in mehreren Teilen. Ein neuer Text ist eine Zeile.
Ausgewählt wird, was am längsten nicht dran war. Der Stand liegt in `S.notizen` und gehört dem Manager, ohne neue Formatnummer. Wie oft etwas kommt, steht in `BALANCE.notizen`, dort auch der Anteil trockener Bemerkungen im Liveticker (`TEXTE.trocken`).
Ton: trocken und beiläufig, die Pointe nie erklären, keine Wortspiele um ihrer selbst willen, keine Witze über Herkunft oder schwere Verletzungen.

## Zuhause

Die Seite liegt beim Trainer (`TRAINERSEITEN`), zusammen mit Profil und Nationaltrainer.
`S.privat` gehört dem Manager, wird bei Bedarf angelegt (ohne neue Formatnummer) und bleibt bei einem Vereinswechsel. Drei Bedürfnisse (`ruhe`, `leute`, `kopf`) sinken jede Woche, der freie Abend am Donnerstag (`privatAbend`) hebt eines davon. Ohne Wahl des Managers ist es das niedrigste, Pflicht ist hier nichts.
Der Abend erzählt den nächsten Teil eines Vorhabens (`VORHABEN`) oder einen einzelnen Text (`ABEND`), dazwischen kommt der Kater. Montags stellt `privatWoche` ab und zu eine Frage (`HEIMFALL`), unbeantwortet entscheidet `heimEntscheiden` nach dem Spieltag selbst.
Auf den Fußball wirkt nur `privatFaktor` in `gespraechFuehren` (Lob, Kritik, Versprechen, nicht Verträge), bei zwei Antworten dazu ein Punkt Fanstimmung. Werte in `BALANCE.privat`.
Ein neues Andenken braucht einen Eintrag in `ANDENKEN`, den Schlüssel in `HEIMFALL` und eine Zeichnung in `zimmerBild`.

## Trainingswoche

`wochenTag` rechnet genau einen Tag (Training, Ereignisse) und hängt ihn an `S.woche.tage`, `wocheSpielen` rechnet den Rest ohne Halt, bei einem Vorfall entscheidet dann das Team. Nach jedem Tag wird gespeichert, die Woche lässt sich also jederzeit unterbrechen und die restlichen Tage lassen sich umplanen.
Neue Ereignisse gehören in `wochenTag` (`melden(typ, text, spieler)`), Symbol und Knopf je `typ` in `EREIGNIS` in `js/ui-woche.js`. Das Tempo steht in `BALANCE.wochenTempo`.

Erholung, Spielform und freie Tage wirken jedes weitere Mal in derselben Woche schwächer (Listen in `BALANCE.training`, gelesen mit `nteWirkung` und `wirkungBis`). Sonst wäre eine Woche nur mit Erholung der beste Plan.

Den Vorschlag des Trainingsassistenten macht `planVorschlag`: Jeder offene Tag geht an die Einheit mit dem höchsten Nutzen, gerechnet aus Frische, Moral, Gegner, Pokal, ab Stufe 2 Eingespieltheit und Fähigkeiten, ab Stufe 3 schlecht gelaunten Spielern und Talenten. Zufall ist keiner dabei. Die Gewichte stehen in `BALANCE.trainer`, das Spezialtraining wählt `spezialWahl` nach der Wirkung auf die Elf.

Gespräche stehen im eigenen Abschnitt „Gesprächstermine“. Steht einer an (`terminFaellig`), ist `wocheBereit` falsch und die Woche wartet.

## Einheiten und Pensum

Ein Tag hat eine Haupteinheit (`S.training.plan`) und bis zu zwei Zusatzeinheiten (`S.training.mehr`, gelesen mit `mehrJetzt`). Ein gelaufener Tag trägt sie in `x.mehr`. Alles wird bei Bedarf angelegt, ohne neue Formatnummer.
Bis `BALANCE.training.pensum.frei` Einheiten je Woche kostet die Menge nichts, danach jede weitere zusätzlich Frische, dazu kommen Verletzungen und Murren. Ein Pokalspiel zählt wie zwei Einheiten, freie Tage zählen nicht.
Spezialtraining gibt es nur als Haupteinheit, und Extraschichten (`einzelnTag`) hängen nur an der Haupteinheit. Zusatzeinheiten dürfen Fähigkeitssterne nicht beschleunigen. Wer dosiert trainiert oder geschont wird, lässt belastende Zusatzeinheiten aus.
`S.tw` zählt, was die Elf geübt hat, `wochenWirkung` macht daraus die Faktoren für das nächste Spiel. Eine neue Einheit braucht Einträge in `EINHEIT`, `EINHEIT_TEXT`, `TRAININGSTEXT`, `ZUSATZTEXT` und `BALANCE.training.frische`, wirkt sie im Spiel, auch in `einheitRechnen` und `wochenWirkung`.
In Sommer und Winter steht das Pensum als `x.pensum` im Plan (`VORBPENSUM`, `vorbPensumWirken`), gerechnet wird es im Schritt des Trainingslagers.

## Gesprächstermine

Höchstens ein Gespräch am Tag, für alle Arten zusammen (`TERMINART` in `js/termine.js`): Einzel- und Vertragsgespräche mit eigenen Spielern, Vereins-, Berater- und Leihgespräche, Nachverhandeln von Geboten. Möglich sind Sonntag bis Freitag dieser und der nächsten Woche, nicht der Pokalmittwoch. Sonntag heißt: Die Trainingswoche hat noch nicht begonnen. In der Sommer- und Winterpause gehen Gespräche sofort, höchstens `BALANCE.gespraeche.sommer`, `.juli` und `.winter`.
`S.termine` gehört dem Manager. Geführte Termine bleiben mit `ok` stehen, damit ihr Tag belegt ist. Einträge ohne `art` stammen aus älteren Spielständen und sind Einzelgespräche. Laufende Verhandlungen behalten ihren Stand und brauchen nur den nächsten Termin.
Die Funktionen für die Verhandlungen prüfen selbst keinen Termin. Die Oberfläche ruft sie nur über `terminFuehren` auf, das den Termin abschließt, sobald `terminGilt` nicht mehr zutrifft. Wo ein Gespräch beginnen soll, steht `terminWahl(p, art)`, geführt wird es auf der Seite „woche“ (`gespraechSeite`).
Lob, Kritik und Versprechen nutzen sich je Woche und je Spieler ab (`gespraechWirkung`, Werte in `BALANCE.gespraeche`), sonst wären sechs Gespräche je Woche zu stark.

## Kabine

Nur Manager haben eine Kabine. Rangordnung (`kabinenRang`), Grüppchen (`grueppchen`) und Rivalen (`rivalen`) werden bei jedem Aufruf aus den Spielern berechnet. In `S.kabine` (gehört dem Manager, wird bei Bedarf angelegt, ohne neue Formatnummer) stehen nur Zeit im Verein, Kapitän, Spannung je Rivalenpaar und die Lücke nach dem Abgang eines Wortführers.
Alles wirkt über Moral und Form, es gibt keinen eigenen Faktor in der Spielberechnung. `kabineWoche` läuft montags, `kabineSpiel` nach dem Ligaspiel, `kapitaenHalt` in `nachSpiel`.
Abgänge laufen über `fansAbgang` (mit `schuld`, wenn der Trainer nichts dafür kann), Zugänge über `fansZugang`. Neue Wege, einen Spieler abzugeben oder zu holen, müssen diese beiden aufrufen. `abgangVorschau` zeigt vor dem Verkauf, was `kabineAbgang` danach auswürfelt, beide rechnen mit `abgangWirkung`. Werte in `BALANCE.kabine`.

## Medizinische Abteilung

Jede Verletzung läuft durch `verletzen(S, p, spiele)`: Es setzt `p.verl` (Spiele, die er fehlt) und die Diagnose `p.vl` und stellt `p.bank` auf 0. Spiele, die jemand verletzt oder gesperrt verpasst, zählen nicht als Bankplatz (`nachSpiel`). `bankRichten` korrigiert das beim Laden in älteren Spielständen. Den Rehaplan wählt `rehaWaehlen`, ohne Wahl läuft die Reha normal, so auch bei Computervereinen.
Nach der Rückkehr (`genesen`) trägt der Spieler für zwei Spiele der Mannschaft ein Rückfallrisiko (`p.rf`), das `phase` anteilig nach Einsatzzeit würfelt. Müde Spieler (`verlRisiko`) verletzen sich öfter.
Die Plätze der Einzelbetreuung (`S.betreut`) gehören dem Manager, ihre Zahl hängt an der Personalstufe (`S.stab.medizin`). `medWoche` räumt montags auf oder entscheidet auf Wunsch selbst (`S.stab.medAuto`). Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.medizin`.

## Individualtraining

`p.it` ist das Programm eines Spielers: Stärke, eine Fähigkeit (`sf:tempo`) oder eine neue Nebenposition (`pos:LM`). `einzelnTag` rechnet es am Ende von `trainingstag`, nur an Belastungstagen (`itHarterTag` der Haupteinheit). Verletzte, müde Spieler und Spieler in der Einzelbetreuung setzen aus.
Fähigkeiten zählen auf denselben Fortschritt (`p.sfp`) wie das Spezialtraining der Mannschaft, Stärke auf dieselben Trainingspunkte (`p.tp`) wie Athletik, Umschulungen auf `p.npp`. Computervereine trainieren nicht individuell. Statt einer Trainingswoche rechnet `aufAbwertung` ihren Spielern pauschal Trainingspunkte an (`BALANCE.training.computer`).
Trainingspunkte über `BALANCE.training.satt` je Halbserie zählen nur zum Teil (`tpWirksam`), sonst erreichen Talente ihre Endstärke in einer Saison. Ändert sich `BALANCE.spezial.schwelle`, passt `sfSchwelleRichten` den Fortschritt in Spielständen beim Laden an (`S.sfSchwelle`).
Ein Programm gilt dauerhaft, außer es trägt `p.it.auto`: Dann hat die Automatik den Spieler gezogen (`itBesetzen`), verteilt nach den Belastungstagen im Wochenplan. Montags zieht `itWoche` neu, unter der Woche rücken nur Spieler nach. Einschalten und Mindestfrische stehen in `S.training.it`. Setzt ein dauerhafter Spieler aus, darf solange ein automatisch gezogener auf seinen Platz.
Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.einzeln`.

## Belastung je Spieler

An Belastungstagen (`itHarterTag`) trainiert jeder Spieler voll, dosiert oder geschont (`belastungVon`). Eine feste Vorgabe steht in `p.bl`, sonst entscheidet die Automatik nach Frische (`S.training.bl`), ist sie aus, gilt „voll“. Alles wird bei Bedarf angelegt, ohne neue Formatnummer.
Wer weniger trainiert, bekommt entsprechend weniger Eingespieltheit, Fähigkeiten und Entwicklung. Spielform und Kondition der Mannschaft zählen anteilig nach der Elf (`belElfAnteil`), `S.tw.sp` und `S.tw.at` können deshalb Brüche sein. Geschonte Spieler setzen auch im Individualtraining aus, die Einzelbetreuung geht vor.
Torhüter verbrauchen im Spiel nur `BALANCE.frischeTorwart` der üblichen Frische, Pressing und Einsatz zählen für sie nicht. Werte in `BALANCE.belastung`.

## Pokal

Jedes Land hat seinen Pokal mit den echten Runden, Einstiegen und Heimrechten (`POKALE` in `js/ligen-daten.js`). Relegation und Playoffs (`js/relegation.js`, `S.rel`) haben dieselbe Form und laufen nach dem letzten Spieltag vor dem Pokalfinale. Klubs aus anderen Ligen haben eine Nummer mit `k` und zunächst keinen Kader, den legt `kaderAnlegen` erst an, wenn es gegen einen Manager geht. Spiele ohne Manager, an denen ein solcher Klub beteiligt ist, sind ein Ergebnis aus der Stärke (`leichtRechnen`). `vereinVon`, `spielerVon` und `spielerMap` finden sie, `S.vereine` und `S.spieler` enthalten nur die Liga. Pokale aus älteren Spielständen haben kein `f` und laufen mit `POKAL_ALT` zu Ende.
Ein Pokalspiel erkennt man an `sp.pk` (Runde ab 0, `istPokal`). `S.live` und `S.schlange` tragen dann `pk:1` (in Relegation und Playoffs dazu `w:'rel'`), das Spiel dazu liefert `spielZu` oder `liveSpiel`, nie `S.spiele[i]`.
Gespielt wird am Mittwoch vor einem Spieltag: `pokalTermine` sucht zum echten Datum den nächsten Mittwoch ohne Ligaspiel, Runden ohne Datum kommen nach dem letzten Spieltag. Steht eine Runde mit eigenem Spiel an, ist `pokalDran(S)` wahr: Die Trainingswoche hält nach Dienstag, `spielVon` liefert das Pokalspiel, `spieltagStarten` startet die Pokalrunde, und nur Manager im Pokal sind an der Reihe. Danach läuft die Woche weiter. `S.spieltag` bleibt dabei gleich.
Die Paarungen entstehen in `auslosen` und stehen damit fest. Die Auslosung (`js/los.js`, `js/ui-los.js`) zeigt sie nur nach und nach, im Büro und auf der Pokalseite je Runde einmal von selbst (`losMelden`). Gesehen ist sie über `m.los` je Manager, ohne neue Formatnummer. Bis dahin verdeckt `losVerdeckt` die Meldung mit dem Gegner. Finale und internationales Achtelfinale zeigen gleich das Porträt, die Ligaphase alle Gegner auf einmal. Neue Orte bekommen eine Zeile in `js/orte.js`, fehlt einer, entfällt die Zeile im Porträt.
Klubs aus anderen Ligen bekommen ihre Frische je Runde einmal aus `gastFrische` (Werte nach Saisonzeitpunkt in `BALANCE.pokal.gast`), denn ihr Ligaalltag wird nicht gerechnet. Überschlagene Spiele (`leichtRechnen`) kosten Vereine der eigenen Liga den Anteil `BALANCE.pokal.leicht` der üblichen Frische (`leichtMuede`).
Ob angepfiffen werden kann, sagt `wocheBereit`, wer weiterkommt, `pokalSieger` (mit Hinspiel, Elfmeterschießen und Vorteil des Besserplatzierten), wie dieses eine Spiel ausging, `heimDiff`.

## Karten und Sperren

Sperren stehen je Wettbewerb in `p.sperren` (`l` Liga, `g` Liga nach Gelben Karten, `p` Pokal, `e` international) und werden nur dort abgesessen. Relegation und Playoffs zählen zur Liga, auch ihre Gelben Karten. Ob jemand fehlt, hängt am nächsten Spiel seines Vereins: `fehltHeute(S, p)` und `sperreHeute(S, p)`, nie die Felder direkt lesen. `p.gelb` und `g` beginnen mit jeder Saison neu (`gelbNeustart`), Sperren nach Platzverweis laufen weiter. Das frühere `p.sperre` verteilt `sperrenRichten` beim Laden, ohne neue Formatnummer.

## Positionen

Gelernte Positionen: TW, LV, IV, RV, DM, LM, RM, OM, ST, dazu bis zu zwei Nebenpositionen (`np`), weitere über Umschulungen im Individualtraining. LA und RA gibt es nur als Plätze in Formationen, dort spielen LM und RM ohne Verlust.
Formationen, Verwandtschaft der Positionen und Abzüge stehen in `js/balance.js`. Jeder Verein speichert `formation`, `elf` und `rolle` (Spieler-ID → Platz), ein laufendes Spiel `L.rolle` je Seite.

## Freie Positionen und Deckung

Verschobene Spieler stehen in `v.ort` (im Spiel `L.ort[Seite]`) als `{Spieler-ID: [x, y, Stammplatz]}`, Deckung in der Taktik als `zone` und `mann`. Alles wird bei Bedarf angelegt, die Formatnummer bleibt gleich.
`v.rolle` ist der Platz in der Formation, `feldRollen` liefert, wo die Spieler wirklich stehen. Im laufenden Spiel ist `L.rolle` immer schon der wirkliche Platz. Zwischen zwei Plätzen mischt `mischung` Eignung und Gewichte.
`raumLage` vergleicht die Deckung am neuen Ort mit der Grundordnung und liefert die Faktoren für `werteVonIds`. Ohne Eingriff sind alle Faktoren genau 1. Werte in `BALANCE.raum`.
Eingriffe laufen vor und in dem Spiel über `eigeneOrdnung` und die Funktionen darunter. Im Spiel fasst `umbauMelden` sie zu einer Tickermeldung zusammen.

## Anweisungen je Spieler

Anweisungen stehen in der Taktik als `anw` (`{Spieler-ID: {w, e, b}}`), im Spiel in `L.tk[Seite].anw`. Sie gehören dem Spieler, nicht dem Platz, und werden bei Bedarf angelegt, ohne neue Formatnummer.
`anwLage` rechnet sie in Zuschläge und Faktoren je Spieler um, `werteVonIds` und `phase` wenden sie an. Ohne Anweisung liefert es `null`, dann kommt mit festem Zufall genau dasselbe Ergebnis heraus wie vorher.
Hinweise („passt gut“) kommen aus `anwPasst`, die angezeigte Wirkung aus `anwWirkung`. Werte in `BALANCE.anweisung`. Keine Anweisung darf sich für alle immer lohnen, nach Änderungen gegen `gegnerBericht` nachrechnen.
Neue Möglichkeiten brauchen einen Eintrag in `ANW`, bei Aufgaben am Ball auch in `ANW_BALL`, dazu ein Zeichen in `ANW_ZEICHEN`.

## Aufrücken und Konter

`taktikWirkung` zählt, wie weit eine Mannschaft aufrückt (`aufgerueckt`): offensiv 1 Stufe, sehr offensiv 2, hohes Pressing 1. Mit jeder Stufe schrumpft der eigene Konterbonus (`konterRaum`), und die eigene Abwehr verliert, je nachdem wie weit der gegnerische Angriff ihr überlegen ist (`aufrueckenLuecke`, höchstens `aufrueckenMax`). Auf Augenhöhe kostet Aufrücken nichts extra. Das gilt für Computergegner genauso, und Scout und Prognose rechnen damit. Werte in `BALANCE.taktik`.

## Matchplan und Scout

Computergegner weichen manchmal von ihrer üblichen Spielweise ab (`matchplan`), Werte in `BALANCE.gegnerPlan`. Der Plan kommt aus festem Zufall je Verein und Spieltag und steht deshalb nicht im Spielstand.
`gegnerBericht` rechnet nur mit der Vermutung des Scouts (`vermuteterPlan`), wie oft sie stimmt, steht in `BALANCE.stab`. Beim Anpfiff liegt sie in `L.vermutet`, `vermutungPruefen` vergleicht sie mit der Wirklichkeit.

## Leihen

Ein Leihspieler trägt `p.leihe` (Stammverein `von`, Ende `bis`, Gehaltsanteil, Kaufoption, Werte bei Beginn). `p.verein` ist immer der Verein, bei dem er gerade spielt.
Zurück geht es in `leihenBeenden` nach dem letzten Spieltag der Hin- oder Rückrunde (stehen Relegation oder Pokalfinale noch aus, erst danach), also vor `neueSaison`. In der Sommerpause vereinbarte Leihen laufen über `neueSaison` hinweg, dort Spieler mit `p.leihe` nicht entlassen oder verschieben.
Spieler, deren Vertrag vorher endet oder die älter als `alterMax` sind, lassen sich nicht leihen. Alle Werte stehen in `BALANCE.leihe`. Leihen zwischen zwei Mitspielern gibt es noch nicht.

## Statistik und Kaufanfragen

`ligaZahlen` rechnet alle Vereinszahlen bei jedem Aufruf aus Spielplan und Kadern, im Spielstand steht davon nichts. Nur öffentlich Sichtbares gehört hinein: keine Aufstellung und kein Matchplan eines Gegners vor dem Anpfiff.
Nach dem letzten Spieltag legt `saisonFesthalten` die Zahlen in `p.hist` und `S.chronik` ab. Merkliste (`S.merkliste`) und gesperrte Anfragen (`S.anfragen`) gehören dem Manager. Alles wird bei Bedarf angelegt, ohne neue Formatnummer.
`anfragen` setzt einen Spieler, der nicht zum Verkauf steht, mit `e.anfrage` auf den gemeinsamen Transfermarkt. Ab da läuft die übliche Verhandlung. Der Preis hängt an der Rolle im Verein, Werte in `BALANCE.anfrage`.

## Ausland
England, Spanien, Italien und Frankreich laufen in schlanker Form mit (`S.welt`), dazu je Land einige Vereine, die auf den Aufstieg warten. Ein Spieler ist dort nur eine Zeile mit wenigen Zahlen (Reihenfolge in `AZ`), ein Ergebnis entsteht aus der Vereinsstärke statt aus einer Simulation. Alle vier Ligen kosten je Spieltag weniger als eine Millisekunde am Rechner und rund 110 KB im Spielstand. Werte in `BALANCE.ausland`.

Fremde Stärken zeigt das Spiel nur als Spanne (`auslandSchaetzung`), sie darf nie den wahren Wert verraten. Erst nach dem Beobachten (`beobachten`, `S.beob` je Manager) oder mit der Datenmappe ist jemand bekannt. Plätze und Dauer hängen vom Scout ab. Wird ein bekannter Spieler geöffnet, zieht `auslandHolen` ihn als vollen Spieler nach `S.spieler` (`p.gast` ist seine Rolle, sein Verein bleibt im Ausland). Anfrage, Verhandlung und ablösefreier Wechsel laufen damit wie in der eigenen Liga. `gaesteHeim` räumt nach dem Spieltag alle wieder auf, mit denen niemand verhandelt.

`weltEntwickeln` hält den Abstand jeder Auslandsliga zur eigenen Liga fest (`LAND[..].stark`), sonst liefen die Stärken über die Jahre auseinander. Wer Listen über `S.spieler` baut, muss Gäste mit `istAusland(p.verein)` aussortieren.

## Internationale Wettbewerbe

Sternenliga (`S.cl`), Europatrophäe (`S.el`) und Brückencup (`S.ec`) folgen dem Aufbau der Saison 2026/27: 36 Klubs, acht (im Brückencup sechs) Gegner in einer gemeinsamen Tabelle, die ersten acht direkt im Achtelfinale, 9 bis 24 in der Zwischenrunde. Sie haben dieselbe Form wie ein Pokal, ihre Spiele tragen `w` und in der Ligaphase `liga:1` (Unentschieden erlaubt). Ablauf in `js/europa.js`, Seite in `js/ui-europa.js`, Prämien in `BALANCE.europa`.

Wer mitspielt, legt `euroSaisonende` in `neueSaison` fest, solange die Tabellen der beendeten Saison stehen (`S.welt.euroq`). Startplätze je Land stehen in `EUROPLATZ`. Der Pokalsieger bekommt einen Platz in der Europatrophäe, steht er schon weiter oben, rückt die Tabelle nach. Titelträger sind im nächsthöheren Wettbewerb dabei, die beiden Länder mit der besten Bilanz bekommen einen Platz mehr. Die Europaplätze der Tabelle liefert `euroPlatz`.

Weitere Länder stehen mit je einer Zeile in `EUROPA` (`js/europa-daten.js`), ohne Ligabetrieb. Mehr Länder brauchen nur eine weitere Zeile und eine Nation für die Namen. Vereinfacht: eine Qualifikationsrunde statt mehrerer, Viertel- und Halbfinale werden frei gelost.

## Zweite und dritte Liga
Ausführlich gerechnet wird immer nur die Liga, in der gespielt wird (`S.liga`, fehlt bei der ersten). Sie steht in `S.vereine`, die beiden anderen deutschen Ligen liegen schlank neben dem Ausland in `S.welt.ligen`. Aus der 3. Liga geht es in eine Regionalliga ohne Spielbetrieb. Werte in `BALANCE.ligen`.

Größe und Regeln folgen der Saison 2026/27: `GROESSE` nennt die Vereine je Liga (18 bis 24), `GRENZEN`, wer direkt auf- und absteigt, wer in Playoffs oder Relegation muss. `platzFolge` liefert das für einen Platz, `tabZone` (`js/ui-ausland.js`) fasst es mit Meister und Europaplätzen für Balken, Linien und Legende der Tabellen zusammen (`zoneZeile`, `zoneLegende`, Farben `.z-…` im Stylesheet, die Ligaphase nutzt `euroZone`), `platzBew` setzt davor Pfeil oder Punkt im Vergleich zur Tabelle einen Spieltag früher (`tabelleVor`, `auslandTabelleVor`, `euroTabelleVor`), `S.relErg` die Ergebnisse je Grenze. `SPIELTAGE` und `HINRUNDE` sind deshalb keine festen Zahlen mehr, `ligaMass` setzt sie nach jedem Laden und Ligawechsel. Wer mit Spieltagen rechnet, nimmt diese beiden, für Jahreszeiten `kalTag(t)`. Ab 20 Vereinen gibt es Spieltage am Mittwoch (`englischeWoche`).

`ligenTausch` läuft in `neueSaison` vor Spielplan und Pokal. Steigt der Manager auf oder ab, wird die neue Liga ausgebaut und die alte verschlankt. Dabei wechselt ein Verein seine Nummer: `v12` ausführlich ist `a1012` schlank (`schlankId`, `vollId`). `vereinVon` findet ihn unter beiden, Laufbahnen und alte Tabellen bleiben also lesbar. Wer Vereine vergleicht, nimmt die aktuelle Nummer aus `S.vereine`.

Mehrere Manager bleiben immer in einer Liga. Es zählt die beste, die einer von ihnen erreicht, die anderen rettet das Lizenzverfahren, dafür weicht ein Computerverein. Dasselbe schützt vor dem Sturz aus der 3. Liga. Nach einem Abstieg sinken die Gehälter der eigenen Spieler um `gehaltAb`.

`klein(v)` heißt: spielt unter der eigenen Liga.

## Trainerwechsel und Ligen im Ausland

Zu Saisonbeginn legt `jobAngebote` je Manager Angebote anderer Vereine an (`S.jobs`), Zahl und Niveau folgen der letzten Saison (`BALANCE.jobs`). Sie gelten bis zum ersten Spieltag. Ein einzelner Manager kann in jede Liga wechseln, mehrere nur innerhalb der eigenen. Dasselbe gilt nach einer Entlassung, während der Saison bleibt es immer bei der eigenen Liga (`jobWeit`).

`vereinAntreten` ist der gemeinsame Weg für Zusagen und Entlassungen. Liegt der Verein in einer schlanken Liga, baut `ligaBetreten` sie aus und verschlankt die alte, danach entstehen Spielplan und Pokal neu.

`PYRAMIDEN` nennt die Ligen je Land. Die zweite Liga im Ausland gibt es nur, solange dort gespielt wird: `zweiteAnlegen` bildet sie aus den wartenden Vereinen und `ZWEITE`, `zweiteAufloesen` schickt sie zurück in die Warteliste. `ligenTausch` regelt Auf- und Abstieg für ein Land mit mehreren Ligen, auch wenn dort niemand spielt (Deutschland), sonst macht es `weltSaison`.

## Vertragslaufzeiten

`p.vertragBis` ist die letzte Saison eines Vertrags, angezeigt wird mit `vertragJahr` das Jahr, in dessen Sommer er endet. Neue Verträge rechnet `vertragEnde(S, jahre)`: Bis zum Ende des Sommerfensters zählt die laufende Saison als erstes Jahr, danach die nächste.
Den Wunsch des Spielers liefert `laufzeitWunsch(p)`, fest aus Spieler-ID und Alter, ohne Platz im Spielstand. Wer davon abweicht, zahlt mit `laufzeitAbzug`, ab `sicherheitAb` aber nicht für einen längeren Vertrag. Computervereine würfeln mit `computerJahre(p)`. Werte in `BALANCE.vertrag`.

## Ablösefreie Wechsel

Ab dem Winterfenster (`BALANCE.frei.ab`) verhandeln Manager direkt mit Spielern von Computervereinen, deren Vertrag im Sommer endet (`freiBeginnen`, `freiBieten`). Wer unterschreibt, trägt `p.frei` und wechselt in `neueSaison` (`freieVollziehen`), bis dahin spielt er für seinen alten Verein.
Computervereine verlängern in drei Stufen: vor der letzten Vertragssaison (`freieVorab`), auf einen Schlag, wenn das Winterfenster öffnet (`freieWelle`), und danach jede Woche (`freieWoche`), dort wechseln auch Spieler untereinander.
Wie sehr sich ein Verein bemüht, sagt `halteEifer` (0 bis 1): der Planwert des Spielers im Verhältnis zu den elf wertvollsten des Kaders. Bei jungen Spielern zählt ein Teil des Potenzials mit. Einige Spieler wollen trotzdem weg (`willWeg`, fest je Vertrag), eher die, die ihrem Verein entwachsen sind. Alle Werte stehen in `BALANCE.frei`. Wer übrig bleibt, verlängert beim Saisonwechsel wie bisher.
Sobald ein Wechsel erst im Sommer möglich wäre, sagt `nurAbloesefrei` wahr: Der Spieler verschwindet vom Transfermarkt, Kaufanfragen gegen Ablöse gibt es nicht mehr. Solange das Winterfenster offen ist, geht beides.
Das Handgeld verteilt sich auf die Vertragsjahre (`handRate`): erste Rate bei der Unterschrift, die weiteren bucht `handratenZahlen` in `neueSaison`. Offene Raten stehen je Manager in `S.handraten` und laufen weiter, auch wenn der Spieler geht.
Laufende Gespräche (`S.freigespraeche`) gehören dem Manager. Alles wird bei Bedarf angelegt, ohne neue Formatnummer.

Der alte Verein lässt niemanden kampflos ziehen: Seid ihr euch einig, legt er oft nach (`altvereinLegtNach`, bei wertvollen Spielern bis zu zweimal je Gespräch, Stand in `g.alt` und `g.altRunden`). Ist sein Angebot besser, steigt die Forderung. Will der Spieler ohnehin weg, zählt es weniger, bei unverzichtbaren Spielern aber kaum (`BALANCE.klausel.halten.wegwill`). Wer dann zu lange wartet oder scheitert, verliert den Spieler an seinen alten Verein.

## Klauseln und gestaffelte Ablösen

Ein Gebot an den Verein ist ein Paket (`{abl, raten, weiter, einsatz, erfolg, rueck, tausch}`). `vereinsWerte` rechnet jeden Teil in Euro von heute um, verglichen wird die Summe mit der Forderung. Was ein Verein besonders schätzt, liefert `vereinsArt`, der erste Satz im Gespräch verrät es.
Im Spielervertrag stehen Klauseln in `p.kl` (`KLAUSEL`). `klWerte` rechnet sie in Anteile am Gehaltswunsch um, in allen drei Gesprächsarten gleich, `klWunsch` ist die Klausel, auf die er besonderen Wert legt. Lesen immer über `klVon`: Ein Eintrag gilt nur bei dem Verein, mit dem er vereinbart ist.
Was nach einem Kauf noch fällig werden kann, steht in `p.nz`, eine Weiterverkaufsbeteiligung in `p.wv`. Jeder neue Weg, einen Spieler gegen Geld abzugeben, muss `weiterverkauf` aufrufen. Raten der Ablöse liegen neben den Handgeldern in `S.handraten` (mit `an`).
`klauselSpiel` läuft nach jedem Pflichtspiel (Prämien, Verlängerung, Garantie, Nachzahlung), `klauselSaisonende` nach dem letzten Spieltag, `klauselJahr` und `rueckkaeufe` in `neueSaison`, `ausstiegPruefen` bei offenem Fenster.
Einige Spieler von Computervereinen haben selbst eine Ausstiegsklausel (`fremdeKlausel`), fest aus der Spieler-ID, ohne Platz im Spielstand. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.klausel`. Eine neue Klausel braucht einen Eintrag in `KLAUSEL`, `klWerte`, `klListe` und `klFelder`.

## Mimik am Verhandlungstisch

`js/mimik.js` zeichnet, wer gegenübersitzt: einen von sechs Beratern (fest je Spieler), den Sportchef des Vereins (fest aus dem Vereinsnamen) oder den eigenen Spieler. Figuren und Texte stehen in `js/mimik-daten.js`, eine neue Regieanweisung ist eine Zeile.
Die Laune (`mimikLaune`, 0 strahlt bis 5 geplatzt, 6 einig, 7 ein anderer war schneller) folgt aus Geduld und letztem Satz im Protokoll. Mit ihr wandert der Keksteller. Reine Anzeige ohne Einfluss auf die Verhandlung.
Beim Einstellen reagiert das Gesicht auf den Wert des Zettels (`mimikBlick`, `mimikQ` setzen `balken` und die Vertragsbewertung), groß oben und klein neben dem Balken. Nach dem Gespräch liest `mimikAusgang` den Ergebnistext. Wer die Texte der Verhandlungen ändert, muss dort und bei `MIMIK_FRECH` nachsehen.

## Zeitpunkt des Wechsels

Vor jedem Angebot wählt der Manager, ob ein Spieler sofort oder zum nächsten Transferfenster kommt (`zeitWahl` in `js/ui-frei.js`). Die Wahl steht in `S.wechselwahl` und wird nur über `wechselZeit` gelesen: `'sofort'`, `'spaeter'` oder `null`, solange noch zu wählen ist. `wechselFrei` sagt, ob dieser Zeitpunkt ohne Ablöse möglich ist, dann läuft das Gespräch über `freiBeginnen` statt über `anfragen` und `verhandelnVerein`.
Vereinbarte Zugänge (`S.vorvertraege`) tragen das Fenster in `ab` (Saison mal 100 plus Spieltag, 35 ist die Sommerpause). Einträge ohne `ab` stammen aus älteren Spielständen und werden beim nächsten offenen Fenster vollzogen.

## Zweikämpfe im Liveticker-Spiel

`zweikaempfe` in `js/engine.js` würfelt je Minute Duelle aus denselben Werten wie die Spielstärke (Stärke heute, Position, Tagesform, Manndeckung) und zählt sie in `L.zk`. Auf das Ergebnis wirken sie nicht, sie machen nur sichtbar, wer mithält. `schwachstelle` meldet den auffälligsten Spieler samt Grund. Werte in `BALANCE.zweikampf`.

## Fanarbeit

Alle Fandaten hängen am Verein (`v.fans`) und werden bei Bedarf angelegt, ältere Spielstände laufen deshalb weiter. Bei mehreren Managern hat so jeder seine eigenen Fans.
Die Stimmung besteht aus drei Gruppen: Kurve (Heimvorteil), Stammpublikum (Zuschauer, Dauerkarten), Familien (Fanshop). Alle Werte stehen in `BALANCE.fans`.
Neue Fanartikel: Ein Eintrag in `NEUHEIT` (Texte) und einer mit demselben Schlüssel in `BALANCE.fans.neuheit` (Zahlen) genügen.
Heimspiele in Pokal, Relegation und Europa verkaufen über `shopPokal` nur im Stadion. Der Verkauf im Netz, die Lagerkosten und die Entwicklung neuer Artikel laufen weiter je Ligaspieltag, sonst zählten sie in solchen Wochen doppelt.

## Stadion

Alle Baudaten hängen am Verein (`v.stadion`) und werden bei Bedarf angelegt, ohne neue Formatnummer. `v.plaetze` bleibt die Gesamtzahl, `platzAngebot` zieht gesperrte Plätze ab. Computergegner bauen nicht, eine begonnene Baustelle läuft aber weiter, wenn der Computer einen Verein übernimmt.
Zuschauer eines Heimspiels liefert `stadionBesuch` aus der Auslastung. Wie viele Leute kommen wollen, hängt am Einzugsgebiet (`einzugsgebiet`, `nachfrageBasis`) und nicht an der Größe des Stadions; `grundAndrang` liefert den Anteil je Ligaspiel nach Ansehen beider Vereine. Die Nachfrage darf also über der Platzzahl liegen, neue Plätze füllen sich, solange sie es tut. Je Zuschauer kostet ein Heimspiel `spielKosten` (Ordner, Nahverkehr, Reinigung). Bei Umbauten steht die Platzzahl des Tages in `sp.pl`, deshalb Auslastungen immer mit `platzBeim` rechnen. Werte in `BALANCE.stadion`.
Gastronomie, Logen, Werbung, Fernsehzuschlag und Strafen des Verbands hängen am Heimspiel (`stadionHeimspiel`) und gelten in allen Wettbewerben, außer auf neutralem Platz. In Pokal, Relegation und Europa bucht sie `stadionPokal`. Baustellen, Gelände, Solarstrom und Unterhalt laufen nur je Ligaspieltag (`stadionTag`, `stadionAbrechnung`), sonst zählten sie in solchen Wochen doppelt.

Gelände, Rasen und Veranstaltungen liegen ebenfalls in `v.stadion` (`haus`, `land`, `rasen`, `maehen`, `heizung`, `event`) und werden in `gelaendeErgaenzen` angelegt. Greenkeeper, Bauleiter, Ordnungsdienst und Vertrieb stehen wie das übrige Personal in `S.stab` und gehören dem Manager. Wirkungen auf andere Teile laufen über `hausWirkung(v, gebäude)` und `stelle(S, v, posten)`. Der Rasen verändert das Kurzpassspiel beider Mannschaften und das Verletzungsrisiko, nur auf Plätzen mit `v.stadion`. Werte in `BALANCE.gelaende`.
Einrichtungen (`EINRICHTUNG`) haben je nach Art ein bis vier Stufen in `st.stufe`, dazu bei Dach, Flutlicht, Fassade und Vorplatz eine Bauart (`FORM`) in `st.form`. Ein Angebot mit `umbau:true` wechselt nur die Bauart. Gebäude tragen ihren Baustil in `h.s`, er ist reine Optik. Preise und Wirkungen der Bauarten stehen in `BALANCE.stadion.form`.
Die Ansicht (`stadion3d`) rechnet jede Fläche in ein SVG um, ohne WebGL. Alles Geplante und alles im Bau erscheint gelb. Neu gezeichnet wird nur beim Tippen und während des Drehens (`blickDrehen`, Wischen), danach steht das Bild. `BLICK.drehung` zählt in Achteln, Zwischenwerte sind erlaubt.

## Vorverkauf und Heimspielbilanz

Für Vereine mit menschlichem Manager verkauft jeder Trainingstag (`vorverkaufTag`) einen Teil der Einzelkarten für die nächsten Heimspiele, auch im Pokal. Der Stand liegt am Spiel (`sp.vv`), der Rest geht beim Abpfiff an die Tageskasse (`vorverkaufEnde`). Jeder Tag rechnet mit dem Preis und der Stimmung dieses Tages, Änderungen wirken also nur auf unverkaufte Karten. Bleibt alles gleich, kommen so viele Zuschauer wie ohne Vorverkauf.
Nach der Abrechnung ersetzt `heimBilanz` den Stand durch `sp.hb` (Karten, Umsatz je Posten, Vorschläge aus `heimTipps`). Neue Einnahmen, die nur beim Heimspiel anfallen, in `HEIMPOSTEN` eintragen. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.vorverkauf`.
In Pokal, Relegation und Europa gilt `sp.preis` für genau ein Spiel (bis zum Anpfiff änderbar), sonst der Zuschlag des Wettbewerbs (`S.zuschlag.pokal`, `.cl`, `.el`, `.ec`). Was fair ist und wie stark der Preis Zuschauer kostet, steht in `BALANCE.preise.wettbewerb` und `wucher`.

Auf der Taktikseite lässt sich vor jedem Spiel eine Siegprämie aussetzen (js/klausel.js, Karte in js/ui-taktik.js). In der Liga gilt sie für den Sieg, im Pokal und in K.-o.-Runden fürs Weiterkommen (Hin- und Rückspiel gemeinsam), in Europas Ligaphase einmal für alle Spiele bis zur nächsten Runde. `pr` und `pb` (Stufe und zugesagter Betrag) liegen am Spiel, am Hinspiel oder am Wettbewerb. `S.praemien.g` merkt sich, woran die Mannschaft gewöhnt ist, das dämpft die Wirkung. Werte in `BALANCE.siegpraemie`.

## Titelkampf und Meisterfeier

`titelLage` liefert ab `BALANCE.titel.ab` für einen Verein, wie heiß das Rennen ist (`k` von 0 bis 1) und was am Spieltag zum Titel reicht. Davon hängen der Andrang (`titelAndrang` in `ligaAuslastung`, für alle Vereine), die angezeigte Stimmung, Choreo und Banner im Stadionbild (`titelRang`), Zeilen in Büro und Spiel sowie Meldungen der Woche ab. Auf Spielstärke und Heimvorteil hat es keinen Einfluss.
Die Parallelspiele sind beim Anpfiff schon berechnet. `titelMinute` und `blitzTabelle` zeigen daraus nur, was bis zur laufenden Minute gefallen ist. Das Endergebnis verraten sie so nicht vorab.
Die Feier öffnet sich je Manager und Titel einmal (`feierMelden`, `S.manager[i].feier`), auch bei vorzeitigem Titel und nachträglich für die Vorsaison, danach folgt wie gewohnt der Rückblick. Sie ist die Ausnahme von der Regel „ein Fenster nach dem Abpfiff“. Mannschaft und Zahlen kommen aus `p.hist` und `S.chronik`. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.titel`.

## Rückblick nach dem Spieltag

Nach dem letzten Spiel einer Runde öffnet sich das Fenster „Rückblick“ (`rueckMelden`), im Mehrspieler für jeden Manager einmal (`S.manager[i].rueck` ist die Kennung des zuletzt gesehenen). Es soll das einzige Fenster nach dem Abpfiff bleiben: Neue Berichte bekommen dort eine Zeile, die in den Spielbericht führt, wie die Bilanz des Heimspiels.
`spielEnde` sammelt über `rueckSammeln` in `S.rueckRoh`, `rueckBauen` macht daraus `S.rueck.liga` oder `S.rueck.pokal` und muss laufen, bevor sich Kader und Tabelle weiterdrehen. Aufgehoben wird nur der jeweils letzte. `p.ed` zählt die Berufungen in die Elf je Saison.
Neue Besonderheiten sind ein Aufruf von `neu` in `rueckTexte` (Gewicht, Symbol, Text, Vereine, Spiel). Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.rueck`.

## Saisonplanung

Vor dem ersten Spieltag führt die Seite „planung“ durch sieben Schritte. Ein neues Spiel beginnt im Büro, dort führen die Zeile unter „Zu erledigen“ und der große Knopf (`planungsKnoepfe`) hinein. Aus der Sommerpause geht es direkt weiter (`startOrt`). Der Stand liegt in `S.vorb` und gehört dem Manager, ebenso `S.zuschlag` (Auf- und Abschlag je Gegnerart) und `S.plan` (Haushaltsplan für den Vergleich in den Finanzen). Der verkaufte Stadionname hängt am Verein (`v.arena`). Alles wird bei Bedarf angelegt, ohne neue Formatnummer.
`gegnerArt` teilt die Gegner vor der Saison nach Derby und Ansehen ein, `preisGegen` liefert den Eintritt für ein Spiel. Preise in Liga und Kasse immer darüber holen, der Pokal nimmt den normalen Preis. Maßstab für die Nachfrage ist der faire Preis des Vereins (`fairerPreis`), darüber bleiben die Leute stark weg (`wucher`). `S.preisBasis` merkt, dass eigene Preise schon auf die Größenordnung vom 30.12.2026 umgerechnet sind (`preisRichten`).
Trainingslager, Testspiele und Fanfeste laufen im Zeitraffer (`juliSchritte`, siehe unten), das Protokoll steht danach in `S.vorb.log`. Wer nicht plant, bekommt am ersten Montag eine einfache Vorbereitung (`planungNachholen`). Verletzungen laufen nur über `vorbVerletzung`. Das Trainingslager wirkt danach über `lagerSchub` und `kondFaktor` in den ersten Spieltagen nach.
Werte in `BALANCE.preise` und `BALANCE.saison`.

## Sommerpause

Teil 1 ist die Seite „sommer“, solange `sommerOffen` gilt (`S.spieltag` hinter dem letzten Spieltag, Pokal beendet): Rückblick, Abschlussfahrt, Urlaub, Kader. Teil 2 ist die Saisonplanung nach `neueSaison`. Was in Teil 1 gefragt wird, fragt Teil 2 nicht noch einmal.
Der Stand liegt in `S.sommer` und gehört dem Manager, `saison` ist die abgelaufene Saison. Der Juni läuft im Zeitraffer (`juniSchritte`), `log` ist da, sobald er vorbei ist. `sommerWechsel` rechnet beim Saisonwechsel die Folgen des Urlaubs ab. Wer nicht plant oder mittendrin aufhört, bekommt den Rest in `juniNachholen`. Der Urlaub bestimmt in Teil 2 über `vorbTests` und `vorbTage` die Termine. Fehlt `S.sommer` (ältere Spielstände, erste Saison), gilt der normale Urlaub.
Gespräche gehen auch in Teil 2 sofort, höchstens `BALANCE.gespraeche.juli` (`pauseVorSpieltag`, `x.wp` am Termin).
Neue Geschichten kommen in `SOMMERGESCHICHTE`. Werte in `BALANCE.sommer`, Blitzturnier in `BALANCE.saison.blitz`.

## Zeitraffer der Pausen

`js/pause.js` rechnet Winter, Juni und Vorbereitung mit derselben Maschine. Solange ein Abschnitt läuft, hat sein Plan ein Feld `lauf`, es steht im Spielstand und übersteht das Schließen der App. `pausenTick` geht einen Tag oder einen Schritt weiter, `pausenRest` rechnet ohne Halt zu Ende (Überspringen, Nachholen, Simulation).
Die Schritte leiten sich jedes Mal neu aus dem Plan ab, deshalb darf sich ein Plan während des Laufs nicht ändern und die Reihenfolge muss gleich bleiben. Was unterwegs anders kommt, steht in `lauf.z`. Den Kader liest jeder Schritt frisch, Transfers während der Pause wirken also mit. Was der Plan noch kostet, zieht `freiesGeld` über `pausenReserve` ab.
Besondere Fälle stehen in `PAUSENFALL` und halten den Zeitraffer an, bis entschieden ist. Neue Fälle brauchen `wo`, `tage`, `such`, `text`, `wahl` und `egal`. Werte in `BALANCE.pause`.

## Kalender

`kalenderBauen` in `js/kalender.js` verteilt die Spieltage je Saison und Liga auf Samstage, Vorbild sind die Rahmenterminkalender 2026/27 (`KALENDER`, `LAENDERPAUSEN`). Fehlen Samstage, kommen englische Wochen dazu. Gespeichert wird nichts, die Termine folgen aus Saison, Liga und Zahl der Spieltage. Das Datum liefert immer `datumVon`.
`WINTER` ist der letzte Spieltag des Kalenderjahres, je nach Liga und Jahr ein anderer. Daran hängen Winterpause, Winterfenster, Aufwertung und Leihen bis zum Winter. `HINRUNDE` bleibt die Zahl der Gegner. `ligaMass` setzt beides. England spielt durch, Spanien und Italien pausieren meist nur ein Wochenende, dort entfällt die Planung.
`tagDatum` liefert das Datum eines Trainingstags. In englischen Wochen verteilt es die fünf Trainingstage auf die zwei oder drei Tage zwischen den Spielen, deshalb nie selbst vom Spieltag zurückrechnen. Den heutigen Tag liefert `heuteDatum` in `js/ui-kalender.js`, auch am Pokalabend und in den Pausen. Der Kalender öffnet immer bei heute.
An Wochenenden ohne Liga rechnet `freieTage` Erholung, Heilung und die Reisen der Nationalspieler (`BALANCE.laenderpause`).
Saisons, die vor diesem Kalender begonnen haben, tragen `S.kalAlt` und rechnen mit `datumAlt`. `kalUmstellen` stellt sie um, solange der letzte Spieltag des Jahres noch bevorsteht, und legt Pokal und Europa auf neue Mittwoche. Sonst gilt der neue Kalender ab der nächsten Saison.

## Länderspiele, EM und WM

`js/national-daten.js` kennt 102 Länder mit Flagge, Namenspool und Niveau, `js/national.js` rechnet, die Seite „national“ ist ein Reiter im Bereich „Liga“. Der Stand liegt in `S.nm` und gehört allen Managern gemeinsam, angelegt wird er bei Bedarf, ohne neue Formatnummer. In laufenden Spielen wird die aktuelle Qualifikation dabei nachgespielt.
`nmKader` nominiert 26 Spieler aus allen Ligen des Spiels. Lücken füllen erfundene Profis (`nmFremd`), die nur aus festem Zufall bestehen und nie im Spielstand oder auf dem Markt auftauchen. Gespeichert werden Kader nur während eines Turniers.
Termine sind die Länderspielpausen des Kalenders (`NMTAGE`), acht Spiele je Saison. `nmTag` spielt sie aus `freieTage` heraus und sagt, wer gereist ist. `nmTermin` rechnet einen Termin, neue Wettbewerbe gehören dorthin. Länder anderer Kontinente bestreiten nur Testspiele, ihre WM-Plätze vergibt `nmQualifiziert` nach Stärke.
Die EM (gerade Jahre, durch vier teilbar) hat 24, die WM 48 Mannschaften. Solange `sommerOffen` gilt, lässt sie sich Runde für Runde verfolgen, sonst spielt `nmSommer` sie beim Saisonwechsel zu Ende. Gastgeber, Spiel um Platz drei, Nations League und Playoffs der Qualifikation fehlen.
`S.nmAus` schaltet alles ab, dann reisen wieder alle ab `BALANCE.laenderpause.ab`. Beim Einschalten wird nachgespielt, was fehlt. Werte in `BALANCE.national`.

## Nationaltrainer

Das Amt läuft neben dem Vereinsjob, je Manager in `S.nt` (js/nationaltrainer.js). Seine Seite „nationaltrainer“ liegt beim Trainer, Meldungen dazu haben den Typ `amt`. Freie Stellen stehen in `S.nm.frei`, den nötigen Ruf liefert `ntRufFuer` aus der Rangliste. Den eigenen Ruf holt `NTRUF` aus dem Trainerprofil (`coachRuf`), ohne dieses aus dem Ansehen des Vereins. Ziele setzen `ntZiele` und `ntTurnierZiel`, `ntUrteil` wertet sie: einmal verfehlt ist eine Warnung, zweimal oder deutlich die Entlassung.
Ein Spiel der eigenen Nationalmannschaft wird in `nmTermin` nicht gerechnet, sondern kommt in `S.nm.offen` und hält die folgenden Termine an. Wer es nicht spielt, überlässt es vor dem nächsten Vereinsspiel dem Co-Trainer (`ntVorAnpfiff`). Duelle zweier Manager werden immer gerechnet.
`ntSpiel` baut für ein Länderspiel einen kleinen Spielstand mit den Mannschaften v1 und v2, der `S` ersetzt und das Vereinsleben in `S.eltern` mitführt. `S.mini` markiert ihn. Aufstellung, Taktik und Live-Spiel laufen darin unverändert, `ntAbpfiff` ersetzt `spielEnde`, `ntZurueck` überträgt Ergebnis, Verletzungen und Sperren. Was nur zum Verein gehört, muss `S.mini` abfragen. Gespeichert wird beides zusammen, `migrieren` kennt den Fall.
Werte in `BALANCE.national.amt`.

## Winterpause

Nach dem letzten Spieltag des Jahres (`WINTER`) führt die Seite „winter“ durch die Pause, sofern sie mindestens `PAUSEAB` Tage dauert (`mitPause`). Offen ist sie (`winterOffen`), solange `S.spieltag` gleich `WINTER+1` ist und die Trainingswoche noch nicht läuft. Der Stand liegt in `S.winter` und gehört dem Manager, ohne neue Formatnummer.
Den Ablauf liefert `winterSchritte` an den Zeitraffer, das Protokoll steht danach in `S.winter.log`. Wer nicht plant, bekommt am Montag eine einfache Pause (`winterNachholen`). `winterLiga` gibt den Computervereinen einmal je Saison dieselbe Erholung.
Testspiele rechnet `testspielAustragen` in `js/saison.js` für Sommer und Winter, auch die Nachwirkung beider Trainingslager steht dort (`lagerStand`).
Gespräche finden in der Pause sofort statt, höchstens `BALANCE.gespraeche.winter` (`pauseJetzt`, `x.wp` am Termin).
Was in die Pause passt, hängt an ihrer Länge (`WINTERMASS`). Neue Geschichten kommen in `WINTERGESCHICHTE`. Werte in `BALANCE.winter`.

## Standards

Die Schützen stehen in `v.taktik.std` `{ecke, frei, elfer}`, im laufenden Spiel in `L.tk[Seite].std`, ohne neue Formatnummer. Fehlt einer, sucht `stdLage` den Besten auf dem Platz, so auch bei Computervereinen.
`stdTeile` verteilt die erwarteten Tore auf das freie Spiel und die Standards, durchschnittliche Schützen lassen die Torzahl unverändert (`BALANCE.standard`, `norm…`). Tickermeldungen nach Standards haben Textnummern ab 20 (Ecke) und ab 40 (Freistoß) in `e[4]`, der Schütze steht in `e[7]`.
Neue Texte in `TEXTE.standard` für `chance` und `szene` brauchen einen Eintrag in `STD_AUSGANG` (`js/spielfeld.js`).

## Vorstand

`S.vorstand` gehört dem Manager und wird bei Bedarf angelegt, auch mitten in der Saison, ohne neue Formatnummer. `vorstandVon` macht je Saison einen Vorschlag aus Kaderstärke, Ansehen, Schwierigkeit und ab dem 6. Spieltag der Tabelle. Der Manager wählt eine von drei Haltungen (`zielWaehlen`), wer nicht wählt, bekommt am Montag den Vorschlag (`vorstandWoche`).
`vorstandTag` läuft am Ende von `kasseAbrechnen`: Ergebnis gegen die Erwartung, Tabellenplatz gegen das Ziel und Schulden ändern das Vertrauen. Wer auf oder über dem Zielplatz steht, verliert durch den Tabellenplatz nie Vertrauen. Es wirkt auf den Kreditrahmen (`vertrauenKredit`) und den Zuschuss. Unter `ultUnter` folgt ein Ultimatum, danach die Entlassung.
`schuldenStufe` liefert 0 bis 3: Zinsen, Ausgabensperre, erzwungener Verkauf. Jede neue Art von Verpflichtung muss `vorstandSperre(S)` abfragen. Punktabzüge stehen in `S.abzug` und zählen in `tabelle`, auch die aus Vorfällen.
Nach einer Entlassung (`x.entlassen`) führt jede Seite zur Wahl des neuen Vereins, `vereinWechseln` setzt alle `MANAGER_FELDER` zurück. Bestehen bleiben nur frühere Saisons und Randnotizen.
Die Wertung am Saisonende (`vorstandUrteil`) rechnet nur, die Folgen zieht `neueSaison` über `vorstandSaisonende` und `vorstandSaisonstart`. Werte in `BALANCE.vorstand`.

## Presse

Drei Medien mit je einer Figur (`MEDIUM`), jedes mit einer Laune von 0 bis 100 in `S.presse.ton`. Montags kann eine Pressekonferenz kommen (`presseWoche`), nach dem Ligaspiel ein Interview (`presseSpieltag`). Beides ist freiwillig, hält nichts an und kommt höchstens alle paar Spieltage. Wer absagt oder nicht antwortet, verstimmt den Reporter nur leicht.
Eine neue Frage ist ein Eintrag in `FRAGE`: Anlass (`such`), Text und zwei oder drei Antworten mit Hinweis, Wirkung, Reaktion und Schlagzeile. Die Hinweise sagen vorab, was daran hängt, die Reaktion zeigt danach die genauen Folgen.
Versprechen wirken nach: eine Siegansage (`ansage`) wird nach dem Spiel abgerechnet, ein öffentlich unverkäuflicher Spieler (`wort`) kostet beim Verkauf Stimmung (`presseWortbruch`). `RUF` enthält die Botschaften, mit denen der Manager selbst zum Hörer greift.
Nach jedem Ligaspiel und nach Pokalspielen entsteht eine Schlagzeile (`BLATT`), sie steht als Zeile im Rückblick. `S.presse` gehört dem Manager und wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in `BALANCE.presse`.

## Vorfälle

Etwa drei je Saison, gewürfelt in `vorfallTag`, eingetreten in `vorfallEintritt`. Ein offener Vorfall hält die Trainingswoche an, bis entschieden ist. Wer ohne Halt durchspielt, überlässt dem Team die Wahl (`egal`).
Ein neuer Vorfall ist ein Eintrag in `VORFALL`: Bedingung (`da`), Text, Wahlmöglichkeiten mit Folge und Wirkung. Späte Folgen meldet `K.spaeter(Spieltage, d)` an, `spaet` löst sie nach dem Ligaspiel aus. Beträge laufen über `K.geld` und wachsen mit dem Ansehen des Vereins. Kleinigkeiten gehören weiter in `wochenTag` oder in die Randnotizen. Werte in `BALANCE.vorfall`.

## Fernsehgeld und Ansehen

Das Fernsehgeld hängt nach jedem Spieltag vom Tabellenplatz ab (`tvGeldFuer`, Werte `tvGeld` und `tvPlatz`), im Mittel aller Vereine bleibt es bei `tvGeld`.
Alles Weitere steht in `js/ansehen.js`, Werte in `BALANCE.ansehen`, und gilt auch für Computervereine. Beides ändert sich nur in `neueSaison` (`ansehenSaison`).
Das Ansehen (`v.ansehen`) nähert sich dem Wert, der zum Tabellenplatz passt. Ein Teil des Ziels ist die Herkunft (`v.herkunft`, Ansehen zu Spielbeginn), das bremst Höhenflug und Absturz. Sponsorenangebote, Zuschauer, Kreditrahmen, Vorstand und Wechselinteresse rechnen damit.
Das Niveau (`v.niveau`) folgt langsamer dem Rang im Ansehen. Es bestimmt die Talente (`jugendNiveau`), den Nachwuchs und die Kasse der Computervereine und was die Fans erwarten. Die Stufen der Liga (`S.niveauStufen`) bleiben fest, einer steigt also nur, wenn andere fallen. Bei mehreren Ligen braucht jede Liga eigene Stufen.
Den Verlauf merkt sich `v.ruf`. Alles wird bei Bedarf angelegt, ohne neue Formatnummer.

## Jugend und Saisonwechsel

Die Jugend hängt am Verein (`v.jugend`) und wird bei Bedarf angelegt, nur für Vereine mit menschlichem Manager. Jugendspieler stehen nicht in `S.spieler`, erst `profiWerden` bringt sie dorthin. Kennung und Gesicht bleiben dabei gleich.
`jugendSpieltag` rechnet je Spieltag das U19-Spiel, die Entwicklung und Abwerbeversuche. Die Prognose (`prognose`) ist eine Spanne, die den wahren Wert immer enthält und mit besserem Jugendtrainer enger wird.
Karriereenden fallen nach dem 17. Spieltag (`karriereEnden`, `p.ende` = Saison) und werden in `neueSaison` vollzogen. Beim Menschen rückt nur jemand nach, wenn der Kader zu klein ist (`kaderNachruecken`), Computervereine bekommen sofort Ersatz und werden auf `BALANCE.kaderMax` gestutzt.
Alle Werte stehen in `BALANCE.jugend` und `BALANCE.karriereende`.

## Jugendtag und Talentsichter

Beides liegt in `v.jugend` (`jtag`, `reise`, `probe`, Felder am Anfang von `js/sichtung.js`) und wird bei Bedarf angelegt, ohne neue Formatnummer.
Der Jugendtag ersetzt einen Trainingstag. `planJetzt` liefert dort die Einheit `jugendtag`, die in keiner Auswahl steht, der eigene Plan bleibt darunter erhalten. Ob an einem Tag trainiert wird, sagt `ruhigerTag`. Möglich ist einer je Halbserie.
Der Talentsichter zählt Spieltage (`reise.rest`), höchstens `reise.jeSaison` Reisen je Saison. Ein Fehlgriff trägt `schein`: Bis zur Aufnahme liegen Prognose und Entschädigung zu hoch, danach gilt die Prognose des Jugendtrainers.
Bewerber stehen in `probe`, bis entschieden ist oder die Frist abläuft, und gehören so lange nicht zur U19. Der Sommerjahrgang ist dafür um einen Spieler kleiner.

## Gegnerische Trainer

Jeder Computerverein hat einen Trainer (`v.trainer`), seine Lieblingstaktik ist `v.stil`. Er entsteht mit festem Zufall aus Verein und Zeitpunkt, ältere Spielstände bekommen ihn beim Laden (`trainerDazu`).
`S.akte` gehört dem Manager und hält je Spiel fest, was er am längsten gespielt hat. `musterFuer` liest daraus, womit ein Trainer rechnet: eine Wiederholung oder eine Niederlage gegen dieselbe Spielweise. Daraus macht `matchplan` je nach Charakter einen `gegenPlan` mit `plan.vorb`, der im Spiel wirkt (`vorbWirkung`). Der Scout erkennt solche Pläne seltener (`geheim`).
Im Spiel stellt `trainerReagiert` um, nur gegen Manager. Entlassene Trainer warten in `S.trainerfrei` und behalten ihre Kennung, deshalb erinnern sie sich auch beim nächsten Verein. Beim Wechsel der Liga ziehen Trainer und Lieblingstaktik mit dem Verein um.
Wer `matchplan` ändert: Bericht und Spiel müssen für denselben Spieltag denselben Plan bekommen, also nur `planZufall`, nie `Math.random`.

## Eigener Matchplan

`matchplan` in `js/engine.js` ist der wahre Plan des Gegners. Der Plan des Managers heißt im Code `ep…` und steht in `js/eigenplan.js`.
`S.mplan` hält Plan A (Idee aus `EPIDEE`, gilt nur für das Spiel in `fuer`) und Plan B (`EPLAGE`, bleibt stehen), `S.mplaene` die gespeicherten Pläne. Beides gehört dem Manager, ohne neue Formatnummer. Ohne Plan rechnet das Spiel genau wie zuvor, das bitte erhalten.
Die Wirkung hängt daran, ob die Idee zum Gegner passt, ob die eigenen Spieler dafür taugen (`epPasst`, immer verglichen mit dem Schnitt der jeweiligen Elf) und wie gut sie sitzt (`epGeuebt`, Einheit `mplan`). Im Spiel rechnet `epPhase` mit dem, was der Gegner wirklich tut, davor `epVorschau` und `epPrognose` mit der Vermutung des Scouts. Eine Idee wirkt nur, solange die Taktik dazu passt (`epGilt`).
Wer eine Idee oft spielt, wird ausgerechnet (`epDurchschaut`, aus `S.akte`, achte Stelle). Plan B löst nur der Manager aus (`epAusloesen`), nie das Spiel selbst. Werte in `BALANCE.eigenplan`.
Computertrainer kommen gegen einen Manager ebenfalls mit Matchplan, mit derselben Rechnung und derselben Stärke (`epKi`, steht als `mp` im Ergebnis von `matchplan`). Wie oft und wie klug, hängt am Trainertyp (`plan` und `blick` in `BALANCE.gegentrainer.typ`). Sie wählen nur Ideen, die zu ihrer Taktik passen, kennen nur das letzte Spiel und die übliche Elf des Managers und lassen es, wenn nichts Erfolg verspricht. Greift der Plan nicht, geben manche ihn im Spiel auf (`epKiAufgeben`). `epKi` darf nur `planZufall` nutzen. Was der Scout davon erfährt, steht in `gegnerBericht(S).plan.mp`. Ohne Plan auf beiden Seiten bleibt die Rechnung unverändert.
Eine neue Idee braucht Einträge in `EPIDEE`, `EPGEGEN`, `epPasst`, `epGruende`, `epGilt` und `BALANCE.eigenplan.wirkt`.

## Trainerprofil

Jeder Trainer hat einen Ruf (0 bis 100) und fünf Schwerpunkte (`SCHWERPUNKT` in `js/coach.js`). Beim Manager stehen sie in `S.coach` und überleben jeden Vereinswechsel, bei Computertrainern an `v.trainer` (auch in den schlanken Ligen). Ohne neue Formatnummer, `coachWerte` und `coachVon` legen Fehlendes an.
Der Ruf folgt den Ergebnissen gegen die Erwartung aus der Kaderstärke (`coachSpieltag`) und am Saisonende dem Platz gegen das Ansehen des Vereins (`coachSaison`). Andere Teile des Spiels nutzen nur `coachRuf`, `coachPlus` und `coachListe`. Europapokalgegner ohne Verein haben keinen Trainer (`coachDa`).
Schwerpunkte des Managers wachsen durch sein Handeln (`coachTun`), ab 25, 50 und 75 öffnen sie etwas. Jede Wirkung fragt `coachStufe`, bei Computertrainern `coachMehr`. Eine neue Wirkung braucht einen dieser beiden Aufrufe, denn beide liefern 0, wenn das Profil abgeschaltet ist.
`S.coachAus` schaltet alles ab. Dann rechnet das Spiel wie ohne diese Dateien, das bitte erhalten. Ruf und Schwerpunkte laufen unsichtbar weiter.
`vereinSucht` bestimmt aus Kader, Kasse und letzter Saison, welchen Schwerpunkt ein Verein sucht. Das lenkt Stellenangebote und die Trainerwechsel der Computervereine. Werte in `BALANCE.coach`.

## Talentsterne

Die Sterne zeigen überall die erreichbare Endstärke (`sterne` in `js/ui.js`, Schwellen in `BALANCE.sterneAb`) und stehen nicht im Spielstand. `p.talent` ist das Entwicklungstempo für Training und Auf- und Abwertung und wird nirgends angezeigt.
In der U19 gibt es keine Sterne, dort steht die unsichere Prognose des Jugendtrainers.

## Optik

Farben stehen als Variablen oben in `css/style.css`, je ein Block für hell und dunkel (der dunkle steht zweimal: feste Wahl und Geräteeinstellung).
Handybrowser im Dunkelmodus färben helle Seiten sonst selbst ein. Dagegen stehen `color-scheme` mit „only“ im Stylesheet und das Meta-Tag `color-scheme` in `index.html` (Samsung-Browser). Umgeschaltet wird nur in den Optionen.
Wappen und Trikots entstehen aus `VEREINSFARBEN` in `js/optik.js`. Vereine ohne Eintrag bekommen feste Farben aus ihrem Kürzel, ein importierter Datensatz sieht deshalb sofort ordentlich aus.
Porträts (`portraet` in `js/bilder.js`) entstehen aus Kennung und Name des Spielers und stehen nicht im Spielstand. Moral, Frische, Alter, Verletzung und Sperre verändern das Gesicht.
Das Stadion (`stadionbild`) richtet sich nach Plätzen, Vereinsfarben, Auslastung und Monat. Szenen (`szeneZeigen`) laufen einmal ab, die Texte stehen in `SZENENTEXT` und `KULISSE` in `js/daten.js`, abschalten lassen sie sich in den Optionen.
Ab 1000 Pixel Breite wandert die Navigation an den linken Rand.

## Datensätze

Vereine stehen in `js/daten.js` als Liste `[Name, Kürzel, Niveau, Stadionplätze]`, Spieler werden zu Spielbeginn erzeugt.

Wer eigene Vereine und Spieler hat, lädt sie auf der Startseite oder in den Optionen als eine JSON-Datei. Sie liegt danach nur auf dem Gerät (`localStorage`, `fm_datensatz`) und gilt erst für das nächste neue Spiel. Die erfundene Welt bleibt der Normalfall. Solche Dateien gehören nicht ins Repository, dafür ist `daten/import/` in `.gitignore` ausgeschlossen.

Aufbau (`dsFehler` prüft ihn beim Laden):

```
{ "art":"fm-datensatz", "format":1, "id":"…", "name":"…", "saison":2025,
  "nationen": { "GER":["Deutschland","de","de"] },          Name, Sprache, Namensvorrat für erzeugte Spieler
  "sprachen": { "de":"Deutsch" },
  "ligen":    { "GER":[Verein, …], "GE2":[…], "GE3":[…], "ENG":[…], "EN2":[…], … },
  "europa":   { "POR":["Portugal","aus Portugal",[Verein, …]] },
  "derbys":   ["ABC-DEF"],
  "wappen":   { "ABC":"iVBOR…" } }                         freiwillig: Kürzel und Bild (PNG oder WebP, Base64, quadratisch)
Verein:  [Name, Kürzel, Stadionplätze, "Farbe Farbe Muster", [Spieler, …]]
Spieler: [Vorname, Nachname, Nation, Position, Alter, Stärke, Maximalstärke, "Nebenpositionen", Fuß, Fähigkeiten, Aussehen]
```

Vereine stehen je Liga nach Ansehen sortiert. Sind es mehr als die Liga Plätze hat, warten die übrigen darunter. Stärken gehen von 1 bis 12, `BALANCE.datensatz` rechnet sie um. Fuß: 1 rechts, 2 links, 3 beidfüßig. Aussehen: Hautton mal zehn plus Haarfarbe. Gehälter, Verträge und Marktwerte erzeugt das Spiel.

Wappen trennt das Spiel beim Laden ab und legt sie in IndexedDB (`fm_wappen`), damit der knappe Platz in `localStorage` den Spielständen bleibt. Vereine ohne Bild behalten das gezeichnete Wappen. Wer schon mit einem Datensatz spielt, lädt dieselbe Datei mit Wappen in den Optionen nach.

Eine Datei mit anderer `id` passt nicht zum laufenden Spiel. `dsNeuKarte` führt dann direkt in ein neues Spiel und fragt bei zwei belegten Spielständen, welcher weicht.

`dsWelt(S.ds)` tauscht die Listen `VEREINE`, `ZWEITE`, `EUROPA` und so weiter gegen die des Spielstands, `migrieren` ruft das bei jedem Laden zuerst auf. Der Kern (Vereine, Nationen, Derbys) steckt in `S.ds`, deshalb läuft ein solcher Spielstand auch auf einem Gerät ohne die Datei. Dort bekommen neu auftauchende Gegner erfundene Spieler.

### Zweiter Spielstand

Gespielt wird immer der Stand unter `KEY`. In den Optionen lässt er sich beiseitelegen (`KEY_ablage`), beide tauschen dann nur die Plätze. Schlägt ein Schritt fehl, stellt `ablageTauschen` den alten Zustand wieder her.
