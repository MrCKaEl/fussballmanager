// ================= Büro, Reiter „Vorstand“: Vertrauen, Saisonziele, Schulden, Notverkauf, neuer Verein =================
// vorstandZielTeil() und vorstandUrteilTeil() lassen sich ohne Parameter auch auf anderen Seiten einbauen, sie gelten für den aktiven Manager.
let vorstandFrage = null;
const zielZeile = ([text, stand, ok]) => `<div class="zielzeile"><span class="haken ${ok?'plus':''}" aria-label="${ok?'erfüllt':'offen'}">${ok?'✓':'○'}</span><span>${esc(text)}${stand?`<br><span class="info">${esc(stand)}</span>`:''}</span></div>`;

// Zielwahl, leer, sobald das Ziel steht
function vorstandZielTeil(){
  if(!S || !zielOffen(S)) return '';
  const g = zuschussKampf(S), folge = {vor:'Weniger Druck, keine Prämie', normal:`Prämie ${mio(zielPraemie(S,'normal'))}`, kampf:`Sofort ${mio(g)}, Prämie ${mio(zielPraemie(S,'kampf'))}. Wer scheitert, verliert mehr Vertrauen`};
  return `<div class="karte"><h3 style="margin-top:0">Saisonziel vereinbaren</h3>
    <p class="leise">Danach misst dich der Vorstand. Dein Kader liegt auf Rang ${kaderRang(S)} der Liga${S.spieltag>1?`, in der Tabelle stehst du auf Platz ${platzVon(tabelle(S), S.eigen)}`:''}.</p>
    <div class="liste">${Object.keys(HALTUNG).map(k=>{ const z = zielBei(S,k);
      return `<button class="zeile zielwahl" data-vziel="${k}"><span><b>${zielName(S, z.platz)}</b><br><span class="info">${HALTUNG[k].name}. ${HALTUNG[k].text}${z.pokal?`<br>Pokal: ${POKALSTUFE[z.pokal]}.`:''} ${folge[k]}.</span></span><i class="pfeil"></i></button>`; }).join('')}</div>
    <p class="leise">Dazu will der Vorstand am Saisonende kein Minus sehen und wünscht sich: ${esc(WUNSCH[vorstandVon(S).wunsch].text(zielBei(S,'normal')))}. Ohne Antwort gilt ab Montag der Vorschlag des Vorstands.</p></div>`;
}
// Wertung der laufenden Saison, sobald sie gespielt ist, danach leer
function vorstandUrteilTeil(){
  if(!S || S.spieltag<=SPIELTAGE) return '';
  const u = vorstandUrteil(S);
  return `<div class="karte"><h3 style="margin-top:0">Das Urteil des Vorstands</h3><p>${esc(urteilText(u))}</p>
    ${u.punkte.map(([t,ok])=>zielZeile([t,'',ok])).join('')}
    <p>Vertrauen: <b class="${u.summe<0?'minus':'plus'}">${vz(u.summe).replace('-','−')}</b>.${u.praemie?` Prämie für die neue Saison: <b class="plus">${mio(u.praemie)}</b>.`:''}</p>
    ${u.abzug?`<p class="minus"><b>Bleibt das Konto so tief im Minus, zieht der Verband euch ${u.abzug} Punkte ab.</b> Verkaufen kannst du noch bis zum Saisonwechsel.</p>`:''}</div>`;
}
function schuldenTeil(){
  const n = schuldenStufe(S), x = vorstandVon(S), B = BALANCE.vorstand, v = vereinVon(S,S.eigen);
  if(!n) return '';
  const not = x.notverkauf && x.notverkauf.pids.map(id=>S.spieler.find(p=>p.id===id && p.verein===S.eigen)).filter(Boolean);
  return `<div class="karte warn"><h3 style="margin-top:0">Konto im Minus: <span class="minus">${mio(v.konto)}</span></h3>
    ${[[1,`Überziehungszinsen, zurzeit ${euro(-v.konto*B.zins)} je Spieltag`],[2,`Ausgabensperre: keine Verpflichtungen, kein neues Personal, keine Bauten. Ab dem ${B.stufe2[0]}. Spieltag im Minus oder ab ${mio(B.stufe2[1])} Schulden`],[3,`Erzwungener Verkauf im offenen Transferfenster. Ab dem ${B.stufe3[0]}. Spieltag im Minus oder ab ${mio(B.stufe3[1])} Schulden`]]
      .map(([i,t])=>`<p class="${i<=n?'':'leise'}">${i<=n?`<b>${t}</b>`:t}.</p>`).join('')}
    <p class="leise">${x.minus?`${x.minus===1?'Ein Spieltag':x.minus+' Spieltage'} im Minus. `:''}Bei mehr als ${mio(B.abzugAb)} Schulden zum Saisonwechsel zieht der Verband ${B.abzug} Punkte ab. Sobald das Konto im Plus ist, endet alles sofort.</p>
    ${not && not.length ? `<h3>Einer muss gehen</h3><p class="leise">Der Vorstand nimmt ${Math.round(B.notPreis*100)} % des Marktwerts, Hauptsache schnell. Entscheidest du nicht bis zum Wochenbeginn, geht der Teuerste.</p>
      <div class="liste">${not.map(p=>{ const fr = vorstandFrage===p.id; return `<button class="zeile" data-vnot="${p.id}" style="grid-template-columns:auto minmax(0,1fr) auto">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · Stärke ${sk(p.staerke)}${v.elf.includes(p.id)?' · in deiner Elf':''}</span></span><span class="st" style="font-size:20px">${fr?'Wirklich?':mio(notPreis(p))}</span></button>`; }).join('')}</div>` : ''}
    <div class="reihe"><button class="knopf" data-nav="verkaufen">Spieler verkaufen</button><button class="knopf" data-nav="geld">Finanzen und Kredit</button></div></div>`;
}
// Ein Verein, der dich haben will: aus der eigenen oder einer anderen Liga
function stelleZeile(id, attr){
  const v = vereinVon(S,id), L = istAusland(id) && ligaVon(S,id), rang = L ? L.klubs.slice().sort((a,b)=>b.k-a.k).findIndex(x=>x.id===id)+1 : kaderRang(S,id), land = L ? L.land : ligaKey(S);
  return `<button class="zeile" data-${attr}="${id}" style="grid-template-columns:auto minmax(0,1fr) auto">${wp(id,'mittel')}<span><b>${esc(v.name)}</b><br><span class="info">${LAENDER.includes(land) ? `${LAND[land].name}, 1. Liga` : ligaLang(land)} · ${!L && S.spieltag>1?`Platz ${platzVon(tabelle(S),id)} · `:''}Kader Rang ${rang} · Ansehen ${v.ansehen} · ${v.plaetze.toLocaleString('de-DE')} Plätze</span>${wgSucht(id)}</span><span class="st" style="font-size:18px">${vorstandFrage===id?'Wirklich?':''}</span></button>`;
}
// Angebote zu Saisonbeginn, danach leer
function stellenTeil(){
  const l = jobsOffen(S); if(!l.length) return '';
  return `<div class="karte"><h3 style="margin-top:0">${l.length===1?'Ein Verein will':'Diese Vereine wollen'} dich haben</h3><div class="liste">${l.map(id=>stelleZeile(id, 'vjob')).join('')}</div>
    <p class="leise">Bis zum ersten Spieltag kannst du wechseln, ein Zurück gibt es nicht. Kader, Kasse und Stadion bleiben hier, deine früheren Saisons nimmst du mit. Deinen alten Verein führt dann der Computer.</p></div>`;
}
function entlassenSeite(x){
  return `<div class="tafel"><p class="leise mitte">${esc(vereinVon(S,S.eigen).name)}</p><h2 class="mitte" style="margin:4px 0">Du bist entlassen</h2><p class="mitte">${esc(x.entlassen.grund)}</p></div>
    <div class="karte"><p>Der Präsident dankt für die Zusammenarbeit und bittet um den Parkausweis. Zeugwart Pahl drückt dir zum Abschied einen Ball in die Hand. Er zählt ihn als verloren.</p>
    <p><b>Drei Vereine wollen dich haben. Wo machst du weiter?</b></p>
    <div class="liste">${x.entlassen.vids.filter(id=>vereinVon(S,id) && !istMensch(S,id)).map(id=>stelleZeile(id, 'vneu')).join('')}</div>
    <p class="leise">Kader, Kasse und Stadion bleiben beim alten Verein. Deine früheren Saisons nimmst du mit.</p></div>`;
}
function vorstandSeite(){
  const x = vorstandVon(S);
  if(x.entlassen) return entlassenSeite(x);
  const w = Math.round(x.vertrauen), [,text,ton] = vertrauenLage(x.vertrauen), u = x.ult, nein = zuschussSperre(S), frueh = x.urteil && x.urteil.saison===S.saison-1 ? x.urteil : null;
  const st = x.ziel && S.spieltag<=SPIELTAGE ? zielStand(S,x.ziel) : [];
  return `<div class="tafel vtafel"><div><p class="leise">Vertrauen des Vorstands</p><p class="zahl">${w}<small> von 100</small></p>
      <div class="balken"><i style="width:${w}%;background:${{S:'#3fc47e',U:'#f0c048',N:'#e5604f'}[ton]}"></i></div></div>
      <div class="vwort"><b>${text}</b>${wgKnopf()}</div></div>
  <div class="golden"><div>
  ${u?`<div class="karte warn"><h3 style="margin-top:0">Ultimatum bis zum ${u.bis}. Spieltag</h3><p>${u.art==='geld'?`Das Konto muss ins Plus, zurzeit steht es bei <b class="minus">${mio(vereinVon(S,S.eigen).konto)}</b>.`:`<b>${u.hat} von ${u.punkte} Punkten</b> sind geholt.`} ${x.sicher?'Scheiterst du, sperrt der Vorstand Verpflichtungen.':'Scheiterst du, bist du den Posten los.'}</p></div>`:''}
  ${schuldenTeil()}${vorstandUrteilTeil()}${vorstandZielTeil()}${stellenTeil()}
  ${st.length?`<div class="karte v1"><div class="gs-kopf"><h3>Deine Ziele ${saisonText(S.saison)}</h3><span class="leise">${st.filter(z=>z[2]).length} von ${st.length} erfüllt</span></div>${st.map(zielZeile).join('')}
    ${zielAenderbar(S)?`<p class="leise">${mitPause() ? 'In der Winterpause' : 'Zum Jahreswechsel'} lässt sich das Tabellenziel einmal ändern. Senken kostet ${BALANCE.vorstand.zielRunter} Vertrauen, erhöhen bringt ${BALANCE.vorstand.zielRauf}.</p><div class="reihe">${[[1,'Senken'],[-1,'Erhöhen']].map(([d,t])=>zielStufe(S,d)?`<button class="knopf" data-vaendern="${d}">${t}: ${zielName(S, zielStufe(S,d))}</button>`:'').join('')}</div>`:''}</div>`:''}
  <div class="karte v3"><h3 style="margin-top:0">Um Geld bitten</h3><p>Einmal je Saison hilft der Vorstand mit <b style="white-space:nowrap">${mio(zuschussHoehe(S))}</b> aus. Das kostet ${BALANCE.vorstand.bitteKostet} Vertrauen.</p>${nein?`<p class="leise">${nein}</p>`:''}<button class="knopf" data-akt="vBitte" ${nein?'disabled':''}>Um Zuschuss bitten</button></div>
  ${frueh?`<div class="karte v4"><h3 style="margin-top:0">Saison ${saisonText(frueh.saison)}</h3><p>${esc(urteilText(frueh))}</p>${frueh.punkte.map(([t,ok])=>zielZeile([t,'',ok])).join('')}</div>`:''}
  </div><div>
  <div class="karte v2"><h3>Was zuletzt zählte</h3>${x.log.length?x.log.slice(-5).reverse().map(([t,d,g])=>`<div class="zlog"><b class="${d<0?'minus':d>0?'plus':''}">${(d>0?'+':d<0?'−':'')+Math.abs(d).toLocaleString('de-DE')}</b><span>${esc(g)}<small>${t>SPIELTAGE?'Saisonende':t+'. Spieltag'}</small></span></div>`).join(''):'<p class="leise">Noch nichts. Der Vorstand beobachtet.</p>'}
    <details class="post-alt"><summary>Was zählt?</summary><p class="leise">Es zählen Ergebnisse gegen die Erwartung, der Tabellenplatz im Vergleich zum Ziel, der Pokal und das Konto. Viel Vertrauen vergrößert den Kreditrahmen, wenig verkleinert ihn.</p></details></div>
  <div class="karte v5"><h3 style="margin-top:0">Der Vorstand</h3><p>${Object.values(VORSTAND).join(', ')}.</p>
    <button class="knopf ${x.sicher?'':'voll'}" data-akt="vSicher">${x.sicher?'Entlassung ist ausgeschaltet':'✓ Entlassung möglich'}</button>
    <p class="leise">Vor einer Entlassung in der laufenden Saison kommt immer ein Ultimatum. Danach suchst du dir im selben Spielstand einen neuen Verein. Ausgeschaltet behältst du deinen Posten immer.</p></div></div></div>`;
}
// Zeilen für das Pult im Büro
function vorstandAufgaben(){
  const x = vorstandVon(S), n = schuldenStufe(S), u = x.ult;
  return [[u, 'vorstand', u && (u.art==='geld' ? `Ultimatum: Konto bis zum ${u.bis}. Spieltag ins Plus bringen` : `Ultimatum: ${u.hat} von ${u.punkte} Punkten, Frist ${u.bis}. Spieltag`), 'data-nav="vorstand"'],
    [x.notverkauf, 'vorstand', 'Der Vorstand verlangt einen Verkauf', 'data-nav="vorstand"', 0],
    [n && !x.notverkauf, 'geld', n>=2 ? 'Ausgabensperre: Konto ins Plus bringen' : 'Das Konto ist im Minus', 'data-nav="vorstand"'],
    [jobsOffen(S).length, 'vorstand', `${jobsOffen(S).length===1?'Ein Verein will':jobsOffen(S).length+' Vereine wollen'} dich als Trainer`, 'data-nav="vorstand"', 1],
    [zielOffen(S), 'vorstand', 'Saisonziel mit dem Vorstand vereinbaren', 'data-nav="vorstand"', 0]];
}
const vorstandZahl = () => { const x = vorstandVon(S); return (zielOffen(S)?1:0) + (x.notverkauf?1:0) + (x.entlassen?1:0); };
// Nach einer Entlassung geht es erst mit einem neuen Verein weiter. Bericht und Tabelle darf man sich noch ansehen
const vorstandVorrang = () => { const x = S.vorstand; return !!(x && x.entlassen) && !['vorstand','spieltag','pokalspiel','tabelle','statistik','spiele','optionen'].includes(ansicht); };
function vorstandKlick(d){
  if(!S) return false;
  const fertig = r => { vorstandFrage = null; speichern(); renderHalten(); if(r) melde(r); return true; };
  if(d.vziel) return fertig(zielWaehlen(S, d.vziel));
  if(d.vaendern) return fertig(zielAendern(S, +d.vaendern));
  if(d.akt==='vBitte') return fertig(zuschussBitten(S));
  if(d.akt==='vSicher'){ const x = vorstandVon(S); x.sicher = !x.sicher; return fertig(''); }
  if(d.vnot || d.vneu || d.vjob){ const id = d.vnot || d.vneu || d.vjob; if(vorstandFrage!==id){ vorstandFrage = id; renderHalten(); return true; }
    const r = d.vnot ? notVerkaufen(S, id) : d.vjob ? jobAnnehmen(S, id) : vereinWechseln(S, id); if(d.vnot) return fertig(r);
    vorstandFrage = null; speichern(); zeige(startOrt()); melde(r); return true; }
  return false;
}
