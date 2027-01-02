// ================= Neue Fanartikel: Ideen, Entwicklung, Verkaufsstart, Auslauf (ohne Oberfläche, in Node ladbar) =================
// Alles hängt am Fanshop des Vereins: shop.entw = {ideen, seit, lauf}, shop.neu = {Schlüssel: {x, g, seit, urteil}}. Fehlt beides, wird es angelegt.
// x: wie gut der Artikel wirklich ankommt (1 = üblich), g: was der Assistent vermutet. Zahlen je Artikel stehen in BALANCE.fans.neuheit.
const NEUHEIT = {
  ente:    {name:'Quietscheente', idee:'Schwimmt oben, egal wie die Tabelle aussieht.', w:{familie:1.5}, hit:'In den Badewannen der Stadt herrscht Hochbetrieb.', flop:'Der Zeugwart hat jetzt sehr viele Enten.'},
  brett:   {name:'Frühstücksbrett „Taktiktafel“', idee:'Butter im Zentrum, Marmelade kommt über die Flügel.', w:{stamm:1}, hit:'Die halbe Stadt frühstückt jetzt im 4-4-2.', flop:'Die Leute schmieren ihr Brot lieber ohne Matchplan.'},
  zwerg:   {name:'Gartenzwerg im Trikot', idee:'Steht tief, steht sicher, meckert nie über seine Einsatzzeit.', w:{stamm:1.5}, hit:'In den Vorgärten steht die Abwehr.', flop:'Er steht jetzt vor allem im Lager. Sehr diszipliniert.'},
  schuerze:{name:'Grillschürze „Grillmeister“', idee:'Der einzige Meistertitel, den man im Garten holen kann.', w:{stamm:1.5}, hit:'Am Wochenende raucht es in jeder zweiten Einfahrt.', flop:'Die Fans grillen offenbar im Trikot.'},
  latschen:{name:'Badelatschen', idee:'Für alle, die auch im Freibad Flagge zeigen wollen.', w:{familie:1}, hit:'Am Beckenrand sind deine Farben klar in der Überzahl.', flop:'Der linke drückt. Der rechte leider auch.'},
  strampler:{name:'Babystrampler „Probetraining“', idee:'Nachwuchsarbeit beginnt in Größe 56.', w:{familie:2.5}, hit:'Die Geburtsstation hat nachbestellt.', flop:'Die Zielgruppe schläft beim Einkaufen meistens ein.'},
  pulli:   {name:'Weihnachtspulli', idee:'So hässlich, dass ihn jeder haben will. Hofft jedenfalls die Strickerei.', w:{stamm:1.5, familie:1}, hit:'Unter den Bäumen der Stadt kratzt es gewaltig.', flop:'Er war leider doch nur hässlich.'},
  kalender:{name:'Adventskalender', idee:'24 Türchen, dahinter Schokolade und elf Mannschaftsfotos.', w:{familie:2.5}, hit:'Am 3. Dezember sind bei den meisten schon alle Türchen offen.', flop:'Hinter jedem Türchen steckt die Hoffnung auf nächstes Jahr.'},
  bett:    {name:'Bettwäsche', idee:'Schlafen wie nach einem Auswärtssieg.', w:{familie:1.5}, hit:'Abends geht in den Kinderzimmern freiwillig das Licht aus.', flop:'Offenbar träumen die Leute lieber neutral.'},
  puzzle:  {name:'Stadionpuzzle, 1.000 Teile', idee:'Davon 600 Teile Rasen. Für Geduldige.', w:{familie:1.5}, hit:'Ganze Familien suchen gemeinsam den Elfmeterpunkt.', flop:'Beim 400. grünen Teil geben die meisten auf.'},
  hund:    {name:'Hundetrikot', idee:'Läuft jedem Ball nach und hört auf Kommandos. Damit ist er manchem voraus.', w:{stamm:1, familie:1}, hit:'Im Stadtpark laufen Doppelsechsen auf vier Pfoten.', flop:'Die Hunde sind einverstanden, die Halter nicht.'},
  toaster: {name:'Toaster mit Wappen', idee:'Brennt das Vereinswappen ins Weißbrot. Technisch der letzte Schrei.', w:{stamm:1.5}, hit:'So beliebt war angebranntes Brot noch nie.', flop:'Das Wappen sieht auf Toast aus wie das vom Nachbarverein.'},
  socken:  {name:'Glückssocken', idee:'Waschen auf eigene Gefahr, solange die Serie hält.', w:{kurve:1}, hit:'In der Kurve wird seit Wochen nicht gewaschen. Man riecht es.', flop:'Glück haben sie bisher niemandem gebracht, der Kasse auch nicht.'},
  poncho:  {name:'Regenponcho', idee:'Für das Wetter, das bei Heimspielen angeblich immer nur auf der Gegenseite herrscht.', w:{kurve:1.5}, hit:'Bei Nieselregen leuchtet die ganze Tribüne.', flop:'Echte Fans werden nass und reden danach darüber.'},
  oeffner: {name:'Flaschenöffner mit Torjubel', idee:'Bei jeder Flasche jubelt der Stadionsprecher. Bei jeder.', w:{kurve:2}, hit:'Auf den Partys der Stadt fallen im Minutentakt Tore.', flop:'Nach der dritten Flasche wird er meistens versteckt.'},
  quartett:{name:'Mannschaftsquartett', idee:'Sticht mit Ballkontakten, Schuhgröße und Friseurbesuchen.', w:{familie:2}, hit:'Auf den Schulhöfen zählt nur noch die Schuhgröße des Torwarts.', flop:'Der Ersatztorwart liegt bei allen als Letzter auf dem Tisch.'},
  kissen:  {name:'Sitzkissen', idee:'Weil ein 0:0 im Januar auch von unten kalt ist.', w:{stamm:2}, hit:'Die Haupttribüne sitzt weicher als mancher Trainerstuhl.', flop:'Wer friert, steht eben auf.'}};
const artWert = k => BALANCE.fans.artikel[k] || BALANCE.fans.neuheit[k];
const artName = k => ARTIKEL[k] || NEUHEIT[k].name;
const sortiment = s => [...Object.keys(ARTIKEL), ...Object.keys(s.neu||{}).filter(k=>NEUHEIT[k])];
const artZeit = (S, t) => S.saison*34 + Math.round(kalTag(t===undefined ? S.spieltag : t)); // läuft über die Sommerpause durch
const artikelNeu = (S, v) => (shopVon(S,v).neu || {});
const artikelAlter = (S, n, t) => Math.max(0, artZeit(S,t) - n.seit);
// Reiz des Neuen: zum Start am größten, dann flaut er ab
const neuReiz = alter => { const b = BALANCE.fans.entwicklung; return Math.max(b.reizMin, b.reizStart*Math.exp(-alter/b.reizDauer)); };
const nachWeihnachten = (k, n, t) => BALANCE.fans.neuheit[k].zeit==='weihnachten' && t>WINTER;
const laeuftAusArtikel = (S, k, n, t) => artikelAlter(S,n,t)>=BALANCE.fans.entwicklung.auslauf || nachWeihnachten(k,n,t===undefined ? S.spieltag : t);
function neuFaktor(S, v, k, t, plan){ // plan: Schätzung des Assistenten, solange der Artikel sich noch nicht gezeigt hat
  const n = artikelNeu(S,v)[k]; if(!n) return 0;
  return (plan && !n.urteil ? n.g : n.x)*neuReiz(artikelAlter(S,n,t))*BALANCE.fans.entwicklung.nachfrage;
}
// Ideen, über die noch niemand entschieden hat. Liefert, wie viele Spieltage sie noch auf dem Tisch liegen, sonst 0. e.weg: diese drei hat der Manager abgelehnt
function ideenFrist(S, v){
  const s = shopVon(S,v), e = s.entw, b = BALANCE.fans.entwicklung;
  if(!e || e.lauf || !e.ideen.length || e.weg===e.seit || Object.keys(s.neu||{}).length>=b.plaetze) return 0;
  let n = 1; while(n<b.pause && artZeit(S, S.spieltag+n-1)+1-e.seit<b.pause) n++;
  return n;
}
const ARTZEIT = {immer:'geht das ganze Jahr', sommer:'läuft im Sommer', winter:'läuft im Winter', weihnachten:'nur vor Weihnachten'};
function neuSaisonFaktor(k, t){
  const z = BALANCE.fans.neuheit[k].zeit;
  if(z==='sommer') return t<=6 || t>=27 ? 1.7 : 0.6;
  if(z==='winter') return t>=10 && t<=23 ? 1.6 : 0.5;
  t = kalTag(t);
  if(z==='weihnachten') return t>=12 && t<=17 ? 2.6 : t>=8 && t<=11 ? 0.8 : 0.1;
  return t>=14 && t<=17 ? 1.4 : 1;
}

// ----- Ideen: hin und wieder drei Vorschläge -----
function entwicklungVon(S, v){
  const s = shopVon(S,v); s.neu = s.neu || {};
  if(!s.entw){ s.entw = {ideen:[], seit:0, lauf:null}; ideenSammeln(S, v); }
  return s.entw;
}
function ideenSammeln(S, v, t){ // t: Spieltag, vor dem die Ideen auf den Tisch kommen
  const s = shopVon(S,v), e = s.entw, b = BALANCE.fans.entwicklung, tag = t===undefined ? S.spieltag : t, jetzt = tag>SPIELTAGE ? tag-SPIELTAGE : tag, alt = e.ideen.map(i=>i.k);
  const passt = k => { const N = BALANCE.fans.neuheit[k], da = jetzt+N.dauer; return !s.neu[k] && !(e.lauf && e.lauf.k===k) && (N.zeit==='immer' || (N.zeit==='sommer' ? da<=4 || da>=24 : N.zeit==='winter' ? da>=8 && da<=18 : da>=9 && da<=15)); };
  let pool = Object.keys(NEUHEIT).filter(passt); const frisch = pool.filter(k=>!alt.includes(k) && !(s.hatte||[]).includes(k));
  if(frisch.length>=3) pool = frisch;
  const genau = b.schaetzung[shopStufe(S)];
  e.ideen = []; e.seit = artZeit(S,tag);
  while(e.ideen.length<3 && pool.length){ const k = wahl(pool); pool = pool.filter(y=>y!==k);
    const x = Math.round((b.reizVon + (Math.random()+Math.random())/2*(b.reizBis-b.reizVon))*100)/100;
    e.ideen.push({k, x, g:Math.round(Math.max(0.3, x+zufall(-genau,genau))*100)/100}); }
}
// Kosten für Entwurf und Erstauflage, der Entwurf wächst mit der Größe des Stadions
function entwicklungsAngebot(S, v, k){
  const N = BALANCE.fans.neuheit[k], entwurf = Math.round(N.entwurf*begrenzt(v.plaetze/40000,0.4,1.6)/500)*500, menge = Math.max(50, Math.round(N.rate*v.plaetze*BALANCE.fans.entwicklung.erstauflage/50)*50);
  const da = (S.spieltag>SPIELTAGE ? S.spieltag-SPIELTAGE : S.spieltag)+N.dauer, naechste = S.spieltag>SPIELTAGE || da>SPIELTAGE;
  return {entwurf, menge, kosten:Math.round((entwurf+menge*N.einkauf)/500)*500, dauer:N.dauer, ab:da>SPIELTAGE ? da-SPIELTAGE : da, naechste, zuSpaet:N.zeit==='weihnachten' && !naechste && da>16};
}
function entwicklungSperre(S, v){
  const e = entwicklungVon(S,v);
  if(amSpieltag(S)) return 'Während des Spiels geht das nicht.';
  if(e.lauf) return 'Es ist schon ein Artikel in Arbeit.';
  if(Object.keys(shopVon(S,v).neu).length>=BALANCE.fans.entwicklung.plaetze) return 'Das Regal ist voll. Nimm erst einen neuen Artikel aus dem Sortiment.';
  return '';
}
function artikelEntwickeln(S, v, k){
  const e = entwicklungVon(S,v), i = e.ideen.find(y=>y.k===k), sperre = entwicklungSperre(S,v);
  if(!i) return 'Diese Idee liegt nicht mehr auf dem Tisch.';
  if(sperre) return sperre;
  const a = entwicklungsAngebot(S,v,k); if(a.kosten>v.konto) return `Dafür fehlt das Geld (${tsdT(a.kosten)}).`;
  v.konto -= a.kosten; S.buchungen.push({t:S.spieltag, text:`Neuer Fanartikel: ${NEUHEIT[k].name}`, betrag:-a.kosten, k:'Fanartikel'});
  e.lauf = {...i, menge:a.menge, fertig:artZeit(S)+a.dauer}; e.ideen = []; e.seit = artZeit(S);
  return `${NEUHEIT[k].name} geht in die Entwicklung.`;
}
const restErloes = (S, v, k) => Math.round((shopVon(S,v).lager[k]||0)*artWert(k).einkauf*BALANCE.fans.restposten);
function artikelStreichen(S, v, k, t){
  const s = shopVon(S,v); if(!s.neu || !s.neu[k]) return 'Den Artikel gibt es nicht mehr.';
  const geld = restErloes(S,v,k), n = s.lager[k]||0;
  if(geld){ v.konto += geld; S.buchungen.push({t:t===undefined ? S.spieltag : t, text:`Restposten ${n.toLocaleString('de-DE')} × ${NEUHEIT[k].name}`, betrag:geld, k:'Fanartikel'}); }
  delete s.neu[k]; delete s.lager[k]; delete s.preis[k];
  return `${NEUHEIT[k].name} ist aus dem Sortiment${geld ? `, der Rest brachte ${euroT(geld)}` : ''}.`;
}
// Nach jedem Spieltag: fertige Artikel ins Regal, Urteil der Fans, neue Ideen
function artikelSpieltag(S, v, t){
  const s = shopVon(S,v), neuAn = !s.entw, e = entwicklungVon(S,v), b = BALANCE.fans.entwicklung, st = shopStufe(S), morgen = artZeit(S,t)+1;
  const melden = (text, typ) => S.nachrichten.push({t, text, typ:typ||'shop'});
  for(const k of Object.keys(s.neu)){ const n = s.neu[k], N = NEUHEIT[k]; if(!N) continue;
    if(!n.urteil && morgen-n.seit>=2){ // zwei Spieltage im Regal, dabei war ein Heimspiel
      n.urteil = n.x>=b.renner ? 'renner' : n.x<b.flop ? 'flop' : 'solide';
      if(n.urteil==='renner') melden(`${N.name}: ein Renner im Fanshop! ${N.hit}`);
      else if(n.urteil==='flop') melden(`${N.name}: bleibt im Regal liegen. ${N.flop}`);
    }
    if(st && s.auto && laeuftAusArtikel(S,k,n,t+1) && (!s.lager[k] || nachWeihnachten(k,n,t+1) || morgen-n.seit>=b.auslauf+8)){
      const r = restErloes(S,v,k); artikelStreichen(S,v,k,t);
      melden(`${STAB.fanartikel.namen[st-1]} hat Platz im Regal gemacht: ${N.name} ist raus${r ? `, der Rest brachte ${euroT(r)}` : ''}.`); }
  }
  if(e.lauf && e.lauf.fertig<=morgen){
    const {k, x, g, menge} = e.lauf; e.lauf = null;
    s.neu[k] = {x, g, seit:morgen}; s.lager[k] = menge; s.preis[k] = BALANCE.fans.neuheit[k].preis;
    s.hatte = [...(s.hatte||[]).filter(y=>y!==k), k].slice(-9);
    fanGefuehl(fansVon(S,v), NEUHEIT[k].w);
    melden(`Neu im Fanshop: ${NEUHEIT[k].name}. ${menge.toLocaleString('de-DE')} Stück liegen im Regal.`);
  }
  if(!e.lauf && (neuAn || morgen-e.seit>=b.pause)){
    if(!neuAn) ideenSammeln(S, v, t+1);
    if(e.ideen.length && Object.keys(s.neu).length<b.plaetze) melden(`${st ? `${STAB.fanartikel.namen[st-1]} hat` : 'Im Ideenkasten liegen'} neue Einfälle für den Fanshop: ${e.ideen.map(i=>NEUHEIT[i.k].name).join(', ')}.`, 'shopidee');
  }
}
