// ================= Randnotizen: kleine Geschichten rund um den Verein, ohne jede Auswirkung =================
// Neue Texte einfach unten in die Listen eintragen: [Kennung, Text, Bedingungen]. Die Kennung muss eindeutig sein und bleiben, sie steht im Spielstand.
// Platzhalter: {P} und {Q} zwei Spieler, {PA} und {QA} ihr Alter, {G} Gegner am Spieltag, {K} Greenkeeper, {B} Bauleiter, {C} Scout
// Bedingungen: p und q wählen die Spieler aus, wenn(x) prüft die Lage, x siehe notizLage. tr:1 heißt: nur an Trainingstagen
// Feste Besetzung: Zeugwart Pahl, Frau Behrens aus der Geschäftsstelle, Busfahrer Lüdemann.
// S.notizen = {z:{Kennung: Zeitpunkt}, f:{Reihe: [nächster Teil, Zeitpunkt, Spieler]}} gehört dem Manager.
const NOTIZ_TAG = [
 // Training
 ['huetchen','Beim Slalom hat {P} drei Hütchen umgelaufen. Zwei davon standen auf dem Nachbarplatz.',{tr:1}],
 ['baelle','Zeugwart Pahl zählt nach dem Training 23 Bälle. Morgens waren es 22. Er ermittelt.',{tr:1}],
 ['leibchen','Die weißen Leibchen sind nach der Wäsche rosa. Zeugwart Pahl spricht von einer bewussten Entscheidung.'],
 ['kuchen','{P} schießt den Ball über den Zaun in einen Vorgarten. Er kommt mit Ball und einem Stück Pflaumenkuchen zurück.',{tr:1, wenn:x=>x.t<=9}],
 ['jubel','{P} hat nach dem Training zwanzig Minuten Torjubel geübt. Der Torschuss kommt morgen dran.',{tr:1, p:p=>GRUPPE[p.pos]==='ST'}],
 ['klaeren','{P} köpft im Training einen Ball aus dem Strafraum, vom Platz und auf das Dach der Geschäftsstelle. Frau Behrens bittet um Rücksicht.',{tr:1, p:p=>p.pos==='IV'}],
 ['magnet','Auf der Taktiktafel fehlt der Magnet des Linksverteidigers. Aufgefallen ist es erst nach der Besprechung.',{tr:1}],
 ['elferball','{P} hat im Training einen Elfmeter gehalten und sich danach den Ball signieren lassen. Vom Schützen.',{tr:1, p:p=>p.pos==='TW'}],
 ['netz','Im Tornetz von Platz 3 ist ein Loch. {P} besteht auf zwei nachträglichen Treffern.',{tr:1, p:p=>GRUPPE[p.pos]==='ST'}],
 ['eckfahne','{P} trifft im Trainingsspiel und rennt zum Jubeln an die Eckfahne. Dort steht der Rasenmäher.',{wenn:x=>x.e==='spielform'}],
 ['berg','Bergläufe. Nach der achten Wiederholung möchte {P} wissen, wem dieser Berg gehört.',{wenn:x=>x.e==='athletik'}],
 ['medizinball','{P} hat den Medizinball mit einem Fußball verwechselt. Dem Medizinball geht es gut.',{wenn:x=>x.e==='athletik'}],
 ['maschine','Extraschicht an der Ballmaschine. Die Maschine führt gegen {P} mit 14 zu 9.',{wenn:x=>x.e==='spezial'}],
 ['yoga','Yoga zur Erholung. {P} ist nach der dritten Übung eingeschlafen. Sie gilt als gelungen.',{wenn:x=>x.e==='erholung'}],
 ['eisbad','{P} war nach vier Sekunden wieder aus dem Eisbad und spricht von einer Bestmarke.',{wenn:x=>x.e==='erholung'}],
 ['schuhe','{P} hat neue Schuhe, laut Hersteller drei Prozent schneller. Das Trainerteam wartet auf die restlichen 97.',{tr:1}],
 // Kabine
 ['gesiezt','Ein U19-Spieler hat {P} gesiezt. {P} ist {PA} und braucht einen Moment.',{p:p=>p.alter>=28 && p.alter<=31}],
 ['cd','{P} ({PA}) fragt in der Kabine, was eine CD ist. {Q} ({QA}) muss sich setzen.',{p:p=>p.alter<=20, q:p=>p.alter>=32}],
 ['frueher','{P} ({PA}) erzählt beim Dehnen, wie es früher war. Noch nie wurde so gründlich gedehnt.',{tr:1, p:p=>p.alter>=33}],
 ['ansprache','{P} hat in der Kabine eine Ansprache gehalten, alle hörten zu. Es ging um die Spülmaschine.',{p:p=>p.charakter==='Führungsspieler'}],
 ['freistoss','{P} zeigt ein Video von seinem Freistoßtor herum. Beim Schwenk sieht man, dass keine Mauer da war. Und kein Torwart.',{p:p=>p.charakter==='Egoist'}],
 ['satz','{P} hat beim Mittagessen einen ganzen Satz gesagt. Die Mannschaft ist bewegt.',{p:p=>p.charakter==='Ruhig'}],
 ['automat','{P} hat sich mit dem Getränkeautomaten gestritten. Es steht unentschieden.',{p:p=>p.charakter==='Launisch'}],
 ['schluessel','{P} war wieder vor dem Zeugwart auf dem Gelände. Pahl hat ihm einen Schlüssel gegeben, damit wenigstens einer ausschlafen kann.',{tr:1, p:p=>p.charakter==='Ehrgeizig'}],
 ['broetchen','{P} hat Brötchen für alle mitgebracht. {Q} nahm drei und lobte den Teamgeist.',{p:p=>p.charakter==='Teamplayer'}],
 ['friseur','{P} war beim Friseur. In der Kabine wird der Vorgang noch aufgearbeitet.'],
 ['fahrrad','Stau in der ganzen Stadt. Auf dem Spielerparkplatz steht kein einziger Geländewagen, nur ein Fahrrad. {P} trainiert die ersten zehn Minuten allein.',{tr:1}],
 ['musik','{P} durfte heute die Kabinenmusik aussuchen. Er darf es nicht noch einmal.'],
 ['sprachnachricht','{P} hat der Mannschaftsgruppe eine Sprachnachricht von sieben Minuten geschickt. {Q} antwortet mit einem Daumen.'],
 ['tausch','{P} und {Q} haben für einen Tag die Spinde getauscht. Beide wollen zurück.'],
 ['nudeln','Der Mannschaftskoch hat Linsen gemacht. {P} fragt, ob das jetzt auch Taktik ist.'],
 // Rund um den Verein
 ['bewerbung','Ein Anrufer bietet sich als Spielertrainer an: 61 Jahre, linker Fuß, sofort verfügbar. Frau Behrens hat die Nummer behalten.'],
 ['zwoelf','Ein Fan schickt seine Aufstellung für Samstag. Sie ist gut begründet und hat zwölf Spieler.'],
 ['uhr','Die Stadionuhr geht seit gestern vier Minuten vor. Die Kurve möchte das bei Führungen gern beibehalten.'],
 ['minigolf','Betriebsausflug der Geschäftsstelle, es geht zum Minigolf. Frau Behrens hat sich die Bahnen vorab auf Video angesehen.'],
 ['maskottchen','Das Maskottchen hat beim Radschlag seinen Kopf verloren. Die Kindergartengruppe trug es mit Fassung, das Maskottchen weniger.'],
 ['betonung','Der Stadionsprecher übt „{P}“ mit drei verschiedenen Betonungen. In der Geschäftsstelle hält man zur zweiten.'],
 ['schild','{K} hat ein Schild aufgestellt: „Rasen bitte nicht betreten.“ Es steht im Mittelkreis.'],
 ['schere','{K} bessert den Rasen mit der Nagelschere nach und bittet darum, am Samstag möglichst wenig zu grätschen.',{wenn:x=>x.rasen>=80}],
 ['nicken','{B} hat die Baupläne lange betrachtet und dann genickt. Fachleute werten das als gutes Zeichen.',{wenn:x=>x.B}],
 ['honig','{C} war drei Tage unterwegs. Ausbeute: zwei Strafzettel, ein Glas Honig und ein Rechtsverteidiger, der sich als Platzwart herausstellte.',{wenn:x=>x.C}],
 ['zimmer','Ein Gast des Stadionhotels beschwert sich über Lärm am Samstagnachmittag. Gebucht hatte er „mit Spielfeldblick“.',{wenn:x=>x.haus('hotel')}],
 ['museum','Im Vereinsmuseum hat ein Besucher zehn Minuten andächtig vor dem Feuerlöscher gestanden. Er bekommt jetzt ein Schildchen. Der Feuerlöscher.',{wenn:x=>x.haus('museum')}],
 ['kasse','Frau Behrens hat die Kaffeekasse gezählt. Sie ist als einzige Kasse des Vereins im Plus.',{wenn:x=>x.v.konto<0}],
 ['eckfahnen','Bei diesem Kontostand hat jemand vergoldete Eckfahnen vorgeschlagen. Frau Behrens hat den Antrag unter „Sonstiges“ abgeheftet.',{wenn:x=>x.v.konto>25e6}],
 // Tabelle, Gegner, Jahreszeit
 ['rahmen','Ein Fan hat sich die Tabelle ausgedruckt und gerahmt. Der Platz an der Wand ist bis Mai reserviert.',{wenn:x=>x.t>5 && x.t<30 && x.platz===1}],
 ['vonunten','Ein Fan liest die Tabelle neuerdings von unten. Er sagt, so gehe es ihm besser.',{wenn:x=>x.t>5 && x.platz>=16}],
 ['solide','Die Lokalzeitung nennt die Saison bisher „solide“. In der Kabine hält man das für eine Beleidigung.',{wenn:x=>x.t>8 && x.platz>=7 && x.platz<=12}],
 ['baecker','Derbywoche. Wer beim Bäcker am Stadion die Farben von {G} trägt, bekommt die Brötchen von gestern.',{wenn:x=>x.derby}],
 ['kreide','Derbywoche. Jemand hat „{G}“ auf den Medizinball geschrieben. Die Übungen laufen seitdem mit mehr Hingabe.',{tr:1, wenn:x=>x.derby}],
 ['foto','Mannschaftsfoto. Nach 41 Aufnahmen haben alle die Augen offen, außer {P}. Genommen wird Nummer 17.',{wenn:x=>x.t<=2}],
 ['sprenger','31 Grad. Mitten im Training springt der Rasensprenger an. Nach dem Schuldigen sucht niemand besonders gründlich.',{tr:1, wenn:x=>x.t<=3}],
 ['nebel','Training im Nebel. Das Abschlussspiel endete je nach Spielfeldhälfte 3:1 oder 0:4.',{tr:1, wenn:x=>x.t>=8 && x.t<=HINRUNDE}],
 ['laub','Der Laubbläser hat die Taktikbesprechung unterbrochen. Er war besser zu verstehen.',{tr:1, wenn:x=>x.t>=8 && x.t<=16}],
 ['advent','In der Kabine hängt ein Adventskalender. {P} hat vorsorglich hinter alle Türchen geschaut.',{wenn:x=>x.t===HINRUNDE}],
 ['wichteln','Wichteln in der Kabine. {P} hat einen Trainingsplan bekommen und verdächtigt das Trainerteam.',{wenn:x=>x.t===HINRUNDE}],
 ['frost','Minus sechs Grad beim Vormittagstraining. {P} trägt so viele Schichten, dass ihn der eigene Torwart nicht erkennt.',{tr:1, p:p=>p.pos!=='TW', wenn:x=>x.t>HINRUNDE && x.t<=HINRUNDE+5}],
 ['schneemann','Vor dem Tor von Platz 2 steht ein Schneemann. Er hat heute mehr gehalten als {P}.',{tr:1, p:p=>p.pos==='TW', wenn:x=>x.t>HINRUNDE && x.t<=HINRUNDE+5}],
 ['kiebitz','Auf dem Trainingsplatz brütet ein Kiebitz. {K} hat den Strafraum weiträumig abgesperrt. Die Abwehr würde das am Samstag gern beibehalten.',{wenn:x=>x.t>=27 && x.t<=32}],
 ['urlaub','Frau Behrens hat die Urlaubsliste ausgehängt. Eingetragen hat sich bisher nur Zeugwart Pahl, für den Harz.',{wenn:x=>x.t>=31}],
 // Freie Tage
 ['gruppe','Freier Tag. {P} steht trotzdem um neun auf dem Platz. Er liest die Mannschaftsgruppe nicht, seit {Q} dort Sprachnachrichten schickt.',{wenn:x=>x.e==='frei'}],
 ['angeln','Freier Tag. Ein Foto zeigt {P} beim Angeln. Der Fisch sieht überrascht aus, {P} auch.',{wenn:x=>x.e==='frei'}],
 ['baumarkt','Freier Tag. {P} und {Q} waren im Baumarkt. Keiner brauchte etwas, beide kamen mit einer Leiter heraus.',{wenn:x=>x.e==='frei'}]];
// Nach dem Spiel. d ist die Tordifferenz aus eigener Sicht, tore die Summe beider Seiten
const NOTIZ_SPIEL = [
 ['s_singen','In der Kabine wird gesungen. Zeugwart Pahl schließt die Fenster, der Nachbarn wegen.',{wenn:x=>x.d>0}],
 ['s_glaube','{P} nach dem Spiel: „Wir haben genau das umgesetzt, was der Trainer gesagt hat. Glaube ich.“',{wenn:x=>x.d>0}],
 ['s_hupe','Busfahrer Lüdemann hat auf der Rückfahrt gehupt. Einmal. Für seine Verhältnisse war das ein Autokorso.',{wenn:x=>x.d>0 && !x.heim}],
 ['s_rechnung','{P} im Interview: „Mathematisch ist noch alles möglich.“ Das stimmt, es gilt aber auch für den Rest der Liga.',{wenn:x=>x.d>0 && x.t<28}],
 ['s_heiser','Der Stadionsprecher ist heiser und hat Kamillentee bestellt. Er will nichts bereuen.',{wenn:x=>x.d>=3 && x.heim}],
 ['s_vorlesen','Frau Behrens hat sich das Ergebnis zweimal vorlesen lassen. Einmal dienstlich.',{wenn:x=>x.d>=3}],
 ['s_flur','Die letzten fünf Minuten hat Frau Behrens im Flur verbracht. Es hat geholfen, der Flur wird Tradition.',{wenn:x=>x.d===1 && x.heim}],
 ['s_grashalm','{K} hat nach dem Sieg jeden Grashalm einzeln gelobt. Das kann dauern.',{wenn:x=>x.d>0 && x.heim}],
 ['n_kopf','{P} nach dem Spiel: „Jetzt heißt es Kopf hoch.“ Auf dem Weg in die Kabine traf er den Türrahmen.',{wenn:x=>x.d<0}],
 ['n_blinker','Auf der Rückfahrt war es im Bus so still, dass man den Blinker hörte.',{wenn:x=>x.d<0 && !x.heim}],
 ['n_pfeifen','Zeugwart Pahl wäscht die Trikots heute, ohne zu pfeifen. Sonst pfeift er immer.',{wenn:x=>x.d<0}],
 ['n_haelfte','Ein Fan möchte die zweite Halbzeit erstattet haben. Frau Behrens hat ihm im Gegenzug die erste angeboten.',{wenn:x=>x.d<0 && x.heim}],
 ['n_video','Am Montag gibt es Videoanalyse. {P} fragt nach einer gekürzten Fassung.',{wenn:x=>x.d<=-3}],
 ['n_gast','{G} hat sich schriftlich für die Gastfreundschaft bedankt. Frau Behrens antwortet, sobald sie sich beruhigt hat.',{wenn:x=>x.d<=-3 && x.heim}],
 ['n_navi','{P} saß nach dem Abpfiff versehentlich im Bus von {G}. Er sagt, die Stimmung sei dort besser gewesen.',{wenn:x=>x.d<0}],
 ['u_kurz','Die Zusammenfassung des Spiels dauert im Fernsehen vierzig Sekunden. Zwölf davon sind der Einlauf.',{wenn:x=>x.d===0 && x.tore===0}],
 ['u_netz','Die Tornetze sind nach diesem Spiel so gut wie neu. Zeugwart Pahl sieht auch das Positive.',{wenn:x=>x.d===0 && x.tore===0}],
 ['u_leben','{P} nach dem Spiel: „Mit dem Punkt können wir leben.“ {Q} daneben sah nicht danach aus.',{wenn:x=>x.d===0}],
 ['u_teilen','{P} spricht nach dem Spiel von einem gewonnenen Punkt, {Q} von zwei verlorenen. Sie teilen sich im Bus eine Bank.',{wenn:x=>x.d===0}],
 ['a_tafel','An der Anzeigetafel wurde nach dem Spiel Überstundenausgleich beantragt.',{wenn:x=>x.tore>=6}],
 ['a_kassel','Auf der Rückfahrt wird an der Raststätte durchgezählt. Es ist einer zu viel. Der Herr wollte eigentlich nach Kassel.',{wenn:x=>!x.heim}],
 ['a_wurm','Fundstücke auf dem Rasen: zwei Stollen, ein Feuerzeug, ein Regenwurm. Der Regenwurm darf bleiben.',{wenn:x=>x.heim}],
 ['a_trikot','{P} hat das Trikot getauscht und es erst unter der Dusche gemerkt: Es war das von {Q}.']];
// Fortsetzungsgeschichten: Die Teile kommen der Reihe nach, dazwischen vergehen ein paar Spieltage. {P} bleibt derselbe Spieler, geht er weg, endet die Geschichte
const NOTIZ_REIHE = {
 maulwurf:['Am Elfmeterpunkt von Platz 2 ist über Nacht ein Maulwurfshügel entstanden. {K} nimmt es persönlich.',
  'Der Maulwurf von Platz 2 ist umgezogen, er wohnt jetzt an der Eckfahne. {K} hat eine Lebendfalle aufgestellt.',
  'In der Maulwurfsfalle saß heute kein Maulwurf. Drin lag nur das Pausenbrot von Zeugwart Pahl, angebissen.',
  'Die U19 hat dem Maulwurf einen Namen gegeben. Er heißt jetzt Libero, weil hinter ihm nichts mehr steht.',
  'Libero ist weitergezogen, Platz 2 ist wieder eben. {K} sagt, das sei eine Erleichterung, und schaut trotzdem jeden Morgen nach.'],
 kaffee:['Die Kaffeemaschine der Geschäftsstelle ist ausgefallen. Frau Behrens rechnet mit mehreren Wochen Pause.',
  'Neues von der Kaffeemaschine: Verdacht auf Brühgruppe. Die medizinische Abteilung hat sich das angesehen und für nicht zuständig erklärt.',
  'Die Geschäftsstelle hat eine Kaffeemaschine ausgeliehen, ohne Kaufoption. Sie kann nur Kakao.',
  'Die alte Kaffeemaschine ist zurück. Frau Behrens will die Belastung langsam steigern, vorerst nur Espresso.'],
 navi:['Der Mannschaftsbus hat ein neues Navigationsgerät. Busfahrer Lüdemann hat es ausgeschaltet, er kennt den Weg.',
  'Busfahrer Lüdemann kannte den Weg. Die Mannschaft kennt jetzt auch ein sehr gepflegtes Gewerbegebiet.',
  'Das Navigationsgerät im Bus läuft wieder. Lüdemann widerspricht ihm laut, ab Reihe drei wird mitgeschrieben.',
  'Lüdemann und das Navigationsgerät waren sich heute zum ersten Mal einig. Es war die falsche Ausfahrt.'],
 hund:['{P} hat seinen Hund zum Training mitgebracht. Er heißt Günter und hört auf niemanden.',
  'Hund Günter war wieder da und hat im Fünf gegen Zwei den Ball erobert. Zurückgegeben hat er ihn nicht.',
  'Das Trainerteam hat Günters Laufwege ausgewertet. {P} soll die Zahlen bitte nicht persönlich nehmen.',
  'Hund Günter bekommt inzwischen eigene Fanpost. {P} beantwortet sie, angeblich nach Diktat.'],
 kicker:['In der Kabine steht jetzt ein Tischkicker. {P} hat die ersten zehn Spiele gewonnen und erwähnt das gelegentlich.',
  '{P} ist am Tischkicker weiter ungeschlagen. Die Mannschaft hat eine Wasserwaage besorgt.',
  'Der Tischkicker stand schief. {P} besteht darauf, dass alle Siege gewertet werden.',
  '{P} hat am Tischkicker verloren, zu null, gegen Busfahrer Lüdemann. Lüdemann sagt dazu nichts. Er lächelt nur.']};
// Nur an Trainingstagen, an denen jemand auf dem Platz steht
const REIHE_TRAINING = {hund:1};

function notizLage(S, mehr){
  const v = vereinVon(S,S.eigen), stab = stabVon(S), name = r => stab[r] ? STAB[r].namen[stab[r]-1] : '';
  return {S, v, t:S.spieltag, platz:platzVon(tabelle(S), S.eigen), rasen:v.stadion && v.stadion.rasen || 0, haus:k=>hausStufe(v,k)>0,
    K:name('greenkeeper') || 'Der Platzwart', B:name('bauleiter'), C:name('scout'), kader:spielerVon(S,S.eigen).filter(p=>!fehltHeute(S,p)), ...mehr};
}
function notizText(text, x, P, Q){
  const werte = {P:P && `${P.vorname} ${P.name}`, Q:Q && `${Q.vorname} ${Q.name}`, PA:P && P.alter, QA:Q && Q.alter, G:x.G, K:x.K, B:x.B, C:x.C};
  return text.replace(/\{(\w+)\}/g, (_, k)=>werte[k]);
}
// Fertiger Text eines Eintrags oder null, wenn er gerade nicht passt
function notizFuellen([, text, o = {}], x){
  if(o.tr && ruhigerTag(x.e) || o.wenn && !o.wenn(x)) return null;
  const waehlen = (f, ohne) => { const l = x.kader.filter(p=>p!==ohne && (!f || f(p))); return l.length ? wahl(l) : null; };
  const P = text.includes('{P}') ? waehlen(o.p) : null; if(text.includes('{P}') && !P) return null;
  const Q = text.includes('{Q}') ? waehlen(o.q, P) : null; if(text.includes('{Q}') && !Q) return null;
  return notizText(text, x, P, Q);
}
const notizenVon = S => (S.notizen = S.notizen || {z:{}, f:{}});
// Zufällig unter den Einträgen, die am längsten nicht dran waren. So wiederholt sich erst etwas, wenn alles Passende erzählt ist
function notizWaehlen(S, liste, x){
  const N = notizenVon(S), jetzt = S.saison*34+kalTag(S.spieltag), passt = liste.map(n=>[n, notizFuellen(n, x)]).filter(y=>y[1] && jetzt-(N.z[y[0][0]]||0) >= BALANCE.notizen.ruhe);
  if(!passt.length) return null;
  const alt = Math.min(...passt.map(y=>N.z[y[0][0]]||0)), [n, text] = wahl(passt.filter(y=>(N.z[y[0][0]]||0)===alt));
  N.z[n[0]] = jetzt;
  return text;
}
// Nächster Teil einer Geschichte. Es läuft immer nur eine, danach ist eine Weile Ruhe
function notizReihe(S, x){
  const N = notizenVon(S), jetzt = S.saison*34+kalTag(S.spieltag), b = BALANCE.notizen, frei = ruhigerTag(x.e);
  let k = Object.keys(N.f).find(r=>NOTIZ_REIHE[r] && N.f[r][0]<NOTIZ_REIHE[r].length);
  const zuletzt = Math.max(0, ...Object.values(N.f).map(f=>f[1]));
  if(k && N.f[k][2] && !x.kader.some(p=>p.id===N.f[k][2])){
    if(!spielerVon(S,S.eigen).some(p=>p.id===N.f[k][2])) N.f[k][0] = 99; // Spieler ist weg, Geschichte zu Ende
    return null; // sonst fehlt er nur gerade
  }
  if(zuletzt && jetzt-zuletzt < (k ? b.teilAbstand : b.reihenAbstand)) return null;
  if(!k){
    const offen = Object.keys(NOTIZ_REIHE), alt = Math.min(...offen.map(r=>N.f[r] ? N.f[r][1] : 0));
    k = wahl(offen.filter(r=>(N.f[r] ? N.f[r][1] : 0)===alt));
    if(REIHE_TRAINING[k] && frei || alt && jetzt-alt < 2*34) return null; // dieselbe Geschichte frühestens nach zwei Saisons
    N.f[k] = [0, jetzt, NOTIZ_REIHE[k][0].includes('{P}') ? wahl(x.kader).id : null];
  }
  if(REIHE_TRAINING[k] && frei) return null;
  const f = N.f[k], text = notizText(NOTIZ_REIHE[k][f[0]], x, spielerVon(S,S.eigen).find(p=>p.id===f[2]));
  f[0]++; f[1] = jetzt;
  return text;
}
// Aufruf je Trainingstag (Einheit e) und nach dem eigenen Ligaspiel; gibt den Text oder null zurück
function notizTag(S, e){
  const x = notizLage(S, {e}), sp = S.spiele.find(y=>y.t===S.spieltag && (y.h===S.eigen || y.g===S.eigen)), g = sp && vereinVon(S, sp.h===S.eigen ? sp.g : sp.h);
  if(!x.kader.length) return null;
  x.G = g ? g.name : ''; x.derby = !!g && istDerby(x.v, g);
  return Math.random() < BALANCE.notizen.reihe && notizReihe(S, x) || notizWaehlen(S, NOTIZ_TAG, x);
}
function notizSpiel(S, sp){
  if(Math.random() >= BALANCE.notizen.spiel) return null;
  const heim = sp.h===S.eigen, x = notizLage(S, {heim, d:(heim ? 1 : -1)*(sp.th-sp.tg), tore:sp.th+sp.tg, G:vereinVon(S, heim ? sp.g : sp.h).name});
  x.kader = x.kader.filter(p=>p.bank===0); // nur wer gespielt hat
  return notizWaehlen(S, NOTIZ_SPIEL, x);
}
