// ================= Saisonplanung: Preise je Gegnerart, Sponsoren, Haushaltsplan, Trainingslager, Testspiele (ohne Oberfläche, in Node ladbar) =================
// S.vorb = {saison, schritt, platz, lager, tests, blitz, einsatz, fans, arena, fertig, log, kond}: Stand der Planung, gehört dem Manager.
// S.zuschlag = {derby, top, keller}: Auf- oder Abschlag auf den Eintritt. S.plan = {saison, platz, posten}: Haushaltsplan zum Vergleich in den Finanzen.
// v.arena = {name, fix, bis}: verkaufter Stadionname. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.preise und BALANCE.saison.
const GEGNERART = {derby:'Derbys', top:'Spitzenteams', normal:'Alle anderen', keller:'Abstiegskandidaten'};
const LAGER = {
  heim:   {name:'Zu Hause bleiben', text:'Das eigene Gelände, die eigene Kantine. Kostet nichts und schont die Beine.', wirkt:'keine besondere Wirkung'},
  kondition:{name:'Konditionslager im Harz', text:'Waldläufe vor dem Frühstück. Die Spieler verfluchen dich bis Oktober und laufen dann allen davon.', wirkt:'zehn Spieltage lang in der letzten halben Stunde deutlich stärker und weniger Frischeverlust, dafür müde Beine zum Start und Verletzungsgefahr'},
  team:   {name:'Berghütte in Südtirol', text:'Zwölf Betten je Zimmer, ein Bad auf dem Flur. Danach kennt jeder jeden.', wirkt:'sofort eingespielt und mit guter Moral, der stärkste Start aller Lager. Der Schwung lässt bis zum zehnten Spieltag nach'},
  technik:{name:'Ballschule an der Algarve', text:'Zwei Einheiten am Tag, beide mit Ball. Vor allem die Jungen profitieren.', wirkt:'etwas stärker in den ersten zehn Spielen und viele Trainingspunkte für die Aufwertung im Winter, bis 23 Jahre doppelt'},
  reise:  {name:'Marketingreise nach Übersee', text:'Drei Städte, vier Flüge, zwanzig Fototermine. Die Kasse freut sich, sonst kaum jemand.', wirkt:'bringt Geld und Mitglieder, kostet Frische und die Laune der Kurve'}};
const TESTGEGNER = {
  frei:  {name:'Kein Testspiel', text:'Ein freies Wochenende. Gibt Frische zurück.'},
  dorf:  {name:'Dorfklub aus der Region', text:'Ein Schützenfest für die Moral und ein Volksfest für den Ort. Sportlich wenig wert.', klubs:['SV Heidekamp','TuS Sudwalde','SC Kleinenborstel','TSV Martfelder Moor','FC Uenzen 1920','SG Ochtmannien'], ort:'auf dem Dorfplatz'},
  zweite:{name:'Zweitligist', text:'Fordert euch, ohne euch vorzuführen. Spielt die Elf gut ein.', klubs:['SV Salzhafen 09','FC Kohlenberg','Eintracht Lindenbruch','TSV Mühlenrode','VfL Karstenwerder','Fortuna Ziegelbach','Union Eisenfurt'], ort:'auf neutralem Platz'},
  europa:{name:'Europäischer Spitzenklub', text:'Volles Haus und viel Geld. Eine Lehrstunde kann auf die Moral schlagen.', klubs:['Real Castellmar','Atlético Miravento','Olympique Montclair','AC Valdoro','Kingsbridge United','Sporting Alvorada'], ort:'im eigenen Stadion'}};
const EINSATZ = {elf:['Stammelf einspielen','Die beste Elf spielt fast durch und wächst zusammen. Die Bank schaut zu.'], alle:['Alle zeigen lassen','Jeder bekommt Minuten. Das hebt die Moral der Bank und bringt junge Spieler weiter, die Elf spielt sich nur halb so gut ein.']};
const FANSAISON = {
  fest:   {name:'Familienfest am Stadion', text:'Hüpfburg, Torwandschießen, zwei Stunden Autogramme.'},
  kurve:  {name:'Grillabend mit der Kurve', text:'Die Mannschaft dreht die Würstchen selbst. Es wird laut.'},
  reise:  {name:'Fanfahrt ins Trainingslager', text:'Zwei Busse voller Fans am Trainingsplatz. Geht nur, wenn ihr im Harz, in Südtirol oder an der Algarve seid.', wenn:x=>['kondition','team','technik'].includes(x.lager)},
  trikot: {name:'Trikotvorstellung in der Innenstadt', text:'Laufsteg auf dem Marktplatz. Der Innenverteidiger posiert erstaunlich gern.'},
  benefiz:{name:'Benefizspiel für die Jugendfeuerwehr', text:'Kostet kein Geld, aber eine zusätzliche Partie in den Beinen.'}};
const SPONSOREN = ['Weserwerft','Hanse Logistik','Nordkap Versicherung','Deichbrauerei','Küstenstrom','Möwe Mobilfunk','Leuchtturm Bausparen','Elbtal Energie','Friesenkorn','Kontor Kaffee'];

// ----- Preise je Gegnerart -----
// Wer Spitzenteam oder Abstiegskandidat ist, entscheidet vor der Saison das Ansehen. Derby geht vor
function gegnerArt(S, v, g){
  if(istDerby(v,g)) return 'derby';
  const r = S.vereine.filter(x=>x.id!==v.id).sort((a,b)=>b.ansehen-a.ansehen || (a.id<b.id ? -1 : 1)), i = r.findIndex(x=>x.id===g.id), n = BALANCE.preise.anzahl;
  return i<0 ? 'normal' : i<n ? 'top' : i>=r.length-n ? 'keller' : 'normal'; // -1: Pokalgegner aus den unteren Ligen
}
const gegnerNach = (S, v) => S.vereine.filter(g=>g.id!==v.id).reduce((o,g)=>{ o[gegnerArt(S,v,g)].push(g); return o; }, {derby:[], top:[], normal:[], keller:[]});
const preisArt = (basis, zuschlag, art) => Math.max(1, Math.round(basis*(1 + ((zuschlag||{})[art]||0))));
const preisGegen = (S, v, g) => preisArt(eintrittVon(S,v), feldVon(S, v.id, 'zuschlag'), gegnerArt(S,v,g));
const fairGegen = (S, v, g) => fairerPreis(v)*BALANCE.preise.duldung[gegnerArt(S,v,g)];
const preisMittel = (S, v) => { const gs = S.vereine.filter(g=>g.id!==v.id); return gs.reduce((a,g)=>a+preisGegen(S,v,g),0)/gs.length; };
// Faktor auf die Auslastung: Zugkraft des Gegners und Eintrittspreis
const preisAndrang = (S, v, g, preis) => { const a = gegnerArt(S,v,g), b = BALANCE.preise; return b.andrang[a]*Math.pow(BALANCE.ticketpreis/preis, b.elastizitaet[a]); };
// Leere Ränge kosten Heimvorteil, volle bringen welchen: verglichen mit dem üblichen Preis
const preisLaut = (S, v, g, preis) => istMensch(S, v.id) ? begrenzt((preisAndrang(S,v,g,preis || preisGegen(S,v,g))/preisAndrang(S,v,g,BALANCE.ticketpreis) - 1)*BALANCE.preise.laut, -BALANCE.preise.lautMax, BALANCE.preise.lautMax) : 0;
function auslastungGegen(S, v, g, preis, platz){
  return (0.5 + 0.35*v.ansehen/100 + 0.15*g.ansehen/100 + (platz<=4 ? 0.08 : platz>=15 ? -0.08 : 0))*preisAndrang(S,v,g,preis)*fanAndrang(S, {h:v.id, g:g.id});
}
// Erwartete Zuschauer eines Ligaspiels ohne Zufall. platz: eigener Tabellenplatz, mit dem gerechnet wird
function besuchErwartet(S, v, g, preis, platz){
  return Math.max(dauerkartenVon(S,v), Math.round(Math.min(platzAngebot(v), nachfrageBasis(v)*Math.max(0.3, auslastungGegen(S,v,g,preis,platz))*stadionAndrang(v, 5))/10)*10);
}
// Vorschau je Gegnerart: Zuschauer und Tageskasse je Spiel
function preisVorschau(S, v, platz){
  const nach = gegnerNach(S,v), dk = dauerkartenVon(S,v);
  return Object.keys(GEGNERART).map(art=>{ const gs = nach[art]; if(!gs.length) return null;
    const preis = preisArt(eintrittVon(S,v), feldVon(S, v.id, 'zuschlag'), art), z = gs.reduce((a,g)=>a+besuchErwartet(S,v,g,preis,platz),0)/gs.length, fair = Math.round(fairerPreis(v)*BALANCE.preise.duldung[art]);
    return {art, gs, preis, z:Math.round(z/100)*100, voll:z/platzAngebot(v), geld:Math.max(0,z-dk)*preis*eintrittFaktor(v), fair, zuviel:preis>fair*1.04}; }).filter(Boolean);
}
const PREISVORSCHLAG = () => { const d = BALANCE.preise.duldung; return {derby:Math.round((d.derby-1)*10)/10, top:Math.round((d.top-1)*10)/10, keller:Math.round((d.keller-1)*10)/10}; };

// ----- Hauptsponsor: vier Angebote, nachverhandeln, Laufzeit bis drei Jahre -----
const sponsorBasisVon = v => BALANCE.sponsorBasis*(BALANCE.sponsorSockel + v.ansehen/BALANCE.sponsorJeAnsehen);
const tsdRund = x => Math.round(x/1000)*1000;
function sponsorAngebote(S){
  const v = vereinVon(S,S.eigen), b = sponsorBasisVon(v), r = tsdRund, n = mischen(SPONSOREN.filter(x=>!(v.arena && v.arena.name===x))), ziel = begrenzt(kaderRang(S)-BALANCE.saison.sponsor.zielVor, 1, 12);
  S.sponsorWahl = [{name:n[0], fix:r(b*1.1), sieg:0}, {name:n[1], fix:r(b*0.75), sieg:r(b*0.9)}, {name:n[2], fix:r(b*0.45), sieg:r(b*1.7)},
    {name:n[3], fix:r(b*0.75), sieg:0, ziel, bonus:Math.round(b*BALANCE.saison.sponsor.bonus/10000)*10000}];
  S.sponsor = null;
}
const sponsorChance = (o, plus) => begrenzt(BALANCE.saison.sponsor.chance[plus] - BALANCE.saison.sponsor.muede*(o.versuche||0), 0.05, 1);
function sponsorNachverhandeln(S, i, plus){
  const o = (S.sponsorWahl||[])[i]; if(!o || S.sponsor || !(plus in BALANCE.saison.sponsor.chance)) return 'Das geht gerade nicht.';
  const c = sponsorChance(o, plus); o.versuche = (o.versuche||0)+1;
  if(Math.random()<c){ const f = 1 + plus/100;
    o.fix = tsdRund(o.fix*f); o.sieg = tsdRund(o.sieg*f); if(o.bonus) o.bonus = Math.round(o.bonus*f/10000)*10000;
    return `${o.name} legt ${plus} % drauf.`; }
  if(!o.letzt){ o.letzt = true; return `${o.name} bleibt beim alten Angebot und wird ungeduldig. Noch so eine Runde, und sie gehen.`; }
  if(S.sponsorWahl.length===1){ o.fix = tsdRund(o.fix*0.9); o.sieg = tsdRund(o.sieg*0.9); return `${o.name} weiß, dass sonst niemand mehr am Tisch sitzt, und senkt das Angebot um 10 %.`; }
  S.sponsorWahl.splice(i,1); return `${o.name} steht auf und geht. Das Angebot ist weg.`;
}
function sponsorUnterschreiben(S, i, jahre){
  const o = (S.sponsorWahl||[])[i]; if(!o || S.sponsor) return 'Das geht gerade nicht.';
  const j = begrenzt(jahre||1, 1, 3), f = 1 + BALANCE.saison.sponsor.jeJahr*(j-1);
  S.sponsor = {name:o.name, fix:tsdRund(o.fix*f), sieg:tsdRund(o.sieg*f), ...(o.bonus ? {bonus:o.bonus, ziel:o.ziel} : {}), bis:S.saison+j-1};
  S.sponsorWahl = null;
  return `Vertrag mit ${o.name} unterschrieben, ${j===1 ? 'er gilt für diese Saison' : `er gilt ${j===2?'zwei':'drei'} Jahre`}.`;
}
// ----- Stadionname: Geld gegen den Zorn der Kurve -----
function arenaAngebot(S, v){
  const x = planungVon(S); if(v.arena || x.arenaNein) return null;
  if(!x.arena){ const n = wahl(SPONSOREN.filter(k=>!(S.sponsor && S.sponsor.name===k) && !(S.sponsorWahl||[]).some(o=>o.name===k))); x.arena = {name:n, fix:tsdRund(sponsorBasisVon(v)*BALANCE.saison.arena.anteil)}; }
  return x.arena;
}
function arenaEntscheiden(S, v, ja){
  const x = planungVon(S), a = arenaAngebot(S,v), b = BALANCE.saison.arena; if(!a) return 'Das Angebot gibt es nicht mehr.';
  x.arena = null; x.arenaNein = true;
  if(!ja){ fanGefuehl(fansVon(S,v), {kurve:b.nein}); return 'Der Name bleibt. Die Kurve nimmt es wohlwollend zur Kenntnis.'; }
  v.arena = {name:a.name, fix:a.fix, bis:S.saison+b.jahre-1}; fanGefuehl(fansVon(S,v), b.ja);
  return `Willkommen in der ${arenaName(v)}. Die Kurve singt weiter den alten Namen, nur lauter.`;
}
const arenaName = v => v.arena ? `${v.arena.name}-Arena` : '';

// ----- Haushaltsplan: was die Saison voraussichtlich bringt, wenn sie auf diesem Platz endet -----
const siegeBei = platz => Math.round(21 - 0.95*(platz-1)); // im Schnitt der Tabellen
function haushaltsplan(S, v, platz){
  const P = {}, n = SPIELTAGE, plus = (k, x) => { if(Math.round(x)) P[k] = Math.round((P[k]||0) + x); };
  const f = fansVon(S,v), verkauft = f.dk.saison===S.saison, a = verkauft ? {n:f.dk.n, summe:f.dk.n*f.dk.preis} : dauerkartenAngebot(S,v,'fair');
  let zahl = 0; S.vereine.forEach(g=>{ if(g.id===v.id) return; const preis = preisGegen(S,v,g), z = besuchErwartet(S,v,g,preis,platz); zahl += z; plus('Zuschauer', Math.max(0,z-a.n)*preis*eintrittFaktor(v)); });
  plus('Dauerkarten', a.summe); plus('Fernsehen', tvGeldFuer(S,platz)*n);
  if(S.sponsor) plus('Sponsor', S.sponsor.fix*n + S.sponsor.sieg*siegeBei(platz) + (S.sponsor.bonus && platz<=S.sponsor.ziel ? S.sponsor.bonus : 0));
  if(v.arena) plus('Sponsor', v.arena.fix*n);
  const alt = S.historie.length && S.historie[S.historie.length-1].posten, z = zahl/17;
  plus('Fanartikel', alt && alt.Fanartikel ? alt.Fanartikel : Object.keys(ARTIKEL).reduce((s,k)=>{ const q = shopVon(S,v).preis[k]; let m = 0; for(let t=1;t<=n;t++) m += shopNachfrage(S,v,k,{t, zuschauer:t%2 ? z : 0, preis:q}); return s + m*(q-BALANCE.fans.artikel[k].einkauf); },0)*BALANCE.saison.shopVorsicht);
  plus('Pokal', BALANCE.pokal.praemie[0]);
  if(v.stadion){ plus('Stadion', 17*(logenErloes(S,v,einrichtung(v,'logen')) + z*BALANCE.stadion.gastro[einrichtung(v,'gastro')]) - n*ausbauUnterhalt(v) + n*gelaendeErloes(S,v) + 17*extrasSumme(v,'heim') + n*extrasSumme(v,'woche')); }
  plus('Gehälter', -(gehaltKader(S,v.id) + gehaltVerliehen(S,v.id))); plus('Betrieb', -BALANCE.betriebskosten*n);
  plus('Personal', -Object.keys(STAB).reduce((s,r)=>s+(BALANCE.stab[r][stabVon(S)[r]]||0),0)*n);
  plus('Jugend', -BALANCE.jugend.etat[jugendVon(S,v).etat]*n);
  plus('Kredit', -(S.kredite||[]).reduce((s,k)=>s+Math.min(k.rest, k.rate*n),0));
  const x = planungVon(S); if(!x.fertig){ const k = vorbKosten(S,v); plus('Vorbereitung', k.ein-k.aus); }
  plus('Vorbereitung', S.buchungen.filter(b=>b.k==='Vorbereitung').reduce((s,b)=>s+b.betrag,0));
  return {posten:P, summe:Object.values(P).reduce((s,b)=>s+b,0), zuschauer:Math.round(zahl/17/100)*100};
}
// Zahlen der abgelaufenen Saison für den Rückblick, Aufruf vor dem Saisonwechsel
function saisonBilanz(S){
  const heim = S.spiele.filter(s=>s.h===S.eigen && s.th!==null), v = vereinVon(S,S.eigen), posten = {}; if(!heim.length) return {};
  S.buchungen.forEach(b=>{ if(b.k) posten[b.k] = (posten[b.k]||0) + b.betrag; });
  return {z:Math.round(heim.reduce((a,s)=>a+s.z,0)/heim.length), voll:Math.round(heim.reduce((a,s)=>a+s.z/platzBeim(s,v),0)/heim.length*100)/100, posten};
}

// ----- Vorbereitung planen -----
function planungVon(S){
  if(!S.vorb || S.vorb.saison!==S.saison) S.vorb = {saison:S.saison, schritt:0, platz:kaderRang(S), lager:'heim', tests:['zweite','dorf','zweite','frei'], einsatz:'elf', fans:[], arena:null, fertig:false};
  return S.vorb;
}
const planungOffen = S => S.spieltag===1 && !amSpieltag(S) && !wocheDa(S) && !(S.vorb && S.vorb.saison===S.saison && S.vorb.fertig);
// Termine in Tagen vor dem ersten Spieltag. Ein langer Urlaub kostet das erste Testspiel und schiebt das Trainingslager
const VORBTEST = [28,21,14,7], BLITZTAG = 10;
const vorbTests = S => { const x = planungVon(S), ab = VORBTEST.length - BALANCE.sommer.urlaub[sommerUrlaub(S)].tests; return VORBTEST.map((tag,i)=>({tag, i, art:x.tests[i]})).slice(ab); };
const vorbTage = S => { const z = SOMMERURLAUB[sommerUrlaub(S)].zurueck; return {fans:Math.min(39, z-1), jeFan:z>35 ? 2 : 1, lager:Math.min(30, z-5)}; };
const reiseErloes = v => tsdRund(BALANCE.saison.reiseSockel + v.ansehen*BALANCE.saison.reiseJeAnsehen);
// Je Testspiel in Reihenfolge der Wochenenden. Der zweite große Name zieht schon weniger Zuschauer als der erste
const testErloes = (S, v, tests) => tests.map((art,i)=>{ const b = BALANCE.saison.test[art], n = tests.slice(0,i).filter(t=>t==='europa').length;
  return art==='europa' ? tsdRund(Math.min(platzAngebot(v), nachfrageBasis(v)*b.andrang*Math.pow(b.nochmal,n))*fairerPreis(v)*b.anteil) : -b.kosten; });
const fansGeplant = x => x.fans.filter(k=>!FANSAISON[k].wenn || FANSAISON[k].wenn(x));
function vorbKosten(S, v){
  const x = planungVon(S), B = BALANCE.saison; let ein = 0, aus = B.lager[x.lager].kosten;
  if(x.lager==='reise') ein += reiseErloes(v);
  testErloes(S, v, vorbTests(S).map(t=>t.art)).forEach(e=>{ if(e>0) ein += e; else aus -= e; });
  if(x.blitz) ein += B.blitz.antritt;
  fansGeplant(x).forEach(k=>{ aus += B.fans[k].kosten; });
  return {ein, aus};
}
// Belastung bis zum ersten Spieltag: So viel Frische fehlt dem Stamm dann ungefähr
function vorbLast(S){
  const x = planungVon(S), B = BALANCE.saison;
  return Math.max(0, BALANCE.sommer.urlaub[sommerUrlaub(S)].last + B.lager[x.lager].last + (x.blitz ? B.blitz.last : 0) + vorbTests(S).reduce((a,t)=>a+B.test[t.art].last,0)*(x.einsatz==='alle' ? B.alleLast : 1) + fansGeplant(x).reduce((a,k)=>a+B.fans[k].last,0));
}
// ----- Vorbereitung durchführen -----
// Einzige Stelle, an der die Vorbereitung jemanden verletzt. Gibt es die medizinische Abteilung (js/medizin.js), stellt sie die Diagnose
function vorbVerletzung(S, p, spiele){ if(typeof verletzen==='function') return verletzen(S, p, spiele); p.verl = spiele; return ''; }
function testspielRechnen(S, v, art, einsatz){
  const T = TESTGEGNER[art], B = BALANCE.saison.test[art], fit = spielerVon(S,v.id).filter(p=>!(p.verl>0)), auf = besteAufstellung(S, v.id, v.formation, true);
  const W = werteVonIds(S, auf.elf, null, auf.rolle), rotation = einsatz==='alle' ? 0.95 : 1, n = zufall(...B.niveau), e = BALANCE.saison.testExponent;
  const tore = poisson(BALANCE.saison.testTore*Math.pow(W.A*rotation/n, e)), gegen = poisson(BALANCE.saison.testTore*Math.pow(n/(W.D*rotation), e));
  const wer = {}, schuetzen = einsatz==='alle' ? fit.filter(p=>p.pos!=='TW') : W.elf; for(let i=0;i<tore && schuetzen.length;i++){ const p = torschuetze(schuetzen, einsatz==='alle' ? {} : auf.rolle); wer[p.id] = (wer[p.id]||0)+1; }
  return {name:wahl(T.klubs), tore, gegen, wer, elf:new Set(auf.elf), fit};
}
// Ein Testspiel mit allen Folgen für Kader und Fans, für Sommer und Winterpause. tor: Tore je Spieler-ID, wird weitergezählt.
// verletzt(Chance, Spieler, höchstens Spiele) liefert den Satz zur Verletzung. bericht: [Art, Titel, Texte, Ton] fürs Protokoll
function testspielAustragen(S, v, art, {einsatz, geld, tor, verletzt}){
  const B = BALANCE.saison, b = B.test[art], r = testspielRechnen(S, v, art, einsatz), d = r.tore-r.gegen, alle = einsatz==='alle', f = fansVon(S,v), ton = d>0?'plus':d<0?'minus':'';
  const stamm = (p, n) => { p.stamm = begrenzt(p.stamm+n, 0, 10); }, moral = (p, n) => { p.moral = begrenzt(p.moral+n, -3, 3); };
  r.fit.forEach(p=>{ const elf = r.elf.has(p.id); stamm(p, alle ? b.stamm*(elf ? 0.5 : 0.35) : elf ? b.stamm : 0);
    if(alle && !elf && Math.random()<B.bankMoral && p.moral<2) moral(p,1); if(alle && p.alter<=21) p.tp = (p.tp||0)+B.jungTp;
    if(elf && Math.random()<b.moral){ if(d>0 && p.moral<2) moral(p,1); else if(d<=-3 && p.moral>-2) moral(p,-1); } });
  if(art==='dorf') fanGefuehl(f, d>0 ? b.wirkung : {kurve:-3, stamm:-3});
  const m = Object.fromEntries(r.fit.map(p=>[p.id,p])), liste = Object.entries(r.wer).sort((a,c)=>c[1]-a[1]);
  liste.forEach(([id,n])=>{ tor[id] = (tor[id]||0)+n; });
  const held = liste[0] && m[liste[0][0]]; if(held && liste[0][1]>=2 && held.form<2) held.form++;
  return {name:r.name, bericht:[ton || 'bericht', `Testspiel gegen ${r.name}: ${r.tore}:${r.gegen}`, [
    liste.length ? `Tore: ${liste.slice(0,6).map(([id,n])=>`${m[id].name}${n>1?` (${n})`:''}`).join(', ')}${liste.length>6?' und weitere':''}.` : 'Ohne eigenes Tor.',
    art==='dorf' ? (d<=0 ? 'Der Dorfklub feiert bis Dienstag. Die Presse auch.' : r.gegen ? 'Der Ehrentreffer wird im Vereinsheim gerahmt.' : 'Danach gab es Kuchen von den Eltern der F-Jugend.')
      : art==='europa' ? `${mioT(geld)} Einnahmen. ${d<=-3 ? 'Eine Lehrstunde, die man in der Kabine spürt.' : d>0 ? 'Die Gäste behaupten, sie hätten nur getestet.' : 'Achtbar gegen einen großen Namen.'}`
      : d>0 ? 'Die Laufwege stimmen schon.' : 'Da wartet noch Arbeit.',
    verletzt(b.verletzung, alle ? r.fit : r.fit.filter(p=>r.elf.has(p.id)), 3)], ton]};
}
function vorbereiten(S, v){
  const x = planungVon(S), B = BALANCE.saison, L = B.lager[x.lager], kader = spielerVon(S,v.id), f = fansVon(S,v), log = [], nm = p => `${p.vorname} ${p.name}`;
  if(x.fertig) return x.log;
  const buch = (text, betrag)=>{ if(!betrag) return; v.konto += betrag; S.buchungen.push({t:0, text, betrag, k:'Vorbereitung'}); };
  const last = vorbLast(S), merken = (tag, art, titel, texte, ton) => log.push({tag, art, titel, texte:texte.filter(Boolean), ton}); // tag: Tage vor dem ersten Spieltag
  const tage = vorbTage(S), tests = vorbTests(S), auftakt = sommerAuftakt(S, v); if(auftakt) log.push(auftakt);
  const verletzt = (chance, wer, max) => { const w = wer.filter(p=>!(p.verl>0)); if(!w.length || Math.random()>=chance) return ''; const p = wahl(w), n = ganz(1,max), was = vorbVerletzung(S, p, n); return `${nm(p)} verletzt sich${was?` (${was})`:''} und fällt zum Start ${n===1?'ein Spiel':n+' Spiele'} aus.`; };
  const stamm = (p, n) => { p.stamm = begrenzt(p.stamm+n, 0, 10); }, moral = (p, n) => { p.moral = begrenzt(p.moral+n, -3, 3); };
  fansGeplant(x).filter(k=>k!=='reise').forEach((k,i)=>{ const b = B.fans[k]; fanGefuehl(f, b.wirkung); buch(FANSAISON[k].name, -b.kosten);
    merken(tage.fans-i*tage.jeFan, 'fans', FANSAISON[k].name, [{fest:'Am Ende sind die Autogrammkarten alle und der Torwart hat an der Torwand verloren.', kurve:'Die Würstchen waren verkohlt, die Stimmung war es nicht.', trikot:'Der Marktplatz ist voll, die ersten Trikots sind verkauft.', benefiz:'9:9 gegen die Jugendfeuerwehr. Gelöscht wurde hinterher.'}[k]], 'plus'); });
  // Trainingslager
  const texte = []; buch(LAGER[x.lager].name, -L.kosten);
  if(x.lager==='kondition'){ texte.push('Alle haben überlebt. Die Kondition reicht jetzt bis weit in den Herbst.', verletzt(L.verletzung, kader, 3)); }
  if(x.lager==='team'){ let n = 0; kader.forEach(p=>{ stamm(p, L.stamm); if(Math.random()<L.moral && p.moral<3){ moral(p,1); n++; } }); texte.push(`Beim Hüttenabend singen sogar die Ruhigen. Der Kader ist zusammengerückt${n?`, bei ${n===1?'einem Spieler':n+' Spielern'} steigt die Moral`:''}.`); }
  if(x.lager==='technik'){ kader.forEach(p=>{ p.tp = (p.tp||0) + L.tp*(0.15+p.talent*0.05)*(p.alter<=23 ? 2 : 1); }); const j = kader.filter(p=>p.alter<=23).sort((a,b)=>b.talent-a.talent)[0]; texte.push(j ? `${nm(j)} fällt den Trainern besonders auf.` : 'Saubere Einheiten bei 26 Grad.'); }
  if(x.lager==='reise'){ const e = reiseErloes(v); buch('Erlös der Marketingreise', e); fanGefuehl(f, L.wirkung); f.mitglieder = Math.round(f.mitglieder*(1+L.mitglieder)); texte.push(`${mioT(e)} Einnahmen und Fotos mit einem Hai in einem Einkaufszentrum. Die Kurve hängt ein Banner auf: „Fußball gehört nach Hause“.`); }
  if(x.lager==='heim') texte.push('Solide Arbeit auf dem eigenen Platz. Der Platzwart hat sich nur zweimal beschwert.');
  if(fansGeplant(x).includes('reise')){ fanGefuehl(f, B.fans.reise.wirkung); buch(FANSAISON.reise.name, -B.fans.reise.kosten); texte.push('Zwei Busse mit Fans stehen am Trainingsplatz. Die Lieder hört man bis ins Tal.'); }
  merken(tage.lager, 'training', LAGER[x.lager].name, texte, 'plus');
  // Testspiele an den Samstagen vor dem Start
  const tor = {}, erloes = testErloes(S, v, tests.map(t=>t.art));
  tests.forEach(({art, tag},i)=>{ if(art==='frei') return;
    const r = testspielAustragen(S, v, art, {einsatz:x.einsatz, geld:erloes[i], tor, verletzt});
    buch(`Testspiel gegen ${r.name}`, erloes[i]); merken(tag, ...r.bericht); });
  if(x.blitz) blitzturnier(S, v, buch, merken);
  // Frische zum Start: Wer viel gespielt und geschuftet hat, beginnt müde
  const elf = new Set(besteElf(S, v.id, v.formation, true)), rund = (sommerVorher(S)||{}).rund||[];
  kader.forEach(p=>{ p.frische = Math.round(begrenzt(100 - last*(x.einsatz==='alle' || elf.has(p.id) ? 1 : 0.6)*(p.alter>=31 ? 1.15 : 1) - (rund.includes(p.id) ? BALANCE.sommer.pfundeFrische : 0), 30, 100)); });
  const bester = Object.entries(tor).sort((a,b)=>b[1]-a[1])[0], bp = bester && kader.find(p=>p.id===bester[0]);
  merken(2, 'bericht', 'Fazit vor dem ersten Spieltag', [`Die Elf startet mit Frische ${Math.round([...elf].reduce((a,id)=>a+kader.find(p=>p.id===id).frische,0)/Math.max(1,elf.size))}.`, bp && bester[1]>1 && `Bester Torschütze der Vorbereitung: ${nm(bp)} mit ${bester[1]} Toren.`], '');
  x.log = log.sort((a,b)=>b.tag-a.tag); x.fertig = true;
  const h = haushaltsplan(S, v, x.platz); S.plan = {saison:S.saison, platz:x.platz, posten:h.posten};
  S.nachrichten.push({t:S.spieltag, text:'Die Vorbereitung ist abgeschlossen. Hier steht, wie Trainingslager und Testspiele gelaufen sind.', typ:'planung'});
  return log;
}
// Vier Vereine, halbe Spielzeit, ein Nachmittag
function blitzturnier(S, v, buch, merken){
  const b = BALANCE.saison.blitz, r = vierTurnier(S, v, b), i = r.platz-1; let pech = '';
  buch('Blitzturnier, Antrittsgeld', b.antritt); buch(`Blitzturnier, Preisgeld für Platz ${r.platz}`, b.preis[i]); fanGefuehl(fansVon(S,v), b.wirkung[i]);
  r.feld.forEach(p=>{ p.stamm = begrenzt(p.stamm+b.stamm, 0, 10); });
  const n = r.platz===1 ? launeAendern(r.feld, b.moral) : 0;
  if(r.feld.length && Math.random()<b.verletzung){ const p = wahl(r.feld), k = ganz(1,3), was = vorbVerletzung(S, p, k); pech = `${p.vorname} ${p.name} verletzt sich${was?` (${was})`:''} und fehlt ${k===1?'ein Spiel':k+' Spiele'}.`; }
  merken(BLITZTAG, r.platz===1?'plus':'bericht', `Blitzturnier: Platz ${r.platz}`, [`Halbfinale ${r.halb.text}, ${r.halb.sieg?'Finale':'Spiel um Platz drei'} ${r.ende.text}.`, r.best && r.best.n>1 && `${r.best.p.vorname} ${r.best.p.name} trifft ${r.best.n}-mal.`,
    ['Die Trophäe ist ein ausgestopfter Fisch. Niemand will ihn mit nach Hause nehmen.','Im Finale fehlte ein Tor. Der Stadionsprecher hatte euch schon gratuliert.','Dritter von vier. In der Pressemitteilung steht „auf dem Podest“.','Vierter von vier. Dafür wart ihr vor dem Stau zu Hause.'][i], `${tsdT(b.antritt+b.preis[i])} für die Vereinskasse.`, launeText(n, true), pech], '');
}
// Alles Offene nach Vorschlag entscheiden und die Vorbereitung durchführen. Was schon entschieden ist, bleibt
function planungSchnell(S, v){
  const x = planungVon(S), B = BALANCE.saison;
  if(!S.zuschlag) S.zuschlag = PREISVORSCHLAG();
  if(dauerkartenOffen(S,v)) S.nachrichten.push({t:S.spieltag, text:dauerkartenVerkaufen(S,v,'fair'), typ:'fans'});
  if(!S.sponsor && S.sponsorWahl) S.nachrichten.push({t:S.spieltag, text:sponsorUnterschreiben(S, Math.min(1, S.sponsorWahl.length-1), 1), typ:'planung'});
  if(!x.schritt){ x.lager = v.konto > B.schnellAb ? 'team' : 'heim'; x.tests = ['dorf','zweite','europa','frei']; x.fans = v.konto > B.schnellAb ? ['fest'] : []; }
  return vorbereiten(S, v);
}
// Wer gar nicht plant, bekommt eine einfache Vorbereitung zu Hause (Aufruf am ersten Montag)
function planungNachholen(S){ if(!planungOffen(S)) return; const x = planungVon(S); if(vorbKosten(S, vereinVon(S,S.eigen)).aus > Math.max(0, freiesGeld(S))){ x.lager = 'heim'; x.fans = []; x.tests = x.tests.map(()=>'frei'); } vorbereiten(S, vereinVon(S,S.eigen)); }
// Saisonwechsel des aktiven Managers: Verträge auslaufen lassen, danach Abschlussfahrt und Urlaub (js/sommer.js)
function planungSaisonwechsel(S){
  const v = vereinVon(S,S.eigen);
  S.vorb = null; S.plan = null;
  if(v.arena && v.arena.bis<S.saison) delete v.arena;
  sommerWechsel(S, v);
  if(!S.sponsor || !(S.sponsor.bis>=S.saison)) sponsorAngebote(S);
}
// Nachwirkung des Trainingslagers: im Sommer in den ersten Spieltagen, nach der Winterpause ab dem 18. (js/winter.js).
// Liefert {k: Lager, L: Werte, n: Spieltage seit dem Lager, von: so viele wirkt es, rest: Anteil am letzten} oder null
function lagerStand(S, vid){
  const winter = S.spieltag>17, x = feldVon(S, vid, winter ? 'winter' : 'vorb'), B = winter ? BALANCE.winter : BALANCE.saison, n = S.spieltag-(winter ? 18 : 1);
  return x && x.fertig && x.saison===S.saison && n<B.lagerSpiele ? {k:x.lager, L:B.lager[x.lager], n, von:B.lagerSpiele, rest:B.lagerRest} : null;
}
const kondFaktor = (S, vid) => { const l = lagerStand(S,vid); return l && l.k==='kondition' ? 1-BALANCE.saison.kondWirkung : 1; };
// Faktor auf Angriff und Abwehr, lässt von Spieltag zu Spieltag nach. Ohne Minute: Mittel über das ganze Spiel, für Prognosen
function lagerSchub(S, vid, minute){
  const l = lagerStand(S,vid); if(!l || !l.L.schub) return 1;
  const f = l.L.schub*(1 - (1-l.rest)*l.n/(l.von-1)), ab = l.L.abMinute||0;
  return 1 + (minute===undefined ? f*(90-ab)/90 : minute>=ab ? f : 0);
}

// ----- Probelauf: Rest der Saison ohne Liveticker rechnen und bis in den nächsten Sommer. Nur auf einer Kopie des Spielstands aufrufen -----
function probeVorspulen(S){
  while(S.spieltag<=SPIELTAGE || pokalDran(S)){ S.manager.forEach(m=>{ m.ohne = true; }); if(!spieltagStarten(S)) return false; S.nachspiel = false; }
  return true;
}
