// ================= Bedienung: Spieler auf dem Feld verschieben, Plätze tauschen, Deckung einstellen =================
// Gedrückt halten hebt einen Spieler an, ziehen verschiebt ihn. Alles geht auch durch Antippen (Pfeile und Knöpfe unter dem Feld).
// Gilt gleich für die Aufstellung vor dem Spiel und für das Coaching in der Pause. Was sich ändern lässt, steht in js/raum.js.
let deckModus = false, deckWahl = null, raumZeigen = false; // Ansicht Deckung im laufenden Spiel, gewählter Spieler dort, freie Räume einblenden
const prozentText = f => `${f>=1?'+':'−'}${Math.abs(Math.round((f-1)*100))} %`;
const ortStil = o => `style="left:${o[0].toFixed(1)}%;top:${o[1].toFixed(1)}%"`;
const pfeile = (was, id) => `<div class="pfeile" role="group" aria-label="${was==='zone'?'Zone':'Spieler'} verschieben">${[['◀','links',-6,0],['▲','nach vorn',0,-6],['▼','nach hinten',0,6],['▶','rechts',6,0]].map(([z,t,x,y])=>`<button class="knopf" data-schieb="${was}|${id}|${x}|${y}" aria-label="${t}">${z}</button>`).join('')}</div>`;

// Freie Räume beim Gegner als helle Flecken und seine Spieler als kleine Punkte, aus eigener Sicht
function raumBild(k){
  if(!k.geg) return '';
  const g = k.geg, o = orteVon(g.elf, g.rolle, g.ort).orte, z = zonenVon(g.elf, g.rolle, g.ort, g.tk, o, (g.tk && g.tk.mann)||null); let html = '';
  for(let y=10;y<=42;y+=8) for(let x=8;x<=92;x+=8.4){ const d = deckungAn(z, gegenueber([x,y])), frei = begrenzt((0.62-d)/0.4, 0, 1); if(frei>0.15) html += `<circle cx="${(x*FELD_M[0]).toFixed(1)}" cy="${(y*FELD_M[1]).toFixed(1)}" r="3.4" fill="#fff27a" fill-opacity="${(frei*0.34).toFixed(2)}"/>`; }
  g.elf.forEach(p=>{ if(stammplatz(g.rolle,g.ort,p)==='TW') return; const q = gegenueber(o[p.id]); if(q[1]>4) html += `<circle cx="${(q[0]*FELD_M[0]).toFixed(1)}" cy="${(q[1]*FELD_M[1]).toFixed(1)}" r="1.5" fill="#fff" stroke="#0b2417" stroke-width=".5"/>`; });
  return `<svg class="raumbild" viewBox="0 0 68 90" aria-hidden="true">${html}</svg>`;
}
const raumKnopf = k => k.geg ? `<button class="knopf ${raumZeigen?'voll':''}" data-akt="raumZeigen" aria-pressed="${raumZeigen}">Freie Räume</button>` : '';

// Zeile zum gewählten Spieler: wo er steht, was er dort wert ist
function standortText(k, id, ort){
  const p = k.m[id], o = ort || orteVon(k.elf, k.rolle, k.ort).orte[id], fest = !ort && !k.ort[id], mix = fest ? [[stammplatz(k.rolle,k.ort,p),1]] : mischung(o[0], o[1]);
  const e = mischWert(mix, r=>eignung(p,r)), f = freiraum(k, id, o);
  return `<b>${esc(p.name)}</b> als ${platzName(mix)} · Stärke ${sk(heute(p)*e)}${Math.abs(f-1)>=0.01 ? ` · Freiraum <b class="${f>1?'plus':'minus'}">${prozentText(f)}</b>` : ''}`;
}
// Knöpfe unter dem Feld, wenn ein Spieler gewählt ist
function ordnungKnoepfe(k, id, mehr){
  return `<p>${standortText(k, id)}</p><div class="reihe"><button class="knopf ${platzTauschAn?'voll':''}" data-akt="platzTausch">${platzTauschAn?'Mitspieler antippen':'Platz tauschen'}</button>${imTor(k,id) ? '' : pfeile('ort', id)}${k.ort[id]?`<button class="knopf" data-grund="${id}">Auf den Stammplatz</button>`:''}${imTor(k,id) ? '' : `<button class="knopf" data-anwzu="${id}">Anweisung: ${anwZeile(k.T, k.m[id], anwRolle(k,id))} ›</button>`}${mehr||''}</div>`;
}
const ordnungHilfe = k => `<div class="reihe" style="justify-content:center;margin:8px 0">${raumKnopf(k)}${Object.keys(k.ort).length?'<button class="knopf" data-grund="">Alle auf ihre Stammplätze</button>':''}</div>
  <p class="leise mitte">Spieler gedrückt halten und ziehen, auch in die Zwischenräume. Auf einen Mitspieler gezogen, tauschen beide den Platz. Antippen zeigt alle Möglichkeiten.</p>`;

// ----- Deckung -----
function deckAnzahl(T){ const n = Object.keys(T.mann||{}).length + (T.md?1:0), z = Object.keys(T.zone||{}).length; return `${n ? `${n} Manndeckung${n>1?'en':''}` : 'Raumdeckung'}${z ? `, ${z} Zone${z>1?'n':''} angepasst` : ''}`; }
// Die Ansicht Deckung zeigt das ganze Feld samt gegnerischem Tor: y von DECK_Y[0] bis DECK_Y[0]+DECK_Y[1]
const DECK_Y = [-17, 114], deckStil = o => ortStil([o[0], (o[1]-DECK_Y[0])/DECK_Y[1]*100]);
// Wo die Gegner gezeigt werden. Jeder bleibt auf seiner Seite und jede Reihe zusammen, nur nach vorn oder hinten rückt eine Reihe, wenn sie einen eigenen Spieler verdecken würde
function gegnerOrte(k, eigene, go){
  const g = k.geg, reihen = {}, aus = {}, da = Object.values(eigene).map(w=>[w[0], w[1], 0]);
  g.elf.forEach(p=>{ const r = stammplatz(g.rolle, g.ort, p), w = gegenueber(go[p.id]), s = g.ort && g.ort[p.id] ? p.id : r[0]==='L' || r[0]==='R' ? r[1] : r; (reihen[s] = reihen[s]||[]).push([p.id, w]); });
  Object.values(reihen).sort((a,b)=>a[0][1][1]-b[0][1][1]).forEach(reihe=>{
    const passt = d => reihe.every(([,w])=> da.every(b=> Math.abs(b[0]-w[0])>13 || (Math.abs(b[1]-w[1]-d)>=8 && (!b[2] || w[1]+d>b[1]))));
    const d = [0,-2,2,-4,4,-6,6,-8,8,-10,10,-12,12].find(passt) || 0;
    reihe.forEach(([id,w])=>{ aus[id] = [w[0], w[1]+d]; }); reihe.forEach(([id])=> da.push([...aus[id], 1])); });
  return aus;
}
function deckFeld(k){
  const o = orteVon(k.elf, k.rolle, k.ort).orte, g = k.geg, go = g ? orteVon(g.elf, g.rolle, g.ort).orte : {}, M = {}; let bild = '';
  const X = x => (x*FELD_M[0]).toFixed(1), Y = y => (y*FELD_M[1]).toFixed(1);
  if(g) deckPaare(k.elf, k.rolle, k.ort, k.T, g.elf, go).forEach(([a,b])=>{ M[a.id] = b.id; });
  const gOrt = g ? gegnerOrte(k, o, go) : {};
  zonenVon(k.elf, k.rolle, k.ort, k.T, o, M).forEach(z=>{ const an = z.id===deckWahl, eigen = (k.T.zone||{})[z.id], von = o[z.id];
    bild += `<circle data-zone="${z.id}" cx="${X(z.x)}" cy="${Y(z.y)}" r="${z.r}" fill="${an?'#ffd75e':'#bfe9ff'}" fill-opacity="${an?0.4:(0.05+0.13*Math.min(1,z.w)).toFixed(2)}" stroke="${an?'#ffd75e':eigen?'#fff':'#ffffff70'}" stroke-width="${an||eigen?0.6:0.3}"/>`;
    if(eigen && (eigen[0]||eigen[1])) bild += `<path d="M${X(von[0])} ${Y(von[1])}L${X(z.x)} ${Y(z.y)}" stroke="#fff" stroke-width=".5" stroke-dasharray="1.2 1"/>`; });
  for(const id in M) bild += `<path d="M${X(o[id][0])} ${Y(o[id][1])}L${X(gOrt[M[id]][0])} ${Y(gOrt[M[id]][1])}" stroke="#ff9d3c" stroke-width="1.1"/>`;
  const gedeckt = new Set(Object.values(M));
  const mk = (p, w, geg) => `<button class="mk ${geg?'geg':''} ${p.id===deckWahl||gedeckt.has(p.id)?'an':''}" ${deckStil(w)} data-deck="${p.id}" ${!geg && !M[p.id] && !imTor(k,p.id) ? `data-zieh="${p.id}"` : ''} aria-label="${geg?'Gegner ':''}${esc(p.vorname)} ${esc(p.name)}">${trikot(geg?g.v:k.v, !S.live && fehltHeute(p) ? '–' : sk(heute(p)*(geg?eignungFeld(p,g.rolle,g.ort):eignungFeld(p,k.rolle,k.ort))))}<span class="schild"><span>${esc(p.name)}</span></span></button>`;
  return `<div class="feld deckfeld" data-art="zone">${deckLinien()}<svg class="raumbild" viewBox="0 ${DECK_Y[0]*FELD_M[1]} 68 ${DECK_Y[1]*FELD_M[1]}" preserveAspectRatio="none" aria-hidden="true">${bild}</svg>${g?g.elf.map(p=>mk(p,gOrt[p.id],true)).join(''):''}${k.elf.map(p=>mk(p,o[p.id],false)).join('')}</div>`;
}
function deckTeil(k){
  const p = k.m[deckWahl], eigen = p && k.ids.includes(p.id), geg = p && k.geg && k.geg.elf.includes(p), T = k.T; let panel = '';
  const paare = k.geg ? deckPaare(k.elf, k.rolle, k.ort, T, k.geg.elf, orteVon(k.geg.elf, k.geg.rolle, k.geg.ort).orte) : [];
  const lage = k.geg ? raumLage([{elf:k.elf, rolle:k.rolle, ort:k.ort, tk:T}, k.geg]) : null, minus = id => `${Math.round((1-lage[1].gedeckt[id])*100)} %`;
  if(eigen && imTor(k, p.id)) panel = `<p><b>${esc(p.name)}</b> hütet das Tor und deckt keine Zone.</p>`;
  else if(eigen){
    const paar = paare.find(x=>x[0].id===p.id), z = zoneVon(T, p.id);
    panel = `<p><b>${esc(p.vorname)} ${esc(p.name)}</b> (${platzName(mischungVon(p,k.rolle,k.ort))})</p>
      ${k.geg?`<div class="reiter"><button class="knopf ${paar?'':'voll'}" data-mann="${p.id}|" aria-pressed="${!paar}">Raumdeckung</button><button class="knopf ${paar?'voll':''}" data-mann="${p.id}|auto" aria-pressed="${!!paar}">Manndeckung</button></div>`:''}
      ${paar ? `<select data-mannwahl="${p.id}" aria-label="Gegenspieler">${k.geg.elf.filter(q=>stammplatz(k.geg.rolle,k.geg.ort,q)!=='TW').map(q=>`<option value="${q.id}" ${q.id===paar[1].id?'selected':''}>gegen ${pname(q)} (${(k.geg.rolle||{})[q.id]||q.pos}, ${sk(heute(q))})</option>`).join('')}</select><p class="leise">Er nimmt ${esc(paar[1].name)} ${minus(paar[1].id)} seiner Wirkung und trägt selbst weniger zum Angriff bei. Seine Zone bleibt leer.</p>`
      : `<div class="reiter">${[[-1,'eng'],[0,'normal'],[1,'weit']].map(([r,t])=>`<button class="knopf ${z[2]===r?'voll':''}" data-zone="${p.id}|${r}" aria-pressed="${z[2]===r}">Zone ${t}</button>`).join('')}</div><div class="reihe">${pfeile('zone', p.id)}${z.some(Boolean)?`<button class="knopf" data-zoneweg="${p.id}">Zone zurücksetzen</button>`:''}</div><p class="leise">Eng deckt dicht auf wenig Raum, weit deckt viel Raum, aber dünner. Zum Verschieben den Spieler gedrückt halten und seine Zone wegziehen.</p>`}`;
  } else if(geg && stammplatz(k.geg.rolle,k.geg.ort,p)==='TW') panel = `<p><b>${esc(p.vorname)} ${esc(p.name)}</b> (Gegner, Stärke ${sk(heute(p))}) steht im Tor und lässt sich nicht decken.</p>`;
  else if(geg){
    const paar = paare.find(x=>x[1].id===p.id), f = lage[1].raum[p.id], beste = besterDecker(k.elf, k.rolle, k.ort, T, orteVon(k.geg.elf, k.geg.rolle, k.geg.ort).orte[p.id]);
    panel = `<p><b>${esc(p.vorname)} ${esc(p.name)}</b> (Gegner, ${(k.geg.rolle||{})[p.id]||p.pos}, Stärke ${sk(heute(p))})${f && Math.abs(f-1)>=0.01 ? ` · Freiraum gegen deine Ordnung ${prozentText(f)}` : ''}</p>
      ${paar ? `<p>${esc(paar[0].name)} deckt ihn und nimmt ihm ${minus(p.id)} seiner Wirkung.</p><button class="knopf" data-mann="${paar[0].id}|">Manndeckung auflösen</button>` : beste ? `<div class="reihe"><button class="knopf voll" data-mann="${beste.id}|${p.id}">${esc(beste.name)} auf ihn ansetzen</button></div><p class="leise">Lieber ein anderer? Erst den eigenen Spieler antippen, dann den Gegner.</p>` : ''}`;
  }
  return `${deckFeld(k)}<div class="reihe" style="justify-content:space-between;margin-bottom:8px"><b>${deckAnzahl(T)}</b>${hatDeckung(T)?'<button class="knopf" data-akt="deckWeg">Alles auf Raumdeckung</button>':''}</div>
    ${panel || `<p class="leise mitte">Kreise zeigen, welchen Raum deine Spieler decken. Spieler antippen für Zone oder Manndeckung, Gegner antippen, um jemanden auf ihn anzusetzen.</p>`}`;
}
const DECK_HILFE = () => `<div class="karte leise"><p><b>Raumdeckung:</b> Jeder deckt den Raum um sich herum. Verschobene Zonen schließen eine Lücke und öffnen dafür eine andere. Wer als Gegner in einem schwach gedeckten Raum steht, wird im Angriff stärker.</p><p><b>Manndeckung:</b> Ein starker Gegenspieler in der Nähe nimmt am meisten weg. Bis zu ${BALANCE.raum.mannMax} sind möglich, jede kostet Ordnung in der Abwehr, und die Decker sehen öfter Karten. Wird der Gegner ausgewechselt, übernimmt dein Spieler den Neuen.</p></div>`;
// Seite „Deckung“ vor dem Spiel
function deckungSeite(){
  const r = gegnerBericht(S), k = eigeneOrdnung(S, r);
  return `<div class="karte">${r ? `<p class="leise">${r.mensch ? `Direktes Duell: Zu sehen ist die beste Elf von ${esc(k.geg.v.name)}, nicht die wirkliche.` : `Gegen ${esc(k.geg.v.name)}, voraussichtlich im ${r.formation}. Zonen gelten auch für die nächsten Spiele, Manndeckungen nur für diesen Gegner.`}</p>` : '<p class="leise">Es ist kein Spiel angesetzt. Zonen kannst du trotzdem einstellen.</p>'}${deckTeil(k)}</div>${DECK_HILFE()}`;
}

// ----- Antippen -----
const ordnungSichern = text => { speichern(); renderHalten(); if(text) melde(text); };
function raumKlick(d){
  if(d.schieb){ const [was,id,x,y] = d.schieb.split('|'), k = eigeneOrdnung(S, null);
    if(was==='ort'){ const o = orteVon(k.elf, k.rolle, k.ort).orte[id]; verschieben(k, id, o[0]+ +x, o[1]+ +y); }
    else { const z = zoneVon(k.T, id); zoneSetzen(k, id, z[0]+ +x, z[1]+ +y, z[2]); }
    ordnungSichern(); return true; }
  if(d.grund!==undefined){ grundstellung(eigeneOrdnung(S, null), d.grund); ordnungSichern(); return true; }
  if(d.deck){ const k = eigeneOrdnung(S), eigen = k.ids.includes(deckWahl);
    if(eigen && !k.ids.includes(d.deck) && stammplatz(k.geg.rolle,k.geg.ort,k.m[d.deck])!=='TW'){ const r = mannSetzen(k, deckWahl, d.deck); ordnungSichern(r || `${k.m[deckWahl].name} deckt jetzt ${k.m[d.deck].name}.`); return true; }
    deckWahl = deckWahl===d.deck ? null : d.deck; renderHalten(); return true; }
  if(d.mann){ let [id, er] = d.mann.split('|'); const k = eigeneOrdnung(S);
    if(er==='auto'){ if((k.T.mann||{})[id]) return true; // der nächste Gegner, um den sich noch niemand kümmert
      const o = orteVon(k.elf, k.rolle, k.ort).orte[id], go = orteVon(k.geg.elf, k.geg.rolle, k.geg.ort).orte, weg = Object.values(k.T.mann||{});
      er = k.geg.elf.filter(p=>stammplatz(k.geg.rolle,k.geg.ort,p)!=='TW' && !weg.includes(p.id)).sort((a,b)=>meter(o,gegenueber(go[a.id]))-meter(o,gegenueber(go[b.id])))[0].id; }
    ordnungSichern(mannSetzen(k, id, er)); return true; }
  if(d.zone){ const [id, r] = d.zone.split('|'), k = eigeneOrdnung(S, null), z = zoneVon(k.T, id); zoneSetzen(k, id, z[0], z[1], +r); ordnungSichern(); return true; }
  if(d.zoneweg){ zoneSetzen(eigeneOrdnung(S, null), d.zoneweg, 0, 0, 0); ordnungSichern(); return true; }
  if(d.mdeck){ const k = eigeneOrdnung(S), M = k.T.mann||{}, wer = Object.keys(M).find(i=>M[i]===d.mdeck && k.ids.includes(i));
    if(k.T.md===d.mdeck){ k.T.md = null; ordnungSichern(); return true; }
    const neu = wer || (besterDecker(k.elf, k.rolle, k.ort, k.T, orteVon(k.geg.elf, k.geg.rolle, k.geg.ort).orte[d.mdeck])||{}).id; if(!neu) return true;
    const r = mannSetzen(k, neu, wer ? null : d.mdeck); ordnungSichern(r || (wer ? 'Manndeckung aufgelöst.' : `${k.m[neu].name} deckt ${k.m[d.mdeck].name}. Unter „Deckung“ kannst du das ändern.`)); return true; }
  if(d.akt==='deckWeg'){ const k = eigeneOrdnung(S, null); umbauMerken(k); k.T.md = null; k.T.mann = {}; k.T.zone = {}; ordnungSichern(); return true; }
  if(d.akt==='raumZeigen'){ raumZeigen = !raumZeigen; renderHalten(); return true; }
  if(d.livesicht){ deckModus = d.livesicht==='deckung'; anwModus = d.livesicht==='anweisung'; anwWahl = null; deckWahl = null; wechselRaus = null; platzTauschAn = false; renderHalten(); return true; }
  return false;
}
function plaetzeTauschenUndSagen(a, b){ const k = eigeneOrdnung(S, null); plaetzeTauschen(k, a, b); platzTauschAn = false; feldWahl = null; wechselRaus = null;
  ordnungSichern(`${k.m[a].name} und ${k.m[b].name} haben die Plätze getauscht.`); }

// ----- Gedrückt halten und ziehen -----
let griff = null;
const zugBeruehrt = e => { if(griff && griff.hoch && e.cancelable) e.preventDefault(); }; // hält die Seite fest, solange ein Spieler angehoben ist
function raumBinden(){ document.querySelectorAll('.feld').forEach(f=>{ if(f.querySelector('[data-zieh]')) f.addEventListener('touchmove', zugBeruehrt, {passive:false}); }); }
function zugHeben(){
  const z = griff; clearTimeout(z.uhr); z.hoch = true; z.zone = z.feld.dataset.art==='zone';
  if(navigator.vibrate) navigator.vibrate(12);
  z.k = eigeneOrdnung(S); z.r = z.feld.getBoundingClientRect(); z.orte = orteVon(z.k.elf, z.k.rolle, z.k.ort).orte;
  const o = z.orte[z.id], w = zoneVon(z.k.T, z.id); z.start = z.zone ? [o[0]+w[0], o[1]+w[1]] : o; z.jetzt = z.start;
  z.el.classList.add('hoch');
  if(!z.zone && !z.feld.querySelector('.raumbild')) z.feld.querySelector('svg').insertAdjacentHTML('afterend', raumBild(z.k));
  z.info = document.createElement('div'); z.info.className = 'zuginfo'; z.info.innerHTML = z.zone ? 'Zone verschieben' : standortText(z.k, z.id); z.feld.appendChild(z.info);
}
function zugBild(){
  const z = griff; if(!z || !z.hoch) return; z.bild = 0;
  const x = z.start[0]+(z.x-z.x0)/z.r.width*100, y = z.start[1]+(z.y-z.y0+(window.scrollY-z.s0))/z.r.height*(z.zone ? DECK_Y[1] : 100);
  if(z.zone){ z.jetzt = [begrenzt(x,4,96), begrenzt(y,4,90)]; const c = z.feld.querySelector(`circle[data-zone="${z.id}"]`); if(c){ c.setAttribute('cx', z.jetzt[0]*FELD_M[0]); c.setAttribute('cy', z.jetzt[1]*FELD_M[1]); c.setAttribute('fill','#ffd75e'); c.setAttribute('fill-opacity','.45'); } return; }
  z.jetzt = [begrenzt(x,8,92), begrenzt(y,9,80)]; z.el.style.left = z.jetzt[0]+'%'; z.el.style.top = z.jetzt[1]+'%';
  // Auf einem Mitspieler losgelassen heißt tauschen
  const ziel = z.k.elf.find(p=>p.id!==z.id && !imTor(z.k,p.id) && meter(z.jetzt, z.orte[p.id])<4.2);
  if((ziel && ziel.id)!==z.ziel){ z.feld.querySelectorAll('.ziel').forEach(e=>e.classList.remove('ziel')); z.ziel = ziel && ziel.id; if(ziel){ const e = z.feld.querySelector(`[data-zieh="${ziel.id}"]`); if(e) e.classList.add('ziel'); } }
  z.info.innerHTML = ziel ? `Platz mit <b>${esc(ziel.name)}</b> tauschen` : standortText(z.k, z.id, z.jetzt);
}
function zugEnde(gueltig){
  const z = griff; griff = null; if(!z) return; clearTimeout(z.uhr); if(z.bild) cancelAnimationFrame(z.bild);
  if(!z.hoch) return;
  klickSperren();
  if(!gueltig){ renderHalten(); return; }
  if(!z.bewegt){ const lang = Date.now()-z.t0>=500; z.el.classList.remove('hoch'); renderHalten();
    if(lang){ const el = document.querySelector(`[data-zieh="${z.id}"]`); profilZeigen(z.id, el ? profilReihe(el, 'zieh', z.id) : null); } else { const b = document.querySelector(`[data-zieh="${z.id}"]`); if(b) b.click(); } return; }
  if(z.zone){ const o = z.orte[z.id]; zoneSetzen(z.k, z.id, z.jetzt[0]-o[0], z.jetzt[1]-o[1], zoneVon(z.k.T, z.id)[2]); deckWahl = z.id; ordnungSichern(); return; }
  if(z.ziel){ plaetzeTauschenUndSagen(z.id, z.ziel); return; }
  verschieben(z.k, z.id, z.jetzt[0], z.jetzt[1]); ordnungSichern();
}
let klickAus = 0; // nach dem Loslassen kommt noch ein Klick, der nichts auslösen soll
function klickSperren(){ klickAus = Date.now()+350; }
document.addEventListener('click', e=>{ if(e.isTrusted && Date.now()<klickAus){ klickAus = 0; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('pointerdown', e=>{ const el = e.target.closest && e.target.closest('[data-zieh]'); if(griff || !el || profilAuf || (e.button||0)!==0) return;
  griff = {id:el.dataset.zieh, el, feld:el.closest('.feld'), x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, s0:window.scrollY, t0:Date.now(), pid:e.pointerId, maus:e.pointerType==='mouse'};
  griff.uhr = setTimeout(()=>{ if(griff && !griff.hoch) zugHeben(); }, 220); });
document.addEventListener('pointermove', e=>{ if(!griff || e.pointerId!==griff.pid) return;
  griff.x = e.clientX; griff.y = e.clientY; const weit = Math.hypot(griff.x-griff.x0, griff.y-griff.y0);
  if(!griff.hoch){ if(weit>8){ if(griff.maus) zugHeben(); else { zugEnde(false); return; } } else return; } // vor dem Anheben gewischt: die Seite scrollt
  if(weit>6) griff.bewegt = true;
  if(griff.bewegt && !griff.bild) griff.bild = requestAnimationFrame(zugBild); });
document.addEventListener('pointerup', e=>{ if(griff && e.pointerId===griff.pid){ if(griff.hoch && griff.bewegt) zugBild(); zugEnde(true); } });
document.addEventListener('pointercancel', e=>{ if(griff && e.pointerId===griff.pid) zugEnde(false); });

// ----- Ersatzbank im laufenden Spiel: immer sichtbar, in der Pause mit dem lohnendsten Wechsel je Spieler -----
let bankOffen = innerWidth>=700; // auf dem Handy zugeklappt, damit der Ticker sichtbar bleibt
document.addEventListener('toggle', e=>{ if(e.target.classList.contains('bankauf')) bankOffen = e.target.open; }, true);
let bankWahl = null; // gewählter Ersatzspieler, danach fehlt nur noch, wer rausgeht
const bankSpieler = k => spielerVon(S, k.v.id).filter(p=>!k.ids.includes(p.id) && !k.L.gespielt[k.s].includes(p.id) && einsatzbereit(S,p)).sort((a,b)=>ORD[a.pos]-ORD[b.pos] || heute(b)-heute(a));
// Was ein Ersatzspieler auf dem Platz jedes Mitspielers wert wäre, der größte Gewinn zuerst: [{raus, jetzt, dann}]
function bankVergleich(k, q){
  return k.elf.map(p=>{ const mix = mischungVon(p, k.rolle, k.ort), wert = x => heute(x)*mischWert(mix, r=>eignung(x,r)); return {raus:p, platz:platzName(mix), jetzt:wert(p), dann:wert(q)}; })
    .sort((a,b)=>(b.dann-b.jetzt)-(a.dann-a.jetzt));
}
function bankTeil(k, laeuft){
  const bank = bankSpieler(k), L = k.L, rest = wechselMax(L)-L.wechsel[k.s], q = !laeuft && bank.find(p=>p.id===bankWahl);
  const karte = p => { const x = laeuft || !rest ? null : bankVergleich(k, p)[0], plus = x && sk(x.dann)-sk(x.jetzt);
    return `<button class="bankplatz ${q===p?'an':''}" data-bank="${p.id}" aria-pressed="${q===p}">${posTafel(p.pos)}<span><b>${esc(p.name)}</b><small>${plus>0 ? `<span class="plus">+${plus}</span> für ${esc(x.raus.name)}` : `Frische ${Math.round(p.frische)}`}</small></span><span class="zahl">${sk(heute(p))}</span></button>`; };
  const wahl = q ? `<div class="karte"><p><b>${esc(q.vorname)} ${esc(q.name)}</b> kommt für wen? Antippen wechselt sofort. Die Zahlen zeigen die Stärke auf dem Platz jetzt und mit ihm.</p><div class="bank">${bankVergleich(k, q).slice(0,6).map(x=>`<button class="bankplatz" data-bankraus="${x.raus.id}">${posTafel(k.rolle[x.raus.id]||x.raus.pos)}<span><b>${esc(x.raus.name)}</b><small>Frische ${Math.round(x.raus.frische)}</small></span><span class="zahl ${sk(x.dann)>sk(x.jetzt)?'plus':sk(x.dann)<sk(x.jetzt)?'minus':''}">${sk(x.jetzt)}→${sk(x.dann)}</span></button>`).join('')}</div><button class="knopf" data-bank="${q.id}" style="margin-top:8px">Abbrechen</button></div>` : '';
  if(laeuft) return `<details class="karte bankauf" ${bankOffen?'open':''}><summary>Ersatzbank <span class="leise">${rest>0 ? `noch ${rest} Wechsel` : 'keine Wechsel mehr'}</span></summary><div class="bank">${bank.map(karte).join('')}</div></details>`;
  return `<div class="teil" id="bank"><h3>Ersatzbank</h3><span class="leise">${rest>0 ? `noch ${rest} Wechsel` : 'keine Wechsel mehr'}</span></div>${wahl}
    ${bank.length ? `<div class="bank">${bank.map(karte).join('')}</div>` : '<p class="leise">Niemand mehr auf der Bank.</p>'}
    <p class="leise">${rest>0 ? 'Die große Zahl ist die Stärke heute. Ein grünes Plus zeigt, wo er sofort stärker wäre als der Mann auf dem Feld.' : ''} Gedrückt halten zeigt das Profil.</p>`;
}
function bankKlick(d){
  if(d.bank){ const lief = !!uhr; if(lief) uhrStop(); if(S.live.L.wechsel[liveSeite_(S)]>=wechselMax(S.live.L)){ if(lief) uhrStart(); melde('Keine Wechsel mehr möglich.'); return true; }
    if(!lief && bankWahl===null && wechselRaus===null) wechselOrtMerken();
    bankWahl = !lief && bankWahl===d.bank ? null : d.bank; wechselRaus = null; deckModus = anwModus = false; speichern();
    if(!bankWahl){ wechselFertig(); return true; }
    renderHalten(); const b = $('bank'); if(b) b.scrollIntoView({block:'start'}); if(lief) wechselOrt = ankerSetzen(()=>$('bank')); return true; }
  if(d.bankraus){ const m = spielerMap(S), rein = bankWahl; bankWahl = null;
    if(liveWechsel(S, d.bankraus, rein)){ speichern(); wechselFertig(); melde(`${m[rein].name} kommt für ${m[d.bankraus].name}.`); } else ordnungSichern(`Keine Wechsel mehr möglich (höchstens ${wechselMax(S.live.L)}).`); return true; }
  return false;
}
