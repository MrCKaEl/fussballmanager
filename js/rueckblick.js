// ================= Rückblick auf den Spieltag ohne Oberfläche: Elf des Spieltags und Besonderheiten aller Spiele =================
// spielEnde sammelt je Spiel über rueckSammeln, was im Spielplan nicht steht (Noten, Plätze, Karten, Verletzte), in S.rueckRoh.
// Sind alle Spiele vorbei, macht rueckBauen daraus S.rueck = {liga, pokal}, jeweils nur der letzte Spieltag, und wirft S.rueckRoh weg.
// {k: Kennung (der Pokal liegt vor dem Spieltag), saison, t, pk?, form, elf:[[pid, Platz, Note, Tore, Verein, Name, wie oft in dieser Saison]], txt:[{typ, text, v:[Vereine]}], tore, z, rot, gelb}
// Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.rueck
const rueckRoh = S => S.rueckRoh || (S.rueckRoh = {sp:[], el:[]});
const rueckName = p => `${p.vorname} ${p.name}`;

// roh: {Spieler-ID: {n: Note, roh: ungerundet}}. Die Grundstärke zählt für die Elf nur zum Teil, sonst stünden jede Woche dieselben Stars darin
function rueckSammeln(S, sp, L, roh){
  const R = rueckRoh(S), m = spielerMap(S), b = BALANCE.rueck, v = [sp.h, sp.g].map(id=>vereinVon(S,id)), dauer = spielLaenge(L);
  const x = {h:sp.h, g:sp.g, rot:[], gelb:0, verl:[]};
  (L.karten||[]).forEach(([min,pid,s,typ])=>{ if(typ==='g') x.gelb++; else if(m[pid]) x.rot.push([min, rueckName(m[pid]), s, typ]); });
  [0,1].forEach(s=> L.gespielt[s].forEach(pid=>{ const p = m[pid]; if(!p || !roh[pid]) return;
    if(p.verl>=b.verletzt) x.verl.push([rueckName(p), s, p.verl]); // wer verletzt ist, spielt nicht: Es muss heute passiert sein
    const rein = (sp.wechsel||[]).find(w=>w[3]===pid), raus = (sp.wechsel||[]).find(w=>w[2]===pid), rot = x.rot.length && (L.karten||[]).some(k=>k[1]===pid && k[3]!=='g');
    if(rot || (raus ? raus[0] : dauer)-(rein ? rein[0] : 0) < b.minuten) return;
    const platz = L.rolle[s][pid] || (v[s].rolle||{})[pid] || p.pos, tore = sp.tore.filter(t=>t[1]===pid).length, zuNull = !(s ? sp.th : sp.tg);
    const wert = roh[pid].roh + (p.staerke-66)/11*b.staerke - (zuNull && ['TW','AB'].includes(GRUPPE[platz]) ? b.zuNull : 0);
    R.el.push([pid, platz, roh[pid].n, tore, p.verein, Math.round(wert*100)/100]);
  }));
  R.sp.push(x);
}

// Die beste Elf aus allen, die dort gespielt haben. Von mehreren Formationen gewinnt die mit den besten Noten
function rueckElf(S, liste){
  const b = BALANCE.rueck, sortiert = liste.slice().sort((a,c)=>a[5]-c[5]); let beste = null;
  b.formationen.forEach(f=>{
    const frei = sortiert.slice(), je = {}, elf = []; let summe = 0;
    // seltene Plätze zuerst, sonst nimmt ein voller Verein dem Torwart den Platz weg
    FORMATIONEN[f].forEach(platz=>{ const i = frei.findIndex(x=>x[1]===platz && (je[x[4]]||0)<b.jeVerein); if(i<0) return;
      const x = frei.splice(i,1)[0]; je[x[4]] = (je[x[4]]||0)+1; elf.push(x); summe += x[5]; });
    if(elf.length===11 && (!beste || summe<beste.summe)) beste = {f, elf, summe};
  });
  return beste;
}

// Serie eines Vereins bis zum Spieltag t: wie viele Spiele am Stück gilt die Bedingung (Tore, Gegentore)?
function rueckSerie(S, vid, t, ob){
  let n = 0; const l = S.spiele.filter(sp=>sp.t<=t && sp.th!==null && (sp.h===vid || sp.g===vid)).sort((a,c)=>c.t-a.t);
  for(const sp of l){ if(!ob(...(sp.h===vid ? [sp.th,sp.tg] : [sp.tg,sp.th]))) break; n++; }
  return {n, alle:n===l.length};
}
const RUECK_ZAHL = ['null','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'];
const rueckZahl = n => RUECK_ZAHL[n] || String(n);

// Besonderheiten: jede bekommt ein Gewicht, die wichtigsten bleiben. Je Spiel höchstens eine zum Ergebnis und eine zu einem Spieler, damit kein Spiel alles füllt
function rueckTexte(S, runde, R, pk, t){
  const b = BALANCE.rueck, m = spielerMap(S), T = [], N = id => vereinVon(S,id).name, P = id => m[id] ? rueckName(m[id]) : 'ein Unbekannter';
  const neu = (g, typ, text, v, sp, mann) => T.push({g:g+Math.random()*4, typ, text, v:v||[], sp:sp && runde.indexOf(sp)+(mann ? 'm' : 'e')});
  const vor = pk ? null : tabelle({...S, spiele:S.spiele.filter(sp=>sp.t<t)}), nach = pk ? null : tabelle(S), platz = (tab, id) => tab.findIndex(r=>r.id===id)+1;
  runde.forEach(sp=>{
    const d = heimDiff(sp), sg = d>=0 ? sp.h : sp.g, vl = d>=0 ? sp.g : sp.h, erg = `${Math.max(sp.th,sp.tg)}:${Math.min(sp.th,sp.tg)}`, diff = Math.abs(sp.th-sp.tg), summe = sp.th+sp.tg, beide = [sp.h,sp.g];
    const vS = vereinVon(S,sg), vV = vereinVon(S,vl), art = sp.elf ? 'im Elfmeterschießen' : sp.nv ? 'nach Verlängerung' : `mit ${erg}`;
    // Überraschungen
    if(pk && d && klein(vS) && !vV.liga) neu(95, 'pokal', wahl([`Sensation: ${N(sg)} (${vS.liga}) wirft ${N(vl)} ${art} aus dem Pokal.`, `${N(sg)} aus der ${vS.liga} schlägt ${N(vl)} ${art}. Der Mannschaftsbus der Verlierer fuhr ohne Musik nach Hause.`]), beide, sp);
    if(!pk && d){ const pS = platz(vor,sg), pV = platz(vor,vl), frueh = t<=b.tabelleAb, um = frueh ? (vV.ansehen-vS.ansehen)/3 : pS-pV;
      if(um>=b.ueberraschung) neu(60+um*2, 'plus', frueh ? `Überraschung: Außenseiter ${N(sg)} schlägt ${N(vl)} ${art}.` : wahl([`Überraschung: Der ${pS}. ${N(sg)} schlägt den ${pV}. ${N(vl)} ${art}.`, `${N(sg)} schlägt ${N(vl)} ${art}. Vorher lagen ${pS-pV} Plätze dazwischen, zu sehen war das nicht.`]), beide, sp); }
    // Torreich oder deutlich
    if(diff>=b.kantersieg) neu(50+diff*7, 'ball', wahl([`${N(sg)} lässt ${N(vl)} keine Chance und gewinnt ${art}.`, `${N(vl)} kommt gegen ${N(sg)} mit ${Math.min(sp.th,sp.tg)}:${Math.max(sp.th,sp.tg)} unter die Räder.`]), beide, sp);
    else if(summe>=b.torreich) neu(40+summe*4, 'ball', wahl([`${summe} Tore zwischen ${N(sp.h)} und ${N(sp.g)}, Endstand ${sp.th}:${sp.tg}. Beide Abwehrreihen bekommen Post vom Trainer.`, `${N(sp.h)} gegen ${N(sp.g)} endet ${sp.th}:${sp.tg}. Wer zwischendurch Bier holte, hat etwas verpasst.`]), beide, sp);
    if(!pk && istDerby(vereinVon(S,sp.h), vereinVon(S,sp.g))) neu(38, 'fans', d ? wahl([`Das Derby geht an ${N(sg)}, ${erg} gegen ${N(vl)}. ${t>HINRUNDE ? 'Bis zur nächsten Saison' : 'Bis zum Rückspiel'} wird das regelmäßig erwähnt.`, `${N(sg)} gewinnt das Derby gegen ${N(vl)} ${art}. Montag im Büro wird es für manche ungemütlich.`, `Derbysieg für ${N(sg)}, ${erg} gegen ${N(vl)}. Die Kneipen meldeten Nachschubprobleme.`])
      : wahl([`Das Derby zwischen ${N(sp.h)} und ${N(sp.g)} endet ${sp.th}:${sp.tg}. Beide Seiten erklären sich zum Sieger.`, `${sp.th}:${sp.tg} im Derby zwischen ${N(sp.h)} und ${N(sp.g)}. Die Vorherrschaft bleibt ungeklärt.`]), beide, sp);
    // Torschützen
    const je = {}; sp.tore.forEach(x=>{ je[x[1]] = (je[x[1]]||0)+1; });
    Object.entries(je).filter(x=>x[1]>=3).forEach(([id,n])=>{ const s = sp.tore.find(x=>x[1]===id)[2]; neu(52+n*10, 'ball', n===3 ? wahl([`${P(id)} trifft dreimal für ${N(beide[s])}. Den Ball durfte er behalten.`, `Dreierpack: ${P(id)} erzielt drei Tore gegen ${N(beide[1-s])}.`]) : `${P(id)} schießt ${rueckZahl(n)} Tore gegen ${N(beide[1-s])}. Der Torwart wollte danach keine Fragen beantworten.`, beide, sp, 1); });
    // Verlauf: größter Rückstand, spätes und schnelles Tor
    let h = 0, g = 0, rh = 0, rg = 0; const lauf = sp.tore.map(x=>{ x[2] ? g++ : h++; rh = Math.max(rh, g-h); rg = Math.max(rg, h-g); return [x, h, g]; });
    const rueck = sp.th===sp.tg ? Math.max(rh,rg) : sp.th>sp.tg ? rh : rg, dreher = sp.th===sp.tg ? (rh>=rg ? sp.h : sp.g) : sp.th>sp.tg ? sp.h : sp.g;
    if(rueck>=2) neu(58+rueck*8, 'plus', `${N(dreher)} liegt gegen ${N(dreher===sp.h?sp.g:sp.h)} mit ${rueckZahl(rueck)} Toren zurück und ${sp.th===sp.tg ? `holt noch ein ${sp.th}:${sp.tg}` : `gewinnt trotzdem ${erg}`}.`, beide, sp);
    const letztes = lauf[lauf.length-1];
    if(letztes && letztes[0][0]>=b.spaet && letztes[0][0]<=90 && diff<=1 && rueck<2){ const [x] = letztes, wer = beide[x[2]];
      neu(48+letztes[0][0]-b.spaet, 'uhr', sp.th===sp.tg ? `${P(x[1])} rettet ${N(wer)} in der ${x[0]}. Minute ein ${sp.th}:${sp.tg} gegen ${N(beide[1-x[2]])}.` : `${P(x[1])} trifft in der ${x[0]}. Minute zum Sieg für ${N(wer)} gegen ${N(beide[1-x[2]])}.`, beide, sp); }
    if(lauf.length && lauf[0][0][0]<=b.frueh){ const x = lauf[0][0]; neu(34, 'uhr', `Blitztor: ${P(x[1])} trifft für ${N(beide[x[2]])} schon in der ${x[0]}. Minute. Auf den Rängen suchten einige noch ihren Platz.`, beide, sp, 1); }
  });
  R.sp.forEach(x=>{ const sp = runde.find(y=>y.h===x.h && y.g===x.g);
    if(x.rot.length>1) neu(62, 'karte', `${rueckZahl(x.rot.length)[0].toUpperCase()+rueckZahl(x.rot.length).slice(1)} Platzverweise zwischen ${N(x.h)} und ${N(x.g)}: ${x.rot.map(k=>`${k[1]} (${k[0]}.)`).join(', ')}.`, [x.h,x.g], sp, 1);
    else if(x.rot.length){ const [min, name, s, typ] = x.rot[0], wer = s ? x.g : x.h, er = sp ? (s ? -1 : 1)*heimDiff(sp) : 0;
      neu(min<=30 ? 50 : 38, 'karte', `${name} sieht in der ${min}. Minute ${typ==='r'?'Rot':'Gelb-Rot'}. ${N(wer)} ${er>0 ? 'gewinnt auch zu zehnt' : er<0 ? 'verliert' : 'rettet zu zehnt ein Unentschieden'}.`, [x.h,x.g], sp, 1); }
    x.verl.forEach(([name,s,n])=> neu(36+Math.min(n,10), 'verletzt', `${name} (${N(s ? x.g : x.h)}) hat sich verletzt und fehlt etwa ${n} Spiele.`, [s ? x.g : x.h], sp, 1)); });
  if(!pk){
    const v1 = vor[0], n1 = nach[0], n2 = nach[1], abst = n1.pkt-n2.pkt;
    if(t===SPIELTAGE) neu(200, 'pokal', `${N(n1.id)} ist Meister, mit ${n1.pkt} Punkten vor ${N(n2.id)}.`, [n1.id]);
    else if(t>1 && v1.id!==n1.id) neu(90, 'plus', `Neuer Tabellenführer: ${N(n1.id)} löst ${N(v1.id)} ab.`, [n1.id, v1.id]);
    else if(t>3) neu(15, 'tabelle', abst ? `${N(n1.id)} bleibt vorn, ${abst===1?'ein Punkt':rueckZahl(abst)+' Punkte'} vor ${N(n2.id)}.` : `${N(n1.id)} bleibt vorn, punktgleich mit ${N(n2.id)}.`, [n1.id]);
    const vl = vor[vor.length-1].id, nl = nach[nach.length-1].id; if(t>b.tabelleAb && t<SPIELTAGE && vl!==nl) neu(44, 'minus', `${N(nl)} rutscht auf den letzten Platz.`, [nl, vl]);
    S.vereine.forEach(v=>{ const s = rueckSerie(S, v.id, t, (a,c)=>a>c), n = rueckSerie(S, v.id, t, (a,c)=>a<c), oS = rueckSerie(S, v.id, t, (a,c)=>a<=c), oN = rueckSerie(S, v.id, t, (a,c)=>a>=c);
      const davor = f => rueckSerie(S, v.id, t-1, f);
      if(s.n>=b.serie) neu(36+s.n*4, 'plus', s.alle ? `${N(v.id)} gewinnt weiter alles, ${rueckZahl(s.n)} Siege in ${rueckZahl(s.n)} Spielen.` : `${N(v.id)} feiert den ${s.n}. Sieg in Folge.`, [v.id]);
      else if(oN.n>=b.ungeschlagen && oN.n%2===0) neu(28+oN.n, 'plus', `${N(v.id)} ist seit ${oN.n} Spielen ungeschlagen.`, [v.id]);
      if(n.n>=b.serie) neu(36+n.n*4, 'minus', `${N(v.id)} verliert zum ${n.n}. Mal hintereinander. ${wahl(['Der Trainer lobt die Trainingseindrücke.', 'Der Vorstand spricht dem Trainer das Vertrauen aus, was selten beruhigt.', 'In der Geschäftsstelle geht nur noch der Anrufbeantworter ans Telefon.'])}`, [v.id]);
      else if(oS.n>=b.sieglos && oS.n%2===0) neu(28+oS.n, 'minus', `${N(v.id)} wartet seit ${oS.n} Spielen auf einen Sieg.`, [v.id]);
      const a = davor((x,y)=>x<=y), c = davor((x,y)=>x>=y);
      if(s.n===1 && a.n>=b.sieglos) neu(46+a.n, 'plus', a.alle ? `${N(v.id)} gewinnt zum ersten Mal in dieser Saison.` : `${N(v.id)} gewinnt wieder, nach ${a.n} Spielen ohne Sieg.`, [v.id]);
      if(n.n===1 && c.n>=b.ungeschlagen) neu(46+c.n, 'minus', c.alle ? `${N(v.id)} verliert zum ersten Mal in dieser Saison.` : `${N(v.id)} verliert wieder, nach ${c.n} Spielen ohne Niederlage.`, [v.id]); });
    // Torjägerliste
    const heute_ = {}; runde.forEach(sp=> sp.tore.forEach(x=>{ heute_[x[1]] = (heute_[x[1]]||0)+1; }));
    const tore = p => (p.sn||[0,0])[1], spitze = f => { let max = 0, l = []; S.spieler.forEach(p=>{ const n = f(p); if(n>max){ max = n; l = [p]; } else if(n && n===max) l.push(p); }); return {max, l}; };
    const jetzt = spitze(tore), davor = spitze(p=>tore(p)-(heute_[p.id]||0));
    if(t>3 && jetzt.l.length===1 && heute_[jetzt.l[0].id] && !(davor.l.length===1 && davor.l[0]===jetzt.l[0])) neu(47, 'ball', `${rueckName(jetzt.l[0])} (${N(jetzt.l[0].verein)}) führt mit ${jetzt.max} Toren jetzt allein die Torjägerliste an.`, [jetzt.l[0].verein]);
  }
  const nullnull = runde.filter(sp=>!sp.th && !sp.tg && !sp.nv);
  if(nullnull.length>1) neu(26, 'uhr', `${rueckZahl(nullnull.length)[0].toUpperCase()+rueckZahl(nullnull.length).slice(1)} Spiele enden 0:0. Für die Zusammenfassung reichten vier Minuten.`, []);
  const raus = [], je = new Set();
  const schluss = x => x.text.split('. ').pop(); // derselbe Spruch nicht zweimal am Tag
  T.sort((x,y)=>y.g-x.g).forEach(x=>{ if(raus.some(y=>schluss(y)===schluss(x)) || raus.length>=b.texte || x.sp && je.has(x.sp) || raus.filter(y=>y.typ===x.typ).length>=(x.typ==='fans' ? 1 : b.jeArt)) return; je.add(x.sp); raus.push({typ:x.typ, text:x.text, v:x.v}); });
  return raus;
}

// Nach dem letzten Spiel der Runde, bevor sich Kader, Tabelle und Pokal weiterdrehen
function rueckBauen(S, runde, pk){
  const R = S.rueckRoh; delete S.rueckRoh;
  if(!R || R.sp.length<runde.length) return; // Update mitten im Spieltag: diesmal ohne Rückblick
  const t = S.spieltag, r = {k:S.saison*100+t-(pk ? 0.5 : 0), saison:S.saison, t, txt:rueckTexte(S, runde, R, pk, t), elf:[],
    tore:runde.reduce((a,sp)=>a+sp.th+sp.tg,0), z:runde.reduce((a,sp)=>a+(sp.z||0),0), gelb:R.sp.reduce((a,x)=>a+x.gelb,0), rot:R.sp.reduce((a,x)=>a+x.rot.length,0)};
  if(pk){ r.pk = runde[0].pk; r.n = rundeText(S, runde[0]); if(runde[0].w) r.w = runde[0].w; }
  const e = rueckElf(S, R.el), m = spielerMap(S);
  if(e){ r.form = e.f;
    r.elf = e.elf.map(([pid,platz,n,tore,vid])=>{ const p = m[pid]; let mal = 0;
      if(!pk){ p.ed = p.ed && p.ed[0]===S.saison ? [S.saison, p.ed[1]+1] : [S.saison, 1]; mal = p.ed[1]; }
      return [pid, platz, n, tore, vid, p.name, mal]; });
    r.best = e.elf.slice().sort((a,c)=>a[2]-c[2] || a[5]-c[5])[0][0]; }
  S.rueck = {...S.rueck, [pk ? 'pokal' : 'liga']:r};
}
// Der neueste Rückblick, den der aktive Manager noch nicht gesehen hat
const rueckNeuester = S => Object.values(S.rueck||{}).sort((a,b)=>b.k-a.k)[0] || null;
const rueckUngesehen = S => { const r = rueckNeuester(S); return r && (S.manager[S.aktiv].rueck||0)<r.k ? r : null; };
