// ================= Kabine: Rangordnung, Grüppchen, Rivalen, Kapitän (ohne Oberfläche, in Node ladbar) =================
// Nur für Manager, Computervereine haben keine Kabine. Rang, Grüppchen und Rivalen werden bei jedem Aufruf aus den Spielern berechnet.
// S.kabine gehört dem Manager und wird bei Bedarf angelegt, ohne neue Formatnummer:
// {seit: {pid: erste Saison im Verein}, kap: Kapitän, kapT: Zeit des letzten Wechsels der Binde, luecke: {bis: Zeit, name} nach dem Abgang eines Wortführers, riv: {'pid|pid': [Spannung, wer zuletzt gespielt hat]}}
// Alles wirkt über die Moral der Spieler (und die Form bei gesundem Konkurrenzkampf), es gibt keinen eigenen Faktor in der Spielberechnung. Werte in BALANCE.kabine.
const kName = p => `${p.vorname} ${p.name}`;
function kabineVon(S, vid){
  const v = vid||S.eigen, i = managerIdx(S, v); if(i<0) return null;
  const D = i===S.aktiv ? S : S.manager[i].daten, neu = !D.kabine, K = D.kabine || (D.kabine = {seit:{}, kap:null, luecke:null, riv:{}}), kader = spielerVon(S, v);
  kader.forEach(p=>{ if(K.seit[p.id]===undefined) K.seit[p.id] = neu ? seitSchaetzen(S, p, v) : S.saison; });
  if(!kader.some(p=>p.id===K.kap)){ const r = kabinenRang(S, v, K)[0]; K.kap = r ? r.p.id : null; } // die Mannschaft bestimmt selbst, bis der Trainer wählt
  return K;
}
// Spielstände ohne Kabine: Wer in der letzten Saison woanders gespielt hat, ist neu, bei allen anderen ist die Zeit im Verein fest aus der Spieler-ID
function seitSchaetzen(S, p, vid){
  const fremd = (p.hist||[]).filter(h=>h[1]!==vid).map(h=>h[0]+1);
  if(p.leihe) return S.saison;
  return Math.max(S.saison - Math.min(Math.max(0, p.alter-18), Math.floor(klZufall(p, 71)*7)), ...fremd);
}

// ----- Rangordnung -----
function einflussVon(S, p, K, schnitt){
  const b = BALANCE.kabine.einfluss;
  return Math.max(0, Math.round(b.grund + begrenzt(p.alter-18, 0, 14)*b.alter + Math.min(b.jahreMax, S.saison-(K.seit[p.id]===undefined ? S.saison : K.seit[p.id]))*b.jahr + begrenzt(p.staerke-schnitt, -8, 10)*b.staerke
    + Math.min(10, p.stamm)*b.stamm + (b.charakter[p.charakter]||0) + (p.eigen ? b.eigen : 0) + (K.kap===p.id ? b.binde : 0) - (p.leihe ? b.leihe : 0)));
}
// Der ganze Kader nach Einfluss: [{p, e, rang}]
function kabinenRang(S, vid, K){
  const v = vid||S.eigen; K = K || kabineVon(S, v);
  const kader = spielerVon(S, v), schnitt = kader.reduce((a,p)=>a+p.staerke,0)/Math.max(1, kader.length);
  return kader.map(p=>({p, e:einflussVon(S, p, K, schnitt)})).sort((a,c)=>c.e-a.e || a.p.id.localeCompare(c.p.id)).map((x,i)=>({...x, rang:i+1}));
}
const istWortfuehrer = x => !!x && x.rang<=BALANCE.kabine.fuehrer;

// ----- Grüppchen: Sprache, Herkunft aus der eigenen Jugend, Alter, sonst die Runde, in der jemand abends sitzt -----
const GRUEPPCHEN = {
  jugend:{name:'Die Eigengewächse', text:'Kennen sich seit der U15 und jeden Busfahrplan der Region.', mit:'die Eigengewächse ziehen mit'},
  garde:{name:'Die alte Garde', text:'Sitzt hinten im Bus. Schon immer.', mit:'die alte Garde zieht mit'},
  jung:{name:'Die Jungen', text:'Haben Kopfhörer auf und hören trotzdem alles.', mit:'die Jungen ziehen mit'},
  karten:{name:'Die Kartenrunde', text:'Spielt um Kleingeld und nimmt es ernst.', mit:'die Kartenrunde zieht mit'},
  konsole:{name:'Die Konsolenrunde', text:'Spielt abends Fußball. Mit den Daumen.', mit:'die Konsolenrunde zieht mit'},
  kaffee:{name:'Die Kaffeerunde', text:'Trifft sich an der Maschine, die nie funktioniert.', mit:'die Kaffeerunde zieht mit'}};
const grueppchenInfo = k => GRUEPPCHEN[k] || {name:`Der Tisch, an dem ${SPRACHE[k.slice(2)]} gesprochen wird`, text:'Hier werden auch die besten Restaurants der Stadt gehandelt.', mit:`der Tisch, an dem ${SPRACHE[k.slice(2)]} gesprochen wird, zieht mit`};
// Liste der Grüppchen: [{k, name, text, leute: nach Einfluss sortierte Einträge aus kabinenRang}]. Wer zu keinem passt, steht in keinem
function grueppchen(S, R){
  const G = {}, min = BALANCE.kabine.gruppeMin; let frei = R.slice();
  const nimm = (k, passt) => { const l = frei.filter(x=>passt(x.p)); if(l.length>=min){ G[k] = l; frei = frei.filter(x=>!l.includes(x)); } };
  [...new Set(R.map(x=>spricht(x.p)[0]))].filter(s=>s!=='de').sort().forEach(s=> nimm('s_'+s, p=>spricht(p)[0]===s));
  nimm('jugend', p=>p.eigen && p.alter<=26); nimm('garde', p=>p.alter>=BALANCE.kabine.gardeAb); nimm('jung', p=>p.alter<=22);
  frei = frei.filter(x=>!(x.p.charakter==='Egoist' && klZufall(x.p, 73)<0.5)); // der eine oder andere bleibt lieber für sich
  const runden = {karten:[], konsole:[], kaffee:[]}, namen = Object.keys(runden);
  frei.forEach(x=> runden[namen[Math.floor(klZufall(x.p, 79)*namen.length)]].push(x)); // fest je Spieler, damit ein Abgang nicht alle umsetzt
  const groesste = namen.slice().sort((a,c)=>runden[c].length-runden[a].length)[0]; // wer allein säße, setzt sich zu den meisten
  namen.forEach(k=>{ if(k!==groesste && runden[k].length<min) runden[groesste].push(...runden[k].splice(0)); if(runden[k].length) G[k] = runden[k]; });
  return Object.entries(G).filter(([,l])=>l.length>1).map(([k,l])=>({k, ...grueppchenInfo(k), leute:l.sort((a,c)=>a.rang-c.rang)}));
}
const gruppeVon = (G, pid) => G.find(g=>g.leute.some(x=>x.p.id===pid));

// ----- Rivalen: der Letzte, der auf einer Position noch spielt, und der Erste dahinter, wenn sie ähnlich stark sind -----
const RIVALENSTUFE = ['Gesunde Konkurrenz','Angespannt','Offener Streit'];
const spannungStufe = n => { const b = BALANCE.kabine.rivalen; return n>=b.streit ? 2 : n>=b.gespannt ? 1 : 0; };
const ZOFF = ['reden nur noch über Zeugwart Pahl miteinander.', 'haben im Training zwanzig Minuten gegeneinander gespielt. Es war ein Aufwärmspiel, und sie waren in derselben Mannschaft.', 'streiten um einen Spind. Es geht nicht um den Spind.', 'haben beide angekündigt, am Samstag zu spielen. Auf derselben Position.'];
const HITZIG = ['Egoist','Launisch','Ehrgeizig'];
function rivalen(S, vid, K){
  const v = vereinVon(S, vid||S.eigen), kader = spielerVon(S, v.id).filter(p=>!p.ende), plaetze = {}; K = K || kabineVon(S, v.id);
  (FORMATIONEN[v.formation]||[]).forEach(r=>{ const k = LERNPOS[r]||r; plaetze[k] = (plaetze[k]||0)+1; });
  return Object.entries(plaetze).map(([pos,n])=>{ const l = kader.filter(p=>p.pos===pos).sort((a,c)=>c.staerke-a.staerke || a.id.localeCompare(c.id)), a = l[n-1], c = l[n];
    if(!a || !c || a.staerke-c.staerke>BALANCE.kabine.rivalen.abstand) return null;
    const key = [a.id,c.id].sort().join('|'), [n0, wer] = K.riv[key]||[0,null];
    return {a, c, pos, key, n:n0, wer, stufe:spannungStufe(n0)}; }).filter(Boolean).sort((x,y)=>y.n-x.n);
}
// Nach dem Ligaspiel des aktiven Managers. Wer eingewechselt wurde, hat auch gespielt
function kabineSpiel(S, gespielt){
  const K = kabineVon(S), b = BALANCE.kabine.rivalen, da = new Set(gespielt), riv = {};
  rivalen(S, S.eigen, K).forEach(r=>{
    const A = da.has(r.a.id), C = da.has(r.c.id); let {n, wer} = r;
    if(A!==C){ const drin = A ? r.a : r.c, raus = A ? r.c : r.a;
      if(!einsatzbereit(S, raus)) n -= b.ruhe; // verletzt oder gesperrt: kein Grund für Ärger
      else if(wer && wer!==drin.id) n -= b.ruhe;
      else n = HITZIG.includes(raus.charakter) ? n+b.hitzig : Math.max(n, Math.min(b.streit-1, n+b.ruhig)); // Ruhige murren, aber sie streiten nicht
      wer = drin.id;
    } else n -= b.ruhe;
    riv[r.key] = [begrenzt(n, 0, b.max), wer]; });
  K.riv = riv;
}

// ----- Montags in der Trainingswoche des aktiven Managers -----
const kabineLuecke = (S, K) => K.luecke && zeitNr(S)<K.luecke.bis ? K.luecke : null;
function kabineWoche(S, melden){
  const K = kabineVon(S), b = BALANCE.kabine, R = kabinenRang(S, S.eigen, K), G = grueppchen(S, R), zeilen = []; // [Gewicht, Art, Text, Spieler]
  if(K.luecke && !kabineLuecke(S, K)){ zeilen.push([1, 'kabine', `Die Lücke, die ${K.luecke.name} hinterlassen hat, ist geschlossen. ${kName(R[0].p)} gibt jetzt den Ton an.`, R[0].p]); K.luecke = null; }
  R.slice(0, b.fuehrer).forEach(x=>{ const g = gruppeVon(G, x.p.id), rest = g ? g.leute.map(y=>y.p).filter(p=>p!==x.p) : []; if(!rest.length) return;
    if(x.p.moral<=-2){ const n = launeAendern(rest.filter(p=>p.charakter!=='Ruhig'), -b.runter); if(n) zeilen.push([3, 'minus', `${kName(x.p)} ist ${MORAL[x.p.moral]}, und ${g.mit}. ${launeText(n, false)}`, x.p]); }
    else if(x.p.moral>=2){ const n = launeAendern(rest.filter(p=>p.moral<0), b.hoch); if(n) zeilen.push([1, 'plus', `${kName(x.p)} hat in der Kabine die richtigen Worte gefunden. ${launeText(n, true)}`, x.p]); } });
  rivalen(S, S.eigen, K).forEach(r=>{ const raus = r.wer===r.a.id ? r.c : r.wer===r.c.id ? r.a : null; if(!raus) return;
    if(r.stufe===2 && Math.random()<b.rivalen.zoff){ launeAendern([r.a,r.c], -1); zeilen.push([4, 'kabine', `${kName(r.a)} und ${kName(r.c)} ${wahl(ZOFF)} Beide wollen den Platz als ${POSITION[r.pos]}, bei beiden sinkt die Moral.`, raus]); }
    else if(r.stufe===0 && raus.form<3 && !fehltHeute(S,raus) && Math.random()<b.rivalen.ansporn){ raus.form++; zeilen.push([1, 'plus', `${kName(raus)} will ${kName(raus===r.a ? r.c : r.a)} den Platz abnehmen und hängt sich rein (Form ${vz(raus.form)}).`, raus]); } });
  zeilen.sort((x,y)=>y[0]-x[0]).slice(0, b.meldungen).forEach(z=>melden(z[1], z[2], z[3]));
}

// ----- Abgänge: Wer geht, und wer nimmt es übel? -----
// Unruhestifter: schlecht gelaunt, schwieriger Charakter und kein Gewicht. Über seinen Abschied freuen sich einige
const unruhestifter = x => ['Egoist','Launisch'].includes(x.p.charakter) && x.p.moral<0 && x.rang>BALANCE.kabine.fuehrer;
// schuld: 1, wenn der Trainer ihn abgegeben hat, weniger bei Ausstiegsklausel, Notverkauf oder Vertragsende. Liefert [{p, c: Chance auf eine Moralstufe weniger}]
function abgangWirkung(S, p, vid, schuld){
  const b = BALANCE.kabine.abgang, R = kabinenRang(S, vid), x = R.find(y=>y.p.id===p.id); if(!x) return null;
  const G = grueppchen(S, R), g = gruppeVon(G, p.id), i = x.rang-1, wollteWeg = p.moral<=-2, f = (schuld===undefined ? 1 : schuld)*(wollteWeg ? b.wollteWeg : 1)*(p.leihe ? 0 : 1);
  const jg = b.gruppe[i] || (i<b.gewicht ? b.gruppeRest : 0), jr = b.rest[i] || 0, unruhe = unruhestifter(x);
  const l = R.filter(y=>y.p!==x.p).map(y=>({p:y.p, c:(g && g.leute.includes(y) ? jg : jr)*f*(y.p.charakter==='Egoist' ? 0.5 : 1)})).filter(y=>y.c>0 && y.p.moral>-3);
  const r = rivalen(S, vid).find(y=>y.a.id===p.id || y.c.id===p.id);
  return {x, g, l:unruhe ? [] : l, unruhe, wollteWeg, rivale:r ? (r.a.id===p.id ? r.c : r.a) : null, n:unruhe ? 0 : l.reduce((a,y)=>a+y.c, 0), streu:Math.sqrt(l.reduce((a,y)=>a+y.c*(1-y.c), 0))};
}
// Vorschau, ehe man sich entscheidet: {text, ton}. ton: minus, plus oder leer
function abgangVorschau(S, p){
  const w = abgangWirkung(S, p, S.eigen); if(!w) return null;
  const von = Math.max(0, Math.round(w.n-1.3*w.streu)), bis = Math.min(w.l.length, Math.max(von+1, Math.round(w.n+1.3*w.streu))), teile = [];
  if(w.unruhe) teile.push('Er sorgt für Unruhe, ohne ihn würde die Kabine aufatmen.');
  else if(w.n<0.5) teile.push('Sein Abgang würde die Kabine kaum bewegen.');
  else teile.push(`Geht er, sinkt wohl bei ${von<1 ? `bis zu ${bis}` : `${von} bis ${bis}`} Mitspielern die Moral${w.g && !istWortfuehrer(w.x) ? `, vor allem hier: ${w.g.name}` : ''}.${istWortfuehrer(w.x) ? ` Einige Wochen lang fehlt dann einer, der den Ton angibt.` : ''}${w.wollteWeg ? ' Dass er unzufrieden ist, weiß jeder, das macht es leichter.' : ''}`);
  if(w.rivale) teile.push(`${kName(w.rivale)} hätte dann freie Bahn.`);
  return {text:teile.join(' '), ton:w.unruhe ? 'plus' : w.n>=3 ? 'minus' : '', w};
}
// Aufruf aus fansAbgang, bevor p den Kader verlässt. Es kann ein anderer Manager aktiv sein. Gibt einen Satz für die Meldung zurück
function kabineAbgang(S, v, p, schuld){
  if(!istMensch(S, v.id) || p.verein!==v.id) return '';
  const K = kabineVon(S, v.id), w = abgangWirkung(S, p, v.id, schuld), b = BALANCE.kabine.abgang, text = []; if(!w) return '';
  let n = 0; w.l.forEach(y=>{ if(Math.random()<y.c){ y.p.moral--; n++; } });
  if(w.unruhe){ const auf = launeAendern(spielerVon(S, v.id).filter(q=>q!==p && q.moral<2), b.aufatmen); text.push(` Die Kabine atmet auf.${auf ? ' '+launeText(auf, true) : ''}`); }
  if(w.rivale && w.rivale.moral<3) w.rivale.moral++;
  if(istWortfuehrer(w.x) && !p.leihe){ K.luecke = {bis:zeitNr(S)+b.luecke, name:kName(p)}; text.push(` In der Kabine wird es still, ${w.x.rang===1 ? 'dort hatte er das Sagen' : 'er war einer der Wortführer'}.`); }
  if(n) text.push(` ${launeText(n, false)}`);
  delete K.seit[p.id];
  if(K.kap===p.id){ const R = kabinenRang(S, v.id, K).filter(y=>y.p!==p); K.kap = R.length ? R[0].p.id : null; delete K.kapT; if(R.length) text.push(` Die Binde trägt jetzt ${kName(R[0].p)}, bis du es anders entscheidest.`); }
  return text.join('');
}

// ----- Zugänge -----
// Mit wem auf seiner Position würde es eng? Fremder Spieler p im Kader des aktiven Managers
function zugangRivale(S, p){
  const v = vereinVon(S,S.eigen), n = (FORMATIONEN[v.formation]||[]).filter(r=>(LERNPOS[r]||r)===p.pos).length, l = spielerVon(S, v.id).filter(q=>q.pos===p.pos && q.id!==p.id && !q.ende).sort((a,c)=>c.staerke-a.staerke), q = l[n-1];
  return n && q && p.staerke>=q.staerke-BALANCE.kabine.rivalen.abstand ? q : null;
}
function zugangVorschau(S, p){
  const q = zugangRivale(S, p), s = spricht(p)[0], n = s==='de' ? 0 : spielerVon(S,S.eigen).filter(x=>x.id!==p.id && spricht(x).includes(s)).length;
  return [q && `${kName(q)} (${q.charakter}) müsste um seinen Platz kämpfen.${['Egoist','Launisch'].includes(q.charakter) ? ' Das nimmt er persönlich.' : q.charakter==='Ehrgeizig' ? ' Das könnte ihn anspornen.' : ''}`, n && `${n===1 ? 'Ein Mitspieler spricht' : `${n} Mitspieler sprechen`} ${SPRACHE[s]} wie er.`].filter(Boolean).join(' ');
}
// Aufruf aus fansZugang, p gehört schon zum Kader
function kabineZugang(S, v, p){
  if(v.id!==S.eigen || !istMensch(S, v.id)) return;
  kabineVon(S).seit[p.id] = S.saison;
  const q = zugangRivale(S, p); if(!q) return;
  if(['Egoist','Launisch'].includes(q.charakter)){ if(q.moral>-3) q.moral--; nachrichtAn(S, v.id, `${kName(q)} hat gehört, dass ${kName(p)} auf seiner Position spielt. Er hat dabei nicht gelächelt (Moral ${MORAL[q.moral]}).`, 'kabine'); }
  else if(q.charakter==='Ehrgeizig' && q.form<3){ q.form++; nachrichtAn(S, v.id, `${kName(q)} kommt seit der Verpflichtung von ${kName(p)} eine Stunde früher zum Training (Form ${vz(q.form)}).`, 'kabine'); }
}

// ----- Kapitän -----
// Hört die Kabine auf ihn und steht er auf dem Platz, verlieren nach Niederlagen weniger Spieler Moral
function kapitaenHalt(S, vid, dabei){
  if(!istMensch(S, vid)) return 1;
  const K = kabineVon(S, vid), x = kabinenRang(S, vid, K).find(y=>y.p.id===K.kap);
  return x && dabei.has(x.p.id) && x.rang<=BALANCE.kabine.kapitaen.rang ? BALANCE.kabine.kapitaen.halt : 1;
}
const kapitaenId = (S, vid) => { const K = feldVon(S, vid, 'kabine'); return K ? K.kap : null; };
const bindeFrei = (S, K) => K.kapT===undefined || zeitNr(S)-K.kapT>=BALANCE.kabine.kapitaen.sperre;
function kapitaenVorschau(S, pid){
  const K = kabineVon(S), R = kabinenRang(S, S.eigen, K), x = R.find(y=>y.p.id===pid), alt = R.find(y=>y.p.id===K.kap); if(!x || !alt || x===alt) return '';
  return `${kName(alt.p)} wird die Binde ungern abgeben. ${x.rang<=BALANCE.kabine.kapitaen.rang ? 'Auf den Neuen würde die Kabine hören.' : 'Der Neue hat noch wenig zu sagen, die Wortführer könnten das übel nehmen.'}`;
}
function kapitaenWaehlen(S, pid){
  const K = kabineVon(S), R = kabinenRang(S, S.eigen, K), x = R.find(y=>y.p.id===pid), alt = R.find(y=>y.p.id===K.kap);
  if(!x || S.live) return 'Das geht gerade nicht.';
  if(x===alt) return `${kName(x.p)} trägt die Binde schon.`;
  if(x.p.leihe) return 'Einem Leihspieler gibt man nicht die Binde.';
  if(!bindeFrei(S, K)) return 'Die Binde wandert nicht jede Woche. Warte noch ein paar Spieltage.';
  const zu = p => { p.moral = Math.max(-3, p.moral-(['Egoist','Launisch'].includes(p.charakter) ? 2 : 1)); };
  if(alt) zu(alt.p);
  let n = 0; if(x.rang>BALANCE.kabine.kapitaen.rang) n = launeAendern(R.slice(0, BALANCE.kabine.fuehrer).filter(y=>y!==alt).map(y=>y.p), -BALANCE.kabine.kapitaen.murren);
  x.p.moral = Math.min(3, x.p.moral+1); K.kap = pid; K.kapT = zeitNr(S);
  return `${kName(x.p)} ist neuer Kapitän.${alt ? ` ${kName(alt.p)} legt die Binde ordentlich gefaltet auf deinen Tisch (Moral ${MORAL[alt.p.moral]}).` : ''}${n ? ` ${n===1 ? 'Ein Wortführer findet' : 'Zwei Wortführer finden'} die Wahl mutig, und das ist kein Lob.` : ''}`;
}

// ----- Einzelgespräche, Aufruf aus gespraechFuehren. w: Wirkung nach Zahl der Gespräche -----
// Welche Themen gibt es mit p über Lob und Kritik hinaus? {rat: Wortführer um Hilfe bitten, aussprache: Rivale}
function kabineThemen(S, p){
  const K = kabineVon(S), x = kabinenRang(S, S.eigen, K).find(y=>y.p.id===p.id), r = rivalen(S, S.eigen, K).find(y=>y.stufe && (y.a.id===p.id || y.c.id===p.id));
  return {rat:istWortfuehrer(x), aussprache:r ? (r.a.id===p.id ? r.c : r.a) : null, r, K};
}
function kabineGespraech(S, p, art, w){
  const b = BALANCE.kabine.gespraech, T = kabineThemen(S, p), nm = kName(p);
  if(art==='aussprache'){ if(!T.r) return `${nm} weiß gar nicht, was du meinst. Es gibt gerade keinen Streit.`;
    if(Math.random() < (HITZIG.includes(p.charakter) ? b.hitzig : b.aussprache)*w){ T.K.riv[T.r.key] = [Math.max(0, T.r.n-b.ab), T.r.wer]; return `${nm} hat Dampf abgelassen und ${kName(T.aussprache)} danach die Hand gegeben. Es war ein kurzer Händedruck, aber einer.`; }
    if(p.moral>-3) p.moral--; return `${nm} findet, das solltest du lieber ${kName(T.aussprache)} erzählen (Moral ${MORAL[p.moral]}).`; }
  if(!T.rat) return `${nm} würde gern helfen, aber auf ihn hört in der Kabine noch niemand.`;
  const c = (p.moral<0 ? b.ratSauer : b.rat) + (p.charakter==='Führungsspieler' ? 0.15 : p.charakter==='Egoist' ? -0.25 : 0);
  if(Math.random() >= c*w) return `${nm} sagt, er sei Fußballer und kein Pfarrer. Heute ist mit ihm nichts anzufangen.`;
  const l = spielerVon(S,S.eigen).filter(q=>q!==p && q.moral<1).sort((a,c)=>a.moral-c.moral || c.staerke-a.staerke).slice(0, b.helfen), luecke = kabineLuecke(S, T.K);
  l.forEach(q=>{ q.moral++; }); if(luecke) T.K.luecke = null;
  return `${nm} kümmert sich.${luecke ? ` Er füllt die Lücke, die ${luecke.name} hinterlassen hat.` : ''} ${l.length ? `Nach einem langen Mittagessen geht es ${l.map(kName).join(', ').replace(/, ([^,]*)$/, ' und $1')} besser.` : 'Viel zu tun hatte er nicht, die Stimmung ist gut.'}`;
}
// Lob für einen Wortführer spricht sich herum
function lobStrahlt(S, p){
  const R = kabinenRang(S), x = R.find(y=>y.p.id===p.id); if(!istWortfuehrer(x)) return '';
  const g = gruppeVon(grueppchen(S, R), p.id), n = g ? launeAendern(g.leute.map(y=>y.p).filter(q=>q!==p && q.moral<1), BALANCE.kabine.gespraech.lob) : 0;
  return n ? ` Er erzählt es weiter. ${launeText(n, true)}` : '';
}

// ----- Stimmung, reine Anzeige: 0 bis 100 -----
const KABINENLAUNE = x => x<22 ? 'vergiftet' : x<38 ? 'angespannt' : x<54 ? 'durchwachsen' : x<70 ? 'ordentlich' : x<85 ? 'gut' : 'eingeschworen';
function kabineStimmung(S, R, riv, K){
  const f = BALANCE.kabine.fuehrer, g = R.reduce((a,x)=>a+(x.rang<=f ? 3 : 1), 0)||1, m = R.reduce((a,x)=>a+x.p.moral*(x.rang<=f ? 3 : 1), 0)/g;
  return Math.round(begrenzt(56 + m*18 - riv.filter(r=>r.stufe===2).length*8 - riv.filter(r=>r.stufe===1).length*3 - (kabineLuecke(S, K) ? 8 : 0), 0, 100));
}
