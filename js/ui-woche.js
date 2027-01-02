// ================= Trainingswoche: läuft Tag für Tag ab, Pause jederzeit =================
const WOCHENTAG = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'], TEMPO_NAME = {ruhig:'Ruhig', normal:'Normal', schnell:'Schnell'};
let wochenUhr = null, wSicht = null, wTempo = 'normal'; // wSicht: so viele Ereignisse des letzten Tages sind schon zu sehen, null heißt alle
try{ const x = localStorage.getItem('fm_wochentempo'); if(TEMPO_NAME[x]) wTempo = x; }catch(e){}
// Symbol je Art von Ereignis und, wo es etwas zu tun gibt, ein Knopf (hält die Woche an und führt hin)
const EREIGNIS = {
  post:{s:'post', k:()=>fanpostKarte() ? '<button class="knopf" data-fanpostauf="1">Lesen</button>' : ''},
  gespraech:{s:'leute', k:e=>terminHeuteFrei(S) ? `<button class="knopf" data-wgespr="${e.pid}">Reden</button>` : ''},
  verletzt:{s:'verletzt', k:e=>medOffen(S).some(p=>p.id===e.pid) ? '<button class="knopf" data-nav="medizin">Reha</button>' : vereinVon(S,S.eigen).elf.includes(e.pid) ? '<button class="knopf" data-nav="elf">Umstellen</button>' : ''},
  medizin:{s:'verletzt'}, kabine:{s:'leute', k:()=>'<button class="knopf" data-nav="kabine">Kabine</button>'},
  markt:{s:'markt', k:()=>'<button class="knopf" data-nav="markt">Zum Markt</button>'},
  jugend:{s:'jugend', k:()=>probeOffen(jugendHier()) ? '<button class="knopf" data-nav="jugend">Ansehen</button>' : ''},
  termin:{s:'leute'}, krank:{s:'verletzt'}, stadion:{s:'stadion'}, plus:{s:'bericht'}, minus:{s:'training'}, stab:{s:'stab'}, fans:{s:'fans'}, notiz:{s:'tasse'}, vorfall:{s:'blitz'},
  privat:{s:'sofa', k:()=>`<button class="knopf" data-nav="privat">${heimFall() ? 'Entscheiden' : 'Zuhause'}</button>`},
  presseruf:{s:'zeitung', k:()=>presseAnfrage(S) ? '<button class="knopf" data-nav="presse">Hingehen</button>' : ''}};

function wochenStartKnopf(){
  const f = terminFaellig(S);
  if(f) return `<button class="gross" data-nav="woche">Zum Gespräch: ${pname(spielerMap(S)[f.pid])}</button>`;
  if(vorfallOffen(S)) return `<button class="gross" data-nav="woche">Entscheiden: ${esc(VORFALL[vorfallOffen(S).k].titel)}</button>`;
  return `<button class="gross" data-akt="woche">${wocheLaeuft(S) ? `Trainingswoche fortsetzen (${wtagName(S.spieltag, S.woche.tage.length)})` : 'Trainingswoche starten'}</button>`;
}
// Wer die Woche für etwas anderes angehalten hat, kommt von jeder Seite direkt zurück
function wochenRueckweg(){
  return ansicht==='woche' || ansicht==='buero' || !(terminFaellig(S) || vorfallOffen(S) || wocheLaeuft(S) && !pokalHalt(S)) || S.live ? '' : `<button class="knopf voll" data-nav="woche" style="width:100%;margin-bottom:12px">‹ Zurück zur Trainingswoche</button>`;
}
// Wo die Woche gerade steht: −1 noch nicht begonnen, 0 bis 4 der letzte gelaufene Trainingstag, 2 auch der Pokalabend, 5 Spieltag
function wochenStelle(){
  const wartet = wochenUhr || terminFaellig(S) || vorfallOffen(S), halt = pokalHalt(S) && !wartet, fertig = wocheFertig(S) && !wartet;
  return {halt, fertig, i:halt ? 2 : fertig ? 5 : wocheDa(S) && S.woche.tage ? S.woche.tage.length-1 : wocheDa(S) ? 5 : -1};
}
function wochenKopf(){
  const tage = wocheDa(S) ? S.woche.tage||[] : [], {halt, fertig, i} = wochenStelle(), d = tagDatum(S,S.spieltag,i), x = tage[i], wMehr = mehrJetzt(S), mitTermin = new Set(termineOffen(S).filter(y=>y.t===S.spieltag).map(y=>y.tag));
  return `<p class="leise mitte">Woche vor dem ${S.spieltag}. Spieltag</p><h2 class="mitte" style="margin:4px 0 0">${wtagName(S.spieltag, i)}, ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}</h2>
    <p class="mitte" style="margin:4px 0 0">${halt ? (istEuro((dranIn(S)||{}).w) ? 'Europapokalabend' : 'Pokalabend')+'. Das Training geht am Donnerstag weiter' : fertig ? 'Die Trainingswoche ist gelaufen' : x ? einheitenName(x.e, x.mehr) : terminFaellig(S) ? 'Trainingsfrei' : 'Gleich geht es los'}</p>
    <div class="wlauf">${planJetzt(S).map((e,k)=>`<span class="${k===i?'an':k<i?'vorbei':''}"><b>${wtagKurz(S.spieltag, k)}${mitTermin.has(k)?'<em title="Gespräch"></em>':''}</b><i>${EINHEIT[tage[k] ? tage[k].e : e]}${wMehr[k].length?`<small>+${wMehr[k].length}</small>`:''}</i></span>`).join('')}<span class="${fertig?'an':''}"><b>${wtagKurz(S.spieltag, 5)}</b><i>Spiel</i></span></div>${vorverkaufZeile()}`;
}
function wochenLog(){ // neuester Tag oben, damit er auf dem Handy ohne Scrollen zu sehen ist
  const tage = wocheDa(S) ? S.woche.tage||[] : [];
  return tage.map((x,i)=>{
    const ev = i===tage.length-1 && wSicht!==null ? x.ev.slice(0,wSicht) : x.ev, vor = i ? x.fr-tage[i-1].fr : 0;
    return `<div class="karte wtag"><div class="reihe" style="justify-content:space-between"><b>${wtagName(S.spieltag, i)}: ${einheitenName(x.e, x.mehr)}</b><span class="leise">Frische der Elf ${x.fr}${vor?` (${vz(vor)})`:''}</span></div><p class="leise">${esc(x.text)}</p>
      ${ev.map(e=>{ const E = EREIGNIS[e.typ], k = E.k ? E.k(e) : ''; return `<div class="wereignis ${e.typ==='notiz'?'rand':''}">${symbol(E.s)}<span>${esc(e.text)}</span>${wocheDa(S)?k:''}</div>`; }).join('')}</div>`; }).reverse().join('');
}
function wochenSeite(){
  const f = !wochenUhr && terminFaellig(S);
  if(pauseJetzt(S)) return f || gespraechErgebnis() ? pausenGespraech(f) : buero();
  if(wocheDa(S) && !S.woche.tage && !f) return buero();
  trainingVon(S);
  if(f) return `<div class="tafel">${wochenKopf()}</div>${gespraechSeite(f)}${wochenLog()}`;
  if(!wochenUhr && vorfallOffen(S)) return `<div class="tafel">${wochenKopf()}</div>${vorfallKarte()}${wochenLog()}`;
  if(wocheBereit(S) && !wochenUhr) return `<div class="tafel">${wochenKopf()}</div>${gespraechErgebnis()}${vorfallErgebnis()}
    <div class="karte">${ausfallTeil()}</div>${letzteChance()}<div style="margin-bottom:12px">${spielKnoepfe()}</div>${wochenLog()}`;
  const n = terminNaechster(S);
  return `<div class="leiste"><div class="tafel"><div id="wKopf">${wochenKopf()}</div>
    <div class="reihe" style="margin-top:10px"><button class="knopf voll" data-akt="${wochenUhr?'wochePause':'woche'}" style="flex:1 1 110px">${wochenUhr?'Pause':'Weiter'}</button>
      ${!wochenUhr?'<button class="knopf" data-akt="wocheRest" style="flex:1 1 110px">'+(n?'Bis zum Gespräch':pokalDran(S)?'Bis zum Pokalspiel':`Bis ${wtagName(S.spieltag, 5)}`)+'</button>':`<select id="wTempoWahl" aria-label="Tempo">${Object.keys(TEMPO_NAME).map(k=>`<option value="${k}" ${k===wTempo?'selected':''}>${TEMPO_NAME[k]}</option>`).join('')}</select>`}</div></div></div>
  ${wochenUhr?'':`${gespraechErgebnis()}${vorfallErgebnis()}<div class="karte"><p>${wocheDa(S)?'Die Woche ist angehalten. ':''}Was noch kommt, kannst du umplanen.${n?` Nächster Termin: ${terminText(n)}, ${esc(terminName(S, n))}.`:''}</p><div class="reihe"><button class="knopf" data-nav="training">Training und Gespräche</button><button class="knopf" data-nav="elf">Aufstellung</button><button class="knopf" data-nav="fans">Fanarbeit</button></div></div>`}
  <div id="wLog">${wochenLog()}</div>`;
}

// Uhr: ein Schritt zeigt entweder den nächsten Tag oder das nächste Ereignis des laufenden Tages
function wochenUhrStop(){ clearTimeout(wochenUhr); wochenUhr = null; wSicht = null; }
function wochenPause(){ if(!wochenUhr) return; wochenUhrStop(); renderHalten(); }
function wochenUhrStart(){
  if(wochenUhr || wocheBereit(S) || terminFaellig(S) || vorfallOffen(S)) return;
  wochenUhr = setTimeout(wochenSchritt, 500); render(); window.scrollTo(0,0);
}
function wochenSchritt(){
  const W = wocheDa(S) ? S.woche : null, x = W && W.tage[W.tage.length-1];
  if(x && wSicht!==null && wSicht<x.ev.length) wSicht++;
  else if(wocheBereit(S) || terminFaellig(S) || vorfallOffen(S)){ wochenUhrStop(); render(); window.scrollTo(0,0); return; }
  else { wochenTag(S); wSicht = 0; speichern(); }
  const k = $('wKopf'), l = $('wLog');
  if(k) k.innerHTML = wochenKopf();
  if(l) l.innerHTML = wochenLog();
  wochenUhr = setTimeout(wochenSchritt, BALANCE.wochenTempo[wTempo]);
}
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) wochenPause(); });
