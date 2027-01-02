// ================= Gesprächstermine: Tag wählen, Terminkalender, das Gespräch selbst =================
// Überall, wo ein Gespräch beginnen könnte, steht terminWahl. Geführt wird es nur auf der Seite „woche“ (gespraechSeite), am Tag des Termins.
let terminAuf = null; // 'Spieler-ID|Art', für die gerade der Tag gewählt wird
const wtagKurz = (t, tag) => WTAGE[(tagDatum(S,t,tag).getUTCDay()+6)%7], wtagName = (t, tag) => ['Sonntag',...WOCHENTAG][tagDatum(S,t,tag).getUTCDay()]; // in englischen Wochen ist der erste Trainingstag kein Montag
const englischHinweis = t => tagDatum(S,t,0).getUTCDay()===1 ? '' : '<p class="leise">Englische Woche: Bis zum Spiel sind es nur wenige Tage, deshalb passen mehrere Gespräche auf denselben Tag.</p>';
const terminDatum = (t, tag) => { const d = tagDatum(S,t,tag); return `${d.getUTCDate()}.${d.getUTCMonth()+1}.`; };
const heuteText = d => d.t===S.spieltag && d.tag===heuteTag(S) && !wocheFertig(S); // nach dem Training am Freitag steht oben schon Samstag, dann heißt der Tag beim Namen
const terminText = x => x.t>SPIELTAGE ? 'jetzt in der Sommerpause' : heuteText(x) ? 'heute' : `${wtagName(x.t, x.tag)}, ${terminDatum(x.t, x.tag)}`;
const terminKnopf = {einzel:'Einzelgespräch vereinbaren', vertrag:'Vertragsgespräch vereinbaren', verein:'Termin mit dem Verein vereinbaren', berater:'Termin mit dem Berater vereinbaren', frei:'Termin mit dem Berater vereinbaren', leihe:'Leihgespräch vereinbaren', gebot:'Termin zum Nachverhandeln'};
// Knopf zum Vereinbaren, aufgeklappt die freien Tage. Steht schon ein Termin, lässt er sich verschieben oder absagen
function terminWahl(p, art){
  const k = `${p.id}|${art}`, x = terminVon(S, p.id, art), tage = terminTage(S).filter(d=>terminPasst(S, p.id, art, d)), pause = pauseJetzt(S);
  if(amSpieltag(S)) return '<p class="leise">Am Spieltag gibt es keine Gespräche.</p>';
  if(x && x===terminFaellig(S)) return `<div class="terminwahl"><p><b>${TERMINART[art].name}:</b> steht jetzt an.</p><button class="knopf voll" data-nav="woche">Zum Gespräch</button></div>`;
  if(!tage.length) return `<p class="leise">${pause ? `In dieser ${pausenName(S)} ist kein Tag mehr für Gespräche übrig.` : art==='leihe' ? `Leihen lassen sich nur bei offenem Transferfenster besprechen, wieder ${fensterWieder(S)}.` : 'Gerade ist kein Tag für ein Gespräch frei.'}</p>`;
  if(pause) return `<div class="terminwahl"><button class="knopf voll" data-tsetzen="${k}|${tage[0].t}|-1">${TERMINART[art].name} führen</button><p class="leise">${pausenName(S)}: Gespräche gehen sofort, noch ${pausenTage(S)===1?'eines':pausenTage(S)}.</p></div>`;
  if(terminAuf!==k) return `<div class="terminwahl">${x ? `<p><b>${TERMINART[art].name}:</b> ${terminText(x)}</p>` : ''}<div class="reihe"><button class="knopf ${x?'':'voll'}" data-tauf="${k}">${x ? 'Verschieben' : terminKnopf[art]}</button>${x?`<button class="knopf" data-tweg="${k}">Absagen</button>`:''}</div></div>`;
  const m = spielerMap(S), kauf = art==='verein' || art==='berater', knopf = d => { const eigen = d.x===x && !!x, zu = kauf && fensterOffen(S) && !fensterAmTag(d.t);
    return `<button class="tagknopf ${eigen?'an':''}" data-tsetzen="${k}|${d.t}|${d.tag}" ${d.x && !eigen?'disabled':''}><b>${heuteText(d) ? 'Heute' : wtagKurz(d.t, d.tag)}</b><span>${d.x && !eigen ? esc((m[d.x.pid]||{name:'belegt'}).name) : zu ? 'Fenster zu' : terminDatum(d.t, d.tag)}</span></button>`; };
  const woche = t => { const l = tage.filter(d=>d.t===t); return l.length ? `<p class="leise">Vor dem ${t}. Spieltag</p>${englischHinweis(t)}<div class="tagwahl">${l.map(knopf).join('')}</div>` : ''; };
  const letzte = kauf && fensterOffen(S) && !fensterAmTag(S.spieltag+1);
  return `<div class="terminwahl"><p><b>${TERMINART[art].name}:</b> Wann?</p>${woche(S.spieltag)}${woche(S.spieltag+1)}${letzte ? `<p class="gelb">Nach dem ${S.spieltag}. Spieltag schließt das Transferfenster. Soll er sofort kommen, müssen die Gespräche mit Verein und Berater vorher stattfinden, an zwei verschiedenen Tagen.</p>` : ''}
    <button class="knopf" data-tauf="">Abbrechen</button></div>`;
}
// Im Spielerprofil des eigenen Kaders
function terminTeil(p){
  if(p.verein!==S.eigen) return '';
  return `<div class="termin"><b>Gespräche</b>${terminWahl(p, 'einzel')}${p.leihe || p.ende || p.frei ? '' : terminWahl(p, 'vertrag')}</div>`;
}
function terminKlick(d){
  let r = null, los = false;
  if(d.tauf!==undefined) terminAuf = d.tauf || null;
  else if(d.tsetzen){ const [pid, art, t, tag] = d.tsetzen.split('|'); terminAuf = null; r = terminVereinbaren(S, pid, art, +t, +tag);
    const x = terminVon(S, pid, art); if(!r){ if(terminFaellig(S)===x) los = true; else r = `Termin steht: ${terminText(x).replace(/\.$/, '')}.`; } speichern(); }
  else if(d.tweg){ const [pid, art] = d.tweg.split('|'), x = terminVon(S, pid, art); terminAbsagen(S, pid, art); r = x && x.an ? 'Gespräch vertagt. Weiter geht es beim nächsten Termin.' : 'Gespräch abgesagt.'; speichern(); }
  else return false;
  if(los){ if(profilAuf) profilSchliessen(); zeige('woche'); return true; }
  if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
  if(!S.live) renderHalten();
  if(r) melde(r);
  return true;
}
// Wer die Woche überspringt, landet trotzdem beim vereinbarten Gespräch
function terminHalt(){
  if(vorfallOffen(S) && !terminFaellig(S)){ zeige('woche'); melde('Hier wartet noch eine Entscheidung.'); return true; }
  if(!terminFaellig(S) && !terminNaechster(S)) return false;
  wocheSpielen(S, true); speichern(); zeige('woche'); if(terminFaellig(S)) melde('Hier steht das vereinbarte Gespräch an.');
  return true;
}

// ----- Das Gespräch am Tag des Termins -----
function gespraechSeite(f){
  const art = terminArt(f), p = spielerMap(S)[f.pid], neu = !f.an && ((art==='verein' && !(S.markt.find(e=>e.id===p.id)||{}).vh) || (art==='frei' && !freiGespraech(S, p.id))), nein = terminEroeffnen(S, f);
  if(neu) speichern(); // was der Gegenüber zur Begrüßung fordert, steht damit fest
  const wer = `<div class="reihe" style="flex-wrap:nowrap;gap:14px;margin-bottom:10px">${portraet(p, 'mittel-p')}<span><b>${esc(p.vorname)} ${esc(p.name)}</b> (${p.pos}, ${sk(p.staerke)}), ${p.alter} Jahre<br><span class="leise">${esc(vereinVon(S,p.verein).name)}, Marktwert ${mio(marktwert(p))}, Wechselwille ${prozent(interesse(S,p))}</span></span></div>`;
  const e = (S.markt||[]).find(x=>x.id===p.id), l = (S.leihmarkt||[]).find(x=>x.id===p.id);
  if(art==='leihe' && (leihOffen!==p.id || !leihForm)) leihAufklappen(p.id);
  if(['verein','leihe','gebot'].includes(art)) f.geg = art==='gebot' ? (S.angebote.find(a=>a.pid===p.id)||{}).vid : p.verein; // nach dem Wechsel stünde sonst der falsche Verein im Bild (js/mimik.js)
  const tisch = art==='einzel' ? gespraechKarte(p) : art==='vertrag' ? gespraechKarte(p, true)
    : `<div class="karte">${wer}<div class="fremd">${art==='frei' ? nein ? `<p>${esc(nein)}</p>` : freiTisch(p) : art==='leihe' ? mimikGespraech('leihe', p, f.geg)+leihTisch(l, p) : art==='gebot' ? mimikGespraech('gebot', p, f.geg)+gebotKarte(S.angebote.findIndex(a=>a.pid===p.id), true) : `${wechselZeit(S,p) ? '' : zeitWahl(p)}${kaufTisch(e, p)}`}</div></div>`;
  return `<h2>${TERMINART[art].name}</h2>${tisch}
    <button class="knopf" data-tweg="${p.id}|${art}" style="width:100%;margin-bottom:12px">${f.an ? 'Gespräch vertagen' : 'Gespräch absagen'}</button>`;
}
// Was beim letzten Gespräch von heute herausgekommen ist und wie es weitergeht
function gespraechErgebnis(){
  const x = termineVon(S).filter(y=>y.ok && y.r && y.t===S.spieltag && y.tag===heuteTag(S) && !y.wp===!pauseVorSpieltag(S)).pop(), p = x && spielerMap(S)[x.pid]; if(!p) return '';
  const art = terminArt(x), weiter = art==='verein' && terminGilt(S, {...x, art:'berater'}, p) ? 'berater' : art==='vertrag' && laeuftAus(S, p) && terminGilt(S, x, p) ? 'vertrag'
    : x.vertagt && terminGilt(S, x, p) ? art : null;
  return `<div class="karte"><h3 style="margin-top:0">${esc(terminName(S, x))}</h3>${mimikErgebnis(x, p)}<p>${esc(x.r)}</p>${weiter ? terminWahl(p, weiter) : ''}</div>`;
}
function pausenGespraech(f){
  return `<div class="tafel"><p class="leise mitte">${pausenName(S)}</p><h2 class="mitte" style="margin:4px 0 0">${f ? 'Zeit für ein Gespräch' : 'Das Gespräch ist geführt'}</h2></div>${f ? gespraechSeite(f) : gespraechErgebnis()}
    ${f ? '' : '<div class="reihe"><button class="knopf voll" data-nav="markt">Zum Markt</button><button class="knopf" data-nav="gespraeche">Gespräche</button><button class="knopf" data-nav="buero">Büro</button></div>'}`;
}

// ----- Training, Reiter „Gespräche“: Terminkalender und Spieler mit Sorgen -----
function terminKalender(){
  if(pauseJetzt(S)){ const l = termineOffen(S), m = spielerMap(S);
    return `<div class="karte"><p>In der ${pausenName(S)} führst du Gespräche sofort. Noch ${pausenTage(S)} sind möglich.</p>${l.map(x=>`<div class="reihe" style="justify-content:space-between;margin-top:8px"><span>${esc(terminName(S, x))}, ${terminText(x)}</span>${x===terminFaellig(S) ? '<button class="knopf voll" data-nav="woche">Führen</button>' : `<button class="knopf" data-tweg="${x.pid}|${terminArt(x)}">Absagen</button>`}</div>`).join('')}</div>`; }
  const tage = terminTage(S), m = spielerMap(S);
  if(!tage.length) return '<div class="karte"><p class="leise">Am Spieltag gibt es keine Gespräche.</p></div>';
  return [S.spieltag, S.spieltag+1].map(t=>{ const l = tage.filter(d=>d.t===t); return l.length ? `<h4>Vor dem ${t}. Spieltag</h4>${englischHinweis(t)}<div class="karte liste">${l.map(d=>{ const x = d.x;
    return `<div class="tzeile ${x?'':'frei'}"><span><b>${heuteText(d) ? 'Heute' : wtagName(d.t, d.tag)}</b><small>${terminDatum(d.t, d.tag)}</small></span><span>${x ? `${TERMINART[terminArt(x)].name}<br><span class="info">${m[x.pid] ? `${pname(m[x.pid])}, ${esc(vereinVon(S,m[x.pid].verein).kurz)}` : ''}</span>` : 'frei'}</span>
      ${!x || x.ok ? (x ? '<span class="leise">erledigt</span>' : '') : x===terminFaellig(S) ? '<button class="knopf voll" data-nav="woche">Führen</button>' : `<button class="knopf" data-tweg="${x.pid}|${terminArt(x)}">Absagen</button>`}</div>`; }).join('')}</div>` : ''; }).join('');
}
function gespraecheSeite(){
  const kader = spielerVon(S,S.eigen), wahl = kader.find(p=>p.id===gWahl);
  const grund = p => [p.moral<0 && `Moral ${MORAL[p.moral]}`, laeuftAus(S,p) && 'Vertrag läuft aus', p.bank>=3 && `${p.bank} Spiele auf der Bank`].filter(Boolean).join(' · ');
  const sorgen = kader.filter(grund).sort((a,c)=>a.moral-c.moral || c.staerke-a.staerke).slice(0,6);
  return `<h3 id="gespraeche" style="margin-top:0">Mit einem Spieler reden</h3>
  <select id="gWahl" aria-label="Spieler" style="width:100%;margin-bottom:8px"><option value="">Spieler fürs Gespräch wählen …</option>${kader.slice().sort((a,c)=>a.moral-c.moral || a.vertragBis-c.vertragBis).map(p=>`<option value="${p.id}" ${p.id===gWahl?'selected':''}>${pname(p)} · ${p.pos} · Moral ${MORAL[p.moral]} · Vertrag bis ${vertragJahr(p.vertragBis)}</option>`).join('')}</select>
  ${wahl ? `<div class="karte"><div class="reihe" style="flex-wrap:nowrap;gap:14px;margin-bottom:6px">${portraet(wahl, 'mittel-p')}<span><b>${esc(wahl.vorname)} ${esc(wahl.name)}</b> (${wahl.pos}, ${sk(wahl.staerke)}, Moral ${MORAL[wahl.moral]}, Vertrag bis ${vertragJahr(wahl.vertragBis)})</span></div>${terminTeil(wahl)}</div>` : ''}
  ${sorgen.length?`<h3>Hier drückt der Schuh</h3><div class="karte liste">${sorgen.map(p=>`<button class="zeile ${p.id===gWahl?'an':''}" data-gwahl="${p.id}" style="grid-template-columns:40px minmax(0,1fr) 12px">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${grund(p)}</span></span><i class="pfeil"></i></button>`).join('')}</div>`:'<p class="leise">Gerade hat niemand Gesprächsbedarf.</p>'}
  <h3>Deine Termine</h3><p class="leise">Ein Gespräch am Tag, an Spieltagen keines. Das gilt für Spieler, Vereine und Berater zusammen.</p>
  ${terminKalender()}`;
}
