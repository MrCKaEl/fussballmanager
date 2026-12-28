// ================= Auslosung und Gegnerporträt: Fenster über der ganzen Seite =================
// Öffnet sich im Büro und auf der Pokalseite von selbst (losMelden am Ende von render), je Runde einmal. Später über die Knöpfe auf der Pokalseite.
// Bewegt wird nur mit CSS (transform, opacity), dazwischen zählt ein Zeitgeber die Schritte ab. Vor der eigenen Paarung laufen höchstens LOSTAKT.vorher andere.
const LOSTAKT = {vorher:3, halb:620, paar:950, wir:1500, gegner:2000, start:700};
let losAuf = null, losUhr = null; // {w, art, seite:'topf'|'phase'|'info', F: Folge, i: laufende Paarung, halb: 0 nichts, 1 erste, 2 beide Kugeln, fertig, vid: Gegner im Porträt, neu}
const losC = () => S[losAuf.w], losRuhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const losFrei = () => S && !S.live && !S.uebergabe && !S.nachspiel && !(S.schlange||[]).length && !probe && !feierAuf && !rueckAuf && !profilAuf && !losAuf && !wochenUhr && !pausenUhr && !planungOffen(S) && !feierOffen(S) && !rueckUngesehen(S);
function losMelden(){ if(!losFrei() || !['buero','pokal'].includes(ansicht)) return; const C = losOffen(S); if(C) losZeigen(C.w||'pokal', false, true); }
function losZeigen(w, info, neu){
  const C = S[w], sp = losSpiel(S, C, S.eigen); if(!sp || losAuf || S.live) return false; const R = planVon(C)[C.runde], art = losArt(C, R);
  let e = $('los'); if(!e){ e = document.createElement('div'); e.id = 'los'; document.body.appendChild(e); }
  if(wochenUhr) wochenPause();
  losAuf = {w, art, vid:sp.h===S.eigen ? sp.g : sp.h, seite:art==='phase' ? 'phase' : info || art==='fest' ? 'info' : 'topf', F:losFolge(S, C, S.eigen), halb:0, neu, fertig:false};
  losAuf.i = Math.max(0, losAuf.F.platz-LOSTAKT.vorher); if(losRuhig()) losEnde();
  if(!losGesehen(S, C)){ losMerken(S, C); speichern(); }
  e.hidden = false; document.body.classList.add('gesperrt'); $('meldung').style.display = 'none';
  losMalen(); wegAngleichen(); if(losAuf.seite==='topf' && !losAuf.fertig) losUhr = setTimeout(losSchritt, LOSTAKT.start); return true;
}
function losEnde(){ clearTimeout(losUhr); losAuf.i = losAuf.F.platz; losAuf.halb = 2; losAuf.fertig = true; }
function losSchritt(){
  if(!losAuf || losAuf.seite!=='topf' || losAuf.fertig) return; const x = losAuf, P = x.F.platz;
  if(x.halb===2){ x.i++; x.halb = 0; } x.halb++;
  if(x.i===P && x.halb===2) x.fertig = true;
  losMalen(); if(!x.fertig) losUhr = setTimeout(losSchritt, x.halb===1 ? (x.i===P ? LOSTAKT.gegner : LOSTAKT.halb) : x.i+1===P ? LOSTAKT.wir : LOSTAKT.paar);
}
function losSchliessen(){
  if(!losAuf) return; clearTimeout(losUhr); losAuf = null; $('los').hidden = true; $('los').innerHTML = ''; document.body.classList.remove('gesperrt'); wegAngleichen(); renderHalten(); // zeichnen ruft losMelden: Steht noch eine Auslosung an, folgt sie jetzt
}
function losZurueck(){ if(losAuf.seite==='info' && losAuf.art==='phase'){ losAuf.seite = 'phase'; losAuf.fertig = true; losMalen(); } else losSchliessen(); }

// Glaskugel mit Losen. n: so viele sind noch drin
const LOSFARBE = ['#f5cf6b','#e8eef0','#6fc795','#e8eef0','#f2a38f','#9cc4dd'];
function losSchale(n){
  const l = Math.min(18, n), kugeln = Array.from({length:l}, (_,i)=>{ const reihe = i<5 ? 0 : i<11 ? 1 : 2, j = i-[0,5,11][reihe], von = [5,6,7][reihe]; return `<circle cx="${100+(j-(von-1)/2)*20}" cy="${106-reihe*17}" r="10.5" fill="${LOSFARBE[(i*5+reihe)%6]}" stroke="#0004"/><path d="M${90+(j-(von-1)/2)*20} ${106-reihe*17}h20" stroke="#0003"/>`; }).join('');
  return `<svg class="lschale" viewBox="0 0 200 140" aria-hidden="true"><path d="M70 124H130L140 136H60Z" fill="#cf9a1d"/>${kugeln}<path d="M22 44A80 80 0 0 0 178 44" fill="#ffffff1f" stroke="#ffffffa0" stroke-width="2.5"/><ellipse cx="100" cy="44" rx="78" ry="9" fill="none" stroke="#ffffffa0" stroke-width="2.5"/><path d="M36 62Q44 88 64 102" fill="none" stroke="#ffffffb0" stroke-width="4" stroke-linecap="round"/></svg>`;
}
const losKugel = (vid, art) => `<div class="lkugel ${art}"><i class="o"></i><i class="u"></i><span>${wp(vid)}</span></div>`;
function losTopfHtml(){
  const x = losAuf, C = losC(), R = planVon(C)[C.runde], {folge, platz, fee} = x.F, sp = folge[x.i], unser = x.i===platz, ich = S.eigen;
  const erst = unser ? ich : sp.h, zweit = erst===sp.h ? sp.g : sp.h, da = x.halb===0 ? [] : x.halb===1 ? [erst] : [erst, zweit], weg = new Set([...folge.slice(0,x.i).flatMap(y=>[y.h,y.g]), ...da]);
  const topf = folge.flatMap(y=>[y.h,y.g]).filter(id=>!weg.has(id)).sort((a,b)=>vereinVon(S,a).name.localeCompare(vereinVon(S,b).name,'de')), alt = folge.slice(0,x.i).reverse(), heim = sp.h===ich;
  const seite = (vid, art) => { const auf = da.includes(vid); return `<div class="lplatz ${auf ? 'da' : ''} ${auf && vid===ich ? 'wir' : ''}"><small>${R.neutral ? '' : art}</small>${auf ? `${wp(vid,'gross-w')}<b>${vname(vid,1)}</b>${ligaMarke(vid)}` : '<i>?</i>'}</div>`; };
  const spruch = x.fertig ? `${R.neutral ? 'Ihr spielt gegen' : heim ? 'Heimspiel gegen' : 'Ihr müsst reisen, zu'} <b>${vname(x.vid)}</b>.` : unser && x.halb ? `Das seid ihr, ${heim ? 'zu Hause' : 'auswärts'}. Und der Gegner …` : `${topf.length} Klubs sind noch im Topf, ihr auch.`;
  return `<div class="lkopf"><p class="leise">${losName(C)} ${saisonText(C.saison)}</p><h1>Auslosung ${losRunde(C, R)}</h1><p class="leise">${esc(fee)}</p></div>
    <div class="lbuehne">${losSchale(topf.length)}${da.length ? losKugel(da[da.length-1], x.fertig ? 'gegner' : unser ? 'wir' : '') : ''}</div>
    <div class="lpaar">${seite(sp.h,'Heim')}<span>gegen</span>${seite(sp.g,'Gast')}</div>
    <p class="lspruch" aria-live="polite">${spruch}</p>
    <div class="lunten"><div><h3>Noch im Topf</h3><div class="ltopf">${topf.length ? topf.map(id=>`<span class="${id===ich ? 'wir' : ''}">${wp(id)}</span>`).join('') : '<p class="leise">Der Topf ist leer.</p>'}</div></div>
      <div><h3>Schon gezogen</h3>${alt.length ? `<table class="erg">${alt.slice(0,4).map(y=>`<tr><td>${vname(y.h,1)}${wp(y.h)}</td><td>–</td><td>${wp(y.g)}${vname(y.g,1)}</td></tr>`).join('')}</table>${alt.length>4 ? `<p class="leise mitte">und ${alt.length-4===1 ? 'eine weitere Partie' : `${alt.length-4} weitere`}</p>` : ''}` : '<p class="leise">Noch keine Partie.</p>'}</div></div>
    <div class="ffuss"><button class="knopf" data-losx="zu">Schließen</button>${x.fertig ? '<button class="knopf voll" data-losx="info">Wer ist das? ›</button>' : '<button class="knopf" data-losx="ende">Überspringen</button>'}</div>`;
}
// Die Ligaphase wird am Stück ausgelost: alle Gegner nacheinander, antippen öffnet das Porträt
function losPhaseHtml(){
  const C = losC(), l = losPhase(S, C, S.eigen), datum = euroDatum(C);
  return `<div class="lkopf"><p class="leise">${losName(C)} ${saisonText(C.saison)}</p><h1>Eure Gegner in der Ligaphase</h1></div>
    <div class="lphase ${losAuf.fertig ? 'fertig' : ''}">${l.map((x,i)=>{ const v = vereinVon(S, x.vid), o = ortVon(v), d = datum(x.r), f = kraftVon(S, S.eigen)-kraftVon(S, x.vid); return `<button data-losgeg="${x.vid}" style="animation-delay:${(0.35+i*0.45).toFixed(2)}s">${wp(x.vid,'mittel')}<span><b>${esc(v.name)}</b><small>${esc(gegnerLiga(S, v))}${o ? `, ${esc(o.ort)}` : ''}</small><small>${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}, ${x.heim ? 'Heimspiel' : 'auswärts'}</small></span><em class="${f>=4 ? 'S' : f<=-4 ? 'N' : 'U'}">${f>=4 ? 'schwächer' : f<=-4 ? 'stärker' : 'gleich stark'}</em></button>`; }).join('')}</div>
    <p class="lspruch">Antippen stellt den Gegner vor. Den Rest erledigt Busfahrer Lüdemann mit drei Straßenkarten.</p>
    <div class="ffuss"><span></span><button class="knopf voll" data-losx="zu">Schließen</button></div>`;
}
function losInfoHtml(){
  const x = losAuf, C = losC(), R = planVon(C)[C.runde], I = gegnerInfo(S, C, x.vid, S.eigen), v = I.v, sp = losSpiel(S, C, S.eigen), jetzt = spieltMit(sp, x.vid), alle = C.spiele.filter(y=>y.pk===C.runde);
  const ph = x.art==='phase' && losPhase(S, C, S.eigen).find(y=>y.vid===x.vid), r = ph ? ph.r : C.runde, heim = ph ? ph.heim : sp.h===S.eigen, d = C.w ? euroDatum(C)(r) : pokalDatum(r);
  const fakt = (t, w) => w ? `<div><small>${t}</small><b>${w}</b></div>` : '', wo = R.neutral ? 'Pokalstadion' : heim ? 'Heimspiel' : 'Auswärtsspiel';
  return `<div class="fblatt lblatt"><p class="leise mitte">${losName(C)}, ${planVon(C)[r].n}</p>
    <div class="lwer">${wp(x.vid)}<div><h2>${esc(v.name)}</h2><p>${esc(I.liga)}${I.platz ? `, Platz ${I.platz.platz} von ${I.platz.von}` : ''}</p><p><b>${wo}</b> am ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}${R.bein===1 ? ', das Rückspiel folgt' : ''}</p></div></div>
    ${v.elf ? stadionbild(v, 0.9, d.getUTCMonth()) : ''}
    <div class="karte"><p>${I.ort ? `<b>${esc(I.ort.ort)}.</b> ${esc(I.ort.satz)}` : ''}</p>
      <div class="lfakten">${fakt('Stadion', `${v.plaetze.toLocaleString('de-DE')} Plätze`)}${fakt('Trainer', I.trainer && `${esc(trainerName(I.trainer))}<br><span class="leise">${TRAINERTYP[I.trainer.c].name}</span>`)}${fakt('Spielt gern', I.stil && I.stil.tk && `${I.stil.formation}<br><span class="leise">${WEISE[tkVon(I.stil.tk).sw]}</span>`)}${fakt('Bester Mann', I.star && `<button class="lstar" data-lprofil="${I.star.id}">${esc(I.star.vorname)} ${esc(I.star.name)}</button><br><span class="leise">${POSITION[I.star.pos]}, Stärke ${sk(I.star.staerke)}</span>`)}${fakt('Kader', I.alter && `im Schnitt ${I.alter.toLocaleString('de-DE',{maximumFractionDigits:1})} Jahre`)}</div></div>
    ${I.besonders.length ? `<div class="karte"><h3>Besonderheiten</h3><ul class="rliste">${I.besonders.map(([s,t])=>`<li>${symbol(s)}<span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}
    <div class="karte"><p><b>${esc(I.duell)}</b></p>${jetzt && !R.liga && alle.length>1 ? `<details><summary><span>Alle ${alle.length} Paarungen</span></summary><table class="erg">${alle.map(y=>wbZeile(y, ()=>true)).join('')}</table></details>` : ''}</div></div>
    <div class="ffuss">${x.art==='phase' ? '<button class="knopf" data-losx="phase">‹ Alle Gegner</button>' : x.art==='los' ? '<button class="knopf" data-losx="noch">Noch mal ziehen lassen</button>' : '<span></span>'}<button class="knopf voll" data-losx="zu">${x.neu ? 'Weiter' : 'Schließen'}</button></div>`;
}
function losMalen(){ if(!losSpiel(S, losC(), S.eigen)) return losSchliessen(); // die Runde ist inzwischen gespielt
  const e = $('los'), x = losAuf, oben = e.dataset.seite!==x.seite; e.dataset.seite = x.seite;
  e.innerHTML = `<div class="los" role="dialog" aria-modal="true" aria-label="Auslosung">${{topf:losTopfHtml, phase:losPhaseHtml, info:losInfoHtml}[x.seite]()}</div>`; if(oben) e.scrollTop = 0; if(x.seite==='info') szBilder(); }

// Knöpfe auf der Pokalseite
const losKnoepfe = C => { const sp = C && losSpiel(S, C, S.eigen), w = C && (C.w||'pokal'); if(!sp || S.live) return ''; const art = losArt(C, planVon(C)[C.runde]);
  return `<div class="reihe" style="justify-content:center;margin-top:10px">${art==='fest' ? '' : `<button class="knopf" data-los="${w}">${art==='phase' ? 'Eure Gegner' : 'Auslosung ansehen'}</button>`}${art==='phase' ? '' : `<button class="knopf" data-los="${w}|info">Gegner im Porträt</button>`}</div>`; };
// Solange die Auslosung nicht gesehen ist, verrät die Meldung den Gegner nicht
const losVerdeckt = n => { const C = n.los && S[n.los[0]]; return !!C && n.los[1]===losKey(C) && !!losSpiel(S, C, S.eigen) && !losGesehen(S, C); };
const losZeile = n => { const C = S[n.los[0]], R = planVon(C)[C.runde]; return `<button class="mzeile" data-los="${n.los[0]}">${symbol('pokal')}<span>${losName(C)}, ${losRunde(C, R)}: ${losArt(C, R)==='fest' ? 'Euer Gegner steht fest.' : 'Die Auslosung läuft gleich.'} Antippen und zuschauen.</span><i class="pfeil"></i></button>`; };
function losKlick(d){
  if(d.los){ const [w, info] = d.los.split('|'); losZeigen(w, !!info, false); return true; }
  if(!losAuf) return false;
  if(d.lprofil){ profilZeigen(d.lprofil); return true; }
  if(d.losgeg){ losAuf.vid = d.losgeg; losAuf.seite = 'info'; losMalen(); return true; }
  if(!d.losx) return false; const x = d.losx;
  if(x==='zu') losSchliessen();
  else if(x==='ende'){ losEnde(); losMalen(); }
  else if(x==='phase'){ losZurueck(); }
  else if(x==='noch'){ clearTimeout(losUhr); Object.assign(losAuf, {seite:'topf', i:Math.max(0, losAuf.F.platz-LOSTAKT.vorher), halb:0, fertig:false}); if(losRuhig()) losEnde(); losMalen(); if(!losAuf.fertig) losUhr = setTimeout(losSchritt, LOSTAKT.start); }
  else { losAuf.seite = 'info'; losMalen(); }
  return true;
}
document.addEventListener('keydown', e=>{ if(losAuf && !profilAuf && e.key==='Escape') losZurueck(); });
