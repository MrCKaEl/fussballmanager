// ================= Stadtkunde für das Gegnerporträt: Ort und ein Satz dazu, ohne Oberfläche =================
// Zeile: Ort|weitere Schreibweisen im Vereinsnamen, mit Komma|Satz. Gesucht wird der längste Eintrag, der als ganzes Wort im Vereinsnamen steht (ortVon).
// Nur Städtenamen und Tatsachen, keine Vereinsnamen. Fehlt ein Ort, lässt das Porträt die Zeile weg. Die ausgedachten Orte stehen am Ende.
const ORTSKUNDE = `
München||Das Rathaus-Glockenspiel hat mehr Zuschauer als manches Zweitligaspiel.
Dortmund||Früher Kohle, Stahl und Bier. Geblieben ist das goldene U auf dem Brauereiturm.
Leverkusen||Hier wurde aus einem Farbenwerk eine Stadt, und nachts leuchtet ein Kreuz über allem.
Leipzig||Johann Sebastian Bach war hier 27 Jahre lang Thomaskantor. Auch er hatte Ärger mit dem Vorstand.
Frankfurt||Hochhäuser, Börse und Apfelwein, der nur beim ersten Glas sauer ist.
Stuttgart|Stuttgarter|Im Kessel ist Parken eine Sportart und die Kehrwoche ein Pflichtspiel.
Freiburg||Durch die Altstadt laufen kleine Bäche. Wer hineintritt, heiratet der Sage nach hier.
Bremen||Vier Tiere wollten hierher, um Musik zu machen, und kamen nie an.
Wolfsburg||Aus dem Autowerk kommen auch Würste, und zwar seit Jahrzehnten mehr als Autos.
Mönchengladbach|M'gladbach,Gladbach|Die einzige Stadt des Landes mit zwei Hauptbahnhöfen. Bitte beim richtigen aussteigen.
Hamburg|Hamburger,St. Pauli|Mehr Brücken als Venedig, und das Wetter gilt als Charakterfrage.
Sinsheim|Hoffenheim|Auf dem Dach des Technikmuseums stehen eine Concorde und eine Tupolew.
Mainz||Hier erfand Gutenberg den Buchdruck. Die erste schlechte Kritik folgte bald.
Köln||Am Dom wurde mit langer Pause 632 Jahre gebaut. Geduld ist also vorhanden.
Berlin|Altglienicke|Drei Opernhäuser, zwei Zoos und immer irgendwo Schienenersatzverkehr.
Augsburg||In der Fuggerei kostet die Jahresmiete seit 1521 einen Rheinischen Gulden, heute 88 Cent.
Heidenheim||Schloss Hellenstein blickt von oben auf die Stadt, das Stadion auch.
Nürnberg||Lebkuchen, Bratwürste im Dreierpack und eine Burg mit einem sehr tiefen Brunnen.
Hannover||Vom Rathaus fährt ein Aufzug schräg in die Kuppel.
Gelsenkirchen|Schalke|Früher die Stadt der tausend Feuer. Den Regen gibt es noch.
Düsseldorf||Die längste Theke der Welt. Die Spieler übernachten bitte außerhalb.
Dresden||Die Frauenkirche steht wieder, die Eierschecke war nie weg.
Kaiserslautern||Barbarossa baute hier eine Pfalz. Der Weg zum Stadion geht steil bergauf.
Karlsruhe|Karlsruher|Die Straßen laufen wie ein Fächer auf das Schloss zu. Das Urteil spricht hier das Verfassungsgericht.
Bielefeld||Die Stadt gibt es wirklich, sie hat sogar einen Preis für den Gegenbeweis ausgelobt.
Rostock||Backstein, Ostsee und Wind, der im Stadion gern mitspielt.
Braunschweig||Der Löwe auf dem Burgplatz steht dort seit dem 12. Jahrhundert und hat noch nie gewechselt.
Bochum||Die Stadt hat ein eigenes Lied. Ihr werdet es hören.
Magdeburg||Hier zogen 1657 sechzehn Pferde an zwei leergepumpten Halbkugeln und verloren.
Aachen||Karl der Große badete hier gern. Die Quellen sind heiß und riechen nach Ei.
Essen||Die Zeche Zollverein ist Weltkulturerbe, die Currywurst wartet noch.
Duisburg||Der größte Binnenhafen der Welt. Der Mannschaftsbus parkt trotzdem an Land.
Mannheim||Die Innenstadt hat Quadrate statt Straßennamen. Treffpunkt ist dann wohl Q7.
Münster||Mehr Fahrräder als Einwohner. Der Bus hat hier keine Vorfahrt, nirgends.
Regensburg||Die Steinerne Brücke hält seit fast 900 Jahren, die Wurstküche daneben fast so lange.
Ulm||Der höchste Kirchturm aus alter Zeit, 768 Stufen. Das wäre auch eine Trainingseinheit.
Osnabrück||Hier wurde 1648 der Westfälische Frieden mitverhandelt. Für die Zweikämpfe gilt er nicht.
Halle|Hallescher|Händel kam hier zur Welt, das Salz war schon da.
Lübeck||Sieben Türme, ein Tor, das schief steht, und sehr viel Marzipan.
Kiel||Im Juni segelt hier die halbe Welt. Den Rest des Jahres übt der Wind.
Paderborn||Die Pader ist der kürzeste Fluss des Landes, vier Kilometer. Lange Wege mag man hier nicht.
Darmstadt||Ein chemisches Element ist nach der Stadt benannt. Es zerfällt sehr schnell.
Fürth|Fürther|Die erste deutsche Eisenbahn fuhr 1835 von Nürnberg hierher. Seitdem kennen die Nachbarn leider den Weg.
Spiesen-Elversberg|Elversberg|Gut 12.000 Einwohner. Wer hier falsch abbiegt, ist schon wieder draußen.
Wiesbaden||Heiße Quellen, ein Spielcasino und Dostojewski, der dort verlor.
Saarbrücken||Frankreich ist mit der Straßenbahn zu erreichen, Schwenker grillt man auf beiden Seiten.
Ingolstadt||Hier ließ Mary Shelley ihren Doktor Frankenstein studieren.
Aue|Erzgebirge|Im Erzgebirge haben Nussknacker mehr Biss als mancher Innenverteidiger.
Cottbus||Straßennamen stehen hier auf Deutsch und Sorbisch, Fürst Pückler liegt im Park unter einer Pyramide.
Verl||Etwa 25.000 Einwohner, viele Küchenhersteller. Abgekocht wird man hier ordnungsgemäß.
Offenbach||Lederstadt am Main. Den Namen der Nachbarstadt lässt man in Gesprächen besser weg.
Bocholt||Nah an den Niederlanden, weshalb hier fast alle mit dem Rad zum Spiel kommen.
Schweinfurt||Hier wurde die Kugelschleifmaschine erfunden. Rund läuft es seither meistens.
Oberhausen||Ein alter Gasbehälter ist heute Ausstellungshalle, 117 Meter hoch.
Homburg||Unter der Schlossruine liegen große Höhlen aus Buntsandstein. Bälle findet man dort nicht wieder.
Greifswald|Greifswalder|Caspar David Friedrich wurde hier geboren. Nebel gilt seither als Kunst.
Erfurt||Auf der Krämerbrücke wohnen Leute. Die Miete schließt den Fluss mit ein.
Sandhausen||Rund 15.000 Einwohner und viel Spargelboden. Der Rasen wächst besser als anderswo.
Würzburg|Würzburger|Residenz, Festung und Wein in Flaschen, die nicht rollen.
Trier||Die Porta Nigra steht seit der Römerzeit. Eine Abwehr, von der man lernen kann.
Meppen||Emsland, flach bis zum Horizont. Den Gegner sieht man am Vortag kommen.
Kassel||Alle fünf Jahre kommt die Kunst der Welt, sonst schaut Herkules allein ins Tal.
Gütersloh||Hier entstehen Waschmaschinen. Die Trikots werden also sauber.
Jena||Linsen, Mikroskope und ein Planetarium. Knappe Abseitsentscheidungen sieht hier jeder.
Bayreuth||Hier dauern Vorstellungen gern sechs Stunden. Die Verlängerung schreckt niemanden.
Chemnitz|Chemnitzer|Der Karl-Marx-Kopf ist über sieben Meter hoch und schaut sehr streng.
Oldenburg||Kohltourhauptstadt mit eigener Grünkohl-Akademie. Auswärtsfans sollten Zeit mitbringen.
Siegen||Rubens wurde hier geboren. Im Ortsnamen steckt bereits die Zielvorgabe.
Zwickau||Robert Schumann und der Trabant stammen von hier. Beide hatten ihren eigenen Klang.
Burghausen||Die längste Burg der Welt, gut einen Kilometer. Sie steht auch noch günstig.
Emden||Otto hat hier ein eigenes Museum. Vor dem Anpfiff gibt es Tee, drei Tassen sind Ostfriesenrecht.
Wuppertal|Wuppertaler|Die Bahn hängt. 1950 sprang ein Elefant heraus und blieb fast unverletzt.
Memmingen||Hier wurden 1525 die Zwölf Artikel der Bauern verfasst. Über Forderungen weiß man Bescheid.
Aschaffenburg||Das bayerische Nizza, sagt man in Aschaffenburg.
Norderstedt||Entstand 1970 aus vier Gemeinden zweier Kreise. Eingespielt ist man inzwischen.
Manchester||Von 1830 an fuhr hier eine der ersten Eisenbahnen für Fahrgäste. Bei der Eröffnung regnete es.
Liverpool|Everton|Vier junge Männer von hier spielten erst auswärts in Hamburg und wurden dann berühmt.
London|Chelsea,Tottenham,West Ham,Millwall,Fulham,Brentford,Wimbledon,Charlton,Barnet,Bromley,Leyton|Neun Millionen Menschen und an jedem Spieltag eine gesperrte U-Bahn-Linie.
Birmingham|Aston|Mehr Kanalkilometer als Venedig, sagen sie hier. Ungefragt.
Newcastle||Sieben Brücken über den Tyne, und Jacken gelten auch im Januar als Schwäche.
Brighton||Kiesstrand, Seebrücke und Möwen, die Fish and Chips aus der Luft holen.
Nottingham||Robin Hood nahm es hier von den Reichen. Der Sheriff heißt noch immer so.
Sheffield||Das Besteck in eurer Kantine könnte von hier sein. Der älteste Fußballklub der Welt ist es auch.
Southampton||Die Titanic legte hier ab. Der Busfahrer möchte das nicht vertiefen.
Leeds||Früher Wolle, heute Banken. Der Yorkshire Pudding blieb derselbe.
Bristol||Eine Hängebrücke von 1864 und mehrere Hügel, die in keinem Reiseplan stehen.
Leicester||Unter einem Parkplatz fand man 2012 König Richard III. Seither gräbt man vorsichtiger.
Stoke|Stoke-on-Trent|Teller und Tassen kommen von hier. Es wird umgedreht und auf den Stempel geschaut.
Bradford||Weltkulturerbe Baumwollspinnerei und die Curry-Hauptstadt des Landes. Bitte nach dem Spiel.
Hull||Hier gab es cremefarbene Telefonzellen, weil die Stadt ihr eigenes Netz hatte.
Luton||Die Stadt der Hutmacher. Einen Hattrick nimmt man hier wörtlich.
Grimsby||Fischereihafen. Manche Fans bringen aufblasbare Schellfische mit.
Norwich||Senf und eine Kathedrale. Bis ins 20. Jahrhundert, heißt es, ein Pub für jeden Tag des Jahres.
Kent||Der Garten Englands: Hopfen, Äpfel und weiße Klippen.
Burnley||Eine Webereistadt in den Hügeln. Der Wind kommt von allen vier Tribünen.
Bolton||Hier erfand Samuel Crompton 1779 eine Spinnmaschine. Patent hatte er keines, Pech auch.
Shrewsbury||Charles Darwin wurde hier geboren. Vom Überleben des Stärkeren hält man im Pokal wenig.
Coventry||Lady Godiva ritt der Sage nach unbekleidet durch die Stadt. Aus Protest gegen Steuern.
Reading||Hier saß Oscar Wilde im Gefängnis. Die Auswärtskabine ist angeblich größer.
Barnsley||Bergbaustadt in Yorkshire. Das Kotelett hier heißt wie die Stadt und füllt einen Teller allein.
Huddersfield||Hier wurde 1895 die Rugby League gegründet. Man geht also gern in den Körper.
Plymouth||Francis Drake soll hier noch eine Partie Bowls beendet haben, ehe er gegen die Armada auslief.
Portsmouth||Charles Dickens kam hier zur Welt, Nelsons Flaggschiff liegt noch im Dock.
Stockport||Ein Eisenbahnviadukt aus elf Millionen Ziegeln und das Hutmuseum des Landes.
Sunderland||An der Mündung des Wear wurden einst mehr Schiffe gebaut als irgendwo sonst im Land.
Telford||Benannt nach einem Brückenbauer. Die erste Eisenbrücke der Welt steht um die Ecke.
Derby||Die Stadt heißt so. Der Begriff kommt vom Pferderennen eines Earls gleichen Namens.
Oxford||Hier sind selbst die Balljungen belesen.
Cardiff||Die Hauptstadt von Wales. Gesungen wird mehrstimmig.
Chatham||Auf der alten Werft werden noch immer Schiffstaue geschlagen, in einer 400 Meter langen Halle.
Rotherham||Stahl von hier steckt in vielen Brücken. Und in manchem Schienbein.
Peterborough||Rundherum trockengelegtes Moor, völlig flach. Ecken gelten als Erhebung.
Doncaster||Seit 1776 läuft hier das älteste der klassischen Pferderennen.
Blackpool||Ein Turm wie in Paris, nur kleiner und mit Ballsaal.
Wigan||Der Pier im Binnenland ist ein alter Witz, über den George Orwell ein Buch schrieb.
Birkenhead|Tranmere|Über den Mersey fährt eine Fähre, zu der es ein Lied gibt.
Swindon||Fünf kleine Kreisverkehre rund um einen großen. Der Bus fährt früh los.
Burton||Burton brachte mit seinem harten Wasser das helle Ale groß heraus. Die Luft riecht nach Malz.
Walsall||Die Stadt der Sattler. Fest im Sattel sitzt trotzdem nicht jeder Trainer.
Exeter||Unter der Altstadt laufen mittelalterliche Wassergänge. Man kann sie besichtigen, gebückt.
Crewe||Ein Knotenpunkt der Bahn. Umgestiegen ist hier jeder schon einmal.
Mansfield||Am Rand des Sherwood Forest. Das Geld der Reichen ist längst verteilt.
Morecambe||Bei Ebbe verschwindet das Meer bis zum Horizont. Es kommt schneller zurück, als man denkt.
Bournemouth||Elf Kilometer Sandstrand. Die Mannschaft hat trotzdem Straßenschuhe dabei.
Wolverhampton||Wölfe gibt es keine mehr. Die Stadt hat den Namen von einer Dame namens Wulfrun.
Middlesbrough||Eine Schwebefähre über den Tees und die Parmo, ein Schnitzel mit sehr viel Käse.
Ipswich||Eine der ältesten Städte des Landes, schon die Angelsachsen töpferten hier.
Watford||Für viele Londoner beginnt hier der Norden, und zwar der ganze.
Swansea||Der Dichter Dylan Thomas nannte sie eine hässliche, liebliche Stadt.
Blackburn||In einem Lied der Beatles kommen 4000 Löcher in der Straße von Blackburn vor. Der Bus fährt Schritt.
Preston||Hier eröffnete Großbritanniens erste Autobahn. Seitdem gibt es dort Stau.
Wrexham||Nordwales, Bergbau und eine der ersten Lagerbierbrauereien des Landes.
Lincoln||Die Kathedrale war lange das höchste Bauwerk der Welt. Der Weg hinauf heißt Steep Hill, zu Recht.
Milton Keynes||Eine Stadt vom Reißbrett mit Betonkühen und über hundert Kreisverkehren.
Cambridge||Hier wurden 1848 frühe Fußballregeln aufgeschrieben. Diskutiert wird seitdem.
Northampton||Schuhmacherstadt. Bitte trotzdem eigene Stollen mitbringen.
Colchester||Die erste römische Hauptstadt Britanniens. Boudicca brannte sie nieder.
Cheltenham||Kurort mit Pferderennen im März. Auf den Außenseiter wetten hier viele.
Madrid||Der Marktplatz heißt Tor der Sonne, Abendessen gibt es ab zehn.
Barcelona||An der Sagrada Família wird seit 1882 gebaut. Verlängerung ist man hier gewohnt.
Valencia||Die Heimat der Paella. Wer Chorizo hineintut, bekommt Hausverbot.
Sevilla||Im Sommer über 40 Grad, an den Straßen Orangenbäume. Die Früchte sind bitter.
Bilbao||Ein Museum aus Titan hat die Hafenstadt weltberühmt gemacht.
San Sebastián||Eine Bucht wie eine Muschel und mehr Sternelokale, als der Spesensatz erlaubt.
Villarreal||Rund 50.000 Einwohner, die meisten arbeiten mit Fliesen.
Córdoba||Eine Moschee mit einer Kathedrale mittendrin. Raumaufteilung kann man hier studieren.
Vigo||Der größte Fischereihafen Europas. Die Muscheln wachsen auf Flößen in der Bucht.
Málaga||Picassos Geburtsstadt mit rund 300 Sonnentagen im Jahr.
Pamplona||Im Juli laufen hier Stiere durch die Gassen. Schnelle Außen sind also vorhanden.
Palma|Mallorca|Die Insel kennt ihr. Die Mannschaft bitte nicht von der Schinkenstraße abholen.
Saragossa|Zaragoza|Zwei Kathedralen am Ebro und ein Wind, der einen eigenen Namen hat: Cierzo.
Teneriffa|Tenerife|Der Teide ist mit 3715 Metern Spaniens höchster Berg. Er schläft nur.
Logroño||Die Tapasgasse hat über fünfzig Lokale. Der Rioja kommt von nebenan.
La Mancha||Ein Ritter hielt hier Windmühlen für Riesen. Man unterschätze also niemanden.
Cádiz||Eine der ältesten Städte Westeuropas, gegründet von den Phöniziern. Karneval können sie auch.
Segovia||Das Aquädukt der Römer steht ohne Mörtel. Eine Abwehrreihe mit 166 Bögen.
Las Palmas||Gran Canaria: Trainingslagerwetter, das ganze Jahr.
Elche||Rund 200.000 Palmen wachsen mitten in der Stadt.
Gijón||Apfelwein wird hier aus Kopfhöhe eingeschenkt. Die Hälfte landet im Glas.
Almería||In der Wüste nebenan drehte Sergio Leone seine Western. Duelle also ab zwölf Uhr mittags.
Salamanca||Eine der ältesten Universitäten der Welt. In der Fassade sucht jeder einen Frosch.
Oviedo||Woody Allen hat hier ein Denkmal. Die Brille wurde oft gestohlen.
La Coruña|Coruña|Der Herkulesturm ist der älteste Leuchtturm der Welt, der noch arbeitet.
Huelva||Von hier in der Nähe brach Kolumbus auf. Er lag beim Ziel deutlich daneben.
Burgos||Die Heimat des Cid und einer Blutwurst mit Reis.
Granada||Die Alhambra ist auf Wochen ausgebucht. Ein Pokalspiel bekommt man schneller.
Jaén||Rund um die Stadt stehen 60 Millionen Olivenbäume.
Valladolid||Hier heirateten 1469 Isabella und Ferdinand. Kolumbus starb hier auch.
Huesca||Am Fuß der Pyrenäen. Für den Heimweg gilt Schneekettenpflicht, theoretisch.
Mérida||Das römische Theater wird noch bespielt, mit Originalbestuhlung.
Santander||Fährhafen, Sardinen und eine Halbinsel mit Königsschloss.
Talavera||Bunte Keramik an jeder Wand. Fernschüsse bitte mit Bedacht.
Castellón||Orangen, Fliesen und im März ein Fest zu Ehren der ersten Siedler.
Murcia||Spaniens Gemüsegarten. Die Zitronen in eurer Halbzeitschale sind vermutlich von hier.
Cartagena||Ein Naturhafen, gegründet von Hannibals Schwager.
Alicante||Die Promenade hat ein Wellenmuster aus 6,6 Millionen Steinchen.
Linares||Alte Bleiminen und ein Schachturnier von Weltruf. Abwarten können sie.
Badajoz||Grenzstadt zu Portugal mit der größten maurischen Festung Europas.
Albacete||Hier werden Taschenmesser gefertigt. Bitte nicht ins Handgepäck.
Marbella||Yachten, Orangenplatz und Leute mit Sonnenbrille beim Abendspiel.
Tarragona||Das römische Amphitheater liegt direkt am Meer. Menschentürme bauen sie hier auch, neun Etagen hoch.
Lleida||Im Mai isst die ganze Stadt Schnecken. Tempofußball sieht anders aus.
Ponferrada|Ponferradina|Die Tempelritter hatten hier eine Burg am Jakobsweg.
Lugo||Die römische Stadtmauer ist komplett erhalten. Zwei Kilometer, kein Loch.
León|Leonesa|1800 Quadratmeter Kirchenfenster. Der Platzwart hält Abstand zum Ballnetz.
Getafe||Vor den Toren Madrids, mit einem der ältesten Flugplätze des Landes.
Girona||Die bunten Häuser am Fluss kennt jede Postkarte, die Altstadt jede Drachenserie.
Leganés||Südlich von Madrid. Die Einwohner heißen traditionell Gurkenbauern.
Eibar||27.000 Einwohner in einem engen Tal. Vom Balkon sieht man das halbe Spielfeld.
Andorra||Dieser Kleinstaat liegt komplett in den Bergen, mit zwei Staatsoberhäuptern.
Ceuta||Spanien, aber in Afrika. Zum Auswärtsspiel fährt eine Fähre.
Ibiza||Um die Uhrzeit, zu der eure Spieler aufstehen, gehen hier andere nach Hause.
Mailand|Milano|Mode, Dom und Risotto in Safrangelb. Der Zeugwart fühlt sich beobachtet.
Turin|Torino|In der alten Autofabrik gibt es eine Teststrecke auf dem Dach.
Neapel|Napoli|Hier wurde die Pizza erfunden. Der Vesuv schaut zu und raucht nicht mehr.
Rom|Roma|Die Spielstätte im Zentrum fasste 50.000 und ist seit 1500 Jahren sanierungsbedürftig.
Bergamo||Die Oberstadt liegt hinter sechs Kilometern venezianischer Mauer.
Florenz|Firenze|Hier spielt man seit dem Mittelalter Calcio Storico. Mit 27 Mann und ohne viel Regelwerk.
Bologna||Arkaden über 38 Kilometer und die älteste Universität Europas. Spaghetti Bolognese kennt hier keiner.
Genua|Genova|Kolumbus, Pesto und ein Leuchtturm von 1543.
Verona||Der berühmte Balkon wurde erst im 20. Jahrhundert angebaut.
Lecce||Barock aus so weichem Stein, dass die Fassaden aussehen wie geklöppelt.
Venedig|Venezia|Zum Stadion fährt ein Boot. Der Busfahrer hat frei.
Cagliari||Sardiniens Hauptstadt. In der Lagune stehen Flamingos, auf einem Bein, ohne Physiotherapeut.
Triest|Trieste|Kaffeestadt mit einem Wind namens Bora, bei dem Seile an den Gehwegen gespannt werden.
Palermo||Die Märkte sind laut, die Opern auch. Das Stadion passt dazu.
Cremona|Cremonese|Hier baute Stradivari seine Geigen. Vorn spielt man die erste davon.
Livorno||Eine Fischsuppe mit fünf Fischarten, so viele wie das c im Namen Cacciucco.
Catania||Der Ätna spuckt gelegentlich Asche auf den Rasen.
Parma||Schinken und Käse mit eigenem Prüfsiegel. Die Mannschaftsverpflegung ist gesichert.
Pescara||Strandstadt an der Adria. Der Rasen hat einen Sandanteil, sagen Kenner.
Udine|Udinese|Friaul: Schinken aus San Daniele und Grappa für danach.
Carrara||Michelangelo holte hier seinen Marmor. Steinharte Verteidiger haben Tradition.
Bari||In der Altstadt formen Frauen auf der Straße Öhrchennudeln. In der Basilika liegt der heilige Nikolaus.
Rimini||15 Kilometer Strand mit genau ausgerichteten Liegestühlen. Die Viererkette sitzt also.
Pavia||Eine gedeckte Brücke und früher hundert Geschlechtertürme. Jeder wollte den höheren.
Ancona||Die Stadt am Ellenbogen der Küste. Für Kopfballduelle ist das kein Hinweis.
Alberobello||Häuser mit Zipfelmützen aus Stein, über 1500 davon.
Agrigent|Agrigento|Griechische Tempel, 2500 Jahre alt. Einige Stützen stehen noch.
Siena||Zweimal im Jahr reiten sie ohne Sattel um den Marktplatz. Fair Play wird anders buchstabiert.
Pisa||Der Turm steht schief und ist damit berühmter als alle geraden.
Ravenna||Goldmosaike aus dem 6. Jahrhundert. Und Dantes Grab, das Florenz gern hätte.
Perugia||Schokolade, Jazz und Rolltreppen durch eine unterirdische Festung.
Vercelli||Reisfelder bis zum Horizont. Anfang des 20. Jahrhunderts war hier Italiens Fußballhauptstadt.
Como||Ein See wie aus dem Prospekt, bis ans Stadion heran.
Reggio Calabria||Am Stiefelspitz. An klaren Tagen scheint Sizilien in der Luft zu schweben.
Avellino||Weinberge und Haselnüsse im Hinterland von Neapel.
Ferrara||Eine Stadt der Radfahrer, mit Wassergraben ums Schloss.
Lecco||Der andere Arm des Comer Sees. Bitte nicht sagen, dass es der andere ist.
Modena||Balsamico, der zwölf Jahre reift. Talente dürfen das hier auch.
Cesena||Romagna: Fladenbrot, Hügel und eine der ältesten Bibliotheken der Welt.
Catanzaro||Zwischen zwei Meeren gelegen. Es weht aus beiden Richtungen.
Padua|Padova|Galilei unterrichtete hier. Und sie bewegt sich, gilt auch für die Abwehr.
Terni||Stahl und der höchste von Menschen gemachte Wasserfall Europas. Er läuft nach Fahrplan.
Messina||Die größte mechanische Turmuhr der Welt. Um zwölf brüllt ein Löwe.
Bassano||Eine Holzbrücke von Palladio und Grappa aus dem Haus daneben.
Empoli||Zwischen Florenz und Pisa. Glas kommt von hier, grünes vor allem.
Monza||Die Rennstrecke liegt im Park. Tempo ist Gewohnheit.
La Spezia|Spezia|Ein Kriegshafen am Golf der Dichter. Lord Byron schwamm hier quer hinüber.
Mantua|Mantova|Von drei Seiten umgeben Seen die Stadt. Der Pass in die Tiefe wird nass.
Benevento||Der Sage nach trafen sich hier die Hexen unter einem Walnussbaum.
Trapani||Salzmühlen und Thunfisch am westlichen Rand Siziliens.
Frosinone||Hügelstadt in der Ciociaria, benannt nach bäuerlichen Schuhen. Stollen gab es später.
Sassuolo||40.000 Einwohner und so viele Fliesen, dass sie für jede Kabine der Welt reichen.
Reggio Emilia|Reggiana|Hier wurde 1797 zum ersten Mal die grün-weiß-rote Trikolore gehisst.
Paris||Der Eiffelturm sollte nach zwanzig Jahren wieder weg. Verträge kann man eben verlängern.
Marseille||Bouillabaisse, der alte Hafen und eine Lautstärke, die man auf See hört.
Lyon||Durchgänge quer durch die Häuser, Traboules genannt. Pässe durch die Mitte liegen ihnen.
Lille||Im September verkauft die ganze Stadt Trödel und isst Muscheln. Die Schalen werden gestapelt.
Nizza|Nice|Die Promenade bezahlten einst die Engländer.
Monaco||Zwei Quadratkilometer. Der Mannschaftsbus parkt praktisch im Ausland.
Rennes||Fachwerk und eine Kneipenstraße, die im Volksmund Straße des Durstes heißt.
Lens||Die höchsten Abraumhalden Europas. Das Stadion hat mehr Plätze als die Stadt Einwohner.
Straßburg|Strasbourg|Störche, Münster und zwei Sprachen für dieselbe Schimpftirade.
Toulouse||Rosa Ziegel und Flugzeuge. Flanken landen hier punktgenau.
Nantes||Ein mechanischer Elefant läuft durch die Stadt, zwölf Meter hoch. Jules Verne hätte genickt.
Reims||Die Könige wurden hier gekrönt, angestoßen wurde unterirdisch.
Brest||An der Spitze der Bretagne. Regenjacke ist hier Teil der Tracht.
Bordeaux||Wein. Und ein Wasserspiegel auf dem Platz, zwei Zentimeter tief.
Dijon||Senf. Streicht man die Eule an der Kirche, hat man einen Wunsch frei.
Montpellier||Die älteste noch arbeitende medizinische Fakultät der Welt. Verletzte sind gut aufgehoben.
Saint-Malo||Eine Freibeuterstadt. Zwischen Ebbe und Flut liegen bis zu 13 Meter.
Calais||Von hier sieht man England. Bei gutem Wetter, also selten.
Nancy||Ein Platz mit goldenen Gittern und Bergamottebonbons.
Clermont-Ferrand|Clermont|Achtzig Vulkane vor der Tür und eine Reifenfabrik mitten in der Stadt.
Angers||Der längste Bildteppich der Welt zeigt die Apokalypse. Manche Halbzeit sieht ähnlich aus.
Le Havre||Beton vom Meister und Monets Sonnenaufgang, nach dem eine ganze Malerei heißt.
Nîmes||Eine Arena der Römer, die noch genutzt wird. Und der Stoff der Jeans: de Nîmes.
Saint-Étienne||Früher Fahrräder, Bänder und Kohle, heute Designhauptstadt.
Metz||Die Kathedrale hat so viele Fenster, dass man sie die Laterne Gottes nennt.
Amiens||Die größte gotische Kathedrale Frankreichs. Notre-Dame passt zweimal hinein.
Dieppe||Das älteste Seebad des Landes. Jakobsmuscheln gibt es an jeder Ecke.
Bayeux||Berühmt für einen Spielbericht von 1066, fast 70 Meter lang und gestickt.
Limoges||Porzellan. Die Tore sind hier aus Metall, zum Glück.
Auxerre||Fachwerk am Fluss und Chablis gleich nebenan.
Rouen||Monet malte die Kathedrale über dreißigmal. Er war mit der Beleuchtung nie zufrieden.
Bastia||Korsika. Die Anreise schwankt, die Stimmung nicht.
Avignon||Sieben Päpste wohnten hier. Die berühmte Brücke hört mitten im Fluss auf.
Besançon||Die Hauptstadt der französischen Uhren. Nachspielzeit wird hier sekundengenau diskutiert.
Grenoble||Am Ende jeder Straße ein Berg, sagte Stendhal.
Niort||Die Hauptstadt der Versicherungen. Das Restrisiko spielt trotzdem mit.
Quimper||Bemalte Schüsseln und Crêpes. Ein Müsli mit Namen darauf ist hier Standard.
Colmar||Fachwerk, Kanäle und eine zwölf Meter hohe Freiheitsstatue am Kreisverkehr.
Sète||Hier stoßen sich Männer in Weiß mit Lanzen von Booten. Zweikampfstärke ist Brauchtum.
Laval||Henri Rousseau kam hier zur Welt. Dschungel malte er, ohne einen gesehen zu haben.
Épinal||Bunte Bilderbogen und Mirabellen. Kitsch heißt in Frankreich nach dieser Stadt.
Roubaix||Ziel eines Radrennens über Kopfsteinpflaster. Schmerzempfinden ist hier relativ.
Lorient||Im August spielen hier hunderte Dudelsäcke. In der Kurve auch mal im März.
Troyes||Die Altstadt hat die Form eines Champagnerkorkens. Das war angeblich keine Absicht.
Caen||Wilhelm der Eroberer liegt hier begraben. Von ihm ist noch ein Oberschenkelknochen da.
Dünkirchen|Dunkerque|Zum Karneval wirft der Bürgermeister Heringe vom Balkon.
Le Mans||24 Stunden im Kreis. Eine Verlängerung ist hier Aufwärmen.
Orléans||1429 von Jeanne d’Arc befreit. Auswärtssiege sind möglich, wie man sieht.
Annecy||Kanäle, See und Berge. Zwei Spieler haben schon gefragt, ob man verlängern kann.
Amsterdam||Die Stadt steht auf Pfählen und fährt Rad. Beides geht erstaunlich gut.
Eindhoven||Eine Glühlampenfabrik machte aus einem Dorf eine Stadt.
Rotterdam||Europas größter Hafen. Hemden verkauft man hier mit hochgekrempelten Ärmeln, sagt man.
Alkmaar||Freitags tragen Männer im Laufschritt Käse über den Markt. Beinarbeit können sie.
Utrecht||Der Domturm steht allein, das Kirchenschiff dazwischen flog 1674 im Sturm davon.
Enschede||Früher Stoffe, heute Studenten. Bis Gronau kann man rüberschießen.
Heerenveen||Eisschnelllauf ist hier Religion, Fußball die zweite.
Nimwegen|Nijmegen|Einmal im Jahr marschieren hier Zehntausende vier Tage lang. Konditionell ist das ein Hinweis.
Lissabon|Lisboa|Sieben Hügel und eine Straßenbahn, die um Hausecken quietscht.
Porto||Portwein und sechs Brücken. Die Einwohner nennt man Kuttelesser, sie sind stolz darauf.
Braga||Portugals älteste Stadt. Eine Treppe zur Wallfahrtskirche hat über 500 Stufen.
Guimarães||„Hier wurde Portugal geboren“, steht an der Stadtmauer.
Faro||Störche nisten auf den Laternen, der Strand liegt auf einer Insel.
Funchal||Auf Madeira fahren Männer mit Strohhut Touristen im Korbschlitten bergab.
Brügge|Brugge|Kanäle und Pralinen. Unter der Stadt läuft eine Pipeline für Bier.
Brüssel|Bruxelles,Anderlecht|Neun Kugeln aus Stahl und ein kleiner Mann, der sich seit 1619 nicht zusammenreißt.
Antwerpen||Jahrzehntelang gingen vier von fünf Rohdiamanten der Welt durch diese Stadt.
Genk||Drei Kohlegruben machten aus einem Dorf eine Stadt mit über 80 Nationen.
Gent||Drei Türme stehen in einer Reihe, auf dem mittleren sitzt ein Drache.
Lüttich|Liège|Waffeln mit Perlzucker und eine Treppe mit 374 Stufen.
Löwen|Leuven|Die älteste Universität der Niederen Lande und eine sehr große Brauerei.
Charleroi||Comicstadt im alten Kohlerevier.
Istanbul|İstanbul,Kadıköy|Eine Stadt auf zwei Kontinenten. Auswärtsfahrten über den Bosporus zählen trotzdem als Nahverkehr.
Trabzon||Schwarzes Meer, Sardellen und Tee. Lauter wird es selten irgendwo.
Ankara||Die Hauptstadt. Namen gab sie der Angorakatze und der Ziege mit demselben Fell.
Izmir|İzmir|Ein Uhrturm, eine Uferpromenade und Gebäck namens Boyoz, das es nur hier gibt.
Antalya||Euer Trainingslager im Winter liegt vermutlich zwei Straßen weiter.
Samsun||Hier landete Atatürk 1919. Das Datum ist heute Feiertag für Jugend und Sport.
Rize||Hier wächst fast der ganze Tee der Türkei. Es regnet auch entsprechend.
Prag|Praha|Hundert Türme und Bier, das günstiger ist als Wasser. Die Mannschaft trinkt Wasser.
Pilsen|Plzeň|Hier wurde 1842 das Pils erfunden. Von einem Bayern.
Ostrava||Hochöfen als Freizeitpark. Oben auf einem davon gibt es Kaffee.
Liberec||Auf dem Hausberg steht ein Turm, der Hotel und Sender zugleich ist und aussieht wie eine Rakete.
Brünn|Brno|Die Uhr am Hauptplatz schlägt um elf zwölf. Eine Kriegslist, die sich bewährt hat.
Olmütz||Der Käse von hier riecht so, dass ihn Busfahrer Lüdemann nicht mitnimmt.
Piräus|Pireas|Athens Hafen. Hier legen die Fähren auf die Inseln ab, pünktlich nach griechischer Art.
Athen|Athina|Die Akropolis ist seit 2500 Jahren die bekannteste Adresse der Stadt.
Thessaloniki||Der Weiße Turm am Meer und Schichtgebäck mit Creme um Mitternacht.
Heraklion|Iraklio|Beim Labyrinth um die Ecke fand nur einer wieder hinaus. Er hatte einen Faden.
Volos||Von hier sollen die Argonauten aufgebrochen sein. Das Vlies war dann doch weiter weg.
Salzburg||Mozart, Festspiele und Regen, der einen eigenen Namen hat: Schnürlregen.
Graz||Der Uhrturm hat vertauschte Zeiger: Der große zeigt die Stunden.
Wien||Im Kaffeehaus darf man mit einer Melange vier Stunden sitzen. Manche Abwehr auch.
Linz||Die Torte von hier gilt als eine der ältesten der Welt.
Innsbruck||2657 vergoldete Schindeln am Dachl und eine Schanze mit Blick auf den Friedhof.
Bern||Die Hauptstadt, die offiziell nur Bundesstadt heißt. Die Bären wohnen am Fluss.
Basel||Im Sommer schwimmen die Leute nach Feierabend den Rhein hinunter, die Kleider im Fischsack.
Zürich||Kaffee kostet hier so viel wie anderswo ein Mittagessen. Der Spesenzettel wird geprüft.
Genf|Genève|Eine Fontäne von 140 Metern. Der Rasen wird anders bewässert.
Luzern||Die Kapellbrücke ist die älteste überdachte Holzbrücke Europas, zum Teil.
St. Gallen||In der Stiftsbibliothek trägt man Filzpantoffeln. Die Bratwurst isst man ohne Senf.
Lugano||Palmen, See und Italienisch, abgerechnet wird in Franken.
Lausanne||Sitz des Olympischen Komitees. Die Stadt besteht aus Treppen.
Glasgow||Der Herzog von Wellington trägt hier dauerhaft einen Verkehrskegel auf dem Kopf.
Edinburgh||Außer sonntags um eins feuert eine Kanone von der Burg. Touristen zucken, Einheimische stellen die Uhr.
Aberdeen||Granit, der in der Sonne glitzert. Die Gelegenheit ist nicht häufig.
Dundee||Bekannt für Jute, Marmelade und Journalismus. Alle drei können kleben.
Motherwell||Stahlstadt südlich von Glasgow, im Tal des Clyde.
Kilmarnock||Ein Krämer begann hier im 19. Jahrhundert, Whisky zu mischen. Er hieß John Walker.
Kopenhagen|København|Die Kleine Meerjungfrau ist wirklich klein. 1,25 Meter, im Kopfball chancenlos.
Midtjylland||Mitteljütland: Heide, Wind und viel Platz für einen langen Ball.
Aarhus||Über dem Kunstmuseum liegt ein Rundgang aus buntem Glas.
Odense||Hans Christian Andersen wurde hier geboren. Vom hässlichen Entlein zum Pokalsieger ist es nicht weit.
Aalborg||Aquavit und eine Straße voller Kneipen, die Jungfrau Anes Gasse heißt.
Silkeborg||Im Museum liegt ein Mann aus dem Moor, 2400 Jahre alt und gut erhalten.
Bodø||Nördlich des Polarkreises. Im Winter sieht man die Sonne selten, das Flutlicht dafür öfter.
Trondheim||Hier wurden Könige gekrönt. Und es gibt einen Fahrradlift.
Bergen||Es regnet an über 200 Tagen im Jahr. An den übrigen wird es angekündigt.
Molde||Von hier sieht man 222 Berggipfel, wenn man sie sieht.
Oslo||Eine Skischanze über der Stadt und ein Opernhaus, auf dessen Dach man spazieren geht.
Tromsø||350 Kilometer nördlich des Polarkreises. Ein Anpfiff bei Mitternachtssonne wäre möglich.
Fredrikstad||Eine vollständig erhaltene Festungsstadt mit Wall und Graben.
Sarpsborg||Norwegens drittälteste Stadt, gegründet 1016 von einem König, der später heilig wurde.
Malmö||Ein Wohnhaus, das sich um 90 Grad dreht, und eine Brücke, auf der gern Krimis beginnen.
Stockholm||Vierzehn Inseln und ein Kriegsschiff, das 1628 nach 1300 Metern sank.
Göteborg||Garnelen, Straßenbahnen und ein Humor, für den sich der Rest Schwedens entschuldigt.
Norrköping||Alte Textilfabriken an Wasserfällen. Einst nannte man es das schwedische Manchester.
Warschau|Warszawa|Im Wappen steht eine Meerjungfrau mit Schwert. Das Meer ist 300 Kilometer weg.
Posen|Poznań|Jeden Mittag stoßen am Rathaus zwei Ziegenböcke die Köpfe zusammen. Zwölfmal.
Krakau|Kraków|Der Trompeter auf dem Marienturm bricht jede Stunde mitten im Ton ab.
Danzig|Gdańsk|Bernstein, ein altes Krantor und die Werft, auf der Geschichte geschrieben wurde.
Breslau|Wrocław|In der Stadt stehen hunderte Zwerge aus Bronze. Keiner davon ist als Zehner gemeldet.
Lodz||Eine alte Baumwollstadt mit berühmter Filmschule. Der Name bedeutet Boot.
Stettin||Hafenstadt an der Oder. Die Hakenterrasse liegt ausnahmsweise nicht am Spielfeld.
Zagreb||Die Krawatte haben die Kroaten erfunden. Um zwölf schießt eine Kanone.
Split||Die Altstadt steht im Palast eines römischen Kaisers, der lieber Kohl anbauen wollte.
Rijeka||Hafenstadt mit eigenem Karneval. Hier wurde der Torpedo entwickelt.
Osijek||Slawonien: Paprika, Fischeintopf und eine Festung an der Drau.
Belgrad|Beograd|Die Stadt wurde rund vierzigmal zerstört und hat jedes Mal weitergefeiert.
Novi Sad||Die Uhr auf der Festung hat vertauschte Zeiger, damit die Fischer die Stunde sehen.
Niš|Nis|Der römische Kaiser Konstantin wurde hier geboren.
Subotica||Jugendstil wie aus Zuckerguss, kurz vor der ungarischen Grenze.
Bukarest||Das Parlament ist eines der schwersten Gebäude der Welt. Und es sinkt.
Cluj||Studentenstadt in Siebenbürgen. Dracula wohnt woanders, auch wenn alle fragen.
Constanta||Am Schwarzen Meer verbrachte Ovid hier sein Exil. Er beschwerte sich in Versen.
Sofia||Auf dem Boulevard liegen gelbe Pflastersteine, Mineralwasser fließt heiß aus Brunnen.
Plovdiv||Eine der ältesten bewohnten Städte Europas, mit einem römischen Stadion unter der Einkaufsstraße.
Varna||Das älteste Gold der Welt wurde hier gefunden, von einem Baggerfahrer.
Budapest||Thermalbäder, in denen Schach gespielt wird, im Winter im Freien.
Debrecen|Debreceni|Mitten in der ungarischen Tiefebene. Hier war die Stadt zweimal Hauptstadt, jeweils kurz.
Helsinki||Es gibt mehr Saunen als Autos im Land. Die Auswärtskabine hat eine.
Tampere||Zwischen zwei Seen, mit Blutwurst und Preiselbeeren vom Markt.
Turku||Finnlands alte Hauptstadt. Zur Weihnacht wird von hier der Friede ausgerufen.
Haifa||Terrassengärten am Hang und eine Untergrundbahn mit sechs Stationen.
Tel Aviv||Über 4000 Häuser im Bauhausstil und ein Strand gleich dahinter.
Jerusalem||Drei Weltreligionen auf einem Quadratkilometer Altstadt.
Reykjavík||Ein Freibad mit Erdwärme in jedem Viertel. Bäume sind seltener.
Akureyri||Die Ampeln zeigen bei Rot ein Herz. Karten gibt es trotzdem.
Nikosia||Die letzte geteilte Hauptstadt Europas, umgeben von einer Mauer mit elf Bastionen.
Limassol||Karneval, Wein und sehr viele Reeder.
Larnaka||Flamingos auf dem Salzsee, gleich neben dem Flughafen.
Paphos|Pafos|Aphrodite stieg hier angeblich aus dem Meer.
Kiew|Kyiv|Goldene Kuppeln und eine der tiefsten U-Bahn-Stationen der Welt.
Lemberg|Lviv|Kaffeehäuser, Kopfsteinpflaster und eine Oper, unter der ein Fluss fließt.
Derry||Die einzige Stadt Irlands mit vollständig erhaltener Mauer.
Dublin||Eine Brauerei mit einem Pachtvertrag über 9000 Jahre. Langfristige Bindung also.
Waterford||Irlands älteste Stadt, gegründet von Wikingern. Kristallgläser kamen später.
Sligo||Der Dichter Yeats liegt unter einem Tafelberg begraben.
Valletta||Eine Hauptstadt von knapp einem Quadratkilometer, gebaut von Rittern.
Luxemburg||Kasematten unter der Stadt und kostenloser Nahverkehr darüber.
Bratislava||Die Burg sieht aus wie ein umgedrehter Tisch. Ein Bronzemann schaut aus dem Gully.
Ljubljana||Drei Brücken nebeneinander und ein Drache im Wappen.
Maribor||Hier wächst die älteste Weinrebe der Welt, über 400 Jahre alt.
Celje||Im 15. Jahrhundert regierten hier Grafen mit drei Sternen im Wappen. Drei Punkte wären ihnen recht.
Koper||Hafenstadt an sehr kurzer Küste. Slowenien hat nur 47 Kilometer davon.
Sarajevo||Hier fuhr 1885 eine der ersten Straßenbahnen Europas.
Mostar||Von der alten Brücke springen Männer 24 Meter tief in kaltes Wasser. Freiwillig.
Banja Luka||Kastanienalleen und Kajaks auf dem Vrbas.
Salzhafen||Das Salz ist weg, der Hafen versandet. Der Name war schon auf die Trikots gedruckt.
Kohlenberg||Ein Berg aus Abraum, oben eine Aussichtsplattform. Man sieht den nächsten Berg aus Abraum.
Lindenbruch||Die Linde fiel 1987 um. Der Verein trägt sie weiter im Herzen und das Holz im Vereinsheim.
Ziegelbach||Eine Ziegelei, ein Bach. Mehr hat der Heimatverein auch nicht herausgefunden.
Eisenfurt||Die Furt ist heute eine Brücke, die Brücke seit drei Jahren gesperrt.
Karstenwerder||Der Ort liegt auf einer Halbinsel. Bei Hochwasser auf einer Insel.
Mühlenrode||Drei Mühlen, von denen sich eine dreht. Meistens.
Oberkirchberg||Ein Unterkirchberg gibt es auch. Man spricht nicht miteinander.
Hinterwalden||Das Navi sagt: Sie haben Ihr Ziel verfehlt. Es meint das Navi.
Stromfelde||Umspannwerk, Hochspannungsmasten und ein Flutlicht, an dem hier niemand spart.
Deichhausen||Der Deich schützt den Ort vor dem Meer und das Stadion vor der Aussicht.
Tannenried||Viele Tannen. Der verschossene Elfmeter von 1994 steckt angeblich noch in einer.
Nordersand||Der Strafraum besteht zu einem Drittel aus dem, was der Name verspricht.
Krummbeck||Die Hauptstraße hat vierzehn Kurven auf einem Kilometer. Der Bus kommt später.
Wiesengrund||Bis Freitag stehen Kühe nebenan. Am Spieltag schauen sie zu.
Schafbrücken||Schafe haben auf der Brücke Vorrang, das steht so in der Satzung.
Moorkirchen||Tiefer Boden. Zwei Gästetrainer vermissen noch immer einen Schuh.
Kuhstedt||Es gibt ein Kuhstedt-Nord. Dort spielt man Handball.
Rübenfelde||Im Oktober fährt der halbe Kader Rüben. Trainiert wird, wenn sie drin sind.
Hasenmoor||Mit Entenfang fusioniert, weil keiner allein elf Mann zusammenbekam.
`;
// Für ausgedachte Amateurorte, je Verein fest einer
const DORFKUNDE = ['Das Ortsschild steht auf beiden Seiten desselben Pfostens.','Der Linienbus kommt zweimal am Tag, einmal davon wieder zurück.','Vereinsheim, Feuerwehr und Rathaus teilen sich einen Schlüssel.','Auf der Karte in eurem Bus liegt der Ort genau im Knick.','Der Platzwart ist auch Bürgermeister. Beschwerden nimmt er nicht an.','Die Kabine war früher eine Scheune, die Scheune war besser geheizt.','Der ganze Ort kommt. Beide Straßen.','Die Bratwurst gilt als die beste der Liga, das ist auch die einzige Liga, die sie kennt.','Das Flutlicht hat die Freiwillige Feuerwehr gespendet. Bei Einsätzen fehlt eine Lampe.','Der Ersatztorwart ist der Zahnarzt. Man begegnet ihm hier besser höflich.','Der Hang hinter dem Tor heißt Haupttribüne.','Nebenan liegt ein Acker. Bälle kommen zur Ernte zurück.','Der Stadionsprecher macht auch die Durchsagen im Supermarkt.','Die Umkleide der Gäste wird bis Mittwoch noch gestrichen.'];

let ortListe = null;
function orteLesen(){ // jede Schreibweise einmal, die längste zuerst
  if(!ortListe) ortListe = ORTSKUNDE.trim().split('\n').flatMap(z=>{ const [ort, auch, satz] = z.split('|'); return [ort, ...auch.split(',').filter(Boolean)].map(s=>[s, ort, satz]); }).sort((a,b)=>b[0].length-a[0].length);
  return ortListe;
}
// {ort, satz} zu einem Verein oder null. Amateurklubs tragen ihren Ort in v.ort, bei Ligavereinen stehen dort die freien Positionen
function ortVon(v){
  if(typeof v.ort==='string'){ const h = [...v.name].reduce((a,c)=>(a*31+c.codePointAt(0))%9973, 7); return {ort:v.ort, satz:DORFKUNDE[h%DORFKUNDE.length]}; }
  const name = ` ${v.name.replace(/[-/]/g,' ')} `, x = orteLesen().find(([s])=>name.includes(` ${s.replace(/[-/]/g,' ')} `)); return x ? {ort:x[1], satz:x[2]} : null;
}
