// ================= Verhandlungstische mit Klauseln: Verein, Berater, ablösefrei, eigener Vertrag =================
// Ein Tisch ist ein <div class="tisch" data-tisch="Art|Spieler-ID"> voller Auswahlfelder (data-kf). Jede Änderung rechnet nur die Bewertung darunter neu.
// Was zuletzt eingestellt war, bleibt für die nächste Runde stehen (tischStand), aber nicht im Spielstand.
const tischStand = {};
const KLNAME = {tor:'Torprämie', einsatz:'Einsatzprämie', erfolg:'Erfolgsprämie', steig:'Gehaltssteigerung', auto:'Automatische Verlängerung', stamm:'Stammplatzgarantie', aus:'Ausstiegsklausel'};
const KLKURZ = {tor:'Prämie je Tor', einsatz:'Prämie je Einsatz', erfolg:'Prämie für Platz 1 bis 3', steig:'Mehr Gehalt je Saison', auto:'Ein Jahr länger', stamm:'Stammplatzgarantie', aus:'Ausstiegsklausel'}; // Beschriftung der Felder
const klName = (p, k) => k==='tor' && p.pos==='TW' ? 'Zu-null-Prämie' : KLNAME[k];
const NZNAME = {raten:'Abschlag für Raten', weiter:'Weiterverkauf', einsatz:'Nachzahlung Einsätze', erfolg:'Nachzahlung Erfolg', rueck:'Rückkaufrecht', tausch:'Tauschspieler'};
const tischFeld = (k, titel, opts, wert) => `<label class="kfeld"><span>${titel}</span><select data-kf="${k}">${opts.map(([w,t,aus])=>`<option value="${w}" ${String(w)===String(wert)?'selected':''} ${aus?'disabled':''}>${t}</option>`).join('')}</select></label>`;
const tischWerte = box => Object.fromEntries([...box.querySelectorAll('[data-kf]')].map(s=>[s.dataset.kf, s.dataset.kf==='tausch' ? s.value||null : +s.value]));
const tischAlt = (art, p) => tischStand[`${art}|${p.id}`] || {};
const eindeutig = l => l.filter((x,i)=>l.findIndex(y=>y[0]===x[0])===i);
const nurKl = w => { const kl = {}; KLAUSEL.forEach(k=>{ if(w[k]) kl[k] = w[k]; }); return kl; };
const naechste = (opts, x) => opts.reduce((a,o)=>Math.abs(o[0]-x)<Math.abs(a[0]-x) ? o : a)[0]; // Auswahl, die einem früheren Wert am nächsten kommt

// Auswahlfelder für die Klauseln eines Spielervertrags. G: Gehaltswunsch, w: bisherige Auswahl oder laufender Vertrag
function klFelder(p, G, w){
  const wer = klWunsch(p), name = k => `${k==='tor' && p.pos==='TW' ? 'Prämie je Zu-null-Spiel' : KLKURZ[k]}${k===wer?' ★':''}`;
  const geld = (l, r) => [[0,'keine'], ...eindeutig(l.map(f=>{ const x = Math.max(r, Math.round(G*f/r)*r); return [x, euro(x)]; }))], mw = marktwert(p);
  const mit = (k, opts) => tischFeld(k, name(k), opts, w[k] ? naechste(opts.slice(1), w[k]) : 0);
  return `<h4>Klauseln und Prämien</h4><div class="kfelder">
    ${mit('tor', geld([0.005,0.01,0.02,0.03,0.05], 500))}${mit('einsatz', geld([0.0025,0.005,0.01,0.015], 500))}
    ${mit('erfolg', geld([0.05,0.1,0.2,0.3], 5000))}${mit('steig', [[0,'keine'],[0.03,'3 %'],[0.05,'5 %'],[0.1,'10 %']])}
    ${mit('auto', [[0,'keine'],...[15,20,25].map(n=>[n,`ab ${n} Einsätzen`])])}${mit('stamm', [[0,'keine'],[1,`${BALANCE.klausel.stammMindest} von ${BALANCE.klausel.stammSpiele} Spielen`]])}
    ${mit('aus', [[0,'keine'],...eindeutig([1.2,1.5,2].map(f=>{ const x = Math.max(50000, Math.round(mw*f/50000)*50000); return [x, mio(x)]; }))])}</div>
    <p class="leise">★ Darauf legt er besonderen Wert.</p>`;
}
const balken = (q, text) => { const x = Math.round(q*100); mimikQ = q; return `<div class="kbalken"><i class="${q>=1?'gut':q>=0.85?'':'schlecht'}" style="width:${begrenzt(x,3,100)}%"></i></div><p><b class="${q>=1?'plus':''}">${x} %</b> ${text}</p>`; };
// Was jede Zugabe bringt: [[Name, Wert]], einheit steht hinter der Zahl
const teileText = (l, einheit, stellen) => { const t = l.filter(([,x])=>Math.abs(x)>=0.5/10**stellen).map(([t,x])=>`${t} <span class="${x<0?'minus':'plus'}">${x<0?'−':'+'}${komma(Math.abs(x), stellen)} ${einheit}</span>`); return t.length ? `<p class="leise">${t.join(' · ')}</p>` : ''; };
const klTeile = (p, kl, G, jahre) => teileText(klWerte(S, p, kl, G, jahre).map(([k,x])=>[klName(p, k), x*100]), '%', 1);
// Was der Vertrag dich im Jahr kostet und worauf du dich einlässt
function klFolgen(p, kl, gehalt){
  const l = [], k = klKosten(S, p, kl); l.push(`Kosten im Jahr: ${euro(gehalt)} Gehalt${k ? `, dazu im Schnitt etwa ${euro(Math.round(k/1000)*1000)} Prämien` : ''}.`);
  if(kl.stamm) l.push('Brichst du die Garantie zweimal in einer Saison, endet sein Vertrag im Sommer.');
  if(kl.aus) l.push(`Zahlt ein Verein ${mio(kl.aus)}, ist er weg, ob es dir passt oder nicht.`);
  return `<p class="leise">${l.join(' ')}</p>`;
}

// Bewertung unter den Feldern, je Art des Gesprächs
const TISCHWERT = {
  verein(p, w){ const e = (S.markt||[]).find(x=>x.id===p.id), v = e.vh, art = v ? v.art||vereinsArt(S,p) : vereinsArt(S,p), ask = v ? v.ask : e.preis, l = vereinsWerte(S, p, w, art), wert = l.reduce((a,x)=>a+x[1],0), erste = ersteRate(w.abl, w.raten), frei = freiesGeld(S);
    const spaeter = [w.raten>1 && w.abl>0 && `${mio(w.abl-erste)} in ${w.raten===2?'einer Rate':'zwei Raten'} zu Beginn der nächsten ${w.raten===2?'Saison':'Saisons'}`, w.einsatz && `${euro(w.einsatz)} nach ${BALANCE.klausel.nachSpiele} Einsätzen`, w.erfolg && `${euro(w.erfolg)} bei Platz 1 bis 3`, w.weiter && `${anteilText(w.weiter)} vom Erlös, falls du ihn verkaufst`].filter(Boolean);
    return `${balken(wert/ask, `der Forderung, für den Verein ist dein Paket ${mio(Math.round(wert/10000)*10000)} wert.`)}${teileText(l.slice(1).map(([k,x])=>[NZNAME[k], x/1e6]), 'Mio. €', 2)}
      <p class="leise">Beim Wechsel zahlst du ${erste ? mio(erste) : 'nichts'}${spaeter.length ? `, später ${spaeter.join(', ')}` : ''}.${w.rueck ? ` Bis zu zwei Sommer lang darf der Verein ihn für ${mio(rueckPreis(p, w.abl))} zurückholen.` : ''}${erste>frei ? ` <span class="minus">Dafür reicht dein freies Geld von ${mio(frei)} nicht.</span>` : ''}</p>`; },
  berater(p, w){ const v = S.markt.find(x=>x.id===p.id).vh, G = v.forderung, kl = nurKl(w), wert = w.gehalt/G + w.hand/G*0.6 - laufzeitAbzug(p, w.jahre, laufzeitWunsch(p)) + klSumme(S, p, kl, G, w.jahre);
    return balken(wert, 'dessen, was er haben will.')+klTeile(p, kl, G, w.jahre)+klFolgen(p, kl, w.gehalt); },
  frei(p, w){ const g = freiGespraech(S, p.id), G = g.gehalt, kl = nurKl(w), wert = w.gehalt/G + (w.hand-g.hand)/G*BALANCE.frei.handgeldZaehlt - laufzeitAbzug(p, w.jahre, laufzeitWunsch(p)) + klSumme(S, p, kl, G, w.jahre);
    return `${balken(Math.max(0,wert), 'dessen, was er haben will.')}${klTeile(p, kl, G, w.jahre)}<p>${handPlan(w.hand, w.jahre)}</p>${klFolgen(p, kl, w.gehalt)}`; },
  vertrag(p, w){ const kl = nurKl(w), q = vertragWille(S, p, w.jahre, w.gehalt, kl), G = vertragForderung(S,p); mimikQ = q;
    return `<p>Zusage: <b class="${q>=0.6?'plus':q<0.35?'minus':''}">${q>=0.85?'sehr wahrscheinlich':q>=0.6?'wahrscheinlich':q>=0.35?'offen':'unwahrscheinlich'}</b></p>${klTeile(p, kl, G, w.jahre)}${klFolgen(p, kl, w.gehalt)}`; }};
const tischWert = (art, p, w) => `<div class="tischwert" aria-live="polite">${TISCHWERT[art](p, w)}</div>`;
// Ein Tisch: Felder, Bewertung, Knopf. Die Bewertung zeigt beim Öffnen schon die Vorauswahl, deshalb stehen dieselben Werte in w
const tisch = (art, p, felder, w, knopf) => `<div class="tisch" data-tisch="${art}|${p.id}">${felder}<div class="mzettel">${tischWert(art, p, w)}<span class="mklein">${mimikKlein(art, p)}</span></div><button class="knopf voll" data-kbiete="1" style="width:100%">${knopf}</button></div>`;
document.addEventListener('change', e=>{ const f = e.target.closest && e.target.closest('[data-kf]'), box = f && f.closest('.tisch'); if(!box) return;
  const [art, pid] = box.dataset.tisch.split('|'), p = spielerMap(S)[pid], w = tischWerte(box); tischStand[box.dataset.tisch] = w;
  box.querySelector('.tischwert').innerHTML = TISCHWERT[art](p, w); mimikSchielen(); });

const jahreOpts = ende => [1,2,3,4,5].map(j=>[j, `${jahreText(j)} (${vertragJahr(ende(j))})`]);
// ----- Verein: Ablöse und alles, was sich staffeln lässt -----
function vereinTisch(e, p){
  const v = e.vh, ask = v ? v.ask : e.preis, frei = freiesGeld(S), alt = tischAlt('verein', p), abl = [], b = BALANCE.klausel;
  for(let f=0.3; f<=1.501; f+=0.05) abl.push(Math.round(ask*f/50000)*50000);
  const tausch = wechselZeit(S,p)==='sofort' ? tauschbar(S, p).slice(0,14) : [], summen = [...(tausch.length ? [0] : []), ...new Set(abl.filter(x=>x>0))], geht = summen.filter(x=>ersteRate(x,3)<=frei);
  if(!geht.length) return `<p class="minus">Selbst eine kleine erste Rate übersteigt dein freies Geld von ${mio(frei)}${gebunden(S)?` (Kontostand abzüglich ${mio(gebunden(S))} für vereinbarte Zugänge)`:''}. Geld gibt es über einen Kredit oder Verkäufe.</p><div class="reihe"><button class="knopf" data-nav="geld">Kredit aufnehmen</button><button class="knopf" data-nav="verkaufen">Spieler verkaufen</button></div>`;
  const nach = [0.05,0.1,0.2,0.3].map(f=>Math.max(10000, Math.round(ask*f/10000)*10000));
  const nachOpts = [[0,'keine'], ...eindeutig(nach.map(x=>[x, euro(x)]))], nah = (k, opts) => alt[k] ? naechste(opts.slice(1), alt[k]) : 0;
  const w = {raten:alt.raten||1, weiter:alt.weiter||0, einsatz:nah('einsatz', nachOpts), erfolg:nah('erfolg', nachOpts), rueck:alt.rueck||0, tausch:tausch.some(x=>x.q.id===alt.tausch) ? alt.tausch : null};
  w.abl = alt.abl!==undefined ? naechste(summen.map(x=>[x]), alt.abl) : geht.filter(x=>x<=ask && x<=frei).pop() || geht[geht.length-1];
  if(alt.abl===undefined && ersteRate(w.abl, w.raten)>frei) w.raten = 3;
  const felder = `<div class="kfelder">${tischFeld('abl', 'Ablöse', summen.map(x=>[x, x ? mio(x) : 'keine, nur Tausch', ersteRate(x,3)>frei]), w.abl)}
    ${tischFeld('raten', 'Zahlung', [[1,'sofort'],[2,'2 Jahresraten'],[3,'3 Jahresraten']], w.raten)}
    ${tischFeld('weiter', 'Beteiligung am Weiterverkauf', [[0,'keine'],...[0.1,0.2,0.3].map(x=>[x,anteilText(x)])], w.weiter)}
    ${tischFeld('einsatz', `Nachzahlung ab ${b.nachSpiele} Einsätzen`, nachOpts, w.einsatz)}${tischFeld('erfolg', 'Nachzahlung für Platz 1 bis 3', nachOpts, w.erfolg)}
    ${tischFeld('rueck', 'Rückkaufrecht', [[0,'keines'],[1,`für ${mio(rueckPreis(p, ask))}`]], w.rueck)}
    ${tausch.length ? tischFeld('tausch', 'Tauschspieler', [['','keiner'], ...tausch.map(({q,wert})=>[q.id, `${pname(q)} (${q.pos}, ${sk(q.staerke)}), zählt ${mio(wert)}`])], w.tausch||'') : ''}</div>`;
  return `<p>Der Verein will <b>${mio(ask)}</b>.</p>${tisch('verein', p, felder, w, 'Bieten')}
    <p class="leise">${v?`Geduld des Vereins: ${'●'.repeat(Math.max(0,v.geduld))}${'○'.repeat(Math.max(0,BALANCE.verhandlungen-v.geduld))}`:'Wer zu tief bietet, verärgert den Verein. Unter 75 % kostet es doppelt Geduld.'}${v&&v.konk?' · Konkurrenz bietet mit, jede Runde kann die letzte sein.':''}</p>`;
}
// Vorauswahl für Gehalt, Handgeld und Laufzeit, dazu die Klauseln
function vertragsFelder(p, G, geh, hand, jahre, w){
  return `<div class="kfelder">${tischFeld('gehalt', 'Gehalt im Jahr', geh.map(x=>[x, euro(x)]), w.gehalt)}${tischFeld('jahre', 'Laufzeit', jahre, w.jahre)}${hand ? tischFeld('hand', 'Handgeld', hand, w.hand) : ''}</div>${klFelder(p, G, w)}`;
}
const gehaltOpts = (G, von, bis) => { const l = []; for(let f=von; f<=bis+0.001; f+=0.05) l.push(Math.round(G*f/5000)*5000); return [...new Set(l)]; };
// Klauseln so vorwählen, wie klFelder sie anzeigt: Die Beträge hängen am Gehaltswunsch und verschieben sich mit ihm
function tischFertig(art, p, felder, w, knopf){
  const box = document.createElement('div'); box.innerHTML = felder; return tisch(art, p, felder, tischWerte(box), knopf);
}
function beraterTisch(e, p){
  const v = e.vh, G = v.forderung, d = v.deal||{}, alt = tischAlt('berater', p), geh = gehaltOpts(G, 0.6, 1.7), ende = j => wechselZeit(S,p)==='spaeter' ? vertragEndeAb(naechstesFenster(S), j) : vertragEnde(S, j);
  const w = {...alt, gehalt:alt.gehalt ? naechste(geh.map(x=>[x]), alt.gehalt) : naechste(geh.map(x=>[x]), G), jahre:alt.jahre||laufzeitWunsch(p), hand:alt.hand||0};
  return `<p>Ablöse vereinbart: <span class="plus" style="font-weight:700">${esc(gebotText(S, p, {...d, abl:v.abl}))}</span></p>
    ${tischFertig('berater', p, vertragsFelder(p, G, geh, [0,50000,100000,250000,500000].map(h=>[h, h?euro(h):'keines']), jahreOpts(ende), w), w, 'Anbieten')}
    <p class="leise">Geduld des Beraters: ${'●'.repeat(Math.max(0,v.bGeduld))}. Handgeld zählt einmalig, das Gehalt jedes Jahr.</p>`;
}
function freiAngebotTisch(p, g){
  const frei = freiesGeld(S), alt = tischAlt('frei', p), geh = gehaltOpts(g.gehalt, 0.6, 1.5), hand = [0]; for(let f=0.25; f<=2.001; f+=0.25) hand.push(Math.round(g.hand*f/10000)*10000);
  const opts = [...new Set(hand)], vor = opts.filter(h=>h<=g.hand && handRate(h, laufzeitWunsch(p))<=frei).pop();
  const w = {...alt, gehalt:naechste(geh.map(x=>[x]), alt.gehalt||g.gehalt), jahre:alt.jahre||laufzeitWunsch(p), hand:alt.hand===undefined ? vor : naechste(opts.map(x=>[x]), alt.hand)};
  return tischFertig('frei', p, vertragsFelder(p, g.gehalt, geh, opts.map(h=>[h, h?euro(h):'keines', handRate(h, 5)>frei]), jahreOpts(j=>S.saison+j), w), w, 'Anbieten');
}
function vertragTeil(p){
  const G = vertragForderung(S,p), wunsch = verlaengerungWunsch(S,p), alt = tischStand[`vertrag|${p.id}`] || klVon(p) || {}, geh = gehaltOpts(G, 0.7, 1.5);
  const w = {...alt, gehalt:naechste(geh.map(x=>[x]), alt.gehalt||G), jahre:alt.jahre||wunsch};
  return `<p>Er fordert etwa <b>${euro(G)}</b> im Jahr und denkt an ${jahreText(wunsch)} ab Sommer. ${esc(klWunschText(p))}</p>
  ${klVon(p) ? `<p class="leise">Bisher vereinbart: ${esc(klListe(p, klVon(p)).join(', '))}. Was du hier nicht wieder anbietest, fällt mit dem neuen Vertrag weg.</p>` : ''}
  ${tischFertig('vertrag', p, vertragsFelder(p, G, geh, null, jahreOpts(j=>S.saison+j), w), w, 'Anbieten')}`;
}

// ----- Anzeige laufender Klauseln: Verträge, Profil, Finanzen -----
function klStand(p){ // Zeilen mit Fortschritt für den eigenen Kader
  const kl = klVon(p), nz = nzVon(p), w = beteiligung(p, S.eigen), l = [];
  if(kl){ l.push(...klListe(p, kl).map(t=>t.startsWith('ein Jahr länger') && p.vertragBis===S.saison ? `${t} (bisher ${Math.min(kl.auto, p.einsaetze-kl.e0)})` : t));
    if(kl.br) l.push('Garantie schon einmal gebrochen'); }
  if(nz){ const an = vereinVon(S, nz.an).kurz; if(nz.einsatz) l.push(`${tsdT(nz.einsatz)} an ${an} nach ${BALANCE.klausel.nachSpiele} Einsätzen (bisher ${Math.min(BALANCE.klausel.nachSpiele, p.einsaetze-nz.e0)})`); if(nz.erfolg) l.push(`${tsdT(nz.erfolg)} an ${an} bei Platz 1 bis 3`); if(nz.rueck) l.push(`${an} darf ihn bis Sommer ${nz.rueck.bis} für ${mioT(nz.rueck.preis)} zurückholen`); }
  if(w) l.push(`${vereinVon(S, w.von).kurz} bekommt ${anteilText(w.pct)} vom nächsten Verkauf`);
  return l;
}
const klProfil = p => { const l = p.verein===S.eigen ? klStand(p) : []; return l.length ? `<div style="grid-column:1/-1"><b>Klauseln</b>${l.map(esc).join('<br>')}</div>` : ''; };
// Offene Raten und mögliche Nachzahlungen
function klauselKarte(){
  const nz = spielerVon(S,S.eigen).map(p=>[p, nzVon(p)]).filter(([,n])=>n && (n.einsatz||n.erfolg)), w = S.spieler.filter(p=>p.wv && p.wv.von===S.eigen && p.wv.v===p.verein);
  if(!nz.length && !w.length) return '';
  return `<div class="karte"><h3 style="margin-top:0">Bedingungen aus Transfers</h3>${nz.length ? `<table>${nz.map(([p,n])=>`<tr><td>${esc(p.vorname)} ${esc(p.name)}<br><span class="leise">${[n.einsatz && `nach ${BALANCE.klausel.nachSpiele} Einsätzen, bisher ${Math.min(BALANCE.klausel.nachSpiele, p.einsaetze-n.e0)}`, n.erfolg && 'bei Platz 1 bis 3'].filter(Boolean).join(' und ')}</span></td><td class="r minus">${mio((n.einsatz||0)+(n.erfolg||0))}</td></tr>`).join('')}</table><p class="leise">Fällig wird das nur, wenn es so kommt.</p>` : ''}
    ${w.length ? `<p><b>Du verdienst mit beim Weiterverkauf:</b> ${w.map(p=>`${pname(p)} (${esc(vereinVon(S,p.verein).kurz)}, ${anteilText(p.wv.pct)})`).join(', ')}.</p>` : ''}</div>`;
}
// Feste Ablöse bei fremden Spielern
function klauselKnopf(p){
  const preis = fremdeKlausel(S, p), e = (S.markt||[]).find(x=>x.id===p.id); if(!preis || nurAbloesefrei(S,p) || wechselFrei(S,p) || !wechselZeit(S,p) || alleVorvertraege(S).some(x=>x.pid===p.id) || (e && e.vh && e.vh.phase!=='verein')) return '';
  return `<p>In seinem Vertrag steht eine <b>Ausstiegsklausel über ${mio(preis)}</b>. Wer sie zahlt, muss den Verein nicht fragen. Raten gibt es dann keine.</p><div class="reihe"><button class="knopf" data-kzieh="${p.id}" ${preis>freiesGeld(S)?'disabled':''}>Klausel ziehen</button></div>`;
}
function klauselKlick(d, b){
  const neu = text => { speichern(); renderHalten(); if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; } document.querySelectorAll('.vlog').forEach(l=>{ l.scrollTop = l.scrollHeight; }); if(text) melde(text); };
  if(d.kzieh){ neu(klauselZiehen(S, d.kzieh)); return true; }
  if(d.beteilig){ const [i, pct] = d.beteilig.split('|'); neu(terminFuehren(S, (S.angebote[+i]||{}).pid, ['gebot'], ()=>beteiligungFordern(S, +i, +pct))); return true; }
  if(!d.kbiete) return false;
  const box = b.closest('.tisch'), [art, pid] = box.dataset.tisch.split('|'), w = tischWerte(box), kl = nurKl(w); tischStand[box.dataset.tisch] = w;
  let r;
  if(art==='verein') r = terminFuehren(S, pid, ['verein'], ()=>verhandelnVerein(S, pid, w));
  else if(art==='berater'){ r = terminFuehren(S, pid, ['berater'], ()=>verhandelnSpieler(S, pid, w.gehalt, w.jahre, w.hand, kl)); if(r.includes('unterschreibt') || r.startsWith('Einigung')) offen = null; }
  else if(art==='frei') r = terminFuehren(S, pid, ['frei'], ()=>freiBieten(S, pid, w.gehalt, w.jahre, w.hand, kl));
  else { const x = terminFaellig(S), frech = vertragWille(S, spielerMap(S)[pid], w.jahre, w.gehalt, kl)<0.15; if(x && frech) x.frech = 1; r = x && x.pid===pid && terminArt(x)==='vertrag' ? gespraech(S, pid, 'vertrag', w.jahre, w.gehalt, kl) : 'Dafür brauchst du erst einen Termin.'; }
  neu(r); return true;
}
