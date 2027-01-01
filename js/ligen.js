// ================= Auf- und Abstieg, Wechsel der eigenen Liga, Trainerstellen (ohne Oberfläche) =================
// S.liga: Schlüssel der Liga, in der gespielt wird (GER, GE2, GE3, ENG, EN2 …), fehlt bei der ersten. Sie steht ausführlich in S.vereine, S.spieler und S.spiele, alle anderen liegen schlank in S.welt.ligen.
// Steigt der Manager ab oder auf, tauschen die Ligen ihre Form (ligenTausch): Die neue eigene wird ausgebaut, die alte verschlankt. Es gibt immer nur eine ausführliche Liga,
// deshalb bleiben mehrere Manager zusammen: Es zählt die beste Liga, die einer von ihnen erreicht, die anderen rettet das Lizenzverfahren.
// Ein Verein hat ausführlich eine Nummer mit v, schlank eine mit a (schlankId, vollId). vereinVon findet ihn auch unter der alten Nummer, etwa in Laufbahnen und früheren Tabellen.
const ligaKey = S => S.liga||'GER';
const ligaTeil = S => BALANCE.ligen[ligaKey(S)];
const ligaName = S => LAND[ligaKey(S)].name;
const starkMitte = k => (LAND[k].stark[0]+LAND[k].stark[1])/2; // Abstand zum Schnitt der ersten Liga
const betriebskosten = S => Math.round(BALANCE.betriebskosten*ligaTeil(S).betrieb/1000)*1000;
const schlankId = vid => { if(vid[0]!=='v') return vid; const n = +vid.slice(1); return 'a'+(n>2000 ? n-2000 : n+1000); };
const vollId = vid => { if(vid[0]!=='a') return vid; const n = +vid.slice(1); return 'v'+(n>1000 ? n-1000 : n+2000); };
const verzogen = (S, vid) => !S.welt || typeof vid!=='string' ? undefined : vid[0]==='v' ? auslandVerein(S, schlankId(vid)) : vid[0]==='a' ? S.vereine.find(v=>v.id===vollId(vid)) : undefined;
const pyramide = k => PYRAMIDEN.find(P=>P.includes(k)); // alle Ligen des Landes, von oben nach unten
const rangName = k => `${pyramide(k).indexOf(k)+1}. Liga`;
// Regelt ligenTausch den Auf- und Abstieg dieser Liga? Im Ausland nur, solange es dort eine zweite Liga gibt, sonst weltSaison
const imTausch = (S, k) => pyramide(k).every(x=>x===ligaKey(S) || !!ligaIn(S, x));
// Was ein Tabellenplatz am Saisonende bedeutet: 'auf', 'ab', 'po' (spielt um den Aufstieg), 'rel' (muss in die Relegation) oder ''
function platzFolge(liga, platz){
  const P = pyramide(liga), n = GROESSE[liga], unten = GRENZEN[liga], oben = GRENZEN[P[P.indexOf(liga)-1]];
  if(oben){ const po = oben.po || (oben.rel ? [3,3] : null); if(platz<=oben.auf) return 'auf'; if(po && platz>=po[0] && platz<=po[1]) return 'po'; }
  return platz>n-unten.ab ? 'ab' : platz===unten.rel || (unten.out||[]).includes(platz) ? 'rel' : '';
}
// Letzter Platz, auf dem man sicher drinbleibt
const sicherBis = liga => { let p = GROESSE[liga]; while(['ab','rel'].includes(platzFolge(liga, p))) p--; return p; };
// Nach der Saison, wenn auch Relegation und Playoffs entschieden sind
function folgeAmEnde(S, vid, platz){
  const k = ligaKey(S), w = platzFolge(k, platz); if(!['po','rel'].includes(w)) return w;
  const E = S.relErg||{}, P = pyramide(k), id = schlankId(vid), o = E[P[P.indexOf(k)-1]], u = E[k]; return o && o.hoch===id ? 'auf' : u && u.runter===id ? 'ab' : '';
}
// Länge der Saison setzen. Muss nach jedem Laden und jedem Wechsel der Liga laufen
function ligaMass(S){
  HINRUNDE = S.vereine.length-1; SPIELTAGE = 2*HINRUNDE;
  BALANCE.titel.ab = SPIELTAGE-8; kalenderMass(S);
}
// Reihenfolge einer Liga nach der Vorsaison. S.welt.vor = {schlanke Nummer: Liga ab 0 mal 100 plus Platz}, ohne Eintrag zählt das Ansehen
function rangliste(S, k){
  const l = k===ligaKey(S) ? S.vereine : (ligaIn(S, k)||{klubs:[]}).klubs, vor = (S.welt||{}).vor||{}, w = v => vor[schlankId(v.id)]||1000;
  return l.slice().sort((a,b)=>w(a)-w(b) || b.ansehen-a.ansehen);
}

const meisterVon = k => !k || k==='GER' ? 'Meister' : LAENDER.includes(k) ? `Meister ${LAND[k].in}` : `Meister der ${rangName(k)}`;
const saisonLiga = (S, saison) => saison===S.saison ? S.liga : (S.historie.find(h=>h.saison===saison)||{}).liga; // Liga, in der der aktive Manager eine Saison gespielt hat
const zielName = (S, platz) => { const k = ligaKey(S), unten = pyramide(k)[0]!==k; return platz===1 && unten ? 'Als Erster aufsteigen' : platz===3 && unten ? 'Um den Aufstieg mitspielen' : platz===sicherBis(k) ? 'Den Abstieg vermeiden' : ZIELNAME[platz] || (platz>=GROESSE[k]-1 ? 'Nicht Letzter werden' : `Mindestens Platz ${platz} erreichen`); };

function schlankerVerein(v, land){
  const x = {id:schlankId(v.id), name:v.name, kurz:v.kurz, land, plaetze:v.plaetze, niveau:v.niveau, ansehen:v.ansehen, konto:0, elf:[], stil:{formation:'4-4-2', ausrichtung:0}, b:[0,0,0,0,0,0]};
  if(v.trainer){ x.trainer = v.trainer; x.stil = v.stil; } // der Trainer zieht mit um, samt Lieblingstaktik
  auslandKasse(x); return x;
}
function vollerVerein(x){
  const v = {id:vollId(x.id), name:x.name, kurz:x.kurz, niveau:x.niveau, plaetze:x.plaetze, taktik:{ausrichtung:0}, ansehen:x.ansehen, konto:x.konto, elf:[]};
  if(x.trainer){ v.trainer = x.trainer; v.stil = x.stil; if(!v.stil.tk) stilWuerfeln(v); } else stilWuerfeln(v);
  return v;
}
// Wer aus der ausführlichen Liga in eine schlanke zieht, wird zur Zeile, außer ein Manager hat noch mit ihm zu tun. Den Rest räumt gaesteHeim auf
function kaderSchlank(S, vid, fest){
  const neu = schlankId(vid), zeilen = [];
  S.spieler = S.spieler.filter(p=>{ if(p.verein!==vid) return true; p.verein = neu; p.stamm = 0; p.bank = 0; p.vk = null; delete p.leihe; if(fest(p)) return true; if(!p.ende) zeilen.push(auslandSchlank(p)); return false; });
  return zeilen;
}
const ligenOrdnen = l => { const r = PYRAMIDEN.flat(); return l.sort((a,b)=>r.indexOf(a.land)-r.indexOf(b.land)); };
function ligaSetzen(S, k){ if(k==='GER') delete S.liga; else S.liga = k; }
// tabs: Reihenfolge der Vereine am Saisonende je Liga (mit den Nummern, die sie gerade haben). S.saison ist schon hochgezählt.
// Läuft für ein Land, P sind seine Ligen von oben nach unten. Spielt dort kein Manager, bleibt alles schlank.
// Liefert {auf:{Liga:[Namen]}, ab:{Liga:[Namen]}, ich:{Verein-ID: {was:'auf'|'ab'|'', gerettet}}}
function ligenTausch(S, tabs, P){
  if(!S.welt || P.some(k=>!tabs[k])) return null;
  const alt = P.includes(ligaKey(S)) ? ligaKey(S) : null, W = S.welt, L = k => W.ligen.find(x=>x.land===k), unten = P.at(-1), warte = (L(unten) || {warte:W.regional||[]}).warte;
  const verein = {}; if(alt) S.vereine.forEach(v=>{ verein[v.id] = v; }); P.forEach(k=>{ if(k!==alt) L(k).klubs.forEach(v=>{ verein[v.id] = v; }); });
  const tab = {}, vor = {}; P.forEach((k,i)=>{ tab[k] = tabs[k].map(id=>verein[id]); tab[k].forEach((v,j)=>{ vor[schlankId(v.id)] = i*100+j+1; }); });
  W.vor = {...W.vor, ...vor}; const E = relErgebnis(S, tab, P, warte); // wer über Relegation und Playoffs auf- und absteigt, js/relegation.js
  const regional = warte.slice().sort((a,b)=>b.niveau+zufall(0,4)-a.niveau-zufall(0,4)), neu = [];
  const ab = P.map(k=>[...tab[k].slice(-GRENZEN[k].ab), ...tab[k].filter(v=>E[k] && E[k].runter===schlankId(v.id))]);
  const auf = P.map((k,i)=>i ? [...tab[k].slice(0, GRENZEN[P[i-1]].auf), ...tab[k].filter(v=>E[P[i-1]] && E[P[i-1]].hoch===schlankId(v.id))] : []);
  // Aus der Klasse darunter kommen so viele, wie absteigen. Der Sieger einer Relegation ist sicher dabei
  const hoch = E[unten] && E[unten].hoch; regional.sort((a,b)=>(schlankId(b.id)===hoch)-(schlankId(a.id)===hoch)); neu.push(...regional.splice(0, ab.at(-1).length));
  const liste = {}; P.forEach((k,i)=>{ liste[k] = [tab[k].filter(v=>!ab[i].includes(v) && !auf[i].includes(v)), i ? ab[i-1] : [], P[i+1] ? auf[i+1] : neu]; }); liste.REG = [regional, ab.at(-1)];
  const ziel = new Map(); Object.entries(liste).forEach(([k,l])=>l.flat().forEach(v=>ziel.set(v, k)));
  // Alle Manager in eine Liga. Wer dafür weichen muss, ist der schlechteste Computerverein, der sonst drin geblieben wäre
  const ich = alt ? S.manager.map(m=>verein[m.verein]) : [], stufe = k => (i=>i<0 ? P.length : i)(P.indexOf(k)), beste = alt && P[Math.min(P.length-1, ...ich.map(v=>stufe(ziel.get(v))))], gerettet = new Set();
  ich.forEach(v=>{ const k = ziel.get(v); if(k===beste) return; const opfer = liste[beste][0].slice().reverse().find(x=>!ich.includes(x) && ziel.get(x)===beste); ziel.set(opfer, k); ziel.set(v, beste); gerettet.add(v.id); });
  // Niveau (Nachwuchs) wechselt mit der Liga: Aufsteiger übernehmen die Werte der Absteiger und umgekehrt. Vereine der Manager gehen den halben Weg
  [...P.slice(1).map((k,i)=>[P[i],k]), [unten,'REG']].forEach(([o,u])=>{ const runter = [], rauf = [];
    ziel.forEach((k,v)=>{ const da = tab[o].includes(v) ? o : (u==='REG' ? warte : tab[u]).includes(v) ? u : ''; if(da===o && k===u) runter.push(v); if(da===u && k===o) rauf.push(v); });
    const wert = l => l.map(v=>v.niveau).sort((a,b)=>b-a), wr = wert(rauf), wo = wert(runter), setze = (l, w, d) => l.sort((a,b)=>b.niveau-a.niveau).forEach((v,i)=>{ const x = w[i]===undefined ? v.niveau : w[i]; v.niveau = Math.round((ich.includes(v) ? (v.niveau+x)/2 : x)*10)/10; v.ansehen = Math.round(begrenzt(v.ansehen+d, BALANCE.ligen.ansehenMin, 100)); });
    setze(runter, wr, -BALANCE.ligen.ansehen); setze(rauf, wo, BALANCE.ligen.ansehen); });
  // Zeilen aller Spieler je Verein, dann neu verteilen
  const zeilen = new Map(), namen = l => l.map(v=>v.name), fest = mitManagern(S), wohin = new Map(ziel), bericht = {auf:{}, ab:{}, ich:{}};
  P.forEach((k,i)=>{ if(i) bericht.auf[k] = namen(tab[k].filter(v=>stufe(ziel.get(v))<i)); bericht.ab[k] = namen(tab[k].filter(v=>stufe(ziel.get(v))>i)); });
  if(alt) S.manager.forEach(m=>{ const s = stufe(ziel.get(verein[m.verein]))-P.indexOf(alt); bericht.ich[m.verein] = {was:s<0 ? 'auf' : s>0 ? 'ab' : '', gerettet:gerettet.has(m.verein), liga:beste}; });
  P.forEach(k=>{ if(k!==alt) L(k).sp.forEach(z=>{ const id = 'a'+z[AZ.v]; if(!zeilen.has(id)) zeilen.set(id, []); zeilen.get(id).push(z); }); });
  const vorher = {}; P.forEach(k=>{ vorher[k] = k===alt ? (W.archiv||{})[k]||[] : L(k).chronik; });
  const schlank = {REG:[]}, voll = [], sp = {}; P.forEach(k=>{ schlank[k] = []; sp[k] = []; });
  wohin.forEach((k,v)=>{
    if(k===beste){ if(v.id[0]==='v'){ voll.push(v); return; }
      const x = vollerVerein(v), nr = v.id; voll.push(x); let da = zeilen.get(nr);
      if(!da){ const T = {land:unten, sp:[]}; auslandKader(S, T, v, v.niveau+1, {}); da = T.sp; } // Neuling aus der Regionalliga
      S.spieler.forEach(p=>{ if(p.verein===nr) p.verein = x.id; }); da.forEach(z=>S.spieler.push(Object.assign(auslandVoll(z), {verein:x.id}))); return; }
    const x = v.id[0]==='v' ? schlankerVerein(v, k==='REG' ? unten : k) : v; x.land = k==='REG' ? unten : k; x.b = [0,0,0,0,0,0]; schlank[k].push(x);
    const da = v.id[0]==='v' ? kaderSchlank(S, v.id, fest) : zeilen.get(v.id); if(k==='REG') return;
    if(da) sp[k].push(...da); else auslandKader(S, {land:k, sp:sp[k]}, x, x.niveau+1, {}); });
  // Ligen neu zusammensetzen
  const gewechselt = beste!==alt; if(gewechselt) ligaSetzen(S, beste);
  if(alt){ S.vereine = voll; delete W.regional; }
  const neue = P.filter(k=>k!==beste).map(k=>({land:k, klubs:schlank[k], warte:k===unten ? schlank.REG : [], sp:sp[k], folge:[], t:0, letzt:[], chronik:vorher[k]||[]}));
  if(beste===unten) W.regional = schlank.REG;
  if(alt){ W.archiv = {...W.archiv, [beste]:vorher[beste]}; if(gewechselt) delete W.archiv[alt]; }
  W.ligen = ligenOrdnen([...neue, ...W.ligen.filter(x=>!P.includes(x.land))]);
  neue.forEach(x=>{ auslandAuffuellen(S, x, namenZahl(x)); kraftSetzen(x); auslandSaisonstart(x); });
  voll.forEach(v=>{ if(!v.elf.length) aufstellen(S, v, istMensch(S,v.id) ? v.formation||'4-4-2' : v.stil.formation, true); if(v.herkunft===undefined) v.herkunft = v.ansehen; });
  if(gewechselt){ delete S.niveauStufen; ansehenAnlegen(S);
    // Abstiegsklausel: In der tieferen Liga verdienen die Spieler der Manager weniger
    S.manager.forEach(m=>{ if(bericht.ich[m.verein].was==='ab') spielerVon(S, m.verein).forEach(p=>{ p.gehalt = Math.round(p.gehalt*(1-BALANCE.ligen.gehaltAb)/5000)*5000; }); }); }
  // Wer gerade entlassen ist, bekommt nur Angebote aus der Liga, die jetzt läuft
  S.manager.forEach(m=>{ const x = (feldVon(S, m.verein, 'vorstand')||{}).entlassen; if(!x) return; const da = x.vids.filter(id=>voll.some(v=>v.id===id)), frei = mischen(voll.filter(v=>!istMensch(S,v.id) && !da.includes(v.id)));
    while(da.length<3 && frei.length) da.push(frei.pop().id); x.vids = da; });
  return bericht;
}
// Spieler, mit denen ein Manager noch zu tun hat: Sie bleiben vollständig, auch wenn ihr Verein in einer schlanken Liga spielt
function mitManagern(S){
  const da = new Set([...(S.markt||[]), ...(S.leihmarkt||[])].filter(e=>e.anfrage || verhandlungen(S, e.id).some(v=>v.phase!=='aus')).map(e=>e.id)); alleVorvertraege(S).forEach(x=>da.add(x.pid));
  S.manager.forEach(m=>{ Object.entries(feldVon(S, m.verein, 'freigespraeche')||{}).forEach(([id,g])=>{ if(g.phase==='offen') da.add(id); }); });
  return p => da.has(p.id) || !!p.frei || !!p.leihe || !!p.nz || !!(p.wv && istMensch(S,p.wv.von)) || (p.hist||[]).some(h=>istMensch(S,h[1])) || !!hatTermin(S,p.id);
}
// Zeilen für den Bericht zum Saisonwechsel
function ligenBericht(S, vid, B){
  if(!B || !B.ich[vid]) return []; const x = B.ich[vid], k = ligaKey(S), v = vereinVon(S,vid), l = [];
  const satz = (a, t) => a && a.length ? l.push(`${t}: ${a.slice(0,-1).join(', ')}${a.length>1 ? ' und ' : ''}${a.at(-1)}.`) : 0;
  if(x.gerettet) l.push(`Lizenzverfahren: Ein Verein hat seine Unterlagen per Fax geschickt, das Gerät der Liga ist seit 2009 abgemeldet. ${v.name} rückt nach und spielt in der ${rangName(k)}.`);
  else if(x.was==='auf') l.push(`Aufgestiegen! ${v.name} spielt jetzt in der ${rangName(k)}. Fernsehgeld und Gegner wachsen, der Kader hoffentlich auch.`);
  else if(x.was==='ab') l.push(`${v.name} spielt jetzt in der ${rangName(k)}. In den Verträgen steht eine Abstiegsklausel: Alle Gehälter sinken um ${Math.round(BALANCE.ligen.gehaltAb*100)} %, das Fernsehgeld leider auch.`);
  pyramide(k).forEach(d=>{ satz(B.auf[d], `Aufsteiger aus der ${rangName(d)}`); satz(B.ab[d], `Absteiger aus der ${rangName(d)}`); });
  return l;
}
// Nach dem letzten Spieltag, für den aktiven Manager. Was Relegation und Playoffs bringen, meldet js/relegation.js
function ligaMeldung(S){
  if(!S.welt) return; const k = ligaKey(S), P = pyramide(k), i = P.indexOf(k), platz = platzVon(tabelle(S), S.eigen), was = platzFolge(k, platz); if(['auf','ab'].includes(was)) folgeMelden(S, was, `Platz ${platz}`);
}
function folgeMelden(S, was, grund, pk){
  const k = ligaKey(S), P = pyramide(k), i = P.indexOf(k), v = vereinVon(S,S.eigen);
  S.nachrichten.push({t:S.spieltag, typ:'liga', ...(pk ? {pk:1} : {}), text:was==='auf' ? `${grund}: ${v.name} steigt in die ${rangName(P[i-1])} auf! Busfahrer Lüdemann hupt seit einer Stunde, inzwischen im Takt.`
    : i===P.length-1 ? `${grund}, das heißt sportlich Abstieg aus der ${rangName(k)}. Der Verein klammert sich ans Lizenzverfahren.` : `${grund}: ${v.name} steigt in die ${rangName(P[i+1])} ab. In der Kabine hört man nur die Lüftung. Die Fans singen trotzdem.`});
}

// ----- Trainerstellen: Angebote anderer Vereine zu Saisonbeginn. S.jobs = {saison, vids} gehört dem Manager und gilt bis zum ersten Spieltag -----
// Zwischen zwei Saisons kann ein einzelner Manager in jede Liga wechseln, sonst und zu mehreren nur innerhalb der eigenen
const jobWeit = S => S.spieltag===1 && !amSpieltag(S) && S.manager.length===1 && !!S.welt;
function jobKandidaten(S, ziel, n){
  if(coachAn(S)) ziel += (coachRuf(S, S.eigen)-vereinVon(S,S.eigen).ansehen)*BALANCE.coach.ruf; // wer einen besseren Ruf hat als sein Verein, den wollen größere
  const b = BALANCE.jobs, alle = [...S.vereine.map(v=>[v, ligaKey(S)]), ...(jobWeit(S) ? S.welt.ligen.flatMap(L=>L.klubs.map(v=>[v, L.land])) : [])].filter(([v])=>!istMensch(S, v.id));
  const l = alle.map(([v,k])=>[Math.abs(v.ansehen-ziel)+zufall(0,b.streuung) - (coachAn(S) && coachPasst(S, vereinSucht(S, v.id)) ? BALANCE.coach.passt : 0), v.id, k]).sort((x,y)=>x[0]-y[0]), je = {}, raus = [];
  l.forEach(([,id,k])=>{ if(raus.length<n && (je[k]||0)<b.jeLiga){ je[k] = (je[k]||0)+1; raus.push(id); } });
  for(const [,id] of l) if(raus.length<n && !raus.includes(id)) raus.push(id); // zu mehreren kommen alle aus einer Liga
  return raus;
}
// Zu Beginn der Saison, S.vorstand.urteil ist die Wertung der letzten
function jobAngebote(S, wandel){
  delete S.jobs; const x = S.vorstand||{}, u = x.urteil; if(x.entlassen || !u || u.saison!==S.saison-1) return;
  const b = BALANCE.jobs, auf = !!(wandel && wandel.ich[S.eigen] && wandel.ich[S.eigen].was==='auf'), glanz = u.platz===1 || auf, gefragt = coachAn(S) && coachRuf(S, S.eigen)-vereinVon(S,S.eigen).ansehen>=BALANCE.coach.mehrAb, n = glanz ? b.zahl[2] : u.erfuellt ? b.zahl[gefragt ? 2 : 1] : gefragt || Math.random()<b.trotzdem ? b.zahl[0] : 0; if(!n) return;
  const vids = jobKandidaten(S, vereinVon(S,S.eigen).ansehen + (u.platz===1 ? b.meister : auf ? b.aufstieg : u.erfuellt ? b.erfuellt : b.verfehlt), n);
  S.jobs = {saison:S.saison, vids};
  S.nachrichten.push({t:1, typ:'job', text:`${n===1 ? 'Ein Verein hat' : `${n===2 ? 'Zwei' : 'Drei'} Vereine haben`} nach dir gefragt: ${vids.map(id=>vereinVon(S,id).name).join(', ')}. Bis zum ersten Spieltag kannst du zusagen. Frau Behrens tut so, als hätte sie nichts gehört.`});
}
const jobsOffen = S => S.jobs && S.jobs.saison===S.saison && S.spieltag===1 && !amSpieltag(S) ? S.jobs.vids.filter(id=>vereinVon(S,id) && !istMensch(S,id)) : [];
function jobAnnehmen(S, vid){
  if(!jobsOffen(S).includes(vid) || S.nachspiel) return 'Dieses Angebot gilt nicht mehr.';
  return vereinAntreten(S, vid);
}
// Der aktive Manager übernimmt einen Verein. Spielt der in einer schlanken Liga, wird sie zur ausführlichen
function vereinAntreten(S, vid){
  if(istAusland(vid)){ if(!jobWeit(S)) return 'Dieser Wechsel geht nur zwischen zwei Saisons.'; vid = ligaBetreten(S, vid); }
  return vereinUebernehmen(S, vid); // js/vorstand.js
}
// Zweite Liga eines Landes anlegen (aus den wartenden Vereinen und ZWEITE) oder auflösen
function zweiteAnlegen(S, land){
  const k = pyramide(land)[1], L = ligaIn(S, land), D = LAND[k], W = S.welt, n = GROESSE[k], basis = mittel(L.klubs.map(v=>v.k))-starkMitte(land); if(ligaIn(S, k)) return;
  const da = new Set(L.klubs.concat(L.warte).map(v=>v.name));
  ZWEITE[land].filter(([name])=>!da.has(name)).forEach(([name,kurz,plaetze])=>{ const v = {id:'a'+(++W.nr), name, kurz, land, plaetze, niveau:0, ansehen:0, konto:0, elf:[], stil:{formation:'4-4-2', ausrichtung:0}, b:[0,0,0,0,0,0]}; L.warte.push(v); });
  const alle = L.warte, N = {land:k, klubs:alle.slice(0,n), warte:alle.slice(n), sp:[], folge:[], t:0, letzt:[], chronik:(W.archiv||{})[k]||[]}, zahl = {}, [o,u] = D.stark, [ao,au] = D.ansehen; L.warte = [];
  alle.forEach((v,i)=>{ const rel = Math.min(1, i/(n-1)), tief = i>=n; v.land = k; v.niveau = Math.round((basis-3.2+o+(u-o)*rel-(tief ? 2 : 0))*10)/10; v.ansehen = Math.round(ao+(au-ao)*rel-(tief ? 4 : 0)); auslandKasse(v); if(!tief) auslandKader(S, N, v, v.niveau+gauss()*BALANCE.vereinStreuung, zahl); });
  kraftSetzen(N); auslandSaisonstart(N); W.ligen = ligenOrdnen([...W.ligen, N]);
}
function zweiteAufloesen(S, land){
  const k = pyramide(land)[1], N = ligaIn(S, k), L = ligaIn(S, land); if(!N || !L) return;
  N.klubs.concat(N.warte).forEach(v=>{ v.land = land; }); L.warte = [...L.warte, ...N.klubs, ...N.warte]; S.welt.ligen = S.welt.ligen.filter(x=>x!==N); if(N.chronik.length) S.welt.archiv = {...S.welt.archiv, [k]:N.chronik};
}
// Zwischen zwei Saisons: Die Liga von vid wird ausführlich, die bisherige schlank. Liefert die neue Nummer des Vereins
function ligaBetreten(S, vid){
  const W = S.welt, L = ligaVon(S, vid), neu = L.land, alt = ligaKey(S), A = pyramide(alt), N = pyramide(neu), id = vollId(vid);
  if(N!==DEUTSCH) zweiteAnlegen(S, neu);
  S.markt = []; S.leihmarkt = []; delete S.freigespraeche; S.manager[S.aktiv].verein = id;
  // Bisherige Liga verschlanken, auch den eigenen Verein: Ab jetzt führt ihn der Computer
  const G = {land:alt, klubs:[], warte:A.at(-1)===alt ? W.regional||[] : [], sp:[], folge:[], t:0, letzt:[], chronik:(W.archiv||{})[alt]||[]};
  S.vereine.forEach(v=>{ G.klubs.push(schlankerVerein(v, alt)); G.sp.push(...kaderSchlank(S, v.id, ()=>false)); });
  S.spieler = S.spieler.filter(p=>{ if(!istAusland(p.verein)) return true; const T = [G, ...W.ligen].find(x=>x.klubs.some(v=>v.id===p.verein)); if(T && !p.ende) T.sp.push(auslandSchlank(p)); return false; }); // Gäste gehen nach Hause
  // Neue Liga ausbauen
  S.vereine = L.klubs.map(vollerVerein); S.spieler.push(...L.sp.map(z=>Object.assign(auslandVoll(z), {verein:vollId('a'+z[AZ.v])})));
  if(N.at(-1)===neu) W.regional = L.warte; else delete W.regional;
  W.archiv = {...W.archiv, [neu]:L.chronik}; delete W.archiv[alt];
  W.ligen = ligenOrdnen([...W.ligen.filter(x=>x!==L), G]); auslandAuffuellen(S, G, namenZahl(G)); kraftSetzen(G); auslandSaisonstart(G); ligaSetzen(S, neu); ligaMass(S);
  if(A!==N && A!==DEUTSCH) zweiteAufloesen(S, A[0]);
  S.vereine.forEach(v=>{ aufstellen(S, v, v.stil.formation, true); }); delete S.niveauStufen; ansehenAnlegen(S);
  S.spiele = spielplan(S.vereine.map(v=>v.id)); delete S.abzug; delete S.rueck; delete S.rel; delete S.relErg; pokalNeu(S, 1);
  euroZeilen(S, id).forEach(text=>nachrichtAn(S, id, text, 'pokal'));
  return id;
}
