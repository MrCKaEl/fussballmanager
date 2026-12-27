// ================= Trainingswoche: läuft Tag für Tag ab, Pause jederzeit =================
const WOCHENTAG = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'], TEMPO_NAME = {ruhig:'Ruhig', normal:'Normal', schnell:'Schnell'};
let wochenUhr = null, wSicht = null, wTempo = 'normal'; // wSicht: so viele Ereignisse des letzten Tages sind schon zu sehen, null heißt alle
try{ const x = localStorage.getItem('fm_wochentempo'); if(TEMPO_NAME[x]) wTempo = x; }catch(e){}
// Symbol je Art von Ereignis und, wo es etwas zu tun gibt, ein Knopf (hält die Woche an und führt hin)
const EREIGNIS = {
  post:{s:'post', k:()=>fanpostKarte() ? '<button class="knopf" data-fanpostauf="1">Lesen</button>' : ''},
  gespraech:{s:'leute', k:e=>gespraecheFrei(S, e.pid)>0 ? `<button class="knopf" data-wgespr="${e.pid}">Reden</button>` : ''},
  verletzt:{s:'verletzt', k:e=>medOffen(S).some(p=>p.id===e.pid) ? '<button class="knopf" data-nav="medizin">Reha</button>' : vereinVon(S,S.eigen).elf.includes(e.pid) ? '<button class="knopf" data-nav="elf">Umstellen</button>' : ''},
  medizin:{s:'verletzt'},
  markt:{s:'markt', k:()=>'<button class="knopf" data-nav="markt">Zum Markt</button>'},
  termin:{s:'leute'}, krank:{s:'verletzt'}, stadion:{s:'stadion'}, plus:{s:'bericht'}, minus:{s:'training'}, stab:{s:'stab'}, fans:{s:'fans'}};

function wochenStartKnopf(){
  const f = terminFaellig(S);
  if(f) return `<button class="gross" data-nav="woche">Zum Gespräch mit ${pname(spielerMap(S)[f.pid])}</button>`;
  return `<button class="gross" data-akt="woche">${wocheLaeuft(S) ? `Trainingswoche fortsetzen (${WOCHENTAG[S.woche.tage.length]})` : 'Trainingswoche starten'}</button>`;
}
// Wer die Woche für etwas anderes angehalten hat, kommt von jeder Seite direkt zurück
function wochenRueckweg(){
  return ansicht==='woche' || ansicht==='buero' || !(terminFaellig(S) || wocheLaeuft(S) && !pokalHalt(S)) || S.live ? '' : `<button class="knopf voll" data-nav="woche" style="width:100%;margin-bottom:12px">‹ Zurück zur Trainingswoche</button>`;
}
function wochenKopf(){
  const tage = wocheDa(S) ? S.woche.tage : [], wartet = wochenUhr || terminFaellig(S), halt = pokalHalt(S) && !wartet, fertig = wocheFertig(S) && !wartet, i = halt ? 2 : fertig ? 5 : Math.max(0, tage.length-1), d = plusTage(datumVon(S,S.spieltag), i-5), x = tage[i];
  return `<p class="leise mitte">Woche vor dem ${S.spieltag}. Spieltag</p><h2 class="mitte" style="margin:4px 0 0">${WOCHENTAG[i]}, ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}</h2>
    <p class="mitte" style="margin:4px 0 0">${halt ? 'Pokalabend. Das Training geht am Donnerstag weiter' : fertig ? 'Die Trainingswoche ist gelaufen' : x ? EINHEIT[x.e] : 'Gleich geht es los'}</p>
    <div class="wlauf">${planJetzt(S).map((e,k)=>`<span class="${k===i?'an':k<i?'vorbei':''}"><b>${WTAGE[k]}</b><i>${EINHEIT[tage[k] ? tage[k].e : e]}</i></span>`).join('')}<span class="${fertig?'an':''}"><b>Sa</b><i>Spiel</i></span></div>${vorverkaufZeile()}`;
}
function wochenLog(){ // neuester Tag oben, damit er auf dem Handy ohne Scrollen zu sehen ist
  const tage = wocheDa(S) ? S.woche.tage||[] : [];
  return tage.map((x,i)=>{
    const ev = i===tage.length-1 && wSicht!==null ? x.ev.slice(0,wSicht) : x.ev, vor = i ? x.fr-tage[i-1].fr : 0;
    return `<div class="karte wtag"><div class="reihe" style="justify-content:space-between"><b>${WOCHENTAG[i]}: ${EINHEIT[x.e]}</b><span class="leise">Frische der Elf ${x.fr}${vor?` (${vz(vor)})`:''}</span></div><p class="leise">${esc(x.text)}</p>
      ${ev.map(e=>{ const E = EREIGNIS[e.typ], k = E.k ? E.k(e) : ''; return `<div class="wereignis">${symbol(E.s)}<span>${esc(e.text)}</span>${wocheDa(S)?k:''}</div>`; }).join('')}</div>`; }).reverse().join('');
}
function wochenSeite(){
  if(S.spieltag>SPIELTAGE || (wocheDa(S) && !S.woche.tage)) return buero();
  trainingVon(S);
  if(wocheBereit(S) && !wochenUhr) return `<div class="tafel">${wochenKopf()}</div>
    <div class="karte">${ausfallTeil()}</div><div style="margin-bottom:12px">${spielKnoepfe()}</div>${wochenLog()}`;
  const f = !wochenUhr && terminFaellig(S), n = terminNaechster(S), m = spielerMap(S);
  if(f) return `<div class="tafel">${wochenKopf()}</div><h2>Einzelgespräch</h2>${gespraechKarte(m[f.pid])}
    <button class="knopf" data-tweg="${f.pid}" style="width:100%;margin-bottom:12px">Gespräch absagen</button>${wochenLog()}`;
  return `<div class="leiste"><div class="tafel"><div id="wKopf">${wochenKopf()}</div>
    <div class="reihe" style="margin-top:10px"><button class="knopf voll" data-akt="${wochenUhr?'wochePause':'woche'}" style="flex:1 1 110px">${wochenUhr?'Pause':'Weiter'}</button>
      ${!wochenUhr?'<button class="knopf" data-akt="wocheRest" style="flex:1 1 110px">'+(n?'Bis zum Gespräch':pokalDran(S)?'Bis zum Pokalspiel':'Bis Samstag')+'</button>':`<select id="wTempoWahl" aria-label="Tempo">${Object.keys(TEMPO_NAME).map(k=>`<option value="${k}" ${k===wTempo?'selected':''}>${TEMPO_NAME[k]}</option>`).join('')}</select>`}</div></div></div>
  ${wochenUhr?'':`<div class="karte"><p>Die Woche ist angehalten. Was noch kommt, kannst du umplanen.${n?` Nächstes Einzelgespräch: ${WOCHENTAG[n.tag]} mit ${pname(m[n.pid])}.`:''}</p><div class="reihe"><button class="knopf" data-nav="training">Training und Gespräche</button><button class="knopf" data-nav="elf">Aufstellung</button><button class="knopf" data-nav="fans">Fanarbeit</button></div></div>`}
  <div id="wLog">${wochenLog()}</div>`;
}

// ----- Gesprächstermine: im Spielerprofil vereinbaren, am Tag selbst hält die Woche an -----
let terminAuf = null; // Spieler, für den gerade der Tag gewählt wird
const terminText = x => `${WOCHENTAG[x.tag]} vor dem ${x.t}. Spieltag`;
function terminTeil(p){
  if(p.verein!==S.eigen) return '';
  const x = terminVon(S,p.id), f = x && x.t===S.spieltag && x.tag<tageGelaufen(S), tage = terminTage(S), frei = termineFrei(S,p.id)>0;
  const wahl = terminAuf===p.id && frei && tage.length;
  return `<div class="termin"><b>Einzelgespräch</b>${f ? 'Steht jetzt in der Trainingswoche an.' : `${x ? `<p>${terminText(x)}</p>` : ''}
    ${wahl ? `<p>Wann vor dem ${terminWoche(S)}. Spieltag?</p><div class="reihe">${tage.map(i=>`<button class="knopf ${x && x.t===terminWoche(S) && x.tag===i?'voll':''}" data-tsetzen="${p.id}|${i}">${WOCHENTAG[i]}</button>`).join('')}<button class="knopf" data-tauf="">Abbrechen</button></div>`
    : `<div class="reihe">${frei && tage.length ? `<button class="knopf ${x?'':'voll'}" data-tauf="${p.id}">${x?'Verschieben':'Einzelgespräch vereinbaren'}</button>` : ''}${x?`<button class="knopf" data-tweg="${p.id}">Absagen</button>`:''}</div>
      ${x || (frei && tage.length) ? '' : `<span>${!tage.length ? (terminWoche(S)>SPIELTAGE ? 'Termine gibt es wieder in der neuen Saison.' : 'Diese Woche ist kein Tag mehr frei.') : `Alle ${BALANCE.gespraeche} Gespräche der Woche sind vergeben.`}</span>`}`}`}</div>`;
}
function terminKlick(d){
  let r = null;
  if(d.tauf!==undefined) terminAuf = d.tauf || null;
  else if(d.tsetzen){ const [pid, tag] = d.tsetzen.split('|'); terminAuf = null; r = terminVereinbaren(S, pid, +tag) || `Termin steht: ${terminText(terminVon(S,pid))}.`; speichern(); }
  else if(d.tweg){ terminAbsagen(S, d.tweg); r = 'Gespräch abgesagt.'; speichern(); }
  else return false;
  if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
  if(!S.live) renderHalten();
  if(r) melde(r);
  return true;
}
// Wer die Woche überspringt, landet trotzdem beim vereinbarten Gespräch
function terminHalt(){
  if(!terminFaellig(S) && !terminNaechster(S)) return false;
  wocheSpielen(S, true); speichern(); zeige('woche'); melde('Hier steht das vereinbarte Gespräch an.');
  return true;
}

// Uhr: ein Schritt zeigt entweder den nächsten Tag oder das nächste Ereignis des laufenden Tages
function wochenUhrStop(){ clearTimeout(wochenUhr); wochenUhr = null; wSicht = null; }
function wochenPause(){ if(!wochenUhr) return; wochenUhrStop(); renderHalten(); }
function wochenUhrStart(){
  if(wochenUhr || wocheBereit(S) || terminFaellig(S)) return;
  wochenUhr = setTimeout(wochenSchritt, 500); render(); window.scrollTo(0,0);
}
function wochenSchritt(){
  const W = wocheDa(S) ? S.woche : null, x = W && W.tage[W.tage.length-1];
  if(x && wSicht!==null && wSicht<x.ev.length) wSicht++;
  else if(wocheBereit(S) || terminFaellig(S)){ wochenUhrStop(); render(); window.scrollTo(0,0); return; }
  else { wochenTag(S); wSicht = 0; speichern(); }
  const k = $('wKopf'), l = $('wLog');
  if(k) k.innerHTML = wochenKopf();
  if(l) l.innerHTML = wochenLog();
  wochenUhr = setTimeout(wochenSchritt, BALANCE.wochenTempo[wTempo]);
}
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) wochenPause(); });
