// ================= Ablösefreie Wechsel: Verhandlung im Spielerprofil, Karte im Markt =================
// Teil von fremdTeil (js/ui-statistik.js), steht also im Profil und in der Spielersuche an derselben Stelle
// Vor jedem Angebot: Wann soll er kommen? Steht im Profil, in der Spielersuche und im Transfermarkt
function zeitWahl(p){
  const o = wechselOptionen(S, p), k = wechselZeit(S, p), ab = naechstesFenster(S); if(!o.length) return '';
  const text = {sofort:'Er wechselt gleich nach der Einigung, du zahlst die Ablöse sofort.',
    spaeter: o.some(x=>x.k==='spaeter' && x.frei) ? 'Er kommt zur neuen Saison ohne Ablöse, du zahlst nur Handgeld und Gehalt.' : `Er wechselt ${fensterText(S, ab)}. Das Handgeld zahlst du sofort, Ablöse und Gehalt erst beim Wechsel. Fehlt dann das Geld, platzt der Transfer.`};
  if(o.length<2) return o[0].frei ? '' : `<p class="gelb">Das Transferfenster ist zu. ${text.spaeter}</p>`;
  const name = x => x.k==='sofort' ? 'Sofort, mit Ablöse' : x.frei ? 'Im Sommer, ablösefrei' : `Nächstes Fenster, ${fensterName(ab)}`;
  return `<h4>Wann soll er kommen?</h4><div class="reihe">${o.map(x=>`<button class="knopf ${x.k===k?'voll':''}" aria-pressed="${x.k===k}" style="flex:1 1 180px" data-wzeit="${p.id}|${x.k}">${x.k===k?'✓ ':''}${name(x)}</button>`).join('')}</div>${k ? `<p class="leise">${text[k]}</p>` : ''}`;
}
const freiLog = g => g ? `<div class="vlog">${g.log.map(([w,t])=>`<p class="${w}"><b>${{b:'Berater', i:'Du', x:''}[w]}</b>${esc(t)}</p>`).join('')}</div>` : '';
function freiTeil(p){
  if(!p.frei && (!vertragEndet(S, p) || istMensch(S, p.verein))) return '';
  const nein = freiHindernis(S, p), g = freiGespraech(S, p.id), log = freiLog(g);
  if(nein) return `<h4>Ablösefrei im Sommer</h4>${log}<p>${esc(nein)}</p>`;
  return `<h4>Ablösefrei im Sommer</h4>${g ? log : `<p>Sein Vertrag endet. Er käme zur neuen Saison ohne Ablöse und erwartet etwa ${mio(freiHandgeld(p))} Handgeld. Solange er nicht unterschrieben hat, kann er verlängern oder woanders zusagen.</p>`}${terminWahl(p, 'frei')}`;
}
// Was das gewählte Handgeld wann kostet, folgt der Auswahl von Handgeld und Laufzeit
function handPlan(hand, jahre){
  if(!hand) return 'Ohne Handgeld fällt bei der Unterschrift nichts an.';
  const r = handRate(hand, jahre), knapp = r>freiesGeld(S) ? ' <span class="minus">Dafür reicht dein freies Geld nicht.</span>' : '';
  return (r>=hand ? `Das Handgeld von <b>${euro(hand)}</b> zahlst du bei der Unterschrift.` : `Handgeld in Raten: <b>${euro(r)}</b> bei der Unterschrift, der Rest von ${euro(hand-r)} verteilt sich auf die folgenden Vertragsjahre, immer zu Saisonbeginn. Die Raten laufen weiter, auch wenn er früher geht.`) + knapp;
}
document.addEventListener('change', e=>{ const box = e.target.matches && e.target.matches('[data-f="hand"],[data-f="jahre"]') && e.target.closest('.fremd'), t = box && box.querySelector('.handplan'); if(!t) return;
  t.innerHTML = handPlan(+box.querySelector('[data-f="hand"]').value, +box.querySelector('[data-f="jahre"]').value); });
// Offene Raten in den Finanzen
function handratenKarte(){
  const l = S.handraten||[]; if(!l.length) return '';
  return `<div class="karte"><h3 style="margin-top:0">Offene Handgelder</h3><table>${l.map(x=>`<tr><td>${esc(x.name)}<br><span class="leise">${euro(Math.min(x.rate, x.rest))} zum Start der Saison ${saisonText(x.ab)}</span></td><td class="r minus">${mio(x.rest)}</td></tr>`).join('')}</table>
    <p>Insgesamt noch <b>${mio(handOffen(S))}</b>.</p></div>`;
}
// Die Verhandlung selbst, am Tag des Termins
function freiTisch(p){
  const g = freiGespraech(S, p.id), log = freiLog(g);
  const frei = freiesGeld(S), geh = [], hand = [0]; for(let f=0.7; f<=1.501; f+=0.05) geh.push(Math.round(g.gehalt*f/5000)*5000); for(let f=0.25; f<=2.001; f+=0.25) hand.push(Math.round(g.hand*f/10000)*10000);
  const vor = [...new Set(hand)].filter(h=>h<=g.hand && handRate(h, laufzeitWunsch(p))<=frei).pop();
  return `<h4>Ablösefrei im Sommer</h4>${log}<div class="reihe">
    <select data-f="gehalt" aria-label="Gehalt" style="flex:1 1 200px">${[...new Set(geh)].map(x=>`<option value="${x}" ${x===g.gehalt?'selected':''}>Gehalt ${euro(x)}</option>`).join('')}</select>
    <select data-f="hand" aria-label="Handgeld" style="flex:1 1 180px">${[...new Set(hand)].map(h=>`<option value="${h}" ${h===vor?'selected':''} ${handRate(h, 5)>frei?'disabled':''}>${h?`Handgeld ${euro(h)}`:'kein Handgeld'}</option>`).join('')}</select>
    <select data-f="jahre" aria-label="Laufzeit" style="flex:1 1 150px">${[1,2,3,4,5].map(j=>`<option value="${j}" ${j===laufzeitWunsch(p)?'selected':''}>${jahreText(j)}, bis ${vertragJahr(S.saison+j)}</option>`).join('')}</select>
    <button class="knopf voll" data-freibieten="${p.id}">Anbieten</button></div>
    <p class="handplan">${handPlan(vor, laufzeitWunsch(p))}</p>
    <p class="leise">Geduld des Beraters: ${'●'.repeat(Math.max(0,g.geduld))}. Das Gehalt zahlst du ab der neuen Saison.${g.konk?' Ein anderer Verein bietet mit und kann dir jederzeit zuvorkommen.':''}</p>`;
}
// Karte oben im Markt: eigene Zugänge, laufende Gespräche, Weg zur Suche
function freiKarte(){
  if(!freiZeit(S)) return '';
  const zu = freiZugaenge(S, S.eigen), m = spielerMap(S), laufend = Object.entries(S.freigespraeche||{}).filter(([id,g])=>g.phase==='offen' && m[id] && freiZuHaben(S, m[id])).map(([id])=>m[id]), n = S.spieler.filter(p=>freiZuHaben(S, p)).length;
  if(!zu.length && !laufend.length && !n) return '';
  const zeile = (p, text) => `<button class="zeile" data-freiauf="${p.id}" style="grid-template-columns:40px minmax(0,1fr) auto">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${text}</span></span><span class="st">${sk(p.staerke)}</span></button>`;
  return `<div class="karte"><h3 style="margin-top:0">Ablösefrei im Sommer</h3>
    ${zu.length||laufend.length ? `<div class="liste">${zu.map(p=>zeile(p, `<span class="plus">kommt zur neuen Saison</span> · ${euro(p.frei.gehalt)} im Jahr bis ${vertragJahr(p.frei.bis)}`)).join('')}${laufend.map(p=>zeile(p, `${(x=>x?`Termin ${terminText(x)}`:'in Verhandlung')(terminVon(S,p.id,'frei'))} · ${esc(kurzname(vereinVon(S,p.verein), S.vereine))}`)).join('')}</div>` : ''}
    <p>${n===1?'Ein Spieler anderer Vereine ist':`${n} Spieler anderer Vereine sind`} im Sommer ohne Ablöse zu haben. Grenzen setzen nur dein Geld und der Platz im Kader (höchstens ${BALANCE.kaderMax} Spieler).${zu.length?` ${zu.length===1?'Einer hat':`${zu.length} haben`} schon bei dir unterschrieben.`:''}</p>
    ${n?'<button class="knopf voll" data-freisuche="1">Spieler ansehen</button>':''}</div>`;
}
function freiKlick(d, b){
  const neu = text => { speichern(); renderHalten(); if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
    document.querySelectorAll('.fremd .vlog').forEach(l=>{ l.scrollTop = l.scrollHeight; }); if(text) melde(text); };
  if(d.freiauf){ profilZeigen(d.freiauf); return true; }
  if(d.freisuche){ statSuche = {...SUCHE_LEER, vor:'vertrag'}; statZahl = BALANCE.statistik.zeilen; zeige('suche'); return true; }
  if(d.wzeit){ const [pid, k] = d.wzeit.split('|'); wechselWaehlen(S, pid, k); if(S.termine) S.termine = termineVon(S); neu(); return true; }
  if(d.freibieten){ const w = k => +b.closest('.fremd').querySelector(`[data-f="${k}"]`).value; neu(terminFuehren(S, d.freibieten, ['frei'], ()=>freiBieten(S, d.freibieten, w('gehalt'), w('jahre'), w('hand')))); return true; }
  return false;
}
