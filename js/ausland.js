// ================= Ausland ohne Oberfläche: schlanke Ligen, Beobachten, Spieler hin und her =================
// Die eigene Liga steht wie immer in S.vereine und S.spieler. Alle anderen Ligen liegen in S.welt und sind bewusst klein gehalten: Ein Spieler ist dort eine Zeile Zahlen,
// ein Spiel ein Ergebnis aus der Kaderstärke. S.welt wird bei Bedarf angelegt, ohne neue Formatnummer.
// S.welt = {nr: letzte Vereinsnummer, ligen:[{land, klubs, warte, sp, folge, t, letzt, chronik}], news:[[Saison, Spieltag, Name, Position, von, nach]]}
//   klubs: Vereine der Liga (GROESSE), warte: Vereine eine Klasse tiefer, ohne Kader. IDs beginnen mit a. b = [Spiele, Siege, Unentschieden, Niederlagen, Tore, Gegentore]
//   sp: Spieler als Liste nach AZ. folge: Reihenfolge für den Spielplan der Saison. t: gespielte Spieltage. letzt: Ergebnisse des letzten Spieltags [[Heim, Gast, Tore, Tore]]
// Verhandelt ein Manager über einen Spieler, zieht er mit allen Eigenschaften als Gast nach S.spieler um (auslandHolen), sein Verein bleibt der ausländische. Dadurch laufen
// Markt, Verhandlung, Klauseln und ablösefreie Wechsel ohne Sonderfall. Hat niemand mehr mit ihm zu tun, geht er in die schlanke Liste zurück (gaesteHeim).
const AZ = {id:0, vor:1, name:2, nat:3, pos:4, alt:5, st:6, pot:7, bis:8, v:9, tore:10, ds:11};
const istAusland = vid => typeof vid==='string' && vid[0]==='a';
const auslandVerein = (S, vid) => { if(!istAusland(vid) || !S.welt) return undefined; for(const L of S.welt.ligen){ const v = L.klubs.find(x=>x.id===vid) || L.warte.find(x=>x.id===vid); if(v) return v; } return undefined; };
const ligaVon = (S, vid) => S.welt && S.welt.ligen.find(L=>L.klubs.some(v=>v.id===vid) || L.warte.some(v=>v.id===vid));
const ligaIn = (S, land) => S.welt.ligen.find(L=>L.land===land);
const mittel = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
const besteVierzehn = l => mittel(l.sort((a,b)=>b-a).slice(0,14));
const ligaKraft = S => { const k = kaderListen(S); return mittel(S.vereine.map(v=>besteVierzehn(k[v.id].map(p=>p.staerke)))); };

// Fester Zufall aus einer Zahl: Dieselbe Nummer ergibt immer dieselben verborgenen Eigenschaften, deshalb müssen sie nicht im Spielstand stehen
function festerWurf(n){ let h = Math.imul(n+1, 2654435761)>>>0; return () => { h = (h + 0x6D2B79F5)>>>0; let x = Math.imul(h ^ (h>>>15), h|1); x ^= x + Math.imul(x ^ (x>>>7), x|61); return ((x ^ (x>>>14))>>>0)/4294967296; }; }
function mitWurf(n, f){ const alt = Math.random; Math.random = festerWurf(n); try{ return f(); } finally{ Math.random = alt; } }
const auslandNr = pid => +pid.slice(1);
const auslandZeile = (S, pid) => { if(!S.welt) return null; const nr = auslandNr(pid); for(const L of S.welt.ligen){ const z = L.sp.find(x=>x[0]===nr); if(z) return z; } return null; };
// Aus der Zeile einen vollständigen Spieler machen
function auslandVoll(z){
  const p = {id:'p'+z[AZ.id], alter:z[AZ.alt], pos:z[AZ.pos], staerke:z[AZ.st], verein:'a'+z[AZ.v], gehalt:gehaltFuer(z[AZ.st]), vertragBis:z[AZ.bis], vorname:z[AZ.vor], name:z[AZ.name], nat:z[AZ.nat], potenzial:Math.max(z[AZ.pot], z[AZ.st])};
  return mitWurf(z[AZ.id], ()=>{ p.deutsch = NATIONEN[p.nat][1]==='de' || Math.random()<0.12;
    if(p.pos[0]==='L') p.fuss = gewichtet([['links',75],['rechts',15],['beidfüßig',10]]); else if(p.pos[0]==='R') p.fuss = gewichtet([['rechts',88],['links',4],['beidfüßig',8]]);
    if(z[AZ.ds]){ p.ds = z[AZ.ds]; dsProfil(p); } // echter Spieler aus einem Datensatz, js/datensatz.js
    return profilErgaenzen(p); });
}
const auslandSchlank = p => [auslandNr(p.id), p.vorname, p.name, p.nat, p.pos, p.alter, p.staerke, p.potenzial, p.vertragBis, +p.verein.slice(1), 0, ...(p.ds ? [p.ds] : [])];

// ----- Anlegen -----
function auslandName(L, nat, zahl){
  const [vor, nach] = namenListe({nat}); let best = null, n = Infinity;
  for(let i=0;i<8 && n>0;i++){ const x = wahl(nach), m = zahl[x]||0; if(m<n){ best = x; n = m; } } // möglichst einer, den es in der Liga noch nicht gibt
  zahl[best] = (zahl[best]||0)+1; return [wahl(vor), best];
}
const namenZahl = L => { const z = {}; L.sp.forEach(x=>{ z[x[AZ.name]] = (z[x[AZ.name]]||0)+1; }); return z; };
function auslandNeu(S, L, v, pos, niv, alter, zahl){
  const st = Math.round(begrenzt(niv + gauss()*BALANCE.spielerStreuung - (alter<21?4:0), 30, 95)), nat = gewichtet((LAND[L.land]||EUROPA[L.land]).mix), [vor, name] = auslandName(L, nat, zahl);
  const talent = gewichtet([[1,15],[2,30],[3,30],[4,18],[5,7]]), pot = Math.min(95, Math.round(st + Math.max(0,27-alter)*talent*0.6 + ganz(0,3)));
  const z = [S.naechsteId++, vor, name, nat, pos, alter, st, pot, S.saison+ganz(0, laufzeitStufe({alter, pos}).computer[1]-1), +v.id.slice(1), 0];
  L.sp.push(z); return z;
}
function auslandKader(S, L, v, niv, zahl, gast){ if(dsKader(S, L, v, niv, zahl, gast)) return; const plan = BALANCE.kaderPlan; for(const pos in plan) for(let i=0;i<plan[pos];i++) auslandNeu(S, L, v, pos, niv, ganz(18,34), zahl); }
const kaderAusland = L => { const k = {}; L.klubs.forEach(v=>{ k[v.id] = []; }); L.sp.forEach(z=>{ const l = k['a'+z[AZ.v]]; if(l) l.push(z); }); return k; };
function kraftSetzen(L){ const k = kaderAusland(L); L.klubs.forEach(v=>{ v.k = Math.round(besteVierzehn(k[v.id].map(z=>z[AZ.st]))*10)/10; }); }
// Schlanke Ligen anlegen, die es noch nicht gibt: das Ausland und die deutschen Ligen, in denen gerade nicht gespielt wird
function weltNeu(S){
  const da = new Set(S.welt ? S.welt.ligen.map(L=>L.land) : []), fehlt = [...DEUTSCH, ...LAENDER].filter(k=>k!==ligaKey(S) && !da.has(k)); if(!fehlt.length) return;
  S.naechsteId = S.naechsteId || Math.max(...S.spieler.map(p=>+p.id.slice(1)))+1;
  const W = S.welt = S.welt || {nr:0, ligen:[], news:[]}, basis = ligaKraft(S)-starkMitte(ligaKey(S)); let nr = 1000+VEREINE.length;
  fehlt.forEach(land=>{
    const N = GROESSE[land], D = LAND[land], L = {land, klubs:[], warte:[], sp:[], folge:[], t:0, letzt:[], chronik:[]}, zahl = {}, [o, u] = D.stark, [ao, au] = D.ansehen;
    D.vereine.forEach(([name,kurz,plaetze,d],i)=>{ const rel = Math.min(1, i/(N-1)), v = {id:'a'+(DEUTSCH.includes(land) ? ++nr : ++W.nr), name, kurz, land, plaetze, niveau:Math.round((basis-3.2+(d!==undefined ? d : o+(u-o)*rel - (i>=N?1.5:0)))*10)/10, ansehen:Math.round(ao+(au-ao)*rel - (i>=N?4:0)), konto:0, elf:[], stil:{formation:'4-4-2', ausrichtung:0}, b:[0,0,0,0,0,0]};
      auslandKasse(v); (i<N ? L.klubs : L.warte).push(v); });
    L.klubs.forEach(v=> auslandKader(S, L, v, v.niveau + gauss()*BALANCE.vereinStreuung, zahl));
    W.ligen.push(L); kraftSetzen(L); auslandSaisonstart(L);
  });
  ligenOrdnen(W.ligen);
  weltSpieltag(S, Math.min(S.spieltag-1, SPIELTAGE)); // laufende Saison: bisherige Spieltage nachholen
}
// Spielstände von vorher: das Ausland kommt dazu, jeder Manager erfährt es im Büro
function auslandDazu(S){
  const ausland = !S.welt, liga = ausland || !S.welt.ligen.some(L=>DEUTSCH.includes(L.land)); weltNeu(S);
  if(liga) S.manager.forEach(m=> nachrichtAn(S, m.verein, 'Neu: Es gibt eine 2. und eine 3. Liga. Die letzten zwei der 1. Liga steigen ab, der Drittletzte muss in die Relegation. Das gilt auch für dich.', 'liga'));
  if(ausland) S.manager.forEach(m=> nachrichtAn(S, m.verein, 'Neu: England, Spanien, Italien und Frankreich spielen mit. Tabellen findest du unter „Liga“, Spieler im Markt unter „Suche“, „Andere Ligen“. Vereine von dort bieten auch für deine Leute.', 'ausland'));
}
// Transferkasse: jede Saison und jedes Fenster neu aus Ansehen und Kaufkraft
const auslandKasse = v => { v.konto = Math.round((2e6 + Math.pow(v.ansehen/90, 3)*28e6)*LAND[v.land].geld*zufall(0.7,1.3)/1e5)*1e5; };
function auslandSaisonstart(L){ L.t = 0; L.letzt = []; L.klubs.forEach(v=>{ v.b = [0,0,0,0,0,0]; }); L.sp.forEach(z=>{ z[AZ.tore] = 0; }); L.folge = mischen(L.klubs.map((_,i)=>i)); }

// ----- Spieltag: Ergebnis aus der Kaderstärke, dazu die Torschützen -----
function auslandPaare(L, t){ // Kreismethode wie spielplan, ohne ihn zu speichern
  const n = L.folge.length, r = (t-1)%(n-1), rot = L.folge.slice(1), erst = [L.folge[0], ...rot.slice(r), ...rot.slice(0,r)], l = [];
  for(let i=0;i<n/2;i++){ let h = erst[i], g = erst[n-1-i]; if((i===0 ? r%2===1 : i%2===1) !== (t>n-1)) [h,g] = [g,h]; l.push([L.klubs[h], L.klubs[g]]); }
  return l;
}
// Größere Ligen haben mehr Spieltage als die eigene, kleinere weniger: Alle fangen gemeinsam an und hören gemeinsam auf
const weltTag = (L, t) => Math.round(Math.min(t, SPIELTAGE)*2*(L.klubs.length-1)/SPIELTAGE);
function weltSpieltag(S, t){ if(S.welt) S.welt.ligen.forEach(L=>{ while(L.t<weltTag(L, t)) ligaTag(S, L, L.t+1); }); }
function ligaTag(S, L, t){
    const b = BALANCE.ausland; L.t = t;
    const kader = kaderAusland(L), tor = (v, n) => { const l = kader[v.id].map(z=>[z, BALANCE.torGewicht[z[AZ.pos]]*Math.pow(1.08, z[AZ.st]-65)]).filter(x=>x[1]>0); while(n-->0 && l.length) gewichtet(l)[AZ.tore]++; };
    L.letzt = auslandPaare(L, t).map(([h,g])=>{ const f = Math.exp((h.k-g.k)*b.kraft/2), th = Math.min(9, poisson(b.tore*b.heim*f)), tg = Math.min(9, poisson(b.tore/b.heim/f));
      [[h,th,tg],[g,tg,th]].forEach(([v,x,y])=>{ v.b[0]++; v.b[x>y ? 1 : x===y ? 2 : 3]++; v.b[4] += x; v.b[5] += y; tor(v, x); });
      return [h.id, g.id, th, tg]; });
}
const auslandTabelle = (L, b) => L.klubs.map(v=>{ const [sp,s,u,n,tp,tm] = b ? b[v.id] : v.b; return {id:v.id, sp, s, u, n, tp, tm, pkt:s*3+u}; }).sort((a,b)=> b.pkt-a.pkt || (b.tp-b.tm)-(a.tp-a.tm) || b.tp-a.tp);
// Wie tabelleVor: zieht die Ergebnisse des letzten Spieltags wieder ab
function auslandTabelleVor(L){
  if(L.t<2 || !L.letzt.length) return null;
  const b = Object.fromEntries(L.klubs.map(v=>[v.id, v.b.slice()]));
  L.letzt.forEach(([h,g,x,y])=>[[h,x,y],[g,y,x]].forEach(([id,p,m])=>{ const z = b[id]; if(!z) return; z[0]--; z[p>m ? 1 : p===m ? 2 : 3]--; z[4] -= p; z[5] -= m; }));
  return auslandTabelle(L, b);
}

// ----- Entwicklung im Winter und am Saisonende, nach denselben Regeln wie bei den Computervereinen der eigenen Liga -----
function weltEntwickeln(S){
  if(!S.welt) return; const hier = ligaKraft(S)-starkMitte(ligaKey(S));
  S.welt.ligen.forEach(L=>{ const [o, u] = LAND[L.land].stark, zug = begrenzt((mittel(L.klubs.map(v=>v.k)) - hier - (o+u)/2)*0.6, -1.5, 1.5); // hält den Abstand zur eigenen Liga über die Jahre
    L.sp.forEach(z=>{ const a = z[AZ.alt], r = festerWurf(z[AZ.id]+7), talent = 1 + Math.floor(r()*r()*4.6+0.6);
      let d = a<=21 ? 2 : a<=24 ? 1 : a<=29 ? 0 : a<=32 ? -1 : -2.5; if(a<27) d += (talent-3)*0.8; d -= zug;
      d += BALANCE.training.computer*(0.15+talent*0.05)*BALANCE.training.entwicklung*(a<=24 ? 1.3 : a>=30 ? 0.6 : 1) + gauss()*1.3;
      let n = Math.round(z[AZ.st]+d); if(n>z[AZ.st]) n = Math.min(n, Math.max(z[AZ.st], z[AZ.pot])); z[AZ.st] = begrenzt(n, 30, 95); });
    L.klubs.concat(L.warte).forEach(auslandKasse); kraftSetzen(L); });
}

// ----- Saisonwechsel, S.saison ist schon hochgezählt -----
// Liefert die Abschlusstabellen der schlanken Ligen in Ländern mit mehreren Ligen, {Liga: [Vereine]}. Deren Auf- und Abstieg regelt danach ligenTausch (js/ligen.js)
function weltSaison(S){
  const tabs = {}; if(!S.welt) return tabs;
  S.welt.ligen.forEach(L=>{
    const D = LAND[L.land], tab = auslandTabelle(L), G = GRENZEN[L.land], n = G.ab + (G.rel && Math.random()<0.35 ? 1 : 0), tor = L.sp.reduce((a,z)=>z[AZ.tore]>(a ? a[AZ.tore] : 0) ? z : a, null), v = id => L.klubs.find(x=>x.id===id), ba = BALANCE.ansehen, [ao, au] = D.ansehen;
    if(tab[0].sp && imTausch(S, L.land)) tabs[L.land] = tab.map(r=>r.id);
    if(tab[0].sp) L.chronik = [...L.chronik, [S.saison-1, tab[0].id, tab[0].pkt, tor ? `${tor[AZ.vor]} ${tor[AZ.name]}` : '', tor ? tor[AZ.tore] : 0]].slice(-BALANCE.statistik.jahre);
    tab.forEach((r,i)=>{ const x = v(r.id), ziel = ao-(ao-au)*i/(tab.length-1); x.ansehen = Math.round(begrenzt(x.ansehen + begrenzt((ziel-x.ansehen)*ba.tempo, -ba.sprung, ba.sprung), 25, 100)); });
    // Das Niveau (Nachwuchs) folgt langsam dem Ansehen, die Summe der Liga bleibt gleich
    const stufen = L.klubs.map(x=>x.niveau).sort((a,b)=>b-a); L.klubs.slice().sort((a,b)=>b.ansehen-a.ansehen).forEach((x,i)=>{ x.neu = x.niveau + begrenzt((stufen[i]-x.niveau)*ba.niveauTempo, -ba.niveauSprung, ba.niveauSprung); });
    L.klubs.forEach(x=>{ x.niveau = Math.round(x.neu*10)/10; delete x.neu; });
    const zahl = namenZahl(L);
    L.sp = L.sp.filter(z=>{ z[AZ.alt]++; const a = z[AZ.alt]-(z[AZ.pos]==='TW' ? 2 : 0); return a<33 || Math.random()>(a-32)*0.22; }); // Karriereende
    // Auf- und Abstieg: Die besten fünf eines Absteigers finden in der Liga einen neuen Verein, der Aufsteiger bringt einen eigenen Kader mit
    if(tab[0].sp && !imTausch(S, L.land)){ const ab = tab.slice(-n).map(r=>v(r.id)), auf = L.warte.slice().sort((a,b)=>b.niveau+zufall(0,4)-a.niveau-zufall(0,4)).slice(0,n), lohn = ab.map(x=>x.niveau).sort((a,b)=>b-a);
      const kader = kaderAusland(L); L.klubs = L.klubs.filter(x=>!ab.includes(x)); L.warte = L.warte.filter(x=>!auf.includes(x)).concat(ab);
      ab.forEach(x=>{ const nr = +x.id.slice(1); kader[x.id].sort((a,b)=>b[AZ.st]-a[AZ.st]).slice(0,5).forEach(z=>{ z[AZ.v] = +auslandZiel(L, z).id.slice(1); }); L.sp = L.sp.filter(z=>z[AZ.v]!==nr); x.ansehen = Math.max(25, x.ansehen-4); });
      const basis = mittel(L.klubs.map(x=>x.k)); auf.forEach((x,i)=>{ x.niveau = lohn[i]; x.ansehen = Math.max(x.ansehen, au); x.b = [0,0,0,0,0,0]; L.klubs.push(x); auslandKader(S, L, x, Math.min(basis-7, x.niveau+1), zahl); }); }
    L.sp.forEach(z=>{ if(z[AZ.bis]>=S.saison) return; if(Math.random()<BALANCE.ausland.wechsel) z[AZ.v] = +auslandZiel(L, z).id.slice(1); z[AZ.bis] = S.saison+computerJahre({alter:z[AZ.alt], pos:z[AZ.pos]})-1; });
    auslandAuffuellen(S, L, zahl); L.klubs.concat(L.warte).forEach(auslandKasse); kraftSetzen(L); auslandSaisonstart(L);
  });
  return tabs;
}
// Neuer Verein, zu dem die Stärke passt
const auslandZiel = (L, z) => { const l = L.klubs.filter(v=>+v.id.slice(1)!==z[AZ.v]).map(v=>[Math.abs(v.k+1-z[AZ.st])+zufall(0,7), v]).sort((a,b)=>a[0]-b[0]); return l[0][1]; };
function auslandAuffuellen(S, L, zahl){
  const kader = kaderAusland(L), plan = BALANCE.kaderPlan, max = BALANCE.ausland.kader+2, raus = new Set();
  L.klubs.forEach(v=>{ const k = kader[v.id], n = {}; k.forEach(z=>{ n[z[AZ.pos]] = (n[z[AZ.pos]]||0)+1; });
    for(const pos in plan) for(let i=n[pos]||0;i<plan[pos];i++) k.push(auslandNeu(S, L, v, pos, v.niveau-5, ganz(18,20), zahl));
    let viel = k.length-max; k.sort((a,b)=>Math.max(a[AZ.st],a[AZ.pot]-6)-Math.max(b[AZ.st],b[AZ.pot]-6)).forEach(z=>{ if(viel>0 && (n[z[AZ.pos]]||0)>plan[z[AZ.pos]]){ raus.add(z); n[z[AZ.pos]]--; viel--; } }); });
  if(raus.size) L.sp = L.sp.filter(z=>!raus.has(z));
}
// Wechsel zwischen Computervereinen der eigenen Liga und dem Ausland: immer zwei etwa gleich starke Spieler derselben Position, damit keine Liga dadurch stärker wird
function weltTausch(S, n){
  if(!S.welt) return;
  const unten = ligaKraft(S)-12, vv = new Set(alleVorvertraege(S).map(x=>x.pid)), markt = new Set([...(S.markt||[]), ...(S.leihmarkt||[])].map(e=>e.id));
  const hier = S.spieler.filter(p=>!istAusland(p.verein) && !istMensch(S,p.verein) && p.alter<=30 && p.staerke>=unten && !p.leihe && !p.ende && !p.frei && !p.wv && !p.nz && !(p.verl>0) && !p.sperren && !vv.has(p.id) && !markt.has(p.id) && !hatTermin(S,p.id));
  for(let i=0;i<n && hier.length;i++){
    const p = hier.splice(Math.floor(Math.random()*hier.length),1)[0], alt = vereinVon(S,p.verein), L = wahl(S.welt.ligen);
    const z = wahl(L.sp.filter(x=>x[AZ.pos]===p.pos && Math.abs(x[AZ.st]-p.staerke)<=2 && Math.abs(x[AZ.alt]-p.alter)<=5 && !S.manager.some(m=>beobVon(S, m.verein)['p'+x[0]]))); if(!z) continue;
    const ziel = auslandVerein(S,'a'+z[AZ.v]), q = auslandVoll(z), bis = S.saison+computerJahre(p);
    L.sp.splice(L.sp.indexOf(z),1); alt.elf = alt.elf.filter(id=>id!==p.id); delete p.kl; delete p.it;
    Object.assign(q, {verein:alt.id, vertragBis:bis}); Object.assign(p, {verein:ziel.id, vertragBis:bis, vk:null, stamm:0, bank:0}); S.spieler.push(q);
    weltNews(S, p, alt.id, ziel.id); weltNews(S, q, ziel.id, alt.id);
  }
}
function weltNews(S, p, von, nach){ if(S.welt) S.welt.news = [[S.saison, S.spieltag, `${p.vorname} ${p.name}`, p.pos, von, nach], ...S.welt.news].slice(0,20); }

// ----- Beobachten: S.beob = {Spieler-ID: zeitNr, ab der der Bericht vorliegt} gehört dem Manager -----
const beobVon = (S, vid) => feldVon(S, vid, 'beob') || {};
const beobDa = (S, pid) => (S.beob||{})[pid]!==undefined; // unterwegs oder fertig
const kennt = (S, pid) => beobDa(S, pid) && S.beob[pid]<=zeitNr(S);
const beobOffen = S => Object.values(S.beob||{}).filter(x=>x>zeitNr(S)).length;
const beobPlaetze = S => BALANCE.ausland.plaetze[stabVon(S).scout||0];
function beobachten(S, pid){
  const b = BALANCE.ausland; if(beobDa(S,pid)) return '';
  if(beobOffen(S)>=beobPlaetze(S)) return `Mehr als ${beobPlaetze(S)===1?'einen Spieler':beobPlaetze(S)+' Spieler'} auf einmal schafft ${stabVon(S).scout ? 'dein Scout' : 'ihr ohne Scout'} nicht.`;
  (S.beob = S.beob||{})[pid] = zeitNr(S)+b.dauer[stabVon(S).scout||0]; return '';
}
function dossierKaufen(S, pid){
  const b = BALANCE.ausland; if(kennt(S,pid)) return ''; if(vorstandSperre(S)) return vorstandSperre(S); if(freiesGeld(S)<b.dossier) return 'Dafür reicht das Geld nicht.';
  const z = auslandZeile(S, pid); if(!z) return 'Der Spieler ist nicht mehr zu finden.';
  vereinVon(S,S.eigen).konto -= b.dossier; S.buchungen.push({t:S.spieltag, text:`Datenmappe ${z[AZ.vor]} ${z[AZ.name]}`, betrag:-b.dossier, k:'Transfers'});
  (S.beob = S.beob||{})[pid] = zeitNr(S); return '';
}
// Was man ohne Bericht sieht: eine Spanne, die Mitte liegt fest etwas daneben
function auslandSchaetzung(S, z){
  const nah = pyramide(ligaKey(S)).includes((auslandVerein(S,'a'+z[AZ.v])||{}).land), b = BALANCE.ausland.breite[stabVon(S).scout||0]*(nah ? BALANCE.ausland.nah : 1), mitte = z[AZ.st] + (festerWurf(z[AZ.id]+3)()*2-1)*b*0.7;
  return {mitte, von:Math.max(30, mitte-b), bis:Math.min(95, mitte+b)};
}
// Nach dem Spieltag: fertige Berichte melden, alte vergessen
const REISESPRUCH = ['Die Spesenabrechnung kommt später, sie braucht zwei Umschläge.','Das Stadionessen sei besser als der linke Verteidiger gewesen.','Der Rückflug hatte Verspätung, der Spieler nicht.','Er bittet um Sonnencreme für die nächste Reise.','Notiert auf der Rückseite einer Speisekarte.','Neben ihm saßen drei weitere Scouts und taten so, als läsen sie Zeitung.'];
function beobMelden(S){
  if(!S.beob) return; const jetzt = zeitNr(S);
  Object.entries(S.beob).forEach(([pid,n])=>{ const z = auslandZeile(S, pid), p = z ? auslandVoll(z) : S.spieler.find(x=>x.id===pid);
    if(!p || !istAusland(p.verein) || jetzt-n>BALANCE.ausland.frisch){ delete S.beob[pid]; return; }
    if(n===jetzt) S.nachrichten.push({t:S.spieltag-1, text:`Bericht ${LAND[auslandVerein(S,p.verein).land].aus}: ${p.vorname} ${p.name} (${p.pos}, ${auslandVerein(S,p.verein).name}) hat Stärke ${sk(p.staerke)}, möglich ist etwa ${sk(p.potenzial)}. ${wahl(REISESPRUCH)}`, typ:'ausland'}); });
}

// ----- Spieler holen und zurückgeben -----
function auslandRolle(L, z){
  const k = L.sp.filter(x=>x[AZ.v]===z[AZ.v]), rang = k.filter(x=>x[AZ.st]>z[AZ.st]).length, besser = k.filter(x=>x[AZ.pos]===z[AZ.pos] && x[AZ.st]>z[AZ.st]).length, n = BEDARF[z[AZ.pos]];
  return rang<BALANCE.anfrage.stars ? 'Leistungsträger' : besser<n ? 'Stammspieler' : besser<=n ? 'Rotation' : 'Ergänzung';
}
// Rolle im Verein und Schnitt der besten Elf [Planwert, Stärke], daran misst js/frei.js, wie sehr der Verein ihn halten will
function auslandUmfeld(S, p){
  const L = ligaVon(S, p.verein), elf = f => mittel(L.sp.filter(x=>'a'+x[AZ.v]===p.verein && 'p'+x[0]!==p.id).map(x=>f({staerke:x[AZ.st], potenzial:x[AZ.pot], alter:x[AZ.alt]})).concat(f(p)).sort((a,b)=>b-a).slice(0, 11));
  p.gast = auslandRolle(L, auslandSchlank(p)); p.umfeld = [Math.round(elf(planWert)), elf(q=>q.staerke)]; return p;
}
// Der beobachtete Spieler zieht als Gast nach S.spieler um. p.gast ist seine Rolle im Verein, denn sein übriger Kader steht dort nicht
function auslandHolen(S, pid){
  const da = S.spieler.find(x=>x.id===pid); if(da){ if(istAusland(da.verein)) auslandUmfeld(S, da); return da; } if(!kennt(S,pid)) return null;
  const z = auslandZeile(S, pid); if(!z) return null; const L = ligaVon(S,'a'+z[AZ.v]), p = auslandUmfeld(S, auslandVoll(z));
  L.sp.splice(L.sp.indexOf(z),1); S.spieler.push(p); return p;
}
// Gäste, mit denen niemand mehr zu tun hat, gehen zurück. Wer für einen Manager gespielt hat, behält seine Laufbahn und bleibt vollständig, bis er aufhört
function gaesteHeim(S){
  if(!S.welt) return;
  const bleibt = new Set([...(S.markt||[]), ...(S.leihmarkt||[])].map(e=>e.id)); alleVorvertraege(S).forEach(x=>bleibt.add(x.pid));
  S.manager.forEach(m=>{ Object.entries(feldVon(S, m.verein, 'freigespraeche')||{}).forEach(([id,g])=>{ if(g.phase==='offen') bleibt.add(id); }); });
  S.spieler = S.spieler.filter(p=>{ if(!istAusland(p.verein)){ delete p.gast; delete p.umfeld; return true; }
    if(bleibt.has(p.id) || p.frei || p.leihe || (p.hist||[]).some(h=>istMensch(S,h[1])) || (p.sn && p.sn[0]) || p.nz || (p.wv && istMensch(S,p.wv.von)) || hatTermin(S,p.id)) return !(p.ende && p.ende<S.saison);
    if(p.ende) return false;
    const L = ligaVon(S,p.verein); if(L && L.klubs.some(v=>v.id===p.verein)) L.sp.push(auslandSchlank(p)); return false; });
}
// Vereine von dort, zu denen der Spieler passt und die sich ihn leisten können
function auslandInteressenten(S, p, preis){
  if(!S.welt) return []; const wert = Math.max(p.staerke, p.alter<=22 ? (p.staerke+p.potenzial)/2 : 0);
  return S.welt.ligen.flatMap(L=>L.klubs.filter(v=>v.konto>preis && wert>=v.k-3 && wert<=v.k+12));
}
