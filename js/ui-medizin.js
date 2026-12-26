// ================= Training, Reiter „Medizin“: Verletzte, Reha, Rückkehrer, Einzelbetreuung =================
const medProzent = x => `${Math.round(x*100)} %`;
const zurueckText = p => { const t = S.spieltag+p.verl; return t>SPIELTAGE ? 'nächste Saison zurück' : `zurück etwa am ${t}. Spieltag`; };
const rehaText = n => n ? `fehlt ${n===1?"1 Spiel":n+" Spiele"}` : 'sofort dabei';
function betreuKnopf(p){
  const max = betreuPlaetze(S, S.eigen), hier = betreute(S, S.eigen), an = hier.includes(p);
  return !max || !an && hier.length>=max ? '' : `<button class="knopf ${an?'voll':''}" data-betreu="${p.id}" aria-pressed="${an}">${an?'✓ Einzelbetreuung':'Einzelbetreuung'}</button>`;
}
function verletzterKarte(p){
  const v = vereinVon(S,S.eigen), plan = p.vl && p.vl.r, zu = rehaGesperrt(S);
  return `<div class="karte mverl"><div class="zeile mitbild ohnepfeil" data-sid="${p.id}">${bildPos(p)}<span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}<br><b class="minus">${esc(diagnose(p))}</b><br><span class="info">${zurueckText(p)}</span></span><span class="st">${p.verl}<small>${p.verl===1?'Spiel':'Spiele'}</small></span></div>
    ${plan?'':'<p class="mfrage">Wie soll die Reha laufen? Ohne Entscheidung läuft sie normal.</p>'}
    <div class="reha">${Object.keys(REHA).map(k=>`<button class="${plan===k?'an':''}" data-reha="${p.id}|${k}" ${zu?'disabled':''} aria-pressed="${plan===k}"><b>${REHA[k]}</b><span>${rehaText(rehaRest(p,k))}</span><small>Rückfall ${medProzent(rueckfallRisiko(S,S.eigen,k))}</small></button>`).join('')}</div>
    ${betreuKnopf(p)?`<div class="reihe" style="margin-top:10px">${betreuKnopf(p)}</div>`:''}</div>`;
}
function medizinSeite(){
  const b = BALANCE.medizin, st = medStufe(S,S.eigen), kader = spielerVon(S,S.eigen), hier = betreute(S,S.eigen), max = betreuPlaetze(S,S.eigen);
  const verl = kader.filter(p=>p.verl>0).sort((x,y)=>(x.vl&&!x.vl.r?0:1)-(y.vl&&!y.vl.r?0:1) || y.staerke-x.staerke);
  const zurueck = kader.filter(p=>p.rf && !(p.verl>0)).sort((x,y)=>y.rf.r-x.rf.r);
  const muede = kader.filter(p=>!(p.verl>0) && !p.rf && (p.frische<b.muedeAb[0] || hier.includes(p))).sort((x,y)=>x.frische-y.frische);
  const zeile = (p, text) => `<div class="zeile mitbild ohnepfeil" data-sid="${p.id}">${bildPos(p)}<span>${spielerName(p)}<br><span class="info">Frische ${Math.round(p.frische)} · ${text}</span></span>${betreuKnopf(p)||'<span></span>'}</div>`;
  const faktor = p => { const f = verlRisiko(p); return f>1 ? `Verletzungsrisiko ${f.toLocaleString('de-DE',{maximumFractionDigits:1})}-fach` : 'Risiko normal'; };
  return `<div class="karte"><h3 style="margin-top:0">${st ? `${esc(STAB.medizin.namen[st-1])}, ${STAB.medizin.stufen[st-1]}` : 'Keine medizinische Abteilung'}</h3>
    ${st ? `<p>Einzelbetreuung: ${hier.length} von ${max} ${max===1?'Platz':'Plätzen'} vergeben${hier.length?` (${hier.map(pname).join(', ')})`:''}.</p>
      <p class="leise">Verletzte sind dort oft früher zurück. Müde Spieler erholen sich jeden Tag zusätzlich, trainieren aber nicht mit der Mannschaft.</p>`
      : '<p class="leise">Über die Reha entscheidest du auch so. Eigenes Personal beugt vor, senkt das Rückfallrisiko und betreut einzelne Spieler.</p>'}
    <div class="reihe">${st?`<button class="knopf ${S.stab.medAuto?'voll':''}" data-akt="medAuto" aria-pressed="${!!S.stab.medAuto}">${S.stab.medAuto?'✓ Entscheidet jede Woche selbst':'Jede Woche selbst entscheiden lassen'}</button>`:''}<button class="knopf" data-nav="stab">${st?'Personal':'Zum Personal'}</button></div></div>
  <h3>Verletzt</h3>${verl.length ? verl.map(verletzterKarte).join('') : '<div class="karte"><p>Niemand ist verletzt.</p></div>'}
  ${zurueck.length?`<h3>Gerade zurück</h3><div class="karte liste">${zurueck.map(p=>zeile(p, `<span class="${p.rf.r>=0.15?'minus':'U'}">Rückfall ${medProzent(p.rf.r)} je Spiel</span>, ${esc(p.rf.a)}`)).join('')}</div><p class="leise">Die Gefahr vergeht nach ${b.rueckfallSpiele} Spielen der Mannschaft, auch auf der Bank. Wer nur kurz spielt, riskiert weniger.</p>`:''}
  ${muede.length?`<h3>Müde Beine</h3><div class="karte liste">${muede.map(p=>zeile(p, `<span class="${verlRisiko(p)>=2?'minus':verlRisiko(p)>1?'U':''}">${faktor(p)}</span>`)).join('')}</div>`:''}`;
}
function medizinKlick(d){
  let r;
  if(d.reha){ const [pid, plan] = d.reha.split('|'), p = S.spieler.find(x=>x.id===pid); r = p && rehaWaehlen(S, p, plan); }
  else if(d.betreu){ const p = S.spieler.find(x=>x.id===d.betreu); r = p && betreuen(S, p); }
  else if(d.akt==='medAuto'){ S.stab.medAuto = !S.stab.medAuto; r = S.stab.medAuto ? 'Die Abteilung entscheidet ab Montag jede Woche selbst.' : 'Du entscheidest wieder selbst.'; }
  else return false;
  speichern(); renderHalten(); if(r) melde(r);
  return true;
}
