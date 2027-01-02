// ================= Leihen: Reiter „Leihen“ im Markt, dazu Hinweise in Kader, Profil und Büro =================
let leihTab = 'holen', leihEndeWahl = 'saison', leihForm = null, leihOffen = null, leihKaufFrage = null; // leihForm: Angebot für den aufgeklappten Spieler
const zehntel = x => x.toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1});
const leihBis = p => p.leihe.bis.t===SPIELTAGE ? `bis Saisonende ${saisonText(p.leihe.bis.saison)}` : `bis ${zumWinter()} ${saisonText(p.leihe.bis.saison)}`;
const leihKurz = p => !p.leihe ? '' : p.verein===S.eigen ? ` <span class="leise">(geliehen)</span>` : '';
function leihStandText(p){
  const s = leihStand(p), d = s.plus/BALANCE.skalaSchritt;
  return `${s.einsaetze} ${s.einsaetze===1?'Einsatz':'Einsätze'}${s.tore?`, ${s.tore} ${s.tore===1?'Tor':'Tore'}`:''}${s.note?`, Ø ${noteText(s.note)}`:''}${s.plus?`, Stärke <span class="${d>0?'plus':'minus'}">${d>0?'+':'−'}${zehntel(Math.abs(d))}</span>`:''}`;
}
// Zeile im Spielerprofil
function leihProfil(p){
  if(!p.leihe) return '';
  const L = p.leihe, hier = p.verein===S.eigen;
  return `<div><b>Leihe</b>${hier?`von ${esc(vereinVon(S,L.von).name)}`:`${esc(vereinVon(S,L.von).name)} hat ihn an ${esc(vereinVon(S,p.verein).name)} verliehen`} ${leihBis(p)}. ${leihStandText(p)}</div>`;
}
// Verliehene Spieler, für Kader und Leihseite
function verliehenListe(){
  const ps = verliehenVon(S,S.eigen); if(!ps.length) return '';
  return `<h3>Verliehen</h3><div class="karte liste">${ps.map(p=>`<div class="zeile leihzeile" data-sid="${p.id}">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${wp(p.verein)} ${esc(vereinVon(S,p.verein).name)} ${leihBis(p)}<br>${leihStandText(p)}</span>
    <br><span class="info">Du zahlst ${Math.round((1-p.leihe.anteil)*100)} % vom Gehalt${p.leihe.kauf?`. Der Verein kann ihn für ${mio(p.leihe.kauf)} kaufen`:''}.</span></span><span class="st">${sk(p.staerke)}</span></div>`).join('')}</div>`;
}
function geliehenListe(){
  const ps = geliehenVon(S,S.eigen); if(!ps.length) return '';
  return `<h3>Geliehen</h3><div class="karte liste">${ps.map(p=>`<div class="zeile leihzeile" data-sid="${p.id}">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">von ${esc(vereinVon(S,p.leihe.von).name)} ${leihBis(p)}<br>${leihStandText(p)}, ${euro(p.gehalt*p.leihe.anteil/SPIELTAGE)} Gehalt je Spieltag</span></span><span class="st">${sk(p.staerke)}</span>
    ${p.leihe.kauf?`<span class="leihknopf"><button class="knopf voll" data-lkauf="${p.id}" ${p.leihe.kauf>freiesGeld(S)?'disabled':''}>${leihKaufFrage===p.id?'Wirklich kaufen':'Kaufen'} für ${mio(p.leihe.kauf)}${leihKaufFrage===p.id?'?':''}</button><span class="info">Kaufoption, danach 3 Jahre Vertrag für ${euro(optionGehalt(p))} im Jahr${p.leihe.kauf>freiesGeld(S)?'. Dafür fehlt gerade das Geld':''}.</span></span>`:''}</div>`).join('')}</div>`;
}
// Aufgaben im Büro: Kaufoptionen, die bald verfallen
const leihAufgaben = () => geliehenVon(S,S.eigen).filter(p=>p.leihe.kauf && p.leihe.bis.saison===S.saison && p.leihe.bis.t-S.spieltag<=1)
  .map(p=>[true, 'markt', `Kaufoption für ${esc(p.name)} endet ${p.leihe.bis.t<S.spieltag?'mit dem Saisonende':p.leihe.bis.t===S.spieltag?'mit diesem Spieltag':'nach dem nächsten Spieltag'}`, 'data-leihauf="1"', p.leihe.bis.t-S.spieltag+1]);
function leihAufklappen(id){ leihOffen = id; leihForm = {gebuehr:0, anteil:1, kauf:false, text:''}; }
const endeAuswahl = () => { const l = leihEnden(S), k = leihEnde(S,leihEndeWahl).k; return `<select data-lende="1" aria-label="Dauer der Leihe" style="flex:1 1 200px">${l.map(x=>`<option value="${x.k}" ${x.k===k?'selected':''}>${x.text} (${x.spiele} Spieltage)</option>`).join('')}</select>`; };

function leihTeil(kader){
  if(!S.leihmarkt) leihmarktAuffrischen(S); // Spielstände von vor den Leihen
  return `${geliehenListe()}${verliehenListe()}
  <div class="reiter" style="margin-top:12px"><button class="knopf ${leihTab==='holen'?'voll':''}" data-ltab="holen">Spieler holen</button><button class="knopf ${leihTab==='geben'?'voll':''}" data-ltab="geben">Spieler verleihen</button></div>
  ${fensterOffen(S)?'':`<div class="karte warn">Leihen geht nur bei offenem Transferfenster, wieder ${fensterWieder(S)}.</div>`}
  ${leihTab==='holen' ? holenTeil() : gebenTeil(kader)}`;
}
function holenTeil(){
  const m = spielerMap(S), liste = S.leihmarkt.map(e=>({e, p:m[e.id]})).filter(x=>x.p && !istMensch(S,x.p.verein) && leihbar(S,x.p)).sort((a,b)=>b.p.staerke-a.p.staerke);
  return `<p class="leise">Diese Spieler geben andere Vereine auf Zeit ab, meist, weil sie dort nicht zum Zug kommen. Du zahlst eine Leihgebühr und einen Teil des Gehalts. Höchstens ${BALANCE.leihe.maxHolen} Leihspieler gleichzeitig.</p>
  <div class="karte liste">${liste.map(({e,p})=>{ const auf = leihOffen===p.id, w = leihWille(S,p);
    return `<button class="zeile ${auf?'an':''}" data-lholen="${p.id}" data-sid="${p.id}" aria-expanded="${auf}">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${auchText(p)}${p.alter} J · ${esc(kurzname(vereinVon(S,p.verein), S.vereine))} · ${sterne(p)}<br>${w.ok?{Stamm:'wäre bei dir Stammspieler', Rotation:'wäre bei dir Rotationsspieler', 'Ergänzung':'wäre bei dir Ergänzung'}[w.rolle]:'<span class="minus">will nicht kommen</span>'}</span></span>
      <span class="st">${sk(p.staerke)}<small>Gebühr ${tsdT(leihGebuehr(p, leihEnde(S,leihEndeWahl), e.f))}</small></span><span>${auf?'▴':'▾'}</span></button>${auf?holenDetail(e,p,w):''}`; }).join('') || '<p class="leise" style="padding:10px">Gerade gibt niemand Spieler ab.</p>'}</div>
  <p class="leise">Die Liste ändert sich nach jedem Spieltag.</p>`;
}
// Das Leihgespräch selbst, am Tag des Termins
function leihTisch(e, p){
  const ende = leihEnde(S,leihEndeWahl), ask = leihGebuehr(p, ende, e.f), f = leihForm, geh = gehaltFuerZeit(p, ende), g = leihGeduld(S,p.id);
  const werte = [...new Set([0.5,0.75,1,1.25,1.5,2,2.5].map(x=>Math.max(10000, rund(ask*x,10000))).concat(f.gebuehr||ask))].sort((a,b)=>a-b), gebuehr = f.gebuehr||ask;
  return !leihWille(S,p).ok ? `<p>${esc(p.name)} ${leihWille(S,p).text}.</p>` : !g ? '<p class="minus">Der Verein verhandelt über ihn nicht mehr mit dir.</p>' : `<div class="reihe">${endeAuswahl()}
      <select data-lform="gebuehr" aria-label="Leihgebühr" style="flex:1 1 200px">${werte.map(x=>`<option value="${x}" ${x===gebuehr?'selected':''}>Gebühr ${euro(x)}</option>`).join('')}</select>
      <select data-lform="anteil" aria-label="Gehaltsanteil" style="flex:1 1 200px">${[1,0.75,0.5].map(x=>`<option value="${x}" ${x===f.anteil?'selected':''}>Du zahlst ${x*100} % vom Gehalt</option>`).join('')}</select>
      <select data-lform="kauf" aria-label="Kaufoption" style="flex:1 1 200px"><option value="0">ohne Kaufoption</option><option value="1" ${f.kauf?'selected':''}>Kaufoption für ${mio(leihKaufpreis(p))}</option></select></div>
      <p>Kosten: <b>${euro(gebuehr)}</b> sofort und <b>${euro(p.gehalt*f.anteil/SPIELTAGE)}</b> Gehalt je Spieltag, zusammen ${mio(gebuehr+geh*f.anteil)}.</p>
      ${f.text?`<p class="gelb">${esc(f.text)}</p>`:''}
      ${gebuehr>freiesGeld(S)?`<p class="minus">Dein freies Geld reicht dafür nicht (${mio(freiesGeld(S))}).</p>`:''}
      <button class="knopf voll" data-lbieten="${p.id}" ${gebuehr>freiesGeld(S)?'disabled':''}>Leihe anbieten</button>
      <p class="leise">Der Verein will ${euro(ask)} Gebühr und das volle Gehalt. Zahlst du weniger Gehalt, muss die Gebühr steigen. Eine Kaufoption erhöht die Gebühr um ${Math.round(BALANCE.leihe.optionAufschlag*100)} %. Geduld: ${'●'.repeat(g)}${'○'.repeat(BALANCE.leihe.geduld-g)}</p>`;
}
function holenDetail(e, p, w){
  const form = !w.ok ? '' : !leihGeduld(S,p.id) ? '<p class="minus">Der Verein verhandelt über ihn nicht mehr mit dir.</p>' : `<p class="leise">Der Verein will ${euro(leihGebuehr(p, leihEnde(S,leihEndeWahl), e.f))} Gebühr und das volle Gehalt. Feilschen kannst du im Gespräch.</p>${terminWahl(p, 'leihe')}`;
  return `<div class="detail">${naechsterKnopf}<div><b>Profil</b>${posText(p)}. ${esc(p.charakter)}, Talent erlaubt bis etwa ${sk(Math.max(p.staerke,p.potenzial))}${sfText(p)?`, ${sfText(p)}`:''}</div>
    <div><b>Saison</b>${statText(p)}${statusText(p)}</div><div><b>Gehalt</b>${euro(p.gehalt)} im Jahr</div>
    <div style="grid-column:1/-1"><b>Spieler</b>${esc(p.name)} ${w.text}.</div>${form?`<div style="grid-column:1/-1">${form}</div>`:''}</div>`;
}
const LEIHROLLE = {Stamm:['plus','plant ihn als Stammspieler ein'], Rotation:['','will ihn regelmäßig einwechseln oder rotieren lassen'], 'Ergänzung':['minus','sieht ihn als Ergänzung, er wird selten spielen']};
function gebenTeil(kader){
  const v = vereinVon(S,S.eigen), ps = kader.filter(p=>!p.leihe).sort((a,b)=>(v.elf.includes(a.id)?1:0)-(v.elf.includes(b.id)?1:0) || ORD[a.pos]-ORD[b.pos] || b.staerke-a.staerke);
  return `<p class="leise">Junge Spieler ohne Einsätze entwickeln sich woanders besser: Wer bis ${BALANCE.leihe.entwicklungAlter} Jahre alt ist und in der Halbserie mindestens ${BALANCE.leihe.entwicklungSpiele} Mal spielt, bekommt bei der nächsten Aufwertung einen Zusatzschub. Außerdem sparst du Gehalt. Oben stehen die Spieler außerhalb deiner Elf.</p>
  <div class="karte liste">${ps.map(p=>{ const auf = leihOffen===p.id;
    return `<button class="zeile ${auf?'an':''}" data-lgeben="${p.id}" data-sid="${p.id}" aria-expanded="${auf}">${posTafel(p.pos)}<span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}<br><span class="info">${p.alter} J · ${sterne(p)} · ${p.einsaetzeHalb} ${p.einsaetzeHalb===1?'Einsatz':'Einsätze'} in der Halbserie${statusText(p)}</span></span>
      <span class="st">${sk(p.staerke)}<small>${tsdT(p.gehalt)}/J.</small></span><span>${auf?'▴':'▾'}</span></button>${auf?gebenDetail(p):''}`; }).join('')}</div>`;
}
function gebenDetail(p){
  const h = verleihHindernis(S,p), a = leihAngebote(S,p.id), ende = leihEnde(S,leihEndeWahl);
  if(h) return `<div class="detail">${naechsterKnopf}<div style="grid-column:1/-1">${esc(h)}</div></div>`;
  return `<div class="detail">${naechsterKnopf}<div style="grid-column:1/-1">${!a ? `<button class="knopf voll" data-lfragen="${p.id}">Vereine anfragen</button><p class="leise">Bis zu drei Vereine melden sich sofort.</p>`
    : !a.length ? '<p>Gerade will ihn niemand leihen. Nach dem nächsten Spieltag kannst du wieder fragen, solange das Fenster offen ist.</p>'
    : `<div class="reihe" style="margin-bottom:8px">${endeAuswahl()}</div>${vereinVon(S,S.eigen).elf.includes(p.id)?'<p class="gelb">Er steht in deiner Elf, sein Platz wäre danach frei.</p>':''}
      ${a.map(x=>{ const v = vereinVon(S,x.vid), i = S.leihangebote[p.id].liste.indexOf(x), g = angebotsGebuehr(p,x,ende);
        return `<div class="karte leihangebot"><p>${wp(v.id)} <b>${esc(v.name)}</b> <span class="${LEIHROLLE[x.rolle][0]}">${LEIHROLLE[x.rolle][1]}</span>.</p><p>${g?`Gebühr <b>${euro(g)}</b>`:'Keine Gebühr'}, übernimmt <b>${Math.round(x.anteil*100)} %</b> vom Gehalt (${euro(p.gehalt*x.anteil/SPIELTAGE)} je Spieltag).${x.kauf?` Will ihn danach für <b>${mio(x.kauf)}</b> kaufen können.`:''}</p>
          <button class="knopf voll" data-lgib="${p.id}|${i}">Hierhin verleihen</button></div>`; }).join('')}`}</div></div>`;
}
// Klicks und Auswahlfelder der Leihseite; true, wenn etwas dabei war
function leihKlick(d){
  const fertig = t => { speichern(); renderHalten(); if(t) melde(t); return true; };
  if(!d.lkauf) leihKaufFrage = null;
  if(d.ltab){ leihTab = d.ltab; leihOffen = null; renderHalten(); return true; }
  if(d.leihauf){ leihOffen = null; zeige('leihen'); return true; }
  if(d.lholen || d.lgeben){ const id = d.lholen||d.lgeben; leihAufklappen(leihOffen===id ? null : id); renderHalten(); return true; }
  if(d.lfragen) return fertig(vereineAnfragen(S, d.lfragen));
  if(d.lgib){ const [pid, i] = d.lgib.split('|'); return fertig(verleihen(S, pid, +i, leihEndeWahl)); }
  if(d.lkauf && leihKaufFrage!==d.lkauf){ leihKaufFrage = d.lkauf; renderHalten(); return true; }
  if(d.lkauf) return fertig(kaufoptionZiehen(S, d.lkauf));
  if(d.lbieten){ const e = S.leihmarkt.find(x=>x.id===d.lbieten), p = S.spieler.find(x=>x.id===d.lbieten);
    if(!e || !p) return fertig('Der Spieler ist nicht mehr zu leihen.');
    let r = null; const text = terminFuehren(S, p.id, ['leihe'], ()=>(r = leiheHolen(S, p.id, {ende:leihEndeWahl, gebuehr:leihForm.gebuehr||leihGebuehr(p, leihEnde(S,leihEndeWahl), e.f), anteil:leihForm.anteil, kauf:leihForm.kauf})).text);
    if(!r) return fertig(text);
    if(r.ok) leihOffen = null; else { leihForm.text = r.text; if(r.gebuehr) leihForm.gebuehr = r.gebuehr; }
    return fertig(r.text); }
  return false;
}
function leihAuswahl(t){
  if(t.dataset.lende){ leihEndeWahl = t.value; if(leihForm){ leihForm.gebuehr = 0; leihForm.text = ''; } renderHalten(); return true; }
  if(t.dataset.lform){ leihForm[t.dataset.lform] = t.dataset.lform==='kauf' ? t.value==='1' : +t.value; leihForm.text = ''; renderHalten(); return true; }
  return false;
}
