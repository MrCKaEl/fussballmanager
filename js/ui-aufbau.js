// ================= Aufbau: Bereiche der Leiste und ihre Reiter =================
// Jede Seite hat genau einen Platz. Eine neue Seite bekommt hier einen Reiter, sonst nirgends. Vier Reiter je Bereich, fünf passen nur mit kurzen Namen aufs Handy (Liga).
// Die erste Seite öffnet der Knopf in der Leiste. ohne: Seiten des Bereichs ohne eigenen Reiter und der Reiter, der dabei hell bleibt.
const BEREICHE = [
  {name:'Büro', bild:'buero', reiter:[['buero','Übersicht'],['plan','Kalender'],['vorstand','Vorstand'],['presse','Presse']], ohne:{optionen:'optionen', bericht:'', planung:'', winter:'', sommer:'', trainerprofil:'trainer', privat:'trainer', nationaltrainer:'trainer'}},
  {name:'Elf', bild:'elf', reiter:[['elf','Aufstellung'],['taktik','Taktik'],['deckung','Deckung'],['gegner','Gegner']], ohne:{anweisung:'taktik', matchplan:'taktik'}},
  {name:'Training', bild:'training', reiter:[['training','Wochenplan'],['einzeln','Individuell'],['gespraeche','Gespräche'],['medizin','Medizin']]},
  {name:'Kader', bild:'kader', reiter:[['kader','Spieler'],['vertraege','Verträge'],['kabine','Kabine'],['jugend','Jugend']]},
  {name:'Markt', bild:'markt', reiter:[['markt','Kaufen'],['verkaufen','Verkaufen'],['leihen','Leihen'],['suche','Suche']]},
  {name:'Liga', bild:'tabelle', reiter:[['tabelle','Tabelle'],['spiele','Spieltag'],['pokal','Pokale'],['national','Länderspiele'],['statistik','Statistik']], ohne:{spieltag:'spiele', pokalspiel:'pokal'}},
  {name:'Verein', bild:'stadion', reiter:[['geld','Finanzen'],['fans','Fans'],['stadion','Stadion'],['stab','Personal']], ohne:{heimspiele:'stadion'}}];
const bereichVon = a => BEREICHE.find(b=>b.reiter.some(([k])=>k===a) || (b.ohne && a in b.ohne)) || BEREICHE[0];
// Zahl am Reiter: dort wartet eine Entscheidung
const REITER_ZAHL = {presse:()=>presseAnfrage(S) ? 1 : 0, vorstand:()=>vorstandZahl(), verkaufen:()=>(S.angebote||[]).length, vertraege:()=>S.spieltag>=WINTER ? auslaufende().length : 0, fans:()=>(fanpostKarte() ? 1 : 0) + (!amSpieltag(S) && ideenFrist(S,vereinVon(S,S.eigen)) ? 1 : 0), jugend:()=>probeOffen(jugendHier()), medizin:()=>medOffen(S).length};
// Abgeschaltete Teile des Spiels haben keinen Reiter
const REITER_DA = {national:()=>nmAn(S)};
// Alles, was dem Trainer gehört und nicht dem Verein, liegt hinter dem Kopf neben dem Zahnrad: [Name, eingeschaltet, wartende Entscheidungen]
const TRAINERSEITEN = {
  trainerprofil:['Profil', ()=>coachAn(S), ()=>kursOffen(S) ? 1 : 0],
  privat:['Zuhause', ()=>true, ()=>heimFall() ? 1 : 0],
  nationaltrainer:['Nationaltrainer', ()=>nmAn(S), ()=>ntAufgaben().length]};
const trainerTeile = () => Object.entries(TRAINERSEITEN).filter(([k,[,an]])=>k===ansicht || an()).map(([k,[name,an,zahl]])=>({k, name, n:an() ? zahl() : 0}));
// Der Kopf öffnet die Seite, auf der etwas wartet, sonst die erste
const trainerZiel = l => (l.find(x=>x.n) || l[0]).k;
const trainerLeiste = () => { const l = trainerTeile(); return !(ansicht in TRAINERSEITEN) || l.length<2 ? '' : `<div class="reihe suchpos landwahl">${l.map(x=>`<button class="knopf ${x.k===ansicht?'voll':''}" data-nav="${x.k}" ${x.k===ansicht?'aria-current="page"':''}>${x.name}${x.n?`<b class="mzahl">${x.n}</b>`:''}</button>`).join('')}</div>`; };
function trainerKnopf(an){ const l = trainerTeile(), n = l.reduce((a,x)=>a+x.n, 0);
  return `<button data-nav="${trainerZiel(l)}" class="zahnrad ${an?'an':''}" aria-label="Trainer">${symbol('trainer')}${n?`<b class="mzahl">${n}</b>`:''}</button>`; }
const auslaufende = () => spielerVon(S,S.eigen).filter(p=>laeuftAus(S,p)).sort((a,c)=>c.staerke-a.staerke);

function leisteTeil(){
  const hier = bereichVon(ansicht), n = aufgaben().filter(x=>x[4]!==undefined).length; // Zahl am Büro: Fragen, die sonst verfallen
  return BEREICHE.map(b=>`<button data-nav="${b.reiter[0][0]}" class="${b===hier?'an':''}">${symbol(b.bild)}${b.name}${b===BEREICHE[0] && n ? `<b class="mzahl" aria-label="${n} Fragen mit Frist">${n}</b>` : ''}</button>`).join('');
}
function reiterTeil(){
  if(ansicht==='woche' || ansicht==='planung' || ansicht==='winter' || ansicht==='sommer') return ''; // geführte Seiten brauchen den Platz
  const b = bereichVon(ansicht), an = b.ohne && ansicht in b.ohne ? b.ohne[ansicht] : ansicht;
  return `<div class="haupt ${b===BEREICHE[0] || b.reiter.length>4?'eng':''}">${b.reiter.filter(([k])=>!REITER_DA[k] || REITER_DA[k]()).map(([k,t])=>{ const n = REITER_ZAHL[k] ? REITER_ZAHL[k]() : 0;
    return `<button data-nav="${k}" class="${k===an?'an':''}" ${k===an?'aria-current="page"':''}>${t}${n?`<b class="mzahl">${n}</b>`:''}</button>`; }).join('')}${b===BEREICHE[0]?`${trainerKnopf(an==='trainer')}<button data-nav="optionen" class="zahnrad ${an==='optionen'?'an':''}" aria-label="Optionen">${symbol('zahnrad')}</button>`:''}</div>${trainerLeiste()}`;
}

// ----- Kader, Reiter „Verträge“ -----
function vertraegeSeite(){
  const kader = spielerVon(S,S.eigen).filter(p=>!p.leihe), endet = auslaufende(), rest = kader.filter(p=>!endet.includes(p)).sort((a,c)=>a.vertragBis-c.vertragBis || c.staerke-a.staerke);
  const zeile = p => { const auf = p.id===gWahl, fest = p.ende || p.frei;
    return `<button class="zeile ${auf?'an':''}" data-vwahl="${p.id}" aria-expanded="${auf}">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · Moral ${MORAL[p.moral]} · ${euro(p.gehalt)} im Jahr</span>${(l=>l.length?`<br><span class="info">${l.map(esc).join(' · ')}</span>`:'')(klStand(p))}${fest?`<br><span class="info minus">${p.ende?'hört nach dieser Saison auf':'wechselt im Sommer ablösefrei'}</span>`:''}</span>
      <span class="st">${vertragJahr(p.vertragBis)}<small>Stärke ${sk(p.staerke)}</small></span><span>${auf?'▴':'▾'}</span></button>${auf?`<div style="padding:4px 10px 14px">${fest?'<p class="leise">Hier gibt es nichts mehr zu verhandeln.</p>':`<p class="leise">Er fordert etwa ${euro(vertragForderung(S,p))} im Jahr und denkt an ${jahreText(verlaengerungWunsch(S,p))} ab Sommer.</p>${terminWahl(p,'vertrag')}`}</div>`:''}`; };
  return `<div class="raster wert"><div class="karte"><p class="leise">Laufen im Sommer aus</p><p class="zahl ${endet.length?'minus':''}">${endet.length}</p></div>
    <div class="karte"><p class="leise">Gehälter pro Saison</p><p class="zahl">${mio(gehaltKader(S,S.eigen)+gehaltVerliehen(S,S.eigen))}</p></div></div>
  <p class="leise">Spieler antippen und ein Vertragsgespräch vereinbaren. Je Gespräch machst du ein Angebot, lehnt er ab, braucht ihr einen neuen Termin.</p>
  ${endet.length?`<h3>Laufen zum Saisonende aus</h3><div class="karte liste">${endet.map(zeile).join('')}</div><p class="leise">Ohne Verlängerung gehen sie am 30. Juni ablösefrei.</p>`:''}
  <h3>${endet.length?'Alle anderen':'Alle Verträge'}</h3><div class="karte liste">${rest.map(zeile).join('')}</div>`;
}

// ----- Liga, Reiter „Spieltag“: alle Ergebnisse zum Blättern -----
let spieleTag = null; // null heißt: der letzte gespielte Spieltag
function spieleSeite(){
  const jetzt = Math.min(S.spieltag, SPIELTAGE), t = spieleTag || Math.max(1, S.letzterSpieltag||1), d = datumVon(S,t), runde = S.spiele.filter(s=>s.t===t);
  const fertig = s => s.th!==null && !(amSpieltag(S) && !pokalDran(S) && s.t===S.spieltag);
  return `<div class="reihe" style="justify-content:space-between;margin-bottom:8px"><button class="knopf" data-stag="${t-1}" ${t<=1?'disabled':''} aria-label="Vorheriger Spieltag">‹</button><span class="mitte"><b style="font-size:20px">${t}. Spieltag</b><br><span class="leise">${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}</span></span><button class="knopf" data-stag="${t+1}" ${t>=SPIELTAGE?'disabled':''} aria-label="Nächster Spieltag">›</button></div>
  <div class="karte" style="padding:6px 8px"><table class="erg">${runde.map(s=>`<tr class="${s.h===S.eigen||s.g===S.eigen?'eigen':''}"><td>${vname(s.h,1)}${mensch(s.h)}${wp(s.h)}</td><td>${fertig(s)?`${s.th}:${s.tg}`:'–'}</td><td>${wp(s.g)}${vname(s.g,1)}${mensch(s.g)}</td></tr>`).join('')}</table></div>
  <div class="reihe">${t===S.letzterSpieltag?'<button class="knopf voll" data-nav="spieltag">Mein Spielbericht</button>'+(rueckZu(t) ? '<button class="knopf" data-rueck="liga">Elf des Spieltags</button>' : ''):''}${t!==jetzt?`<button class="knopf" data-stag="${jetzt}">Zum ${jetzt}. Spieltag</button>`:''}</div>`;
}
function aufbauKlick(d){
  if(d.vwahl){ gWahl = gWahl===d.vwahl ? null : d.vwahl; renderHalten(); return true; }
  if(d.stag){ spieleTag = begrenzt(+d.stag, 1, SPIELTAGE); renderHalten(); return true; }
  return false;
}
