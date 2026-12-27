// ================= Oberfläche der Jugend: Seite „Jugend“ =================
let jugOffen = null;
// Jugend des aktiven Vereins; beim ersten Mal sofort speichern, damit nach dem Neuladen dieselben Jungs da sind
function jugendHier(){ const v = vereinVon(S,S.eigen), neu = !v.jugend, j = jugendVon(S,v); if(neu) speichern(); return j; }
const SUCHE = {'':'überall gleich', TW:'Torhüter', AB:'Verteidiger', MF:'Mittelfeldspieler', ST:'Stürmer'};
const prognoseText = p => { const x = prognose(S, vereinVon(S,p.verein), p), a = sk(x.von), b = sk(x.bis); return a===b ? `Stärke ${a}` : `Stärke ${a} bis ${b}`; };

function jugendAngebotKarte(){
  const v = vereinVon(S,S.eigen), j = jugendVon(S,v), a = j.angebot, p = a && j.spieler.find(x=>x.id===a.pid);
  if(!p) return '';
  const ziel = vereinVon(S,a.vid), jung = p.alter<BALANCE.jugend.profiAb;
  return `<div class="karte warn"><h3 style="margin-top:0">${esc(ziel.name)} will ${esc(jname(p))}</h3>
    <div class="jangebot">${bildPos(p)}<p>${p.alter} Jahre, Stärke ${sk1(p.staerke)}. Prognose: ${prognoseText(p)}, ${jugendUrteil(S,v,p)[1]}. Er wartet noch ${a.frist===1?'diesen Spieltag':`${a.frist} Spieltage`}, danach geht er für die halbe Entschädigung.</p></div>
    <div class="liste">
      <button class="zeile jwahl" data-jantwort="profi" ${jung?'disabled':''}><span><b>Profivertrag geben</b><br><span class="info">${jung?`erst ab ${BALANCE.jugend.profiAb} Jahren möglich`:`${BALANCE.jugend.vertragsjahre} Jahre, ${euro(jugendGehalt(p))} pro Jahr. Er belegt einen Platz im Kader.`}</span></span></button>
      <button class="zeile jwahl" data-jantwort="halten" ${a.halten>v.konto?'disabled':''}><span><b>Fördervertrag, ${euro(a.halten)}</b><br><span class="info">Er bleibt in der Jugend, bis zum Saisonende ist Ruhe.</span></span></button>
      <button class="zeile jwahl" data-jantwort="gehen"><span><b>Ziehen lassen für ${euro(a.betrag)}</b><br><span class="info">Ausbildungsentschädigung, sofort auf dem Konto.</span></span></button></div></div>`;
}
function jugendZeile(p){
  const v = vereinVon(S,S.eigen), auf = jugOffen===p.id, u = jugendUrteil(S,v,p), j = v.jugend, jung = p.alter<BALANCE.jugend.profiAb;
  return `<button class="zeile mitbild ${auf?'an':''}" data-jug="${p.id}" aria-expanded="${auf}">${bildPos(p)}
    <span>${spielerName(p)}${p.mit?' <span class="leise">(bei den Profis)</span>':''}<br><span class="info">${auchText(p)}${p.alter} J · ${p.nat} · ${esc(p.charakter)}${p.jt?` · ${p.jt===1?'1 Tor':p.jt+' Tore'}`:''}</span><br><span class="info">Prognose ${prognoseText(p)}: <b class="${u[0]>=2?'S':u[0]?'':'leise'}">${u[1]}</b></span></span>
    <span class="st">${sk1(p.staerke)}</span><span>${auf?'▴':'▾'}</span></button>
    ${auf ? `<div class="detail"><div><b>Position</b>${posText(p)}</div><div><b>Starker Fuß</b>${p.fuss}</div><div><b>Nationalität</b>${esc(NATIONEN[p.nat][0])}</div><div><b>Charakter</b>${esc(p.charakter)}: ${esc(CHARAKTER[p.charakter][2])}</div>
      <div style="grid-column:1/-1"><div class="reihe"><button class="knopf ${p.alter>=18?'voll':''}" data-jprofi="${p.id}" ${jung?'disabled':''}>Profivertrag geben</button><button class="knopf" data-jmit="${p.id}" ${p.alter<16?'disabled':''}>${p.mit?'Zurück zur U19':'Bei den Profis mittrainieren'}</button><button class="knopf" data-jweg="${p.id}">${jWegFrage===p.id?'Wirklich verabschieden':'Verabschieden'}</button></div>
      <p class="leise" style="margin-bottom:0">${jung?`Profivertrag ab ${BALANCE.jugend.profiAb} Jahren${p.alter<16?', Training bei den Profis ab 16':''}.`:`${BALANCE.jugend.vertragsjahre} Jahre Vertrag, ${euro(jugendGehalt(p))} pro Jahr.`} ${p.mit?'':`Im Profitraining wächst er deutlich schneller, dort sind ${j.spieler.filter(q=>q.mit).length} von ${BALANCE.jugend.mitPlaetze} Plätzen belegt.`}</p></div></div>` : ''}`;
}
function jugendSeite(){
  const v = vereinVon(S,S.eigen), j = jugendHier(), b = BALANCE.jugend, st = stabVon(S).jugend||0, l = j.letztes, m = Object.fromEntries(j.spieler.map(p=>[p.id,p]));
  const [s,u,n,tp,tm] = j.bilanz, gruppe = (titel, text, ps) => ps.length ? `<div class="teil"><h3>${titel}</h3><span class="leise">${text}</span></div><div class="karte liste">${ps.sort((a,c)=>prognose(S,v,c).mitte-prognose(S,v,a).mitte).map(jugendZeile).join('')}</div>` : '';
  const alter = a => j.spieler.filter(p=>p.alter===a);
  return `${jugendAngebotKarte()}${probeKarten()}
  <div class="raster"><div class="karte"><p class="leise">U19 in dieser Saison</p>${s+u+n ? `<p class="zahl">${s} S · ${u} U · ${n} N</p><p>${tp}:${tm} Tore</p>` : '<p class="zahl">Neustart</p><p class="leise">Die U19 spielt parallel zu den Profis.</p>'}
      ${l ? `<p>Zuletzt ${l.heim?'gegen':'bei'} ${esc(vereinVon(S,l.geg).name)} <b class="${l.tore[0]>l.tore[1]?'S':l.tore[0]<l.tore[1]?'N':'U'}">${l.tore.join(':')}</b>${l.wer.length?`<br><span class="leise">Tore: ${l.wer.map(([id,x])=>`${m[id]?esc(m[id].name):'ein Abgang'}${x>1?` (${x})`:''}`).join(', ')}</span>`:''}</p>` : ''}</div>
    <div class="karte"><p class="leise">Jugendtrainer</p><p class="zahl" style="font-size:26px">${st?esc(STAB.jugend.namen[st-1]):'niemand'}</p><p class="leise">${st?`Prognosen auf etwa ± ${(b.unschaerfe[st]/BALANCE.skalaSchritt).toLocaleString('de-DE',{maximumFractionDigits:1})} Stärkestufen genau.`:`Ohne Trainer sind die Prognosen grob, etwa ± ${(b.unschaerfe[0]/BALANCE.skalaSchritt).toLocaleString('de-DE',{maximumFractionDigits:1})} Stärkestufen.`}</p><button class="knopf" data-nav="stab">Personal</button></div></div>
  ${sichtungTeil()}
  ${gruppe('18 Jahre','Profivertrag oder Abschied bis zur neuen Saison', alter(18))}${gruppe('17 Jahre','Profivertrag möglich', alter(17))}${gruppe('16 Jahre','noch zwei Jahre Zeit', alter(16))}${gruppe('15 Jahre','der jüngste Jahrgang', alter(15))}
  <div class="karte"><h3 style="margin-top:0">Jugendetat</h3><p class="leise">Mehr Geld bringt im Sommer mehr und bessere Talente. Es zählt der Durchschnitt der ganzen Saison, ein Endspurt im Mai hilft also wenig.</p>
    <div class="liste">${JUGENDETAT.map(([t,x],i)=>`<button class="zeile ${j.gewaehlt && j.etat===i?'an':''}" data-jetat="${i}" aria-pressed="${j.gewaehlt && j.etat===i}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${t}</b><br><span class="info">${x} ${b.jahrgang[i]} Neue im Sommer.</span></span><span class="st" style="font-size:22px">${b.etat[i]?tsdT(b.etat[i]):'0 €'}<small>je Spieltag</small></span></button>`).join('')}</div>
    <p style="margin-bottom:6px">Welche Position suchst du? Das gilt für den Jahrgang im Sommer, den Jugendtag und den Talentsichter.</p><select id="jFokus" aria-label="Gesuchte Position">${Object.entries(SUCHE).map(([k,t])=>`<option value="${k}" ${k===j.fokus?'selected':''}>${t}</option>`).join('')}</select></div>`;
}
document.addEventListener('click', e=>{
  const b = e.target.closest('button'); if(!b || !S) return;
  const d = b.dataset, v = vereinVon(S,S.eigen), fertig = r => { speichern(); renderHalten(); if(r) melde(r); };
  if(d.jug){ jugOffen = jugOffen===d.jug ? null : d.jug; jWegFrage = null; renderHalten(); return; }
  if(d.jprofi){ fertig(profivertrag(S, v, d.jprofi)); return; }
  if(d.jmit){ fertig(mittrainieren(S, v, d.jmit)); return; }
  if(d.jantwort){ fertig(jugendAntwort(S, v, d.jantwort)); return; }
  if(d.jetat){ const j = jugendVon(S,v); j.etat = +d.jetat; j.gewaehlt = true; fertig(`Jugendetat: ${JUGENDETAT[j.etat][0]}.`); }
});
document.addEventListener('change', e=>{ if(S && e.target.id==='jFokus'){ jugendVon(S,vereinVon(S,S.eigen)).fokus = e.target.value; speichern(); melde('Alle, die Talente suchen, wissen Bescheid.'); } });
