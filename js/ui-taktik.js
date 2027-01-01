// ================= Seite „Taktik“: Einstellungen und Gegenüberstellung mit dem nächsten Gegner =================
const formationWahl = f0 => `<select id="formWahl" aria-label="Formation" style="flex:1 1 100px">${Object.keys(FORMATIONEN).map(f=>`<option value="${f}" ${f===f0?'selected':''}>${f}</option>`).join('')}</select>`;

// Tiefe auf dem gemeinsamen Feld in Prozent ab der eigenen Torlinie. Der ganze Block rückt mit Ausrichtung und Pressing vor oder zurück.
function duellTiefe(y, aus, pr){
  if(y>=FELD_Y.TW) return 4.5;
  const schub = begrenzt(aus + pr, -2, 2), hinten = 15.5 + schub, vorn = 43 + 0.7*schub;
  return hinten + (FELD_Y.IV - y)/(FELD_Y.IV - FELD_Y.ST)*(vorn - hinten);
}
function duellSpieler(elf, rolle, ort, aus, pr, oben, attr, gewaehlt){
  const orte = orteVon(elf, rolle, ort).orte;
  return elf.map(p=>{
    const [x,yo] = orte[p.id], y = duellTiefe(yo, aus, pr), r = mischungVon(p, rolle, ort)[0][0], e = eignungFeld(p, rolle, ort);
    return `<button class="mk ${oben?'geg':''} ${gewaehlt.includes(p.id)?'an':''}" style="left:${oben?100-x:x}%;top:${(oben?y:100-y).toFixed(1)}%" ${attr(p)} aria-label="${esc(p.vorname)} ${esc(p.name)}, ${POSITION[r]}">${trikot(vereinVon(S,p.verein), fehltHeute(S,p)?'–':sk(heute(p)*e))}<span class="schild"><span>${esc(p.name)}</span></span></button>`; }).join('');
}
const deckLinien = () => `<svg viewBox="0 0 68 125" preserveAspectRatio="none" aria-hidden="true"><rect width="68" height="125" fill="#1d7f49"/>${[0,1,2,3,4,5,6].map(i=>`<rect y="${i*18}" width="68" height="9" fill="#23884f"/>`).join('')}
    <g fill="none" stroke="#ffffffb0" stroke-width=".45"><rect x="2" y="2" width="64" height="121"/><path d="M2 62.5H66"/><circle cx="34" cy="62.5" r="9"/><rect x="15" y="2" width="38" height="16"/><rect x="25" y="2" width="18" height="5.5"/><rect x="15" y="107" width="38" height="16"/><rect x="25" y="117.5" width="18" height="5.5"/></g></svg>`;
function duellFeld(r, T, aus, v){
  return `<div class="feld duellfeld">${deckLinien()}${duellSpieler(r.G.elf, r.G.rolle, {}, r.ausG, +r.tk.pr, true, p=>p.pos==='TW' ? `data-sid="${p.id}"` : `data-mdeck="${p.id}"`, [T.md, ...Object.values(T.mann)])}${duellSpieler(r.W.elf, v.rolle, v.ort, aus, +T.pr, false, p=>`data-sid="${p.id}"`, [])}</div>`;
}

// ----- Siegprämie als Sondermotivation: Karte auf der Taktikseite, Zeile im Büro -----
const praemieSpielJetzt = () => { const sp = spielVon(S, S.eigen); return sp && sp.th===null && !amSpieltag(S) ? sp : null; };
function praemieFuer(sp){ // wofür gezahlt wird
  const a = praemieArt(sp), R = a==='sieg' ? null : rundeVon(S, sp); if(a==='sieg') return 'für einen Sieg in diesem Spiel';
  if(a==='liga') return `fürs Erreichen der nächsten Runde (Platz 24 oder besser), gültig für alle ${planVon(bewerbVon(S, sp)).filter(x=>x.liga).length} Spiele der Ligaphase`;
  return R.s===4 ? 'für den Titel' : a==='bein' ? 'fürs Weiterkommen nach Hin- und Rückspiel' : 'fürs Weiterkommen';
}
function praemieKarte(){
  const sp = praemieSpielJetzt(); if(!sp) return '';
  const st = praemieStufe(S, sp, S.eigen), frei = Math.max(0, freiesGeld(S)), fest = praemieSpiele(S, sp, S.eigen)[1]>0, w = Math.round(praemieWirkung(S, S.eigen, st)*1000)/10, g = praemieGewohnt(S, S.eigen);
  return `<div class="karte" id="siegpraemie"><h3>Sondermotivation</h3><p class="leise">${istPokal(sp) ? esc(rundeText(S, sp)) : `${sp.t}. Spieltag`}, ${sp.h===S.eigen || sp.neutral ? 'gegen' : 'bei'} ${esc(vereinVon(S, sp.h===S.eigen ? sp.g : sp.h).name)}. Die Siegprämie gibt es ${praemieFuer(sp)}.</p>
    <div class="reihe praemien">${PRAEMIENSTUFE.map((n,i)=>{ const x = i ? praemieBetrag(S, sp, S.eigen, i) : 0, aus = i!==st && (fest && i<st || x>frei); return `<button class="knopf ${i===st?'voll':''}" data-siegpraemie="${i}" aria-pressed="${i===st}" ${aus?'disabled':''}>${n[0].toUpperCase()+n.slice(1)}<small>${i ? tsdT(x) : 'kein Geld'}</small></button>`; }).join('')}</div>
    <p class="leise">${st ? w ? `Angriff und Abwehr +${w.toLocaleString('de-DE')} %. Wird das Ziel verfehlt, zahlst du nichts.` : 'Die Mannschaft ist so an Prämien gewöhnt, dass diese nichts mehr bewirkt.' : 'Eine Prämie macht die Elf bissiger.'}${g>=0.4 && w ? ' Sie hat sich schon etwas an Prämien gewöhnt, das dämpft die Wirkung.' : ''}${fest && st ? ' Die Zusage steht, erhöhen geht noch.' : ''}</p></div>`;
}
// Im Büro vor Pokal- und Europaspielen, in der Liga nur, wenn eine Prämie ausgesetzt ist
function praemieZeile(){
  const sp = praemieSpielJetzt(); if(!sp) return ''; const st = praemieStufe(S, sp, S.eigen); if(!istPokal(sp) && !st) return '';
  return `<button class="vvzeile" data-siegziel="1"><span>Siegprämie: <b>${PRAEMIENSTUFE[st]}</b></span><span>${st ? tsdT(praemieBetrag(S, sp, S.eigen, st)) : 'aussetzen'}</span></button>`;
}
function praemieKlick(d){
  if(d.siegziel){ zeige('taktik'); const e = $('siegpraemie'); if(e) e.scrollIntoView(); return true; }
  if(d.siegpraemie===undefined) return false;
  const sp = praemieSpielJetzt(); if(sp){ praemieSetzen(S, sp, S.eigen, +d.siegpraemie); speichern(); } renderHalten(); return true;
}

function taktikSeite(){
  const r = gegnerBericht(S), ordnung = eigeneOrdnung(S, r);
  const v = vereinVon(S,S.eigen), pr = elfPruefen(S,S.eigen), T = tkVon(taktikVon(v)), aus = taktikVon(v).ausrichtung;
  const ausrichtung = `<select id="ausrWahl" aria-label="Ausrichtung" style="flex:1 1 220px">${Object.keys(AUSRICHTUNG).sort((x,y)=>x-y).map(k=>`<option value="${k}" ${+k===aus?'selected':''}>Ausrichtung: ${AUSRICHTUNG[k]}</option>`).join('')}</select>`;
  const wahl = `<div class="karte taktikwahl"><h3>Deine Taktik</h3><div class="reihe">${formationWahl(pr.formation)}${ausrichtung}</div>${taktikWahl(T)}</div>${S.mini ? '' : epKarte(r)+praemieKarte()}${standardKarte(ordnung)}`;
  const hilfe = `<div class="karte leise"><p><b>Ausrichtung:</b> Offensiv bringt mehr eigene Chancen und mehr Gegentore, defensiv weniger von beidem. Eine andere Formation behält deine Elf und verteilt sie neu.</p>${TAKTIK_HILFE}</div>`;
  if(!r) return `${wahl}<p class="leise">Es ist kein Spiel angesetzt, deshalb gibt es keine Gegenüberstellung.</p>${hilfe}`;
  const geheim = r.mensch, name = esc(kurzname(r.g, S.vereine)), tipps = geheim ? [] : gegnerTipps(r);
  const zeile = (titel, a, b) => `<tr><td>${a}</td><th scope="row">${titel}</th><td>${b}</td></tr>`;
  const tk = k => zeile(TAKTIK_NAME[k], TAKTIK[k][T[k]], geheim ? 'unbekannt' : TAKTIK[k][r.tk[k]]);
  const [s,u,n] = r.prognose;
  return `${pr.ok?'':`<div class="karte warn"><p>Deine Aufstellung ist unvollständig (${pr.anzahl}/11${pr.torwart?'':', im Tor fehlt ein Torwart'}). Der Vergleich rechnet nur mit den aufgestellten Spielern.</p><button class="knopf voll" data-nav="elf">Zur Aufstellung</button></div>`}
  ${geheim?`<div class="karte warn">Direktes Duell mit ${esc(managerName(S,managerIdx(S,r.gid)))}. Die Taktik bleibt geheim: Zu sehen ist die beste Elf in der zuletzt gewählten Formation, gerechnet wird mit neutraler Taktik.</div>`:''}
  <div class="taktikraster"><div class="karte">
    ${geheim?'':`<p class="leise">Voraussichtliche Aufstellung und Taktik von ${name}, ${stabVon(S).scout?'vermutet vom Scout':'nach der üblichen Spielweise'}. Beim Anpfiff siehst du, ob es stimmt.</p>`}
    <div class="duellkopf">${wappen(r.g)}<b>${name}</b><span class="leise">${r.formation}${geheim?'':', '+AUSRICHTUNG[r.ausG]}</span></div>
    ${duellFeld(r, T, aus, v)}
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
  ${akteKarte(r)}${hilfe}`;
}
