// ================= Ersatzbank neben dem Spielfeld, vor dem Spiel und in der Spielpause =================
// Wechseln geht in beide Richtungen: erst den Mann auf dem Feld antippen, dann den Ersatz, oder umgekehrt. Ziehen erledigt js/ui-raum.js.
let bankOffen = innerWidth>=700; // im laufenden Spiel auf dem Handy zugeklappt, damit der Ticker sichtbar bleibt
document.addEventListener('toggle', e=>{ if(e.target.classList.contains('bankauf')) bankOffen = e.target.open; }, true);
let bankWahl = null; // gewählter Ersatzspieler, danach fehlt nur noch, wer rausgeht

const nachPlatz = (a,b) => ORD[a.pos]-ORD[b.pos] || heute(b)-heute(a);
function ersatzVon(k){
  if(k.L) return {bank:wechselbar(S, k.L, k.s, k.v.id).sort(nachPlatz), trib:[]};
  const ids = bankVon(S, k.v), rest = spielerVon(S, k.v.id).filter(p=>!k.v.elf.includes(p.id)).sort(nachPlatz);
  return {bank:rest.filter(p=>ids.includes(p.id)), trib:rest.filter(p=>!ids.includes(p.id))};
}
const wechselRest = k => k.L ? wechselMax(k.L)-k.L.wechsel[k.s] : 1;
// Was ein Ersatzspieler auf dem Platz jedes Mitspielers wert wäre, der größte Gewinn zuerst: [{raus, jetzt, dann}]
function bankVergleich(k, q){
  return k.elf.map(p=>{ const mix = mischungVon(p, k.rolle, k.ort), wert = x => heute(x)*mischWert(mix, r=>eignung(x,r)); return {raus:p, platz:platzName(mix), jetzt:fehltHeute(S,p) ? 0 : wert(p), dann:wert(q)}; })
    .sort((a,b)=>(b.dann-b.jetzt)-(a.dann-a.jetzt));
}
// wahl: gewählter Mann auf dem Feld oder 'platz:LV', dann zeigen alle Karten ihre Stärke auf diesem Platz
function bankKarte(k, p, wahl, fest){
  const fehlt = !k.L && fehltHeute(S,p), raus = k.m[wahl]; let zahl = sk(heute(p)), info = `Frische ${Math.round(p.frische)}`;
  if(fehlt){ zahl = '–'; info = `<span class="minus">${sperreHeute(S,p) ? 'gesperrt':'verletzt'}</span>`; }
  else if(wahl && !fest){ const mix = raus ? mischungVon(raus, k.rolle, k.ort) : [[wahl.slice(6),1]], wert = x => sk(heute(x)*mischWert(mix, r=>eignung(x,r))), d = raus && !fehltHeute(S,raus) ? wert(p)-wert(raus) : null;
    zahl = wert(p); info = `als ${platzName(mix)}${d===null ? '' : ` <span class="${d>0?'plus':d<0?'minus':''}">${d>0?'+':d<0?'−':'±'}${Math.abs(d)}</span>`}`; }
  else if(!fest){ const x = bankVergleich(k, p)[0], d = x ? sk(x.dann)-sk(x.jetzt) : 0; if(d>0) info = `<span class="plus">+${d}</span> für ${esc(x.raus.name)}`; }
  return `<button class="bankplatz ${bankWahl===p.id?'an':''} ${fehlt?'fehlt':''}" data-bank="${p.id}" ${fest || fehlt ? '' : `data-zieh="${p.id}"`} aria-pressed="${bankWahl===p.id}" aria-label="${esc(p.vorname)} ${esc(p.name)}, ${POSITION[p.pos]}">${posTafel(p.pos)}<span><b>${esc(p.name)}</b><small>${info}</small></span><span class="zahl">${zahl}</span></button>`;
}
function bankKopf(k, n, wahl){
  const rest = wechselRest(k), q = k.m[bankWahl], raus = k.m[wahl];
  return `<div class="teil"><h3>Ersatzbank</h3><span class="leise">${k.L ? rest>0 ? `noch ${rest} Wechsel` : 'keine Wechsel mehr' : `${n} von ${BALANCE.bank.plaetze}`}</span></div>
    <p class="leise bankhilfe">${rest<=0 ? 'Gedrückt halten zeigt das Profil.' : q ? `<b>${esc(q.name)}</b> für wen? Antippen.` : raus ? `Wer kommt für <b>${esc(raus.name)}</b>?` : wahl ? `Wer spielt als <b>${wahl.slice(6)}</b>?` : 'Antippen oder aufs Feld ziehen.'}</p>`;
}
// Feld und Bank nebeneinander, auf dem Handy untereinander
function feldMitBank(k, feld, wahl){
  const e = ersatzVon(k), fest = wechselRest(k)<=0;
  return `<div class="feldbank" id="bank"><div>${feld}</div><div class="ersatz">${bankKopf(k, e.bank.length, wahl)}
    ${e.bank.length ? `<div class="bank">${e.bank.map(p=>bankKarte(k, p, wahl, fest)).join('')}</div>` : '<p class="leise">Niemand mehr auf der Bank.</p>'}
    ${!k.L && e.bank.length && !e.bank.some(p=>p.pos==='TW') ? '<p class="U bankhilfe">Kein Ersatztorwart auf der Bank.</p>' : ''}</div></div>`;
}
// Wer nicht im Spieltagskader steht, nur vor dem Spiel
function tribuene(k, wahl){
  const e = ersatzVon(k); if(!e.trib.length) return '';
  return `<div class="ersatz trib"><div class="teil"><h3>Tribüne</h3>${k.v.bank ? '<button class="knopf" data-akt="bankNeu">Bank automatisch besetzen</button>' : ''}</div>
    <p class="leise bankhilfe">Nicht im Kader für das nächste Spiel. Zum Tauschen erst hier, dann auf der Bank antippen oder hinüberziehen.</p>
    <div class="bank">${e.trib.map(p=>bankKarte(k, p, wahl)).join('')}</div></div>`;
}
// Der gewählte Ersatzspieler und wo er am meisten bringt
function bankPanel(k){
  const q = k.m[bankWahl]; if(!q) return '';
  return `<div class="karte bankpanel"><p><b>${esc(q.vorname)} ${esc(q.name)}</b> bringt hier am meisten. Die Zahlen zeigen die Stärke auf dem Platz jetzt und mit ihm.</p><div class="bank">${bankVergleich(k, q).slice(0,4).map(x=>`<button class="bankplatz" data-bankraus="${x.raus.id}">${posTafel(k.rolle[x.raus.id]||x.raus.pos)}<span><b>${esc(x.raus.name)}</b>${k.L ? gelbMarke(x.raus) : ''}<small>Frische ${Math.round(x.raus.frische)}</small></span><span class="zahl ${sk(x.dann)>sk(x.jetzt)?'plus':sk(x.dann)<sk(x.jetzt)?'minus':''}">${sk(x.jetzt)}→${sk(x.dann)}</span></button>`).join('')}</div><button class="knopf" data-bank="${q.id}">Abbrechen</button></div>`;
}
// Nur die Bank ohne Feld: während die Uhr läuft und in den Ansichten Deckung und Anweisungen
function bankAllein(k, laeuft){
  const bank = ersatzVon(k).bank, rest = wechselRest(k), karten = `<div class="bank">${bank.map(p=>bankKarte(k, p, null, true)).join('')}</div>`, text = rest>0 ? `noch ${rest} Wechsel` : 'keine Wechsel mehr';
  return laeuft ? `<details class="karte bankauf" ${bankOffen?'open':''}><summary>Ersatzbank <span class="leise">${text}</span></summary>${karten}</details>`
    : `<div class="teil" id="bank"><h3>Ersatzbank</h3><span class="leise">${text}</span></div>${karten}`;
}

// ----- Verletzte im laufenden Spiel: Nichts wechselt von selbst, die Karte steht direkt unter der Uhr -----
const mannText = n => ({10:'zehnt',9:'neunt',8:'acht',7:'siebt'}[n] || n);
const gesundLive = (L, s) => L.elf[s].filter(id=>!((L.wund||[])[s]||[]).includes(id)).length;
function wundKarten(){
  const sp = liveSpiel(S), L = S.live.L, s = liveSeite_(S), m = spielerMap(S), W = L.wund||[[],[]]; if(L.es) return '';
  const da = L.wechsel[s]<wechselMax(L) && wechselbar(S, L, s, S.eigen).length>0, nn = id => `${esc(m[id].vorname)} ${esc(m[id].name)}`;
  const karten = !da ? '' : W[s].map(id=>{ const drin = L.elf[s].includes(id), platz = L.rolle[s][id]||m[id].pos, ers = wundErsatz(S, sp, L, s, id), n = gesundLive(L, s);
    return `<div class="karte warn"><h3 style="margin-top:0">${drin ? `${nn(id)} ist verletzt` : `Der Platz von ${nn(id)} ist frei`}</h3>
      <p>${esc(diagnose(m[id]))}, fällt ${spieleText(m[id].verl)} aus. ${drin ? `Gewechselt ist noch niemand. Du kannst ihn ersetzen, vorher das System umstellen oder zu ${mannText(n)} weiterspielen.` : `Ihr spielt zu ${mannText(n)}, ein Wechsel ist noch möglich.`}${platz==='TW' && !L.elf[s].some(x=>x!==id && L.rolle[s][x]==='TW') ? ' <b>Ohne ihn steht niemand im Tor.</b>' : ''}</p>
      <div class="reihe">${ers ? `<button class="knopf voll" data-wundneu="${id}" data-wundrein="${ers.id}">${esc(ers.name)} bringen (${ers.pos}, ${sk(heute(ers)*eignung(ers,platz))})</button>` : ''}<button class="knopf ${ers?'':'voll'}" data-wundwahl="${id}">Selbst aussuchen</button><button class="knopf" data-wundform="${id}">System umstellen</button></div></div>`; }).join('');
  const g = 1-s, andere = duellLive(S) && W[g].some(id=>L.elf[g].includes(id)) ? managerIdx(S, g ? sp.g : sp.h) : -1;
  return karten + (andere>=0 ? `<div class="karte warn"><p>Auch bei ${esc(vereinVon(S, g ? sp.g : sp.h).kurz)} ist ein Spieler verletzt und noch nicht ersetzt.</p><button class="knopf" data-coach="${andere}">${esc(managerName(S,andere))} coacht</button></div>` : '');
}
function wundKlick(d){
  const id = d.wundneu || d.wundwahl || d.wundform; if(!id) return false;
  if(!S.live) return true;
  const L = S.live.L, s = liveSeite_(S); if(!((L.wund||[])[s]||[]).includes(id)) return true;
  if(uhr) uhrStop();
  wundHolen(L, s, id); deckModus = anwModus = platzTauschAn = false; bankWahl = wechselRaus = null;
  if(d.wundneu){ ersetzen(id, d.wundrein); return true; }
  if(d.wundwahl) wechselRaus = id;
  speichern(); render();
  if(d.wundwahl){ wechselOrt = ankerSetzen(eigenesFeld); wechselZeigen(); } else { const f = $('liveForm'); if(f) window.scrollBy(0, f.getBoundingClientRect().top - sichtGrenzen()[0] - 12); }
  return true;
}

// Rückt einen Teil der Seite zwischen die feste Leiste oben und die Navigation unten, nur so weit wie nötig
function insBild(e){
  if(!e) return; const r = e.getBoundingClientRect(), [oben, unten] = sichtGrenzen();
  if(r.bottom>unten) window.scrollBy(0, Math.min(r.bottom-unten, r.top-oben)); else if(r.top<oben) window.scrollBy(0, r.top-oben);
}
function sichtGrenzen(){
  const l = document.querySelector('#inhalt .leiste'), n = $('nav'), fest = l && getComputedStyle(l).position==='sticky';
  return [fest ? l.offsetHeight+6 : 6, innerHeight-(n && !n.hidden && innerWidth<1000 ? n.offsetHeight : 0)-6];
}
// raus: Mann auf dem Feld oder 'platz:LV', rein: Ersatzspieler
function ersetzen(raus, rein){
  const m = spielerMap(S), q = m[rein], fertig = t => { bankWahl = feldWahl = wechselRaus = null; platzTauschAn = false; speichern(); wechselFertig(); if(t) melde(t); };
  if(S.live){ fertig(liveWechsel(S, raus, rein) ? `${q.name} kommt für ${m[raus].name}.` : `Keine Wechsel mehr möglich (höchstens ${wechselMax(S.live.L)}).`); return; }
  if(fehltHeute(S,q)){ melde(`${q.name} ist ${sperreHeute(S,q) ? 'gesperrt':'verletzt'}.`); return; }
  fertig(elfTausch(S, vereinVon(S,S.eigen), raus, rein) ? (m[raus] ? `${q.name} spielt für ${m[raus].name}.` : `${q.name} ist aufgestellt.`) : '');
}
const aufBank = id => bankVon(S, vereinVon(S,S.eigen)).includes(id);
// Zwei Ersatzspieler: einer sitzt auf der Bank, einer auf der Tribüne
function bankWechseln(a, b){
  const [raus, rein] = aufBank(a) ? [a,b] : [b,a], m = spielerMap(S);
  if(!bankTausch(S, vereinVon(S,S.eigen), raus, rein)) return false;
  bankWahl = null; speichern(); wechselFertig(); melde(`${m[rein].name} sitzt auf der Bank, ${m[raus].name} auf der Tribüne.`); return true;
}
function bankKlick(d){
  if(wundKlick(d)) return true;
  if(d.akt==='bankNeu'){ delete vereinVon(S,S.eigen).bank; bankWahl = null; speichern(); renderHalten(); melde('Die Bank ist neu besetzt.'); return true; }
  if(d.bankraus){ ersetzen(d.bankraus, bankWahl); return true; }
  if(bankWahl && (d.feld || d.platz || d.raus)){ ersetzen(d.feld || d.raus || 'platz:'+d.platz, bankWahl); return true; }
  if(!d.bank) return false;
  const lief = !!uhr; if(lief) uhrStop();
  if(S.live && S.live.L.wechsel[liveSeite_(S)]>=wechselMax(S.live.L)){ if(lief) uhrStart(); melde('Keine Wechsel mehr möglich.'); return true; }
  const wahl = S.live ? wechselRaus : feldWahl;
  if(wahl && !lief){ ersetzen(wahl, d.bank); return true; }
  const p = spielerMap(S)[d.bank];
  if(!S.live && fehltHeute(S,p)){ melde(`${p.name} ist ${sperreHeute(S,p) ? 'gesperrt':'verletzt'}.`); return true; }
  if(!S.live && bankWahl && bankWahl!==d.bank && aufBank(bankWahl)!==aufBank(d.bank)) return bankWechseln(bankWahl, d.bank);
  if(!lief && bankWahl===null) wechselOrtMerken();
  bankWahl = !lief && bankWahl===d.bank ? null : d.bank; wechselRaus = null; platzTauschAn = deckModus = anwModus = false; speichern();
  if(!bankWahl){ wechselFertig(); return true; }
  renderHalten(); insBild(eigenesFeld()); if(lief) wechselOrt = ankerSetzen(eigenesFeld); return true;
}
