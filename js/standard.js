// ================= Standards: Ecken, Freistöße, Elfmeter und ihre Schützen (ohne Oberfläche) =================
// Die Wahl steht in der Taktik als std {ecke, frei, elfer: Spieler-ID}. Fehlt sie oder steht der Mann nicht auf dem Platz, gilt „automatisch“, so spielen auch die Computervereine.
// Ein Teil der erwarteten Tore fällt nach Standards (BALANCE.standard.anteil). Mit durchschnittlichen Schützen bleibt die Torzahl gleich, gute Schützen heben, schlechte senken sie.
const STD = {ecke:'Ecken', frei:'Freistöße', elfer:'Elfmeter'};
// Tickermeldungen: tor, chance und szene tragen in e[4] die Nummer des Textes, ab 20 nach einer Ecke, ab 40 nach einem Freistoß. e[7] ist der Schütze, beim Elfmeter 'foul' für einen unstrittigen
const STD_AB = {ecke:20, frei:40};
// Trockene Szenen haben auch Nummern ab 20, aber keinen Schützen in e[7]
const stdArt = e => !['tor','chance','szene','aberkannt'].includes(e[1]) || !(e[4]>=20) || (e[1]==='szene' && !e[7]) ? null : e[4]>=40 ? 'frei' : 'ecke';
const stdText = e => { const a = stdArt(e); return a ? TEXTE.standard[e[1]==='aberkannt' ? 'tor' : e[1]][a][e[4]-STD_AB[a]] : null; };

// Freistoßkönnen zählt wie bisher nur bei Feldspielern
const stdFrei = p => p.pos==='TW' ? 0 : sfStufe(p,'freistoss');
const stdFlanke = p => heute(p) + BALANCE.standard.passspiel*sfStufe(p,'passspiel') + BALANCE.standard.technik*sfStufe(p,'freistoss');
const stdKopf = (p, r) => heute(p) + BALANCE.standard.kopfball*sfStufe(p,'kopfball') + (r==='IV' || r==='ST' ? BALANCE.standard.gross : 0);

// Elf einer Seite auswerten. tw: gegnerischer Torwart. Liefert die Schützen und die Wirkung auf die Torerwartung
function stdLage(elf, rolle, T, tw){
  const b = BALANCE.standard, rol = p => (rolle && rolle[p.id]) || p.pos, feld = elf.filter(p=>rol(p)!=='TW');
  if(!feld.length) return null;
  const wahl = art => feld.find(p=>p.id===((T && T.std)||{})[art]), bester = f => feld.reduce((a,p)=>{ const w = f(p); return !a || w>a[1] ? [p,w] : a; }, null)[0];
  const schnitt = feld.reduce((a,p)=>a+heute(p),0)/feld.length;
  // Wer die Ecke schießt, fehlt beim Kopfball. Es zählen die vier Besten in der Mitte
  const kopf = feld.map(p=>[p, stdKopf(p, rol(p))]).sort((x,y)=>y[1]-x[1]), mitte = p => { const k = kopf.filter(x=>x[0]!==p).slice(0,4); return k.length ? k.reduce((a,x)=>a+x[1],0)/k.length : 0; };
  const ecke = p => begrenzt(1 + b.wucht*(stdFlanke(p)-schnitt-b.normFlanke) + b.wucht*(mitte(p)-schnitt-b.normKopf), b.min, b.max);
  const E = wahl('ecke') || bester(ecke), F = wahl('frei') || bester(p=>stdFrei(p)*1000+heute(p)), P = wahl('elfer') || bester(p=>elferQuote(p, tw));
  return {ecke:E, frei:F, elfer:P, kopf, eckeWert:ecke(E), eckeVon:ecke, freiStufe:stdFrei(F), quote:elferQuote(P, tw)};
}
// Erwartete Tore x auf Spiel und Standards verteilen: erwartete Tore je Art, elfer: erwartete Elfmeter, summe: alles zusammen. f: Zuschlag aus dem Training der Standards
function stdTeile(x, l, f = 1){
  const a = BALANCE.standard.anteil; if(!l) return {offen:x, ecke:0, frei:0, elfer:0, summe:x};
  const frei = Math.min(a.freiMax, a.frei + a.freiStufe*l.freiStufe), t = {offen:x*(1-a.ecke-frei-a.elfer), ecke:x*a.ecke*l.eckeWert*f, frei:x*frei*f, elfer:x*a.elfer/BALANCE.standard.normElfer};
  t.summe = t.offen + t.ecke + t.frei + t.elfer*l.quote; return t;
}
const stdTorwart = (elf, rolle) => elf.find(p=>((rolle && rolle[p.id]) || p.pos)==='TW') || null;
// Wer nach der Ecke an den Ball kommt: die Kopfballstarken, der Schütze steht an der Fahne
const stdAbnehmer = l => { const k = l.kopf.filter(x=>x[0]!==l.ecke).slice(0,6); return k.length ? gewichtet(k.map(([p,w],i)=>[p, Math.exp((w-k[0][1])/6)])) : l.ecke; };
const stdNr = (typ, art) => STD_AB[art] + ganz(0, TEXTE.standard[typ][art].length-1);
// Meldung für Tor, Chance oder Szene nach einem Standard. Der Schütze hängt als e.q daran und wandert beim Eintragen nach e[7]
function stdEreignis(min, typ, s, art, l){ const q = l[art], p = art==='frei' || typ==='szene' ? q : stdAbnehmer(l), e = [min, typ, s, p.id, stdNr(typ, art)]; e.q = q.id; return e; }
