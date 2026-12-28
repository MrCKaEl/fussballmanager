// ================= Karte „Belastung je Spieler“ im Wochenplan und die Auswahl im Spielerprofil =================
let belAuf = false; // Spielerliste aufgeklappt
const belSelect = p => { const fest = belFest(S,p);
  return `<select data-belwahl="${p.id}" aria-label="Belastung für ${esc(p.vorname)} ${esc(p.name)}">${[['', belRegel(S).auto ? 'Automatik' : 'Keine Vorgabe'], ...Object.entries(BELASTUNG)].map(([k,n])=>`<option value="${k}" ${k===fest?'selected':''}>${n}</option>`).join('')}</select>`; };
// Zeile im Profil eigener Spieler
const belProfil = p => p.verein!==S.eigen ? '' : `<div class="termin"><b>Belastung im Training</b><div class="reihe">${belSelect(p)}</div>${belRegel(S).auto && !belFest(S,p) ? `<p class="itstand">Zurzeit ${BELASTUNG[belastungVon(S,p)].toLowerCase()}, Frische ${Math.round(p.frische)}.</p>` : ''}</div>`;
function belastungKarte(){
  const R = belRegel(S), b = BALANCE.belastung, v = vereinVon(S,S.eigen), kader = spielerVon(S,S.eigen).filter(p=>!(p.verl>0)).sort((x,y)=>x.frische-y.frische);
  const n = m => kader.filter(p=>!istBetreut(S,p) && belastungVon(S,p)===m).length, mit = belElfAnteil(S), fest = kader.some(p=>belFest(S,p));
  const zeile = p => `<div class="zeile belzeile" data-sid="${p.id}">${posTafel(p.pos)}<span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}<br><span class="info">Frische ${Math.round(p.frische)}${istBetreut(S,p) ? ' · in der Einzelbetreuung' : ' · '+BELASTUNG[belastungVon(S,p)].toLowerCase()}</span></span>${belSelect(p)}</div>`;
  return `<div class="karte"><h3 style="margin-top:0">Belastung je Spieler</h3>
    <p>Voll trainieren ${n('voll')}, dosiert ${n('dosiert')}, geschont ${n('schonen')}.${mit<0.995 ? ` Vom Training am Vormittag kommen dadurch ${Math.round(mit*100)} % bei der Elf an.` : ''}</p>
    <button class="knopf ${R.auto?'voll':''}" data-akt="belAuto" aria-pressed="${R.auto}" style="width:100%">${R.auto?'✓ Müde automatisch schonen':'Müde automatisch schonen'}</button>
    ${R.auto ? `<div class="reihe" style="align-items:center;flex-wrap:nowrap;margin-top:8px"><label for="belMin" style="flex:1 1 auto">Dosiert unter Frische</label><select id="belMin" style="flex:0 0 110px">${b.grenzen.map(x=>`<option value="${x}" ${x===R.min?'selected':''}>${x}</option>`).join('')}</select></div>
    <p class="leise">Unter ${R.min-b.schonen} wird ein Spieler ganz geschont. Entschieden wird jeden Tag neu.</p>` : ''}
    <div class="reihe" style="margin-top:8px"><button class="knopf" data-akt="belListe" aria-expanded="${belAuf}" style="flex:1 1 160px">${belAuf?'Liste schließen':'Einzeln festlegen'}</button>${fest?'<button class="knopf" data-akt="belWeg" style="flex:1 1 160px">Vorgaben löschen</button>':''}</div>
    ${belAuf ? `<div class="liste" style="margin-top:8px">${kader.map(zeile).join('')}</div>` : ''}
    <p class="leise" style="margin-top:10px"><b>Dosiert:</b> halber Trainingseffekt, Einheiten mit Ball und Spezialtraining kosten keine Frische, Athletik nur halb so viel. <b>Geschont:</b> +1 Frische statt Training, dafür kein Fortschritt und keine Extraschichten. Belastende Zusatzeinheiten am Nachmittag oder Abend lassen beide aus. Erholung und freie Tage gelten für alle gleich.</p></div>`;
}
function belFertig(r){
  itBesetzen(S); speichern();
  if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
  if(!S.live) renderHalten();
  if(r) melde(r);
}
function belKlick(d){
  if(d.akt==='belListe'){ belAuf = !belAuf; renderHalten(); return true; }
  if(d.akt==='belWeg'){ spielerVon(S,S.eigen).forEach(p=>belSetzen(S,p,'')); belFertig('Alle einzelnen Vorgaben sind gelöscht.'); return true; }
  if(d.akt==='belAuto'){ const an = !belRegel(S).auto; trainingVon(S).bl = {...belRegel(S), auto:an}; belFertig(an ? 'Müde Spieler treten im Training jetzt von selbst kürzer.' : 'Alle ohne eigene Vorgabe trainieren wieder voll.'); return true; }
  return false;
}
function belWahl(t){
  if(t.id==='belMin'){ trainingVon(S).bl = {...belRegel(S), min:+t.value}; belFertig(); return true; }
  if(t.dataset.belwahl===undefined) return false;
  const p = S.spieler.find(x=>x.id===t.dataset.belwahl); if(p){ belSetzen(S, p, t.value); belFertig(`${p.vorname} ${p.name}: ${t.value ? BELASTUNG[t.value].toLowerCase() : 'keine eigene Vorgabe'}.`); }
  return true;
}
