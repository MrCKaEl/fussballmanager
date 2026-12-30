// ================= Stadionausbau: Tribünen, Einrichtungen, Baustellen (ohne Oberfläche, in Node ladbar) =================
// Alle Daten hängen am Verein (v.stadion) und werden bei Bedarf angelegt. Stellschrauben stehen in BALANCE.stadion.
// v.plaetze bleibt die Gesamtzahl der Plätze. Vereine ohne v.stadion (Computergegner) rechnen wie bisher.
const TRIBUENE = {haupt:'Haupttribüne', gegen:'Gegengerade', kurve:'Heimkurve', gast:'Gästekurve'};
const PLATZART = {sitz:'Sitzplätze', steh:'Stehplätze'};
const EINRICHTUNG = {
  logen:{name:'Logen', stufen:['Ein paar Logen','Logenrang mit Büfett','Businessbereich mit Blick aufs Feld'], text:'Firmen mieten sich ein. Geld bei jedem Heimspiel, unabhängig vom Ergebnis.'},
  gastro:{name:'Gastronomie', stufen:['Frische Bratwurst statt Automat','Kioske auf allen Seiten','Fanmeile mit Biergarten'], text:'Jeder Zuschauer lässt mehr Geld da. Familien freuen sich über kürzere Schlangen.'},
  anbindung:{name:'Anreise', stufen:['Größerer Parkplatz','Eigene Bushaltestelle','Bahnhof vor der Tür'], text:'Mehr Leute machen sich auf den Weg, auch aus dem Umland.'},
  dach:{name:'Dach', stufen:['Dach über beiden Geraden','Dach rundum','Tiefes Dach mit guter Akustik','Schließbares Dach über dem Spielfeld'], text:'Im Winter bleiben weniger Fans zu Hause, und die Gesänge hallen lauter.'},
  licht:{name:'Flutlicht', stufen:['LED-Strahler','Doppelt so viele Strahler','Lichtshow zum Einlauf'], text:'Für Abendspiele in bester Qualität zahlt das Fernsehen einen Zuschlag.'},
  ecken:{name:'Ecken', stufen:['Zwei Ecken geschlossen','Rundum geschlossen'], text:'Neue Sitzplätze zwischen den Tribünen, und der Lärm bleibt im Stadion.'},
  tafel:{name:'Videowand', stufen:['Videowand über der Gästekurve','Zwei große Videowände'], text:'Werbung vor dem Anpfiff bringt Geld bei jedem Heimspiel.'},
  fassade:{name:'Fassade', stufen:['Neue Außenhaut'], text:'Der erste Eindruck auf dem Weg zum Spiel.'},
  vorplatz:{name:'Vorplatz', ort:'gelaende', stufen:['Allee mit Bänken','Fanmeile mit Buden','Brunnen mit Wahrzeichen'], text:'Die Leute kommen früher und bleiben länger. Dabei lassen sie Geld da.'}};
// Bauarten: Die erste gilt, solange nichts gewählt ist. Wirkung und Preis stehen in BALANCE.stadion.form
const FORM = {
  dach:{stahl:{name:'Stahl', text:'Klassisch und am lautesten.'}, glas:{name:'Glas', text:'Lässt Licht auf den Rasen, auch als tiefes Dach.'}, zelt:{name:'Zeltdach', text:'Weiße Membran an Masten. Günstig, aber leiser.'}, solar:{name:'Solardach', text:'Teurer, spart dafür jeden Spieltag Strom.'}},
  licht:{mast:{name:'Gerade Masten', text:'Vier Masten, wie sie immer schon waren.'}, schraeg:{name:'Schräge Masten', text:'Lehnen sich über das Spielfeld und sind weit zu sehen.'}, ring:{name:'Lichtband', text:'Strahler an der Dachkante, ganz ohne Masten. Braucht ein Dach rundum.'}},
  fassade:{klinker:{name:'Klinker', text:'Das Stammpublikum mag es bodenständig.'}, farben:{name:'Vereinsfarben', text:'Die Kurve ist begeistert.'}, led:{name:'Leuchtfassade', text:'Leuchtet abends und zeigt Werbung gegen Geld.'}},
  vorplatz:{ball:{name:'Riesenball', text:'Ein Ball aus Stein, beliebt für Fotos.'}, pokal:{name:'Pokal', text:'Manche nennen ihn Zuversicht, andere Größenwahn.'}, kicker:{name:'Kickerfigur', text:'Rot lackiert war nicht zu bekommen, also in Vereinsfarben.'}}};
const formVon = (v, k) => FORM[k] ? (v.stadion && v.stadion.form && v.stadion.form[k]) || Object.keys(FORM[k])[0] : undefined;
const BAUPECH = ['Die Bagger stoßen auf eine alte Fliegerbombe. Entschärft ist sie, der Zeitplan nicht.','Unter der Tribüne wohnen Fledermäuse. Der Naturschutz bittet um Geduld.','Der Beton kam pünktlich, nur leider im falschen Stadion an.','Der Statiker hat noch einmal nachgerechnet und wurde blass.','Der Kranführer hatte Karten für das Auswärtsspiel. Der Kran stand still.'];
const BAUGLUECK = ['Die Bauarbeiter sind Fans und haben eine Nachtschicht eingelegt.','Trockenes Wetter, gute Laune, der Polier meldet Vorsprung.'];

const TRIB_ANTEIL = {haupt:0.3, gegen:0.3, kurve:0.22, gast:0.18};
function stadionVon(v){
  if(v.stadion) return gelaendeErgaenzen(v.stadion);
  const trib = {}; let rest = v.plaetze;
  for(const k of ['gegen','kurve','gast']){ trib[k] = Math.round(v.plaetze*TRIB_ANTEIL[k]/100)*100; rest -= trib[k]; }
  trib.haupt = rest;
  // basis: Plätze zu Beginn, steh/sitz: seither dazugebaut, zulauf: Faktor auf das Einzugsgebiet, neugier: Heimspiele mit Andrang nach einer Eröffnung
  return v.stadion = gelaendeErgaenzen({trib, basis:v.plaetze, sitz:0, steh:0, stufe:{logen:0, gastro:0, anbindung:0, dach:0}, bau:[], zulauf:1, neugier:0, letzte:null, log:[]});
}
const einrichtung = (v, k) => v.stadion ? v.stadion.stufe[k] || 0 : 0;

// ----- Nachfrage -----
// So viele Plätze trägt das Umland. Darüber bleiben neue Plätze oft leer
const einzugsgebiet = v => { const b = BALANCE.stadion, st = v.stadion;
  return Math.round(Math.max((v.ansehen-b.gebietAb)*b.gebietJeAnsehen, (st ? st.basis : v.plaetze)*b.gebietMin)*(st ? st.zulauf : 1)/100)*100; };
// So viele Leute wollen im Mittel kommen, unabhängig von der Größe des Stadions. Plätze über dem Einzugsgebiet ziehen nur noch wenige zusätzlich an
function nachfrageBasis(v, plus){ // plus: {sitz, steh} zum Durchrechnen eines Ausbaus
  const st = v.stadion, gebiet = einzugsgebiet(v); if(!st && !plus) return gebiet;
  const b = BALANCE.stadion, sitz = (st ? st.sitz : 0)+((plus&&plus.sitz)||0), steh = (st ? st.steh : 0)+((plus&&plus.steh)||0);
  return gebiet + steh*(b.zugSteh-1) + Math.max(0, (st ? st.basis : v.plaetze)+sitz+steh-gebiet)*b.zugAussen;
}
// Anteil davon, der zu einem Ligaspiel kommen will. gast: Ansehen des Gegners
const grundAndrang = (v, gast) => { const a = BALANCE.stadion.andrang; return a.sockel + a.eigen*v.ansehen/100 + a.gast*gast/100; };
// Ordner, Nahverkehr und Reinigung je Zuschauer
const spielKosten = (v, sp) => (sp && istPokal(sp) ? fairerPreis(v)*wbWerte(sp).duldung*vvAnteilVerein(sp) : fairerPreis(v))*BALANCE.stadion.spielbetrieb; // in Europa ist mehr Aufwand, im Pokal zahlt der Gegner die Hälfte
// Während des Baus ist die halbe Tribüne gesperrt
const gesperrtePlaetze = v => v.stadion ? v.stadion.bau.reduce((a,x)=> a + (x.trib ? Math.round(v.stadion.trib[x.trib]*BALANCE.stadion.sperrung/100)*100 : 0), 0) + (v.stadion.sperre ? v.stadion.sperre.n : 0) : 0; // sperre: {n: Plätze, t: Spieltage}, siehe js/vorfall.js
const platzAngebot = v => v.plaetze - gesperrtePlaetze(v);
const platzBeim = (sp, v) => sp.pl || v.plaetze; // Plätze am Tag des Spiels
function stadionAndrang(v, t){
  if(!v.stadion) return 1;
  const b = BALANCE.stadion, winter = t>=11 && t<=22;
  return (1 + b.anbindung*einrichtung(v,'anbindung'))*(winter ? 1 + b.dachWinter*einrichtung(v,'dach') : 1)*(v.stadion.neugier>0 ? 1 + b.neugier : 1)*(1 + hausWirkung(v,'parkhaus'));
}
// Zuschauer aus der Auslastung, die Ansehen, Preis und Stimmung ergeben
const stadionWille = (v, ausl, t) => nachfrageBasis(v)*Math.max(ausl,0.3)*stadionAndrang(v, t); // so viele wollen kommen, auch wenn der Platz nicht reicht
function besuchBerechnen(S, v, ausl, sp){
  const kap = platzAngebot(v), wille = stadionWille(v, ausl, sp.t), [z, will] = sp.vv ? vorverkaufEnde(S, v, sp, wille, kap) : [Math.round(Math.min(wille, kap)/10)*10, wille];
  return {z, will, kap};
}
function stadionBesuch(S, v, ausl, sp){
  const st = v.stadion, {z, will, kap} = besuchBerechnen(S, v, ausl, sp);
  if(st){ st.letzte = {t:sp.t, will:Math.round(will/100)*100, kap}; if(kap!==v.plaetze || st.sitz || st.steh || st.bau.length) sp.pl = kap; if(st.neugier>0) st.neugier--; rasenSpiel(v, sp); }
  return z;
}
// Aufschlag auf den Heimvorteil: neue Stehplätze und Dach machen es lauter
const stadionLaut = v => !v.stadion ? 0 : Math.min(BALANCE.stadion.lautSteh*v.stadion.steh/1000, BALANCE.stadion.lautMax) + BALANCE.stadion.lautDach*einrichtung(v,'dach')*BALANCE.stadion.form.dach[formVon(v,'dach')].laut + BALANCE.stadion.lautEcken*einrichtung(v,'ecken');
// Neue Stehplätze kosten weniger Eintritt: Faktor auf die Tageskasse
const eintrittFaktor = v => v.stadion && v.stadion.steh ? 1 - (1-BALANCE.stadion.stehPreis)*v.stadion.steh/v.plaetze : 1;

// ----- Bauen -----
const groessenFaktor = v => begrenzt(v.plaetze/40000, 0.4, 2);
const geplantePlaetze = v => v.plaetze + stadionVon(v).bau.reduce((a,x)=>a+(x.menge||0),0);
const bauGerundet = x => Math.round(x/10000)*10000;
function tribuenenAngebot(S, v, trib, art, menge){
  const b = BALANCE.stadion, s = b.ausbau[menge];
  return {trib, art, menge, dauer:s.dauer, kosten:bauGerundet(menge*b.preis[art]*s.faktor*(1+Math.max(0, geplantePlaetze(v)-40000)/100000)*bauRabatt(S,v))};
}
// form: gewünschte Bauart, umbau: nur die Bauart wechseln, die Stufe bleibt
function einrichtungsAngebot(S, v, was, form, umbau){
  const n = stadionVon(v).stufe[was], b = BALANCE.stadion, E = b.einrichtung[was], jetzt = formVon(v, was), f = FORM[was] && FORM[was][form] ? form : jetzt, preis = f ? b.form[was][f].preis : 1;
  const kosten = x => bauGerundet(x*preis*groessenFaktor(v)*bauRabatt(S,v));
  if(umbau || n>=E.kosten.length) return !n || f===jetzt ? null : {was, stufe:n, form:f, umbau:true, dauer:b.umbau.dauer, kosten:kosten(E.kosten.slice(0,Math.min(n,3)).reduce((a,x)=>a+x,0)*b.umbau.anteil)};
  return {was, stufe:n+1, ...(f ? {form:f} : {}), ...(was==='ecken' ? {art:'sitz', menge:Math.round(begrenzt(v.plaetze*b.eckenPlaetze, 600, 3000)/100)*100} : {}), dauer:E.dauer[n], kosten:kosten(E.kosten[n])};
}
// Was Flutlicht, Videowand, Vorplatz, Leuchtfassade und Solardach einbringen: je Heimspiel und je Spieltag
function extraErloes(v, was, n, form){
  const b = BALANCE.stadion, gr = groessenFaktor(v), rund = x => Math.round(x/100)*100;
  return {heim:rund(((b.heimErloes[was]||[])[n]||0)*gr*v.ansehen/60 + (n && was==='fassade' && form==='led' ? b.ledErloes*gr : 0)), woche:rund(was==='dach' && form==='solar' ? b.solarErloes[n]*gr : 0)};
}
const extrasSumme = (v, art) => v.stadion ? Object.keys(EINRICHTUNG).reduce((a,k)=>a+extraErloes(v, k, einrichtung(v,k), formVon(v,k))[art], 0) : 0;
const bauKreditOffen = S => (S.kredite||[]).filter(k=>k.bau).reduce((a,k)=>a+k.rest,0);
function bauFinanzierung(kosten){
  const b = BALANCE.stadion.kredit, anzahlung = bauGerundet(kosten*b.anzahlung), summe = kosten-anzahlung, rest = Math.round(summe*(1+b.zins));
  return {anzahlung, summe, rest, rate:Math.ceil(rest/b.raten/1000)*1000};
}
function bauSperre(S, v, a, kredit){
  const b = BALANCE.stadion, st = stadionVon(v);
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(schuldenStufe(S)>=2) return 'Ausgabensperre: Der Vorstand genehmigt keine Bauten, solange das Konto im Minus ist.';
  if(a.trib){
    if(st.bau.some(x=>x.trib)) return 'Es wird schon an einer Tribüne gebaut.';
    if(a.art==='steh' && !['kurve','gast'].includes(a.trib)) return 'Stehplätze gibt es nur in den Kurven.';
    if(st.trib[a.trib]+a.menge>b.tribMax) return `Mehr als ${b.tribMax.toLocaleString('de-DE')} Plätze passen auf diese Seite nicht.`;
    if(geplantePlaetze(v)+a.menge>b.maximum) return `Mehr als ${b.maximum.toLocaleString('de-DE')} Plätze genehmigt die Stadt nicht.`;
  } else if(a.haus){
    if(st.bau.some(x=>x.haus)) return 'Auf dem Gelände wird schon gebaut.';
    if(a.platz<0) return 'Kein Bauplatz frei. Grundstück kaufen oder etwas abreißen.';
  } else {
    if(st.bau.some(x=>x.was)) return 'Es entsteht schon eine Einrichtung.';
    if(a.form==='ring' && st.stufe.dach<2) return 'Das Lichtband braucht ein Dach rundum.';
    if(a.was==='dach' && a.stufe===4 && !a.umbau && st.stufe.ecken<2) return 'Erst müssen alle Ecken geschlossen sein.';
    if(a.menge && geplantePlaetze(v)+a.menge>b.maximum) return `Mehr als ${b.maximum.toLocaleString('de-DE')} Plätze genehmigt die Stadt nicht.`;
  }
  if(kredit && bauKreditOffen(S)>0) return 'Erst den laufenden Baukredit abzahlen.';
  if((kredit ? bauFinanzierung(a.kosten).anzahlung : a.kosten) > freiesGeld(S)) return 'Dafür fehlt das Geld.';
  return '';
}
const bauKurz = x => x.trib ? TRIBUENE[x.trib] : x.haus ? HAUS[x.haus].name : EINRICHTUNG[x.was].name;
const bauName = x => x.haus ? `${HAUS[x.haus].name}: ${HAUS[x.haus].stufen[x.stufe-1]}` : x.trib ? `${TRIBUENE[x.trib]}, ${x.menge.toLocaleString('de-DE')} ${PLATZART[x.art]}` : x.umbau ? `${EINRICHTUNG[x.was].name}: Umbau, ${FORM[x.was][x.form].name}` : `${EINRICHTUNG[x.was].name}: ${EINRICHTUNG[x.was].stufen[x.stufe-1]}${x.form && (x.was!=='vorplatz' || x.stufe>2) ? `, ${FORM[x.was][x.form].name}` : ''}`;
function bauStarten(S, v, a, kredit){
  const sperre = bauSperre(S, v, a, kredit); if(sperre) return sperre;
  const {kosten, ...x} = a, f = kredit && bauFinanzierung(kosten), zahlen = f ? f.anzahlung : kosten;
  v.konto -= zahlen; S.buchungen.push({t:S.spieltag, text:`Bau ${bauName(a)}${f?' (Anzahlung)':''}`, betrag:-zahlen, k:'Stadionbau'});
  if(f) (S.kredite = S.kredite||[]).push({summe:f.summe, rest:f.rest, rate:f.rate, bau:true});
  stadionVon(v).bau.push({...x, rest:a.dauer});
  return `Der Bau beginnt: ${bauName(a)}.`;
}
function bauMelden(S, v, text){
  const st = v.stadion; st.log.unshift({s:S.saison, t:Math.min(S.spieltag,SPIELTAGE), text}); st.log.length = Math.min(st.log.length, 8);
  nachrichtAn(S, v.id, text, 'stadion');
}
function bauFertig(S, v, x){
  const st = v.stadion, f = fansVon(S,v);
  if(x.trib){
    st.trib[x.trib] += x.menge; st[x.art] += x.menge; v.plaetze += x.menge; st.neugier = BALANCE.stadion.neugierSpiele;
    fanGefuehl(f, x.art==='steh' ? {kurve:6, stamm:2} : {stamm:4, familie:3});
    bauMelden(S, v, `${TRIBUENE[x.trib]} eröffnet: ${x.menge.toLocaleString('de-DE')} neue ${PLATZART[x.art]}, das Stadion fasst jetzt ${v.plaetze.toLocaleString('de-DE')} Zuschauer.`);
  } else if(x.haus){
    const h = st.haus.find(q=>q.k===x.haus); if(h){ h.n = x.stufe; if(x.stil) h.s = x.stil; } else st.haus.push({p:x.platz, k:x.haus, n:x.stufe, s:x.stil});
    fanGefuehl(f, {shop:{familie:2}, museum:{stamm:3}, hotel:{kurve:-2}, fanhaus:{kurve:5}}[x.haus]||{stamm:1});
    bauMelden(S, v, `${HAUS[x.haus].name} eröffnet: ${HAUS[x.haus].stufen[x.stufe-1]}.`);
  } else {
    st.stufe[x.was] = x.stufe; if(x.form) st.form[x.was] = x.form;
    if(x.menge){ st[x.art] += x.menge; v.plaetze += x.menge; st.neugier = BALANCE.stadion.neugierSpiele; }
    const freude = {logen:{kurve:-3}, gastro:{stamm:2, familie:4}, anbindung:{stamm:3, familie:3}, dach:{kurve:4, stamm:2}, licht:{kurve:2, familie:1}, ecken:{kurve:3, stamm:2}, tafel:{familie:3}, fassade:{klinker:{stamm:4}, farben:{kurve:4}, led:{familie:3}}[x.form], vorplatz:{familie:3, stamm:1}}[x.was];
    if(!x.umbau) fanGefuehl(f, freude);
    bauMelden(S, v, `${bauName(x)}. Alles fertig${x.menge?`, das Stadion fasst jetzt ${v.plaetze.toLocaleString('de-DE')} Zuschauer`:''}.${x.was==='logen'?' Die Kurve pfeift auf die Häppchen.':''}`);
  }
}
const bauAbschliessen = (S, v) => { const st = v.stadion, fertig = st.bau.filter(x=>x.rest<=0); st.bau = st.bau.filter(x=>x.rest>0); fertig.forEach(x=>bauFertig(S,v,x)); };

// ----- Einhängepunkte im Spielablauf -----
function stadionTag(S, v){ // nach jedem Spieltag, auch wenn der Computer den Verein inzwischen führt
  const st = v.stadion, b = BALANCE.stadion; if(!st) return;
  rasenTag(S, v); if(st.sperre && --st.sperre.t<=0){ delete st.sperre; bauMelden(S, v, 'Das Tribünendach ist repariert, alle Plätze sind wieder offen.'); }
  if(!st.bau.length) return;
  const pech = b.pech*(1 - BALANCE.gelaende.bauleiter.pech*stelle(S,v,'bauleiter'));
  st.bau.forEach(x=>{ x.rest--;
    if(x.rest<1) return;
    const r = Math.random();
    if(r<pech){ const n = ganz(1,2); x.rest += n; bauMelden(S, v, `Baustelle ${bauKurz(x)}: ${wahl(BAUPECH)} ${n===1?'Ein Spieltag':'Zwei Spieltage'} Verzug.`); }
    else if(r<pech+b.glueck && x.rest>1){ x.rest--; bauMelden(S, v, `Baustelle ${bauKurz(x)}: ${wahl(BAUGLUECK)} Ein Spieltag gewonnen.`); }
  });
  bauAbschliessen(S, v);
}
const logenErloes = (S, v, stufe) => Math.round(BALANCE.stadion.logen[stufe]*groessenFaktor(v)*v.ansehen/60*(1 + BALANCE.gelaende.vertrieb*stelle(S,v,'vertrieb'))/1000)*1000;
const ausbauUnterhalt = v => v.stadion ? (v.stadion.sitz+v.stadion.steh)*BALANCE.stadion.unterhalt : 0;
// Was nur an einem Heimspiel hängt, egal in welchem Wettbewerb
function stadionHeimspiel(S, v, sp, buch){
  const l = einrichtung(v,'logen'), g = einrichtung(v,'gastro'), heim = extrasSumme(v,'heim');
  if(l) buch('Vermietung der Logen', logenErloes(S,v,l), 'Stadion');
  if(g) buch('Gastronomie im Stadion', Math.round(sp.z*BALANCE.stadion.gastro[g]), 'Stadion');
  if(heim) buch('Fernsehzuschlag, Werbung und Vorplatz', heim, 'Stadion');
  buch('Ordner, Nahverkehr und Reinigung', -Math.round(sp.z*spielKosten(v, sp)), 'Betrieb');
  ordnungHeimspiel(S, v, sp, buch);
}
// Heimspiel in Pokal, Relegation oder Europa: ohne alles, was je Ligaspieltag läuft (Baustellen, Gelände, Solarstrom, Unterhalt). Liefert die Buchungen ohne den Namen der Runde
function stadionPokal(S, v, sp){
  const l = [], r = rundeText(S, sp); stadionVon(v);
  mitManager(S, managerIdx(S, v.id), ()=>stadionHeimspiel(S, v, sp, (text, betrag, k)=>{ v.konto += betrag; S.buchungen.push({t:S.spieltag, text:`${r}: ${text}`, betrag, k}); l.push({text, betrag}); }));
  return l;
}
function stadionAbrechnung(S, v, sp, buch){
  stadionVon(v);
  if(sp.h===v.id) stadionHeimspiel(S, v, sp, buch);
  const strom = extrasSumme(v,'woche');
  if(strom) buch('Strom vom Solardach', strom, 'Stadion');
  const u = ausbauUnterhalt(v); if(u) buch('Unterhalt der neuen Tribünen', -u, 'Stadion');
  gelaendeAbrechnung(S, v, sp, buch);
}
function stadionSommer(S, tab){ // zu Beginn der neuen Saison, tab ist die alte Tabelle: Erfolg vergrößert das Einzugsgebiet, im Sommer geht der Bau schneller voran
  const b = BALANCE.stadion, rang = S.vereine.slice().sort((x,y)=>y.niveau-x.niveau).map(v=>v.id);
  S.vereine.forEach(v=>{ const st = v.stadion; if(!st) return;
    const platz = tab.findIndex(r=>r.id===v.id);
    st.zulauf = Math.round(begrenzt(st.zulauf + begrenzt((rang.indexOf(v.id)-platz)*b.zulaufJePlatz, -b.zulaufMax, b.zulaufMax) + (platz===0 ? 0.03 : 0), 0.9, 1.6)*1000)/1000;
    gelaendeSommer(v);
    st.bau.forEach(x=>{ x.rest -= b.sommer; }); bauAbschliessen(S, v); });
}

// ----- Vorschau für die Entscheidung: Ertrag je Saison beim heutigen Eintrittspreis und mittlerer Tabellenlage -----
function auslastungErwartet(S, v, preis){
  const f = fansVon(S,v), d = (f.stamm-50)/50, b = BALANCE.fans;
  return grundAndrang(v, 60)*Math.pow(fairerPreis(v)/preis, BALANCE.preisElastizitaet)*Math.min(1, Math.pow(fairerPreis(v)/preis, BALANCE.preise.wucher))*(1 + d*(d>0 ? b.andrangPlus : b.andrangMinus))*(1+BALANCE.stadion.anbindung*einrichtung(v,'anbindung'));
}
function bauVorschau(S, v, a){
  const b = BALANCE.stadion, preis = S.ticketpreis||BALANCE.ticketpreis, ausl = auslastungErwartet(S, v, preis), heim = SPIELTAGE/2;
  const jetzt = Math.min(v.plaetze, nachfrageBasis(v)*ausl), g = b.gastro[einrichtung(v,'gastro')] - spielKosten(v);
  if(a.menge){
    const plus = {[a.art]:a.menge}, dann = Math.min(v.plaetze+a.menge, nachfrageBasis(v,plus)*ausl), mehr = Math.max(0, dann-jetzt);
    return {mehr:Math.round(mehr/100)*100, ertrag:mehr*heim*(preis*(a.art==='steh' ? b.stehPreis : 1)+g) - a.menge*b.unterhalt*SPIELTAGE, voll:geplantePlaetze(v)+a.menge>einzugsgebiet(v)};
  }
  const n = a.stufe, vorher = extraErloes(v, a.was, einrichtung(v,a.was), formVon(v,a.was)), nachher = extraErloes(v, a.was, n, a.form), extra = (nachher.heim-vorher.heim)*heim + (nachher.woche-vorher.woche)*SPIELTAGE;
  if(a.umbau || !['logen','gastro','anbindung','dach'].includes(a.was)) return {ertrag:extra};
  if(a.was==='logen') return {ertrag:(logenErloes(S,v,n)-logenErloes(S,v,n-1))*heim};
  if(a.was==='gastro') return {ertrag:jetzt*heim*(b.gastro[n]-b.gastro[n-1])};
  const f = a.was==='anbindung' ? (1+b.anbindung*n)/(1+b.anbindung*(n-1)) : 1 + b.dachWinter*12/SPIELTAGE; // zwölf der Spieltage liegen im Winter
  return {ertrag:(Math.min(v.plaetze, nachfrageBasis(v)*ausl*f)-jetzt)*heim*(preis+g) + extra};
}
