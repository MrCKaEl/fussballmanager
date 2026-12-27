// ================= Aufbau: Bereiche der Leiste und ihre Reiter =================
// Jede Seite hat genau einen Platz. Eine neue Seite bekommt hier einen Reiter, sonst nirgends. Höchstens vier Reiter je Bereich, mehr passen auf dem Handy nicht.
// Die erste Seite öffnet der Knopf in der Leiste. ohne: Seiten des Bereichs ohne eigenen Reiter und der Reiter, der dabei hell bleibt.
const BEREICHE = [
  {name:'Büro', bild:'buero', reiter:[['buero','Übersicht'],['plan','Kalender'],['vorstand','Vorstand']], ohne:{optionen:'optionen', bericht:'', planung:'', winter:'', sommer:''}},
  {name:'Elf', bild:'elf', reiter:[['elf','Aufstellung'],['taktik','Taktik'],['deckung','Deckung'],['gegner','Gegner']], ohne:{anweisung:'taktik'}},
  {name:'Training', bild:'training', reiter:[['training','Wochenplan'],['einzeln','Individuell'],['gespraeche','Gespräche'],['medizin','Medizin']]},
  {name:'Kader', bild:'kader', reiter:[['kader','Spieler'],['vertraege','Verträge'],['jugend','Jugend']]},
  {name:'Markt', bild:'markt', reiter:[['markt','Kaufen'],['verkaufen','Verkaufen'],['leihen','Leihen'],['suche','Suche']]},
  {name:'Liga', bild:'tabelle', reiter:[['tabelle','Tabelle'],['spiele','Spieltag'],['pokal','Pokal'],['statistik','Statistik']], ohne:{spieltag:'spiele', pokalspiel:'pokal'}},
  {name:'Verein', bild:'stadion', reiter:[['geld','Finanzen'],['fans','Fans'],['stadion','Stadion'],['stab','Personal']], ohne:{heimspiele:'stadion'}}];
const bereichVon = a => BEREICHE.find(b=>b.reiter.some(([k])=>k===a) || (b.ohne && a in b.ohne)) || BEREICHE[0];
// Zahl am Reiter: dort wartet eine Entscheidung
const REITER_ZAHL = {vorstand:()=>vorstandZahl(), verkaufen:()=>(S.angebote||[]).length, vertraege:()=>S.spieltag>=17 ? auslaufende().length : 0, fans:()=>fanpostKarte() ? 1 : 0, jugend:()=>probeOffen(jugendHier()), medizin:()=>medOffen(S).length};
const auslaufende = () => spielerVon(S,S.eigen).filter(p=>laeuftAus(S,p)).sort((a,c)=>c.staerke-a.staerke);

function leisteTeil(){
  const hier = bereichVon(ansicht);
  return BEREICHE.map(b=>`<button data-nav="${b.reiter[0][0]}" class="${b===hier?'an':''}">${symbol(b.bild)}${b.name}</button>`).join('');
}
function reiterTeil(){
  if(ansicht==='woche' || ansicht==='planung' || ansicht==='winter' || ansicht==='sommer') return ''; // geführte Seiten brauchen den Platz
  const b = bereichVon(ansicht), an = b.ohne && ansicht in b.ohne ? b.ohne[ansicht] : ansicht;
  return `<div class="haupt">${b.reiter.map(([k,t])=>{ const n = REITER_ZAHL[k] ? REITER_ZAHL[k]() : 0;
    return `<button data-nav="${k}" class="${k===an?'an':''}" ${k===an?'aria-current="page"':''}>${t}${n?`<b class="mzahl">${n}</b>`:''}</button>`; }).join('')}${b===BEREICHE[0]?`<button data-nav="optionen" class="zahnrad ${an==='optionen'?'an':''}" aria-label="Optionen">${symbol('zahnrad')}</button>`:''}</div>`;
}

// ----- Kader, Reiter „Verträge“ -----
function vertragTeil(p){
  const ford = vertragForderung(S,p), wunsch = verlaengerungWunsch(S,p), opts = []; for(let f=0.8; f<=1.501; f+=0.1) opts.push(Math.round(ford*f/5000)*5000);
  return `<p class="leise" style="margin:8px 0 4px">Vertrag verlängern (Forderung etwa ${euro(ford)} im Jahr, Laufzeit ${jahreText(wunsch)} ab Sommer):</p>
  <div class="reihe"><select id="gJahre" aria-label="Laufzeit" style="flex:1 1 170px">${[1,2,3,4,5].map(j=>`<option value="${j}" ${j===wunsch?'selected':''}>${jahreText(j)}, bis ${vertragJahr(S.saison+j)}</option>`).join('')}</select>
  <select id="gGehalt" aria-label="Gehalt" style="flex:1 1 180px">${opts.map((x,i)=>`<option value="${x}" ${i===2?'selected':''}>${euro(x)} im Jahr</option>`).join('')}</select>
  <button class="knopf voll" data-gpid="${p.id}" data-gespr="vertrag">Anbieten</button></div>`;
}
function vertraegeSeite(){
  const kader = spielerVon(S,S.eigen).filter(p=>!p.leihe), endet = auslaufende(), rest = kader.filter(p=>!endet.includes(p)).sort((a,c)=>a.vertragBis-c.vertragBis || c.staerke-a.staerke);
  const zeile = p => { const auf = p.id===gWahl, fest = p.ende || p.frei;
    return `<button class="zeile ${auf?'an':''}" data-vwahl="${p.id}" aria-expanded="${auf}">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · Moral ${MORAL[p.moral]} · ${euro(p.gehalt)} im Jahr</span>${fest?`<br><span class="info minus">${p.ende?'hört nach dieser Saison auf':'wechselt im Sommer ablösefrei'}</span>`:''}</span>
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
