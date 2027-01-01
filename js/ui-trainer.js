// ================= Gegnerische Trainer: Steckbrief beim Gegner, Vereinsprofil, die Akte über den Manager =================
const trainerKopf = (v, t) => `<div class="reihe" style="flex-wrap:nowrap;gap:14px;align-items:center">${portraet({id:t.i, vorname:t.vorname, name:t.name, nat:t.nat, alter:t.alter, verein:v.id, moral:0, frische:90}, 'mittel-p')}<span><b>${esc(trainerName(t))}</b>, ${t.alter} Jahre<br><span class="leise">${TRAINERTYP[t.c].name}${t.seit[0]===S.saison && t.seit[1]>1 ? `, seit dem ${t.seit[1]}. Spieltag im Amt` : ''}${wgKurz(t) ? `<br>${wgKurz(t)}` : ''}</span></span></div>`;
const weiseText = (sw, pr) => `${WEISE[sw]}${+pr===1 ? ' und hohem Pressing' : +pr===-1 ? ', tief stehend' : ''}`;
// Bisherige Spiele des Managers gegen diesen Trainer, auch bei früheren Vereinen
function trainerBilanz(t){
  const l = (S.akte||[]).filter(e=>e[2]===t.i); if(!l.length) return 'Ihr seid euch noch nicht begegnet.';
  const n = (f, eins, viele) => { const x = l.filter(f).length; return `${x} ${x===1 ? eins : viele}`; }, z = l.at(-1);
  return `Bilanz gegen ihn: ${n(e=>e[6]>0,'Sieg','Siege')}, ${n(e=>e[6]===0,'Remis','Remis')}, ${n(e=>e[6]<0,'Niederlage','Niederlagen')}. Zuletzt hast du ${z[6]>0 ? 'gewonnen' : z[6]<0 ? 'verloren' : 'unentschieden gespielt'}, mit ${weiseDat(z[3])}.`;
}
const weiseDat = sw => sw==='normal' ? 'ausgewogenem Spiel' : WEISE[sw];
function trainerKarte(r){
  if(r.mensch) return ''; const v = r.g, t = trainerVon(S, v), s = v.stil, tk = tkVon(s.tk);
  return `<div class="karte"><h3 style="margin-top:0">Ihr Trainer</h3>${trainerKopf(v, t)}<p>${TRAINERTYP[t.c].text}</p>
    <p><b>Lieblingstaktik:</b> ${s.formation}, ${tk.sw==='normal' ? 'ausgewogenes Spiel' : WEISE[tk.sw]}, ${PRESSWORT[tk.pr]}.</p><p class="leise">${trainerBilanz(t)}</p><p>${erwartungText(v, t)}</p></div>`;
}
// Was ein Trainer aus den letzten Spielen herauslesen kann. Ob er es nutzt, zeigt sich erst im Spiel
function erwartungText(v, t){
  const e = erwartungVon(S, v), c = gegenChance(S, v);
  if(!e) return (S.akte||[]).length ? 'Aus deinen letzten Spielen wird er nicht schlau.' : 'Er weiß noch nichts über dich.';
  const was = e.grund==='treffen' ? `Mit ${weiseText(e.sw, e.pr)} hast du ihn zuletzt geschlagen. Das hat er nicht vergessen.` : e.sw==='normal' ? `Er weiß, dass du gern ${e.pr===1 ? 'hoch presst' : 'tief stehst'}.` : `Er dürfte mit ${weiseText(e.sw, e.pr)} rechnen.`;
  return `${was} ${c>=0.6 ? 'Sehr wahrscheinlich hat er die ganze Woche daran gearbeitet.' : c>=0.3 ? 'Gut möglich, dass er sich darauf vorbereitet.' : 'Ob ihn das kümmert, ist eine andere Frage.'}`;
}
// „Deine Akte“ auf der Taktikseite
function akteKarte(r){
  const l = (S.akte||[]).slice(-BALANCE.gegentrainer.fenster).reverse(), e = musterFuer(S.akte), n = e && e.grund==='serie' ? e.n : 0, t = r && !r.mensch ? trainerVon(S, r.g) : null;
  return `<div class="karte"><h3>Was die Gegner über dich wissen</h3>
    ${l.length ? `<p>${l.map(x=>`<span class="taktikmarke">${TAKTIK.sw[x[3]]}${x[4]===1 ? ', hoch' : x[4]===-1 ? ', tief' : ''}</span>`).join(' ')}</p><p class="leise">Deine letzten ${l.length===1 ? 'Taktik' : l.length+' Spiele'}, das neueste zuerst. Es zählt, was du am längsten gespielt hast.</p>
    <p class="${n>=4 ? 'minus' : n ? '' : 'plus'}" style="font-weight:600">${n && e.sw!=='normal' ? `${n>=4 ? 'Leicht auszurechnen' : 'Man erkennt ein Muster'}: ${n} von ${l.length} Spielen mit ${WEISE[e.sw]}.` : n ? `Dein Pressing ist bekannt: ${n} von ${l.length} Spielen ${e.pr===1 ? 'hoch' : 'tief'}.` : 'Schwer auszurechnen.'}</p>` : '<p class="leise">Noch nichts. Nach dem ersten Spiel fangen sie an mitzuschreiben.</p>'}
    ${t ? `<p>${esc(trainerName(t))}, ${TRAINERTYP[t.c].name}: ${erwartungText(r.g, t)}</p>` : ''}
    <p class="leise">Ab drei gleichen Spielen aus fünf stellen sich Trainer darauf ein: Sie wählen einen Gegenplan, und dein Angriff wird schwächer. Spielst du dann etwas anderes, hast du einen kleinen Vorteil. Ausgewogenes Spiel lässt sich nicht ausrechnen.</p></div>`;
}
