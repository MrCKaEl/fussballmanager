// ================= Nationaltrainer: das Amt neben dem Vereinsjob, freie Stellen, Ziele, Entlassung, Länderspiele selbst coachen (ohne Oberfläche) =================
// Je Manager S.nt = {land, seit, ziel, tziel, warn, bil:[Siege, Remis, Niederlagen], kader, v, sperre}, fehlt ohne Amt. Nur europäische Verbände, nur ihre Qualifikation wird ausgespielt.
//   ziel: Platz in der Qualifikationsgruppe, 0 heißt qualifizieren. tziel: Stufe im Turnier wie nmTief. warn: 1 nach einem verfehlten Ziel. kader: selbst nominierte Spieler, v: Elf und Taktik vom letzten Spiel
// S.nm.frei = [Länder ohne Trainer], S.nm.offen = [{a, b, art, r, i}]: Länderspiele, die auf einen Manager warten. Spielt er sie nicht, rechnet sie ntRechnen vor dem nächsten Vereinsspiel (Co-Trainer).
// Ein Länderspiel läuft in einem eigenen kleinen Spielstand mit zwei Mannschaften v1 und v2 (ntSpiel). Er ersetzt S, solange gespielt wird, und trägt das Vereinsleben in S.eltern mit sich.
// Dadurch funktionieren Aufstellung, Taktik und Live-Spiel ohne Sonderfall. S.mini markiert ihn, gespeichert wird beides zusammen.
const NTRUF = (S, vid) => typeof coachRuf==='function' ? coachRuf(S, vid) : begrenzt(20+vereinVon(S,vid).ansehen*0.55, 20, 80); // ohne Trainerprofil zählt das Ansehen des Vereins
const ntPlus = (S, vid, x, grund) => { if(typeof coachPlus==='function') coachPlus(S, vid, x, grund); };
const ntIdx = (S, nat) => S.manager ? S.manager.findIndex(m=>(feldVon(S, m.verein, 'nt')||{}).land===nat) : -1;
const ntVon = (S, nat) => { const i = ntIdx(S, nat); return i<0 ? null : feldVon(S, S.manager[i].verein, 'nt'); };
const ntEuroRang = (S, nat) => nmRangliste(S).filter(k=>NMEUROPA.includes(k)).indexOf(nat);
const ntRufFuer = (S, nat) => Math.round(BALANCE.national.amt.oben - BALANCE.national.amt.spanne*ntEuroRang(S,nat)/53);

// ----- Freie Stellen -----
const ntFrei = S => S.nm.frei || (ntStellen(S, 3), S.nm.frei);
function ntStellen(S, n, extra = []){ // Entlassungen: die übergebenen Länder, dazu so viele zufällige, quer durch die Rangliste
  const N = S.nm, l = nmRangliste(S).filter(k=>NMEUROPA.includes(k) && ntIdx(S,k)<0), da = new Set([...(N.frei||[]), ...extra].filter(k=>ntIdx(S,k)<0));
  for(let i=0;i<n;i++){ const teil = l.slice(Math.floor(l.length*i/n), Math.floor(l.length*(i+1)/n)).filter(k=>!da.has(k)); if(teil.length) da.add(wahl(teil)); }
  N.frei = [...da];
}
// Nach jeder Länderspielpause: Manche Stellen sind besetzt, neue kommen dazu, und ein Verband meldet sich vielleicht von selbst
function ntNeues(S){
  const N = S.nm, B = BALANCE.national.amt; ntFrei(S); N.frei = N.frei.filter(()=>Math.random()>B.besetzt); ntStellen(S, Math.max(0, 3-N.frei.length)+(Math.random()<0.3 ? 1 : 0));
  jederManager(S, ()=>{ delete S.ntRuft; if(S.nt) return; const ruf = NTRUF(S,S.eigen), l = N.frei.filter(k=>ruf>=ntRufFuer(S,k)-(k===nmHeimat(S) ? B.heimat : 0)).sort((a,b)=>ntRufFuer(S,b)-ntRufFuer(S,a)); if(!l.length || Math.random()>B.anruf) return;
    S.ntRuft = l[0]; S.nachrichten.push({t:S.spieltag, typ:'national', text:`Der Verband ${nmVonwo(l[0])} hat angerufen und sucht einen Nationaltrainer. Den Verein dürftest du behalten. Frau Behrens hat sicherheitshalber „ja, vielleicht“ gesagt.`}); });
}
// Chance auf eine freie Stelle: 1 sicher, 0 aussichtslos
function ntChance(S, nat){ const B = BALANCE.national.amt, d = NTRUF(S,S.eigen)+(nat===nmHeimat(S) ? B.heimat : 0)-ntRufFuer(S,nat); return S.ntRuft===nat || d>=0 ? 1 : d>=-B.knapp ? 0.35 : 0; }
function ntBewerben(S, nat){
  if(S.nt) return 'Du hast schon eine Nationalmannschaft.'; if(!ntFrei(S).includes(nat)) return 'Die Stelle ist inzwischen besetzt.';
  if(S.ntNein===S.nm.z) return 'Erst nach der nächsten Länderspielpause wieder.'; if((S.nm.offen||[]).length || S.nm.T && S.nm.T.saison===S.saison && !S.nm.T.sieger) return 'Während der Länderspiele wird nicht verhandelt.';
  if(Math.random()>=ntChance(S,nat)){ S.ntNein = S.nm.z; return `${nmName(nat)} hat sich für jemand anderen entschieden. Die Absage kam als Vordruck.`; }
  ntAntreten(S, nat); return `Du bist Nationaltrainer: ${nmName(nat)}. Den Trainingsanzug schickt der Verband, die Größe hat er geraten.`;
}
function ntAntreten(S, nat){
  S.nm.frei = (S.nm.frei||[]).filter(k=>k!==nat); delete S.ntRuft; S.nt = {land:nat, seit:S.saison, warn:0, bil:[0,0,0]}; nmMerk = {};
  if(S.nm.q && !S.nm.dabei) S.nt.ziel = ntZielVon(S, nat, nmTurnierArt(S.nm.q.saison+1)); // sonst stehen neue Ziele mit dem Turnier oder der nächsten Qualifikation an
}
function ntWeg(S, i, grund, gefeuert){ // i: Manager
  mitManager(S, i, ()=>{ const k = S.nt.land; delete S.nt; S.ntNein = S.nm.z; (S.nm.frei = S.nm.frei||[]).push(k); nmMerk = {}; if(gefeuert) ntPlus(S, S.eigen, BALANCE.national.amt.ruf.weg, `Als Nationaltrainer entlassen: ${nmName(k)}`);
    S.nachrichten.push({t:S.spieltag, typ:'national', text:grund}); });
}
// Jahre später oder nach einem Vereinswechsel bleibt das Amt: MANAGER_FELDER und vereinUebernehmen nehmen S.nt mit

// ----- Ziele -----
function ntZielVon(S, nat, art){ const topf = Math.floor(ntEuroRang(S,nat)/9); return art==='em' ? (topf<2 ? 0 : Math.min(5, topf+1)) : topf<1 ? 0 : Math.min(5, topf+1); }
const ntZielText = (S, nt, art) => nt.tziel ? nt.tziel===1 ? 'Dabei sein und ordentlich aussehen' : `Mindestens das ${NMTURNIER[S.nm.T.art].runden[nt.tziel-2]} erreichen` : nt.ziel===undefined ? 'Erst einmal Ruhe reinbringen' : nt.ziel===0 ? `Für die ${NMTURNIER[art].kurz} qualifizieren` : `In der Gruppe mindestens Platz ${nt.ziel}`;
const ntArt = S => S.nm.q ? nmTurnierArt(S.nm.q.saison+1) : '';
function ntZiele(S){ if(S.manager) jederManager(S, ()=>{ if(S.nt){ S.nt.ziel = ntZielVon(S, S.nt.land, nmTurnierArt(Math.floor(S.nm.z/10)+1)); delete S.nt.tziel; } }); }
function ntTurnierZiel(S, T){ jederManager(S, ()=>{ if(!S.nt || !T.kader[S.nt.land]) return; const r = nmRangliste(S).filter(k=>T.kader[k]).indexOf(S.nt.land), n = T.art==='wm' ? 1 : 0; S.nt.tziel = r<4 ? 4+n : r<8 ? 3+n : r<16 ? 2+(n && r<12 ? 1 : 0) : 1; }); }
// fehl: 0 geschafft, 1 knapp verfehlt, ab 2 deutlich. was: Satz zum Ergebnis
function ntUrteil(S, i, fehl, was, plus){
  const R = BALANCE.national.amt.ruf, nt = feldVon(S, S.manager[i].verein, 'nt'), L = nmVonwo(nt.land);
  if(fehl>0 && (fehl>1 || nt.warn)){ ntWeg(S, i, `${was} Der Verband ${L} trennt sich von dir und dankt für „die gemeinsame Zeit“. Dein Name ist schon vom Parkplatz gekratzt.`, true); return; }
  mitManager(S, i, ()=>{ S.nt.warn = fehl>0 ? 1 : 0; ntPlus(S, S.eigen, fehl>0 ? R.fehl : R.ziel+(plus||0), `Nationaltrainer: ${was}`);
    S.nachrichten.push({t:S.spieltag, typ:'national', text:fehl>0 ? `${was} Der Präsident des Verbands ${L} spricht dir das Vertrauen aus. Du weißt, was das heißt.` : /(Welt|Europa)meister\.$/.test(was) ? `${was} Der Verband ${L} will eine Straße nach dir benennen. Frei ist im Moment nur der Wendehammer.` : `${was} Der Verband ${L} ist zufrieden und verlängert per Handschlag.`}); });
}
function ntQuali(S, s, T){
  const art = nmTurnierArt(s), gruppe = k => T.findIndex(t=>t.some(r=>r.id===k)), platz = k => T[gruppe(k)].findIndex(r=>r.id===k)+1, pech = [];
  S.manager.forEach((m,i)=>{ const nt = feldVon(S, m.verein, 'nt'); if(!nt) return; const k = nt.land, da = S.nm.dabei.includes(k), p = platz(k); if(nt.ziel===undefined) return;
    ntUrteil(S, i, da ? 0 : nt.ziel===0 ? (p>3 ? 2 : 1) : p-nt.ziel, da ? `Die Qualifikation ist geschafft, ihr fahrt zur ${NMTURNIER[art].kurz}.` : `Platz ${p} in der Qualifikation, die ${NMTURNIER[art].kurz} findet ohne euch statt.`, da && nt.ziel ? 2 : 0); });
  nmRangliste(S).filter(k=>NMEUROPA.includes(k)).slice(0,20).forEach(k=>{ if(!S.nm.dabei.includes(k)) pech.push(k); }); ntStellen(S, 1, mischen(pech).slice(0,4));
}
function ntTurnier(S, T){
  S.manager.forEach((m,i)=>{ const nt = feldVon(S, m.verein, 'nt'); if(!nt || !nt.tziel || !T.kader[nt.land]) return; const t = nmTief(T, nt.land), X = NMTURNIER[T.art];
    ntUrteil(S, i, Math.max(0, nt.tziel-t), `${X.kurz} ${T.jahr}, ${nmName(nt.land)}: ${nmWeg(T, nt.land)}.`, T.sieger===nt.land ? BALANCE.national.amt.ruf.titel : Math.max(0, t-nt.tziel)*2); const n = feldVon(S, m.verein, 'nt'); if(n) delete n.tziel; });
  ntStellen(S, 1, mischen(NMEUROPA.filter(k=>T.kader[k] && nmRang(S,k)<=16 && nmTief(T,k)<3)).slice(0,3));
}

// ----- Länderspiele, die auf einen Manager warten -----
function ntOffen(S, a, b, art, r, i){ const A = ntIdx(S,a), B = ntIdx(S,b); if((A<0) === (B<0)) return false; // ohne Manager oder zwei gegeneinander: wird gerechnet
  (S.nm.offen = S.nm.offen||[]).push({a, b, art, r, i}); return true; }
const ntMein = S => S.nt && S.nm && (S.nm.offen||[]).find(x=>x.a===S.nt.land || x.b===S.nt.land);
const ntKader = (S, k, art) => art==='t' || art==='k' ? nmTurnierKader(S, k) : nmKader(S, k);
function ntEintragen(S, o, x, zus){ // Ergebnis ablegen und weitermachen, wo der Ablauf angehalten hat
  const N = S.nm; if(o.art==='q') N.q.sp.push([...x, o.r]); else if(o.art==='f') N.sp.push([...x, o.r]); else N.T.sp.push([...x, o.r, ...(zus ? [zus] : [])]);
  [o.a,o.b].forEach((k,s)=>{ const nt = ntVon(S,k); if(!nt) return; const d = (s ? -1 : 1)*nmSieger([...x, 0, zus]); nt.bil[d>0 ? 0 : d ? 2 : 1]++; });
  N.offen.splice(N.offen.indexOf(o), 1); if(N.offen.length) return;
  if(N.q && N.q.sp.length>=270 && !N.dabei) nmQualifiziert(S, N.q.saison+1); else if(o.art==='t' || o.art==='k') nmRundeSchluss(S);
}
// Der Co-Trainer übernimmt alles, was noch offen ist
function ntRechnen(S, merk){ while(S.nm && (S.nm.offen||[]).length){ const o = S.nm.offen[0], [x, zus] = nmSpiel(S, o.a, o.b, o.art, ntKader(S,o.a,o.art), ntKader(S,o.b,o.art), merk); ntEintragen(S, o, x, zus); } }
// Vor einem Vereinsspiel: alle Länderspiele bis dahin sind vorbei
function ntVorAnpfiff(S){ if(!nmAn(S) || !S.nm || !(S.nm.offen||[]).length) return; ntRechnen(S); nmBis(S, null, true); }
// Solange ein Manager noch spielt, steht nicht fest, wer wie oft eingesetzt wird. Unterwegs sind alle Nominierten
function ntReisende(S, merk){ [...new Set(S.spieler.map(p=>p.nat))].filter(k=>NMALLE[k]).forEach(k=>nmKader(S,k).forEach(r=>{ if(r.fremd===undefined && !merk[r.id]) merk[r.id] = {nat:k, sp:0, tore:0}; })); }

// ----- Der kleine Spielstand für ein Länderspiel -----
function ntSpieler(S, r, vid){
  const z = S.spieler.find(p=>p.id===r.id), w = z ? null : r.fremd===undefined && auslandZeile(S, r.id), p = z ? JSON.parse(JSON.stringify(z)) : w ? auslandVoll(w) : auslandVoll([+r.id.slice(1), r.vor, r.name, r.nat, r.pos, r.alt, r.st, r.st, S.saison+2, 0]);
  ['leihe','vk','frei','ende','versprechen','sperren','kl'].forEach(k=>delete p[k]); if(!z) p.frische = ganz(...BALANCE.national.amt.frische);
  return Object.assign(p, {id:r.id, verein:vid, klub:r.v ? vereinVon(S, r.v).name : '', stamm:4, sn:[0,0,0], gelb:0});
}
// Länder, die das Spiel sonst nicht kennt. Nicht aufzählbar, damit kein Nachwuchs und kein Trainer von dort kommt
function ntNation(k){ if(!NATIONEN[k]) Object.defineProperty(NATIONEN, k, {value:[nmName(k), 'en', 0, nmLand(k)[2].length===2 ? nmLand(k)[2] : 'de'], enumerable:false, configurable:true, writable:true}); }
function ntSpiel(S, o){
  const ich = S.nt.land, gast = o.b===ich, frei = o.art==='t' || o.art==='k', T = S.nm.T, basis = nmBasis(S), M = {mini:{o, nat:{v1:o.a, v2:o.b}, ich, ort:frei ? {name:`${nmTurnierName(T)}`, kurz:NMTURNIER[T.art].kurz, plaetze:68000} : null}, eltern:S, format:FORMAT, saison:S.saison, spieltag:S.spieltag, vereine:[], spieler:[], spiele:[], live:null, schlange:[], naechsteId:S.naechsteId, kal:1, schiris:S.schiris, letzterSpieltag:S.letzterSpieltag, ...(S.liga ? {liga:S.liga} : {}), ...(S.kalAlt ? {kalAlt:S.kalAlt} : {})};
  [o.a,o.b].forEach((k,i)=>{ ntNation(k); const K = ntKader(S,k,o.art), kraft = nmKraft(S,k,K), r = nmRang(S,k), v = {id:'v'+(i+1), name:nmName(k), kurz:k, nat:k, niveau:Math.round(kraft), plaetze:Math.round(begrenzt(75000-r*900, 6000, 75000)/500)*500, taktik:{ausrichtung:0}, ansehen:Math.round(begrenzt(95-r*0.7, 20, 95)), konto:0, elf:[]};
    stilWuerfeln(v); M.vereine.push(v); K.forEach(z=>M.spieler.push(ntSpieler(S,z,v.id))); });
  const vid = gast ? 'v2' : 'v1', runde = o.art==='q' ? `Qualifikation ${NMTURNIER[ntArt(S)].kurz}, ${o.r+1}. Spieltag` : o.art==='f' ? 'Testspiel' : `${nmTurnierName(T)}, ${nmRundeName(T, o.r)}`;
  M.manager = [{name:S.manager[S.aktiv].name, verein:vid}]; M.aktiv = 0; const d = managerDaten(M, vid, S.stufe); delete d.vhs; Object.assign(M, d, {stab:{...stabVon(S)}});
  trainerDazu(M); M.vereine.forEach(v=>aufstellen(M, v, v.id===vid ? '4-4-2' : v.stil.formation, true));
  const sp = {t:S.spieltag, pk:0, h:'v1', g:'v2', th:null, tg:null, ...(frei ? {neutral:1} : {}), ...(o.art==='k' ? {} : {liga:1})}; M.pokal = {saison:S.saison, runde:0, plan:[{n:runde, s:0}], termine:[S.spieltag], spiele:[sp], klubs:[], spieler:[], dran:true, sieger:null, rang:{}, spaeter:{}};
  const nt = S.nt, me = vereinVon(M,vid), da = new Set(spielerVon(M,vid).map(p=>p.id)); Object.entries(nt.sperre||{}).forEach(([id,n])=>{ const p = M.spieler.find(x=>x.id===id); if(p) p.sperren = {p:n}; });
  if(nt.v && nt.v.elf.every(id=>da.has(id))) Object.assign(me, JSON.parse(JSON.stringify(nt.v))); else if(nt.v){ aufstellen(M, me, nt.v.formation||'4-4-2', true); me.taktik = {...JSON.parse(JSON.stringify(nt.v.taktik)), md:null}; delete me.taktik.std; delete me.taktik.mann; delete me.taktik.zone; }
  return M;
}
const ntMerken = (M, S) => { const v = vereinVon(M, M.eigen); S.nt.v = JSON.parse(JSON.stringify({elf:v.elf, formation:v.formation, taktik:v.taktik, rolle:v.rolle, ort:v.ort, bank:v.bank})); };
function ntAnpfiff(M){
  const v = vereinVon(M, M.eigen), m = spielerMap(M), sp = M.pokal.spiele[0]; let neu = false;
  if(!elfPruefen(M, M.eigen).ok || v.elf.some(id=>!m[id] || fehltHeute(M, m[id]))){ aufstellen(M, v, v.formation||'4-4-2', true); neu = true; }
  antreten(M, [sp]); M.live = {i:0, pk:1, L:spielStart(M, sp, true)}; return neu;
}
// Abpfiff im kleinen Spielstand, aus spieltagAbschliessen: nur, was für Bericht und Rückgabe nötig ist
function ntAbpfiff(M){
  const sp = liveSpiel(M), L = M.live.L, m = spielerMap(M), d = heimDiff(sp), s = sp.h===M.eigen ? 0 : 1; sp.tore.sort((x,y)=>x[0]-y[0]); sp.z = besucherZahl(M, sp, L.ausl);
  sp.ticker = L.ticker.filter(e=>e[1]!=='chance' && e[1]!=='szene'); if(L.st){ sp.stat = [Math.round(L.st.bb[0]/L.min*100), L.st.sch[0], L.st.sch[1], Math.round((L.st.xg||[0,0])[0]*100), Math.round((L.st.xg||[0,0])[1]*100)]; if(L.st.hm) sp.hm = L.st.hm.map(r=>r.map(x=>Math.round(x*10))); }
  sp.noten = L.gespielt[s].map(id=>[id, noteVon(m[id], L.tf&&L.tf[id], sp.tore.filter(x=>x[1]===id).length, s ? -d : d, s ? sp.th : sp.tg)]); kartenBuchen(M, sp, L, m); sp.karten = (L.karten||[]).length;
  M.mini.gespielt = L.gespielt; M.live = null; M.pokal.dran = false; M.pokal.zuletzt = 0; M.nachspiel = true;
}
// Zurück ins Vereinsleben: Ergebnis, Länderspiele, Verletzungen und Sperren mitnehmen
function ntZurueck(M){
  const S = M.eltern, o = S.nm.offen.find(x=>x.a===M.mini.o.a && x.b===M.mini.o.b); S.gespeichert = M.gespeichert; ntMerken(M, S); if(!M.mini.gespielt || !o) return S;
  const sp = M.pokal.spiele[0], m = spielerMap(M), x = [o.a, o.b, sp.th, sp.tg], zus = sp.elf || (sp.nv ? 1 : 0), R = Object.fromEntries([o.a,o.b].flatMap(k=>ntKader(S,k,o.art).map(r=>[r.id,r]))), seiten = [0,1].map(s=>[M.mini.gespielt[s].map(id=>R[id]).filter(Boolean), sp.tore.filter(t=>t[2]===s && R[t[1]]).map(t=>R[t[1]])]);
  nmBuchen(S, o.a, o.b, o.art, x, zus, seiten); const nt = S.nt; nt.sperre = {};
  M.spieler.forEach(p=>{ const q = S.spieler.find(y=>y.id===p.id); if(p.verein===M.eigen && p.sperren && p.sperren.p>0) nt.sperre[p.id] = p.sperren.p; if(!q) return;
    if(p.verl>0 && !(q.verl>0)){ q.verl = p.verl; if(p.vl) q.vl = p.vl; else delete q.vl; nachrichtAn(S, q.verein, `${q.vorname} ${q.name} hat sich im Länderspiel verletzt${p.vl ? ` (${diagnose(p)})` : ''} und fehlt ${p.verl===1 ? 'ein Spiel' : p.verl+' Spiele'}.`, 'medizin'); }
    if(M.mini.gespielt.some(l=>l.includes(p.id))) q.frische = Math.max(0, Math.round(q.frische-BALANCE.national.amt.muede)); });
  ntEintragen(S, o, x, zus); nmBis(S); nmMerk = {}; return S;
}
