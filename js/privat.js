// ================= Zuhause: das Leben des Trainers neben dem Fußball, ohne Oberfläche =================
// Einmal je Woche, am Donnerstag, hat der Trainer einen freien Abend. Was er damit macht, wählt er auf der Seite „Zuhause“, sonst macht er, was am meisten fehlt.
// Nichts davon ist Pflicht: Ohne Eingriff läuft alles von allein weiter, offene Fragen (HEIMFALL) entscheidet er dann selbst.
// S.privat = {ruhe, leute, kopf: 0 bis 100, wahl: Bedürfnis oder null, n: Abende, teil:{Vorhaben: gelesene Teile}, kater, ding:{Andenken:1}, z:{Kennung: Zeitpunkt},
//   fall:{k, t} wartet auf eine Antwort, zuletzt: Zeitpunkt des letzten Falls, log:[{s, t, text}]} gehört dem Manager und bleibt bei einem Vereinswechsel.
// Neue Texte: ein weiterer Teil in VORHABEN, eine Zeile in ABEND oder ein Eintrag in HEIMFALL. Werte in BALANCE.privat.
const BEDARF_PRIVAT = {ruhe:'Ruhe', leute:'Gesellschaft', kopf:'Kopf frei'};
const VORHABEN = {
 toepfern:{name:'Töpferkurs', b:'kopf', teile:[
  'Töpferkurs an der Volkshochschule, erster Abend. Du wolltest eine Schale machen. Die Kursleiterin nennt das Ergebnis „mutig“.',
  'Töpferkurs. Dein zweites Werk ist wieder eine Schale, diesmal mit Absicht. Es sollte allerdings ein Becher werden.',
  'Der Becher ist fertig gebrannt. Er steht, wenn man ihn anlehnt.',
  'Töpferkurs. Du hast der Gruppe erklärt, wie man kompakt bleibt. Dein Ton blieb es nicht.',
  'Töpferkurs. Die Kursleiterin zeigt deinen Becher jetzt den Neuen. Als Trost, sagt sie.',
  'Abschlussabend im Töpferkurs. Du hast dir einen Pokal gemacht, mit zwei Henkeln. Beide sind auf derselben Seite.']},
 ukulele:{name:'Ukulele', b:'kopf', teile:[
  'Du hast dir eine Ukulele gekauft. Vier Saiten, das ist überschaubar. Es klingt noch nicht so.',
  'Ukulele, erster Akkord. Nach einer halben Stunde klopft es an der Wand. Du wertest das als Rhythmus.',
  'Ukulele, zweiter Akkord. Den Wechsel dazwischen übst du noch, er dauert zurzeit länger als eine Halbzeitpause.',
  'Frau Lammers von nebenan fragt, ob du auch ein anderes Lied kannst. Du dachtest, sie hätte schon zwei gehört.',
  'Ukulele. Beim Klopfen an der Wand fällt dir auf: Es ist im Takt. Es ist sogar ziemlich gut.',
  'Frau Lammers steht mit einer Triangel vor der Tür. Ihr seid jetzt eine Band. Ihr habt ein Lied und eine Beschwerde.']},
 schach:{name:'Schach mit Herrn Tietjen', b:'leute', teile:[
  'Schachabend mit Herrn Tietjen aus dem Erdgeschoss. Du hast mit einer Viererkette aus Bauern eröffnet. Er hatte Mitleid.',
  'Schach. Herr Tietjen gewinnt in zwölf Zügen. Er habe deine Mannschaft gesehen, sagt er, er kenne das Mittelfeld.',
  'Schach. Du führst mit einem Läufer Vorsprung und willst das Ergebnis verwalten. Herr Tietjen gewinnt.',
  'Herr Tietjen überlegt seit vierzig Minuten an einem Zug. Um elf stellt ihr fest, dass du dran bist.',
  'Schach. Du hast zum ersten Mal Remis geschafft. Herr Tietjen spricht von zwei verlorenen Punkten.',
  'Du hast Herrn Tietjen geschlagen. Er gibt dir die Hand, nickt und verlangt eine Videoanalyse.']},
 kochen:{name:'Kochen für andere', b:'leute', teile:[
  'Du hast Gäste zum Essen eingeladen und erst danach nachgesehen, was du kochen kannst. Es gab Brot, sehr herzlich serviert.',
  'Zweiter Kochabend. Im Rezept stand „nach Gefühl salzen“. Alle haben viel getrunken und lange geredet.',
  'Du hast ein Risotto gemacht. Vierzig Minuten rühren, ohne sich hinzusetzen. Das kannst du von der Seitenlinie.',
  'Kochabend. Der Rauchmelder hat sich zu Wort gemeldet, noch vor der Vorspeise. Die Gäste kamen trotzdem alle wieder herein.',
  'Jemand hat nach dem Rezept gefragt. Du hast es dreimal erklärt und einmal aufgemalt, mit Laufwegen.',
  'Acht Gäste, drei Gänge, kein Rauchmelder. Du hast die Aufstellung am Kühlschrank hängen lassen.']},
 bahn:{name:'Modelleisenbahn', b:'ruhe', teile:[
  'Auf dem Dachboden lag eine Modelleisenbahn. Du wolltest nur kurz nachsehen, ob sie vollständig ist. Es ist jetzt halb zwei.',
  'Die Lok fährt. Sie fährt genau bis zum Sofa, dann ist die Schiene zu Ende. Du hast ihr eine Weile dabei zugesehen.',
  'Der Kreis ist geschlossen. Der Zug fährt vorbei, du nickst, der Zug fährt vorbei. So gut hast du lange nicht abgeschaltet.',
  'Neue Weiche eingebaut. Der Zug nimmt immer die falsche. Du kennst Außenverteidiger, die das genauso machen.',
  'Dein Bahnhof hat jetzt einen Tunnel. Er war mal ein Schuhkarton, aber darüber spricht am Bahnhof niemand.',
  'Der Zug ist zum ersten Mal pünktlich gewesen. Du hast den Fahrplan nachträglich danach geschrieben.']},
 pflanze:{name:'Die Pflanze', b:'ruhe', teile:[
  'Frau Behrens hat dir eine Topfpflanze mitgegeben. „Die ist nicht umzubringen“, sagt sie. Es klang wie eine Wette.',
  'Die Pflanze hat ein neues Blatt. Du hast nichts dafür getan und bist trotzdem stolz.',
  'Du hast der Pflanze vom Training erzählt. Sie hört besser zu als die linke Seite.',
  'Die Pflanze ließ alles hängen. Du hast sie umgestellt, ein Stück weiter nach vorn. Seitdem blüht sie auf.',
  'Umgetopft. Auf dem Teppich liegt jetzt mehr Erde als im Topf, der Pflanze ist das recht.',
  'Die Pflanze blüht. Frau Behrens war zur Abnahme da und sagt nach langem Schweigen: „Das ist gar nicht meine.“']}};
// Einzelne Abende zwischen den Fortsetzungen: [Kennung, Bedürfnis, Text]
const ABEND = [
 ['wanne','ruhe','Du liegst in der Badewanne und denkst an nichts. Nach drei Minuten denkst du an die Standards.'],
 ['sofa','ruhe','Du wolltest einen Film sehen. Du hast sehr schön geschlafen, sagt der Abspann.'],
 ['buch','ruhe','Du hast endlich das Buch angefangen, das seit zwei Jahren neben dem Bett liegt. Auf Seite vier steht eine alte Aufstellung.'],
 ['handy','ruhe','Du hast das Telefon für einen Abend in die Schublade gelegt. Vierzehn Anrufe, alle von Leuten, die nichts wollten.'],
 ['tee','ruhe','Tee, Decke, Stille. Um halb zehn fällt dir der perfekte Freistoßtrick ein. Um zehn ist er wieder weg.'],
 ['kegeln','leute','Kegelabend mit Busfahrer Lüdemann. Er nimmt nie die direkte Linie, kommt aber an.'],
 ['kneipe','leute','In der Kneipe erklärt dir jemand zwanzig Minuten lang, was der Trainer falsch macht. Beim Zahlen fragt er, was du beruflich so tust.'],
 ['treppe','leute','Du wolltest nur den Müll hinunterbringen. Es wurde ein Abend im Treppenhaus, mit Klappstühlen und Kartoffelsalat.'],
 ['freunde','leute','Alte Freunde waren da. Zwei Stunden kein Wort über Fußball, dann hat einer „Abseits“ gesagt.'],
 ['karten','leute','Kartenabend. Du hast beim Mischen Anweisungen gegeben und wurdest vom Tisch auf die Tribüne geschickt.'],
 ['spazieren','kopf','Langer Spaziergang. Auf dem Rückweg hast du mit Tannenzapfen eine Dreierkette gelegt. Nur kurz.'],
 ['kino','kopf','Kino, ein Liebesfilm. Du hast nach neunzig Minuten auf die Nachspielzeit gewartet und sie bekommen.'],
 ['rad','kopf','Du bist eine Stunde Rad gefahren. Dich hat eine Dame mit Einkaufskorb überholt. Sie hat gegrüßt.'],
 ['museum','kopf','Museum. Vor einem abstrakten Bild standest du sehr lange. Du bist sicher, dass es ein 4-2-3-1 ist.'],
 ['sterne','kopf','Du hast vom Balkon aus Sterne angesehen. Das Flutlicht von nebenan ist heller, aber die Sterne bewegen sich weniger hektisch.']];
// Der Kater kommt von selbst: nach so vielen Abenden (BALANCE.privat.kater) der nächste Teil
const KATER = [
 'Vor deinem Fenster sitzt ein Kater und schaut herein. Du kennst ihn nicht. Er tut, als wäre es umgekehrt.',
 'Der Kater sitzt jetzt auf der Fensterbank, innen. Das Fenster war zu. Du hast nicht weiter gefragt.',
 'Der Kater hat die Sofalehne bezogen. Du hast ihn „Nachspielzeit“ genannt, weil er kommt, wenn man denkt, der Abend sei vorbei.',
 'Nachspielzeit liegt jetzt mitten auf dem Sofa. Links von ihm ist noch ein Platz für dich, er hat ihn dir zugewiesen.',
 'Am Zaun hängt ein Zettel: „Kater entlaufen.“ Darunter steht in anderer Schrift: „Ach, lasst ihn. Er hat jetzt einen Trainer.“'];
// Ereignisse mit Entscheidung. wahl: [Knopf, Hinweis, Wirkung auf die Bedürfnisse und fans, Text, Andenken fürs Zimmer]. egal: das macht er, wenn niemand antwortet
const HEIMFALL = {
 altherren:{titel:'Herrn Tietjens Altherren', text:'Herr Tietjen steht mit zwei Bier vor der Tür. Seine Altherren brauchen für Sonntag einen Trainer. Durchschnittsalter 58, Laufbereitschaft nach Absprache.', egal:1, wahl:[
  ['Du machst es','Gesellschaft, aber keine Ruhe',{leute:14, ruhe:-6},'Ihr gewinnt 4:3. In der Kabine riecht es nach Franzbranntwein und großem Sport.','wimpel'],
  ['Nur die Taktik aufmalen','Von allem etwas',{leute:5, kopf:2},'Du malst ihnen ein hohes Pressing auf. Sie lachen sehr lange und hängen das Blatt ins Vereinsheim.']]},
 quiz:{titel:'Kneipenquiz', text:'Beim Quiz im „Anker“ fehlt am Tisch von Frau Lammers einer. Das Thema der Schlussrunde ist Fußball. Alle schauen dich an.', egal:2, wahl:[
  ['Mitspielen','Gesellschaft, mit Blamagegefahr',{leute:14, kopf:-4},'Zweiter Platz. Du hast alles gewusst, bis auf die Fußballfrage. Sie betraf dich.','quiz'],
  ['Zeugwart Pahl schicken','Du bleibst auf dem Sofa',{ruhe:8},'Pahl gewinnt allein gegen vier Tische. Die Schlussfrage war, wie viele Bälle in ein Netz passen.'],
  ['Heute nicht','Ändert wenig',{ruhe:3},'Durch das offene Fenster hörst du die Fragen trotzdem. Du hättest elf von zwölf gehabt, sagst du dem Fernseher.']]},
 lauf:{titel:'Der Volkslauf', text:'Frau Behrens hat dich zum Volkslauf angemeldet, zehn Kilometer. Sie sagt, es sei ein Versehen. Sie hat auch das Trikot schon bestellt.', egal:1, wahl:[
  ['Laufen','Macht den Kopf frei, kostet Kraft',{kopf:16, ruhe:-6},'Du kommst ins Ziel, vor dem Besenwagen und hinter einem Mann im Bananenkostüm. Die Medaille ist aus echtem Metall.','medaille'],
  ['Am Rand anfeuern','Gemütlich',{leute:6, kopf:3},'Du feuerst zwei Stunden lang an. Am Montag bist du heiserer als nach jedem Derby.']]},
 zeitung:{titel:'So wohnt der Trainer', text:'Die Lokalzeitung möchte eine Geschichte über dein Zuhause machen. Der Fotograf hätte in zehn Minuten Zeit. Auf dem Sofa liegt Wäsche.', egal:2, wahl:[
  ['Hereinbitten','Die Fans mögen es, die Ruhe ist hin',{ruhe:-10, leute:5, fans:1},'Die Überschrift lautet „Er lebt wie wir“. Auf dem Foto sieht man die Wäsche sehr gut.','zeitung'],
  ['Nur den Balkon zeigen','Ein höflicher Mittelweg',{ruhe:-3, leute:3},'Es erscheint ein Bild von dir neben einem Klappstuhl. Der Klappstuhl bekommt Zuschriften.'],
  ['Niemand zu Hause','Du verhältst dich still',{ruhe:4},'Du liegst zehn Minuten hinter dem Sofa. Der Fotograf winkt durchs Fenster und geht.']]},
 pakete:{titel:'Pakete fürs ganze Haus', text:'Seit du donnerstags zu Hause bist, nimmst du Pakete an. Heute sind es elf. Der Bote nennt dich beim Vornamen.', egal:0, wahl:[
  ['Alle annehmen','Du lernst das halbe Haus kennen',{leute:10, ruhe:-4},'Bis neun Uhr hat es elfmal geklingelt. Zwölf Leute waren da. Den letzten kannte keiner, er hat sich aber gut unterhalten.','pakete'],
  ['Zettel an die Tür: „Taktikbesprechung“','Ruhe',{ruhe:9},'Es hält alle ab. Nur Herr Tietjen klingelt und will wissen, ob er zuhören darf.']]},
 handwerker:{titel:'Der Handwerker kommt', text:'Der Wasserhahn tropft, der Handwerker kündigt sich an: zwischen acht und siebzehn Uhr. An welchem Tag, lässt er offen.', egal:1, wahl:[
  ['Selbst reparieren','Macht den Kopf frei, vermutlich nass',{kopf:10, ruhe:-5},'Der Hahn tropft nicht mehr. Dafür geht jetzt das Licht im Flur an, wenn man ihn aufdreht.'],
  ['Warten','Man kommt zum Nachdenken',{ruhe:5, kopf:-2},'Er kam. Er hat den Hahn angesehen, gepfiffen und einen neuen Termin gemacht, zwischen acht und siebzehn Uhr.'],
  ['Eimer darunter','Eine Übergangslösung',{ruhe:2},'Der Eimer hält. Du nennst es ein Unentschieden. Er tropft weiter, jetzt im Dreivierteltakt.']]},
 karaoke:{titel:'Karaoke mit der Geschäftsstelle', text:'Frau Behrens feiert Dienstjubiläum. Es gibt Schnittchen und eine Karaokeanlage. Zeugwart Pahl hat sich bereits eingesungen.', egal:1, wahl:[
  ['Singen','Das vergisst dir niemand',{leute:16, kopf:4, ruhe:-6},'Du triffst nicht jeden Ton, aber jeden im Raum. Busfahrer Lüdemann hat gefilmt und behauptet, der Akku sei leer gewesen.','mikro'],
  ['Nur Schnittchen','Gesellschaft ohne Risiko',{leute:8},'Pahl singt vier Balladen und widmet jede einem Trikotsatz. Du nimmst dir drei Schnittchen mit.']]},
 anruf:{titel:'Ein Anruf vom Verband', text:'Eine tiefe Stimme bietet dir am Telefon die Nationalmannschaft an. Im Hintergrund kichert jemand und ein Radiosender läuft.', egal:2, wahl:[
  ['Zusagen und verhandeln','Kopf frei, und die Fans hören mit',{kopf:12, fans:1},'Du verlangst einen Dienstwagen, drei Stürmer und Zeugwart Pahl. Der Moderator legt zuerst auf.'],
  ['Herrn Tietjen den Hörer geben','Gesellschaft',{leute:10},'Herr Tietjen sagt nach kurzer Bedenkzeit zu. Er wartet bis heute auf die Unterlagen.'],
  ['Auflegen','Ruhe',{ruhe:5},'Danach kannst du nicht einschlafen. Und wenn es doch der Verband war?']]},
 umzug:{titel:'Nur ein paar Kisten', text:'Ein alter Freund zieht um. „Nur ein paar Kisten“, schreibt er. Vierter Stock. Das Wort Klavier fällt erst im dritten Absatz.', egal:1, wahl:[
  ['Anpacken','Gesellschaft gegen Rücken',{leute:14, ruhe:-8},'Du hast das Klavier von unten eingewiesen, mit Gesten wie am Spielfeldrand. Es steht jetzt im vierten Stock, im richtigen Haus.','kiste'],
  ['Pizza für alle bestellen','Ein Zeichen des guten Willens',{leute:7},'Die Pizza war schneller oben als das Klavier. Man spricht mit Hochachtung von dir.']]}};
const ANDENKEN = {wimpel:'Wimpel der Altherren', quiz:'Quizpokal, zweiter Platz', medaille:'Medaille vom Volkslauf', zeitung:'Zeitungsseite „Er lebt wie wir“', pakete:'Pakete, die noch keiner abgeholt hat', mikro:'Mikrofon vom Jubiläum', kiste:'Umzugskiste, Inhalt unbekannt'};

const privatVon = S => (S.privat = S.privat || {ruhe:BALANCE.privat.start, leute:BALANCE.privat.start, kopf:BALANCE.privat.start, wahl:null, n:0, teil:{}, kater:0, ding:{}, z:{}, log:[], fall:null, zuletzt:0, saison:S.saison});
function privatAendern(x, w){ for(const k in BEDARF_PRIVAT) if(w[k]) x[k] = begrenzt(x[k]+w[k], 0, 100); }
function privatMerken(S, text){ const x = privatVon(S); x.log.push({s:S.saison, t:S.spieltag, text}); if(x.log.length>BALANCE.privat.log) x.log.shift(); }
// Ausgeglichenheit von 0 bis 100: Mittel aus Durchschnitt und schwächstem Wert, einseitig leben hilft also wenig
function privatLage(S){ const x = privatVon(S), w = Object.keys(BEDARF_PRIVAT).map(k=>x[k]); return (w.reduce((a,b)=>a+b,0)/w.length + Math.min(...w))/2; }
// Faktor auf die Wirkung von Lob, Kritik und Versprechen, die einzige Wirkung auf den Fußball
const privatFaktor = S => { const b = BALANCE.privat; return 1 + b.gespraech*begrenzt((privatLage(S)-b.mitte)/b.spanne, -1, 1); };

// Montag: Einführung, unbeantwortete Frage selbst entscheiden, vielleicht eine neue stellen, aber nicht in einer Woche mit Presseanfrage
function privatWoche(S, melden){
  const x = privatVon(S), b = BALANCE.privat, jetzt = zeitNr(S);
  if(x.saison!==S.saison){ x.saison = S.saison; privatAendern(x, {ruhe:b.sommer, leute:b.sommer, kopf:b.sommer}); }
  if(!x.intro){ x.intro = 1; x.zuletzt = jetzt; melden('privat', 'Du hast gestern in deinen Kühlschrank gesehen. Darin standen Senf und ein Taktikblatt. Ab sofort gehört dir der Donnerstagabend.'); return; }
  if(x.fall){ if(x.fall.t<S.spieltag || x.fall.s!==S.saison) melden('privat', heimEntscheiden(S)); return; }
  if(presseAnfrage(S) || jetzt-x.zuletzt<b.fallAbstand || Math.random()>=b.fall) return;
  const alt = k => x.z[k]||0, l = Object.keys(HEIMFALL).filter(k=>!alt(k) || jetzt-alt(k)>=b.ruhe); if(!l.length) return;
  const min = Math.min(...l.map(alt)), k = wahl(l.filter(y=>alt(y)===min));
  x.fall = {k, t:S.spieltag, s:S.saison}; x.zuletzt = x.z[k] = jetzt;
  melden('privat', `${HEIMFALL[k].titel}: Da wartet zu Hause eine Entscheidung auf dich.`);
}
// Antwort auf die offene Frage, ohne i entscheidet der Trainer im Spiel selbst. Liefert den Text
function heimEntscheiden(S, i){
  const x = privatVon(S), F = x.fall && HEIMFALL[x.fall.k]; x.fall = null; if(!F) return '';
  const [knopf,, w, text, ding] = F.wahl[i===undefined ? F.egal : i] || F.wahl[F.egal];
  privatAendern(x, w); if(w.fans) fanGefuehl(fansVon(S, vereinVon(S,S.eigen)), {stamm:w.fans, familie:w.fans});
  if(ding) x.ding[ding] = 1;
  privatMerken(S, `${F.titel}: ${knopf}. ${text}`);
  return `${F.titel}: ${text}`;
}
// Donnerstag: der freie Abend. Liefert den Text für die Trainingswoche
function privatAbend(S){
  const x = privatVon(S), b = BALANCE.privat, jetzt = zeitNr(S), keys = Object.keys(BEDARF_PRIVAT);
  keys.forEach(k=>{ x[k] *= 1-b.schwund; });
  const sp = S.spiele.find(s=>s.t===S.spieltag-1 && s.th!==null && (s.h===S.eigen || s.g===S.eigen)), d = sp ? (sp.h===S.eigen ? 1 : -1)*(sp.th-sp.tg) : 0;
  privatAendern(x, {kopf:d<0 ? -b.niederlage : d>0 ? b.sieg : 0, ruhe:-b.jeGespraech*termineVon(S).filter(y=>y.ok && y.t===S.spieltag && !y.wp).length});
  const n = x.wahl || keys.reduce((a,k)=>x[k]<x[a] ? k : a); x.n++;
  privatAendern(x, {[n]:b.abend});
  let text;
  if(x.kater<KATER.length && x.n>=b.kater[x.kater]) text = KATER[x.kater++];
  else {
    const offen = Object.keys(VORHABEN).filter(k=>VORHABEN[k].b===n && (x.teil[k]||0)<VORHABEN[k].teile.length), alt = k => x.z[k]||0;
    const k = offen.find(k=>x.teil[k]) || (offen.length ? wahl(offen) : null);
    if(k && Math.random()>=b.einzeln){ text = VORHABEN[k].teile[x.teil[k]||0]; x.teil[k] = (x.teil[k]||0)+1; }
    else { const l = ABEND.filter(a=>a[1]===n), min = Math.min(...l.map(a=>alt(a[0]))), a = wahl(l.filter(a=>alt(a[0])===min)); x.z[a[0]] = jetzt; text = a[2]; }
  }
  privatMerken(S, text);
  return text;
}
