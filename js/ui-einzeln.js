// ================= Training, Reiter „Individuell“, und die Auswahl im Spielerprofil =================
const itWochen = n => n<=1 ? 'etwa eine Woche' : `etwa ${n} Wochen`;
// So viele Belastungstage hat der aktuelle Wochenplan
const itTage = () => trainingVon(S).plan.filter(itHarterTag).length;
function itDauer(p, a){
  const z = itZiel(p, a), t = itTage(); if(!z) return '';
  return t ? `noch ${itWochen(Math.ceil((z.soll-z.ist)/itSchritt(S,p,a)/t))}` : 'steht still, kein Belastungstag im Plan';
}
function itOptionen(p){
  const jetzt = p.it && p.it.v===S.eigen ? p.it.a : '', auto = jetzt && p.it.auto, alle = itProgramme(p);
  const opt = a => `<option value="${a}" ${a===jetzt && !auto?'selected':''}>${a==='staerke' ? 'Stärke' : a.startsWith('sf') ? `${itName(a)} auf Stufe ${sfStufe(p,itTeil(a)[1])+1}` : `${POSITION[itTeil(a)[1]]} (${itTeil(a)[1]})`}${a==='staerke' ? '' : `, ${itDauer(p,a)}`}</option>`;
  const teil = (name, art) => { const x = alle.filter(a=>a.startsWith(art)); return x.length ? `<optgroup label="${name}">${x.map(opt).join('')}</optgroup>` : ''; };
  return `<option value="">${auto ? `Automatisch: ${itName(jetzt)}` : 'Kein Individualtraining'}</option>${teil('Allgemein','staerke')}${teil('Fähigkeit','sf')}${teil('Neue Nebenposition','pos')}`;
}
const itWahl = p => `<select data-itwahl="${p.id}" aria-label="Individualtraining für ${esc(p.vorname)} ${esc(p.name)}" style="width:100%">${itOptionen(p)}</select>`;
function itStand(p){
  if(!itAktiv(S,p)) return '<span class="minus">Wartet, für ihn ist kein Platz frei.</span>';
  const pause = itPause(S,p), z = itZiel(p, p.it.a), n = p.it.n ? `${p.it.n} ${p.it.n===1?'Extraschicht':'Extraschichten'}` : 'Noch keine Extraschicht';
  if(pause) return `<span class="minus">Setzt aus: ${pause}.</span>`;
  if(!z) return p.alter>=30 ? `${n}. Bremst den Abbau im Alter.` : itAusgereizt(p) ? `<span class="minus">${n}. Er ist ausgereizt, hier bringt Stärke nichts mehr.</span>` : tpSatt(p) ? `${n}. Er hat in dieser Halbserie schon viel trainiert, weitere Schichten in Stärke bringen nur noch wenig.` : `${n}. Zahlt sich bei der nächsten Auf- und Abwertung aus.`;
  const x = Math.min(99, Math.floor(z.ist/z.soll*100));
  return `<span class="itbalken"><i style="width:${x}%"></i></span>${x} %, ${itDauer(p,p.it.a)}`;
}
// Zeile im Profil eigener Spieler
function itProfil(p){
  if(p.verein!==S.eigen) return '';
  const hat = p.it && p.it.v===S.eigen, voll = !(hat && !p.it.auto) && itFeste(S).length>=itPlaetze(S);
  return `<div class="termin"><b>Individualtraining</b>${voll ? `Alle ${itPlaetze(S)} Plätze sind dauerhaft vergeben (${itFeste(S).map(pname).join(', ')}).` : `${itWahl(p)}${hat?`<p class="itstand">${itStand(p)}</p>`:''}`}</div>`;
}
let itNeu = false; // Liste zum Hinzufügen aufgeklappt
function einzelnSeite(){
  const b = BALANCE.einzeln, R = itRegel(S), feste = itFeste(S), autos = itAutos(S), liste = [...feste, ...autos], max = itPlaetze(S), frei = Math.max(0, max-feste.length), st = stabVon(S).training, t = itTage(), v = vereinVon(S,S.eigen), vor = frei && !R.auto ? itVorschlag(S) : [];
  const kosten = wirkungBis(b.frische, t);
  const karte = p => `<div class="karte"><div class="zeile mitbild ohnepfeil itkopf" data-sid="${p.id}">${bildPos(p)}<span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}<br><span class="info">${p.alter} J · ${esc(p.charakter)} · ${sterne(p)} · Frische ${Math.round(p.frische)}</span></span><span class="st">${sk(p.staerke)}</span></div>
    ${p.it.auto ? `<p style="margin:0"><b>${itName(p.it.a)}</b></p>` : itWahl(p)}<p class="itstand">${itStand(p)}</p>${p.it.auto && frei ? `<div class="reihe"><button class="knopf" data-itfest="${p.id}">Dauerhaft behalten</button></div>` : ''}</div>`;
  const waehlbar = spielerVon(S,S.eigen).filter(p=>!feste.includes(p)).sort((x,y)=>ORD[x.pos]-ORD[y.pos] || y.staerke-x.staerke);
  return `<div class="karte"><h3 style="margin-top:0">${Math.min(max, liste.filter(p=>!itPause(S,p)).length)} von ${max} Plätzen belegt</h3>
    <p>Extraschichten gibt es an Belastungstagen, also wenn vormittags Athletik, Spezialtraining oder etwas mit Ball ansteht. Zusatzeinheiten ändern daran nichts. Nach dem aktuellen Plan sind das ${['gar keine','eine','zwei','drei','vier','fünf'][t]} in der Woche.${kosten ? ` Das kostet jeden dieser Spieler ${kosten} Frische pro Woche.` : ''}</p>
    <p class="leise">Verletzungen kommen dabei etwas häufiger vor. ${st<3 ? `Mehr Plätze und schnellere Fortschritte bringt ${st?'ein besserer':'ein'} Trainingsassistent.` : ''}</p>
    ${st<3 ? '<div class="reihe"><button class="knopf" data-nav="stab">Personal</button></div>' : ''}</div>
  <div class="karte"><h3 style="margin-top:0">Freie Plätze</h3>
    <button class="knopf ${R.auto?'voll':''}" data-akt="itAuto" aria-pressed="${R.auto}" style="width:100%">${R.auto?'✓ Automatisch besetzen':'Automatisch besetzen'}</button>
    <p class="leise" style="margin-top:8px">${R.auto ? (t ? 'Montags werden die Spieler passend zum Wochenplan neu gezogen: bei Athletik für Stärke, bei Spezialtraining für die Fähigkeit der Woche, bei Einheiten mit Ball für Umschulungen und Fähigkeiten, die zur Taktik passen. Fällt jemand aus, rückt ein anderer nach.' : 'Der Wochenplan enthält keinen Belastungstag, deshalb wird niemand gezogen.') : 'Dann wählt das Trainerteam die Spieler passend zum Schwerpunkt der Trainingswoche. Wen du selbst einträgst, der bleibt dauerhaft dabei.'}</p>
    <div class="reihe" style="align-items:center;flex-wrap:nowrap"><label for="itMin" style="flex:1 1 auto">Mindestfrische</label><select id="itMin" style="flex:0 0 110px">${b.grenzen.map(x=>`<option value="${x}" ${x===R.min?'selected':''}>${x}</option>`).join('')}</select></div>
    <p class="leise" style="margin-bottom:0">Gilt für alle. Wer darunter liegt, wird nicht gezogen, und dauerhaft gesetzte Spieler setzen aus, bis sie wieder frisch genug sind.</p></div>
  ${feste.length ? `<h3>Dauerhaft dabei</h3>${feste.map(karte).join('')}` : ''}
  ${autos.length ? `<h3>${wocheLaeuft(S) ? 'Diese Woche gezogen' : 'Nach jetzigem Stand gezogen'}</h3>${autos.map(karte).join('')}` : ''}
  ${vor.length ? `<div class="karte"><h3 style="margin-top:0">Vorschlag von ${STAB.training.namen[st-1]}</h3>${vor.map(x=>`<p><b>${pname(x.p)}</b> (${x.p.pos}): ${itName(x.a)}, ${x.grund}.</p>`).join('')}<div class="reihe"><button class="knopf voll" data-akt="itVorschlag">Vorschlag übernehmen</button></div></div>` : ''}
  ${frei ? `<button class="knopf" data-akt="itNeu" aria-expanded="${itNeu}" style="width:100%;margin-bottom:12px">${itNeu?'Liste schließen':'Spieler dauerhaft eintragen'}</button>
  ${itNeu ? `<div class="karte liste">${waehlbar.map(p=>`<button class="zeile" data-itplus="${p.id}" style="grid-template-columns:40px minmax(0,1fr) auto">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · ${sterne(p)} · Frische ${Math.round(p.frische)}${p.verl>0?' · <span class="minus">verletzt</span>':''}</span></span><span class="st">${sk(p.staerke)}</span></button>`).join('')}</div>` : ''}` : ''}
  <div class="karte leise"><p><b>Stärke:</b> bessere Aussichten bei der nächsten Auf- und Abwertung, am meisten bei Spielern bis 24 Jahre. Ab 30 bremst es den Abbau. Wer in einer Halbserie schon sehr viel trainiert hat, gewinnt durch weitere Schichten nur noch wenig.</p>
    <p><b>Fähigkeit:</b> bringt den Spieler eine Stufe weiter, unabhängig vom Spezialtraining der Mannschaft. Beides zählt zusammen.</p>
    <p><b>Nebenposition:</b> Danach spielt er dort fast ohne Verlust (−${Math.round(BALANCE.malusNeben*100)} %). Verwandte Positionen gehen schneller, jede weitere dauert länger. Begonnenes bleibt erhalten, wenn du zwischendurch wechselst.</p>
    <p>Ehrgeizige Spieler mögen Extraschichten, launische und Egoisten murren manchmal.</p></div>`;
}
function itFertig(r){
  itBesetzen(S); speichern();
  if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
  if(!S.live) renderHalten();
  if(r) melde(r);
}
function einzelnKlick(d){
  if(d.akt==='itNeu'){ itNeu = !itNeu; renderHalten(); return true; }
  if(d.akt==='itVorschlag'){ const v = itVorschlag(S); v.forEach(x=>itSetzen(S, x.p, x.a)); itFertig('Vorschlag übernommen.'); return true; }
  if(d.akt==='itAuto'){ const an = !itRegel(S).auto; trainingVon(S).it = {...itRegel(S), auto:an}; itBesetzen(S, true); itFertig(an ? 'Freie Plätze werden jetzt automatisch besetzt.' : 'Du besetzt die Plätze wieder selbst.'); return true; }
  if(d.itfest){ const p = S.spieler.find(x=>x.id===d.itfest); if(p && p.it) itFertig(itSetzen(S, p, p.it.a) && `${p.vorname} ${p.name} bleibt dauerhaft dabei.`); return true; }
  if(d.itplus){ const p = S.spieler.find(x=>x.id===d.itplus); itNeu = false;
    itFertig(p && (itSetzen(S, p, itAusgereizt(p) ? itProgramme(p)[1] || 'staerke' : 'staerke') + ' Den Schwerpunkt kannst du ändern.')); return true; }
  return false;
}
function einzelnWahl(t){
  if(t.id==='itMin'){ trainingVon(S).it = {...itRegel(S), min:+t.value}; itFertig(`Mindestfrische jetzt ${t.value}.`); return true; }
  if(!t.dataset.itwahl) return false;
  const p = S.spieler.find(x=>x.id===t.dataset.itwahl); if(p && (t.value || !(p.it && p.it.auto))) itFertig(itSetzen(S, p, t.value));
  return true;
}
