// ================= Oberfläche des Zeitraffers für Sommer- und Winterpause: Kalender, Protokoll, besondere Fälle, Pause jederzeit =================
// Läuft auf den Seiten „winter“, „sommer“ (Juni) und „planung“ (Juli, August), solange js/pause.js einen Lauf hat. Tempo wie in der Trainingswoche (wTempo).
let pausenUhr = null, pausenMerk = -1; // pausenMerk: so viele Einträge des Protokolls sind schon gezeichnet
const PAUSENSEITE = {winter:'winter', juni:'sommer', juli:'planung'}, PAUSENTITEL = {winter:'Winterpause', juni:'Sommerpause', juli:'Sommerpause'};
const PAUSENSYMBOL = {plus:'bericht', minus:'training', bericht:'bericht', fans:'fans', training:'training', geschichte:'tasse', markt:'markt', fall:'leute'};
const pausenTag = (art, n) => plusTage(pausenStart(S, art), -n);
const pausenDatum = P => { const d = pausenTag(P.art, P.L.tag); return `${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`; };
const pausenPhase = P => P.art==='winter' ? P.L.tag>urlaubStart() ? 'Advent' : P.L.tag>P.L.z.auftakt ? 'Urlaub' : 'Vorbereitung' : P.art==='juni' ? P.L.tag>P.L.z.fahrt-5 ? 'Saisonausklang' : 'Urlaub' : P.L.tag>P.L.z.auftakt && sommerVorher(S) ? 'Urlaub' : 'Vorbereitung';
const pausenTermine = P => pausenSchritte(S, P.art, P.x).filter(s=>s.name);

function pausenKopf(P){
  const d = pausenTag(P.art, P.L.tag), n = pausenTermine(P).find(s=>s.tag<P.L.tag);
  return `<p class="leise mitte">${PAUSENTITEL[P.art]} · ${pausenPhase(P)}</p><h2 class="mitte" style="margin:4px 0 0">${datumText(d)}</h2><p class="mitte pnaechst">${n ? `Als Nächstes: ${esc(n.name)} am ${datumText(pausenTag(P.art, n.tag)).split(', ')[1]}` : 'Danach geht es wieder um Punkte'}</p>`;
}
// Ein Strich je Tag, hohe Striche sind Termine
function pausenStreifen(P){
  const z = P.L.z, mit = new Set(pausenTermine(P).map(s=>s.tag));
  return `<div class="pstreif" id="pStreif" aria-hidden="true">${spanne(z.von, z.bis).map(t=>`<i data-t="${t}" class="${mit.has(t)?'ev ':''}${t===P.L.tag?'an':t>P.L.tag?'vorbei':''}"></i>`).join('')}</div>`;
}
const pausenEintrag = (P, l) => `<div class="karte wtag"><p class="leise">${datumText(pausenTag(P.art, l.tag))}</p><h3 class="ptitel ${l.art==='minus'?'minus':''}">${symbol(PAUSENSYMBOL[l.art]||'bericht')}<span>${esc(l.titel)}</span></h3>${l.texte.map(t=>`<p>${esc(t)}</p>`).join('')}${l.art==='markt'?'<button class="knopf" data-nav="markt" style="margin-top:6px">Anhalten und zum Markt</button>':''}</div>`;
function pausenFallKarte(o){
  const p = o.d.pid && !o.d.jung && spielerMap(S)[o.d.pid];
  return `<div class="karte warn pfall" role="alert"><h3>${esc(o.titel)}</h3><p>${esc(o.text)}</p>
    ${o.wahl.map((w,i)=>`<button class="knopf pwahl" data-pfall="${i}"><b>${esc(w[0])}</b><small>${esc(w[1])}</small></button>`).join('')}
    <div class="reihe pneben">${p ? `<button class="knopf" data-pprofil="${p.id}">${esc(p.name)} ansehen</button>` : ''}${o.k==='vertrag' ? '<button class="knopf voll" data-nav="vertraege">Zu den Verträgen</button>' : ''}<button class="knopf" data-nav="kader">Kader ansehen</button></div></div>`;
}
// Seite, solange der Zeitraffer läuft oder angehalten ist
function pausenSeite(P){
  const o = fallOffen(S), laeuft = !!pausenUhr, L = P.L, frei = pausenTage(S); pausenMerk = L.log.length;
  const knopf = (nav, name) => `<button class="knopf" data-nav="${nav}">${name}</button>`;
  return `<div class="leiste"><div class="tafel"><div id="pKopf">${pausenKopf(P)}</div>${pausenStreifen(P)}
      ${o ? '<p class="mitte pnaechst">Der Zeitraffer wartet auf dich.</p>' : `<div class="reihe" style="margin-top:10px"><button class="knopf voll" data-akt="${laeuft?'pausenHalt':'pausenLos'}" style="flex:1 1 110px">${laeuft?'Anhalten':'Weiter'}</button>
        ${laeuft ? `<select id="wTempoWahl" aria-label="Tempo">${Object.keys(TEMPO_NAME).map(k=>`<option value="${k}" ${k===wTempo?'selected':''}>${TEMPO_NAME[k]}</option>`).join('')}</select>` : '<button class="knopf" data-akt="pausenRest" style="flex:1 1 110px">Rest überspringen</button>'}</div>`}</div></div>
    ${o ? pausenFallKarte(o) : laeuft ? '' : `<div class="karte"><p><b>Angehalten am ${pausenDatum(P)}.</b> Transferfenster offen, Gespräche finden sofort statt, ${frei>0 ? `noch ${frei===1?'eines ist':frei+' sind'} möglich` : 'mehr sind aber nicht drin'}.${L.rest?` Für den Rest des Plans sind ${tsdT(L.rest)} zurückgelegt.`:''}</p>
      <div class="reihe">${knopf('markt','Kaufen')}${knopf('verkaufen','Verkaufen')}${knopf('leihen','Leihen')}${knopf('vertraege','Verträge')}${knopf('gespraeche','Gespräche')}${knopf('kader','Kader')}${medOffen(S).length ? knopf('medizin','Reha') : ''}${P.art==='juni' ? knopf('jugend','Jugend') : ''}</div></div>`}
    <div id="pLog">${L.log.slice().reverse().map(l=>pausenEintrag(P, l)).join('')}</div>`;
}
// Bericht nach dem Ablauf, das Letzte steht oben wie im Zeitraffer
const pausenBericht = (art, kopf, titel, x, knopf) => `<div class="tafel"><p class="leise mitte">${kopf}</p><h2 class="mitte" style="margin:4px 0">${titel}</h2></div>${knopf}${(x.log||[]).slice().reverse().map(l=>pausenEintrag({art}, l.art==='markt' ? {...l, art:'bericht'} : l)).join('')}${(x.log||[]).length>3 ? knopf : ''}`;

// ----- Uhr -----
function pausenUhrStop(){ if(!pausenUhr) return; clearTimeout(pausenUhr); pausenUhr = null; speichern(); }
function pausenHalt(){ if(!pausenUhr) return; pausenUhrStop(); renderHalten(); }
function pausenUhrStart(warten){
  const P = pausenStand(S); if(!P || pausenUhr) return;
  if(terminFaellig(S)){ zeige('woche'); melde('Hier steht noch ein Gespräch an.'); return; }
  if(ansicht!==PAUSENSEITE[P.art]) ansichtSetzen(PAUSENSEITE[P.art]);
  if(!fallOffen(S)) pausenUhr = setTimeout(pausenLauf, warten || BALANCE.pause.leer[wTempo]*3);
  render(); window.scrollTo(0,0);
}
function pausenLauf(){
  pausenUhr = null; const P = pausenStand(S); if(!P) return;
  let r = pausenTick(S); while(r==='still') r = pausenTick(S);
  if(r==='fall' || r==='ende'){ speichern(); render(); window.scrollTo(0,0); return; }
  const kopf = $('pKopf'), log = $('pLog'), streif = $('pStreif');
  if(kopf && log && streif){
    if(r==='tag'){ kopf.innerHTML = pausenKopf(P); const alt = streif.querySelector('.an'), neu = streif.querySelector(`[data-t="${P.L.tag}"]`); if(alt){ alt.classList.remove('an'); alt.classList.add('vorbei'); } if(neu) neu.classList.add('an'); }
    while(pausenMerk<P.L.log.length) log.insertAdjacentHTML('afterbegin', pausenEintrag(P, P.L.log[pausenMerk++]));
  }
  if(r==='ereignis') speichern(); // ruhige Tage nicht, das wäre auf alten Geräten zu viel
  pausenUhr = setTimeout(pausenLauf, BALANCE.pause[r==='tag' ? 'leer' : 'ereignis'][wTempo]);
}
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) pausenHalt(); });

function pausenKlick(d){
  if(!S || !pausenStand(S)) return false;
  if(d.akt==='pausenLos'){ pausenUhrStart(); return true; }
  if(d.akt==='pausenHalt'){ pausenHalt(); window.scrollTo(0,0); return true; }
  if(d.akt==='pausenRest'){ if(terminFaellig(S)){ zeige('woche'); melde('Hier steht noch ein Gespräch an.'); return true; } pausenUhrStop(); pausenRest(S); speichern(); render(); window.scrollTo(0,0); return true; }
  if(d.pprofil){ profilZeigen(d.pprofil); return true; }
  if(d.pfall!==undefined){ $('meldung').style.display = 'none'; const r = fallEntscheiden(S, +d.pfall); speichern(); if(r){ renderHalten(); melde(r); } else pausenUhrStart(BALANCE.pause.ereignis[wTempo]); return true; }
  return false;
}
// Plan fertig: Zeitraffer starten
function pausenBeginnen(art){ $('meldung').style.display = 'none'; pausenStarten(S, art, true); speichern(); pausenUhrStart(); return true; }
