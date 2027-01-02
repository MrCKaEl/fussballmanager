// ================= Trainerprofil: Seite mit Ruf, Schwerpunkten und Fortbildung, Rangliste der Trainer, Ansprache zur Halbzeit =================
// Ablauf und Wirkung stehen in js/coach.js. Abgeschaltet bleibt nur der Schalter sichtbar.
let wgOffen = '', wgWo = 'liga', wgFrage = '';
const wgZahl = d => (d>0 ? '+' : d<0 ? '−' : '') + Math.abs(d).toLocaleString('de-DE');
const wgStufe = w => BALANCE.coach.stufen.filter(ab=>w>=ab).length;
const wgKurz = t => coachAn(S) && t.sp ? `Ruf ${Math.round(t.ruf)} · stark bei ${SCHWERPUNKT[coachBeste(t.sp)[0]].was}` : '';
// Platz in der Rangliste: [Liga, alle Trainer, Zahl aller]
function wgRang(){
  const l = coachListe(S), ich = l.findIndex(x=>x.mensch && x.vid===S.eigen), k = ligaKey(S);
  return {l, liga:l.filter(x=>x.liga===k), platz:ich+1, platzLiga:l.slice(0,ich+1).filter(x=>x.liga===k).length};
}
function wgZeile(x, platz){
  const ich = x.mensch && x.vid===S.eigen, v = x.vid && vereinVon(S, x.vid);
  return `<div class="wgzeile ${ich ? 'ich' : ''}"><b>${platz}.</b>${v ? wp(x.vid) : '<span></span>'}<span><b>${ich && !mehrere(S) ? 'Du' : esc(x.name)}</b><br><span class="info">${v ? esc(v.name) : 'ohne Verein'} · ${x.mensch && x.sp[coachBeste(x.sp)[0]]<BALANCE.coach.stufen[0] ? 'noch ohne Schwerpunkt' : SCHWERPUNKT[coachBeste(x.sp)[0]].name}</span></span><span class="st">${Math.round(x.ruf)}</span></div>`;
}
const wgSchalter = () => `<div class="karte"><h3 style="margin-top:0">Trainerprofil ein- und ausschalten</h3>
  <button class="knopf ${coachAn(S) ? 'voll' : ''}" data-wg="schalter" aria-pressed="${coachAn(S)}">${coachAn(S) ? '✓ Trainerprofil ist an' : 'Trainerprofil einschalten'}</button>
  <p class="leise">${coachAn(S) ? 'Ausgeschaltet wirkt nichts davon, weder bei dir noch bei den anderen Trainern.' : 'Zurzeit wirkt nichts davon, weder bei dir noch bei den anderen Trainern.'} Ruf und Schwerpunkte laufen im Hintergrund weiter, du kannst also jederzeit hin und her schalten.${mehrere(S) ? ' Der Schalter gilt für alle Manager.' : ''}</p></div>`;
// Für Büro und Vorstand
const wgKnopf = () => coachAn(S) ? `<button class="knopf wgknopf" data-nav="trainerprofil">${symbol('leute')}<span>Dein Trainerprofil</span><b>Ruf ${Math.round(coachVon(S).ruf)}</b></button>` : '';

function wgKursTeil(){
  if(!kursOffen(S)) return ''; const c = coachVon(S);
  return `<div class="karte warn"><h3 style="margin-top:0">Fortbildung im Sommer</h3><p>Eine je Saison, bezahlt vom Verein. Sie bringt ${BALANCE.coach.kurs} Punkte in einem Schwerpunkt. ${c.kurs===undefined ? 'Die erste holst du jetzt nach.' : 'Anmelden kannst du dich bis zum ersten Spieltag.'}</p>
    <div class="liste">${SPKEYS.map(k=>{ const s = SCHWERPUNKT[k]; return `<button class="zeile wgkurs" data-wg="kurs" data-wgk="${k}"><span><b>${s.kurs[0]}</b><br><span class="info">${s.kurs[1]}</span></span><span class="st">${wgFrage===k ? 'Anmelden?' : s.was}<small>${Math.round(c.sp[k])} → ${Math.round(Math.min(100, c.sp[k]+BALANCE.coach.kurs))}</small></span></button>`; }).join('')}</div></div>`;
}
function wgSchwerpunkt(k){
  const c = coachVon(S), s = SCHWERPUNKT[k], w = c.sp[k], n = wgStufe(w), ab = BALANCE.coach.stufen;
  return `<details class="wgsp" data-wgsp="${k}" ${wgOffen===k ? 'open' : ''}><summary><span class="wgkopf"><b class="wgname">${s.name}</b><span class="info">${n ? `Stufe ${n} von 3` : 'noch keine Stufe'}</span><b class="wgwert">${Math.floor(w)}</b></span>
      <span class="wgbalken"><i style="width:${w}%"></i>${ab.map(x=>`<em style="left:${x}%" class="${w>=x ? 'da' : ''}"></em>`).join('')}</span>
      <span class="info">${n<3 ? `Ab ${ab[n]}: ${s.stufen[n]}` : 'Alle drei Stufen erreicht'}</span></summary>
    ${s.stufen.map((t,i)=>`<div class="zielzeile"><span class="haken ${i<n ? 'plus' : ''}" aria-label="${i<n ? 'erreicht' : 'offen'}">${i<n ? '✓' : '○'}</span><span>${t}<br><span class="info">ab ${ab[i]}</span></span></div>`).join('')}
    <p class="leise"><b>Wächst durch:</b> ${s.durch}</p></details>`;
}
function trainerprofilSeite(){
  if(!coachAn(S)) return `<h2>Trainerprofil</h2>${wgSchalter()}`;
  const c = coachVon(S), r = wgRang(), d = Math.round((c.ruf-c.auf)*10)/10, um = begrenzt(r.platzLiga-3, 0, Math.max(0, r.liga.length-5)), alt = c.verlauf.slice(-5);
  const bilder = coachBeste(c.sp), haupt = c.sp[bilder[0]]>=BALANCE.coach.stufen[0] ? SCHWERPUNKT[bilder[0]].name : '';
  return `<div class="tafel"><div class="reihe" style="justify-content:space-between;align-items:flex-end"><div><p class="leise" style="margin:0">Dein Ruf als Trainer</p><p class="zahl" style="margin:0">${Math.round(c.ruf)}<small style="font-size:20px"> von 100</small></p></div><div style="text-align:right"><b>${rufName(c.ruf)}</b>${haupt ? `<br><span class="leise">${haupt}</span>` : ''}</div></div>
      <div class="balken" style="height:12px;margin-top:10px"><i style="width:${c.ruf}%"></i></div>
      <p style="margin-bottom:0">Platz ${r.platzLiga} von ${r.liga.length} in der Liga, Platz ${r.platz} von ${r.l.length} insgesamt.${d ? ` Seit Saisonbeginn ${wgZahl(d)}.` : ''}</p></div>
  ${wgKursTeil()}
  <div class="karte"><h3 style="margin-top:0">Deine Schwerpunkte</h3><p class="leise">Sie wachsen durch das, was du tust. Über den Sommer geht ein wenig verloren, wenn du nichts dafür tust.</p>${SPKEYS.map(wgSchwerpunkt).join('')}</div>
  <div class="karte"><h3 style="margin-top:0">Trainer der Liga</h3>${r.liga.slice(um, um+5).map((x,i)=>wgZeile(x, um+i+1)).join('')}<button class="knopf" data-wg="liste" style="margin-top:10px">Ganze Rangliste</button></div>
  <div class="karte"><h3 style="margin-top:0">Was deinen Ruf bewegt</h3>${c.log.length ? c.log.slice(-5).reverse().map(([s,,x,g])=>`<div class="reihe zlog"><span><span class="leise">${saisonText(s)}</span> ${esc(g)}</span><b class="${x<0 ? 'minus' : 'plus'}">${wgZahl(x)}</b></div>`).join('') : ''}
    <p class="leise">Jedes Ligaspiel zählt gegen das, was dein Kader erwarten lässt: Ein Punkt beim Favoriten bringt mehr als ein Heimsieg gegen den Letzten. Am Saisonende kommen Tabellenplatz und Titel dazu. Ein guter Ruf bringt Angebote größerer Vereine.</p>
    ${alt.length ? `<p class="leise">Bisher: ${alt.map(([s,x])=>`${saisonText(s)} ${Math.round(x)}`).join(' · ')}</p>` : ''}</div>
  ${wgSchalter()}`;
}
// Statistik, Reiter „Trainer“
function wgListe(){
  const r = wgRang(), l = wgWo==='liga' ? r.liga : r.l, max = 25, ich = l.findIndex(x=>x.mensch && x.vid===S.eigen), knopf = (k,t) => `<button class="knopf ${wgWo===k ? 'voll' : ''}" data-wg="wo" data-wgk="${k}">${t}</button>`;
  return `<div class="reihe" style="margin-bottom:10px">${knopf('liga', 'Diese Liga')}${knopf('alle', 'Alle Ligen')}</div>
  <div class="karte">${l.slice(0,max).map((x,i)=>wgZeile(x, i+1)).join('')}${ich>=max ? `<p class="mitte leise">…</p>${l.slice(Math.max(max, ich-1), ich+2).map(x=>wgZeile(x, l.indexOf(x)+1)).join('')}` : ''}</div>
  <p class="leise">Sortiert nach Ruf. Er steigt, wenn ein Trainer mehr holt, als sein Kader erwarten lässt.</p><button class="knopf" data-nav="trainerprofil">Dein Trainerprofil</button>`;
}
// Bei den Angeboten: wen der Verein sucht und ob das passt
function wgSucht(vid){
  if(!coachAn(S)) return ''; const k = vereinSucht(S, vid), ja = coachPasst(S, k);
  return `<br><span class="info">Sucht einen ${SCHWERPUNKT[k].name}. ${ja ? '<b class="plus">Das passt zu dir.</b>' : 'Nehmen würden sie dich trotzdem.'}</span>`;
}
const wgAufgabe = () => [kursOffen(S), 'leute', 'Fortbildung aussuchen', 'data-nav="trainerprofil"', coachVon(S).kurs===undefined ? undefined : 1];
const wgRede = () => !uhr && redeMoeglich(S) ? '<button class="knopf voll" data-wg="rede">Ansprache halten</button>' : '';
function wgKlick(d){
  if(!d.wg) return false; let text = '';
  if(d.wg==='liste'){ statTab = 'trainer'; wgWo = 'liga'; zeige('statistik'); return true; }
  if(d.wg==='wo'){ wgWo = d.wgk; renderHalten(); return true; }
  if(d.wg==='kurs'){ if(wgFrage!==d.wgk){ wgFrage = d.wgk; renderHalten(); return true; } text = kursWaehlen(S, d.wgk); wgFrage = ''; }
  if(d.wg==='schalter'){ if(S.coachAus) delete S.coachAus; else S.coachAus = true; text = coachAn(S) ? 'Trainerprofil eingeschaltet.' : 'Trainerprofil ausgeschaltet.'; }
  if(d.wg==='rede') text = redeHalten(S) ? 'Die Ansprache sitzt. Selbst der Zeugwart steht gerade.' : 'Dafür ist es jetzt zu spät.';
  speichern(); renderHalten(); melde(text); return true;
}
document.addEventListener('toggle', e=>{ const k = e.target.dataset && e.target.dataset.wgsp; if(k){ if(e.target.open) wgOffen = k; else if(wgOffen===k) wgOffen = ''; } }, true);
