// ================= Oberfläche des Stadionausbaus: Grundriss, Tribünen, Einrichtungen, Baustellen =================
let tribWahl = 'haupt', bauArt = 'sitz', bauWahl = null; // bauWahl: Menge oder Name der Einrichtung, deren Vertrag offen liegt
const spieltage = n => n===1 ? 'ein Spieltag' : `${n} Spieltage`;

// Grundriss von oben: je größer die Tribüne, desto tiefer. Antippen wählt sie aus
function stadionPlan(v){
  const st = stadionVon(v), bau = st.bau.find(x=>x.trib), tief = k => 26 + Math.min(1, st.trib[k]/BALANCE.stadion.tribMax)*36;
  const h = tief('haupt'), g = tief('gegen'), l = tief('kurve'), r = tief('gast');
  const lage = {gegen:[112,72-g,176,g,200,72-g/2], haupt:[112,188,176,h,200,188+h/2], kurve:[104-l,76,l,108,104-l/2,130], gast:[296,76,r,108,296+r/2,130]};
  return `<svg class="stadionplan" viewBox="40 8 320 246" role="group" aria-label="Grundriss des Stadions"><defs><pattern id="bauzaun" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#e0a21c"/><rect width="6" height="12" fill="#2b2a24"/></pattern></defs>
    <rect x="112" y="80" width="176" height="100" rx="3" fill="#23884f"/><path d="M118 86H282V174H118ZM200 86V174M216 130A16 16 0 1 1 184 130A16 16 0 1 1 216 130M118 108H140V152H118M282 108H260V152H282" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>
    ${Object.entries(lage).map(([k,[x,y,b,t,mx,my]])=>`<g data-trib="${k}" role="button" tabindex="0" aria-pressed="${tribWahl===k}" aria-label="${TRIBUENE[k]}, ${stk(st.trib[k])} Plätze" class="${tribWahl===k?'an':''}"><rect x="${x}" y="${y}" width="${b}" height="${t}" rx="6"/>${bau&&bau.trib===k?`<rect x="${b>t?x+b/2:x}" y="${b>t?y:y+t/2}" width="${b>t?b/2:b}" height="${b>t?t:t/2}" fill="url(#bauzaun)" class="zaun"/>`:''}
      <text x="${mx}" y="${my}" ${b>t?'':`transform="rotate(-90 ${mx} ${my})"`}><tspan x="${mx}" dy="-2">${TRIBUENE[k]}</tspan><tspan x="${mx}" dy="13">${stk(st.trib[k])}</tspan></text></g>`).join('')}</svg>`;
}
// Vertrag vor dem Baubeginn: Kosten, Dauer, Ertrag, zwei Wege zu bezahlen
function bauVertrag(v, a){
  const p = bauVorschau(S, v, a), f = bauFinanzierung(a.kosten), bar = bauSperre(S, v, a, false), kred = bauSperre(S, v, a, true), jahre = p.ertrag>0 ? a.kosten/p.ertrag : 99;
  const lohnt = p.ertrag<=0 ? 'Rechnet sich derzeit nicht.' : `Das Geld ist nach etwa ${jahre<1.5?'einer Saison':jahre>15?'mehr als 15 Saisons':Math.round(jahre)+' Saisons'} wieder drin.`;
  const wirkung = a.trib ? `Erwartet werden ${p.mehr?`rund ${stk(p.mehr)} Zuschauer mehr je Heimspiel`:'keine zusätzlichen Zuschauer'}, abzüglich Unterhalt ${p.ertrag<0?'ein Verlust':'ein Plus'} von ${mio(Math.abs(p.ertrag))} je Saison.${p.voll?' Damit wäre das Stadion größer, als es das Umland hergibt. Ein Teil der neuen Plätze bliebe oft leer.':''}`
    : `Bringt etwa ${mio(p.ertrag)} je Saison.${a.was==='dach'?` Dazu ${(BALANCE.stadion.lautDach*100).toLocaleString('de-DE')} % mehr Heimvorteil.`:''}`;
  return `<div class="vertrag-bau"><p><b>${bauName(a)}</b></p><p>Kosten <b>${mio(a.kosten)}</b>, Bauzeit ${spieltage(a.dauer)}. ${wirkung} ${lohnt}</p>
    ${a.trib?`<p class="leise">Bis zur Eröffnung ist die Hälfte der Tribüne gesperrt. Das kostet nur Geld, wenn das Stadion sonst voller wäre. ${a.art==='steh'?'Stehplätze kosten den halben Eintritt, machen die Kurve aber lauter und beliebter.':''}</p>`:''}
    <div class="reihe"><button class="knopf voll" data-baustart="bar" ${bar?'disabled':''}>Bauen, ${mio(a.kosten)} sofort</button><button class="knopf" data-baustart="kredit" ${kred?'disabled':''}>Mit Baukredit, ${mio(f.anzahlung)} sofort</button></div>
    <p class="leise">Baukredit: danach ${euro(f.rate)} je Spieltag, ${BALANCE.stadion.kredit.raten} Spieltage lang, zusammen ${mio(f.anzahlung+f.rest)}.${bar?` <span class="U">${bar}${kred && kred!==bar ? ' Baukredit: '+kred : ''}</span>`:''}</p></div>`;
}
function tribuenenKarte(v){
  const st = stadionVon(v), k = tribWahl, kurve = k==='kurve' || k==='gast', art = kurve ? bauArt : 'sitz', bau = st.bau.find(x=>x.trib);
  return `<div class="karte"><h3 style="margin-top:0">${TRIBUENE[k]}, ${stk(st.trib[k])} Plätze</h3>
    ${bau ? `<p>${bau.trib===k?'Hier':`An der ${TRIBUENE[bau.trib]}`} wird gebaut. Die nächste Tribüne ist erst danach dran.</p>` : `
    ${kurve?`<div class="reiter">${Object.keys(PLATZART).map(x=>`<button class="knopf ${art===x?'voll':''}" data-bauart="${x}">${PLATZART[x]}</button>`).join('')}</div>`:''}
    <div class="liste">${Object.keys(BALANCE.stadion.ausbau).map(m=>{ const a = tribuenenAngebot(v,k,art,+m), offen_ = bauWahl===+m;
      return `<button class="zeile ${offen_?'an':''}" data-baumenge="${m}" aria-expanded="${offen_}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>+ ${stk(+m)} ${PLATZART[art]}</b><br><span class="info">${spieltage(a.dauer)} Bauzeit</span></span><span class="st" style="font-size:20px">${mio(a.kosten)}</span></button>${offen_?bauVertrag(v,a):''}`; }).join('')}</div>
    ${kurve?'':'<p class="leise">Stehplätze gibt es nur in den Kurven.</p>'}`}</div>`;
}
function einrichtungenKarte(v){
  const st = stadionVon(v);
  return `<div class="karte"><h3 style="margin-top:0">Einrichtungen</h3><div class="liste">${Object.keys(EINRICHTUNG).map(k=>{
    const E = EINRICHTUNG[k], n = st.stufe[k], a = einrichtungsAngebot(v,k), baut = st.bau.find(x=>x.was===k), auf = bauWahl===k && a && !baut;
    return `<button class="zeile ${auf?'an':''}" data-einrichtung="${k}" ${!a||baut?'disabled':''} aria-expanded="${!!auf}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${E.name}</b> <span class="leise">Stufe ${n} von 3</span><br><span class="info">${n?`${E.stufen[n-1]}. `:''}${E.text}${a?`<br>${baut?'Im Bau':'Als Nächstes'}: ${E.stufen[n]}`:''}</span></span><span class="st" style="font-size:20px">${baut?spieltage(baut.rest).replace(' ','<small>')+'</small>':a?mio(a.kosten):'fertig'}</span></button>${auf?bauVertrag(v,a):''}`; }).join('')}</div>
    <p class="leise">Eine Einrichtung und eine Tribüne können gleichzeitig entstehen.</p></div>`;
}
function baustellenKarte(v){
  const st = stadionVon(v); if(!st.bau.length) return '';
  return `<div class="karte"><h3 style="margin-top:0">Baustellen</h3>${st.bau.map(x=>`<p class="bauzeile"><span>${bauName(x)}</span><b>noch ${spieltage(x.rest)}</b></p><div class="balken U"><i style="width:${Math.round(begrenzt(1-x.rest/x.dauer,0.03,1)*100)}%"></i></div>`).join('')}
    <p class="leise" style="margin-top:10px">Die Sommerpause zählt wie ${BALANCE.stadion.sommer} Spieltage. Wer spät in der Saison beginnt, spielt kürzer auf der Baustelle.</p></div>`;
}
function stadionSeite(){
  const v = vereinVon(S,S.eigen), st = stadionVon(v), kap = platzAngebot(v), l = st.letzte, gebiet = einzugsgebiet(v), laut = stadionLaut(v), offenB = bauKreditOffen(S);
  const bilanz = S.buchungen.filter(b=>b.k==='Stadion').reduce((a,b)=>a+b.betrag,0);
  return `<div class="karte">${stadionbild(v, zuschauerSchaetzung(v)/v.plaetze, monatVon(Math.min(S.spieltag,SPIELTAGE)))}${v.arena?`<p class="leise">${esc(arenaName(v))}, Vertrag bis ${saisonText(v.arena.bis)}</p>`:''}<p class="zahl" style="margin:0">${stk(v.plaetze)} Plätze</p>
    <p>${kap<v.plaetze?`Wegen der Baustelle sind ${stk(v.plaetze-kap)} gesperrt. `:''}${l?`Zum letzten Heimspiel wollten ${stk(l.will)} Zuschauer, Platz war für ${stk(l.kap)}.`:'Nach dem nächsten Heimspiel steht hier, wie viele Zuschauer kommen wollten.'}</p>
    <p class="leise">Das Umland trägt etwa ${stk(gebiet)} Plätze${gebiet<v.plaetze?', das Stadion ist schon größer':''}. Wer besser abschneidet als erwartet, vergrößert sein Einzugsgebiet von Saison zu Saison.${laut?` Ausbau und Dach bringen ${(laut*100).toLocaleString('de-DE',{maximumFractionDigits:1})} % mehr Heimvorteil.`:''}</p></div>
  ${baustellenKarte(v)}
  <div class="karte">${stadionPlan(v)}<p class="leise mitte">Tribüne antippen und ausbauen</p></div>
  ${tribuenenKarte(v)}${einrichtungenKarte(v)}
  ${bilanz||offenB?`<div class="karte"><h3 style="margin-top:0">Geld</h3>${bilanz?`<p>Logen, Gastronomie und Unterhalt in dieser Saison: <b class="${bilanz<0?'minus':'plus'}">${mio(bilanz)}</b></p>`:''}${offenB?`<p>Offener Baukredit: <b>${mio(offenB)}</b></p>`:''}</div>`:''}
  ${st.log.length?`<div class="karte"><h3 style="margin-top:0">Bautagebuch</h3>${st.log.map(x=>`<div class="nachricht"><span class="leise">${saisonText(x.s)}, ${x.t}. Spieltag</span><br>${esc(x.text)}</div>`).join('')}</div>`:''}`;
}
document.addEventListener('click', e=>{
  if(!S || profilAuf) return;
  const g = e.target.closest('[data-trib]'); if(g){ tribWahl = g.dataset.trib; bauWahl = null; renderHalten(); return; }
  const b = e.target.closest('button'); if(!b) return;
  const d = b.dataset, v = vereinVon(S,S.eigen);
  if(d.nav==='stadion'){ bauWahl = null; return; }
  if(d.bauart){ bauArt = d.bauart; bauWahl = null; renderHalten(); return; }
  if(d.baumenge){ bauWahl = bauWahl===+d.baumenge ? null : +d.baumenge; renderHalten(); return; }
  if(d.einrichtung){ bauWahl = bauWahl===d.einrichtung ? null : d.einrichtung; renderHalten(); return; }
  if(d.baustart){
    const kurve = tribWahl==='kurve' || tribWahl==='gast', a = typeof bauWahl==='number' ? tribuenenAngebot(v, tribWahl, kurve ? bauArt : 'sitz', bauWahl) : einrichtungsAngebot(v, bauWahl);
    if(!a) return;
    const r = bauStarten(S, v, a, d.baustart==='kredit'); bauWahl = null; speichern(); renderHalten(); melde(r);
  }
});
document.addEventListener('keydown', e=>{ const g = (e.key==='Enter' || e.key===' ') && e.target.closest && e.target.closest('[data-trib]'); if(g){ e.preventDefault(); tribWahl = g.dataset.trib; bauWahl = null; renderHalten(); } });
