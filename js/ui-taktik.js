// ================= Seite „Taktik“: Einstellungen und Gegenüberstellung mit dem nächsten Gegner =================
const elfReiter = an => `<div class="reiter">${[['elf','Aufstellung'],['taktik','Taktik']].map(([k,t])=>`<button class="knopf ${k===an?'voll':''}" data-nav="${k}" aria-pressed="${k===an}">${t}</button>`).join('')}</div>`;
const formationWahl = f0 => `<select id="formWahl" aria-label="Formation" style="flex:1 1 100px">${Object.keys(FORMATIONEN).map(f=>`<option value="${f}" ${f===f0?'selected':''}>${f}</option>`).join('')}</select>`;

// Tiefe auf dem gemeinsamen Feld in Prozent ab der eigenen Torlinie. Der ganze Block rückt mit Ausrichtung und Pressing vor oder zurück.
function duellTiefe(platz, aus, pr){
  if(platz==='TW') return 4.5;
  const schub = begrenzt(aus + pr, -2, 2), hinten = 15.5 + schub, vorn = 43 + 0.7*schub;
  return hinten + (FELD_Y.IV - FELD_Y[platz])/(FELD_Y.IV - FELD_Y.ST)*(vorn - hinten);
}
function duellSpieler(elf, rolle, aus, pr, oben, attr, gewaehlt){
  const gruppen = {}; elf.forEach(p=>{ const r = rolle[p.id] || p.pos; (gruppen[r] = gruppen[r]||[]).push(p); });
  const fuenf = (gruppen.IV||[]).length>2; // Fünferkette: Außen rücken vor wie in der Aufstellung
  return Object.entries(gruppen).map(([r,ps])=> ps.map((p,i)=>{
    const x = r[0]==='L' ? 11 : r[0]==='R' ? 89 : 50 + (i-(ps.length-1)/2)*(ps.length===2 ? 28 : 24), y = duellTiefe(r, aus, pr) + (fuenf && (r==='LV' || r==='RV') ? 5.5 : 0), e = eignung(p,r);
    return `<button class="mk ${oben?'geg':''} ${p.id===gewaehlt?'an':''}" style="left:${oben?100-x:x}%;top:${(oben?y:100-y).toFixed(1)}%" ${attr(p)} aria-label="${esc(p.vorname)} ${esc(p.name)}, ${POSITION[r]}">${trikot(vereinVon(S,p.verein), fehltHeute(p)?'–':sk(heute(p)*e))}<span class="schild"><span>${esc(p.name)}</span></span></button>`; }).join('')).join('');
}
function duellFeld(r, T, aus, meine){
  const linien = `<svg viewBox="0 0 68 125" preserveAspectRatio="none" aria-hidden="true"><rect width="68" height="125" fill="#1d7f49"/>${[0,1,2,3,4,5,6].map(i=>`<rect y="${i*18}" width="68" height="9" fill="#23884f"/>`).join('')}
    <g fill="none" stroke="#ffffffb0" stroke-width=".45"><rect x="2" y="2" width="64" height="121"/><path d="M2 62.5H66"/><circle cx="34" cy="62.5" r="9"/><rect x="15" y="2" width="38" height="16"/><rect x="25" y="2" width="18" height="5.5"/><rect x="15" y="107" width="38" height="16"/><rect x="25" y="117.5" width="18" height="5.5"/></g></svg>`;
  return `<div class="feld duellfeld">${linien}${duellSpieler(r.G.elf, r.G.rolle, r.ausG, +r.tk.pr, true, p=>p.pos==='TW' ? `data-sid="${p.id}"` : `data-mdeck="${p.id}"`, T.md)}${duellSpieler(r.W.elf, meine, aus, +T.pr, false, p=>`data-sid="${p.id}"`, null)}</div>`;
}

function taktikSeite(){
  const v = vereinVon(S,S.eigen), pr = elfPruefen(S,S.eigen), T = tkVon(taktikVon(v)), aus = taktikVon(v).ausrichtung;
  const r = gegnerBericht(S);
  const ausrichtung = `<select id="ausrWahl" aria-label="Ausrichtung" style="flex:1 1 220px">${Object.keys(AUSRICHTUNG).sort((x,y)=>x-y).map(k=>`<option value="${k}" ${+k===aus?'selected':''}>Ausrichtung: ${AUSRICHTUNG[k]}</option>`).join('')}</select>`;
  const wahl = `<div class="karte taktikwahl"><h3>Deine Taktik</h3><div class="reihe">${formationWahl(pr.formation)}${ausrichtung}</div>${taktikWahl(T, r ? r.G.elf : [])}</div>`;
  const hilfe = `<div class="karte leise"><p><b>Ausrichtung:</b> Offensiv bringt mehr eigene Chancen und mehr Gegentore, defensiv weniger von beidem. Eine andere Formation behält deine Elf und verteilt sie neu.</p>${TAKTIK_HILFE}</div>`;
  if(!r) return `${elfReiter('taktik')}${wahl}<p class="leise">Es ist kein Spiel angesetzt, deshalb gibt es keine Gegenüberstellung.</p>${hilfe}`;
  const geheim = r.mensch, name = esc(kurzname(r.g, S.vereine)), tipps = geheim ? [] : gegnerTipps(r);
  const zeile = (titel, a, b) => `<tr><td>${a}</td><th scope="row">${titel}</th><td>${b}</td></tr>`;
  const tk = k => zeile(TAKTIK_NAME[k], TAKTIK[k][T[k]], geheim ? 'unbekannt' : TAKTIK[k][r.tk[k]]);
  const [s,u,n] = r.prognose;
  return `${elfReiter('taktik')}
  ${pr.ok?'':`<div class="karte warn"><p>Deine Aufstellung ist unvollständig (${pr.anzahl}/11${pr.torwart?'':', im Tor fehlt ein Torwart'}). Der Vergleich rechnet nur mit den aufgestellten Spielern.</p><button class="knopf voll" data-nav="elf">Zur Aufstellung</button></div>`}
  ${geheim?`<div class="karte warn">Direktes Duell mit ${esc(managerName(S,managerIdx(S,r.gid)))}. Die Taktik bleibt geheim: Zu sehen ist die beste Elf in der zuletzt gewählten Formation, gerechnet wird mit neutraler Taktik.</div>`:''}
  <div class="taktikraster"><div class="karte">
    ${geheim?'':`<p class="leise">Voraussichtliche Aufstellung und Taktik von ${name}, ${stabVon(S).scout?'vermutet vom Scout':'nach der üblichen Spielweise'}. Beim Anpfiff siehst du, ob es stimmt.</p>`}
    <div class="duellkopf">${wappen(r.g)}<b>${name}</b><span class="leise">${r.formation}${geheim?'':', '+AUSRICHTUNG[r.ausG]}</span></div>
    ${duellFeld(r, T, aus, rollenVon(S,v))}
    <div class="duellkopf">${wappen(v)}<b>${esc(kurzname(v, S.vereine))}</b><span class="leise">${pr.formation}, ${AUSRICHTUNG[aus]}</span></div>
    <p class="leise mitte">Gegner antippen: Manndeckung an oder aus. Die Zahl ist die Stärke heute auf diesem Platz. Mit Ausrichtung und Pressing rückt die Mannschaft vor oder zurück.</p>
  </div><div>
    ${wahl}
    <div class="karte"><h3>Prognose</h3>
      <div class="dreier"><i style="flex:${s};background:var(--gruen)"></i><i style="flex:${u};background:var(--linie)"></i><i style="flex:${n};background:var(--rot)"></i></div>
      <p>Sieg <b>${prozent(s)}</b> · Remis <b>${prozent(u)}</b> · Niederlage <b>${prozent(n)}</b></p><p class="leise">Erwartete Tore ${xgText(r.xIch)} zu ${xgText(r.xGeg)}</p></div>
    <div class="karte"><table class="gegenueber"><thead><tr><th>${wappen(v)} Wir</th><th></th><th>${name} ${wappen(r.g)}</th></tr></thead><tbody>
      ${zeile('Formation', pr.formation, r.formation)}${zeile('Ausrichtung', AUSRICHTUNG[aus], geheim ? 'unbekannt' : AUSRICHTUNG[r.ausG])}${tk('sw')}${tk('pr')}${tk('af')}${tk('ei')}</tbody></table></div>
  </div></div>
  <div class="karte"><div class="reihe" style="justify-content:space-between"><b>${wappen(v)} Wir</b><b>${name} ${wappen(r.g)}</b></div>
    ${vglZeile('Unser Angriff gegen ihre Abwehr', skW(r.W.A), skW(r.G.D), 15)}${vglZeile('Unsere Abwehr gegen ihren Angriff', skW(r.W.D), skW(r.G.A), 15)}
    ${vglZeile('Unsere Außen gegen ihre Außenverteidiger', skW(r.W.sf.aussen), skW(r.G.sf.hinten), 15)}${vglZeile('Unsere Außenverteidiger gegen ihre Außen', skW(r.W.sf.hinten), skW(r.G.sf.aussen), 15)}${vglZeile('Zentrum (DM und OM)', skW(r.W.sf.zentrum), skW(r.G.sf.zentrum), 15)}
    ${tipps.length?`<p><b>Tipps:</b> ${tipps.join(' ')}</p>`:''}
    <button class="knopf" data-nav="gegner">${stabVon(S).scout?'Zum Scoutbericht':'Mehr zum Gegner'}</button></div>
  ${hilfe}`;
}
