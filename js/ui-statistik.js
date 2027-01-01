// ================= Seite „Statistik“ mit Vereinen und Bestenlisten, dazu die Spielersuche im Markt =================
const SUCHE_LEER = {pos:'', vor:'', name:'', verein:'', alter:'', preis:'', sort:'staerke', land:''};
let statTab = 'vereine', statVerein = null, statSuche = {...SUCHE_LEER}, statZahl = BALANCE.statistik.zeilen, statAnsicht = 'teile', statSpalte = 0, statBest = 'tore';
const komma = (x, n) => x.toLocaleString('de-DE',{minimumFractionDigits:n===undefined?1:n, maximumFractionDigits:n===undefined?1:n});
const vereinKnopf = (vid, kurz) => `<button class="tknopf" data-sverein="${vid}">${wp(vid)}<span>${kurz ? esc(vereinVon(S,vid).kurz) : vname(vid,1)}</span></button>`;
const wahlFeld = (k, opts, wert, titel) => `<select data-ssel="${k}" aria-label="${titel}">${opts.map(([w,t])=>`<option value="${esc(w)}" ${String(w)===String(wert)?'selected':''}>${esc(t)}</option>`).join('')}</select>`;

function statistikSeite(){
  const r = (k,t) => `<button class="knopf ${statTab===k?'voll':''}" data-stab2="${k}">${t}</button>`;
  return `<div class="reiter">${r('vereine','Vereine')}${r('besten','Bestenlisten')}${coachAn(S) ? r('trainer','Trainer') : ''}</div>
  ${statTab==='vereine' ? (statVerein && S.vereine.some(v=>v.id===statVerein) ? vereinTeil(statVerein) : vereineTeil()) : statTab==='trainer' && coachAn(S) ? wgListe() : bestenTeil()}`;
}

// ----- Kaufen, merken: Knöpfe für fremde Spieler, in der Suche und im Profil -----
function fremdTeil(p){
  if(!S || p.verein===S.eigen || amSpieltag(S) || S.nachspiel || S.uebergabe || !(istAusland(p.verein) || S.vereine.some(v=>v.id===p.verein))) return '';
  const e = (S.markt||[]).find(x=>x.id===p.id), leih = (S.leihmarkt||[]).some(x=>x.id===p.id), nein = e ? '' : anfrageHindernis(S,p), kader = spielerVon(S,p.verein);
  const aus = e && e.vh && e.vh.phase==='aus', preis = anfragePreis(S,p,kader), b = BALANCE.anfrage.streuung;
  const text = aus ? 'Die Verhandlung über ihn ist gescheitert.' : e ? `Er steht auf dem Transfermarkt, der Verein will ${mio(e.vh ? e.vh.ask : e.preis)}.`
    : nein || `Er steht nicht zum Verkauf. Du kannst trotzdem anfragen: Als ${anfrageRolle(p,kader)} dürfte er etwa ${mio(aufHalbe(preis*(1-b)))} bis ${mio(aufHalbe(preis*(1+b)))} kosten${p.vertragBis<=S.saison?', weil sein Vertrag ausläuft, weniger als sonst':''}.`;
  const wahl_ = !!wechselOptionen(S,p).length, zeit = wechselZeit(S,p), ohne = !!p.frei || (wahl_ && (!zeit || wechselFrei(S,p))); // ohne: Anfrage gegen Ablöse passt nicht zum gewählten Zeitpunkt
  const hinweis = !freiZeit(S) || p.frei || wechselFrei(S,p) ? freiTeil(p) : '';
  return `<div class="fremd">${zeitWahl(p)}${hinweis}${ohne ? '' : `<p>${esc(text)}</p>`}${klauselKnopf(p)}${p.frei ? '' : `<p>Wechselwille ${prozent(interesse(S,p))}.</p>`}<div class="reihe">
    ${ohne ? '' : e && !aus ? `<button class="knopf voll" data-smarkt="${p.id}">Zur Verhandlung</button>` : !e && !nein ? `<button class="knopf voll" data-sanfrage="${p.id}">Beim Verein anfragen</button>` : ''}
    ${leih && !e ? '<button class="knopf" data-leihauf="1">Er ist auch zu leihen</button>' : ''}
    <button class="knopf" data-smerken="${p.id}">${gemerkt(S,p.id)?'Von der Merkliste nehmen':'Auf die Merkliste'}</button></div></div>`;
}
// Frühere Saisons eines Spielers
function laufbahnTeil(p){
  const h = (p.hist||[]).filter(x=>x[0]!==S.saison).reverse(); if(!h.length) return '';
  return `<div style="grid-column:1/-1"><b>Laufbahn in der Liga</b>${h.map(([s,vid,n,t,no])=>`${saisonText(s)} ${esc(vereinVon(S,vid).kurz)}: ${n} Spiele, ${t} ${t===1?'Tor':'Tore'}, Ø ${noteText(no/2/n)}`).join('<br>')}</div>`;
}
// Gegenüberstellung mit dem eigenen Besten auf dieser Position
function vergleichTeil(p){
  if(p.verein===S.eigen) return '';
  const wert = q => q.staerke*eignung(q,p.pos), q = spielerVon(S,S.eigen).sort((a,b)=>wert(b)-wert(a))[0]; if(!q) return '';
  const zeile = (t, f, besser) => { const a = f(q), b = f(p), g = besser ? besser(p)-besser(q) : 0; return `<tr><td>${a}</td><th>${t}</th><td class="${g>0.001?'plus':g<-0.001?'minus':''}">${b}</td></tr>`; };
  return `<div style="grid-column:1/-1"><b>Vergleich mit deinem Besten auf ${p.pos}</b><table class="gegenueber"><thead><tr><th>${pname(q)}</th><th></th><th>${pname(p)}</th></tr></thead><tbody>
    ${zeile('Stärke', x=>sk1(x.staerke)+(x===q && eignung(q,p.pos)<1 ? ` (${q.pos})` : ''), x=>x.staerke)}${zeile('Heute', x=>sk1(heute(x)), heute)}${zeile('Talent bis', x=>sk1(Math.max(x.staerke,x.potenzial)), x=>Math.max(x.staerke,x.potenzial))}
    ${zeile('Alter', x=>x.alter)}${zeile('Note', x=>x.sn&&x.sn[0]?noteText(notenSchnitt(x)):'–', x=>-notenSchnitt(x))}${zeile('Tore', x=>(x.sn||[0,0])[1])}${zeile('Gehalt', x=>tsdT(x.gehalt))}</tbody></table></div>`;
}
const statDetail = p => S.mini ? ntProfil(p) : `<div class="detail">${naechsterKnopf}${(x=>x?`<div style="grid-column:1/-1">${x}</div>`:'')(fremdTeil(p))}${vergleichTeil(p)}
  <div><b>Profil</b>${posText(p)}. ${esc(NATIONEN[p.nat][0])}, ${esc(p.charakter)}, Fuß ${p.fuss}${sfText(p)?`, ${sfText(p)}`:''}</div>
  <div><b>Form, Moral, Frische</b>${vz(p.form)}, ${MORAL[p.moral]}, ${Math.round(p.frische)}</div>
  <div><b>Vertrag</b>bis ${vertragJahr(p.vertragBis)}, ${euro(p.gehalt)} im Jahr. Marktwert ${mio(marktwert(p))}</div>
  <div><b>Saison</b>${statText(p)}${p.gelb?` · ${p.gelb} Gelbe`:''}${statusText(p)}</div>${nmProfil(p)}${laufbahnTeil(p)}</div>`;
// Zeile einer Spielerliste, Antippen klappt sie auf. klein: kleine Zeile unter der Stärke, mein: als eigener Spieler hervorheben
const istMeiner = p => p.verein===S.eigen;
const vereinMarke = p => `<span class="${istMeiner(p)?'vmarke':''}">${esc(kurzname(vereinVon(S,p.verein), S.vereine))}${landText(p.verein)}</span>`;
function statZeile(p, klein, zusatz, rechts, mein){
  const auf = offen===p.id;
  return `<button class="zeile ${auf?'an':''} ${mein?'mein':''}" data-sspieler="${p.id}" aria-expanded="${auf}">${posTafel(p.pos)}<span>${spielerName(p)}${gemerkt(S,p.id)?' <span class="U" title="auf der Merkliste">★</span>':''}<br><span class="info">${auchText(p)}${p.alter} J · ${zusatz||''}${statusText(p)}</span></span>
    <span class="st">${rechts===undefined?sk(p.staerke):rechts}<small>${klein}</small></span><span>${auf?'▴':'▾'}</span></button>${auf?statDetail(p):''}`;
}

// ----- Spielersuche über alle Vereine -----
const VORAUSWAHL = [['','Alle Spieler'],['besser','Verstärkung für deine Elf'],['talent','Talente bis 21'],['vertrag','Vertrag läuft aus'],['markt','Auf dem Transfermarkt'],['leihe','Zu leihen'],['merk','Merkliste']];
const SUCHSORT = {staerke:['Stärke', x=>x.p.staerke, x=>`heute ${sk(heute(x.p))}`], talent:['Potenzial', x=>Math.max(x.p.staerke,x.p.potenzial), x=>`bis ${sk(Math.max(x.p.staerke,x.p.potenzial))}`],
  preis:['Preis', x=>-(x.preis||1e12), x=>x.preis?mio(x.preis):'unverkäuflich'], note:['Note', x=>x.p.sn&&x.p.sn[0]>=mindestSpiele(S)?-notenSchnitt(x.p):-99, x=>x.p.sn&&x.p.sn[0]?`Ø ${noteText(notenSchnitt(x.p))}`:'kein Einsatz'],
  tore:['Tore', x=>(x.p.sn||[0,0])[1], x=>`${(x.p.sn||[0,0])[1]} Tore`], alter:['Alter', x=>-x.p.alter, x=>`${x.p.alter} Jahre`], gehalt:['Gehalt', x=>-x.p.gehalt, x=>`${tsdT(x.p.gehalt)}/J.`]};
function sucheListe(){
  const f = statSuche, markt = new Map((S.markt||[]).map(e=>[e.id,e])), leih = new Set((S.leihmarkt||[]).map(e=>e.id)), merk = new Set(S.merkliste||[]), kader = kaderListen(S), mein = kader[S.eigen];
  const form = (FORMATIONEN[vereinVon(S,S.eigen).formation]||FORMATIONEN['4-4-2']).map(r=>LERNPOS[r]||r), schwelle = {}; // Stärke, die der schwächste Stammspieler je Position hat
  Object.keys(BEDARF).forEach(pos=>{ const n = Math.max(1, form.filter(r=>r===pos).length); schwelle[pos] = mein.map(q=>q.staerke*eignung(q,pos)).sort((a,b)=>b-a)[n-1]||0; });
  const text = f.name.trim().toLowerCase(), maxP = f.preis==='frei' ? freiesGeld(S) : +f.preis||0, maxA = +f.alter||99;
  const liste = S.spieler.filter(p=> (f.verein ? p.verein===f.verein : p.verein!==S.eigen) && (!istAusland(p.verein) || f.vor==='merk' || f.vor==='markt') && p.alter<=maxA && (!f.pos || p.pos===f.pos || GRUPPE[p.pos]===f.pos || (f.pos.length===2 && (p.np||[]).includes(f.pos)))
      && (!text || `${p.vorname} ${p.name}`.toLowerCase().includes(text))
      && (!f.vor || (f.vor==='besser' ? p.staerke>schwelle[p.pos] : f.vor==='talent' ? p.alter<=21 && p.potenzial-p.staerke>=4 : f.vor==='vertrag' ? vertragEndet(S,p) && !p.frei : f.vor==='markt' ? markt.has(p.id) : f.vor==='leihe' ? leih.has(p.id) : merk.has(p.id))))
    .map(p=>{ const e = markt.get(p.id), frei = freiZuHaben(S,p); return {p, e, frei, preis: frei ? freiHandgeld(p) : nurAbloesefrei(S,p) || istMensch(S,p.verein) || p.leihe || p.ende ? 0 : e ? (e.vh ? e.vh.ask : e.preis) : anfragePreis(S,p,kader[p.verein])}; })
    .filter(x=>!maxP && !f.preis || x.preis && x.preis<=maxP);
  const wert = SUCHSORT[f.sort][1]; return liste.map(x=>[wert(x), x]).sort((a,b)=>b[0]-a[0] || b[1].p.staerke-a[1].p.staerke).map(x=>x[1]);
}
function sucheTeil(){
  if(statSuche.land) return auslandSuche();
  const f = statSuche, liste = sucheListe(), fg = GRUPPE[f.pos]||'', knopf = (k,t,an) => `<button class="knopf ${an?'voll':''}" data-spos="${k||'alle'}">${t}</button>`, klein = SUCHSORT[f.sort][2], anders = Object.keys(f).some(k=>f[k]!==SUCHE_LEER[k]);
  const zeigen = liste.slice(0, statZahl);
  return `${sucheWo()}<div class="reihe suchpos">${[['','Alle'],['TW','Tor'],['AB','Abwehr'],['MF','Mittelfeld'],['ST','Sturm']].map(([k,t])=>knopf(k,t,fg===k)).join('')}</div>
  ${fg && IN_GRUPPE[fg].length>1 ? `<div class="reihe suchpos">${knopf(fg,'alle',f.pos===fg)}${IN_GRUPPE[fg].map(k=>knopf(k,k,f.pos===k)).join('')}</div>` : ''}
  <div class="suchfelder">${wahlFeld('vor', VORAUSWAHL, f.vor, 'Vorauswahl')}${wahlFeld('sort', Object.entries(SUCHSORT).map(([k,x])=>[k,`Sortieren: ${x[0]}`]), f.sort, 'Sortierung')}
    ${wahlFeld('preis', [['','Preis: alle'],['frei','bezahlbar'],['500000','bis 0,5 Mio. €'],['1000000','bis 1 Mio. €'],['2000000','bis 2 Mio. €'],['4000000','bis 4 Mio. €'],['8000000','bis 8 Mio. €']], f.preis, 'Preis')}${wahlFeld('alter', [['','Alter: alle'],['21','bis 21'],['24','bis 24'],['28','bis 28'],['31','bis 31']], f.alter, 'Alter')}
    ${wahlFeld('verein', [['','Alle anderen Vereine'], ...S.vereine.slice().sort((a,b)=>a.name.localeCompare(b.name,'de')).map(v=>[v.id, v.name])], f.verein, 'Verein')}<input type="text" data-ssel="name" value="${esc(f.name)}" placeholder="Name suchen" aria-label="Name suchen" enterkeyhint="search"></div>
  <div class="reihe" style="justify-content:space-between;margin-bottom:8px"><span class="leise">${liste.length===1?'Ein Spieler':liste.length+' Spieler'}${f.vor==='besser'?', stärker als der schwächste Stammspieler auf ihrer Position':''}</span>${anders?'<button class="knopf" data-akt="suchLeer">Filter löschen</button>':''}</div>
  <div class="karte liste">${zeigen.map(x=>statZeile(x.p, klein(x), `${vereinMarke(x.p)} · ${sterne(x.p)}<br>${x.p.verein===S.eigen ? `Marktwert ${mio(marktwert(x.p))}` : x.p.frei ? `wechselt im Sommer zu ${esc(kurzname(vereinVon(S,x.p.frei.nach), S.vereine))}` : x.frei ? `<span class="plus">im Sommer ablösefrei</span>, Handgeld etwa ${mio(x.preis)}` : !x.preis ? 'nicht zu kaufen' : x.e ? `<span class="plus">auf dem Markt für ${mio(x.preis)}</span>` : `etwa ${mio(x.preis)}`}${vertragEndet(S,x.p) && !x.frei && !x.p.frei?' · Vertrag läuft aus':''}`, undefined, istMeiner(x.p))).join('') || `<p class="leise" style="padding:12px">${f.vor==='merk' && !(S.merkliste||[]).length ? 'Deine Merkliste ist leer. Spieler setzt du im aufgeklappten Profil darauf und bekommst eine Meldung, sobald ihr Verein sie abgeben will.' : 'Niemand passt zu diesen Filtern.'}</p>`}</div>
  ${liste.length>statZahl?`<button class="knopf" style="width:100%;margin-bottom:12px" data-akt="suchMehr">Weitere ${Math.min(BALANCE.statistik.zeilen, liste.length-statZahl)} zeigen</button>`:''}
  <p class="leise">Antippen zeigt Vergleich, Preis und Knöpfe. „Etwa“ ist eine Schätzung: Für Leistungsträger verlangen Vereine fast das Doppelte des Marktwerts, für Ergänzungsspieler den Marktwert.</p>`;
}

// ----- Alle Vereine im Vergleich. Spalten: [Titel, Wert, Anzeige, kleiner ist besser] -----
const quote = (a, b) => b ? a/b : 0;
const spielSpalten = k => [['Pkt', x=>x[k].pkt+(x[k].tp-x[k].tm)/1000, x=>x[k].pkt], ['S-U-N', x=>x[k].s, x=>`${x[k].s}-${x[k].u}-${x[k].n}`], ['Tore', x=>x[k].tp, x=>`${x[k].tp}:${x[k].tm}`]];
// Veränderung des Ansehens seit der vorletzten Saison, null solange noch keine gewertet ist
const rufWandel = vid => { const h = vereinVon(S,vid).ruf||[]; return h.length>1 ? h.at(-1)[1]-h.at(-2)[1] : null; };
const rufText = d => d===null ? '–' : d ? `<span class="${d>0?'plus':'minus'}">${vz(d)}</span>` : '±0';
const ANSICHTEN = {
  teile:['Stärke nach Mannschaftsteil', ['TW','AB','MF','ST'].map(g=>[{TW:'Tor',AB:'Abw.',MF:'Mitte',ST:'Sturm'}[g], x=>x.teil[g], x=>sk1(x.teil[g])])],
  kader:['Kader', [['Stärke', x=>x.staerke, x=>sk1(x.staerke)], ['Alter', x=>x.alter, x=>komma(x.alter), true], ['Wert', x=>x.wert, x=>`${komma(x.wert/1e6)} Mio.`]]],
  form:['Form, letzte 5 Spiele', spielSpalten('form')], heim:['Heimtabelle', spielSpalten('heim')], gast:['Auswärtstabelle', spielSpalten('gast')],
  tore:['Tore und Gegentore', [['Tore', x=>quote(x.ges.tp,x.ges.sp), x=>komma(quote(x.ges.tp,x.ges.sp))], ['Gegen', x=>quote(x.ges.tm,x.ges.sp), x=>komma(quote(x.ges.tm,x.ges.sp)), true], ['Zu null', x=>x.zuNull, x=>x.zuNull]]],
  ansehen:['Ansehen', [['Ansehen', x=>vereinVon(S,x.id).ansehen, x=>vereinVon(S,x.id).ansehen], ['Letzte Saison', x=>rufWandel(x.id)||0, x=>rufText(rufWandel(x.id))]]],
  zuschauer:['Zuschauer', [['Schnitt', x=>quote(x.z,x.heim.sp), x=>Math.round(quote(x.z,x.heim.sp)).toLocaleString('de-DE')], ['Voll', x=>quote(x.z,x.plaetze), x=>prozent(quote(x.z,x.plaetze))]]]};
function vereineTeil(){
  const z = ligaZahlen(S), [, spalten] = ANSICHTEN[statAnsicht], i = Math.min(statSpalte, spalten.length-1), [, wert, , klein] = spalten[i], liste = Object.values(z).sort((a,b)=>klein ? wert(a)-wert(b) : wert(b)-wert(a)), sp = spielVon(S,S.eigen), geg = sp && (sp.h===S.eigen?sp.g:sp.h);
  return `<div class="suchfelder zwei">${wahlFeld('ansicht', Object.entries(ANSICHTEN).map(([k,x])=>[k,x[0]]), statAnsicht, 'Ansicht')}${z[geg]?`<button class="knopf" data-sverein="${geg}">Nächster Gegner: ${esc(kurzname(vereinVon(S,geg), S.vereine))}</button>`:''}</div>
  <div class="karte" style="padding:6px 8px"><table class="liga stat"><thead><tr><th class="r">Pl.</th><th>Verein</th>${spalten.map(([t],j)=>`<th class="r"><button class="tkopf ${j===i?'an':''}" data-sspalte="${j}">${t}</button></th>`).join('')}</tr></thead><tbody>
  ${liste.map((x,n)=>`<tr class="${x.id===S.eigen?'eigen':''}"><td class="r platz">${n+1}</td><td>${vereinKnopf(x.id)}</td>${spalten.map(([,,f],j)=>`<td class="r">${j===i?`<b>${f(x)}</b>`:f(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="leise">Verein antippen für das ganze Profil, Spaltenkopf antippen zum Sortieren.${statAnsicht==='teile'?' Gezählt werden der beste Torwart, die vier besten Verteidiger und Mittelfeldspieler und die zwei besten Stürmer, ohne Form und Taktik.':statAnsicht==='kader'?' Stärke im Schnitt der besten 14 Spieler.':statAnsicht==='ansehen'?' Das Ansehen folgt nach jeder Saison dem Tabellenplatz.':statAnsicht==='tore'?' Tore und Gegentore je Spiel.':''}</p>`;
}

// ----- Ein Verein im Profil -----
function vereinTeil(vid){
  const z = ligaZahlen(S), x = z[vid], ich = z[S.eigen], v = vereinVon(S,vid), eigen = vid===S.eigen, tab = tabelle(S), platz = tab.findIndex(r=>r.id===vid)+1, sp = spielVon(S,S.eigen), geg = sp && [sp.h,sp.g].includes(vid) && !eigen;
  const rang = (f, klein) => `Rang ${rangIn(z, vid, f, klein)}`, text = auffaelligkeiten(S, z, vid), alt = (S.chronik||[]).slice().reverse();
  const vgl = (t, f, zahl, max, klein) => eigen ? `<div class="vgl eins"><small>${t}, ${rang(f,klein)}</small><span><b>${zahl(f(x))}</b></span><span class="rr"><i style="width:${Math.round(begrenzt(f(x)/max,0,1)*100)}%"></i></span></div>`
    : `<div class="vgl"><small>${t}, ${rang(f,klein)}</small><span><b>${zahl(f(ich))}</b></span><span class="l"><i style="width:${Math.round(begrenzt(f(ich)/max,0,1)*100)}%"></i></span><span class="rr"><i style="width:${Math.round(begrenzt(f(x)/max,0,1)*100)}%"></i></span><span><b>${zahl(f(x))}</b></span></div>`;
  const teil = (t, g) => vgl(t, y=>skW(y.teil[g]), komma, 15), bilanz = (t, o) => `<tr><td>${t}</td><td class="r">${o.sp}</td><td class="r">${o.s}-${o.u}-${o.n}</td><td class="r">${o.tp}:${o.tm}</td><td class="r"><b>${o.pkt}</b></td></tr>`;
  const maxV = Math.max(1, ...x.vtTor, ...x.vtGegen), viertel = ['1–15','16–30','31–45','46–60','61–75','76–90'];
  const kader = x.kader.slice().sort((a,b)=>ORD[a.pos]-ORD[b.pos] || b.staerke-a.staerke);
  return `<div class="suchfelder zwei"><button class="knopf" data-sverein="alle">‹ Alle Vereine</button>${wahlFeld('profil', S.vereine.slice().sort((a,b)=>a.name.localeCompare(b.name,'de')).map(y=>[y.id,y.name]), vid, 'Verein')}</div>
  <div class="tafel kopf">${wappen(v)}<div><h3 style="margin:0;font-size:28px">${esc(v.name)}</h3><span class="leise">${v.plaetze.toLocaleString('de-DE')} Plätze · ${x.kader.length} Spieler · Ø ${komma(x.alter)} Jahre · Kaderwert ${mio(x.wert)} · Ansehen ${v.ansehen} (Rang ${ansehenRang(S,vid)})</span></div><div class="rang"><b>${platz}.</b>${x.ges.pkt} Punkte</div></div>
  ${geg?`<div class="karte warn"><p>Euer nächster Gegner. Wie er wohl spielt, steht im ${stabVon(S).scout?'Scoutbericht':'Gegnerbericht'}.</p><button class="knopf voll" data-nav="gegner">${stabVon(S).scout?'Scoutbericht':'Gegnerbericht'}</button></div>`:''}
  ${eigen||istMensch(S,vid)?'':`<div class="karte"><h3>Trainer</h3>${trainerKopf(v, trainerVon(S,v))}<p>${TRAINERTYP[v.trainer.c].text}</p><p class="leise">${trainerBilanz(v.trainer)}</p></div>`}
  ${text.length?`<div class="karte"><h3>Was auffällt</h3>${text.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:''}
  <div class="raster"><div class="karte"><h3>${eigen?'Stärke in der Liga':`Wir gegen ${esc(kurzname(v, S.vereine))}`}</h3>${eigen?'':`<p class="leise mitte">links wir, rechts sie mit ihrem Rang in der Liga</p>`}${teil('Tor','TW')}${teil('Abwehr','AB')}${teil('Mittelfeld','MF')}${teil('Sturm','ST')}
      ${x.ges.sp ? vgl('Tore je Spiel', y=>quote(y.ges.tp,y.ges.sp), komma, 3)+vgl('Gegentore je Spiel', y=>quote(y.ges.tm,y.ges.sp), komma, 3, true) : ''}</div>
    <div class="karte"><h3>Bilanz</h3>${x.ges.sp?`<table class="bilanz"><thead><tr><th></th><th class="r">Sp</th><th class="r">S-U-N</th><th class="r">Tore</th><th class="r">Pkt</th></tr></thead><tbody>${bilanz('Gesamt',x.ges)}${bilanz('Zu Hause',x.heim)}${bilanz('Auswärts',x.gast)}</tbody></table>
      <p>${x.letzte.map(l=>`<span class="marke ${l.e}">${l.e}</span>`).join('')}</p><p class="leise">Zu null ${x.zuNull}, ohne eigenes Tor ${x.ohneTor}. Zuschauer im Schnitt ${Math.round(quote(x.z,x.heim.sp)).toLocaleString('de-DE')}.</p>`:'<p class="leise">Noch keine Spiele in dieser Saison.</p>'}</div>
    ${x.ges.sp?`<div class="karte"><h3>Wann die Tore fallen</h3><p class="leise mitte">links geschossen, rechts kassiert</p>${viertel.map((t,i)=>`<div class="vgl"><small>${t}. Minute</small><span><b>${x.vtTor[i]}</b></span><span class="l"><i style="width:${Math.round(x.vtTor[i]/maxV*100)}%"></i></span><span class="rr"><i style="width:${Math.round(x.vtGegen[i]/maxV*100)}%"></i></span><span><b>${x.vtGegen[i]}</b></span></div>`).join('')}</div>`:''}</div>
  <h3>Kader</h3><div class="karte liste">${kader.map(p=>statZeile(p, `heute ${sk(heute(p))}`, `${sterne(p)} · ${statText(p)}`)).join('')}</div>
  ${x.spiele.length?`<details class="karte"><summary>Alle Spiele der Saison</summary><table class="erg">${x.spiele.slice().reverse().map(({sp:s})=>`<tr><td>${vname(s.h,1)}${wp(s.h)}</td><td>${s.th}:${s.tg}</td><td>${wp(s.g)}${vname(s.g,1)}</td></tr>`).join('')}</table></details>`:''}
  ${alt.length?`<div class="karte"><h3>Frühere Saisons</h3>${alt.map(c=>{ const i = c.tab.findIndex(r=>r[0]===vid); return i<0?'':`<p>${saisonText(c.saison)}: Platz ${i+1}, ${c.tab[i][1]} Punkte</p>`; }).join('')}</div>`:''}`;
}

// ----- Bestenlisten: [Titel, Auswahl, Vergleichswert, Anzeige, kleine Zeile] -----
const BESTEN = {
  tore:['Torjäger', p=>p.sn&&p.sn[1]>0, p=>p.sn[1]-p.sn[0]/100, p=>p.sn[1], p=>`in ${p.sn[0]} Sp.`],
  note:['Beste Noten', p=>p.sn&&p.sn[0]>=mindestSpiele(S), p=>-notenSchnitt(p), p=>noteText(notenSchnitt(p)), p=>`in ${p.sn[0]} Sp.`],
  elf:['Elf der Saison'],
  talente:['Größte Talente bis 21', p=>p.alter<=21, p=>p.potenzial, p=>sk(Math.max(p.staerke,p.potenzial)), p=>`jetzt ${sk(p.staerke)}`],
  staerke:['Stärkste Spieler', ()=>true, p=>p.staerke, p=>sk(p.staerke), p=>`heute ${sk(heute(p))}`],
  wert:['Wertvollste Spieler', ()=>true, p=>marktwert(p), p=>komma(marktwert(p)/1e6), ()=>'Mio. €'],
  gelb:['Gelbe Karten', p=>p.gelb>0, p=>p.gelb, p=>p.gelb, p=>`in ${(p.sn||[0])[0]} Sp.`],
  chronik:['Meister und Torjäger früher']};
function bestenTeil(){
  const kopf = `<div class="suchfelder zwei">${wahlFeld('besten', Object.entries(BESTEN).map(([k,x])=>[k,x[0]]), statBest, 'Liste')}</div>`, leer = t => `${kopf}<div class="karte"><p class="leise">${t}</p></div>`;
  if(statBest==='chronik') return (S.chronik||[]).length ? `${kopf}<div class="karte">${S.chronik.slice().reverse().map(c=>`<p><b>${saisonText(c.saison)}</b>${c.liga ? ', '+LAND[c.liga].name : ''}<br>Meister ${esc(vereinVon(S,c.tab[0][0]).name)} mit ${c.tab[0][1]} Punkten${c.tor?`, Torjäger ${esc(c.tor[0])} (${esc(vereinVon(S,c.tor[1]).kurz)}) mit ${c.tor[2]} Toren`:''}</p>`).join('')}</div>` : leer('Die erste Saison läuft noch. Nach dem letzten Spieltag steht sie hier.');
  if(statBest==='elf'){ const e = elfDerSaison(S); if(!e.elf.length) return leer('Noch keine Spiele in dieser Saison.');
    return `${kopf}<div class="karte">${feldAufstellung(e.elf, e.rolle, p=>`data-sid="${p.id}"`, e.elf.filter(istMeiner).map(p=>p.id))}<p class="leise mitte">${e.elf.some(istMeiner)?'Gelb markiert sind deine Spieler. ':''}Die besten Noten je Position ab ${e.mind===1?'einem Einsatz':e.mind+' Einsätzen'}. Die Zahl auf dem Trikot ist die Stärke heute. Langes Drücken zeigt das Profil.</p></div>`; }
  const [, dabei, wert, zahl, klein] = BESTEN[statBest], liste = S.spieler.filter(p=>!istAusland(p.verein) && dabei(p)).map(p=>[wert(p),p]).sort((a,b)=>b[0]-a[0]).slice(0,25);
  if(!liste.length) return leer('Noch keine Einträge in dieser Saison.');
  return `${kopf}<div class="karte liste">${liste.map(([,p],i)=>statZeile(p, klein(p), `${vereinMarke(p)} · Platz ${i+1}`, zahl(p), istMeiner(p))).join('')}</div>${statBest==='note'?`<p class="leise">Ab ${mindestSpiele(S)===1?'einem Einsatz':mindestSpiele(S)+' Einsätzen'}.</p>`:''}`;
}

// ----- Bedienung -----
// Zum Eintrag im Transfermarkt, aufgeklappt und im Blick
function zurVerhandlung(pid){
  profilSchliessen();
  marktFilter = marktMax = marktAlter = ''; vh = null; zeige('markt'); offen = pid; render();
  const z = document.querySelector('#inhalt .zeile[aria-expanded="true"]'); if(z) z.scrollIntoView();
}
function statKlick(d){
  if(d.stab2){ statTab = d.stab2; statVerein = null; offen = null; render(); return true; }
  if(d.sverein){ statTab = 'vereine'; statVerein = d.sverein==='alle' ? null : d.sverein; zeige('statistik'); return true; }
  if(d.besten){ statTab = 'besten'; statBest = d.besten; zeige('statistik'); return true; }
  if(d.sspalte!==undefined){ statSpalte = +d.sspalte; renderHalten(); return true; }
  if(d.sspieler){ offen = offen===d.sspieler ? null : d.sspieler; renderHalten(); return true; }
  if(d.spos){ statSuche.pos = d.spos==='alle' ? '' : d.spos; statZahl = BALANCE.statistik.zeilen; offen = null; renderHalten(); return true; }
  if(d.smerken){ const an = merken(S, d.smerken); speichern(); renderHalten(); if(profilAuf){ const y = $('profil').scrollTop; profilZeigen(profilAuf, profilListe); $('profil').scrollTop = y; }
    melde(an ? 'Auf der Merkliste. Du bekommst eine Meldung, wenn sein Verein ihn abgeben will.' : 'Von der Merkliste genommen.'); return true; }
  if(d.smarkt){ zurVerhandlung(d.smarkt); return true; }
  if(d.sanfrage){ const r = anfragen(S, d.sanfrage); speichern(); if(r.ok) zurVerhandlung(d.sanfrage); else renderHalten(); if(r.text) melde(r.text); return true; }
  if(d.akt==='suchLeer'){ statSuche = {...SUCHE_LEER, land:statSuche.land ? 'alle' : ''}; statZahl = BALANCE.statistik.zeilen; offen = null; renderHalten(); return true; }
  if(d.akt==='suchMehr'){ statZahl += BALANCE.statistik.zeilen; renderHalten(); return true; }
  return false;
}
function statAuswahl(t){
  const k = t.dataset.ssel; if(!k) return false;
  offen = null;
  if(k==='ansicht'){ statAnsicht = t.value; statSpalte = 0; } else if(k==='besten') statBest = t.value; else if(k==='profil') statVerein = t.value;
  else { statSuche[k] = t.value; statZahl = BALANCE.statistik.zeilen; }
  renderHalten(); return true;
}
