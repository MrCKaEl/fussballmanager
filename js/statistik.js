// ================= Statistik ohne Oberfläche: Vereinszahlen, Rückblick auf Saisons, Merkliste, Kaufanfragen =================
// Alles kommt aus Spielplan, Einsätzen und Kadern, also aus dem, was jeder in der Liga sehen kann. Aufstellung oder Matchplan
// eines Gegners gehören nicht hierher, dafür ist der Scoutbericht da.
const zeitNr = S => S.saison*35+Math.round(kalTag(S.spieltag)); // fortlaufend über die Saisons
const gespieltSind = S => S.spiele.filter(sp=>sp.th!==null && !(amSpieltag(S) && sp.t===S.spieltag));
const kaderListen = S => { const k = {}; S.vereine.forEach(v=>{ k[v.id] = []; }); S.spieler.forEach(p=>{ (k[p.verein] = k[p.verein]||[]).push(p); }); return k; };
const TEILE = {TW:1, AB:4, MF:4, ST:2}; // so viele der Besten zählen für die Stärke eines Mannschaftsteils

// Zahlen aller Vereine der Liga: {Verein-ID: {...}}
function ligaZahlen(S){
  const z = {}, kader = kaderListen(S), leer = () => ({sp:0, s:0, u:0, n:0, tp:0, tm:0, pkt:0}), schnitt = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
  S.vereine.forEach(v=>{ const ps = kader[v.id], x = z[v.id] = {id:v.id, kader:ps, heim:leer(), gast:leer(), letzte:[], zuNull:0, ohneTor:0, vtTor:[0,0,0,0,0,0], vtGegen:[0,0,0,0,0,0], z:0, plaetze:0, spiele:[]};
    x.staerke = schnitt(ps.map(p=>p.staerke).sort((a,b)=>b-a).slice(0,14)); x.alter = schnitt(ps.map(p=>p.alter)); x.wert = ps.reduce((a,p)=>a+marktwert(p),0);
    x.teil = {}; for(const g in TEILE) x.teil[g] = schnitt(ps.filter(p=>GRUPPE[p.pos]===g).map(p=>p.staerke).sort((a,b)=>b-a).slice(0,TEILE[g])); });
  gespieltSind(S).sort((a,b)=>a.t-b.t).forEach(sp=>[[sp.h,sp.th,sp.tg,'heim'],[sp.g,sp.tg,sp.th,'gast']].forEach(([id,tp,tm,ort],s)=>{
    const x = z[id], o = x[ort], e = tp>tm ? 'S' : tp<tm ? 'N' : 'U';
    o.sp++; o.tp += tp; o.tm += tm; o[e.toLowerCase()]++; o.pkt += e==='S' ? 3 : e==='U' ? 1 : 0;
    if(!tm) x.zuNull++; if(!tp) x.ohneTor++;
    x.spiele.push({sp, e, tp, tm, heim:!s});
    (sp.tore||[]).forEach(t=>{ x[t[2]===s ? 'vtTor' : 'vtGegen'][begrenzt(Math.floor((t[0]-1)/15),0,5)]++; });
    if(!s && sp.z){ x.z += sp.z; x.plaetze += platzBeim(sp, vereinVon(S,id)); }
  }));
  Object.values(z).forEach(x=>{ x.ges = {}; for(const k in x.heim) x.ges[k] = x.heim[k]+x.gast[k];
    x.letzte = x.spiele.slice(-5); x.form = leer(); x.letzte.forEach(l=>{ x.form.sp++; x.form[l.e.toLowerCase()]++; x.form.tp += l.tp; x.form.tm += l.tm; x.form.pkt += l.e==='S' ? 3 : l.e==='U' ? 1 : 0; }); });
  return z;
}
const rangIn = (z, id, wert, klein) => 1 + Object.values(z).filter(x=> klein ? wert(x)<wert(z[id]) : wert(x)>wert(z[id])).length;

// Was an einem Verein auffällt, in ganzen Sätzen
function auffaelligkeiten(S, z, vid){
  const x = z[vid], t = [], n = x.ges.sp, proSpiel = o => o.pkt/Math.max(1,o.sp), summe = a => a.reduce((b,c)=>b+c,0);
  const rang = g => rangIn(z, vid, y=>y.teil[g]), nachRang = Object.keys(TEILE).sort((a,b)=>rang(a)-rang(b)), gut = nachRang[0], schlecht = nachRang[3];
  if(rang(schlecht)-rang(gut)>=3) t.push(`Stärkster Mannschaftsteil ist ${TEILNAME[gut]} (Rang ${rang(gut)} der Liga), der schwächste ${TEILNAME[schlecht]} (Rang ${rang(schlecht)}).`);
  if(x.heim.sp>=3 && x.gast.sp>=3){ const d = proSpiel(x.heim)-proSpiel(x.gast);
    if(d>=0.9) t.push('Zu Hause deutlich stärker als auswärts.'); else if(d<=-0.4) t.push('Holt auswärts mehr Punkte als zu Hause.'); }
  if(n>=5){ if(x.form.pkt>=11) t.push(`In Form: ${x.form.pkt} Punkte aus den letzten 5 Spielen.`); else if(x.form.pkt<=3) t.push(`In der Krise: ${x.form.pkt} ${x.form.pkt===1?'Punkt':'Punkte'} aus den letzten 5 Spielen.`); }
  const gg = summe(x.vtGegen), tt = summe(x.vtTor);
  if(gg>=6 && x.vtGegen[5]/gg>=0.28) t.push(`Bekommt ${Math.round(x.vtGegen[5]/gg*100)} % der Gegentore in der letzten Viertelstunde.`);
  if(gg>=6 && x.vtGegen[0]/gg>=0.28) t.push(`Schläft am Anfang: ${Math.round(x.vtGegen[0]/gg*100)} % der Gegentore fallen in der ersten Viertelstunde.`);
  if(tt>=6 && x.vtTor[5]/tt>=0.28) t.push(`Schießt ${Math.round(x.vtTor[5]/tt*100)} % der Tore in der letzten Viertelstunde.`);
  const beste = x.kader.slice().sort((a,b)=>(b.sn||[0,0])[1]-(a.sn||[0,0])[1])[0], bt = beste ? (beste.sn||[0,0])[1] : 0;
  if(bt>=4 && bt/Math.max(1,x.ges.tp)>=0.35) t.push(`Hängt an ${beste.vorname} ${beste.name}: ${bt} von ${x.ges.tp} Toren.`);
  if(n>=5 && x.zuNull/n>=0.4) t.push(`Spielt oft zu null (${x.zuNull} von ${n} Spielen).`);
  if(n>=5 && x.ohneTor/n>=0.4) t.push(`Bleibt oft ohne eigenes Tor (${x.ohneTor} von ${n} Spielen).`);
  return t;
}
const TEILNAME = {TW:'das Tor', AB:'die Abwehr', MF:'das Mittelfeld', ST:'der Angriff'};

// Elf der Saison: die besten Noten im 4-4-2, ab einem Drittel der Spiele
const mindestSpiele = S => Math.max(1, Math.floor((S.spieltag-1)/3));
const notenSchnitt = p => p.sn && p.sn[0] ? p.sn[2]/2/p.sn[0] : 9;
function elfDerSaison(S){
  const mind = mindestSpiele(S), frei = S.spieler.filter(p=>p.sn && p.sn[0]>=mind).sort((a,b)=>notenSchnitt(a)-notenSchnitt(b) || b.sn[1]-a.sn[1]), elf = [], rolle = {};
  FORMATIONEN['4-4-2'].forEach(r=>{ const i = frei.findIndex(p=>p.pos===(LERNPOS[r]||r)); if(i>=0){ const p = frei.splice(i,1)[0]; elf.push(p); rolle[p.id] = r; } });
  return {elf, rolle, mind};
}

// ----- Rückblick: nach dem letzten Spieltag wandern die Zahlen in p.hist und S.chronik, je Saison einmal -----
// p.hist: [[Saison, Verein, Spiele, Tore, Notensumme mal 2]], S.chronik: [{saison, tab:[[Verein, Punkte]], tor:[Name, Verein, Tore]}]
function saisonFesthalten(S){
  S.chronik = S.chronik||[];
  if(S.chronik.some(c=>c.saison===S.saison)) return;
  S.spieler.forEach(p=>{ if(p.sn && p.sn[0]) p.hist = [...(p.hist||[]), [S.saison, p.verein, ...p.sn]].slice(-BALANCE.statistik.jahre); });
  const tor = S.spieler.filter(p=>p.sn && p.sn[1]).sort((a,b)=>b.sn[1]-a.sn[1] || a.sn[0]-b.sn[0])[0];
  S.chronik.push({saison:S.saison, ...(S.liga ? {liga:S.liga} : {}), tab:tabelle(S).map(r=>[r.id,r.pkt]), tor:tor ? [`${tor.vorname} ${tor.name}`, tor.verein, tor.sn[1]] : null});
}

// ----- Merkliste: gehört dem Manager (S.merkliste, Spieler-IDs) -----
const gemerkt = (S, pid) => (S.merkliste||[]).includes(pid);
function merken(S, pid){ S.merkliste = gemerkt(S,pid) ? S.merkliste.filter(x=>x!==pid) : [...(S.merkliste||[]), pid]; return gemerkt(S,pid); }
// Ein gemerkter Spieler kommt auf den Transfermarkt
function merkerMelden(S, p, preis){
  S.manager.forEach(m=>{ if((feldVon(S, m.verein, 'merkliste')||[]).includes(p.id)) nachrichtAn(S, m.verein, `Von deiner Merkliste: ${vereinVon(S,p.verein).name} gibt ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) ab und will ${mioT(preis)}.`, 'markt'); });
}

// ----- Kaufanfrage: Spieler, die nicht auf dem Markt stehen -----
// Der Verein nennt einen Preis je nach Rolle und Vertrag. Danach steht der Spieler mit e.anfrage im Markt und wird wie jeder andere verhandelt.
function anfrageRolle(p, kader){
  if(p.gast && istAusland(p.verein)) return p.gast; // sein übriger Kader steht in der schlanken Liga (js/ausland.js)
  const besser = kader.filter(q=>q.id!==p.id && q.staerke*eignung(q,p.pos)>p.staerke).length, rang = kader.filter(q=>q.staerke>p.staerke).length;
  return rang<BALANCE.anfrage.stars ? 'Leistungsträger' : besser<BEDARF[p.pos] ? 'Stammspieler' : besser<=BEDARF[p.pos] ? 'Rotation' : 'Ergänzung';
}
const anfrageFaktor = (S, p, kader) => BALANCE.anfrage.faktor[anfrageRolle(p, kader)]*(p.vertragBis<=S.saison ? BALANCE.anfrage.vertragEnde : 1);
const aufHalbe = x => Math.max(50000, Math.round(x/50000)*50000);
const anfragePreis = (S, p, kader) => aufHalbe(marktwert(p)*anfrageFaktor(S, p, kader)); // erwarteter Preis
const anfragenOffen = S => (S.markt||[]).filter(e=>e.anfrage && e.von===S.eigen && !(e.vh && e.vh.phase==='aus'));
// Warum gerade keine Anfrage möglich ist, sonst leer
function anfrageHindernis(S, p){
  const b = BALANCE.anfrage, vv = alleVorvertraege(S).some(x=>x.pid===p.id), bis = (S.anfragen||{})[p.id];
  if(istMensch(S,p.verein)) return `${vereinVon(S,p.verein).name} wird von ${managerName(S, managerIdx(S,p.verein))} geführt. Transfers zwischen Mitspielern gibt es nicht.`;
  if(vv) return (S.vorvertraege||[]).some(x=>x.pid===p.id) ? 'Er hat schon bei dir unterschrieben.' : 'Er hat schon bei einem anderen Verein unterschrieben.';
  if(p.leihe) return 'Er ist gerade ausgeliehen, sein Stammverein verhandelt erst nach der Leihe.';
  if(p.ende) return 'Er beendet nach der Saison seine Karriere.';
  if(nurAbloesefrei(S,p)) return p.frei ? freiHindernis(S,p) : 'Ein Wechsel ist erst im Sommer möglich, und dann kostet er keine Ablöse mehr.';
  if(bis>zeitNr(S)) return `Über ihn habt ihr gerade erst gesprochen. In ${bis-zeitNr(S)===1?'einer Woche':`${bis-zeitNr(S)} Wochen`} kannst du wieder anfragen.`;
  if(anfragenOffen(S).length>=b.gleichzeitig) return `Du hast schon ${b.gleichzeitig} Anfragen laufen. Bring erst eine davon zu Ende.`;
  return '';
}
function anfragen(S, pid){
  const p = S.spieler.find(x=>x.id===pid), b = BALANCE.anfrage; if(!p || p.verein===S.eigen) return {ok:false, text:'Das geht nicht.'};
  if((S.markt||[]).some(e=>e.id===pid)) return {ok:true, text:''};
  const nein = anfrageHindernis(S, p); if(nein) return {ok:false, text:nein};
  const e = {id:pid, preis:aufHalbe(marktwert(p)*anfrageFaktor(S, p, spielerVon(S,p.verein))*zufall(1-b.streuung, 1+b.streuung)), versuche:0, anfrage:zeitNr(S), von:S.eigen};
  (S.markt = S.markt||[]).push(e);
  S.leihmarkt = (S.leihmarkt||[]).filter(x=>x.id!==pid); // wer verkauft werden soll, wird nicht verliehen
  const n = S.anfragen || (S.anfragen = {}); for(const k in n) if(n[k]<=zeitNr(S)) delete n[k];
  n[pid] = zeitNr(S)+b.sperre;
  verhandlungVon(S, e);
  return {ok:true, text:`${vereinVon(S,p.verein).name} will ${mioT(e.preis)}.`};
}
