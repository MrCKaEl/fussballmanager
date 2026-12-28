// ================= Daten =================
// Fiktive Vereine in den Städten der Bundesligisten: Name, Kürzel, Niveau, Stadionplätze
const VEREINE = [
 ['Rot-Weiß München','MÜN',76,75000],['Schwarz-Gelb Dortmund','DOR',74,81000],['SV Rot-Schwarz Leverkusen','LEV',72,30000],
 ['Weiß-Rot Leipzig','LEI',72,47000],['Adler Frankfurt','FRA',70,58000],['Viktoria Stuttgart','STU',69,60000],
 ['SC Schwarzwald Freiburg','FRE',67,34000],['Grün-Weiß Bremen','BRE',66,42000],['VfR Wolfsburg','WOB',66,30000],
 ['SC Niederrhein Mönchengladbach','MGL',66,54000],['FC Elbe Hamburg','HAM',65,57000],['TSV Kraichgau Sinsheim','SIN',65,30000],
 ['Rheinhessen Mainz','MAI',64,33000],['1. FC Domstadt Köln','KÖL',64,50000],['SC Spree Berlin','BER',63,22000],
 ['FC Fuggerstadt Augsburg','AUG',62,30000],['SV Hafen Hamburg','HAF',61,29000],['FC Brenz Heidenheim','HDH',60,15000]];
// Pokalgegner aus den unteren Ligen, jede Saison werden 14 davon gezogen: Name, Kürzel, Plätze
const POKALKLUBS = {
 '2. Liga':[['SV Salzhafen 09','SLH',18000],['FC Kohlenberg','KOB',24000],['Eintracht Lindenbruch','LIB',21000],['TSV Mühlenrode','MÜR',15000],['VfL Karstenwerder','KAW',16500],['Fortuna Ziegelbach','ZIB',22000],['Union Eisenfurt','EIF',19000]],
 '3. Liga':[['SpVgg Hinterwalden','HIW',9000],['SC Nordersand','NOS',7500],['TuS Deichhausen','DEI',8200],['FC Blau-Gelb Krummbeck','KRB',6800],['VfB Oberkirchberg','OKB',10500],['Wacker Tannenried','TAR',7900],['SV Stromfelde','STF',8800]],
 'Regionalliga':[['SV Moorkirchen','MOK',2800],['TSV Rübenfelde','RÜF',1900],['FC Wiesengrund','WIG',3200],['Germania Kuhstedt-Süd','KUS',2400],['SG Hasenmoor/Entenfang','HEN',1500],['Concordia Schafbrücken','SBR',3600]]};
const NATIONEN = { // Kürzel: [Name, Sprache, Gewicht, Namenspool]
 GER:['Deutschland','de',58,'de'], AUT:['Österreich','de',5,'de'], SUI:['Schweiz','de',3,'de'], NED:['Niederlande','nl',3,'nl'],
 DEN:['Dänemark','da',2,'da'], POL:['Polen','pl',3,'pl'], CRO:['Kroatien','hr',3,'hr'], SRB:['Serbien','sr',2,'sr'],
 TUR:['Türkei','tr',4,'tr'], FRA:['Frankreich','fr',4,'fr'], SEN:['Senegal','fr',2,'wa'], CIV:['Elfenbeinküste','fr',2,'wa'],
 BRA:['Brasilien','pt',3,'pt'], POR:['Portugal','pt',2,'pt'], ESP:['Spanien','es',2,'es'], ARG:['Argentinien','es',2,'es'],
 ENG:['England','en',2,'en'], GHA:['Ghana','en',2,'ga'], JPN:['Japan','ja',1,'ja'], KOR:['Südkorea','ko',1,'ko']};
const SPRACHE = {de:'Deutsch',nl:'Niederländisch',da:'Dänisch',pl:'Polnisch',hr:'Kroatisch',sr:'Serbisch',tr:'Türkisch',fr:'Französisch',pt:'Portugiesisch',es:'Spanisch',en:'Englisch',ja:'Japanisch',ko:'Koreanisch'};
const NAMEN = { // Vornamen | Nachnamen
 de:'Jonas Lukas Finn Leon Paul Ben Elias Noah Felix Tim Jan Nico Luca Moritz Max Tom Erik Jannik Julian Marvin Kevin Dennis Florian Simon Malte Ole Hannes Lennart Mats Till Niklas Fabian Tobias|Brandt Hoffmann Krüger Wagner Becker Schulz Meyer Fischer Weber Lange Vogel Hartmann Kuhn Arnold Lorenz Ziegler Otto Busch Seidel Brinkmann Wessels Janssen Ahrens Harms Gerdes Bruns Kramer Böhm Winkler Pohl Engel Sommer Haas Peters Jacobs Albers Heinen Berger Frank Graf Roth Schuster Gruber Huber Steiner',
 nl:'Daan Sem Joris Ruben Stijn Bram|Bakker Visser Smit Meijer Mulder Dekker', da:'Mads Rasmus Kasper Mikkel|Nielsen Jensen Pedersen Andersen Larsen',
 pl:'Kacper Jakub Mateusz Bartosz|Kowalski Nowak Wiśniewski Zieliński Wójcik', hr:'Luka Ivan Marko Josip|Horvat Kovačić Babić Marić Jurić',
 sr:'Nikola Stefan Miloš Andrej|Petrović Jovanović Nikolić Marković', tr:'Emre Can Deniz Mehmet Burak Arda|Yılmaz Demir Kaya Şahin Çelik Aydın',
 fr:'Hugo Théo Lucas Mathis Yanis|Moreau Dubois Laurent Lefèvre Girard Fontaine', wa:'Ousmane Moussa Ibrahima Cheikh Seydou|Diallo Ndiaye Sarr Koné Traoré Diop',
 pt:'Rafael Diego Pedro Thiago Gabriel João|Santos Silva Oliveira Costa Ferreira Almeida', es:'Pablo Sergio Mateo Álvaro Nicolás|García Fernández López Romero Ruiz Herrera',
 en:'Harry Jack Callum Ryan|Walker Clarke Hughes Turner Cooper', ga:'Kofi Kwame Samuel Emmanuel|Mensah Boateng Owusu Asante',
 ja:'Takumi Yuto Haruto Ren|Tanaka Sato Suzuki Nakamura', ko:'Min-jun Ji-ho Seo-jun|Kim Lee Park Choi'};
const CHARAKTER = { // Gewicht, Wirkung auf die Eingespieltheit im Mannschaftsteil, Erklärung
 'Führungsspieler':[10, 6,'Hält seinen Mannschaftsteil zusammen.'],
 'Teamplayer':[20, 3,'Fügt sich leicht ein.'],
 'Ruhig':[32, 0,'Unauffällig, verliert erst nach fünf Spielen auf der Bank die Geduld.'],
 'Ehrgeizig':[16, 0,'Entwickelt sich schneller.'],
 'Launisch':[11,-2,'Starke Formschwankungen.'],
 'Egoist':[11,-6,'Trifft gern selbst, stört aber das Zusammenspiel.']};
const FUSS = [['rechts',68],['links',24],['beidfüßig',8]];
const STIL_FORMATION = [['4-4-2',30],['4-3-3',22],['3-5-2',12],['4-5-1',14],['5-3-2',10],['3-4-3',12]];

const TEXTE = { // Reportertexte für den Liveticker: {P} Spieler, {T} Verein, {S} Spielstand
 tor:['TOR! {P} schiebt eiskalt ein, {S}.','Und drin ist das Ding! {P} trifft zum {S}.','Was für ein Schuss! {P} hämmert den Ball in den Winkel, {S}.','{P} steht goldrichtig und köpft ein, {S}!','Abstauber! {P} reagiert am schnellsten, {S}.','Traumkombination über drei Stationen, {P} vollendet zum {S}.','{P} lässt den Keeper ins Leere laufen und schiebt ein, {S}.'],
 chance:['{P} zieht aus 18 Metern ab, knapp drüber!','{P} scheitert am glänzend reagierenden Torwart.','Pfosten! {P} hat den Treffer auf dem Fuß.','{P} köpft nach einer Ecke knapp vorbei.','Im letzten Moment geblockt, {P} schlägt die Hände über dem Kopf zusammen.','{P} taucht frei vor dem Tor auf, vergibt aber kläglich.','Freistoß {P}: Der Ball streicht um Zentimeter am Pfosten vorbei.','{P} mit dem Volley, der Torwart lenkt ihn über die Latte.'],
 szene:['{T} lässt den Ball geduldig durch die eigenen Reihen laufen.','{P} gewinnt einen wichtigen Zweikampf im Mittelfeld.','Ecke für {T}, doch die Abwehr klärt souverän.','Die Fans von {T} peitschen ihre Mannschaft nach vorn.','{P} mit einem feinen Pass in die Tiefe, aber da war ein Bein dazwischen.','Hektik im Strafraum, am Ende landet der Ball im Aus.','{T} presst hoch und erzwingt einen Ballverlust.','{P} versucht es mit einem Dribbling, bleibt aber hängen.','Ruhige Phase, beide Teams belauern sich.','{P} holt einen Freistoß in guter Position heraus.','Flanke von {P}, zu weit für alle.','{T} kontert schnell, doch der letzte Pass kommt nicht an.','{P} reklamiert lautstark, der Schiedsrichter winkt ab.','Schöner Spielzug von {T}, aber im Abschluss fehlt die Präzision.'],
 trocken:['{P} schlägt den Diagonalball über vierzig Meter. Gesucht war jemand auf zwanzig.','Der Ball liegt auf dem Tribünendach. Der Ersatzball sieht seine Chance gekommen.','{P} bindet sich in aller Ruhe den Schuh. Dann den anderen.','{P} diskutiert mit dem Linienrichter. Der hat die Fahne, {P} hat nur Argumente.','Einwurf für {T}. Drei Spieler zeigen, wohin, jeder woandershin.','{P} grätscht und trifft den Ball, den Rasen und ein Mikrofon am Spielfeldrand.','Eine Taube landet im Strafraum. Sie steht im Abseits.','{P} täuscht links an, dann rechts, dann noch einmal links. Der Ball ist da schon weg.','Die Freistoßvariante von {T} hat vier Beteiligte. Drei wussten davon.','{P} fordert den Ball mit beiden Armen. Er bekommt ihn, damit hatte er nicht gerechnet.'],
 standard:{ // nach Ecke oder Freistoß, {Q} ist der Schütze. Die Reihenfolge von chance und szene gehört zu STD_AUSGANG in js/spielfeld.js
  tor:{ecke:['TOR nach einer Ecke! {Q} bringt den Ball scharf herein, {P} köpft zum {S} ein.','Ecke {Q}, Kopfball {P}, drin! {S}.','{Q} zirkelt die Ecke auf den zweiten Pfosten, dort steht {P} völlig frei. {S}!','Gewühl nach der Ecke von {Q}, {P} stochert den Ball über die Linie, {S}.'],
   frei:['Freistoß {P}, über die Mauer, in den Winkel! {S}.','TOR! {P} schlenzt den Freistoß um die Mauer herum ins Netz, {S}.','{P} legt sich den Ball zurecht, drei Schritte Anlauf, {S}! Die Mauer dreht sich um und schaut nach.']},
  chance:{ecke:['Ecke {Q}, {P} köpft knapp vorbei.','Ecke {Q}, {P} mit dem Kopf, der Torwart kratzt den Ball von der Linie.','Ecke {Q}, Kopfball {P}, Pfosten!','Ecke {Q}, {P} kommt zum Abschluss, ein Abwehrbein ist dazwischen.'],
   frei:['Freistoß {P}: Der Ball streicht um Zentimeter am Pfosten vorbei.','Freistoß {P}, der Torwart fliegt und lenkt den Ball zur Seite.','Freistoß {P} an den Pfosten! Die Mauer atmet hörbar aus.','Freistoß {P}, über die Mauer und auch über das Tor.']},
  szene:{ecke:['{Q} bringt die Ecke für {T}, doch die Abwehr köpft den Ball heraus.','Ecke {Q} für {T}, der Torwart pflückt den Ball herunter.','Ecke {Q} für {T}, zu weit für alle. Auch für die Kurve dahinter knapp.']}}};

const TRAININGSTEXT = { // Ein Satz je Trainingstag
 erholung:['Lockeres Auslaufen, danach Massage und Eisbad.','Radfahren und Dehnen, mehr steht heute nicht an.','Heute wird vor allem gelegen. Die Mannschaft macht das vorbildlich.','Kurze Runde um den Platz, dann gehört der Tag den Physiotherapeuten.'],
 spielform:['Elf gegen elf auf dem ganzen Platz, die Laufwege sitzen immer besser.','Die Elf übt den Spielaufbau, bis jeder Pass passt.','Kleines Feld, große Lautstärke. Es geht zur Sache.','Alt gegen Jung im Trainingsspiel. Über das Ergebnis gibt es zwei Versionen.'],
 athletik:['Bergläufe und Medizinbälle. Heute wird geschwitzt.','Intervalle bis zum Umfallen, danach noch Kraftraum.','Sprints, Sprünge, Stabilität. Morgen gibt es Muskelkater.','Treppenläufe auf der Tribüne. Jetzt kennt jeder die Zahl der Stufen, nämlich zu viele.'],
 spezial:['Kleine Gruppen, viele Wiederholungen, jeder arbeitet an seinen Stärken.','Extraschicht mit dem Trainerteam, geübt wird bis ins Detail.','Übungen im Viertelstundentakt, die Fortschritte sind zu sehen.','Heute wird gefeilt. Manche nehmen die feine Feile, andere die grobe.'],
 angriff:['Flanke, Kopfball, Flanke, Kopfball. Der Zaun hinter dem Tor hat die meisten Bälle gehalten.','Abschlüsse aus allen Lagen. Aus einigen Lagen besser nicht.','Zwei Stürmer gegen einen Verteidiger. Der Verteidiger bittet um Nachbesserung der Regeln.'],
 abwehr:['Die Viererkette verschiebt nach links, nach rechts und einmal versehentlich in die Werbebande.','Zweikämpfe eins gegen eins. Das Gras hat verloren.','Abstände halten, Räume schließen. Am Ende kommt nicht einmal der Trainer durch.'],
 standards:['Ecken von links, Ecken von rechts. Der Rasen an der Eckfahne gibt auf.','Freistoßvarianten. Bei der vierten laufen drei Mann los und keiner schießt.','Die Mauer übt Hochspringen, die Schützen üben Drüberschießen.'],
 video:['Zwei Stunden Gegner in Zeitlupe. Danach reden alle etwas langsamer.','Der Beamer streikt, dann läuft das Band rückwärts. Der Gegner sieht so harmloser aus.','Pfeile, Kreise, rote Zonen. In der letzten Reihe schläft nur einer.'],
 stabil:['Balancieren auf einem Bein. Gestandene Profis fallen um wie Kegel.','Unterarmstütz, bis der Physiotherapeut mit dem Zeitunglesen fertig ist.','Gummibänder und Gleichgewicht. Es sieht albern aus und hilft trotzdem.'],
 frei:['Der Platz bleibt leer, die Mannschaft hat frei.','Freier Tag. Einige sind beim Angeln gesehen worden.','Kein Training heute, die Köpfe werden frei.','Frei. In der Kabine tropft ein Wasserhahn, sonst passiert nichts.'],
 jugendtag:['Kein Training heute. Die Profis schreiben Autogramme und bauen Hütchen auf.','Die Profis dürfen heute nur zuschauen und Bälle aufpumpen.','Statt Training: Jugendtag. Der Torwart hält auf Wunsch auch daneben.'],
 pokal:['Pokalabend. Nach dem Duschen gab es Nudeln, danach die Rückfahrt durch die Nacht.','Flutlicht, Pokal, müde Beine. Am Samstag geht es schon weiter.','Mittwochabend im Pokal. Der Physiotherapeut macht Überstunden.']};
const ZUSATZTEXT = { // Ein Satz je Zusatzeinheit am Nachmittag oder Abend
 erholung:['Danach Massage und Beine hoch.','Den Rest des Tages übernimmt das Eisbad.'],
 spielform:['Am Nachmittag wird noch einmal elf gegen elf gespielt.','Die zweite Halbzeit des Trainingsspiels gibt es nach dem Mittagessen.'],
 angriff:['Nachmittags kommt das Tor dran, Ball für Ball.','Danach schießen die Stürmer, bis es dämmert.'],
 abwehr:['Nachmittags übt die Kette das Verschieben.','Danach bleiben alle da, bis hinten nichts mehr offen ist.'],
 standards:['Zum Ausklang noch dreißig Ecken.','Danach Freistöße, wer trifft, darf duschen.'],
 athletik:['Und dann ruft noch der Kraftraum.','Nach der Mittagsruhe warten die Hügel.'],
 video:['Hinterher läuft der Gegner auf der Leinwand.','Danach Videoraum, das Licht geht aus, die Augen bleiben offen.'],
 stabil:['Zum Schluss Gymnastik auf wackligen Matten.','Danach noch Gummibänder und Gleichgewicht.'],
 team:['Abends wird gekegelt. Der Zeugwart gewinnt.','Abends gibt es Kartoffelsalat und eine lange Partie Karten.','Abends singt die Mannschaft. Die Nachbarn haben Verständnis, noch.']};
const KULISSE = [ // Ein Satz unter dem Stadionbild nach dem Spiel, von ausverkauft bis leer
 ['Ausverkauft. Selbst der Zeugwart musste stehen.','Kein Platz mehr frei, die Bratwurst war zur Pause weg.','Volles Haus. Wer zu spät kam, sah nur Hinterköpfe.'],
 ['Gut gefüllt, die Schlange am Bierstand war länger als die Abwehrkette.','Prächtige Kulisse, nur im Gästeblock war noch Platz für die Jacken.','Fast voll. Der Stadionsprecher hat sich gleich zweimal verzählt.'],
 ['Ordentlicher Besuch, jeder hatte einen Platz für die Tasche.','Solide Kulisse. Die Ordner kannten am Ende die meisten beim Namen.','Auf den Rängen war Luft, an der Wurstbude nicht.'],
 ['Viel Beinfreiheit auf den Rängen. Die Spieler hörten jeden Zwischenruf.','Übersichtliche Kulisse, die Begrüßung per Handschlag wäre möglich gewesen.','So leer, dass der Maulwurf ungestört arbeiten konnte.']];
const SZENENTEXT = { // Unterzeile der kurzen Szenen im Spiel: {P} Spieler
 jubel:['Der Trainer hüpft. Der Physiotherapeut macht sich Notizen.','Genau so stand es auf der Taktiktafel. Sagt er jedenfalls.','Die Ersatzbank steht, der Kaffee liegt.','{P} wird unter Mitspielern begraben und lächelt trotzdem.','Der vierte Offizielle bittet um Haltung. Vergeblich.'],
 entsetzen:['Der Trainer will es nicht sehen. Dann doch.','Darüber wird am Montag gesprochen. Länger.','Auf der Bank betrachtet man plötzlich den Rasen.','Die Videoanalyse bekommt neues Material.','Der Trainer zählt leise bis zehn und kommt bis drei.'],
 elferweg:['Vom Punkt kann es jeder. Vom Sofa aus.','Der Ball fliegt noch.','Elfmetertraining, Montag, acht Uhr.'],
 elferhalten:['Der Torwart verlangt eine Gehaltserhöhung.','Das wäre erledigt. Bitte weiterspielen.'],
 aberkannt:['Der Trainer hat dazu eine Meinung. Sie ist nicht druckreif.','Gejubelt ist gejubelt, zählen tut es nicht.'],
 glueck:['Durchatmen. Der Trainer bedankt sich beim Himmel.','Noch einmal davongekommen.'],
 gelb:['Der Schiedsrichter genießt den Moment.','{P} hat nur den Ball gespielt. Fast.','Eine Karte, vorgetragen wie ein Gedicht.','{P} zeigt auf den Ball. Der Ball schweigt.','Der Schiri notiert in Schönschrift.'],
 rot:['{P} darf als Erster unter die Dusche.','Das Wasser ist noch heiß, immerhin.','{P} kennt den Weg.']};
// Diagnosen nach Ausfallzeit in Spielen: Schlüssel ist die kürzeste Dauer, für die sie passen
const VERLETZUNG = {1:['Pferdekuss','Knöchelprellung','Rippenprellung','Wadenverhärtung'], 2:['Oberschenkelzerrung','Kapselverletzung','Leistenzerrung'], 3:['Bänderdehnung','Adduktorenzerrung','Wadenzerrung'],
  4:['Muskelfaserriss','Knochenödem'], 6:['Außenbandriss','Muskelbündelriss'], 9:['Mittelfußbruch','Innenbandriss'], 14:['Syndesmoseriss','Meniskusriss'], 22:['Kreuzbandriss']};
