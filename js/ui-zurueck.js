// ================= Zurück: langer Druck auf eine freie Stelle oder die Zurück-Geste des Geräts =================
// Vor jedem Zeichnen vergleicht ortMerken, ob sich der Ort geändert hat, und legt den alten auf den Weg. Neue Seiten laufen damit von selbst mit.
// Hat eine Seite eigene Unterseiten, bekommt sie hier einen Eintrag: [lesen, wieder einstellen].
const ORT_TEIL = {
  statistik:[()=>[statTab,statVerein,statBest], w=>{ [statTab,statVerein,statBest] = w; }],
  national:[()=>[nmTeil,nmNat], w=>{ [nmTeil,nmNat] = w; }],
  nationaltrainer:[()=>[ntTeil], w=>{ [ntTeil] = w; }],
  stadion:[()=>[stadionTab], w=>{ [stadionTab] = w; bauWahl = platzWahl = bauForm = null; abrissFrage = bauUmbau = false; }],
  fans:[()=>[fanTab], w=>{ [fanTab] = w; }],
  leihen:[()=>[leihTab], w=>{ [leihTab] = w; }],
  geld:[()=>[bilanzSicht], w=>{ [bilanzSicht] = w; }],
  plan:[()=>[kTab], w=>{ [kTab] = w; }],
  planung:[()=>[(S.vorb||{}).schritt||0], w=>{ if(S.vorb) S.vorb.schritt = w[0]; }],
  sommer:[()=>[(S.sommer||{}).schritt||0], w=>{ if(S.sommer) S.sommer.schritt = w[0]; }],
  winter:[()=>[(S.winter||{}).schritt||0], w=>{ if(S.winter) S.winter.schritt = w[0]; }],
  tabelle:[()=>[tabLand,tabVerein], w=>{ [tabLand,tabVerein] = w; }],
  live:[()=>[deckModus,anwModus], w=>{ [deckModus,anwModus] = w; }]};
const ORT_NAME = {optionen:'Optionen', privat:'Zuhause', bericht:'Bericht', planung:'Saisonplanung', winter:'Winterpause', sommer:'Sommerpause', anweisung:'Anweisungen', matchplan:'Matchplan', spieltag:'Spielbericht', pokalspiel:'Pokalspiel', woche:'Trainingswoche', live:'Spiel', heimspiele:'Heimspiele', trainerprofil:'Trainerprofil', nationaltrainer:'Nationaltrainer'};
const ortName = a => ORT_NAME[a] || bereichVon(a).reiter.find(([k])=>k===a)[1];
const WEG_MAX = 40;
let weg = [], hier = null, wegFuer = null, rueckwaerts = false, ausProfil = null;
const gefuehrtJetzt = () => !!(S && (S.uebergabe || S.nachspiel || S.live));

// Was zum Ort gehört, ohne ein eigener Schritt zu sein: aufgeklappter Spieler, Filter, gewählter Spieltag
const beiwerk = () => ({heimAuf, offen, gWahl, spieleTag, bilanzTag, marktFilter, marktMax, marktAlter, statZahl, statSuche:{...statSuche}});
const ortGilt = o => o.a==='live' ? !!S.live : o.a==='planung' ? planungOffen(S) : o.a==='sommer' ? sommerOffen(S) : o.a==='winter' ? winterOffen(S) : true;
function ortMerken(){
  if(!S){ weg = []; hier = null; wegAngleichen(); return; }
  const a = S.live && !S.uebergabe && !S.nachspiel ? 'live' : ansicht, teil = ORT_TEIL[a] ? ORT_TEIL[a][0]() : [], neu = {a, teil, key:JSON.stringify([a,teil]), mit:beiwerk()};
  const fuer = [S, S.aktiv, S.saison]; // anderer Spielstand, anderer Manager oder neue Saison: der alte Weg gilt nicht mehr
  if(!wegFuer || fuer.some((x,i)=>x!==wegFuer[i])){ weg = []; hier = null; wegFuer = fuer; }
  if(hier && hier.key!==neu.key && !rueckwaerts){
    const oben = weg[weg.length-1];
    // Spiel und Saisonplanung schalten hin und her: der Schritt zurück verlängert den Weg dort nicht
    if(oben && oben.key===neu.key && (a==='live' || a==='planung' || a==='winter' || a==='sommer')) weg.pop();
    else { weg.push({...hier, y:window.scrollY, profil:ausProfil}); if(weg.length>WEG_MAX) weg.shift(); }
  }
  weg = weg.filter(ortGilt); hier = neu; wegAngleichen();
}
// Einen Schritt zurück. Liefert false, wenn es hier keinen gibt.
function zurueck(){
  if(profilAuf){ profilSchliessen(); return true; }
  if(feierAuf){ feierSchliessen(); return true; }
  if(losAuf){ losZurueck(); return true; }
  if(rueckAuf){ rueckSchliessen(); return true; }
  if(!S) return false;
  const oben = weg[weg.length-1];
  if(gefuehrtJetzt() && !(oben && oben.a==='live' && hier && hier.a==='live')) return false;
  if(!oben && ansicht==='buero') return false;
  const o = weg.pop() || {a:'buero', y:0}, uhrLief = o.a==='live' && uhr;
  if(o.a!=='live') ansichtSetzen(o.a);
  if(o.teil && ORT_TEIL[o.a]) ORT_TEIL[o.a][1](o.teil);
  if(o.mit){ ({heimAuf, offen, gWahl, spieleTag, bilanzTag, marktFilter, marktMax, marktAlter, statZahl} = o.mit); statSuche = {...o.mit.statSuche}; }
  rueckwaerts = true; try{ render(); } finally{ rueckwaerts = false; }
  if(!uhrLief) window.scrollTo(0, o.y||0);
  if(o.profil) profilZeigen(o.profil.pid, o.profil.reihe);
  return true;
}

// ----- Zurück-Geste und Zurück-Taste des Geräts: im Browserverlauf liegen so viele Einträge, wie es Schritte zurück gibt -----
let tiefeIst = (history.state && history.state.tiefe) || 0, tiefeUhr = null, tiefeWartet = null;
const tiefeSoll = () => (S ? Math.max(weg.length, ansicht==='buero' && !gefuehrtJetzt() ? 0 : 1) : 0) + (rueckAuf ? 1 : 0) + (feierAuf ? 1 : 0) + (losAuf ? 1 : 0) + (profilAuf ? 1 : 0);
if('scrollRestoration' in history) history.scrollRestoration = 'manual'; // die Stelle auf der Seite stellt zurueck() selbst her
function wegAngleichen(){ if(!tiefeUhr) tiefeUhr = setTimeout(()=>{ tiefeUhr = null; tiefeStellen(); }, 0); }
function tiefeStellen(){
  if(tiefeWartet) return;
  const soll = tiefeSoll();
  try{
    while(tiefeIst<soll) history.pushState({tiefe:++tiefeIst}, '');
    if(tiefeIst>soll){ tiefeWartet = setTimeout(()=>{ tiefeWartet = null; }, 1000); history.go(soll-tiefeIst); }
  }catch(e){} // ohne Browserverlauf bleibt der lange Druck
}
window.addEventListener('popstate', e=>{
  tiefeIst = (e.state && e.state.tiefe) || 0;
  if(tiefeWartet){ clearTimeout(tiefeWartet); tiefeWartet = null; } // selbst ausgelöst
  else if(tiefeIst<tiefeSoll() && !zurueck() && gefuehrtJetzt()) melde(S.live ? 'Während des Spiels geht es nicht zurück.' : 'Hier geht es nur mit dem Knopf auf der Seite weiter.');
  wegAngleichen();
});

// ----- Langer Druck. Schaltflächen, Felder, Spieler, Spielfeld und Stadionansicht bleiben außen vor, dort hat Halten eine andere Bedeutung oder wäre ein Versehen -----
const DRUCK_DAUER = 600, DRUCK_NICHT = 'button,a,input,select,textarea,summary,label,.feld,.blick3d,[data-trib],[data-platz],nav,#meldung';
(()=>{
  let druck = null;
  const ab = () => { if(druck && druck.uhr) clearTimeout(druck.uhr); druck = null; };
  document.addEventListener('pointerdown', e=>{
    if(!e.isPrimary){ ab(); return; } // zweiter Finger: Zoomen
    ab(); if((e.button||0)!==0 || !S || !e.target.closest || e.target.closest(DRUCK_NICHT)) return;
    if(!profilAuf && e.target.closest(PID_ATTR.map(a=>`[data-${a}]`).join())) return;
    druck = {x:e.clientX, y:e.clientY, uhr:setTimeout(()=>{ druck.uhr = null; druck.fertig = true;
      const imProfil = !!(profilAuf || rueckAuf || feierAuf || losAuf); if(!zurueck()) return;
      if(navigator.vibrate) navigator.vibrate(15);
      hinweisGelernt(); if(!imProfil && !profilAuf) melde(`Zurück: ${ortName(hier.a)}`);
    }, DRUCK_DAUER)};
  });
  document.addEventListener('pointermove', e=>{ if(druck && !druck.fertig && Math.hypot(e.clientX-druck.x, e.clientY-druck.y)>10) ab(); });
  document.addEventListener('scroll', ()=>{ if(druck && !druck.fertig) ab(); }, true);
  document.addEventListener('pointerup', ()=>{ if(druck && druck.fertig) klickSperren(); ab(); });
  document.addEventListener('pointercancel', ab);
  document.addEventListener('contextmenu', e=>{ if(druck) e.preventDefault(); });
})();

// ----- Einmaliger Hinweis, weil man die Geste nicht sieht -----
let hinweisDa = (()=>{ try{ return !localStorage.getItem('fm_zurueck'); }catch(e){ return false; } })();
function hinweisGelernt(){ if(!hinweisDa) return; hinweisDa = false; try{ localStorage.setItem('fm_zurueck','1'); }catch(e){} const h = $('zurueckTipp'); if(h) h.remove(); }
const zurueckTipp = () => !hinweisDa || ansicht==='buero' || ansicht==='planung' || ansicht==='winter' || ansicht==='sommer' ? '' : `<div class="karte warn" id="zurueckTipp"><p><b>Zurück geht jetzt ohne Knopf.</b> Halte eine freie Stelle der Seite kurz gedrückt, zum Beispiel diesen Text, und du landest wieder dort, wo du vorher warst. Auf einem Spieler öffnet langes Drücken weiter sein Profil.</p><button class="knopf voll" data-akt="tippWeg">Verstanden</button></div>`;
