// ================= Ausland: Ligaauswahl über der Tabelle, Vereine und die Suche im Markt =================
let tabLand = '', tabVerein = null;
// Aus dem Ausland betrachtet reicht „2. Liga“ für die deutsche nicht
const fremdeDeutsche = k => DEUTSCH.includes(k) && !DEUTSCH.includes(ligaKey(S));
const ligaLang = k => `${fremdeDeutsche(k) ? 'Deutschland, ' : ''}${LAND[k].name}`;
const landKurz = v => v ? (LAENDER.includes(v.land) ? v.land : `${fremdeDeutsche(v.land) ? 'GER, ' : ''}${LAND[v.land].kurz}`) : '';
const landText = vid => istAusland(vid) ? ` (${landKurz(auslandVerein(S,vid))})` : '';
// Vereinsname als Knopf ins Profil, für beide Welten
const auslandKnopf = vid => `<button class="tknopf" data-averein="${vid}">${wp(vid)}<span>${vname(vid,1)}</span></button>`;

// ----- Liga, Reiter „Tabelle“ -----
const ligaWahl = () => { const knopf = k => `<button class="knopf ${(tabLand||ligaKey(S))===k?'voll':''}" data-tland="${k===ligaKey(S)?'hier':k}">${ligaLang(k)}</button>`;
  const P = pyramide(ligaKey(S));
  return [...(P===DEUTSCH ? [] : [P]), DEUTSCH, LAENDER.filter(k=>!P.includes(k))].map(l=>`<div class="reihe suchpos landwahl">${l.map(knopf).join('')}</div>`).join(''); };
// Wofür ein Tabellenplatz steht: 'me' Meister, 'cl', 'clq', 'el', 'ecq' Europa, 'auf', 'po' nach oben, 'rel', 'ab' nach unten oder ''. Farben: .z-… in css/style.css
const tabZone = (liga, platz) => platz===1 && EUROPLATZ[liga] ? 'me' : platzFolge(liga, platz)||euroPlatz(S, liga, platz);
// Klassen einer Zeile. An jeder Grenze steht eine Linie in der Farbe des Bereichs, den sie abtrennt: unten die des Abstiegs, sonst die des besseren Platzes
const zoneZeile = (zone, platz, n) => { const z = zone(platz), u = platz<n ? zone(platz+1) : z; return `z-${z||'kein'}${u!==z ? ` tgrenze l-${['rel','ab'].includes(u) ? u : z||u}` : ''}`; };
// Erste Spalte: Plätze gewonnen (Pfeil hoch), verloren (Pfeil runter) oder gleich (Punkt). vor: Tabelle einen Spieltag früher oder null
const PBEW_KOPF = '<th class="pbew" aria-label="Veränderung"></th>';
const platzBew = (vor, id, platz) => { const alt = vor ? platzVon(vor, id) : 0, d = alt-platz; if(!alt) return '<td class="pbew"></td>';
  const text = d ? `${Math.abs(d)} ${Math.abs(d)===1?'Platz':'Plätze'} ${d>0?'gewonnen':'verloren'}` : 'Platz gehalten';
  return `<td class="pbew ${d>0?'hoch':d<0?'runter':''}"><span role="img" aria-label="${text}" title="${text}">${d>0?'▲':d<0?'▼':'●'}</span></td>`; };
// Legende: gleiche Plätze nebeneinander werden zu einem Eintrag. text: Name je Bereich
const zoneLegende = (zone, n, text) => { const l = []; for(let p=1;p<=n;p++){ const z = zone(p), v = l.at(-1); if(v && v[0]===z) v[2] = p; else l.push([z,p,p]); }
  return `<div class="tzonen">${l.filter(([z])=>z).map(([z,a,b])=>`<span class="z-${z}"><i></i><b>${a===b ? a : `${a}–${b}`}</b> ${text[z]}</span>`).join('')}</div>`; };
const folgeLegende = liga => { const P = pyramide(liga), i = P.indexOf(liga), oben = GRENZEN[P[i-1]]||{}, E = EURO;
  return zoneLegende(p=>tabZone(liga, p), GROESSE[liga], {me:`Meister und ${E.cl.name}`, cl:E.cl.name, clq:`${E.cl.name}, Qualifikation`, el:E.el.name, ecq:`${E.ec.name}, Qualifikation`,
    auf:'Aufstieg', po:`${oben.po ? 'Playoffs' : 'Relegation'} um den Aufstieg`, rel:GRENZEN[liga].out ? 'Abstiegsspiel bei weniger als fünf Punkten Abstand' : 'Relegation gegen den Abstieg', ab:`Abstieg${P[i+1] || !i ? '' : ` in die ${POKALE[P[0]].amateur}`}`}); };
const folgeText = platz => { const w = folgeAmEnde(S, S.eigen, platz); return w==='auf' ? ' <b class="U">Aufgestiegen!</b>' : w==='ab' ? ' <b class="U">Abstiegsplatz.</b>' : ''; };
function auslandLigaSeite(){
  if(tabVerein && ligaVon(S,tabVerein)) return auslandVereinTeil(tabVerein);
  const L = ligaIn(S, tabLand), tab = auslandTabelle(L), vor = auslandTabelleVor(L), tor = L.sp.filter(z=>z[AZ.tore]>0).sort((a,b)=>b[AZ.tore]-a[AZ.tore]).slice(0,5);
  const news = S.welt.news.filter(x=>[x[4],x[5]].some(id=>(vereinVon(S,id)||{}).land===tabLand)).slice(0,6);
  return `${ligaWahl()}<div class="karte" style="padding:6px 8px"><table class="liga"><thead><tr>${PBEW_KOPF}<th class="r">Pl.</th><th>Verein</th><th class="r">Sp</th><th class="r weg">S</th><th class="r weg">U</th><th class="r weg">N</th><th class="r weg">Tore</th><th class="r">Diff</th><th class="r">Pkt</th></tr></thead><tbody>
  ${tab.map((r,i)=>`<tr class="${zoneZeile(p=>tabZone(tabLand,p), i+1, tab.length)}">${platzBew(vor, r.id, i+1)}<td class="r platz">${i+1}</td><td>${auslandKnopf(r.id)}</td><td class="r">${r.sp}</td><td class="r weg">${r.s}</td><td class="r weg">${r.u}</td><td class="r weg">${r.n}</td><td class="r weg">${r.tp}:${r.tm}</td><td class="r">${vz(r.tp-r.tm)}</td><td class="r"><b>${r.pkt}</b></td></tr>`).join('')}</tbody></table></div>
  ${folgeLegende(tabLand)}<p class="leise">${euroHinweis(tabLand)}Verein antippen für den Kader.</p>
  <div class="reihe"><button class="knopf voll" data-asuche="${tabLand}">Spieler ${LAND[tabLand].in} suchen</button></div>
  ${tor.length?`<div class="karte"><h3>Torjäger</h3>${tor.map(z=>`<p><b>${z[AZ.tore]}</b> ${esc(z[AZ.vor])} ${esc(z[AZ.name])} <span class="leise">${esc(kurzname(auslandVerein(S,'a'+z[AZ.v]), S.vereine))}</span></p>`).join('')}</div>`:''}
  ${news.length?`<div class="karte"><h3>Wechsel zwischen ${LAENDER.includes(tabLand) ? '' : 'der '}${ligaLang(tabLand)} und unserer Liga</h3>${news.map(([s,,nm,pos,von,nach])=>`<p>${esc(nm)} (${pos}): ${esc(vereinVon(S,von).name)} zu ${esc(vereinVon(S,nach).name)} <span class="leise">${saisonText(s)}</span></p>`).join('')}</div>`:''}
  ${L.letzt.length?`<details class="karte"><summary>Ergebnisse vom ${L.t}. Spieltag</summary><table class="erg">${L.letzt.map(([h,g,a,b])=>`<tr><td>${vname(h,1)}${wp(h)}</td><td>${a}:${b}</td><td>${wp(g)}${vname(g,1)}</td></tr>`).join('')}</table></details>`:''}
  ${L.chronik.length?`<div class="karte"><h3>Frühere Meister</h3>${L.chronik.slice().reverse().map(([s,id,pkt,nm,t])=>`<p>${saisonText(s)}: ${esc(vereinVon(S,id).name)}, ${pkt} Punkte${nm?`. Torjäger ${esc(nm)} mit ${t} Toren`:''}</p>`).join('')}</div>`:''}`;
}
function auslandVereinTeil(vid){
  const v = auslandVerein(S,vid), L = ligaVon(S,vid), i = auslandTabelle(L).findIndex(r=>r.id===vid), k = auslandListe(L.land).filter(x=>x.z[AZ.v]===+vid.slice(1)).sort((a,b)=>ORD[a.z[AZ.pos]]-ORD[b.z[AZ.pos]] || b.wert-a.wert);
  return `<div class="reihe"><button class="knopf" data-averein="alle">‹ ${ligaLang(L.land)}, alle Vereine</button></div>
  <div class="tafel kopf">${wappen(v)}<div><h3 style="margin:0;font-size:28px">${esc(v.name)}</h3><span class="leise">${ligaLang(L.land)} · ${v.plaetze.toLocaleString('de-DE')} Plätze · Ansehen ${v.ansehen}${k.length?` · Ø ${komma(mittel(k.map(x=>x.z[AZ.alt])))} Jahre`:''}</span></div>${i>=0?`<div class="rang"><b>${i+1}.</b>${v.b[1]*3+v.b[2]} Punkte</div>`:''}</div>
  ${i<0?'<div class="karte"><p class="leise">Der Verein spielt zurzeit eine Klasse tiefer, dort schickt niemand Beobachter hin.</p></div>':''}
  ${k.length?`<h3>Kader</h3><p class="leise">${auslandErklaerung()}</p><div class="karte liste">${k.map(x=>auslandZeileTeil(x, true)).join('')}</div>`:''}`;
}

// ----- Spieler im Ausland: x = {id, z: Zeile, da: genau bekannt, wert: Stärke oder Mitte der Schätzung, s: Schätzung} -----
function auslandListe(land){
  const alle = !land || land==='alle', zeilen = S.welt.ligen.filter(L=>alle || L.land===land).flatMap(L=>L.sp), voll = S.spieler.filter(p=>istAusland(p.verein) && (alle || auslandVerein(S,p.verein).land===land));
  const kennen = pid => (n=>n!==undefined && n<=jetzt)((S.beob||{})[pid]), jetzt = zeitNr(S), bau = (z, da) => { const s = da ? null : auslandSchaetzung(S,z); return {id:'p'+z[0], z, da, s, wert:da ? z[AZ.st] : s.mitte}; };
  return [...zeilen.map(z=>bau(z, kennen('p'+z[0]))), ...voll.map(p=>bau(auslandSchlank(p), !!p.hist || kennen(p.id)))];
}
const auslandErklaerung = () => { const st = stabVon(S).scout, b = BALANCE.ausland; return `Fremde Ligen kennst du nur vom Hörensagen: Statt der Stärke siehst du eine Spanne. ${st ? `${STAB.scout.namen[st-1]} kann ${b.plaetze[st]} Spieler gleichzeitig beobachten und berichtet nach ${b.dauer[st]===1?'einem Spieltag':b.dauer[st]+' Spieltagen'}` : `Ohne Scout könnt ihr nur einen Spieler zur Zeit beobachten, das dauert ${b.dauer[0]} Spieltage`}. Wer beobachtet ist, dem kannst du ein Angebot machen.`; };
const spanne2 = s => { const a = sk(s.von), b = sk(s.bis); return a===b ? String(a) : `${a}–${b}`; };
// Ungefährer Preis, bei Unbekannten aus der Mitte der Schätzung
function auslandPreis(x){ const z = x.z, p = {staerke:Math.round(x.wert), alter:z[AZ.alt], potenzial:x.da ? z[AZ.pot] : Math.round(x.wert)+Math.max(0, 24-z[AZ.alt])}; return aufHalbe(marktwert(p)*1.4*(z[AZ.bis]<=S.saison ? BALANCE.anfrage.vertragEnde : 1)); }
function auslandZeileTeil(x, imVerein){
  const z = x.z, auf = offen===x.id, v = auslandVerein(S,'a'+z[AZ.v]), n = (S.beob||{})[x.id], weg = !x.da && n!==undefined;
  const info = `${z[AZ.alt]} J · ${z[AZ.nat]}${imVerein?'':` · ${esc(kurzname(v, S.vereine))} (${landKurz(v)})`}${z[AZ.tore]?` · ${z[AZ.tore]} ${z[AZ.tore]===1?'Tor':'Tore'}`:''}${x.da?` · ${sterne({staerke:z[AZ.st], potenzial:z[AZ.pot]})}`:''}<br>${x.da?'':'geschätzt '}etwa ${mio(auslandPreis(x))}${z[AZ.bis]<=S.saison?' · Vertrag läuft aus':''}`;
  return `<button class="zeile ${auf?'an':''}" data-azeile="${x.id}" aria-expanded="${auf}">${posTafel(z[AZ.pos])}<span><span class="name">${esc(z[AZ.vor])} ${esc(z[AZ.name])}</span><br><span class="info">${info}</span></span>
    <span class="st" ${x.da?'':'style="white-space:nowrap;font-size:20px"'}>${x.da?sk(z[AZ.st]):spanne2(x.s)}<small>${x.da?'beobachtet':weg?'unterwegs':'geschätzt'}</small></span><span>${auf?'▴':'▾'}</span></button>${auf?auslandDetail(x, v):''}`;
}
function auslandDetail(x, v){
  const p = S.spieler.find(q=>q.id===x.id); if(p && x.da) return statDetail(p);
  const z = x.z, n = (S.beob||{})[x.id], b = BALANCE.ausland, frei = beobPlaetze(S)-beobOffen(S), d = b.dauer[stabVon(S).scout||0], q = p || auslandVoll(z), warten = n!==undefined ? n-zeitNr(S) : 0;
  return `<div class="detail">${naechsterKnopf}<div style="grid-column:1/-1"><div class="fremd"><div class="reihe" style="flex-wrap:nowrap;gap:14px;align-items:center">${portraet(q,'mittel-p')}<p>${POSITION[z[AZ.pos]]} aus ${esc(NATIONEN[z[AZ.nat]][0])}, ${z[AZ.alt]} Jahre, Vertrag bis ${vertragJahr(z[AZ.bis])}. Stärke wohl zwischen ${sk(x.s.von)} und ${sk(x.s.bis)}, über sein Talent weiß hier niemand etwas.</p></div>
    ${warten>0 ? `<p><b>Dein Mann sitzt schon auf der Tribüne.</b> Der Bericht kommt ${warten===1?'nach dem nächsten Spieltag':`in ${warten} Spieltagen`}.</p>` : `<p class="leise">${frei>0 ? `Beobachten kostet nichts und dauert ${d===1?'einen Spieltag':d+' Spieltage'}. ${frei===1?'Ein Platz ist':frei+' Plätze sind'} frei.` : 'Zurzeit sind alle Beobachter unterwegs.'}</p>`}
    <div class="reihe">${warten>0?'':`<button class="knopf voll" data-abeob="${x.id}" ${frei>0?'':'disabled'}>Beobachten</button>`}<button class="knopf" data-adossier="${x.id}">Datenmappe sofort, ${euro(b.dossier)}</button></div></div></div></div>`;
}

// ----- Markt, Reiter „Suche“ -----
const sucheWo = () => `<div class="reihe suchpos"><button class="knopf ${statSuche.land?'':'voll'}" data-asuche="hier">Unsere Liga</button><button class="knopf ${statSuche.land?'voll':''}" data-asuche="alle">Andere Ligen</button></div>`;
const AUSLANDVOR = [['','Alle Spieler'],['beob','Beobachtet'],['talent','Bis 21 Jahre'],['vertrag','Vertrag läuft aus'],['merk','Merkliste']];
const AUSLANDSORT = {staerke:['Stärke', x=>x.wert], preis:['Preis', x=>-x.preis], alter:['Alter', x=>-x.z[AZ.alt]], tore:['Tore', x=>x.z[AZ.tore]]};
function auslandSuche(){
  const f = statSuche, text = f.name.trim().toLowerCase(), maxP = f.preis==='frei' ? freiesGeld(S) : +f.preis||0, maxA = Math.min(+f.alter||99, f.vor==='talent' ? 21 : 99), merk = new Set(S.merkliste||[]), sort = AUSLANDSORT[f.sort] ? f.sort : 'staerke', fg = GRUPPE[f.pos]||'';
  const liste = auslandListe(f.land).filter(x=>{ const z = x.z; return z[AZ.alt]<=maxA && (!f.pos || z[AZ.pos]===f.pos || GRUPPE[z[AZ.pos]]===f.pos) && (!text || `${z[AZ.vor]} ${z[AZ.name]}`.toLowerCase().includes(text))
      && (f.vor==='beob' ? x.da || beobDa(S,x.id) : f.vor==='vertrag' ? z[AZ.bis]<=S.saison : f.vor==='merk' ? merk.has(x.id) : true); })
    .map(x=>({...x, preis:auslandPreis(x)})).filter(x=>!f.preis || x.preis<=maxP).sort((a,b)=>AUSLANDSORT[sort][1](b)-AUSLANDSORT[sort][1](a) || b.wert-a.wert);
  const knopf = (k,t,an) => `<button class="knopf ${an?'voll':''}" data-spos="${k||'alle'}">${t}</button>`, anders = Object.keys(f).some(k=>k!=='land' && f[k]!==SUCHE_LEER[k]) || f.land!=='alle', n = beobOffen(S);
  return `${sucheWo()}<div class="reihe suchpos">${[['','Alle'],['TW','Tor'],['AB','Abwehr'],['MF','Mittelfeld'],['ST','Sturm']].map(([k,t])=>knopf(k,t,fg===k)).join('')}</div>
  ${fg && IN_GRUPPE[fg].length>1 ? `<div class="reihe suchpos">${knopf(fg,'alle',f.pos===fg)}${IN_GRUPPE[fg].map(k=>knopf(k,k,f.pos===k)).join('')}</div>` : ''}
  <div class="suchfelder">${wahlFeld('land', [['alle','Alle Ligen'], ...S.welt.ligen.map(L=>L.land).map(l=>[l,ligaLang(l)])], f.land, 'Land')}${wahlFeld('vor', AUSLANDVOR, f.vor, 'Vorauswahl')}${wahlFeld('sort', Object.entries(AUSLANDSORT).map(([k,x])=>[k,`Sortieren: ${x[0]}`]), sort, 'Sortierung')}
    ${wahlFeld('preis', [['','Preis: alle'],['frei','bezahlbar'],['1000000','bis 1 Mio. €'],['2000000','bis 2 Mio. €'],['4000000','bis 4 Mio. €'],['8000000','bis 8 Mio. €']], f.preis, 'Preis')}${wahlFeld('alter', [['','Alter: alle'],['21','bis 21'],['24','bis 24'],['28','bis 28'],['31','bis 31']], f.alter, 'Alter')}<input type="text" data-ssel="name" value="${esc(f.name)}" placeholder="Name suchen" aria-label="Name suchen" enterkeyhint="search"></div>
  <div class="reihe" style="justify-content:space-between;margin-bottom:8px"><span class="leise">${liste.length===1?'Ein Spieler':liste.length+' Spieler'} · Beobachter: ${n} von ${beobPlaetze(S)} unterwegs</span>${anders?'<button class="knopf" data-akt="suchLeer">Filter löschen</button>':''}</div>
  <div class="karte liste">${liste.slice(0, statZahl).map(x=>auslandZeileTeil(x)).join('') || `<p class="leise" style="padding:12px">${f.vor==='beob' ? 'Noch niemand. Tippe einen Spieler an und schick jemanden hin.' : 'Niemand passt zu diesen Filtern.'}</p>`}</div>
  ${liste.length>statZahl?`<button class="knopf" style="width:100%;margin-bottom:12px" data-akt="suchMehr">Weitere ${Math.min(BALANCE.statistik.zeilen, liste.length-statZahl)} zeigen</button>`:''}
  <p class="leise">${auslandErklaerung()}</p>`;
}
function auslandZeigen(land, vor){ statSuche = {...SUCHE_LEER, land, vor:vor||''}; statZahl = BALANCE.statistik.zeilen; zeige('suche'); }

// ----- Bedienung -----
function auslandKlick(d){
  if(d.pokalsicht){ pokalSicht = d.pokalsicht==='pokal' ? '' : d.pokalsicht; offen = null; renderHalten(); return true; }
  if(d.tland!==undefined){ tabLand = d.tland==='hier' ? '' : d.tland; tabVerein = null; offen = null; renderHalten(); return true; }
  if(d.averein){ const vid = d.averein; if(vid!=='alle') ansichtSetzen('tabelle'); tabVerein = vid==='alle' ? null : vid; if(tabVerein) tabLand = auslandVerein(S,vid).land; offen = null; render(); window.scrollTo(0,0); return true; }
  if(d.asuche){ auslandZeigen(d.asuche==='hier' ? '' : d.asuche); return true; }
  if(d.azeile){ auslandHolen(S, d.azeile); offen = offen===d.azeile ? null : d.azeile; renderHalten(); return true; }
  if(d.abeob){ const r = beobachten(S, d.abeob); speichern(); renderHalten(); melde(r || 'Er bekommt Besuch auf der Tribüne. Der Bericht kommt ins Büro.'); return true; }
  if(d.adossier){ const r = dossierKaufen(S, d.adossier); if(!r) auslandHolen(S, d.adossier); speichern(); renderHalten(); melde(r || 'Die Mappe ist da, 40 Seiten, drei davon nützlich.'); return true; }
  return false;
}
