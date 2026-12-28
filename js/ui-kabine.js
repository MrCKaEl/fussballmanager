// ================= Kader, Reiter „Kabine“: Stimmung, Kapitän, Rangordnung, Grüppchen, Rivalen =================
let kabWahl = null, kabAlle = false; // aufgeklappter Spieler, ganzer Kader statt der ersten acht
const kabFarbe = x => x<38 ? 'N' : x<54 ? 'U' : '';
const kabBild = x => `<span class="kabkopf" data-sid="${x.p.id}">${portraet(x.p)}<small>${esc(x.p.name)}</small></span>`;
// Was die Kabine zu p sagt, für Profil, Gebote und die Rangliste
function kabineProfil(p){
  if(p.verein!==S.eigen) return '';
  const R = kabinenRang(S), x = R.find(y=>y.p.id===p.id), g = gruppeVon(grueppchen(S, R), p.id), w = abgangVorschau(S, p); if(!x) return '';
  return `<div class="termin"><b>Kabine</b><p>Rang ${x.rang} von ${R.length}${kabineVon(S).kap===p.id ? ', Kapitän' : ''}${istWortfuehrer(x) ? ', Wortführer' : ''}. ${g ? `Seine Leute: ${esc(g.name)}.` : 'Bleibt meist für sich.'}${w && !p.leihe ? ` <span class="${w.ton}">${esc(w.text)}</span>` : ''}</p></div>`;
}
const kabineGebot = p => (w=>w && w.text ? `<p class="${w.ton || 'leise'}">Kabine: ${esc(w.text)}</p>` : '')(abgangVorschau(S, p));
const kabineKauf = p => (t=>t ? `<div><b>Kabine</b>${esc(t)}</div>` : '')(zugangVorschau(S, p));
// Zusätzliche Themen im Einzelgespräch
function kabineKnoepfe(p){
  const T = kabineThemen(S, p), k = (art, t) => `<button class="knopf" data-gpid="${p.id}" data-gespr="${art}">${t}</button>`;
  return (T.rat ? k('rat', 'Um Hilfe in der Kabine bitten') : '')+(T.aussprache ? k('aussprache', `Streit mit ${esc(T.aussprache.name)} klären`) : '');
}
const kabineHilfe = p => { const T = kabineThemen(S, p); return T.rat || T.aussprache ? `<p class="leise">${T.rat ? 'Er ist ein Wortführer: Lob spricht sich bei ihm herum, und er kann sich um Mitspieler mit schlechter Laune kümmern, wenn er selbst gute hat. ' : ''}${T.aussprache ? 'Eine Aussprache nimmt Spannung aus dem Kampf um den Platz. Misslingt sie, ist er gekränkt.' : ''}</p>` : ''; };

function kabineSeite(){
  const K = kabineVon(S), R = kabinenRang(S, S.eigen, K), G = grueppchen(S, R), riv = rivalen(S, S.eigen, K), x = kabineStimmung(S, R, riv, K), L = kabineLuecke(S, K), kap = R.find(y=>y.p.id===K.kap), top = R[0] ? R[0].e||1 : 1;
  const satz = L ? `Seit dem Abgang von ${L.name} fehlt einer, der den Ton angibt. Schlechte Laune bessert sich solange nicht von selbst. Bitte einen Wortführer im Einzelgespräch um Hilfe.`
    : riv.some(r=>r.stufe===2) ? 'Zwei Spieler streiten offen um denselben Platz.' : R.slice(0, BALANCE.kabine.fuehrer).some(y=>y.p.moral<=-2) ? 'Ein Wortführer ist sauer und zieht andere mit.' : x>=70 ? 'Hier wird gelacht, und zwar miteinander.' : 'Kein Drama. Das ist in einer Kabine schon viel.';
  const rolle = y => [y.p.id===K.kap && 'Kapitän', istWortfuehrer(y) && 'Wortführer', y.p.leihe && 'Leihspieler'].filter(Boolean).join(', ');
  const zeile = y => { const auf = kabWahl===y.p.id, g = gruppeVon(G, y.p.id), ro = rolle(y);
    return `<button class="zeile kabzeile ${auf?'an':''}" data-kabwahl="${y.p.id}" aria-expanded="${auf}"><b class="zahl">${y.rang}</b>${bildPos(y.p)}<span>${spielerName(y.p)}${ro ? ` <span class="kabrolle">${ro}</span>` : ''}<br><span class="info">${y.p.alter} J · ${esc(y.p.charakter)} · Moral ${MORAL[y.p.moral]}${g && !g.k.startsWith('s_') ? ` · ${esc(g.name.replace(/^Die /, ''))}` : ''}</span><span class="balken"><i style="width:${Math.max(3, Math.round(y.e/top*100))}%"></i></span></span><span>${auf?'▴':'▾'}</span></button>${auf ? detail(y) : ''}`; };
  const detail = y => { const w = abgangVorschau(S, y.p), v = kapitaenVorschau(S, y.p.id), frei = bindeFrei(S, K);
    return `<div class="kabdetail">${w && !y.p.leihe ? `<p class="${w.ton}">${esc(w.text)}</p>` : '<p>Als Leihspieler ist er nur zu Gast.</p>'}
      ${v && !y.p.leihe ? `<div class="reihe"><button class="knopf" data-kapitaen="${y.p.id}" ${frei?'':'disabled'}>Zum Kapitän machen</button></div><p class="leise">${frei ? esc(v) : 'Die Binde ist gerade erst gewandert, ein Wechsel ist erst in ein paar Wochen wieder möglich.'}</p>` : ''}${terminWahl(y.p, 'einzel')}</div>`; };
  const paar = r => { const drin = r.wer===r.a.id ? r.a : r.wer===r.c.id ? r.c : null;
    return `<div class="karte kabpaar"><div class="kabstand"><span class="pos ${GRUPPE[r.pos]}">${r.pos}</span><b class="${['S','U','N'][r.stufe]}">${RIVALENSTUFE[r.stufe]}</b></div><div class="kabduell"><span data-sid="${r.a.id}">${portraet(r.a, 'mittel-p')}<b>${pname(r.a)}</b><small>${esc(r.a.charakter)}, ${sk(r.a.staerke)}</small></span><i>gegen</i><span data-sid="${r.c.id}">${portraet(r.c, 'mittel-p')}<b>${pname(r.c)}</b><small>${esc(r.c.charakter)}, ${sk(r.c.staerke)}</small></span></div>
      <span class="balken ${['','U','N'][r.stufe]}"><i style="width:${Math.max(3, Math.round(r.n/BALANCE.kabine.rivalen.max*100))}%"></i></span>
      <p class="leise">${drin ? `Zuletzt hat ${pname(drin)} gespielt. ` : ''}${['Wer draußen sitzt, hängt sich im Training manchmal extra rein.','Wechsle ab, bring den anderen von der Bank oder führe eine Aussprache.','Beide verlieren immer wieder Moral. Abwechseln, aussprechen oder einen abgeben.'][r.stufe]}</p></div>`; };
  return `<div class="tafel kabtafel"><div><p class="leise">Stimmung in der Kabine</p><p class="zahl">${KABINENLAUNE(x)}</p><span class="balken ${kabFarbe(x)}"><i style="width:${Math.max(3,x)}%"></i></span><p>${esc(satz)}</p></div>
    ${kap ? `<div class="mitte" data-sid="${kap.p.id}">${portraet(kap.p, 'mittel-p')}<p><small>Kapitän</small><br><b>${pname(kap.p)}</b></p></div>` : ''}</div>
  <h3>Rangordnung</h3><p class="leise">Wer oben steht, auf den hören die anderen. Antippen zeigt, was sein Abgang auslösen würde, dort vergibst du auch die Binde.</p>
  <div class="karte liste">${(kabAlle ? R : R.filter(y=>y.rang<=8 || y.p.id===kabWahl)).map(zeile).join('')}</div>
  ${R.length>8 ? `<button class="knopf" data-kaballe="1" style="width:100%;margin-bottom:12px">${kabAlle ? 'Nur die ersten acht' : `Alle ${R.length} Spieler`}</button>` : ''}
  <h3>Kampf um den Platz</h3>${riv.length ? `<div class="raster">${riv.map(paar).join('')}</div>` : '<p class="leise">Auf keiner Position sind zwei Spieler nah genug beieinander, um sich im Weg zu stehen.</p>'}
  <h3>Grüppchen</h3><div class="raster">${G.map(g=>{ const m = g.leute.reduce((a,y)=>a+y.p.moral,0)/g.leute.length; return `<div class="karte"><h3 style="margin:0">${esc(g.name)}</h3><p class="leise" style="margin:4px 0 8px">${esc(g.text)}</p><div class="kabkoepfe">${g.leute.map(kabBild).join('')}</div><p class="leise">Hört auf ${pname(g.leute[0].p)}. Moral im Schnitt ${MORAL[begrenzt(Math.round(m),-3,3)]}.</p></div>`; }).join('')}</div>
  <div class="karte leise"><p><b>So wirkt es:</b> Alles läuft über die Moral der Spieler, und die zählt auf dem Platz. Das Wort in der Kabine haben die ersten drei: Sind sie sauer, ziehen sie ihr Grüppchen mit, sind sie gut gelaunt, richten sie andere auf. Verkaufst du einen von ihnen, leiden seine Leute am meisten.</p>
  <p>Einfluss wächst mit Alter, Jahren im Verein, Stärke und Einsätzen, dazu kommt der Charakter. Steht dein Kapitän auf dem Platz und gehört er zu den ersten ${BALANCE.kabine.kapitaen.rang}, steckt die Mannschaft Niederlagen besser weg.</p></div>`;
}
function kabineKlick(d){
  if(d.kabwahl){ kabWahl = kabWahl===d.kabwahl ? null : d.kabwahl; renderHalten(); return true; }
  if(d.kaballe){ kabAlle = !kabAlle; renderHalten(); return true; }
  if(d.kapitaen){ const r = kapitaenWaehlen(S, d.kapitaen); speichern(); renderHalten(); melde(r); return true; }
  return false;
}
