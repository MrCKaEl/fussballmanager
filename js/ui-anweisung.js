// ================= Seite „Anweisungen“: jedem Spieler sagen, was er tun soll, vor dem Spiel und in der Pause =================
// Die Regeln stehen in js/anweisung.js. Die Seite öffnet sich aus der Taktik, aus der Aufstellung (Spieler antippen) und im laufenden Spiel über den dritten Reiter.
let anwModus = false, anwWahl = null; // Ansicht Anweisungen im laufenden Spiel, gewählter Spieler
const ANW_ZEICHEN = {vorn:'▲', hinten:'▼', hart:'!', ruhig:'–', einfach:'○', dribbel:'~', schuss:'◎', regie:'★'};
const ANW_PASST = {'1':['plus','passt gut'], '0':['leise','geht'], '-1':['minus','passt nicht']};
const anwAnzahl = T => { const n = Object.keys((T && T.anw)||{}).length; return n ? `${n} Anweisung${n>1?'en':''}` : 'Anweisungen'; };
const anwKnopf = T => `<button class="knopf" style="flex:1 1 220px" ${S.live ? 'data-livesicht="anweisung"' : 'data-nav="anweisung"'}>${anwAnzahl(T)} je Spieler ›</button>`;
// Kleines Schild am Trikot, sobald jemand eine Anweisung hat
const anwMarke = (k, p) => { const a = anwAktiv(k.T, p.id, anwRolle(k, p.id)); return a ? `<span class="anwmarke" aria-hidden="true">${['w','e','b'].filter(x=>a[x]).map(x=>ANW_ZEICHEN[a[x]]).join('')}</span>` : ''; };
const anwZeile = (T, p, r) => anwText(anwAktiv(T, p.id, r)) || 'spielt normal';
const anwProzent = f => Math.abs(f-1)<0.0005 ? '±0 %' : `${f>1?'+':'−'}${(Math.abs(f-1)*100).toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1})} %`;
const anwWert = w => `Angriff <b class="${w.a>1.0005?'plus':w.a<0.9995?'minus':''}">${anwProzent(w.a)}</b>, Abwehr <b class="${w.d>1.0005?'plus':w.d<0.9995?'minus':''}">${anwProzent(w.d)}</b>`;
const anwSicht = k => k.L && k.L.min>=15 ? k.L : null; // vorher ist die Tagesform noch geheim

function anwPanel(k){
  const p = k.m[anwWahl]; if(!p || p.verein!==k.v.id) return '';
  const r = anwRolle(k, p.id), spielt = k.ids.includes(p.id), a = anwAktiv(k.T, p.id, r)||{};
  const kopf = `<p><b>${esc(p.vorname)} ${esc(p.name)}</b> (${spielt ? platzName(mischungVon(p, k.rolle, k.ort)) : r+', auf der Bank'}) · Stärke ${sk(heute(p))} · Frische ${Math.round(p.frische)}${sfText(p)?` · ${sfText(p)}`:''}${k.L && k.L.gelb && k.L.gelb[p.id] ? ' · <span class="U">Gelb</span>' : ''}</p>`;
  if(r==='TW') return `${kopf}<p class="leise">Der Torwart hütet sein Tor, für ihn gibt es keine Anweisungen.</p>`;
  const gruppe = key => { const opt = Object.keys(ANW[key].opt).filter(x=>anwErlaubt(r, key, x)), an = a[key];
    return `<h4>${ANW[key].name}</h4><div class="anwwahl ${key==="b"?"":"drei"}"><button class="knopf ${an?'':'voll'}" data-anw="${p.id}|${key}|" aria-pressed="${!an}">Normal</button>${opt.map(x=>{ const q = spielt ? ANW_PASST[anwPasst(k, p.id, key, x)[0]] : null;
      return `<button class="knopf ${an===x?'voll':''}" data-anw="${p.id}|${key}|${x}" aria-pressed="${an===x}">${ANW[key].opt[x]}${q?`<small class="${an===x?'':q[0]}">${q[1]}</small>`:''}</button>`; }).join('')}</div>
      ${an && spielt ? `<p class="leise">${anwPasst(k, p.id, key, an)[1]}</p>` : ''}`; };
  return `${kopf}${gruppe('w')}${gruppe('e')}${gruppe('b')}
    ${Object.keys(a).length ? `<div class="reihe" style="justify-content:space-between;margin-top:10px">${spielt ? `<span>Wirkung auf die Mannschaft: ${anwWert(anwWirkung(S, k, p.id, anwSicht(k)))}</span>` : '<span class="leise">Gilt, sobald er spielt.</span>'}<button class="knopf" data-anwweg="${p.id}">Alles normal</button></div>` : ''}`;
}
function anwTeil(k){
  const elf = k.elf.slice().sort((a,b)=>ORD[anwRolle(k,a.id)]-ORD[anwRolle(k,b.id)]).filter(p=>anwRolle(k,p.id)!=='TW'), bank = Object.keys(k.T.anw||{}).filter(id=>!k.ids.includes(id) && k.m[id] && k.m[id].verein===k.v.id).map(id=>k.m[id]);
  const zeile = (p, r, wo) => `<button class="zeile ${p.id===anwWahl?'an':''}" data-anwspieler="${p.id}" style="grid-template-columns:40px minmax(0,1fr) 12px">${posTafel(r)}<span>${spielerName(p)}${k.L ? gelbMarke(p) : ''}${wo||''}<br><span class="info">${anwZeile(k.T, p, r)}</span></span><i class="pfeil"></i></button>`;
  const n = elf.filter(p=>anwAktiv(k.T, p.id, anwRolle(k,p.id))).length, panel = anwPanel(k);
  return `${feldAufstellung(k.elf, k.rolle, p=>`data-anwspieler="${p.id}"`, anwWahl, null, k)}
    <div id="anwPanel">${panel || '<p class="leise mitte" style="margin-top:8px">Spieler antippen und ihm sagen, was er tun soll.</p>'}</div>
    <div class="teil"><h3>Alle Anweisungen</h3>${n || bank.length ? '<button class="knopf" data-anwweg="">Alle löschen</button>' : ''}</div>
    ${n ? `<p>Zusammen: ${anwWert(anwWirkung(S, k, null, anwSicht(k)))}</p>` : ''}
    <div class="karte liste">${elf.map(p=>zeile(p, anwRolle(k,p.id))).join('')}${bank.map(p=>zeile(p, p.pos, ' <span class="leise">(Bank)</span>')).join('')}</div>`;
}
const ANW_HILFE = () => `<div class="karte leise"><p><b>Laufwege:</b> Mit nach vorn bringt mehr Angriff und lässt hinten eine Lücke. Gegen Konter ist sie größer, gegen tief stehende Gegner kleiner, und mit jedem weiteren Mann ab dem dritten wächst sie. Hinten absichern wirkt umgekehrt. Es hilft, wenn er den Platz dort auch gelernt hat.</p>
  <p><b>Einsatz:</b> Hart rangehen macht ihn etwas stärker, kostet Frische und bringt doppelt so viele Karten. Zurückhalten schont Spieler mit Gelb und müde Beine.</p>
  <p><b>Am Ball:</b> Ins Dribbling lohnt gegen schwächere Gegenspieler, Tempo hilft. Abschluss suchen macht ihn zum Torjäger, Schusstechnik (Freistoß) hilft. Mehr als ${BALANCE.anweisung.ballVoll} Spieler mit diesen beiden Aufgaben nehmen sich die Bälle weg. Spiel lenken kann nur einer: Ist er besser als die anderen, wird der ganze Angriff besser. Nimmt ihn der Gegner in Manndeckung, geht der Schuss nach hinten los. Einfach spielen dämpft die Tagesform, das rettet einen schlechten Tag.</p>
  <p>Eine Anweisung bleibt beim Spieler, auch wenn er auf der Bank sitzt. ${S.live ? 'Was du hier im Spiel änderst, gilt nur bis zum Abpfiff.' : 'Im laufenden Spiel kannst du sie in jeder Pause ändern.'} Wer eingewechselt wird und keine eigene hat, übernimmt die seines Vorgängers.</p></div>`;
// Seite vor dem Spiel
function anweisungSeite(){
  const r = gegnerBericht(S), k = eigeneOrdnung(S, r);
  return `<div class="reihe" style="margin-bottom:8px"><button class="knopf" data-nav="taktik">‹ Zur Taktik</button></div><h2>Anweisungen je Spieler</h2><div class="karte">${r ? `<p class="leise">${r.mensch ? `Direktes Duell mit ${esc(k.geg.v.name)}: Die Hinweise rechnen mit neutraler Taktik des Gegners.` : `Die Hinweise beziehen sich auf ${esc(k.geg.v.name)}, so wie wir den Gegner erwarten.`}</p>` : ''}${anwTeil(k)}</div>${ANW_HILFE()}`;
}
function anwKlick(d){
  if(d.anwspieler){ anwWahl = anwWahl===d.anwspieler ? null : d.anwspieler; renderHalten(); anwZeigen(); return true; }
  if(d.anwzu){ anwWahl = d.anwzu; if(S.live){ anwModus = true; deckModus = false; wechselRaus = null; platzTauschAn = false; renderHalten(); } else { zeige('anweisung'); anwWahl = d.anwzu; render(); } anwZeigen(); return true; }
  if(d.anw){ const [id, key, x] = d.anw.split('|'); ordnungSichern(anwSetzen(eigeneOrdnung(S, null), id, key, x)); return true; }
  if(d.anwweg!==undefined){ anwLoeschen(eigeneOrdnung(S, null), d.anwweg); ordnungSichern(d.anwweg ? '' : 'Alle spielen wieder normal.'); return true; }
  return false;
}
// Die Knöpfe stehen unter dem Feld, auf dem Handy oft außerhalb des Bildes
function anwZeigen(){ const e = anwWahl && $('anwPanel'); if(!e) return; const b = e.getBoundingClientRect(), frei = innerHeight-90; if(b.bottom>frei || b.top<0) window.scrollBy(0, Math.min(b.bottom-frei, b.top-70)); }
