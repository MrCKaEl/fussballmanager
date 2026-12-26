// ================= Training, Reiter „Individuell“, und die Auswahl im Spielerprofil =================
const itWochen = n => n<=1 ? 'etwa eine Woche' : `etwa ${n} Wochen`;
// So viele Belastungstage hat der aktuelle Wochenplan
const itTage = () => trainingVon(S).plan.filter(itHarterTag).length;
function itDauer(p, a){
  const z = itZiel(p, a), t = itTage(); if(!z) return '';
  return t ? `noch ${itWochen(Math.ceil((z.soll-z.ist)/itSchritt(S,p,a)/t))}` : 'steht still, kein Belastungstag im Plan';
}
function itOptionen(p){
  const jetzt = p.it && p.it.v===S.eigen ? p.it.a : '', alle = itProgramme(p);
  const opt = a => `<option value="${a}" ${a===jetzt?'selected':''}>${a==='staerke' ? 'Stärke' : a.startsWith('sf') ? `${itName(a)} auf Stufe ${sfStufe(p,itTeil(a)[1])+1}` : `${POSITION[itTeil(a)[1]]} (${itTeil(a)[1]})`}${a==='staerke' ? '' : `, ${itDauer(p,a)}`}</option>`;
  const teil = (name, art) => { const x = alle.filter(a=>a.startsWith(art)); return x.length ? `<optgroup label="${name}">${x.map(opt).join('')}</optgroup>` : ''; };
  return `<option value="">Kein Individualtraining</option>${teil('Allgemein','staerke')}${teil('Fähigkeit','sf')}${teil('Neue Nebenposition','pos')}`;
}
const itWahl = p => `<select data-itwahl="${p.id}" aria-label="Individualtraining für ${esc(p.vorname)} ${esc(p.name)}" style="width:100%">${itOptionen(p)}</select>`;
function itStand(p){
  if(!itAktiv(S,p)) return '<span class="minus">Wartet, für ihn ist kein Platz frei.</span>';
  const pause = itPause(p), z = itZiel(p, p.it.a), n = p.it.n ? `${p.it.n} ${p.it.n===1?'Extraschicht':'Extraschichten'}` : 'Noch keine Extraschicht';
  if(pause) return `<span class="minus">Setzt aus: ${pause}.</span>`;
  if(!z) return p.alter>=30 ? `${n}. Bremst den Abbau im Alter.` : itAusgereizt(p) ? `<span class="minus">${n}. Er ist ausgereizt, hier bringt Stärke nichts mehr.</span>` : `${n}. Zahlt sich bei der nächsten Auf- und Abwertung aus.`;
  const x = Math.min(99, Math.floor(z.ist/z.soll*100));
  return `<span class="itbalken"><i style="width:${x}%"></i></span>${x} %, ${itDauer(p,p.it.a)}`;
}
// Zeile im Profil eigener Spieler
function itProfil(p){
  if(p.verein!==S.eigen) return '';
  const hat = p.it && p.it.v===S.eigen, voll = !hat && itListe(S).length>=itPlaetze(S);
  return `<div class="termin"><b>Individualtraining</b>${voll ? `Alle ${itPlaetze(S)} Plätze sind vergeben (${itListe(S).map(pname).join(', ')}).` : `${itWahl(p)}${hat?`<p class="itstand">${itStand(p)}</p>`:''}`}</div>`;
}
let itNeu = false; // Liste zum Hinzufügen aufgeklappt
function einzelnSeite(){
  const b = BALANCE.einzeln, liste = itListe(S), max = itPlaetze(S), frei = Math.max(0, max-liste.length), st = stabVon(S).training, t = itTage(), v = vereinVon(S,S.eigen), vor = frei ? itVorschlag(S) : [];
  const kosten = wirkungBis(b.frische, t);
  const karte = p => `<div class="karte"><div class="zeile mitbild ohnepfeil itkopf" data-sid="${p.id}">${bildPos(p)}<span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}<br><span class="info">${p.alter} J · ${esc(p.charakter)} · ${sterne(p)} · Frische ${Math.round(p.frische)}</span></span><span class="st">${sk(p.staerke)}</span></div>
    ${itWahl(p)}<p class="itstand">${itStand(p)}</p></div>`;
  const waehlbar = spielerVon(S,S.eigen).filter(p=>!liste.includes(p)).sort((x,y)=>ORD[x.pos]-ORD[y.pos] || y.staerke-x.staerke);
  return `<div class="karte"><h3 style="margin-top:0">${liste.length} von ${max} Plätzen vergeben</h3>
    <p>Extraschichten gibt es an Tagen mit Spielform, Athletik oder Spezialtraining, nach dem aktuellen Plan ${['gar nicht','einmal','zweimal','dreimal','viermal','fünfmal'][t]} in der Woche.${kosten ? ` Das kostet jeden dieser Spieler ${kosten} Frische pro Woche.` : ''}</p>
    <p class="leise">Unter Frische ${b.pauseUnter} setzt ein Spieler aus. Verletzungen kommen dabei etwas häufiger vor. ${st<3 ? `Mehr Plätze und schnellere Fortschritte bringt ${st?'ein besserer':'ein'} Trainingsassistent.` : ''}</p>
    ${st<3 ? '<div class="reihe"><button class="knopf" data-nav="stab">Personal</button></div>' : ''}</div>
  ${liste.map(karte).join('')}
  ${vor.length ? `<div class="karte"><h3 style="margin-top:0">Vorschlag von ${STAB.training.namen[st-1]}</h3>${vor.map(x=>`<p><b>${pname(x.p)}</b> (${x.p.pos}): ${itName(x.a)}, ${x.grund}.</p>`).join('')}<div class="reihe"><button class="knopf voll" data-akt="itVorschlag">Vorschlag übernehmen</button></div></div>` : ''}
  ${frei ? `<button class="knopf" data-akt="itNeu" aria-expanded="${itNeu}" style="width:100%;margin-bottom:12px">${itNeu?'Liste schließen':'Spieler hinzufügen'}</button>
  ${itNeu ? `<div class="karte liste">${waehlbar.map(p=>`<button class="zeile" data-itplus="${p.id}" style="grid-template-columns:40px minmax(0,1fr) auto">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · ${sterne(p)} · Frische ${Math.round(p.frische)}${p.verl>0?' · <span class="minus">verletzt</span>':''}</span></span><span class="st">${sk(p.staerke)}</span></button>`).join('')}</div>` : ''}` : ''}
  <div class="karte leise"><p><b>Stärke:</b> bessere Aussichten bei der nächsten Auf- und Abwertung, am meisten bei Spielern bis 24 Jahre. Ab 30 bremst es den Abbau.</p>
    <p><b>Fähigkeit:</b> bringt den Spieler eine Stufe weiter, unabhängig vom Spezialtraining der Mannschaft. Beides zählt zusammen.</p>
    <p><b>Nebenposition:</b> Danach spielt er dort fast ohne Verlust (−${Math.round(BALANCE.malusNeben*100)} %). Verwandte Positionen gehen schneller, jede weitere dauert länger. Begonnenes bleibt erhalten, wenn du zwischendurch wechselst.</p>
    <p>Ehrgeizige Spieler mögen Extraschichten, launische und Egoisten murren manchmal.</p></div>`;
}
function itFertig(r){
  speichern();
  if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
  if(!S.live) renderHalten();
  if(r) melde(r);
}
function einzelnKlick(d){
  if(d.akt==='itNeu'){ itNeu = !itNeu; renderHalten(); return true; }
  if(d.akt==='itVorschlag'){ const v = itVorschlag(S); v.forEach(x=>itSetzen(S, x.p, x.a)); itFertig('Vorschlag übernommen.'); return true; }
  if(d.itplus){ const p = S.spieler.find(x=>x.id===d.itplus); itNeu = false;
    itFertig(p && (itSetzen(S, p, itAusgereizt(p) ? itProgramme(p)[1] || 'staerke' : 'staerke') + ' Den Schwerpunkt kannst du ändern.')); return true; }
  return false;
}
function einzelnWahl(t){
  if(!t.dataset.itwahl) return false;
  const p = S.spieler.find(x=>x.id===t.dataset.itwahl); if(p) itFertig(itSetzen(S, p, t.value));
  return true;
}
