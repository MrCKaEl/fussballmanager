// ================= Stadiongelände, Rasen, Angestellte und Veranstaltungen (ohne Oberfläche, in Node ladbar) =================
// Alles hängt an v.stadion und wird bei Bedarf ergänzt: haus = [{p: Bauplatz, k: Gebäude, n: Stufe}], land = Zahl der Bauplätze,
// rasen = Zustand 0 bis 100, maehen, heizung, event = {z: Tag, k: Art}, letzte Veranstaltungen in eventAlt.
// Die Angestellten stehen wie das übrige Personal in S.stab und gehören dem Manager. Stellschrauben: BALANCE.gelaende.
const HAUS = {
  shop:    {name:'Fanshop', stufen:['Laden am Stadion','Großer Fanshop auf zwei Etagen','Fanwelt mit Dachterrasse'], text:'Mehr Verkäufe bei allen Fanartikeln.'},
  museum:  {name:'Vereinsmuseum', stufen:['Vitrinen und alte Filme','Großes Museum mit Stadionführung','Erlebnismuseum mit gläserner Halle'], text:'Eintrittsgeld jede Woche. Das Stammpublikum fühlt sich zu Hause.'},
  hotel:   {name:'Stadionhotel', stufen:['Hotel mit 60 Betten','Hotelturm mit Tagungsräumen','Hochhaus mit Restaurant ganz oben'], text:'Einnahmen jede Woche, auch ohne Heimspiel.'},
  fanhaus: {name:'Fanhaus', stufen:['Treffpunkt mit Theke','Fanhaus mit Werkstatt für Choreos','Fanzentrum mit Biergarten'], text:'Die Kurve bleibt besser gelaunt, und es gibt seltener Ärger.'},
  solar:   {name:'Solarpark', stufen:['Erstes Solarfeld','Solarpark mit Speicher','Solarpark mit Windrad'], text:'Senkt die Stromrechnung an jedem Spieltag.'},
  parkhaus:{name:'Parkhaus', stufen:['Parkdeck','Parkhaus','Parkhaus mit Ladestationen'], text:'Mehr Zuschauer aus dem Umland, unter der Woche Dauerparker.'},
  soccer:  {name:'Soccerhalle', stufen:['Zwei Kleinfelder im Freien','Halle mit Kleinfeldern','Halle mit Beachplatz'], text:'Hobbykicker mieten die Felder, jede Woche.'},
  training:{name:'Trainingszentrum', stufen:['Zweiter Rasenplatz','Trainingszentrum mit Halle','Trainingszentrum mit Flutlicht'], text:'Deine Profis machen im Training größere Fortschritte.'},
  internat:{name:'Nachwuchsinternat', stufen:['Wohnhaus für die U19','Internat mit eigener Schule','Nachwuchscampus'], text:'Die Jugendspieler entwickeln sich schneller.'},
  reha:    {name:'Rehazentrum', stufen:['Kraftraum und Becken','Rehazentrum mit Klinik','Sportklinik mit Hubschrauberlandeplatz'], text:'Weniger Verletzungen und weniger Rückfälle.'}};
// Baustil der Gebäude, reine Optik: [Name, Wand, Dach], ohne Farben gelten die des Gebäudes
const BAUSTIL = {klassisch:['Klassisch'], klinker:['Klinker','#a8573f','#5b4a42'], glas:['Glas','#8fbdd3','#dbe8ee'], holz:['Holz','#b98b5a','#6fa35c']};
const STADION_STELLEN = ['greenkeeper','bauleiter','ordnung','vertrieb'];
const MAEHEN = {kurz:'Kurz', normal:'Normal', lang:'Lang'};
const EVENT = {
  floh:   {name:'Flohmarkt', text:'Auf dem Parkplatz, der Rasen merkt nichts davon.'},
  lauf:   {name:'Firmenlauf', text:'Ziel ist im Innenraum. Familien mögen es, der Rasen verzeiht es.'},
  konzert:{name:'Konzert', text:'Viel Geld, aber Bühne und Publikum stehen auf dem Rasen. Nur in den warmen Monaten.'}};
const AERGER = ['Im Block flogen Becher.','Bengalos in der Kurve, das Spiel stand kurz vor der Unterbrechung.','Gerangel am Einlass, zwei Zäune gaben nach.','Ein Flitzer drehte eine Ehrenrunde.'];

const hausStufe = (v, k) => { const h = v && v.stadion && (v.stadion.haus||[]).find(x=>x.k===k); return h ? h.n : 0; };
const stelle = (S, v, r) => { const s = feldVon(S, v.id, 'stab'); return (s && s[r]) || 0; };
function gelaendeErgaenzen(st){
  if(!st.haus) st.haus = [];
  if(!st.land) st.land = BALANCE.gelaende.plaetzeStart;
  if(st.rasen===undefined) st.rasen = BALANCE.gelaende.rasen.start;
  if(!st.maehen) st.maehen = 'normal';
  if(!st.eventAlt) st.eventAlt = {};
  if(!st.form) st.form = {};
  for(const k in EINRICHTUNG) if(!st.stufe[k]) st.stufe[k] = 0;
  return st;
}

// ----- Bauplätze und Gebäude -----
const landPreis = v => { const i = stadionVon(v).land - BALANCE.gelaende.plaetzeStart; return i>=BALANCE.gelaende.land.length ? null : bauGerundet(BALANCE.gelaende.land[i]*groessenFaktor(v)); };
function landKaufen(S, v){
  const p = landPreis(v); if(p===null) return 'Rund ums Stadion ist kein Grundstück mehr zu haben.';
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(p>freiesGeld(S)) return 'Dafür fehlt das Geld.';
  v.konto -= p; v.stadion.land++; S.buchungen.push({t:S.spieltag, text:'Grundstück am Stadion', betrag:-p, k:'Stadionbau'});
  return 'Das Grundstück gehört jetzt dem Verein.';
}
// Belegt ist ein Platz auch, solange dort noch gebaut wird
const hausAuf = (st, p) => st.haus.find(x=>x.p===p) || st.bau.filter(x=>x.haus && x.platz===p).map(x=>({p, k:x.haus, n:0}))[0];
const freierPlatz = st => { for(let p=0;p<st.land;p++) if(!hausAuf(st,p)) return p; return -1; };
function hausAngebot(S, v, k, platz, stil){
  const st = stadionVon(v), n = hausStufe(v,k), H = BALANCE.gelaende.haus[k]; if(n>=HAUS[k].stufen.length) return null;
  const alt = st.haus.find(x=>x.k===k), p = alt ? alt.p : platz!==undefined && platz!==null && platz<st.land && !hausAuf(st,platz) ? platz : freierPlatz(st);
  return {haus:k, stufe:n+1, platz:p, stil:stil || (alt && alt.s) || 'klassisch', dauer:H.dauer[n], kosten:bauGerundet(H.kosten[n]*groessenFaktor(v)*bauRabatt(S,v))};
}
const stilPreis = v => bauGerundet(BALANCE.gelaende.stil*groessenFaktor(v));
function hausStil(S, v, p, stil){ // Fassade eines fertigen Gebäudes ändern
  const h = stadionVon(v).haus.find(x=>x.p===p), kosten = stilPreis(v); if(!h || !BAUSTIL[stil] || (h.s||'klassisch')===stil) return 'Hier ändert sich nichts.';
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(kosten>freiesGeld(S)) return 'Dafür fehlt das Geld.';
  v.konto -= kosten; h.s = stil; S.buchungen.push({t:S.spieltag, text:`Neue Fassade: ${HAUS[h.k].name}`, betrag:-kosten, k:'Stadionbau'});
  return `${HAUS[h.k].name} im neuen Stil: ${BAUSTIL[stil][0]}.`;
}
function abreissen(S, v, p){
  const st = stadionVon(v), h = st.haus.find(x=>x.p===p); if(!h) return 'Hier steht nichts.';
  if(st.bau.some(x=>x.platz===p && x.haus)) return 'Hier wird gerade gebaut.';
  st.haus = st.haus.filter(x=>x!==h); return `${HAUS[h.k].name} abgerissen, der Bauplatz ist frei.`;
}
// Einnahmen eines Gebäudes je Spieltag
function hausErloes(S, v, k, n){
  const e = BALANCE.gelaende.erloes[k]; if(!e || !n) return 0;
  if(k==='solar') return Math.round(e[n]*groessenFaktor(v)/100)*100;
  return Math.round(e[n]*groessenFaktor(v)*v.ansehen/60*(1 + BALANCE.gelaende.vertrieb*stelle(S,v,'vertrieb'))/100)*100;
}
const gelaendeErloes = (S, v) => v.stadion ? (v.stadion.haus||[]).reduce((a,h)=>a+hausErloes(S,v,h.k,h.n),0) : 0;
const hausWirkung = (v, k) => BALANCE.gelaende.wirkung[k][hausStufe(v,k)];
const bauRabatt = (S, v) => 1 - BALANCE.gelaende.bauleiter.rabatt*stelle(S,v,'bauleiter');

// ----- Rasen: leidet unter Heimspielen und Veranstaltungen, wächst je Spieltag nach, im Winter kaum -----
const RASENTEXT = x => x>=80 ? 'wie ein Teppich' : x>=60 ? 'in gutem Zustand' : x>=40 ? 'holprig' : 'ein Acker';
const imWinter = t => t>=11 && t<=22;
function rasenAbnutzen(v, x){ const st = gelaendeErgaenzen(v.stadion); st.rasen = begrenzt(Math.round((st.rasen-x)*10)/10, 0, 100); }
function rasenTag(S, v){
  const st = gelaendeErgaenzen(v.stadion), b = BALANCE.gelaende.rasen, i = imWinter(S.spieltag) && !st.heizung ? 1 : 0,
    sonne = 1 - BALANCE.stadion.schatten[st.stufe.dach]*BALANCE.stadion.form.dach[formVon(v,'dach')].schatten;
  st.rasen = Math.round((st.rasen + (100-st.rasen)*(b.wuchs[i] + b.keeper[i]*stelle(S,v,'greenkeeper'))*sonne)*10)/10;
}
const rasenSpiel = (v, sp) => rasenAbnutzen(v, BALANCE.gelaende.rasen.spiel[imWinter(sp.t) && !v.stadion.heizung ? 1 : 0]);
// Faktor auf den Angriff im Kurzpassspiel, für beide Mannschaften. Computervereine haben einen gewöhnlichen Platz
function rasenKurzpass(v){
  if(!v.stadion || v.stadion.rasen===undefined) return 1;
  const b = BALANCE.gelaende.rasen, st = v.stadion;
  return 1 + begrenzt((st.rasen-60)/40, -1, 1)*b.kurzpass + (st.maehen==='kurz' ? b.maehen : st.maehen==='lang' ? -b.maehen : 0);
}
const rasenVerletzung = v => !v.stadion || v.stadion.rasen===undefined ? 1 : 1 + Math.max(0, 60-v.stadion.rasen)/60*BALANCE.gelaende.rasen.verletzung;
const rasenPreis = (S, v, was) => bauGerundet(BALANCE.gelaende.rasen[was]*(was==='heizungKosten' ? groessenFaktor(v)*bauRabatt(S,v) : 1));
function rasenKaufen(S, v, was){ // was: neuKosten (Rollrasen) oder heizungKosten
  const st = stadionVon(v), p = rasenPreis(S, v, was);
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(was==='heizungKosten' && st.heizung) return 'Die Rasenheizung läuft schon.';
  if(p>freiesGeld(S)) return 'Dafür fehlt das Geld.';
  v.konto -= p; S.buchungen.push({t:S.spieltag, text:was==='neuKosten' ? 'Neuer Rollrasen' : 'Rasenheizung', betrag:-p, k:'Stadionbau'});
  if(was==='neuKosten'){ st.rasen = 95; return 'Der neue Rasen liegt. Bitte nicht betreten.'; }
  st.heizung = true; return 'Die Rasenheizung ist eingebaut.';
}

// ----- Veranstaltungen: nur in Wochen mit Auswärtsspiel, abgerechnet nach dem Spieltag -----
const eventTag = S => S.saison*100 + S.spieltag;
const eventErloes = (S, v, k) => Math.round(BALANCE.gelaende.event[k].geld*groessenFaktor(v)*(1 + BALANCE.gelaende.vertrieb*stelle(S,v,'vertrieb'))/1000)*1000;
function eventSperre(S, v, k){
  const st = stadionVon(v), E = BALANCE.gelaende.event[k], sp = S.spiele.find(s=>s.t===S.spieltag && (s.h===v.id || s.g===v.id));
  if(!sp || amSpieltag(S)) return 'Gerade nicht möglich.';
  if(st.event && st.event.z===eventTag(S)) return 'Diese Woche ist schon vergeben.';
  if(sp.h===v.id) return 'Nur in Wochen mit Auswärtsspiel.';
  if(k==='konzert' && st.stufe.dach<4 && S.spieltag>E.bis && S.spieltag<E.ab) return `Zu kalt, erst wieder ab dem ${E.ab}. Spieltag oder mit schließbarem Dach.`;
  if(k==='konzert' && st.bau.some(x=>x.trib)) return 'Nicht neben einer Baustelle auf der Tribüne.';
  const alt = st.eventAlt[k]; if(alt!==undefined && Math.floor(alt/100)===S.saison && eventTag(S)-alt<E.pause) return `Erst wieder ab dem ${alt%100+E.pause}. Spieltag.`;
  return '';
}
function eventPlanen(S, v, k){
  const sperre = eventSperre(S, v, k); if(sperre) return sperre;
  const st = v.stadion; st.event = {k, z:eventTag(S)}; st.eventAlt[k] = eventTag(S);
  return `${EVENT[k].name} geplant. Abgerechnet wird nach dem Spieltag.`;
}

// ----- Nach dem Spieltag (für den aktiven Manager, aus stadionAbrechnung) -----
function gelaendeAbrechnung(S, v, sp, buch){
  const st = gelaendeErgaenzen(v.stadion), b = BALANCE.gelaende, f = fansVon(S,v), geld = gelaendeErloes(S,v);
  if(geld) buch(`Stadiongelände (${st.haus.filter(h=>hausErloes(S,v,h.k,h.n)).map(h=>HAUS[h.k].name).join(', ')})`, geld, 'Stadion');
  if(st.event && st.event.z===eventTag(S)){ const k = st.event.k, E = b.event[k], x = Math.round(eventErloes(S,v,k)*zufall(0.8,1.2)/1000)*1000;
    buch(`${EVENT[k].name} am Stadion`, x, 'Veranstaltungen'); if(E.rasen) rasenAbnutzen(v, E.rasen); if(E.familie) fanGefuehl(f, {familie:E.familie});
    nachrichtAn(S, v.id, `${EVENT[k].name}: ${tsdT(x)} eingenommen${E.rasen ? `, der Rasen ist jetzt ${RASENTEXT(st.rasen)}` : ''}.`, 'stadion'); }
  st.event = null;
  const m = hausWirkung(v,'museum'), h = hausWirkung(v,'fanhaus'); if(m || h) fanGefuehl(f, {stamm:m, kurve:h});
  if(sp.h!==v.id) return;
  if(st.rasen<40 && !st.gemahnt){ st.gemahnt = true; nachrichtAn(S, v.id, `Der Rasen ist ${RASENTEXT(st.rasen)}. Kurzpässe verspringen, und es verletzen sich mehr Spieler.`, 'stadion'); }
  if(st.rasen>=55) delete st.gemahnt;
}
// Ordnungsdienst und Ärger auf den Rängen, bei jedem Heimspiel (aus stadionHeimspiel)
function ordnungHeimspiel(S, v, sp, buch){
  const b = BALANCE.gelaende, f = fansVon(S,v);
  const o = stelle(S,v,'ordnung'); if(o) fanGefuehl(f, {familie:b.ordnung.familie*o});
  const risiko = b.ordnung.risiko*(istDerby(v, vereinVon(S,sp.g)) ? b.ordnung.derby : 1)*(1 - b.ordnung.schutz*o)*(1 - b.ordnung.fanhaus*hausStufe(v,'fanhaus'));
  if(Math.random()<risiko){ const s = ganz(b.ordnung.strafe[0], b.ordnung.strafe[1])*1000; buch('Strafe des Verbands', -s, 'Strafen'); fanGefuehl(f, {familie:-2.5});
    nachrichtAn(S, v.id, `${wahl(AERGER)} Der Verband verlangt ${tsdT(s)} Strafe.`, 'stadion'); }
}
function gelaendeSommer(v){ const st = gelaendeErgaenzen(v.stadion); st.rasen = Math.max(st.rasen, BALANCE.gelaende.rasen.sommer); st.event = null; delete st.gemahnt; }
