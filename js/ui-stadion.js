// ================= Oberfläche des Stadions: Überblick, Ausbau, Gelände, Team =================
let stadionTab = 'blick', tribWahl = 'haupt', bauArt = 'sitz', platzWahl = null, abrissFrage = false;
let bauWahl = null; // Was gerade geplant wird und als Vorschau in der Ansicht steht: Menge, Name der Einrichtung oder 'haus:' und Gebäude
let bauForm = null, bauUmbau = false; // gewählte Bauart oder Baustil, nur umbauen statt nächster Stufe
let blickWahl = {}; // womit die Ansicht zuletzt gezeichnet wurde, fürs Drehen
const STADION_TABS = {blick:'Überblick', ausbau:'Ausbau', gelaende:'Gelände', team:'Team'};
const spieltage = n => n===1 ? 'ein Spieltag' : `${n} Spieltage`;
const zahl1 = x => x.toLocaleString('de-DE',{maximumFractionDigits:1});

function bauAngebot(v){
  if(typeof bauWahl==='number') return tribuenenAngebot(S, v, tribWahl, ['kurve','gast'].includes(tribWahl) ? bauArt : 'sitz', bauWahl);
  if(!bauWahl) return null;
  return bauWahl.startsWith('haus:') ? hausAngebot(S, v, bauWahl.slice(5), platzWahl, bauForm) : einrichtungsAngebot(S, v, bauWahl, bauForm, bauUmbau);
}
// Ansicht mit Drehknöpfen. Auf dem Handy bleibt sie beim Scrollen oben stehen, damit die Vorschau sichtbar ist
function ansichtTeil(v){
  const a = bauAngebot(v), ghost = a && !bauLaeuft(v, a) ? a : null;
  blickWahl = {ghost, trib:stadionTab==='ausbau' && typeof bauWahl!=='string' ? tribWahl : null, platz:stadionTab==='gelaende' ? platzWahl : null};
  return `<div class="karte blick3d">${stadion3d(v, blickWahl)}
    <button class="knopf dreh l" data-dreh="1" aria-label="Ansicht nach links drehen">‹</button><button class="knopf dreh r" data-dreh="-1" aria-label="Ansicht nach rechts drehen">›</button>
    <p class="hinweis3d">${ghost ? `<i></i>Geplant: ${bauName(ghost)}` : stadionTab==='ausbau' ? 'Tribüne antippen, zum Drehen wischen' : 'Bauplatz antippen, zum Drehen wischen'}</p></div>`;
}
const bauLaeuft = (v, a) => stadionVon(v).bau.some(x=>a.trib ? x.trib : a.haus ? x.haus===a.haus : x.was===a.was);

// ----- Vertrag vor dem Baubeginn: Kosten, Dauer, Ertrag, zwei Wege zu bezahlen -----
const HAUSWIRKUNG = {
  shop:n=>`Fanartikel verkaufen sich ${Math.round(BALANCE.gelaende.wirkung.shop[n]*100)} % besser.`, museum:()=>'Dazu steigt die Laune des Stammpublikums jede Woche ein wenig.', hotel:()=>'', solar:()=>'',
  parkhaus:n=>`Etwa ${zahl1(BALANCE.gelaende.wirkung.parkhaus[n]*100)} % mehr Leute machen sich auf den Weg ins Stadion.`, soccer:()=>'',
  fanhaus:n=>`Die Laune der Kurve steigt jede Woche ein wenig, das Risiko für Ärger im Block sinkt um ${Math.round(BALANCE.gelaende.ordnung.fanhaus*n*100)} %.`,
  training:n=>`Fortschritte bei Athletik und Spezialtraining plus ${Math.round(BALANCE.gelaende.wirkung.training[n]*100)} %.`, internat:n=>`Jugendspieler wachsen ${Math.round(BALANCE.gelaende.wirkung.internat[n]*100)} % schneller.`,
  reha:n=>`Verletzungen und Rückfälle minus ${Math.round(BALANCE.gelaende.wirkung.reha[n]*100)} %.`};
function bauWirkung(v, a){
  if(a.haus){ const e = (hausErloes(S,v,a.haus,a.stufe)-hausErloes(S,v,a.haus,a.stufe-1))*SPIELTAGE; return `${HAUSWIRKUNG[a.haus](a.stufe)}${e ? ` Bringt etwa ${mio(e)} je Saison. ${amortisation(a.kosten,e)}` : ''}`; }
  const p = bauVorschau(S, v, a), b = BALANCE.stadion, lohnt = p.ertrag || !['fassade','licht'].includes(a.was) && !a.umbau ? amortisation(a.kosten, p.ertrag) : '';
  if(a.umbau) return `Die Stufe bleibt, nur die Bauart ändert sich.${p.ertrag?` Das ${p.ertrag>0?'bringt':'kostet'} etwa ${mio(Math.abs(p.ertrag))} je Saison.`:''}`;
  if(a.was==='fassade' && !p.ertrag) return 'Bringt kein Geld, aber gute Laune bei den Fans.';
  return (a.menge ? `Erwartet werden ${p.mehr?`rund ${stk(p.mehr)} Zuschauer mehr je Heimspiel`:'keine zusätzlichen Zuschauer'}, abzüglich Unterhalt ${p.ertrag<0?'ein Verlust':'ein Plus'} von ${mio(Math.abs(p.ertrag))} je Saison.${p.voll?' Damit wäre das Stadion größer, als es das Umland hergibt. Ein Teil der neuen Plätze bliebe oft leer.':''} `
    : `Bringt etwa ${mio(p.ertrag)} je Saison.${a.was==='dach'?` Dazu ${zahl1(b.lautDach*b.form.dach[a.form].laut*100)} % mehr Heimvorteil.`:''}${a.was==='dach' && b.schatten[a.stufe] ? (b.form.dach[a.form].schatten ? ` Der Rasen bekommt weniger Licht und wächst ${Math.round(b.schatten[a.stufe]*b.form.dach[a.form].schatten*100)} % langsamer.` : ' Durch das Glas bekommt der Rasen genug Licht.') : ''}${a.was==='dach' && a.stufe===4 ? ' Konzerte gehen dann auch im Winter.' : ''} `) + lohnt;
}
const amortisation = (kosten, ertrag) => { const j = ertrag>0 ? kosten/ertrag : 99; return ertrag<=0 ? 'Rechnet sich derzeit nicht.' : `Das Geld ist nach etwa ${j<1.5?'einer Saison':j>15?'mehr als 15 Saisons':Math.round(j)+' Saisons'} wieder drin.`; };
// Bauart einer Einrichtung oder Baustil eines Gebäudes. Die Ansicht zeigt die Wahl sofort
function bauartWahl(v, a){
  const reihe = (liste, an, name) => `<div class="viererwahl">${liste.map(k=>`<button class="knopf ${k===an?'voll':''}" data-bauform="${k}">${name(k)}</button>`).join('')}</div>`;
  if(a.haus) return ['solar'].includes(a.haus) || hausStufe(v,a.haus) ? '' : reihe(Object.keys(BAUSTIL), a.stil, k=>BAUSTIL[k][0]);
  const F = FORM[a.was]; if(!F || a.was==='vorplatz' && a.stufe<3) return '';
  const jetzt = formVon(v,a.was), n = einrichtung(v,a.was), beides = n && n<BALANCE.stadion.einrichtung[a.was].kosten.length && a.form!==jetzt;
  return `${reihe(Object.keys(F), a.form, k=>F[k].name)}<p class="leise">${F[a.form].text}</p>${beides ? `<div class="reiter"><button class="knopf ${bauUmbau?'':'voll'}" data-umbau="nein">Nächste Stufe</button><button class="knopf ${bauUmbau?'voll':''}" data-umbau="ja">Nur umbauen</button></div>` : ''}`;
}
// Fertig ausgebaut: Die Bauart lässt sich weiter wechseln
function umbauWahl(v, k){
  const F = FORM[k]; return `<div class="vertrag-bau"><p>Ausgebaut als <b>${F[formVon(v,k)].name}</b>. Für einen Umbau eine andere Bauart antippen.</p><div class="viererwahl">${Object.keys(F).map(x=>`<button class="knopf ${x===formVon(v,k)?'voll':''}" data-bauform="${x}">${F[x].name}</button>`).join('')}</div></div>`;
}
function bauVertrag(v, a){
  const f = bauFinanzierung(a.kosten), bar = bauSperre(S, v, a, false), kred = bauSperre(S, v, a, true);
  return `<div class="vertrag-bau">${bauartWahl(v, a)}<p><b>${bauName(a)}</b></p><p>Kosten <b>${mio(a.kosten)}</b>, Bauzeit ${spieltage(a.dauer)}. ${bauWirkung(v,a)}</p>
    ${a.trib?`<p class="leise">Bis zur Eröffnung ist die Hälfte der Tribüne gesperrt. Das kostet nur Geld, wenn das Stadion sonst voller wäre. ${a.art==='steh'?'Stehplätze kosten den halben Eintritt, machen die Kurve aber lauter und beliebter.':''}</p>`:''}
    <div class="reihe"><button class="knopf voll" data-baustart="bar" ${bar?'disabled':''}>Bauen, ${mio(a.kosten)} sofort</button><button class="knopf" data-baustart="kredit" ${kred?'disabled':''}>Mit Baukredit, ${mio(f.anzahlung)} sofort</button></div>
    <p class="leise">Baukredit: danach ${euro(f.rate)} je Spieltag, ${BALANCE.stadion.kredit.raten} Spieltage lang, zusammen ${mio(f.anzahlung+f.rest)}.${bar?` <span class="U">${bar}${kred && kred!==bar ? ' Baukredit: '+kred : ''}</span>`:''}</p></div>`;
}
const bauZeile = (attr, auf, aus, links, rechts) => `<button class="zeile ${auf?'an':''}" ${attr} ${aus?'disabled':''} aria-expanded="${!!auf}" style="grid-template-columns:minmax(0,1fr) auto"><span>${links}</span><span class="st" style="font-size:20px">${rechts}</span></button>`;
const nochText = x => spieltage(x.rest).replace(' ','<small>')+'</small>';

// ----- Ausbau -----
function tribuenenKarte(v){
  const st = stadionVon(v), k = tribWahl, kurve = k==='kurve' || k==='gast', art = kurve ? bauArt : 'sitz', bau = st.bau.find(x=>x.trib);
  return `<div class="karte"><div class="viererwahl">${Object.keys(TRIBUENE).map(x=>`<button class="knopf ${x===k?'voll':''}" data-trib="${x}">${TRIBUENE[x]}<small>${stk(st.trib[x])}</small></button>`).join('')}</div>
    ${bau ? `<p>${bau.trib===k?'Hier':`An der ${TRIBUENE[bau.trib]}`} wird gebaut. Die nächste Tribüne ist erst danach dran.</p>` : `
    ${kurve?`<div class="reiter">${Object.keys(PLATZART).map(x=>`<button class="knopf ${art===x?'voll':''}" data-bauart="${x}">${PLATZART[x]}</button>`).join('')}</div>`:''}
    <div class="liste">${Object.keys(BALANCE.stadion.ausbau).map(m=>{ const a = tribuenenAngebot(S,v,k,art,+m), auf = bauWahl===+m;
      return bauZeile(`data-baumenge="${m}"`, auf, false, `<b>+ ${stk(+m)} ${PLATZART[art]}</b><br><span class="info">${spieltage(a.dauer)} Bauzeit</span>`, mio(a.kosten)) + (auf?bauVertrag(v,a):''); }).join('')}</div>
    ${kurve?'':'<p class="leise">Stehplätze gibt es nur in den Kurven.</p>'}`}</div>`;
}
function einrichtungenKarte(v, ort){
  const st = stadionVon(v);
  return `<div class="karte"><h3 style="margin-top:0">${ort?'Vor dem Stadion':'Einrichtungen im Stadion'}</h3><div class="liste">${Object.keys(EINRICHTUNG).filter(k=>EINRICHTUNG[k].ort===ort).map(k=>{
    const E = EINRICHTUNG[k], n = st.stufe[k], max = E.stufen.length, baut = st.bau.find(x=>x.was===k), auf = bauWahl===k && !baut, a = auf ? bauAngebot(v) : einrichtungsAngebot(S,v,k), form = n && FORM[k] && (k!=='vorplatz' || n>2) ? FORM[k][formVon(v,k)].name : '';
    return bauZeile(`data-einrichtung="${k}"`, auf, baut || (n>=max && !FORM[k]), `<b>${E.name}</b> <span class="leise">Stufe ${n} von ${max}</span><br><span class="info">${n?`${E.stufen[n-1]}${form?`, ${form}`:''}. `:''}${E.text}${n<max || baut?`<br>${baut?`Im Bau: ${bauName(baut).split(': ')[1]}`:`Als Nächstes: ${E.stufen[n]}`}`:''}</span>`, baut?nochText(baut):n<max?mio((a||einrichtungsAngebot(S,v,k)).kosten):FORM[k]?'umbauen':'fertig') + (!auf?'':a?bauVertrag(v,a):FORM[k]?umbauWahl(v,k):''); }).join('')}</div>
    <p class="leise">Eine Tribüne, eine Einrichtung und ein Gebäude auf dem Gelände können gleichzeitig entstehen.</p></div>`;
}

// ----- Gelände -----
function platzKarte(v){
  const st = stadionVon(v), p = platzWahl; if(p===null) return '';
  const h = st.haus.find(x=>x.p===p), bau = st.bau.find(x=>x.haus && x.platz===p), preis = landPreis(v);
  if(p>=st.land) return `<div class="karte"><h3 style="margin-top:0">Grundstück zu verkaufen</h3><p>Noch gehört dir die Fläche nicht. Das nächste freie Grundstück kostet <b>${mio(preis)}</b>.</p><button class="knopf voll" data-stadakt="land" ${preis>freiesGeld(S)||amSpieltag(S)?'disabled':''}>Kaufen</button></div>`;
  if(bau) return `<div class="karte"><h3 style="margin-top:0">${bauName(bau)}</h3><p>Im Bau, noch ${spieltage(bau.rest)}.</p></div>`;
  if(!h) return '<div class="karte"><h3 style="margin-top:0">Freier Bauplatz</h3><p>Such unten ein Gebäude aus. Die Ansicht zeigt, wie es hier aussehen würde.</p></div>';
  const e = hausErloes(S,v,h.k,h.n);
  return `<div class="karte"><h3 style="margin-top:0">${HAUS[h.k].name}: ${HAUS[h.k].stufen[h.n-1]}</h3><p>${HAUSWIRKUNG[h.k](h.n)}${e?` Bringt ${euro(e)} je Spieltag.`:''}</p>
    ${h.k==='solar'?'':`<p class="leise" style="margin-bottom:4px">Fassade ändern für ${mio(stilPreis(v))}, reine Optik:</p><div class="viererwahl">${Object.keys(BAUSTIL).map(k=>`<button class="knopf ${(h.s||'klassisch')===k?'voll':''}" data-hausstil="${k}" ${stilPreis(v)>freiesGeld(S)||amSpieltag(S)?'disabled':''}>${BAUSTIL[k][0]}</button>`).join('')}</div>`}
    ${abrissFrage ? `<p><b>Wirklich abreißen? Geld gibt es dafür nicht zurück.</b></p><div class="reihe"><button class="knopf voll" data-stadakt="abriss">Ja, abreißen</button><button class="knopf" data-stadakt="abrissNein">Stehen lassen</button></div>` : '<button class="knopf" data-stadakt="abrissFrage">Abreißen</button>'}</div>`;
}
function gebaeudeKarte(v){
  const st = stadionVon(v), frei = st.land - st.haus.length - st.bau.filter(x=>x.haus && !st.haus.some(h=>h.p===x.platz)).length, preis = landPreis(v);
  return `<div class="karte"><h3 style="margin-top:0">Gebäude <span class="leise">${frei} von ${st.land} Bauplätzen frei</span></h3><p class="leise">Für alles reicht der Platz nicht. Überleg dir, wofür der Verein stehen soll.</p><div class="liste">${Object.keys(HAUS).map(k=>{
    const H = HAUS[k], n = hausStufe(v,k), a = hausAngebot(S,v,k,platzWahl,bauWahl==='haus:'+k ? bauForm : null), baut = st.bau.find(x=>x.haus===k), auf = bauWahl==='haus:'+k && a && !baut;
    return bauZeile(`data-haus="${k}"`, auf, !a||baut, `<b>${H.name}</b> <span class="leise">Stufe ${n} von ${H.stufen.length}</span><br><span class="info">${H.text}${a?`<br>${baut?'Im Bau':'Als Nächstes'}: ${H.stufen[n]}`:''}</span>`, baut?nochText(baut):a?mio(a.kosten):'fertig') + (auf?bauVertrag(v,a):''); }).join('')}</div>
    ${preis!==null && platzWahl===null ? `<div class="reihe" style="margin-top:10px"><button class="knopf" data-stadakt="land" ${preis>freiesGeld(S)||amSpieltag(S)?'disabled':''}>Grundstück dazukaufen, ${mio(preis)}</button></div>` : ''}</div>`;
}
function eventKarte(v){
  const st = stadionVon(v), lauf = st.event && st.event.z===eventTag(S) ? st.event.k : null;
  return `<div class="karte"><h3 style="margin-top:0">Veranstaltungen</h3>${lauf ? `<p><b>${EVENT[lauf].name}</b> ist für diese Woche geplant. Abgerechnet wird nach dem Spieltag.</p>` : `<p class="leise">In Wochen mit Auswärtsspiel steht das Stadion leer. Eine Veranstaltung je Woche ist möglich.</p>
    <div class="liste">${Object.keys(EVENT).map(k=>{ const sperre = eventSperre(S,v,k), r = BALANCE.gelaende.event[k].rasen;
      return bauZeile(`data-event="${k}"`, false, sperre, `<b>${EVENT[k].name}</b><br><span class="info">${EVENT[k].text}${r?` Rasen minus ${r}.`:''}${sperre?`<br>${sperre}`:''}</span>`, `<span class="plus">${tsdT(eventErloes(S,v,k))}</span>`); }).join('')}</div>`}</div>`;
}

// ----- Team: Rasen und Angestellte -----
function rasenKarte(v){
  const st = stadionVon(v), x = Math.round(st.rasen), kurz = Math.round((rasenKurzpass(v)-1)*1000)/10, mehr = Math.round((rasenVerletzung(v)-1)*100), neu = rasenPreis(S,v,'neuKosten'), heiz = rasenPreis(S,v,'heizungKosten');
  return `<div class="karte"><h3 style="margin-top:0">Rasen</h3><p class="zahl ${x<40?'N':x<60?'U':'S'}" style="margin:0">${RASENTEXT(x)}</p><div class="balken ${x<40?'N':x<60?'U':''}"><i style="width:${x}%"></i></div>
    <p>Kurzpassspiel bei deinen Heimspielen ${kurz?`${kurz>0?'plus':'minus'} ${zahl1(Math.abs(kurz))} % Angriff, das gilt auch für den Gegner`:'ohne Vor- oder Nachteil'}. ${mehr>0?`Verletzungsrisiko plus ${mehr} %.`:'Kein erhöhtes Verletzungsrisiko.'}</p>
    <p class="leise" style="margin-bottom:4px">Schnitthöhe: Kurz hilft dem Kurzpassspiel, lang bremst es. Spielt der Gegner gern kurz, lass wachsen.</p>
    <div class="reiter">${Object.keys(MAEHEN).map(k=>`<button class="knopf ${st.maehen===k?'voll':''}" data-maehen="${k}">${MAEHEN[k]}</button>`).join('')}</div>
    <div class="reihe"><button class="knopf" data-rasen="neuKosten" ${x>=90||neu>freiesGeld(S)||amSpieltag(S)?'disabled':''}>Rollrasen verlegen, ${mio(neu)}</button>${st.heizung?'':`<button class="knopf" data-rasen="heizungKosten" ${heiz>freiesGeld(S)||amSpieltag(S)?'disabled':''}>Rasenheizung, ${mio(heiz)}</button>`}</div>
    <p class="leise">${st.heizung?'Die Rasenheizung läuft, der Winter schadet dem Platz nicht mehr.':'Im Winter wächst kaum etwas nach. Eine Rasenheizung löst das dauerhaft.'} Im Sommer wird neu eingesät.</p></div>`;
}
const STELLENWIRKUNG = {
  greenkeeper:n=>`Schäden im Rasen wachsen ${zahl1(1+n*BALANCE.gelaende.rasen.keeper[0]/BALANCE.gelaende.rasen.wuchs[0])}-mal so schnell nach.`,
  bauleiter:n=>`Bauen kostet ${Math.round(BALANCE.gelaende.bauleiter.rabatt*n*100)} % weniger, Pannen auf der Baustelle minus ${Math.round(BALANCE.gelaende.bauleiter.pech*n*100)} %.`,
  ordnung:n=>`Ärger im Block minus ${Math.round(BALANCE.gelaende.ordnung.schutz*n*100)} %, Familien fühlen sich wohler.`,
  vertrieb:n=>`Logen, Hotel, Museum und Veranstaltungen bringen ${Math.round(BALANCE.gelaende.vertrieb*n*100)} % mehr.`};
function stellenKarte(r){
  const st = stabVon(S)[r]||0, T = STAB[r], g = BALANCE.stab[r];
  return `<div class="karte"><h3 style="margin-top:0">${T.titel}</h3><p>${st ? `<b>${T.namen[st-1]}</b>, ${T.stufen[st-1]}, ${euro(g[st])} je Spieltag.` : '<span class="leise">Niemand verpflichtet.</span>'}</p>
    <div class="liste">${[1,2,3].map(i=>`<button class="zeile ${st===i?'an':''}" data-stab="${r}|${i}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${T.namen[i-1]}</b> · ${T.stufen[i-1]}<br><span class="info">${STELLENWIRKUNG[r](i)}</span></span><span class="st">${mio(g[i]*SPIELTAGE)}<small>je Saison</small></span></button>`).join('')}</div>
    ${st?`<div class="reihe" style="margin-top:8px"><button class="knopf" data-stab="${r}|0">Entlassen</button></div>`:''}</div>`;
}

// ----- Überblick -----
function baustellenKarte(v){
  const st = stadionVon(v); if(!st.bau.length) return '';
  return `<div class="karte"><h3 style="margin-top:0">Baustellen</h3>${st.bau.map(x=>`<p class="bauzeile"><span>${bauName(x)}</span><b>noch ${spieltage(x.rest)}</b></p><div class="balken U"><i style="width:${Math.round(begrenzt(1-x.rest/x.dauer,0.03,1)*100)}%"></i></div>`).join('')}
    <p class="leise" style="margin-top:10px">Die Sommerpause zählt wie ${BALANCE.stadion.sommer} Spieltage. Wer spät in der Saison beginnt, spielt kürzer auf der Baustelle.</p></div>`;
}
function ueberblickTeil(v){
  const st = stadionVon(v), kap = platzAngebot(v), l = st.letzte, gebiet = einzugsgebiet(v), laut = stadionLaut(v), offenB = bauKreditOffen(S), s = stabVon(S);
  const summe = ks => S.buchungen.filter(b=>ks.includes(b.k)).reduce((a,b)=>a+b.betrag,0), bilanz = summe(['Stadion','Veranstaltungen','Strafen']);
  const wert = (tab, titel, zahl, farbe) => `<button data-stadtab="${tab}"><span class="leise">${titel}</span><span class="zahl ${farbe||''}">${zahl}</span></button>`;
  return `<div class="karte">${stadionbild(v, zuschauerSchaetzung(v)/v.plaetze, monatVon(Math.min(S.spieltag,SPIELTAGE)))}${v.arena?`<p class="leise">${esc(arenaName(v))}, Vertrag bis ${saisonText(v.arena.bis)}</p>`:''}<p class="zahl" style="margin:0">${stk(v.plaetze)} Plätze</p>
    <p>${kap<v.plaetze?`Wegen der Baustelle sind ${stk(v.plaetze-kap)} gesperrt. `:''}${l?`Zum letzten Heimspiel wollten ${stk(l.will)} Zuschauer, Platz war für ${stk(l.kap)}.`:'Nach dem nächsten Heimspiel steht hier, wie viele Zuschauer kommen wollten.'}</p>
    <p class="leise">Das Umland trägt etwa ${stk(gebiet)} Plätze${gebiet<v.plaetze?', das Stadion ist schon größer':''}. Wer besser abschneidet als erwartet, vergrößert sein Einzugsgebiet von Saison zu Saison.${laut?` Ausbau und Dach bringen ${zahl1(laut*100)} % mehr Heimvorteil.`:''}</p></div>
  <div class="lage">${wert('team','Rasen',Math.round(st.rasen),st.rasen<40?'N':st.rasen<60?'U':'S')}${wert('gelaende','Gebäude',`${st.haus.length} von ${st.land}`)}${wert('team','Angestellte',`${STADION_STELLEN.filter(r=>s[r]).length} von ${STADION_STELLEN.length}`)}${wert('ausbau','Baustellen',st.bau.length)}</div>
  ${baustellenKarte(v)}
  ${bilanz||offenB?`<div class="karte"><h3 style="margin-top:0">Geld</h3>${bilanz?`<p>Logen, Gastronomie, Gelände und Veranstaltungen abzüglich Unterhalt und Strafen in dieser Saison: <b class="${bilanz<0?'minus':'plus'}">${mio(bilanz)}</b></p>`:''}${offenB?`<p>Offener Baukredit: <b>${mio(offenB)}</b></p>`:''}</div>`:''}
  ${st.log.length?`<div class="karte"><h3 style="margin-top:0">Bautagebuch</h3>${st.log.map(x=>`<div class="nachricht"><span class="leise">${saisonText(x.s)}, ${x.t}. Spieltag</span><br>${esc(x.text)}</div>`).join('')}</div>`:''}`;
}
function stadionSeite(){
  const v = vereinVon(S,S.eigen); stadionVon(v);
  const wahl = `<div class="reiter">${Object.keys(STADION_TABS).map(k=>`<button class="knopf ${stadionTab===k?'voll':''}" data-stadtab="${k}">${STADION_TABS[k]}</button>`).join('')}</div>`;
  if(stadionTab==='ausbau') return `${wahl}<div class="planer">${ansichtTeil(v)}<div>${tribuenenKarte(v)}${einrichtungenKarte(v)}</div></div>`;
  if(stadionTab==='gelaende') return `${wahl}<div class="planer">${ansichtTeil(v)}<div>${platzKarte(v)}${gebaeudeKarte(v)}${einrichtungenKarte(v,'gelaende')}${eventKarte(v)}</div></div>`;
  if(stadionTab==='team') return `${wahl}${rasenKarte(v)}<p class="leise">Die Gehälter werden jeden Spieltag fällig, Wechsel und Entlassung sind jederzeit möglich.</p>${STADION_STELLEN.map(stellenKarte).join('')}`;
  return `${wahl}<button class="knopf" data-nav="heimspiele" style="width:100%;margin-bottom:12px">${symbol('stadion')}Vorverkauf und Heimspiele</button>${ueberblickTeil(v)}`;
}
// ----- Drehen: mit den Pfeilen als kurze Fahrt, mit dem Finger stufenlos. Ein langsames Gerät zeigt weniger Zwischenbilder, dreht aber gleich schnell -----
let drehFahrt = 0, wisch = null, wischEnde = 0;
function blickZeichnen(){ const e = document.querySelector('.blick3d svg'); if(e && S) e.outerHTML = stadion3d(vereinVon(S,S.eigen), blickWahl); }
function blickDrehen(d){
  const von = BLICK.drehung, ziel = Math.round(von)+d, nr = ++drehFahrt; let ab = 0;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){ BLICK.drehung = (ziel+8)%8; blickZeichnen(); return; }
  const bild = t => { if(nr!==drehFahrt) return; ab = ab || t; const u = Math.min(1,(t-ab)/550), w = u*u*(3-2*u); BLICK.drehung = u<1 ? von+(ziel-von)*w : (ziel+8)%8; blickZeichnen(); if(u<1) requestAnimationFrame(bild); };
  requestAnimationFrame(bild);
}
document.addEventListener('pointerdown', e=>{ const k = e.target.closest && e.target.closest('.blick3d'); wisch = k && !e.target.closest('button') ? {k, x:e.clientX, id:e.pointerId, von:BLICK.drehung, an:false, bild:0} : null; });
document.addEventListener('pointermove', e=>{
  if(!wisch || e.pointerId!==wisch.id) return; const dx = e.clientX-wisch.x;
  if(!wisch.an){ if(Math.abs(dx)<10) return; wisch.an = true; drehFahrt++; wisch.von = BLICK.drehung; try{ wisch.k.setPointerCapture(e.pointerId); }catch(x){} } // am Rahmen festhalten, die Zeichnung darunter wird ersetzt
  BLICK.drehung = (((wisch.von - dx/wisch.k.clientWidth*5)%8)+8)%8;
  if(!wisch.bild){ const w = wisch; w.bild = requestAnimationFrame(()=>{ w.bild = 0; blickZeichnen(); }); }
});
for(const art of ['pointerup','pointercancel']) document.addEventListener(art, ()=>{ if(wisch && wisch.an) wischEnde = Date.now(); wisch = null; });
// Tippen in der Ansicht oder auf eine Auswahl
function stadionTippen(d){
  if(d.trib){ stadionTab = 'ausbau'; tribWahl = d.trib; if(typeof bauWahl!=='number') bauWahl = null; }
  else { const p = +d.platz; stadionTab = 'gelaende'; platzWahl = platzWahl===p ? null : p; abrissFrage = false; if(typeof bauWahl!=='string' || !bauWahl.startsWith('haus:')) bauWahl = null; }
  renderHalten();
}
document.addEventListener('click', e=>{
  if(!S || profilAuf) return;
  if(wischEnde && Date.now()-wischEnde<350){ wischEnde = 0; if(e.target.closest('.blick3d')) return; } // Loslassen nach dem Drehen ist kein Tippen
  const g = e.target.closest('[data-trib],[data-platz]'); if(g){ stadionTippen(g.dataset); return; }
  const b = e.target.closest('button'); if(!b) return;
  const d = b.dataset, v = vereinVon(S,S.eigen), fertig = r => { speichern(); renderHalten(); melde(r); };
  if(d.nav==='stadion' || d.stadtab || d.einrichtung || d.haus || d.baumenge){ bauForm = null; bauUmbau = false; }
  if(d.nav==='stadion'){ bauWahl = null; platzWahl = null; return; }
  if(d.stadtab){ stadionTab = d.stadtab; bauWahl = null; platzWahl = null; abrissFrage = false; if(ansicht==='stadion') render(); else zeige('stadion'); window.scrollTo(0,0); return; }
  if(d.dreh){ blickDrehen(+d.dreh); return; }
  if(d.bauform){ bauForm = d.bauform; if(typeof bauWahl==='string' && !bauWahl.startsWith('haus:') && d.bauform===formVon(v,bauWahl)) bauUmbau = false; renderHalten(); return; }
  if(d.umbau){ bauUmbau = d.umbau==='ja'; renderHalten(); return; }
  if(d.hausstil){ fertig(hausStil(S, v, platzWahl, d.hausstil)); return; }
  if(d.bauart){ bauArt = d.bauart; renderHalten(); return; }
  if(d.baumenge){ bauWahl = bauWahl===+d.baumenge ? null : +d.baumenge; renderHalten(); return; }
  if(d.einrichtung){ bauWahl = bauWahl===d.einrichtung ? null : d.einrichtung; renderHalten(); return; }
  if(d.haus){ bauWahl = bauWahl==='haus:'+d.haus ? null : 'haus:'+d.haus; renderHalten(); return; }
  if(d.event){ fertig(eventPlanen(S, v, d.event)); return; }
  if(d.maehen){ stadionVon(v).maehen = d.maehen; speichern(); renderHalten(); return; }
  if(d.rasen){ fertig(rasenKaufen(S, v, d.rasen)); return; }
  if(d.stadakt==='land'){ const r = landKaufen(S, v); platzWahl = null; fertig(r); return; }
  if(d.stadakt==='abrissFrage' || d.stadakt==='abrissNein'){ abrissFrage = d.stadakt==='abrissFrage'; renderHalten(); return; }
  if(d.stadakt==='abriss'){ abrissFrage = false; fertig(abreissen(S, v, platzWahl)); return; }
  if(d.baustart){ const a = bauAngebot(v); if(!a) return; const r = bauStarten(S, v, a, d.baustart==='kredit'); bauWahl = null; bauForm = null; bauUmbau = false; fertig(r); }
});
document.addEventListener('keydown', e=>{ const g = (e.key==='Enter' || e.key===' ') && e.target.closest && e.target.closest('g[data-trib],g[data-platz]'); if(g){ e.preventDefault(); stadionTippen(g.dataset); } });
