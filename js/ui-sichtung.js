// ================= Oberfläche für Jugendtag und Talentsichter, Bausteine der Seite „Jugend“ =================
let jtGroesse = null, jrRegion = null, jrDauer = 1, jWegFrage = null; // Auswahl, solange noch nichts gebucht ist
const jtTagText = x => `${wtagName(x.t, x.tag)}, ${terminDatum(x.t, x.tag)}`;
const fristText = n => S.spieltag>SPIELTAGE ? 'bis zur neuen Saison' : n===1 ? 'noch bis zum Ende dieses Spieltags' : `noch ${n} Spieltage`;

// Bewerber, über die zu entscheiden ist. Stehen ganz oben auf der Seite
function probeZeile(p){
  const v = vereinVon(S,S.eigen), u = jugendUrteil(S,v,p), zu = p.abl>freiesGeld(S);
  return `<div class="bewerber">${bildPos(p)}<div>${spielerName(p)} <b class="leise">Stärke ${sk1(p.staerke)}</b><br><span class="info">${auchText(p)}${p.alter} J · ${p.nat} · ${esc(p.charakter)}</span><br>
    <span class="info">Prognose ${prognoseText(p)}: <b class="${u[0]>=2?'S':u[0]?'':'leise'}">${u[1]}</b></span><br><span class="info leise">${esc(p.eindruck||'')}</span></div>
    <button class="knopf voll" data-jnimm="${p.id}" ${zu?'disabled':''}>Aufnehmen${p.abl?`<small>${tsdT(p.abl)}</small>`:''}</button></div>`;
}
function probeKarten(){
  const j = jugendHier(), n = j.spieler.length, voll = n>=BALANCE.jugend.platz;
  return (j.probe||[]).map((x,i)=>`<div class="karte warn"><h3 style="margin-top:0">${x.art==='tag' ? 'Vom Jugendtag' : `${SICHTER} war ${REGION[x.r].wo}`}</h3>
    <p class="leise">${x.art==='tag' ? `${x.max===1?'Einen':`Bis zu ${x.max}`} kannst du aufnehmen, das kostet nichts. Nach einem einzigen Tag sind die Prognosen noch unsicher.` : `Die bisherigen Vereine verlangen eine Ausbildungsentschädigung. Prognosen aus der Ferne können danebenliegen.${x.r==='uebersee'?' Mit 18 brauchen die Jungs bis zur neuen Saison einen Profivertrag.':''}`} Sie warten ${fristText(x.frist)}.</p>
    <p class="${voll?"minus":"leise"}" style="margin-bottom:10px">U19: ${n} von ${BALANCE.jugend.platz} Plätzen belegt.${voll?' Verabschiede zuerst jemanden.':''}</p>
    ${x.ps.slice().sort((a,c)=>prognose(S,vereinVon(S,S.eigen),c).mitte-prognose(S,vereinVon(S,S.eigen),a).mitte).map(probeZeile).join('')}
    <button class="knopf" data-jnein="${i}" style="margin-top:10px">${x.art==='tag' && x.max<BALANCE.jugend.jugendtagMax ? 'Den übrigen absagen' : 'Allen absagen'}</button></div>`).join('');
}
function jugendtagKarte(){
  const v = vereinVon(S,S.eigen), j = jugendHier(), b = BALANCE.jugend.jugendtag, x = j.jtag, kopf = '<h3 style="margin-top:0">Jugendtag</h3>';
  if(x) return `<div class="karte">${kopf}<p><b>${jtTagText(x)}</b> ${JUGENDTAG[x.g].wo}. Das Training fällt an diesem Tag aus.</p><button class="knopf" data-jtweg="1">Absagen, Geld zurück</button></div>`;
  const tage = jugendtagTage(S,v), war = S.spieltag<=SPIELTAGE && jugendtagWar(S,v,S.spieltag);
  if(!tage.length) return `<div class="karte">${kopf}<p class="leise">${S.spieltag>SPIELTAGE ? 'Der nächste Jugendtag ist in der neuen Saison möglich.' : amSpieltag(S) ? 'Am Spieltag lässt sich nichts planen.' : war ? S.spieltag>SPIELTAGE/2 ? 'In dieser Saison ist kein weiterer möglich.' : 'Der nächste ist in der Rückrunde möglich.' : 'Gerade ist kein Tag frei.'}</p></div>`;
  const woche = t => { const l = tage.filter(d=>d.t===t); return l.length ? `<p class="leise">Vor dem ${t}. Spieltag</p><div class="tagwahl">${l.map(d=>`<button class="tagknopf" data-jttag="${d.t}|${d.tag}"><b>${wtagKurz(d.t, d.tag)}</b><span>${terminDatum(d.t, d.tag)}</span></button>`).join('')}</div>` : ''; };
  return `<div class="karte">${kopf}<p class="leise">Einmal je Halbserie. Kostet Geld und einen Trainingstag, höchstens ${BALANCE.jugend.jugendtagMax} Jungs kannst du aufnehmen.</p>
    <div class="liste">${Object.keys(JUGENDTAG).map(k=>`<button class="zeile jpreis ${jtGroesse===k?'an':''}" data-jtg="${k}" aria-pressed="${jtGroesse===k}"><span><b>${JUGENDTAG[k].name}</b><br><span class="info">${JUGENDTAG[k].text} ${b[k].jungs} Jungs zur Auswahl.</span></span><span class="st">${tsdT(b[k].kosten)}</span></button>`).join('')}</div>
    ${jtGroesse ? `<p style="margin-bottom:4px"><b>An welchem Tag?</b></p>${woche(S.spieltag)}${woche(S.spieltag+1)}` : ''}</div>`;
}
function sichterKarte(){
  const v = vereinVon(S,S.eigen), j = jugendHier(), b = BALANCE.jugend, x = j.reise, rest = reisenRest(S,v), kopf = `<h3 style="margin-top:0">Talentsichter ${SICHTER}</h3>`;
  if(x) return `<div class="karte">${kopf}<p>Unterwegs <b>${REGION[x.r].wo}</b>, zurück nach ${x.rest===1 ? 'diesem Spieltag' : `${x.rest} Spieltagen`}.</p></div>`;
  if(rest<=0) return `<div class="karte">${kopf}<p class="leise">Er hat für diese Saison genug Raststätten gesehen. Ab der neuen Saison fährt er wieder.</p></div>`;
  const namen = d => { const [a,c] = b.reise.namen[d]; return a===c ? `${a} Name` : `${a} bis ${c} Namen`; }, kosten = jrRegion ? reiseKosten(jrRegion, jrDauer) : 0;
  return `<div class="karte">${kopf}<p class="leise">Er fährt los und bringt Namen mit. ${rest===1 ? 'Noch eine Reise' : `Noch ${rest} Reisen`} in dieser Saison. Wer länger schaut, irrt sich seltener.</p>
    <div class="liste">${Object.keys(REGION).map(r=>`<button class="zeile jpreis ${jrRegion===r?'an':''}" data-jrr="${r}" aria-pressed="${jrRegion===r}"><span><b>${REGION[r].name}</b><br><span class="info">${REGION[r].text}</span></span><span class="st">${tsdT(b.region[r].kosten)}<small>je Spieltag</small></span></button>`).join('')}</div>
    ${jrRegion ? `<div class="jdauer">${REISEDAUER.map((t,d)=>`<button class="knopf ${jrDauer===d?'voll':''}" data-jrd="${d}" aria-pressed="${jrDauer===d}">${t}<small>${b.reise.dauer[d]} Spieltage<br>${namen(d)}</small></button>`).join('')}</div>
    <button class="knopf voll" data-jrlos="1" style="width:100%" ${kosten>freiesGeld(S)||amSpieltag(S)?'disabled':''}>Losschicken für ${tsdT(kosten)}</button>` : ''}</div>`;
}
const sichtungTeil = () => `<div class="teil"><h3>Talente finden</h3><span class="leise">zusätzlich zum neuen Jahrgang im Sommer</span></div><div class="jsuche">${jugendtagKarte()}${sichterKarte()}</div>`;
document.addEventListener('click', e=>{
  const b = e.target.closest('button'); if(!b || !S) return;
  const d = b.dataset, v = vereinVon(S,S.eigen), fertig = r => { speichern(); renderHalten(); if(r) melde(r); };
  if(d.jnimm){ fertig(probeAufnehmen(S, v, d.jnimm)); return; }
  if(d.jnein){ fertig(probeAbsagen(S, v, +d.jnein)); return; }
  if(d.jtg){ jtGroesse = jtGroesse===d.jtg ? null : d.jtg; renderHalten(); return; }
  if(d.jttag){ const [t, tag] = d.jttag.split('|').map(Number), r = jugendtagPlanen(S, v, jtGroesse, t, tag); if(!r) jtGroesse = null; fertig(r || `Jugendtag steht: ${jtTagText({t, tag}).replace(/\.$/, '')}.`); return; }
  if(d.jtweg){ fertig(jugendtagAbsagen(S, v)); return; }
  if(d.jrr){ jrRegion = jrRegion===d.jrr ? null : d.jrr; renderHalten(); return; }
  if(d.jrd){ jrDauer = +d.jrd; renderHalten(); return; }
  if(d.jrlos){ const r = sichterSchicken(S, v, jrRegion, jrDauer); if(jugendVon(S,v).reise) jrRegion = null; fertig(r); return; }
  if(d.jweg){ if(jWegFrage!==d.jweg){ jWegFrage = d.jweg; renderHalten(); return; } jWegFrage = null; fertig(jugendVerabschieden(S, v, d.jweg)); }
});
