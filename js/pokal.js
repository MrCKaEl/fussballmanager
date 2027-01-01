// ================= Pokal: Auslosung, Runden, Verlängerung, Elfmeterschießen, Prämien =================
// Alle Wettbewerbe neben der Liga haben dieselbe Form: S.pokal, S.rel (Relegation und Playoffs, js/relegation.js), S.cl, S.el und S.ec (international, js/europa.js):
// {saison, f, runde, termine, spiele, klubs, spieler, dran, sieger, rang, spaeter}. f: Land in POKALE oder Grenze in RELEGATION, fehlt bei Pokalen, die vor der Reform vom 28.12.2026 begonnen haben (POKAL_ALT).
// Ihre Spiele sehen aus wie Ligaspiele, haben aber pk (Runde ab 0), die anderen Wettbewerbe dazu w:'rel', 'cl', 'el' oder 'ec'. bein: 1 Hinspiel, 2 Rückspiel, dann steht in vor das Hinspiel aus Sicht der heutigen Heimelf.
// klubs: Teilnehmer aus anderen Ligen, Nummer mit k. src: Nummer in S.welt, st: Klasse ab 0, kraft: Kaderstärke. Einen Kader (C.spieler) bekommt nur, wer gegen einen Manager spielt,
// alle anderen Spiele dieser Klubs sind ein Ergebnis aus der Stärke (leichtRechnen). Tabelle, Markt und Statistik der Liga sehen sie nicht.
// Ein Pokalspiel liegt am Mittwoch der Woche vor dem Spieltag termine[runde] oder nach dem letzten Spieltag.
// dran: Diese Runde ist jetzt an der Reihe und mindestens ein Manager spielt mit. Ohne Manager wird die Runde sofort gerechnet.
const POKAL_ALT = [{n:'1. Runde', s:0, heim:'klein'}, {n:'Achtelfinale', s:1, heim:'klein'}, {n:'Viertelfinale', s:2, heim:'klein'}, {n:'Halbfinale', s:3, heim:'klein'}, {n:'Finale', s:4, neutral:1}];
const POKALSTUFE = ['', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale', 'Pokalsieg']; // so weit soll es nach dem Willen des Vorstands gehen
const POKALSTADION = {name:'Pokalstadion', kurz:'POKAL', plaetze:70000};
const istPokal = sp => !!sp && sp.pk!==undefined;
const bewerbe = S => [S.pokal, S.rel, S.cl, S.el, S.ec].filter(Boolean);
const bewerbVon = (S, sp) => S[sp.w||'pokal'];
const dranIn = S => bewerbe(S).find(C=>C.dran);
const pokalDran = S => !!dranIn(S);
const zuletztIn = S => bewerbe(S).find(C=>C.zuletzt!==undefined); // Wettbewerb, dessen Spielbericht noch der letzte ist
const planVon = C => C.plan ? C.plan : !C.f ? POKAL_ALT : C.w==='rel' ? RELEGATION[C.f].runden : C.w ? EURO[C.w].runden : POKALE[C.f].runden;
const rundeVon = (S, sp) => planVon(bewerbVon(S, sp))[sp.pk];
const rundeKurz = R => R.n.replace(/, (Hin|Rück)spiel$/, '');
const rundeText = (S, sp) => S.mini ? rundeVon(S, sp).n : `${sp.w==='rel' ? '' : sp.w ? `${EURO[sp.w].name}, ` : 'Pokal, '}${rundeVon(S, sp).n}`;
const inRunde = R => `${/(unde|tion)$/.test(rundeKurz(R)) ? 'in der' : 'im'} ${rundeKurz(R)}`;
const pokalKlub = (S, vid) => { if(typeof vid!=='string' || vid[0]!=='k') return undefined; for(const C of bewerbe(S)){ const v = C.klubs.find(x=>x.id===vid); if(v) return v; } return undefined; };
const pokalSpieler = S => bewerbe(S).flatMap(C=>C.spieler);
const alleVereine = S => S.vereine.concat(bewerbe(S).flatMap(C=>C.klubs.filter(v=>v.elf)));
const spielort = (S, sp) => S.mini && S.mini.ort ? S.mini.ort : sp.neutral ? POKALSTADION : vereinVon(S, sp.h);
const pokalSpiele = (S, runde, w) => S[w||'pokal'] ? S[w||'pokal'].spiele.filter(sp=>sp.pk===runde) : [];
const spieltMit = (sp, vid) => sp.h===vid || sp.g===vid;
// Pokalspiel eines Vereins in der Woche vor dem Spieltag t (gespielt oder nicht)
const pokalSpielAm = (S, vid, t) => { for(const C of bewerbe(S)){ const sp = C.spiele.find(x=>x.t===t && spieltMit(x, vid)); if(sp) return sp; } return undefined; };
// Das nächste Spiel eines Vereins: im Pokal, wenn der gerade dran ist, sonst in der Liga
const spielVon = (S, vid) => { const C = dranIn(S); return C ? C.spiele.find(sp=>sp.pk===C.runde && spieltMit(sp, vid)) : S.spiele.find(sp=>sp.t===S.spieltag && spieltMit(sp, vid)); };
// Laufende Nummer für den festen Zufall (Schiedsrichter, Matchplan)
const spielNr = (S, sp) => istPokal(sp) ? (!sp.w ? 400 : sp.w==='rel' ? 900 : EURO[sp.w].nr)+bewerbVon(S, sp).spiele.indexOf(sp) : S.spiele.indexOf(sp);
// Tordifferenz aus Sicht der Heimelf, nach Elfmeterschießen zählt dessen Sieger
const heimDiff = sp => sp.th-sp.tg || (sp.elf ? Math.sign(sp.elf[0]-sp.elf[1]) : 0);
// Stand mit dem Hinspiel. regel: 'elf' ohne Verlängerung, 'platz' nach Verlängerung und 'platz0' sofort kommt der Bessere der Tabelle weiter (sp.besser: 1 Heimelf, -1 Gast)
const gesamt = sp => sp.th-sp.tg + (sp.vor ? sp.vor[0]-sp.vor[1] : 0);
const gleichauf = sp => istPokal(sp) && sp.bein!==1 && !sp.liga && gesamt(sp)===0;
const mitVerlaengerung = sp => gleichauf(sp) && sp.regel!=='elf' && sp.regel!=='platz0';
const mitElfmetern = sp => gleichauf(sp) && !(sp.regel||'').startsWith('platz');
const pokalSieger = sp => (gesamt(sp) || (sp.elf ? sp.elf[0]-sp.elf[1] : sp.besser||0))>0 ? sp.h : sp.g;
const ergebnis = sp => `${sp.th}:${sp.tg}${sp.nv ? ' n. V.' : ''}${sp.elf ? `${sp.nv ? ',' : ''} ${sp.elf[0]}:${sp.elf[1]} i. E.` : ''}`;
// Bis Dienstag trainieren, am Mittwoch hält die Woche für das Pokalspiel an
const pokalHalt = S => pokalDran(S) && (S.spieltag>SPIELTAGE || (wocheDa(S) && S.woche.tage && S.woche.tage.length>=2));

// Spieltage der Runden: der freie Mittwoch, der dem Termin am nächsten liegt. Wochen, in denen die Liga mittwochs spielt, und die Winterpause scheiden aus. ab: erster möglicher Spieltag
function pokalTermine(S, runden, ab, eng){ // eng: Es gibt zu wenige freie Wochen, dann auch solche mit Ligaspiel am Mittwoch
  const T = []; let von = Math.max(2, ab);
  const frei = []; for(let t=2;t<=SPIELTAGE;t++) if((t!==WINTER+1 || !mitPause()) && (eng || !englischeWoche(S, t) && !englischeWoche(S, t-1))) frei.push(t);
  for(const [i,R] of runden.entries()){ if(!R.wann){ T.push(SPIELTAGE+1); continue; }
    const ziel = Date.UTC(S.saison+(R.wann[0]<7 ? 1 : 0), ...R.wann), danach = runden.slice(i+1).filter(x=>x.wann).length, geht = frei.filter(t=>t>=von), wahlbar = geht.slice(0, geht.length-danach); if(!wahlbar.length) return null;
    const t = wahlbar.map(t=>[Math.abs(datumVon(S,t)-3*864e5-ziel), t]).sort((a,b)=>a[0]-b[0])[0][1]; T.push(t); von = t+1; }
  return T;
}
// Pokal und Europa teilen sich die Wochen
function terminPlan(S, runden, ab){
  const alle = [...runden.map((R,i)=>({...R, i, a:0})), ...EURO_WANN.map((wann,i)=>({wann, i, a:1}))].filter(R=>R.wann); alle.sort((x,y)=>saisonTag(x.wann)-saisonTag(y.wann));
  const T = ab===1 && (pokalTermine(S, alle, ab) || pokalTermine(S, alle, ab, true)); if(!T) return {pokal:pokalTermine(S, runden, ab), euro:null};
  const P = {pokal:runden.map(()=>SPIELTAGE+1), euro:[]}; alle.forEach((R,j)=>{ (R.a ? P.euro : P.pokal)[R.i] = T[j]; }); return P;
}
function neuerKlub(S, C, v, st, liga, eigen){ // v: Verein aus S.welt oder ein Amateurklub {name, kurz, plaetze, k}
  const x = {id:'k'+((!C.w ? 1 : C.w==='rel' ? 901 : EURO[C.w].nr)+C.klubs.length), name:v.name, kurz:v.kurz, liga, st, plaetze:v.plaetze, kraft:Math.round((v.k||v.niveau+1)*10)/10, ansehen:v.ansehen||25, konto:0, ...(v.id ? {src:v.id} : {}), ...(st<eigen ? {hoch:1} : {}), ...(st===undefined ? {gleich:1, land:pyramide(v.land) ? pyramide(v.land)[0] : v.land} : {})};
  x.niveau = Math.round(x.kraft-3); C.klubs.push(x); return x;
}
function pokalNeu(S, ab){
  const k = ligaKey(S), P = pyramide(k), F = POKALE[P[0]], eigen = P.indexOf(k), termine = terminPlan(S, F.runden, ab), T = termine.pokal;
  const C = S.pokal = {saison:S.saison, f:P[0], runde:0, termine:T, spiele:[], klubs:[], spieler:[], dran:false, sieger:null, rang:{}, spaeter:{}};
  if(!T) return; // zu spät für diese Saison, der Pokal beginnt mit der nächsten
  const reihe = P.map(x=>rangliste(S, x));
  F.runden.forEach((R,r)=>(R.dazu||[]).forEach(([st,a,b])=>{ if(reihe[st]) reihe[st].slice(a-1,b).forEach((v,i)=>{ const id = st===eigen ? v.id : neuerKlub(S, C, v, st, rangName(P[st]), eigen).id; C.rang[id] = st*100+a+i; C.spaeter[id] = r; }); }));
  auslosen(S, C); euroNeu(S, termine.euro);
}
// Amateurklubs mit erfundenen Namen, jeder Ort nur einmal je Saison
function amateure(S, C, n){
  const [vor, orte] = AMATEURE[C.f].map(x=>x.split(' ')), P = pyramide(C.f), da = new Set(C.klubs.map(v=>v.ort)), basis = ligaKraft(S)-starkMitte(ligaKey(S))-POKALE[C.f].tief, frei = mischen(orte.filter(o=>!da.has(o))), l = [];
  for(let i=0;i<n;i++){ let ort = frei[i], zweit = ''; if(!ort){ ort = wahl(orte); do zweit = wahl(vor); while(C.klubs.some(v=>v.name===`${zweit} ${ort}`) && Math.random()<0.95); }
    const v = neuerKlub(S, C, {name:`${zweit||wahl(vor)} ${ort}`, kurz:ort.replace(/[^A-Za-zÀ-ÿ]/g,'').slice(0,3).toUpperCase(), plaetze:ganz(4,40)*250, ansehen:ganz(16,26), k:basis+zufall(-1,1)*BALANCE.pokal.amateur}, P.length, POKALE[C.f].amateur, P.indexOf(ligaKey(S)));
    v.ort = ort; C.rang[v.id] = 900+C.klubs.length; l.push(v.id); }
  return l;
}
// Unterklassig: spielt unter der Liga des Managers. In der 2. und 3. Liga kommen auch höhere Gegner
const klein = v => !!v.liga && !v.hoch && !v.gleich;
const mischen = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const klasse = (S, vid) => { const v = pokalKlub(S, vid), e = pyramide(ligaKey(S)).indexOf(ligaKey(S)); return !v ? e : v.st!==undefined ? v.st : v.hoch ? e-1 : e+1; };
function heimrecht(S, art, h, g){ // liefert [Heim, Gast]
  const d = klasse(S,h)-klasse(S,g); let um = false;
  if(art==='klein') um = d<0; else if(art==='klein2') um = d<=-2; else if(art==='amateur') um = klasse(S,g)>=2 && klasse(S,h)<2;
  else if(art==='gross'){ const R = S.pokal.rang; um = (R[g]||0)<(R[h]||0); }
  return um ? [g,h] : [h,g];
}
// Paarungen der Runde C.runde
function auslosen(S, C){
  const r = C.runde, R = planVon(C)[r], vorher = C.spiele.filter(sp=>sp.pk===r-1); let paare;
  if(R.bein===2) paare = vorher.map(sp=>({h:sp.g, g:sp.h, vor:[sp.tg, sp.th], ...(sp.besser ? {besser:-sp.besser} : {})}));
  else if(C.w) paare = C.w==='rel' ? relPaare(S, C) : euroPaare(S, C);
  else {
    let topf = [...vorher.map(pokalSieger), ...Object.keys(C.spaeter||{}).filter(id=>C.spaeter[id]===r)];
    if(R.feld) topf = topf.concat(amateure(S, C, R.feld==='doppelt' ? topf.length : Math.max(0, R.feld-topf.length)));
    if(R.setzen){ topf.sort((a,b)=>C.rang[a]-C.rang[b]); const n = topf.length/2, a = mischen(topf.slice(0,n)), b = mischen(topf.slice(n)); paare = a.map((x,i)=>Math.random()<0.5 ? [x,b[i]] : [b[i],x]); }
    else { topf = mischen(topf); paare = []; while(topf.length>1) paare.push([topf.pop(), topf.pop()]); }
    paare = paare.map(([h,g])=>R.neutral ? [h,g] : heimrecht(S, R.heim, h, g)).map(([h,g])=>({h,g}));
  }
  paare.forEach(x=>{ const sp = {t:C.termine[r], pk:r, th:null, tg:null, ...x}; if(C.w) sp.w = C.w; if(R.bein) sp.bein = R.bein; if(R.regel) sp.regel = R.regel; if(R.neutral) sp.neutral = 1;
    C.spiele.push(sp); if(managerImSpiel(S, sp).length) [sp.h,sp.g].forEach(id=>kaderAnlegen(S, C, id)); });
}
// Auch Gegner aus anderen Ligen haben am Wochenende gespielt. Ihre Liga läuft nur als Ergebnis mit, deshalb kommt die Frische aus dem Schnitt der Computervereine zur gleichen Zeit der Saison.
// Je Runde einmal (v.fr), sonst wären sie nach jedem Laden anders. Läuft auch für Kader aus älteren Spielständen
function gastFrische(S, C, v){
  if(v.fr===C.runde) return; v.fr = C.runde;
  const b = BALANCE.pokal.gast, t = Math.min((C.termine||[])[C.runde]||S.spieltag, SPIELTAGE)/SPIELTAGE, [, elf, bank] = b.frische.find(([bis])=>t<=bis) || b.frische.at(-1);
  C.spieler.filter(p=>p.verein===v.id).sort((x,y)=>y.staerke-x.staerke).forEach((p,i)=>{ p.frische = Math.round(begrenzt((i<11 ? elf : i<16 ? bank : 99) + (i<16 ? gauss()*b.streuung : 0), b.min, 100)); });
}
// Kader für einen Klub aus einer anderen Liga: eine Kopie der Spieler dort oder gewürfelt
function kaderAnlegen(S, C, vid){
  const v = C.klubs.find(x=>x.id===vid); if(!v) return; kaderFuellen(S, C, v, vid); gastFrische(S, C, v);
}
function kaderFuellen(S, C, v, vid){
  const da = new Set(C.spieler.filter(p=>p.verein===vid).map(p=>`${p.vorname} ${p.name}`)); if(v.elf && da.size>14) return;
  if(!v.elf){ v.elf = []; stilWuerfeln(v); }
  const L = v.src && S.welt.ligen.find(x=>x.klubs.some(y=>y.id===v.src)), rein = p => { if(da.has(`${p.vorname} ${p.name}`)) return; p.verein = vid; p.stamm = ganz(3,8); C.spieler.push(p); };
  if(L) kaderAusland(L)[v.src].forEach(z=>{ const p = auslandVoll(z); p.id = 'p'+S.naechsteId++; rein(p); });
  else if(EUROPA[v.land]){ const T = {land:v.land, sp:[]}; auslandKader(S, T, {id:'a0', kurz:v.kurz}, v.niveau+1, {}, true); T.sp.forEach(z=>rein(auslandVoll(z))); }
  else { const plan = {...BALANCE.kaderPlan, IV:3, ST:3}; for(const pos in plan) for(let k=0;k<plan[pos];k++) rein(neuerSpieler(S, pos, v.niveau, ganz(18,34), vid)); }
}
// Wer den Verein wechselt, übernimmt Pokalgegner, die bei der Auslosung noch keinen Kader brauchten
function kaderNachholen(S){
  if(!amSpieltag(S)) bewerbe(S).forEach(C=>C.spiele.forEach(sp=>{ if(sp.pk===C.runde && sp.th===null && managerImSpiel(S, sp).length) [sp.h,sp.g].forEach(id=>kaderAnlegen(S, C, id)); }));
}
function pokalNachricht(S, vid, text, mehr){ const n = feldVon(S, vid, 'nachrichten'); if(n) n.push({t:S.spieltag, text, typ:'pokal', pk:1, ...mehr}); }
function pokalDabeiMelden(S, C){ // Auslosung für die Manager. In der ersten Runde steht sie auf der Pokalseite
  const r = C.runde, R = planVon(C)[r]; if(!r || R.bein===2 || R.liga && R.liga>1) return;
  S.manager.forEach(m=>{ const sp = C.spiele.find(x=>x.pk===r && spieltMit(x, m.verein)); if(!sp) return;
    const heim = sp.h===m.verein, geg = vereinVon(S, heim ? sp.g : sp.h), wer = `${geg.name}${geg.liga ? ` (${geg.liga})` : ''}`;
    pokalNachricht(S, m.verein, R.liga ? `Der Spielplan der Ligaphase steht. Zum Auftakt geht es ${heim ? 'zu Hause gegen' : 'zu'} ${wer}, Mittwoch vor dem ${sp.t}. Spieltag.` : R.s===4 ? `Finale! Der Gegner heißt ${wer}, gespielt wird im Pokalstadion.` : `Auslosung ${rundeKurz(R)}: ${heim ? 'Heimspiel gegen' : 'auswärts bei'} ${wer}, Mittwoch vor dem ${sp.t}. Spieltag.${R.bein ? ' Das Rückspiel folgt später.' : ''}`, {los:[C.w||'pokal', losKey(C)]}); }); // verrät den Gegner erst nach der Auslosung (losVerdeckt)
}

// Spiel ohne Manager und mit mindestens einem Klub ohne Kader: Ergebnis aus der Stärke, Torschützen nur aus der eigenen Liga
const kraftVon = (S, vid) => { const k = pokalKlub(S, vid); return k ? k.kraft||k.niveau+3 : besteVierzehn(spielerVon(S, vid).map(p=>p.staerke)); };
// Auch ein nur überschlagenes Spiel kostet die Elf eines Vereins aus der eigenen Liga Frische, gleich mit der Erholung bis zum Wochenende
function leichtMuede(S, vid){
  const v = vereinVon(S,vid), a = besteAufstellung(S, vid, v.stil ? v.stil.formation : v.formation, true), m = spielerMap(S), B = BALANCE;
  a.elf.forEach(id=>{ const p = m[id]; p.frische = begrenzt(Math.round(p.frische - (B.frischeKosten + (p.alter>=31 ? 2 : 0))*(a.rolle[id]==='TW' ? B.frischeTorwart : 1)*B.pokal.leicht + B.pokal.erholung*B.pokal.leicht), 0, 100); });
}
function leichtRechnen(S, sp){
  const b = BALANCE.ausland, f = Math.exp((kraftVon(S,sp.h)-kraftVon(S,sp.g))*b.kraft/2), heim = sp.neutral ? 1 : b.heim, tore = n => [Math.min(9, poisson(b.tore*heim*f*n)), Math.min(9, poisson(b.tore/heim/f*n))];
  [sp.th, sp.tg] = tore(1); if(mitVerlaengerung(sp)){ sp.nv = 1; const [h,g] = tore(1/3); sp.th += h; sp.tg += g; }
  if(mitElfmetern(sp)){ const [a,c] = wahl([[4,2],[4,3],[5,3],[5,4],[3,1],[6,5]]); sp.elf = Math.random()<0.5 ? [a,c] : [c,a]; }
  const wo = sperrFeld(sp), sitzen = () => [sp.h,sp.g].forEach(vid=>{ if(vid[0]==='v') spielerVon(S,vid).forEach(p=>sperreAbsitzen(p, wo)); });
  [sp.h,sp.g].forEach(vid=>{ if(vid[0]==='v') leichtMuede(S, vid); });
  if(istEuro(sp.w)){ sitzen(); return; } // davon gibt es rund 500 je Saison
  sp.tore = []; [[sp.h,sp.th,0],[sp.g,sp.tg,1]].forEach(([vid,n,s])=>{ if(vid[0]!=='v' || !n) return; const l = spielerVon(S,vid).filter(p=>!(p.verl>0) && !sperreIn(p, wo)).map(p=>[p, BALANCE.torGewicht[p.pos]*Math.pow(1.08, p.staerke-65)]).filter(x=>x[1]>0); if(l.length) while(n-->0) sp.tore.push([ganz(1, sp.nv ? 120 : 90), gewichtet(l).id, s]); });
  sitzen();
  const v = vereinVon(S, sp.h); sp.z = sp.neutral ? POKALSTADION.plaetze : Math.round(v.plaetze*begrenzt(0.55+(vereinVon(S,sp.g).ansehen||30)/200+zufall(-0.1,0.1), 0.3, 1)/10)*10;
}
const hatKader = (S, vid) => { const v = pokalKlub(S, vid); return !v || (v.st===undefined && !!v.elf); };
const vollGerechnet = (S, sp) => managerImSpiel(S, sp).length>0 || (!sp.w && hatKader(S, sp.h) && hatKader(S, sp.g)); // laufende Pokale von früher haben alle Kader
// Alle Spiele einer Runde, an denen kein Manager beteiligt ist
function rundeRechnen(S, runde){
  const voll = runde.filter(sp=>vollGerechnet(S, sp)); antreten(S, voll);
  runde.forEach(sp=>{ if(sp.th===null) voll.includes(sp) ? spielBerechnen(S, sp) : leichtRechnen(S, sp); });
}

// Nach jedem Spieltag: Ist jetzt eine Pokalrunde an der Reihe? Nach dem letzten kommen erst Relegation und Playoffs, dann ein offenes Finale
function pokalPruefen(S){
  if(S.spieltag>SPIELTAGE && relWeiter(S)) return;
  const P = bewerbe(S).find(C=>C.w!=='rel' && C.termine && !C.sieger && C.termine[C.runde]===S.spieltag && C.spiele.some(sp=>sp.pk===C.runde)); if(!P) return;
  P.dran = true;
  if(S.manager.some(m=>spielVon(S, m.verein))) return;
  rundeRechnen(S, P.spiele.filter(sp=>sp.pk===P.runde)); pokaltagAbschliessen(S);
}
function pokaltagAbschliessen(S){
  const C = dranIn(S), r = C.runde, R = planVon(C)[r], runde = C.spiele.filter(sp=>sp.pk===r), b = BALANCE.pokal, alle = new Set(runde.flatMap(sp=>[sp.h,sp.g])), voll = runde.filter(sp=>vollGerechnet(S, sp)), mit = S.manager.some(m=>alle.has(m.verein));
  if(mit){ rueckBauen(S, voll, true); bewerbe(S).forEach(x=>{ delete x.zuletzt; }); } else delete S.rueckRoh;
  runde.forEach(sp=>pokalKasse(S, C, sp));
  const spielten = new Set(voll.flatMap(sp=>[sp.h,sp.g])), nach = S.spieltag>SPIELTAGE;
  S.spieler.concat(C.spieler).forEach(p=>{ if(spielten.has(p.verein)) p.frische = p.verein[0]==='k' ? 100 : Math.min(100, Math.round(p.frische + (nach ? BALANCE.frischeErholung + (100-p.frische)*BALANCE.erholungMuede : b.erholung))); });
  if(R.bein!==1 && !C.w) runde.forEach(sp=>{ const sieger = pokalSieger(sp), raus = sieger===sp.h ? sp.g : sp.h, vS = vereinVon(S,sieger), vR = vereinVon(S,raus), P = planVon(C);
    if(sieger[0]==='v') fanGefuehl(fansVon(S,vS), alleGruppen(R.s===4 ? b.fansTitel : b.fansWeiter));
    if(klein(vS) && !vR.liga) fanGefuehl(fansVon(S,vR), alleGruppen(-b.fansBlamage));
    [sieger,raus].forEach(id=>{ const i = managerIdx(S,id); if(i>=0) mitManager(S, i, ()=>{ vorstandPokal(S, sp, id===raus); pressePokal(S, sp, id===raus); }); });
    if(R.s===4) return;
    pokalNachricht(S, sieger, `${rundeKurz(R)} überstanden, ${vS.name} steht ${inRunde(P[r+1])}.`);
    pokalNachricht(S, raus, `Aus im Pokal: ${rundeKurz(R)} gegen ${vS.name}.${klein(vS) && !vR.liga ? ` Ein Klub aus der ${vS.liga}. Die Zeitungen haben ihre Überschrift.` : ''}`); });
  if(istEuro(C.w)) euroNach(S, C, R, runde);
  C.dran = false; if(mit) C.zuletzt = r;
  if(!nach) S.manager.forEach((m,i)=>{ if(alle.has(m.verein)) mitManager(S, i, ()=>wochenTag(S)); }); // der Mittwoch ist gelaufen
  if(r===planVon(C).length-1) C.w==='rel' ? relEnde(S, C) : C.w ? euroEnde(S, C, runde[0]) : pokalEnde(S, C, runde[0]);
  else { C.runde++; auslosen(S, C); C.w==='rel' ? relMelden(S, C) : pokalDabeiMelden(S, C); }
  // Kader bleiben, solange es gegen einen Manager geht. Von den anderen nur, wer in einem Spielbericht vorkommt
  const noch = new Set(C.sieger ? [] : C.spiele.filter(sp=>sp.pk===C.runde && (managerImSpiel(S, sp).length || !C.f)).flatMap(sp=>[sp.h,sp.g])), genannt = new Set();
  C.spiele.forEach(sp=>{ (sp.tore||[]).forEach(x=>genannt.add(x[1])); (sp.ticker||[]).forEach(e=>e.slice(3,8).forEach(x=>genannt.add(x))); });
  C.spieler = C.spieler.filter(p=> noch.has(p.verein) || genannt.has(p.id));
  pokalPruefen(S); if(nach){ if(!pokalDran(S)) leihenBeenden(S, SPIELTAGE); } // Leihspieler bleiben bis nach dem letzten Spiel
}
function pokalEnde(S, C, sp){
  C.sieger = pokalSieger(sp); const v = vereinVon(S,C.sieger), echt = v.src ? auslandVerein(S, v.src) : v;
  if(echt) echt.ansehen = Math.min(100, echt.ansehen + BALANCE.pokal.siegAnsehen);
  (S.pokalsieger = S.pokalsieger||[]).push({saison:S.saison, name:v.name, ...(C.f && C.f!=='GER' ? {land:C.f} : {})});
  S.manager.forEach(m=> pokalNachricht(S, m.verein, m.verein===C.sieger ? 'POKALSIEGER! Der Pokal gehört euch, die Stadt schläft heute nicht.' : `${v.name} gewinnt den Pokal.`));
}
// Prämie je erreichter Runde, die Zuschauereinnahmen teilen sich beide Vereine. In Relegation und Playoffs gibt es keine Prämie, die Einnahmen behält der Gastgeber
function pokalKasse(S, C, sp){
  if(!managerImSpiel(S, sp).length && (sp.w || sp.h[0]==='k' && sp.g[0]==='k')) return;
  const b = BALANCE.pokal, R = planVon(C)[sp.pk], vH = vereinVon(S,sp.h), preis = sp.neutral ? b.finalpreis : vvEintritt(S, vH, sp)*eintrittFaktor(vH), alles = sp.vv ? sp.vv.p*eintrittFaktor(vH) : sp.z*preis, geteilt = !sp.w || sp.neutral, anteil = Math.round(geteilt ? alles/2 : alles), r = rundeText(S, sp);
  [sp.h,sp.g].forEach(vid=>{ const v = vereinVon(S,vid), B = feldVon(S, vid, 'buchungen');
    const buch = (text, betrag)=>{ v.konto += betrag; if(B) B.push({t:S.spieltag, text, betrag, k:istEuro(sp.w) ? 'Europa' : 'Pokal'}); };
    if(!sp.w && sp.bein!==2) buch(`${r}: Prämie`, b.praemie[R.s]);
    if(geteilt || vid===sp.h) buch(`${r}: ${geteilt ? 'halbe Einnahmen' : 'Einnahmen'} (${sp.z.toLocaleString('de-DE')} Zuschauer)`, anteil);
    if(!sp.w && R.s===4 && vid===pokalSieger(sp)) buch('Prämie für den Pokalsieg', b.siegpraemie); });
  if(istEuro(sp.w)) euroPraemien(S, C, sp);
  if(istMensch(S, sp.h) && !sp.neutral) heimBilanz(S, vH, sp, [{text:'Verkauf Fanshop', betrag:shopPokal(S, vH, sp)}, ...stadionPokal(S, vH, sp)], anteil);
}
// Zuschauer: Der Pokal zieht, vor allem in den späten Runden. Kleine Plätze sind gegen einen Erstligisten fast immer voll
function pokalAuslastung(S, sp, r = zufall(-0.05,0.05)){
  if(sp.neutral) return 1;
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g);
  if(klein(vH)) return zufall(0.98,1.1);
  return (0.4 + 0.3*vH.ansehen/100 + 0.2*vG.ansehen/100 + (sp.w==='rel' ? 0.3 : sp.w ? BALANCE.europa.andrang+0.03*rundeVon(S, sp).s : 0.08*rundeVon(S, sp).s) + r) * wbAndrang(S, vH, sp, vvEintritt(S,vH,sp)) * fanAndrang(S,sp);
}
// Stellschraube für Sensationen: über 1 wachsen Unterklassige gegen Erstligisten über sich hinaus
const pokalFaktor = (S, sp, s) => istPokal(sp) && klein(vereinVon(S, s ? sp.g : sp.h)) && !vereinVon(S, s ? sp.h : sp.g).liga ? BALANCE.pokal.kampfgeist : 1;

// ----- Elfmeterschießen: ein Schuss je Schritt. L.es = {reihe:[Schützen Heim, Schützen Gast], n: Schüsse bisher, stand, erst: wer beginnt} -----
function elferQuote(p, tw){
  const b = BALANCE.pokal, c = {'Führungsspieler':0.03, 'Ruhig':0.02, 'Launisch':-0.04}[p.charakter]||0;
  return begrenzt(b.elferBasis + (heute(p)-65)*b.elferStaerke + BALANCE.spezial.elfer*sfStufe(p,'freistoss') + c - (p.pos==='TW' ? 0.12 : 0) - (p.frische<40 ? 0.05 : 0)
    - (tw ? (heute(tw)-65)*b.elferStaerke + BALANCE.spezial.reflexe*sfStufe(tw,'reflexe') + (tw.pos==='TW' ? 0 : -0.15) : -0.15), 0.4, 0.95);
}
const torwartVon = (L, s, m) => m[L.elf[s].find(id=>L.rolle[s][id]==='TW')];
function elferStart(S, sp, L){
  const m = spielerMap(S);
  L.es = {n:0, stand:[0,0], erst:ganz(0,1), reihe:[0,1].map(s=> L.elf[s].map(id=>m[id]).sort((a,b)=>elferQuote(b)-elferQuote(a)).map(p=>p.id))};
  if(L.ticker) L.ticker.push([L.min,'info',`Elfmeterschießen. ${vereinVon(S, L.es.erst ? sp.g : sp.h).name} beginnt`]);
}
// Führt einen Schuss aus; true, sobald alles entschieden ist
function elferSchuss(S, sp, L){
  const e = L.es, s = (e.erst+e.n)%2, m = spielerMap(S), i = Math.floor(e.n/2), p = m[e.reihe[s][i%e.reihe[s].length]];
  const drin = Math.random() < elferQuote(p, torwartVon(L, 1-s, m)) ? 1 : 0;
  e.stand[s] += drin; e.n++;
  if(L.ticker) L.ticker.push([L.min,'elfmeter',s,p.id,drin,...e.stand]);
  const je = [0,1].map(x=>Math.floor((e.n + (x===e.erst ? 1 : 0))/2)), rest = je.map(x=>Math.max(0,5-x)), d = e.stand[0]-e.stand[1];
  if(je[0]>5 || je[1]>5 ? je[0]===je[1] && d : d>rest[1] || -d>rest[0]) sp.elf = e.stand.slice();
  return !!sp.elf;
}
const elferDrankommen = L => { const s = (L.es.erst+L.es.n)%2; return {s, pid:L.es.reihe[s][Math.floor(L.es.n/2)%L.es.reihe[s].length]}; };

// Wie weit ein Verein gekommen ist, für Pokalseite und Rückblick
function pokalWeg(S, vid){
  const P = S.pokal; if(!P || !P.spiele.length) return '';
  if(P.sieger===vid) return 'Pokalsieger';
  const letzte = P.spiele.filter(sp=>spieltMit(sp, vid)).pop(), R = letzte && planVon(P)[letzte.pk], spaeter = (P.spaeter||{})[vid];
  if(!letzte) return spaeter>=P.runde ? `steigt ${inRunde(planVon(P)[spaeter])} ein` : '';
  return `${letzte.th===null || (letzte.bein===1 || letzte.pk===P.runde) && !P.sieger ? '' : pokalSieger(letzte)===vid ? 'weiter ' : 'Aus '}${inRunde(R)}`;
}
