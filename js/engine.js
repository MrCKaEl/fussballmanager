// ================= Zufall und Hilfen =================
const zufall = (a,b) => a + Math.random()*(b-a);
const ganz = (a,b) => Math.floor(zufall(a,b+1));
const wahl = arr => arr[Math.floor(Math.random()*arr.length)];
const gewichtet = paare => { let r = Math.random()*paare.reduce((a,p)=>a+p[1],0); for(const p of paare){ r-=p[1]; if(r<=0) return p[0]; } return paare[0][0]; };
const gauss = () => { let u=0,v=0; while(!u)u=Math.random(); while(!v)v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
const begrenzt = (x,a,b) => Math.max(a,Math.min(b,x));
function poisson(l){ const L=Math.exp(-l); let k=0,p=1; do{k++;p*=Math.random();}while(p>L); return k-1; }

// ================= ENGINE START =================
function gehaltFuer(st){ return Math.round(BALANCE.gehaltBasis*Math.pow(st/60,BALANCE.gehaltExponent)/5000)*5000; }

// Persönliche Eigenschaften eines Spielers würfeln (auch für alte Spielstände)
// S: Spielstand, wenn der Spieler auch einen Namen bekommen soll
function profilErgaenzen(p, S){
  if(p.nat===undefined) p.nat = gewichtet(S && S.liga && S.liga[0]!=='G' ? LAND[S.liga].mix : Object.entries(NATIONEN).map(([k,v])=>[k,v[2]])); // Wer im Ausland arbeitet, findet dort andere Talente
  const sprache = NATIONEN[p.nat][1];
  if(S) namenVergeben(S, p);
  if(p.deutsch===undefined) p.deutsch = sprache==='de' || Math.random()<0.45;
  if(p.charakter===undefined) p.charakter = gewichtet(Object.entries(CHARAKTER).map(([k,v])=>[k,v[0]]));
  if(p.fuss===undefined) p.fuss = gewichtet(FUSS);
  if(p.talent===undefined) p.talent = gewichtet([[1,15],[2,30],[3,30],[4,18],[5,7]]);
  if(p.potenzial===undefined) p.potenzial = Math.min(95, Math.round(p.staerke + Math.max(0,27-p.alter)*p.talent*0.6 + ganz(0,3)));
  if(p.sf===undefined){ p.sf = {}; const pass = Object.keys(SF).filter(k=>SF[k][1].includes(GRUPPE[p.pos]));
    if(pass.length && Math.random() < 0.25 + Math.max(0,p.staerke-65)*0.015) p.sf[wahl(pass)] = Math.random() < 0.2 + Math.max(0,p.staerke-70)*0.02 ? 2 : 1; }
  for(const [k,w] of [['form',ganz(-1,1)],['moral',0],['frische',100],['stamm',0],['bank',0],['einsaetze',0],['einsaetzeHalb',0]]) if(typeof p[k]!=='number') p[k]=w;
  if(!p.np && POSITION[p.pos]) nebenWuerfeln(p);
  return p;
}
// Nebenpositionen: höchstens zwei verwandte Positionen
function nebenWuerfeln(p){
  p.np = [];
  const [c1, c2] = BALANCE.nebenChance, kand = VERWANDT.nah.map(x=>x.split('-')).filter(x=>x.includes(p.pos)).map(([a,b])=>a===p.pos?b:a);
  if(!kand.length || Math.random()>=c1) return;
  p.np.push(kand.splice(Math.floor(Math.random()*kand.length),1)[0]);
  if(Math.random() < c2/c1) p.np.push(wahl(kand));
}
// ----- Vertragslaufzeiten nach Alter -----
// p.vertragBis ist die letzte Saison des Vertrags (2026 = 2026/27), er endet also am 30. Juni des Jahres darauf (vertragJahr)
const vertragJahr = saison => saison+1;
const jahreText = n => `${n} ${n===1?'Jahr':'Jahre'}`;
const laufzeitStufe = p => { const a = p.alter - (p.pos==='TW' ? BALANCE.vertrag.torwart : 0); return BALANCE.vertrag.alter.find(x=>a<=x.bis); };
// Wunsch des Spielers in Jahren: fest aus Spieler und Alter, damit er bei jedem Nachfragen gleich bleibt
function laufzeitWunsch(p){
  const w = Object.entries(laufzeitStufe(p).wunsch), summe = w.reduce((a,x)=>a+x[1],0);
  let h = Math.imul(+p.id.slice(1)+1, 2654435761) ^ Math.imul(p.alter, 668265263); h = Math.imul(h ^ (h>>>15), 2246822519);
  let r = ((h ^ (h>>>13))>>>0)/4294967296*summe;
  for(const [j,g] of w){ r -= g; if(r<0) return +j; }
  return +w[w.length-1][0];
}
// Beim Verlängern will niemand weniger, als er schon hat
const verlaengerungWunsch = (S, p) => Math.max(laufzeitWunsch(p), Math.min(5, p.vertragBis-S.saison));
// Abzug, wenn die Laufzeit nicht passt. Ältere nehmen einen längeren Vertrag gern
function laufzeitAbzug(p, jahre, wunsch){
  const b = BALANCE.vertrag;
  return jahre<wunsch ? (wunsch-jahre)*b.kurz : p.alter>=b.sicherheitAb ? 0 : (jahre-wunsch)*b.lang;
}
// Letzte Saison eines neuen Vertrags: Bis zum Ende des Sommerfensters zählt die laufende Saison als erstes Jahr, danach erst die nächste
const vertragEnde = (S, jahre) => S.saison + jahre - (S.spieltag<=BALANCE.transferFenster[0][1] ? 1 : 0);
const computerJahre = p => ganz(...laufzeitStufe(p).computer);
function neuerSpieler(S, pos, niv, alter, verein){
  const st = Math.round(begrenzt(niv + gauss()*BALANCE.spielerStreuung - (alter<21?4:0), 30, 95));
  S.naechsteId = S.naechsteId||1;
  const p = {id:'p'+(S.naechsteId++), alter, pos, staerke:st, verein, gehalt:gehaltFuer(st), vertragBis:S.saison};
  p.vertragBis += ganz(0, laufzeitStufe(p).computer[1]-1); // die Verträge sind unterschiedlich weit
  if(pos[0]==='L') p.fuss = gewichtet([['links',75],['rechts',15],['beidfüßig',10]]);
  if(pos[0]==='R') p.fuss = gewichtet([['rechts',88],['links',4],['beidfüßig',8]]);
  return profilErgaenzen(p, S);
}
function stilWuerfeln(v){ v.stil = {formation:gewichtet(STIL_FORMATION), ausrichtung: v.niveau>=72 ? ganz(0,1) : v.niveau<=62 ? ganz(-1,0) : ganz(-1,1)}; tkWuerfeln(v); }
function tkWuerfeln(v){
  const stark = v.niveau>=70, schwach = v.niveau<=63;
  v.stil.tk = {sw: gewichtet([['normal',30],['kurzpass',stark?35:12],['fluegel',22],['konter',schwach?35:14]]),
    pr: gewichtet([['-1',schwach?30:12],['0',50],['1',stark?35:18]])|0, af: Math.random()<0.3?1:0, ei: Math.random()<0.15?1:0, md:null};
}

// ================= Manager: mehrere Menschen an einem Gerät =================
// Alles, was einem Manager gehört, liegt für den gerade aktiven direkt in S (S.eigen, S.sponsor, S.nachrichten …).
// Bei allen anderen liegt es in S.manager[i].daten. So rechnet jede Funktion einfach mit S, egal wie viele mitspielen.
const MANAGER_FELDER = ['eigen','stufe','training','tw','stab','woche','gespraeche','nachrichten','buchungen','bericht','ticketpreis','angebote','sponsor','sponsorWahl','kredite','vorvertraege','historie','hinweis','termine','leihversuche','leihangebote','merkliste','anfragen','freigespraeche','wechselwahl','handraten','vorb','zuschlag','plan','betreut','winter','sommer','notizen','vorstand','presse','vorfall','privat','beob','jobs','akte','kabine','praemien','mplan','mplaene',
  'coach','nt','ntRuft','ntNein'];
const mehrere = S => S.manager.length>1;
const managerIdx = (S, vid) => S.manager.findIndex(m=>m.verein===vid);
const istMensch = (S, vid) => managerIdx(S, vid)>=0;
const managerName = (S, i) => S.manager[i].name || `Manager ${i+1}`;
// Ein Feld des Managers, der den Verein führt
function feldVon(S, vid, k){ const i = managerIdx(S, vid); return i<0 ? undefined : i===S.aktiv ? S[k] : S.manager[i].daten[k]; }
// typ (optional) bestimmt Symbol und Ziel beim Antippen, siehe MELDUNG in js/ui-buero.js
const nachrichtAn = (S, vid, text, typ) => { const n = feldVon(S, vid, 'nachrichten'); if(n) n.push({t:S.spieltag, text, typ, ...(pokalDran(S) ? {pk:1} : {})}); }; // pk: gehört zum Pokalspiel dieser Woche
// Neu ist eine Meldung, bis jemand sie abhakt (alt). Von selbst alt wird sie mit der nächsten Trainingswoche oder dem nächsten Spiel, aber nur,
// wenn sie einen Spieltag lang gewartet hat oder schon im Büro auf dem Bildschirm war (da, gesetzt in js/ui-buero.js) oder im Tagesablauf der gelaufenen Woche stand (tag).
const meldungNeu = (S, n) => !n.alt;
const meldungenAblegen = (S, alle) => S.nachrichten.forEach(n=>{ if(alle || n.da || n.t<S.spieltag-1) n.alt = 1; });
function aktivieren(S, j){
  if(j===S.aktiv) return;
  const d = {vhs:{}}, neu = S.manager[j];
  MANAGER_FELDER.forEach(k=>{ if(S[k]!==undefined) d[k] = S[k]; delete S[k]; });
  (S.markt||[]).forEach(e=>{ if(e.vh){ d.vhs[e.id] = e.vh; delete e.vh; } }); // Der Markt ist gemeinsam, Verhandlungen sind es nicht
  S.manager[S.aktiv].daten = d;
  MANAGER_FELDER.forEach(k=>{ if(neu.daten[k]!==undefined) S[k] = neu.daten[k]; });
  (S.markt||[]).forEach(e=>{ if(neu.daten.vhs[e.id]) e.vh = neu.daten.vhs[e.id]; });
  delete neu.daten; S.aktiv = j;
}
function mitManager(S, j, f){ const alt = S.aktiv; aktivieren(S, j); try{ return f(); } finally { aktivieren(S, alt); } }
const jederManager = (S, f) => S.manager.forEach((m,i)=> mitManager(S, i, ()=>f(m,i)));
const verhandlungen = (S, id) => S.manager.map((m,i)=> i===S.aktiv ? ((S.markt||[]).find(e=>e.id===id)||{}).vh : m.daten.vhs[id]).filter(Boolean);
const alleVorvertraege = S => S.manager.flatMap((m,i)=> (i===S.aktiv ? S.vorvertraege : m.daten.vorvertraege)||[]);
const managerDaten = (S, vid, stufe) => ({eigen:vid, stufe, ticketpreis:fairerPreis(vereinVon(S, vid)), angebote:[], nachrichten:[], buchungen:[], historie:[], bericht:null, vhs:{}});
// Jemand steigt in ein laufendes Spiel ein und übernimmt einen Verein vom Computer
function managerHinzu(S, vid, name, stufe){
  if(amSpieltag(S) || S.nachspiel) return 'Einsteigen geht nur zwischen den Spieltagen.';
  if(S.manager.length>=BALANCE.managerMax) return `Höchstens ${BALANCE.managerMax} Manager.`;
  const v = vereinVon(S, vid); if(!v || istMensch(S, vid)) return 'Dieser Verein ist schon vergeben.';
  S.manager.push({name, verein:vid, daten:managerDaten(S, vid, stufe)});
  v.konto = Math.max(v.konto, BALANCE.startkapitalMin); delete v.jugend; trainerWeg(S, v);
  aufstellen(S, v, v.stil.formation, true);
  jederManager(S, ()=>{ S.angebote = (S.angebote||[]).filter(a=>a.vid!==vid); });
  mitManager(S, S.manager.length-1, ()=>sponsorAngebote(S));
  marktAuffrischen(S);
  return '';
}
// Ein anderer Manager hört auf, der Computer übernimmt seinen Verein
function managerWeg(S, i){
  if(amSpieltag(S) || S.nachspiel) return 'Das geht nur zwischen den Spieltagen.';
  if(i===S.aktiv || !S.manager[i]) return 'Wer gerade dran ist, kann nicht aussteigen.';
  spielerVon(S, S.manager[i].verein).forEach(p=>{ p.vk = null; p.versprechen = null; });
  delete vereinVon(S, S.manager[i].verein).jugend; // Computervereine führen keine Jugend
  S.manager.splice(i,1); if(S.aktiv>i) S.aktiv--;
  return '';
}
// ----- Ablauf reihum: erst alle Büros, dann die Spiele rückwärts. Wer zuletzt im Büro war, spielt zuerst, und wer zuletzt spielt,
// beginnt die nächste Woche. So wird das Gerät möglichst selten weitergereicht. Wer anfängt, wechselt jede Halbserie. -----
const amSpieltag = S => !!S.live || (S.schlange||[]).length>0;
function reihenfolge(S){ const n = S.manager.length, a = ((S.saison-SAISONSTART+n*100)*2 + (S.spieltag>HINRUNDE?1:0)) % n; return S.manager.map((_,i)=>(a+i)%n); }
const tagNr = S => { const C = dranIn(S); return S.saison*100+S.spieltag+(!C ? 0 : istEuro(C.w) ? 0.51+EUROS.indexOf(C.w)/100 : C.w ? 0.6+pyramide(C.f).indexOf(C.f)/10+C.runde/100 : 0.5); };
const imEinsatz = (S, i) => !pokalDran(S) || !!spielVon(S, S.manager[i].verein); // Ist der Pokal dran, sind nur Manager an der Reihe, die noch dabei sind
const naechsterImBuero = S => reihenfolge(S).find(i=>i!==S.aktiv && S.manager[i].fertig!==tagNr(S) && imEinsatz(S,i));
const ersterImBuero = S => reihenfolge(S).find(i=>imEinsatz(S,i));
const spielZu = (S, x) => (x.pk ? S[x.w||'pokal'].spiele : S.spiele)[x.i]; // x: Eintrag aus S.schlange oder S.live
const managerImSpiel = (S, sp) => [sp.h, sp.g].map(id=>managerIdx(S,id)).filter(i=>i>=0);
const duellLive = S => !!S.live && managerImSpiel(S, liveSpiel(S)).length>1;
function uebergeben(S, j){ if(j!==S.aktiv){ aktivieren(S, j); S.uebergabe = true; } }
// Der aktive Manager ist im Büro fertig. ohne: sein Spiel läuft ohne Liveticker
function zugBeenden(S, ohne){
  const m = S.manager[S.aktiv]; m.fertig = tagNr(S); m.ohne = !!ohne;
  const j = naechsterImBuero(S);
  if(j!==undefined){ uebergeben(S, j); return 'weiter'; }
  if(S.spieltag>SPIELTAGE && !pokalDran(S)){ neueSaison(S); uebergeben(S, reihenfolge(S)[0]); return 'saison'; }
  spieltagStarten(S); return 'spiel';
}
function naechstesLive(S){
  const x = S.schlange.shift(), wer = managerImSpiel(S, spielZu(S,x));
  S.live = {i:x.i, L:x.L, ...(x.pk ? {pk:1} : {}), ...(x.w ? {w:x.w} : {})};
  if(!wer.includes(S.aktiv)) uebergeben(S, wer[0]);
  if(wer.length>1) S.uebergabe = true; // direktes Duell: beide ans Gerät
}
// Nach dem Spielbericht: nächstes Spiel oder nächste Woche
function weitergeben(S){ S.nachspiel = false; if((S.schlange||[]).length) naechstesLive(S); else uebergeben(S, ersterImBuero(S)); }

// wer: Index des Vereins oder Liste [{name, idx, stufe}] für mehrere Manager. D: Datensatz (js/datensatz.js), sonst die erfundene Welt
function neuesSpiel(wer, D){
  const leute = Array.isArray(wer) ? wer : [{name:'', idx:wer, stufe:'leicht'}];
  const S = {format:FORMAT, saison:SAISONSTART, spieltag:1, vereine:[], spieler:[], spiele:[], letzterSpieltag:null, naechsteId:1, live:null, schlange:[], namen:1, preisBasis:2, sfSchwelle:BALANCE.spezial.schwelle};
  if(D){ S.ds = dsKern(D); S.saison = D.saison; } dsWelt(S.ds);
  const nmin = Math.min(...VEREINE.map(v=>v[2])), nmax = Math.max(...VEREINE.map(v=>v[2]));
  VEREINE.forEach(([name,kurz,niveau,plaetze],i)=>{
    const niv = niveau + gauss()*BALANCE.vereinStreuung, rel = D ? 1-i/(VEREINE.length-1) : (niveau-nmin)/(nmax-nmin); // Datensätze sind nach Ansehen sortiert
    const v = {id:'v'+(i+1), name, kurz, niveau, plaetze, taktik:{ausrichtung:0},
      ansehen:Math.round(40+rel*50), konto:Math.round((BALANCE.startkapitalMin+rel*(BALANCE.startkapitalMax-BALANCE.startkapitalMin))/50000)*50000, elf:[]};
    stilWuerfeln(v);
    S.vereine.push(v);
    if(D){ S.ds.weg.push(kurz); dsStartKader(D.ligen.GER[i][4]).forEach(z=>S.spieler.push(dsSpieler(S, z, v.id))); return; }
    const plan = BALANCE.kaderPlan;
    for(const pos in plan) for(let k=0;k<plan[pos];k++) S.spieler.push(neuerSpieler(S, pos, niv, ganz(18,34), v.id));
  });
  S.manager = leute.map(x=>{ const vid = S.vereine[x.idx].id; return {name:x.name, verein:vid, daten:managerDaten(S, vid, x.stufe)}; });
  S.aktiv = 0; const ich = S.manager[0]; delete ich.daten.vhs; Object.assign(S, ich.daten); delete ich.daten;
  S.vereine.forEach(v=> aufstellen(S, v, istMensch(S,v.id)?'4-4-2':v.stil.formation, true));
  const m = spielerMap(S); // wer in der Startelf steht, kennt seine Nebenleute schon
  S.vereine.forEach(v=> v.elf.forEach(id=> m[id].stamm = ganz(4,8)));
  S.spiele = spielplan(S.vereine.map(v=>v.id));
  S.kal = 1; ligaMass(S); trainerDazu(S); weltNeu(S); coachDazu(S); schirisErzeugen(S); pokalNeu(S, 1); freieVorab(S); marktAuffrischen(S); jederManager(S, ()=>{ sponsorAngebote(S); euroZeilen(S, S.eigen).forEach(text=>S.nachrichten.push({t:1, text, typ:'pokal'})); });
  return S;
}

// Alte Spielstände um die neuen Felder ergänzen
function migrieren(S){
  if(S.mini){ migrieren(S.eltern); S.vereine.forEach(v=>ntNation(v.nat)); return S; } // mitten in einem Länderspiel gespeichert, js/nationaltrainer.js
  dsWelt(S.ds);
  if(!S.kal){ S.kal = 1; S.kalAlt = S.saison; } // begonnen vor dem Kalender mit Länderspielpausen, js/kalender.js
  ligaMass(S);
  sfSchwelleRichten(S);
  if(S.format>=FORMAT) winterLiga(S); // Stände, die beim Update schon vor dem 18. Spieltag waren
  if(S.format>=10) freieWelle(S); // Spielstände, die beim Update schon im Winterfenster oder in der Rückrunde waren
  if(S.format>=FORMAT){ bankRichten(S); preisRichten(S); gelbRotRichten(S); sperrenRichten(S); auslandDazu(S); trainerDazu(S); kaderNachholen(S); kalUmstellen(S); return S; }
  if(S.format<10){ S.manager = [{name:'', verein:S.eigen}]; S.aktiv = 0; S.schlange = []; } // Format 10: Einzelspieler ist ein Spiel mit einem Manager
  if(S.format<9) vorFormat9(S);
  if(S.format<11) weltNeu(S), pokalNeu(S, S.spieltag+1); // Format 11: Pokal, bei laufender Saison mit zusammengerückten Terminen
  S.format = FORMAT; preisRichten(S); sperrenRichten(S); auslandDazu(S); trainerDazu(S);
  return S;
}
// Bis zum 30.12.2026 lag der faire Eintritt bei 14 € + 0,1 je Punkt Ansehen. Jetzt gelten echte Größenordnungen: eigene Preise ziehen im gleichen Verhältnis mit
function preisRichten(S){
  if(S.preisBasis===2) return; S.preisBasis = 2;
  S.manager.forEach((mg,i)=>{ const v = vereinVon(S, mg.verein), d = i===S.aktiv ? S : mg.daten; if(!v || !d) return;
    const f = fairerPreis(v)/Math.round(14+v.ansehen*0.1), alt = d.ticketpreis||BALANCE.ticketpreis; d.ticketpreis = Math.round(alt*f);
    ['pokal','cl','el','ec','rel'].forEach(w=>((S[w]||{}).spiele||[]).forEach(sp=>{ if(sp.h===v.id && sp.preis && sp.th===null) sp.preis = Math.round(sp.preis*f); }));
    nachrichtAn(S, v.id, `Frau Behrens hat bei der Konkurrenz angerufen: Eure Karten waren viel zu billig. Die Einzelkarte kostet jetzt ${d.ticketpreis} € statt ${alt} €, fair fänden die Fans ${fairerPreis(v)} €. Dafür zahlt ihr je Zuschauer für Ordner, Nahverkehr und Reinigung.`, 'geld'); });
}
// Fortschritt im Spezialtraining bleibt prozentual gleich, wenn eine Stufe seit dem Speichern mehr oder weniger Training kostet. Bis zum 28.12.2026 waren es 12 Punkte
function sfSchwelleRichten(S){
  const f = BALANCE.spezial.schwelle/(S.sfSchwelle||12); S.sfSchwelle = BALANCE.spezial.schwelle;
  if(f!==1) (S.spieler||[]).forEach(p=>{ for(const k in p.sfp||{}) p.sfp[k] *= f; });
}
// Bis zum 27.12.2026 zählte bei Gelb-Rot auch die erste Gelbe. War es die fünfte, kam eine Gelbsperre dazu: laufende Sperren berichtigen
function gelbRotRichten(S){
  S.manager.forEach(mg=>{ const ns = feldVon(S, mg.verein, 'nachrichten')||[];
    spielerVon(S, mg.verein).filter(p=>p.sperre>0 && p.gelb>0 && p.gelb%BALANCE.gelbSperre===0).forEach(p=>{
      const nm = `${p.vorname} ${p.name}`, sperren = ns.filter(n=>n.typ==='gesperrt' && n.text.startsWith(nm+' ')), [gelb, rot] = sperren.slice(-2);
      if(!rot || gelb.t!==rot.t || gelb.pk || rot.pk || !gelb.text.startsWith(`${nm} sieht seine ${p.gelb}. Gelbe`) || !rot.text.startsWith(`${nm} ist nach Gelb-Rot`)) return;
      ns.splice(ns.indexOf(gelb), 1); p.gelb--; p.sperre--;
      nachrichtAn(S, mg.verein, `Das Sportgericht hat nachgezählt: Bei Gelb-Rot kommt keine Gelbsperre dazu. ${nm} ${p.sperre ? `fehlt nur noch ${p.sperre===1?'ein Spiel':p.sperre+' Spiele'}` : 'darf ab sofort wieder spielen'}.`, 'plus'); }); });
}
function vorFormat9(S){
  S.spieler.forEach(p=> profilErgaenzen(p));
  S.vereine.forEach(v=>{ v.taktik = v.taktik||{ausrichtung:0}; v.niveau = v.niveau||65; if(!v.stil) stilWuerfeln(v); if(!v.stil.tk) tkWuerfeln(v); });
  S.stufe = S.stufe || 'mittel';
  if(!S.ticketpreis) S.ticketpreis = BALANCE.ticketpreis;
  if(!S.schiris) schirisErzeugen(S);
  positionenVergeben(S);
  if(S.live && S.live.L){ S.live.L.gelb = S.live.L.gelb||{}; S.live.L.karten = S.live.L.karten||[]; }
  S.angebote = S.angebote||[];
  if(!S.markt) marktAuffrischen(S);
  if(S.sponsor===undefined) sponsorAngebote(S);
  S.naechsteId = S.naechsteId || Math.max(...S.spieler.map(p=>+p.id.slice(1)))+1;
  if(S.format<2) S.bericht = null;
  if(S.bericht && S.bericht.liste) S.bericht.gezeigt = S.bericht.liste.length;
  S.nachrichten = S.nachrichten||[];
  if(S.live && S.live.L && S.live.L.min===undefined){ const L = S.live.L; L.min = (L.k||0)*15; L.rolle = [{},{}]; delete L.k; }
  if(S.live && S.live.L && !S.live.L.tk){ const L = S.live.L, sp = S.spiele[S.live.i];
    L.tk = [sp.h,sp.g].map(id=>{ const v = vereinVon(S,id); return tkVon(id===S.eigen ? taktikVon(v) : v.stil.tk); });
    L.st = L.st || {bb:[L.min/2, L.min/2], sch:[0,0]}; }
}
// Umstellung auf genaue Positionen (Format 9): Wer in der Elf steht, bekommt genau den Platz, den seine Formation braucht.
// Die Bank wird gleichmäßig verteilt, Linksfüßer nach links, Rechtsfüßer nach rechts. Name, Stärke, Vertrag und alles andere bleiben.
function positionenVergeben(S){
  const m = spielerMap(S), L = S.live && S.live.L, sp = L && S.spiele[S.live.i];
  if(L && !L.rolle) L.rolle = [{},{}];
  S.vereine.forEach(v=>{
    const seite = !sp ? -1 : sp.h===v.id ? 0 : sp.g===v.id ? 1 : -1, eigen = v.id===S.eigen;
    const liga = formationNahe(v.elf.map(id=>m[id]).filter(Boolean).map(p=>p.pos)), im = (ids) => ids.map(id=>m[id]).filter(p=>p && p.verein===v.id);
    const elf = im(v.elf), alt = seite>=0 ? L.rolle[seite] : {};
    v.formation = eigen ? liga : v.stil.formation;
    const liveForm = seite>=0 ? formationNahe(im(L.elf[seite]).map(p=>alt[p.id]||p.pos)) : null, plaetze = FORMATIONEN[v.formation];
    const kader = spielerVon(S, v.id), bank = kader.filter(p=>!elf.includes(p));
    for(const [g, soll] of [['AB',{IV:0.44, LV:0.28, RV:0.28}], ['MF',{DM:0.28, OM:0.24, LM:0.24, RM:0.24}]]){
      const inElf = elf.filter(p=>p.pos===g), aufBank = bank.filter(p=>p.pos===g), frei = plaetze.filter(r=>GRUPPE[r]===g), hat = {};
      const naechste = () => { const k = Object.keys(soll).sort((a,b)=>(hat[a]||0)/soll[a]-(hat[b]||0)/soll[b])[0]; hat[k] = (hat[k]||0)+1; return k; };
      const wunschElf = inElf.map(()=>{ const r = frei.shift(); if(r){ hat[r] = (hat[r]||0)+1; return r; } return naechste(); });
      nachFuss(inElf, wunschElf); nachFuss(aufBank, aufBank.map(naechste));
    }
    // Außenstürmer der alten Dreierreihe haben die Außenbahn als Nebenposition
    if(plaetze.includes('LA')){ const st = elf.filter(p=>p.pos==='ST').sort((a,b)=>(a.fuss==='links'?0:1)-(b.fuss==='links'?0:1)); if(st.length>=3){ st[0].np = ['LM']; st[st.length-1].np = ['RM']; } }
    kader.forEach(p=>{ if(!p.np) nebenWuerfeln(p); });
    v.rolle = {};
    if(seite>=0) L.rolle[seite] = zuordnen(im(L.elf[seite]), FORMATIONEN[liveForm]);
  });
  S.hinweis = 'Neu: genaue Positionen. Aus Abwehr und Mittelfeld wurden Links-, Innen- und Rechtsverteidiger, defensives, linkes, rechtes und offensives Mittelfeld. Deine Elf ist geblieben und passend eingeteilt, die Bank ist verteilt. Schau einmal in die Aufstellung.';
}
// Formation, die den Positionsgruppen am nächsten kommt
function formationNahe(ps){
  const z = {AB:0, MF:0, ST:0}; ps.forEach(r=>{ if(GRUPPE[r]!=='TW') z[GRUPPE[r]]++; });
  const abstand = f => { const [a,b,c] = f.split('-').map(Number); return Math.abs(a-z.AB)+Math.abs(b-z.MF)+Math.abs(c-z.ST); };
  return Object.keys(FORMATIONEN).sort((x,y)=>abstand(x)-abstand(y))[0];
}
function nachFuss(ps, wunsch){
  const rest = ps.slice(), nimm = fuss => { const i = Math.max(0, fuss.map(f=>rest.findIndex(p=>p.fuss===f)).find(i=>i>=0) ?? 0); return rest.splice(i,1)[0]; };
  const seite = r => r[0]==='L' ? 0 : r[0]==='R' ? 1 : 2;
  wunsch.slice().sort((a,b)=>seite(a)-seite(b)).forEach(r=>{ nimm(r[0]==='L' ? ['links','beidfüßig'] : r[0]==='R' ? ['rechts','beidfüßig'] : []).pos = r; });
}

// Termine bis zum 31.12.2026, nur noch für Saisons, die damit begonnen haben (js/kalender.js): 17 Samstage am Stück ab Mitte August, Rückrunde ab Mitte Januar.
// Größere Ligen brauchten englische Wochen: Dann liegt vor manchem Samstag noch ein Spieltag am Mittwoch
const doppelt = (n, w) => Math.floor((w+1)*(n-17)/17)-Math.floor(w*(n-17)/17); // 1: In Woche w (ab 0) wird zweimal gespielt, n Spieltage je Halbserie
function datumAlt(S, t){
  const n = HINRUNDE, rueck = t>n, s = rueck ? samstagAb(S.saison+1,0,15) : samstagAb(S.saison,7,10); let k = (rueck ? t-n : t)-1, w = 0, mitte = 0;
  if(n===17) w = k; else while(k>0){ if(doppelt(n, w) && !mitte) mitte = 1; else { w++; mitte = 0; } k--; }
  s.setUTCDate(s.getUTCDate() + w*7 - (n>17 && doppelt(n, w) && !mitte ? 3 : 0)); return s; }
// Rundenturnier nach der Kreismethode, Rückrunde gespiegelt
function spielplan(ids){
  ids = ids.slice().sort(()=>Math.random()-0.5);
  const n = ids.length, runden = [], t = ids.slice(1), fest = ids[0];
  for(let r=0;r<n-1;r++){
    const rot = t.slice(r).concat(t.slice(0,r)), erst = [fest, ...rot], paare = [];
    for(let i=0;i<n/2;i++){
      let h = erst[i], g = erst[n-1-i];
      if(i===0 ? r%2===1 : i%2===1) [h,g]=[g,h];
      paare.push([h,g]);
    }
    runden.push(paare);
  }
  const spiele = [];
  runden.forEach((p,r)=> p.forEach(([h,g])=>{ spiele.push({t:r+1,h,g,th:null,tg:null}); spiele.push({t:r+n,h:g,g:h,th:null,tg:null}); }));
  return spiele.sort((a,b)=>a.t-b.t);
}

const spielerVon = (S,vid) => (vid[0]==='k' ? pokalSpieler(S) : S.spieler).filter(p=>p.verein===vid);
const spielerMap = S => { const m={}; S.spieler.forEach(p=>m[p.id]=p); pokalSpieler(S).forEach(p=>m[p.id]=p); return m; };
const vereinVon = (S,vid) => S.vereine.find(v=>v.id===vid) || pokalKlub(S,vid) || auslandVerein(S,vid) || verzogen(S,vid);
const taktikVon = v => (v.taktik = v.taktik || {ausrichtung:0});

// Spielstärke heute: Grundstärke plus Form und Moral, gebremst durch fehlende Frische
function heute(p){
  const b = BALANCE;
  return (p.staerke + p.form*b.formWert + p.moral*b.moralWert + (p.fuss==='beidfüßig'?b.beidfuessig:0)) * (1 - b.frischeWirkung*(1-p.frische/100));
}
const spricht = p => { const s = NATIONEN[p.nat][1]; return p.deutsch && s!=='de' ? [s,'de'] : [s]; };

// Eingespieltheit eines Mannschaftsteils: gemeinsame Einsätze, Charaktere, Verständigung
function teilWert(ps){
  if(!ps.length) return {wert:0, sprache:1};
  const basis = ps.reduce((a,p)=>a+Math.min(p.stamm,8)/8,0)/ps.length;
  const chars = ps.reduce((a,p)=>a+CHARAKTER[p.charakter][1],0);
  const sprachen = {}; ps.forEach(p=> spricht(p).forEach(l=> sprachen[l]=(sprachen[l]||0)+1));
  const anteil = Math.max(...Object.values(sprachen))/ps.length;
  return {wert:Math.round(begrenzt((35 + 65*basis + chars) * (0.75+0.25*anteil), 0, 100)), sprache:anteil};
}
function eingespieltheit(elf, rolle){
  const t = {abwehr:[], mittelfeld:[], angriff:[]};
  elf.forEach(p=> t[TEIL[GRUPPE[(rolle&&rolle[p.id])||p.pos]]].push(p));
  return {abwehr:teilWert(t.abwehr), mittelfeld:teilWert(t.mittelfeld), angriff:teilWert(t.angriff)};
}

// Eignung eines Spielers für einen Platz: 1 auf der gelernten Position, sonst je nach Verwandtschaft weniger
const LERNPOS = {LA:'LM', RA:'RM'};
const VERWANDT_MAP = (()=>{ const m = {}; for(const k in VERWANDT) VERWANDT[k].forEach(x=>{ const [a,b] = x.split('-'); m[a+b] = m[b+a] = k; }); return m; })();
function eignung(p, platz){
  const b = BALANCE, r = LERNPOS[platz] || platz;
  if(p.pos===r) return 1;
  if(p.pos==='TW' || r==='TW') return 1-b.malusTor;
  if(p.np && p.np.includes(r)) return 1-b.malusNeben;
  if(p.fuss==='beidfüßig' && p.pos[1]===r[1] && 'LR'.includes(p.pos[0]) && 'LR'.includes(r[0])) return 1-b.malusNeben; // Beidfüßige wechseln die Seite
  const v = VERWANDT_MAP[p.pos+r];
  return 1 - (v==='nah' ? b.malusNah : v==='mittel' ? b.malusMittel : b.malusFremd);
}
// Spieler auf Plätze verteilen: erst das jeweils beste Paar, dann so lange tauschen, bis nichts mehr besser wird.
// Mehr Spieler als Plätze: die besten kommen rein. Weniger Spieler: Plätze bleiben frei. Ergebnis {Spieler-ID: Platz}
function zuordnen(ps, plaetze, wert){
  const w = ps.map(p=>(wert||heute)(p)), W = ps.map((p,i)=>plaetze.map(r=>w[i]*eignung(p,r))), paare = [];
  W.forEach((z,i)=> z.forEach((x,j)=> paare.push([x,i,j])));
  paare.sort((a,b)=>b[0]-a[0]);
  const vonP = ps.map(()=>-1), vonJ = plaetze.map(()=>-1);
  paare.forEach(([,i,j])=>{ if(vonP[i]<0 && vonJ[j]<0){ vonP[i] = j; vonJ[j] = i; } });
  const g = (i,j) => i<0 || j<0 ? 0 : W[i][j];
  for(let runde=0, besser=true; besser && runde<8; runde++){
    besser = false;
    for(let i=0;i<ps.length;i++) for(let j=0;j<plaetze.length;j++){
      const k = vonJ[j], alt = vonP[i]; if(alt===j) continue;
      if(g(i,j)+g(k,alt) > g(i,alt)+g(k,j) + 1e-6){ vonP[i] = j; vonJ[j] = i; if(k>=0) vonP[k] = alt; if(alt>=0) vonJ[alt] = k; besser = true; }
    }
  }
  const rolle = {}; ps.forEach((p,i)=>{ if(vonP[i]>=0) rolle[p.id] = plaetze[vonP[i]]; });
  return rolle;
}
// Beste Elf mit Plätzen, ohne etwas zu verändern
function besteAufstellung(S, vid, formation, ki, ohne){
  const plaetze = FORMATIONEN[formation] || FORMATIONEN['4-4-2'];
  const rolle = zuordnen(spielerVon(S,vid).filter(p=>!fehltHeute(S,p) && p.id!==ohne), plaetze, p => heute(p) + (ki ? Math.min(p.stamm,8)*0.4 : 0));
  return {elf:Object.keys(rolle).sort((a,b)=>ORD[rolle[a]]-ORD[rolle[b]]), rolle};
}
const besteElf = (S, vid, formation, ki) => besteAufstellung(S, vid, formation, ki).elf;
const ordnungLoeschen = v => { delete v.ort; if(v.taktik) delete v.taktik.zone; }; // Zonen hängen am Platz, eine neue Formation beginnt von vorn
function aufstellen(S, v, formation, ki, ohne){ v.formation = FORMATIONEN[formation] ? formation : '4-4-2'; ordnungLoeschen(v); Object.assign(v, besteAufstellung(S, v.id, v.formation, ki, ohne)); }
// Plätze einer Vereinself: Vergebene Plätze bleiben, neue Spieler bekommen den besten freien
function rollenVon(S, v, m){
  m = m || spielerMap(S);
  const frei = (FORMATIONEN[v.formation] || FORMATIONEN[v.formation = '4-4-2']).slice(), neu = {}, rest = [];
  v.elf.forEach(id=>{ const p = m[id], r = v.rolle && v.rolle[id], i = r ? frei.indexOf(r) : -1; if(!p) return; if(i>=0){ frei.splice(i,1); neu[id] = r; } else rest.push(p); });
  if(rest.length) Object.assign(neu, zuordnen(rest, frei));
  for(const id in v.ort||{}) if(neu[id]!==v.ort[id][2]) delete v.ort[id]; // verschobene Spieler, die den Platz gewechselt haben
  return v.rolle = neu;
}
function freiePlaetze(S, v){ const r = rollenVon(S,v), frei = FORMATIONEN[v.formation].slice(); Object.values(r).forEach(x=>{ const i = frei.indexOf(x); if(i>=0) frei.splice(i,1); }); return frei; }
// Gleiche Elf in anderer Formation (oder neu geordnet in derselben)
function elfOrdnen(S, v, formation){ v.formation = formation; v.rolle = {}; ordnungLoeschen(v); rollenVon(S, v); }

function elfPruefen(S, vid){
  const m = spielerMap(S), v = vereinVon(S,vid), rolle = feldRollen(S,v,m), elf = v.elf.map(id=>m[id]).filter(p=>p && p.verein===vid);
  const z = {TW:0,AB:0,MF:0,ST:0}; elf.forEach(p=>z[GRUPPE[rolle[p.id]]]++);
  const tw = elf.find(p=>rolle[p.id]==='TW'), torwart = !!tw && (tw.pos==='TW' || !spielerVon(S,vid).some(p=>p.pos==='TW' && !fehltHeute(S,p)));
  return {ok: elf.length===11 && torwart, torwart, anzahl:elf.length, z, rolle, formation:v.formation, form:formationVon(elf, rolle), fremd:elf.filter(p=>eignungFeld(p,rolle,v.ort)<1-BALANCE.malusNeben-0.001)};
}

// Angriff und Abwehr einer Elf (Liste von Spieler-IDs). rolle: Platz je Spieler {id: Position}
// Tagesform eines Spielers in diesem Spiel, einmal gewürfelt
const tfVon = (L, pid) => { L.tf = L.tf||{}; if(L.tf[pid]===undefined) L.tf[pid] = Math.round(begrenzt(gauss(),-2.5,2.5)*BALANCE.spielerTagesform*100)/100; return L.tf[pid]; };
// x: Ergebnis von raumLage für diese Seite (verschobene Spieler, Freiraum, Deckung), nötig ist davon nichts
function werteVonIds(S, ids, m, rolle, L, x){
  m = m || spielerMap(S); rolle = rolle || {}; x = x || {};
  const elf = ids.map(id=>m[id]).filter(Boolean), rol = p => rolle[p.id] || p.pos, eing = eingespieltheit(elf, rolle);
  const anw = x.anw||{}; let A=0,D=0,frei=0,wI=0,wS=0; const bahn = {aussen:[], hinten:[], zentrum:[]}, sf = {tempo:0, passspiel:0, kopfball:0, zweikampf:0, freistoss:0, reflexe:0}, k = BALANCE.spezial.stufe;
  elf.forEach(p=>{
    const r = rol(p), z = anw[p.id], mix = mischungVon(p, rolle, x.ort), h = heute(p)*mischWert(mix, q=>eignung(p,q))*(1 - BALANCE.eingWirkung*(1-eing[TEIL[GRUPPE[r]]].wert/100))
      *(L ? 1+tfVon(L,p.id)*(z ? z.tf : 1) : 1)*((x.gedeckt && x.gedeckt[p.id]) || 1);
    const s = x => SF[x][1].includes(GRUPPE[r]) || (LERNPOS[r] && SF[x][1].includes('MF')) ? sfStufe(p,x) : 0; // LA und RA zählen auch als Mittelfeld
    const fa = 1 + k*(s('tempo') + s('passspiel') + (r==='ST' ? s('kopfball') : 0)), fd = 1 + k*(s('zweikampf') + (GRUPPE[r]==='AB' ? s('kopfball') : 0) + 1.5*s('reflexe'));
    const a = h*fa*(z ? Math.max(0, mischWert(mix, q=>BALANCE.gewichtAngriff[q])+z.wa)*z.a : mischWert(mix, q=>BALANCE.gewichtAngriff[q]))*(x.decker && x.decker[p.id] ? BALANCE.raum.deckerAngriff : 1);
    A += a; frei += a*(((x.raum && x.raum[p.id]) || 1) - 1); const w = mischWert(mix, q=>BALANCE.gewichtAbwehr[q]); D += h*fd*(z ? Math.max(0, w+z.wd)*z.d : w);
    if(r!=='TW'){ wI += w; wS += x.ort && x.ort[p.id] ? BALANCE.gewichtAbwehr[x.ort[p.id][2]] : w; } // Absicherung jetzt und in der Grundordnung
    if('LR'.includes(r[0])) (r[1]==='V' ? bahn.hinten : bahn.aussen).push(h);
    if(r==='DM' || r==='OM') bahn.zentrum.push(h);
    sf.tempo += s('tempo'); sf.passspiel += s('passspiel'); sf.kopfball += s('kopfball'); sf.zweikampf += s('zweikampf');
    sf.freistoss = Math.max(sf.freistoss, s('freistoss')); sf.reflexe = Math.max(sf.reflexe, s('reflexe'));
  });
  // Schnitt je Bahn für die Duelle: ohne Außenverteidiger müssen die Außen im Mittelfeld hinten aushelfen, das reißt Lücken
  const schnitt = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0, aussen = schnitt(bahn.aussen);
  sf.aussen = aussen; sf.hinten = schnitt(bahn.hinten) || aussen*0.95; sf.zentrum = schnitt(bahn.zentrum);
  const raum = A ? begrenzt(frei/A, -BALANCE.raum.maximum, BALANCE.raum.maximum) : 0; // Freiraum der ganzen Mannschaft
  sf.kraftA = A*(1+raum)*(anw.team||1)/REF_A; // Angriff und Abwehr auch für die Taktik: Sie entscheiden, wie riskant Aufrücken ist
  sf.kraftD = D*(x.luecke||1)*(wS && wI!==wS ? Math.pow(wI/wS, BALANCE.raum.absicherung[wI<wS ? 0 : 1]) : 1)/REF_D;
  return {A:sf.kraftA, D:sf.kraftD, elf, eing, sf, raum};
}
const teamWerte = (S, vid) => { const v = vereinVon(S,vid); return werteVonIds(S, v.elf, null, feldRollen(S,v), null, {ort:v.ort}); };
const duell = (ich, er, wucht, max) => 1 + (ich && er ? begrenzt((ich/er-1)*wucht, -max, max) : ich ? max : er ? -max : 0);
// Wirkung der eigenen Taktik T gegen die gegnerische Taktik G: Faktoren auf Angriff, Abwehr, Frischeverbrauch
// eigeneAus: eigene Ausrichtung. Wer aufrückt, hat weniger Raum zum Kontern und öffnet einem überlegenen Angriff Räume
const aufgerueckt = (aus, T) => Math.max(0, aus||0) + (T.pr==1 ? 1 : 0);
const konterRaum = stufen => { const r = BALANCE.taktik.konterRaum; return r[Math.min(stufen, r.length-1)]; };
function taktikWirkung(T, G, eingAbwehr, gegnerAB, gegnerAus, sf, gsf, eigeneAus){
  const k = BALANCE.taktik; let a = 1, d = 1, fr = 1;
  if(sf){ const z = BALANCE.spezial.taktik;
    if(T.sw==='konter') a *= 1 + z*sf.tempo; if(T.sw==='kurzpass') a *= 1 + z*sf.passspiel; if(T.sw==='fluegel') a *= 1 + z*sf.kopfball; if(T.pr==1) d *= 1 + z*sf.zweikampf; }
  if(sf && gsf){ // Mannschaftsteile gegeneinander: Flügelspiel lebt von starken Außen, Kurzpassspiel vom Zentrum
    if(T.sw==='fluegel') a *= duell(sf.aussen, gsf.hinten, k.fluegelDuell, k.fluegelMax);
    if(T.sw==='kurzpass') a *= duell(sf.zentrum, gsf.zentrum, k.zentrumDuell, k.zentrumMax); }
  const vor = aufgerueckt(eigeneAus, T);
  if(T.sw==='konter'){ const plus = k.konterJeStufe*gegnerAus + (G.pr==1 ? k.konterGegenPressing : 0); a *= 1 + (plus>0 ? plus*konterRaum(vor) : plus); d *= k.konterAbwehr; }
  if(vor && gsf && sf.kraftD>0) d *= 1 - Math.min(k.aufrueckenMax, k.aufrueckenLuecke*vor*Math.max(0, gsf.kraftA/sf.kraftD - 1));
  if(T.sw==='kurzpass') a *= G.pr==1 ? k.kurzpassGegenPressing : G.pr==-1 ? k.kurzpassGegenTief : k.kurzpassGut;
  if(T.sw==='fluegel') a *= gegnerAB<=3 ? k.fluegelGegenDreier : gegnerAB>=5 ? k.fluegelGegenFuenfer : G.pr==-1 ? k.fluegelGegenTief : k.fluegelSonst;
  if(T.pr==1){ d *= G.sw==='kurzpass' ? k.pressingGegenKurzpass : G.sw==='konter' ? k.pressingAbwehr + (k.pressingGegenKonter - k.pressingAbwehr)*konterRaum(aufgerueckt(gegnerAus, G)) : k.pressingAbwehr; fr *= k.pressingFrische; }
  if(T.pr==-1){ d *= k.tiefAbwehr; a *= k.tiefAngriff; fr *= k.tiefFrische; }
  if(T.af==1) d *= eingAbwehr>=k.abseitsEingespielt ? (G.sw==='konter' ? k.abseitsGegenKonter : k.abseitsGut) : k.abseitsSchlecht;
  if(T.ei==1){ a *= k.einsatz; d *= k.einsatz; fr *= k.einsatzFrische; }
  return {a, d, fr};
}
const abwehrZahl = (elf, rolle) => elf.filter(p=>GRUPPE[(rolle&&rolle[p.id])||p.pos]==='AB').length;
// Note 1 bis 6 aus Leistung (mit Tagesform), Toren, Ergebnis und Gegentoren
function noteRoh(p, tf, tore, diff, gegen){
  const l = p.staerke + p.form*BALANCE.formWert + p.moral*BALANCE.moralWert;
  return 3.6 - (l-66)/11 - (tf||0)*15 - tore*0.6 - begrenzt(diff,-3,3)*0.25 + (['TW','AB'].includes(GRUPPE[p.pos]) ? Math.max(0,gegen-1)*0.3 : 0);
}
const noteVon = (...x) => begrenzt(Math.round(noteRoh(...x)*2)/2, 1, 6);
function formationVon(elf, rolle){ const z = {TW:0,AB:0,MF:0,ST:0}; elf.forEach(p=>z[GRUPPE[(rolle&&rolle[p.id])||p.pos]]++); return `${z.AB}-${z.MF}-${z.ST}`; }

function torschuetze(elf, rolle, gedeckt, anw){
  const w = elf.map(p=>BALANCE.torGewicht[(rolle&&rolle[p.id])||p.pos]*Math.pow(p.staerke/60,2)*(p.charakter==='Egoist'?1.5:1)*(gedeckt && gedeckt[p.id]?0.5:1)*(anw && anw[p.id] ? anw[p.id].tor : 1));
  let r = Math.random()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<elf.length;i++){ r-=w[i]; if(r<=0) return elf[i]; }
  return elf[elf.length-1];
}

// ----- Matchplan der Computergegner -----
// Fester Zufall je Verein und Spieltag: Bericht und Spiel kommen unabhängig voneinander zum selben Plan, ohne ihn im Spielstand zu verraten
function planZufall(S, vid, k){
  const i = spielNr(S, spielVon(S, vid));
  let x = Math.imul(i+1, 2654435761) ^ Math.imul(S.saison, 40503) ^ Math.imul(+vid.slice(1), 97561) ^ Math.imul(k+1, 668265263);
  x = Math.imul(x ^ (x>>>15), 2246822519); x = Math.imul(x ^ (x>>>13), 3266489917);
  return ((x ^ (x>>>16))>>>0) / 4294967296;
}
const ueblicherPlan = v => ({formation:v.stil.formation, ausrichtung:v.stil.ausrichtung, tk:v.stil.tk, ohne:null});
// Ein anderer Plan als üblich. n trennt den wirklichen Plan (0) vom Irrtum des Scouts (20)
const formationKraft = (S, v) => { const m = spielerMap(S); return f => { const a = besteAufstellung(S, v.id, f, true); return a.elf.reduce((s,id)=>s+heute(m[id])*eignung(m[id],a.rolle[id]),0); }; };
function andererPlan(S, v, n){
  const g = BALANCE.gegnerPlan, z = k => planZufall(S, v.id, n+k), aus = (liste, k) => liste[Math.floor(z(k)*liste.length)];
  const plan = ueblicherPlan(v), T = plan.tk = {...tkVon(v.stil.tk)}, kraft = formationKraft(S, v);
  if(z(1)<g.formation){ const soll = kraft(plan.formation)*g.formationMin, wahlen = Object.keys(FORMATIONEN).filter(f=>f!==plan.formation && kraft(f)>=soll); if(wahlen.length) plan.formation = aus(wahlen, 2); }
  if(z(5)<g.pressing) T.pr = aus([-1,0,1].filter(x=>x!==+T.pr), 6);
  if(z(7)<g.haltung) plan.ausrichtung += z(8)<0.5 ? -1 : 1;
  if(z(3)<g.spielweise || (plan.formation===v.stil.formation && +T.pr===+tkVon(v.stil.tk).pr && plan.ausrichtung===v.stil.ausrichtung)) T.sw = aus(Object.keys(TAKTIK.sw).filter(x=>x!==T.sw), 4);
  return plan;
}
// So spielt der Computergegner an diesem Spieltag wirklich. Erkennt sein Trainer ein Muster beim Manager, kommt ein Gegenplan (js/trainer.js)
function matchplan(S, v){
  const g = BALANCE.gegnerPlan, z = k => planZufall(S, v.id, k), gegen = z(15)<gegenChance(S, v), plan = gegen ? gegenPlan(S, v, erwartungVon(S, v), formationKraft(S, v)) : z(0)<typVon(S,v).anders ? andererPlan(S, v, 0) : ueblicherPlan(v);
  plan.anders = gegen || z(0)<typVon(S,v).anders;
  if(z(10)<g.schont){ const feld = besteAufstellung(S, v.id, plan.formation, true), id = feld.elf.filter(x=>feld.rolle[x]!=='TW'); plan.ohne = id[Math.floor(z(11)*id.length)] || null; }
  plan.mp = epKi(S, v, plan); if(plan.mp && plan.mp.wen) plan.tk = {...tkVon(plan.tk), md:plan.mp.wen}; // eigener Matchplan des Trainers, js/eigenplan.js
  return plan;
}
const scoutGeheim = S => coachStufe(S, S.eigen, 'takt')>=3 ? 1 : BALANCE.gegentrainer.geheim; // geübte Gegenpläne sind schwer zu erkennen, außer für erfahrene Taktiker (js/coach.js)
// Was der Scout vermutet. Ohne Scout bleibt nur das, was der Gegner sonst spielt
function vermuteterPlan(S, v){
  const st = stabVon(S).scout, b = BALANCE.stab, z = k => planZufall(S, v.id, k);
  const echt = matchplan(S, v), plan = echt.anders ? (z(12)<b.erkennt[st]*(echt.vorb ? scoutGeheim(S) : 1) ? echt : ueblicherPlan(v)) : z(13)<b.fehlalarm[st] ? andererPlan(S, v, 20) : ueblicherPlan(v);
  const mp = echt.mp && z(16)<BALANCE.eigenplan.ki.erkennt[st] && epGilt(echt.mp.a, {...tkVon(plan.tk), md:echt.mp.wen}, 0, echt.mp.wen) ? echt.mp : null;
  return {...plan, mp, tk:{...tkVon(plan.tk), md:mp && mp.wen || null}, ohne: echt.ohne && z(14)<b.erkennt[st] ? echt.ohne : null};
}
// Trefferquote des Scouts für den Matchplan, in Prozent. v: gegen diesen Verein, sonst gegen einen durchschnittlichen Trainer ohne Gegenplan
const scoutQuote = (S, st, v) => { const g = v ? gegenChance(S, v) : 0, a = (1-g)*(v ? typVon(S,v).anders : BALANCE.gegnerPlan.anders); return Math.round(((g*scoutGeheim(S) + a)*BALANCE.stab.erkennt[st] + (1-g-a)*(1-BALANCE.stab.fehlalarm[st]))*100); };

// KI-Ausrichtung: Grundhaltung nach Kräfteverhältnis und Stil, ab der 60. Minute Reaktion auf den Spielstand
function kiAusrichtung(eigen, gegner, minute, vorsprung, stil){
  const d = (eigen.A+eigen.D) - (gegner.A+gegner.D);
  let a = (d>4 ? 1 : d<-4 ? -1 : 0) + (stil ? stil.ausrichtung : 0);
  if(minute>=60 && vorsprung<0) a += minute>=75 ? 2 : 1;
  if(minute>=60 && vorsprung>0) a -= 1;
  if(vorsprung>=3) a = -2;
  return begrenzt(a,-2,2);
}

// ----- Spiel: Start, Phase (1 bis 15 Minuten), Wechsel, Umstellung, Ende -----
function spielStart(S, sp, mitTicker){
  const b = BALANCE, vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g);
  const ausl = mitTicker ? auslastungHeute(S, sp) : null; // im Live-Spiel steht der Besuch schon beim Anpfiff fest
  sp.th = 0; sp.tg = 0; sp.tore = []; sp.taktik = [];
  const L = {min:0, ausl, f:[1+zufall(-b.tagesform,b.tagesform), 1+zufall(-b.tagesform,b.tagesform)],
    elf:[vH.elf.slice(), vG.elf.slice()], bank:[vH,vG].map(v=>bankVon(S, v, p=>einsatzbereit(S,p))), aus:[0,0], wechsel:[0,0], gespielt:[vH.elf.slice(), vG.elf.slice()], rolle:[vH,vG].map(v=>feldRollen(S,v)), ort:[vH,vG].map(v=>JSON.parse(JSON.stringify(v.ort||{}))),
    ticker: mitTicker ? [[0,'info','Anpfiff']] : null, st: mitTicker ? {bb:[0,0], sch:[0,0]} : null};
  const m = spielerMap(S), W = [0,1].map(s=>werteVonIds(S,L.elf[s],m,L.rolle[s],null,{ort:L.ort[s]}));
  const plan = [vH,vG].map(v=> istMensch(S,v.id) ? null : matchplan(S, v));
  L.haltung = plan.map(p=> p ? p.ausrichtung : 0);
  if(plan.some(p=>p && p.vorb)) L.vorb = plan.map(p=> p && p.vorb || null); // worauf sich ein Trainer eigens vorbereitet hat
  [vH,vG].forEach((v,s)=>{ L.aus[s] = istMensch(S,v.id) ? taktikVon(v).ausrichtung : kiAusrichtung(W[s],W[1-s],0,0,plan[s]); });
  L.tk = [vH,vG].map((v,s)=>{ const t = tkVon(plan[s] ? plan[s].tk : taktikVon(v)); if(t.md && !L.elf[1-s].includes(t.md)) t.md = null;
    for(const id in t.mann) if(!L.elf[s].includes(id) || !L.elf[1-s].includes(t.mann[id])) delete t.mann[id];
    for(const id in t.zone) if(!L.elf[s].includes(id)) delete t.zone[id];
    return t; });
  epStart(S, sp, L, plan); // Matchpläne beider Seiten
  return L;
}

const spielLaenge = L => L.nv ? 120 : 90; // L.nv: Verlängerung im Pokal
const wechselMax = L => BALANCE.wechselMax + (L.nv ? BALANCE.pokal.wechselExtra : 0);
function wechseln(S, sp, L, s, raus, rein, min){
  const i = L.elf[s].indexOf(raus);
  if(i<0 || L.elf[s].includes(rein) || L.gespielt[s].includes(rein) || (L.bank && !L.bank[s].includes(rein)) || L.wechsel[s]>=wechselMax(L)) return false;
  L.elf[s][i] = rein; L.wechsel[s]++; L.gespielt[s].push(rein); if(L.wund) L.wund[s] = L.wund[s].filter(id=>id!==raus);
  // Der Neue übernimmt den Platz. Fehlt der Torwart (Rote Karte), geht ein eingewechselter Torwart ins Tor
  const platz = L.rolle[s][raus], neu = spielerMap(S)[rein]; delete L.rolle[s][raus];
  L.rolle[s][rein] = neu.pos==='TW' && !L.elf[s].some(id=>L.rolle[s][id]==='TW') ? 'TW' : platz || neu.pos;
  const T = L.tk && L.tk[s], M = L.tk && L.tk[1-s].mann; // Ort, Zone und Gegenspieler gehen auf den Neuen über, und wer den Alten gedeckt hat, deckt ihn
  if(L.rolle[s][rein]==='TW' && platz!=='TW') delete ortLive(L)[s][raus];
  ordnungErben(ortLive(L)[s], T, raus, rein); anwErben(T, raus, rein); for(const id in M||{}) if(M[id]===raus) M[id] = rein;
  if(L.umbau) L.umbau.forEach((u,i)=>{ if(!u) return; if(i===s){ ordnungErben(u.platz, u, raus, rein); anwErben(u, raus, rein); } else for(const id in u.mann) if(u.mann[id]===raus) u.mann[id] = rein; });
  (sp.wechsel = sp.wechsel||[]).push([min, s, raus, rein]);
  if(L.ticker) L.ticker.push([min, 'wechsel', s, raus, rein]);
  return true;
}

// Verletzte des Managers: Im Live-Spiel wechselt niemand von selbst, sie warten in L.wund[Seite], bis er entscheidet.
// Solange einer noch in L.elf steht, steht die Uhr. Läuft sie ohne Wechsel weiter, geht er raus (verletzteRaus), sein Platz bleibt frei und lässt sich später besetzen.
const verletzteDrin = L => (L.wund||[]).some((w,s)=>w.some(id=>L.elf[s].includes(id)));
function verletzteRaus(L){ (L.wund||[]).forEach((w,s)=>{ if(w.length) L.elf[s] = L.elf[s].filter(id=>!w.includes(id)); }); }
const wundErsatz = (S, sp, L, s, pid) => ersatzFuer(wechselbar(S, L, s, s ? sp.g : sp.h), L.rolle[s][pid]||spielerMap(S)[pid].pos);
// Ohne Eingriffe bis zum Abpfiff: Der Co-Trainer ersetzt, wer gerade verletzt am Boden liegt
function verletzteErsetzen(S, sp, L){
  (L.wund||[]).forEach((w,s)=> w.filter(id=>L.elf[s].includes(id)).forEach(id=>{ const ers = wundErsatz(S, sp, L, s, id); if(ers) wechseln(S, sp, L, s, id, ers.id, L.min); }));
}
// Einen Platz, der seit einer Verletzung frei ist, wieder zum Wechseln anbieten
function wundHolen(L, s, pid){ if(((L.wund||[])[s]||[]).includes(pid) && !L.elf[s].includes(pid)) L.elf[s].push(pid); }

// Umstellen auf eine andere Formation ohne Wechsel: Jeder bekommt den Platz, der ihm am besten liegt. In Unterzahl bleiben Plätze frei
function umstellen(S, sp, L, s, formation, min){
  const m = spielerMap(S);
  if(!L.tk) L.tk = [tkVon(),tkVon()];
  if(L.ticker) umbauMerken({L, s, m});
  L.rolle[s] = zuordnen(L.elf[s].map(id=>m[id]), FORMATIONEN[formation]); ortLive(L)[s] = {}; L.tk[s].zone = {};
  const frei = FORMATIONEN[formation].slice(); L.elf[s].forEach(id=>{ const i = frei.indexOf(L.rolle[s][id]); if(i>=0) frei.splice(i,1); });
  ((L.wund||[])[s]||[]).forEach(id=>{ if(!L.elf[s].includes(id) && frei.length) L.rolle[s][id] = frei.shift(); }); // wer für einen Verletzten noch kommt, übernimmt den freien Platz
}

// Bester Ersatz für einen Platz aus einer Liste, nur wer dort halbwegs zu Hause ist
function ersatzFuer(ps, platz, mindestens){
  return ps.filter(q=>eignung(q,platz)>=1-BALANCE.malusMittel && heute(q)*eignung(q,platz)>(mindestens||0)).sort((a,b)=>heute(b)*eignung(b,platz)-heute(a)*eignung(a,platz))[0];
}
// KI wechselt ab der 60. Minute müde Spieler; liegt sie hinten, kommt ein zusätzlicher Stürmer
function kiWechsel(S, sp, L, s, min, m, vorsprung){
  const vid = s ? sp.g : sp.h;
  const bank = wechselbar(S, L, s, vid);
  if(vorsprung<0 && min>=60 && !L.kiSturm){
    const st = bank.filter(q=>q.pos==='ST').sort((a,b)=>heute(b)-heute(a))[0];
    const raus = L.elf[s].map(id=>m[id]).filter(p=>['AB','MF'].includes(GRUPPE[L.rolle[s][p.id]||p.pos])).sort((a,b)=>heute(a)-heute(b))[0];
    if(st && raus && wechseln(S, sp, L, s, raus.id, st.id, min)){ L.rolle[s][st.id] = 'ST'; L.kiSturm = 1; bank.splice(bank.indexOf(st),1); }
  }
  const muede = L.elf[s].map(id=>m[id]).filter(p=>p.frische<55).sort((a,b)=>a.frische-b.frische).slice(0,2);
  muede.forEach(p=>{
    const ers = ersatzFuer(bank, L.rolle[s][p.id]||p.pos, heute(p)*eignung(p, L.rolle[s][p.id]||p.pos));
    if(ers && wechseln(S, sp, L, s, p.id, ers.id, min)) bank.splice(bank.indexOf(ers),1);
  });
}

// ----- Zweikämpfe: machen sichtbar, was in der Stärkeberechnung steckt (Stärke heute, Position, Tagesform, Manndeckung). Auf das Ergebnis wirken sie nicht -----
// L.zk[id] = [gewonnen, bestritten, Summe der Siegchancen], L.zkNeu = Zweikämpfe der letzten Phase [Seite, Angreifer, Verteidiger, Angreifer gewinnt, gehört zu Tor oder Chance]
const ZK_REIHE = {LV:0, IV:0, RV:0, DM:1, LM:2, RM:2, OM:2, LA:3, RA:3, ST:3}, ZK_ANGRIFF = {LV:0.5, IV:0.12, RV:0.5, DM:0.5, LM:1.1, RM:1.1, OM:1, LA:1.2, RA:1.2, ST:1.1};
const zkBahn = r => 'LR'.includes(r[0]) ? r[0] : 'M';
function zkWert(L, p, s, art){
  const gegner = wirdGedeckt(L,s,p.id) ? BALANCE.taktik.manndeckungGegner : 1;
  return heute(p)*eignungFeld(p, L.rolle[s], ortLive(L)[s])*(1+tfVon(L,p.id)*((anwVon(L.tk && L.tk[s], p.id)||{}).b==='einfach' ? BALANCE.anweisung.einfachTagesform : 1))*L.f[s]*gegner*(1 + BALANCE.spezial.stufe*sfStufe(p,art));
}
function zweikaempfe(L, elf, anteilHeim, len, angriffe){
  const b = BALANCE.zweikampf, rol = (p,s) => L.rolle[s][p.id]||p.pos, feld = elf.map((e,s)=>e.filter(p=>rol(p,s)!=='TW'));
  L.zk = L.zk||{}; L.zkNeu = [];
  if(!feld[0].length || !feld[1].length) return;
  const chance = (a, d, s) => begrenzt(1/(1+Math.pow(zkWert(L,d,1-s,'zweikampf')/zkWert(L,a,s,'tempo'), b.wucht)), b.min, b.max);
  const zaehlen = (id, sieg, c) => { const z = L.zk[id] = L.zk[id]||[0,0,0]; z[0] += sieg?1:0; z[1]++; z[2] = Math.round((z[2]+c)*100)/100; };
  const einer = (s, fest) => {
    const a = gewichtet(feld[s].map(p=>[p, ZK_ANGRIFF[rol(p,s)]*(['dribbel','regie'].includes((anwAktiv(L.tk && L.tk[s], p.id, rol(p,s))||{}).b) ? BALANCE.anweisung.dribbelDuelle : 1)])), ra = rol(a,s), gegen = {L:'R', R:'L', M:'M'}[zkBahn(ra)];
    // Direkter Gegenspieler: gleiche Bahn, Reihe gegenüber. Bei Toren und Chancen trifft es eher den, der den Zweikampf wahrscheinlich verliert
    const d = gewichtet(feld[1-s].map(p=>{ const rd = rol(p,1-s), t = ZK_REIHE[ra]+ZK_REIHE[rd]-3; return [p, (zkBahn(rd)===gegen?1:0.15)/(1+1.5*t*t)*(fest?chance(a,p,s):1)]; }));
    const c = chance(a,d,s), sieg = fest || Math.random()<c;
    zaehlen(a.id, sieg, c); zaehlen(d.id, !sieg, 1-c); L.zkNeu.push([s, a.id, d.id, sieg?1:0, fest?1:0]);
  };
  angriffe.forEach(s=>einer(s,true));
  for(let i=poisson(b.jeMinute*len); i>0; i--) einer(Math.random()<anteilHeim ? 0 : 1, false);
}
// Auffällig schwacher Spieler einer Seite mit Grund, oder null. Zählt nur, wer schlecht aussieht und es nach seinen Werten auch ist, reines Pech nicht
function schwachstelle(S, L, s){
  const b = BALANCE.zweikampf; if(!L.zk || L.min<b.abMinute) return null;
  const m = L.elf[s].map(id=>[id, L.zk[id]]).filter(([,z])=>z && z[1]>=b.abAnzahl && z[0]/z[1]<=0.4 && z[2]/z[1]<0.42).sort((x,y)=>x[1][2]/x[1][1]-y[1][2]/y[1][1])[0];
  if(!m) return null;
  const p = S.spieler.find(x=>x.id===m[0]), r = L.rolle[s][p.id]||p.pos;
  const grund = eignungFeld(p,L.rolle[s],ortLive(L)[s])<1-BALANCE.malusNeben-0.001 ? 'spielt auf fremder Position' : wirdGedeckt(L,s,p.id) ? 'wird eng gedeckt' : p.frische<55 ? 'ist müde' : tfVon(L,p.id)<=-0.04 ? 'hat einen schlechten Tag' : 'hat zu starke Gegenspieler';
  return {p, r, gewonnen:m[1][0], von:m[1][1], grund};
}

const heimFaktor = (S, sp) => sp.neutral ? 1 : BALANCE.heimvorteil*(S.mini ? 1 : fanHeimFaktor(S, sp));
// xG eines Abschlusses. Die Verteilung hat den Mittelwert 1/(1+chancenFaktor), das ist der Anteil der Tore an allen Schüssen. Behalten wird ein Wert w mit der
// Wahrscheinlichkeit w (Tor) oder 1-w (vergeben): Tore entstehen meist aus guten Chancen, und die Summe trifft im Mittel bis auf wenige Prozent die erwarteten Tore
function schussXg(tor){ for(;;){ const w = Math.pow(Math.random(), BALANCE.chancenFaktor); if(Math.random() < (tor ? w : 1-w)) return begrenzt(w, 0.02, 0.96); } }
// Schuss in die Statistik des laufenden Spiels eintragen
function schussZaehlen(L, s, xg){ if(!L.st) return; L.st.sch[s]++; (L.st.xg = L.st.xg||[0,0])[s] += xg; }
// Eine Phase von L.min bis bis (KI-Spiele in 15er-Schritten, das eigene Spiel Minute für Minute)
function phase(S, sp, L, bis){
  const b = BALANCE, von = L.min, len = bis-von, anteil = len/90, m = spielerMap(S);
  const ids = [sp.h, sp.g], vs = ids.map(id=>vereinVon(S,id));
  if(von>0 && von%15===0) for(let s=0;s<2;s++){
    if(istMensch(S,ids[s])) continue;
    const vor = s ? sp.tg-sp.th : sp.th-sp.tg;
    if(von>=60) kiWechsel(S, sp, L, s, von, m, vor);
    const W = [0,1].map(i=>werteVonIds(S,L.elf[i],m,L.rolle[i],null,{ort:ortLive(L)[i]}));
    if(istMensch(S,ids[1-s]) && L.tk) kiDecken(S, L, s, m, von);
    const a = kiAusrichtung(W[s], W[1-s], von, vor, L.haltung ? {ausrichtung:L.haltung[s]} : vs[s].stil);
    if(a!==L.aus[s]){ L.aus[s] = a; sp.taktik.push([von,s,a]); if(L.ticker) L.ticker.push([von,'taktik',s,a]); }
    if(istMensch(S,ids[1-s]) && L.tk) trainerReagiert(S, L, s, W, von, vor, ids[s]);
    if(von>=75 && vor<0 && L.tk[s].pr!=1){ L.tk[s].pr = 1; L.tk[s].ei = 1; if(L.ticker) L.ticker.push([von,'tk',s,'presst jetzt hoch und erhöht den Einsatz']); }
    else if(von>=75 && vor>0 && L.tk[s].pr!=-1){ L.tk[s].pr = -1; if(L.ticker) L.ticker.push([von,'tk',s,'zieht sich zurück und verteidigt den Vorsprung']); }
  }
  if(!L.tk) L.tk = [tkVon(istMensch(S,ids[0]) ? taktikVon(vs[0]) : vs[0].stil.tk), tkVon(istMensch(S,ids[1]) ? taktikVon(vs[1]) : vs[1].stil.tk)];
  const lage = lageLive(L, m), H = werteVonIds(S,L.elf[0],m,L.rolle[0],L,lage[0]), G = werteVonIds(S,L.elf[1],m,L.rolle[1],L,lage[1]);
  const [hA,hD] = b.ausrichtung[L.aus[0]], [gA,gD] = b.ausrichtung[L.aus[1]];
  const tH = taktikWirkung(L.tk[0], L.tk[1], H.eing.abwehr.wert, abwehrZahl(G.elf,L.rolle[1]), L.aus[1], H.sf, G.sf, L.aus[0]);
  const tG = taktikWirkung(L.tk[1], L.tk[0], G.eing.abwehr.wert, abwehrZahl(H.elf,L.rolle[0]), L.aus[0], G.sf, H.sf, L.aus[1]);
  const std = [stdLage(H.elf, L.rolle[0], L.tk[0], stdTorwart(G.elf, L.rolle[1])), stdLage(G.elf, L.rolle[1], L.tk[1], stdTorwart(H.elf, L.rolle[0]))];
  [tH,tG].forEach((t,s)=>{ if(std[s]) t.a *= 1 + b.spezial.freistoss*std[s].freiStufe; });
  if(!sp.neutral){ const r = rasenKurzpass(vs[0]); [tH,tG].forEach((x,s)=>{ if(L.tk[s].sw==='kurzpass') x.a *= r; }); }
  const mensch = ids.map(id=>istMensch(S,id));
  [tH,tG].forEach((t,s)=>{ if(!mensch[s]) return; akteZaehlen(L, s, len); const [a,d] = vorbWirkung(L.vorb && L.vorb[1-s], L.tk[s]); t.a *= a; t.d *= d; });
  const tw = ids.map((id,s)=>wochenWirkung(mensch[s] && feldVon(S,id,'tw')));
  [tH,tG].forEach((t,s)=>{ const f = epPhase(S, sp, L, s, [H,G], len); if(f){ t.a *= f[0]; t.d *= f[1]; tw[s].st *= f[2]; } });
  const [kH, kG] = ids.map((id,s)=> mensch[s] ? (b.schwierigkeit[feldVon(S,id,'stufe')||'mittel']||1)*lagerSchub(S, id, von)*praemienSchub(S, sp, id) : 1);
  const heim = heimFaktor(S, sp), kP = [pokalFaktor(S,sp,0), pokalFaktor(S,sp,1)], kAlleH = kH*kP[0], kAlleG = kG*kP[1];
  const xH = b.torBasis*anteil*Math.pow((H.A*L.f[0]*hA*tH.a*kAlleH*tw[0].an)/(G.D*L.f[1]*gD*tG.d*kAlleG*tw[1].ab), b.staerkeExponent)*heim;
  const xG = b.torBasis*anteil*Math.pow((G.A*L.f[1]*gA*tG.a*kAlleG*tw[1].an)/(H.D*L.f[0]*hD*tH.d*kAlleH*tw[0].ab), b.staerkeExponent)/heim*(sp.neutral ? 1 : 0.98);
  const ev = [], minute = () => ganz(von+1, bis);
  const teile = [stdTeile(xH, std[0], tw[0].st), stdTeile(xG, std[1], tw[1].st)];
  [[xH,H,0],[xG,G,1]].forEach(([x,W,s])=>{
    const md = lage[s].gedeckt, t = teile[s], l = std[s], tore = poisson(t.offen); let ecken = 0;
    for(let i=poisson(t.ecke); i>0; i--){ ev.push(stdEreignis(minute(), 'tor', s, 'ecke', l)); schussZaehlen(L, s, schussXg(true)); ecken++; }
    for(let i=poisson(t.frei); i>0; i--){ ev.push(stdEreignis(minute(), 'tor', s, 'frei', l)); schussZaehlen(L, s, schussXg(true)); }
    for(let i=poisson(t.elfer); i>0; i--){ const e = [minute(), 'elfer', s, l.elfer.id, Math.random()<l.quote ? 1 : 0]; e.q = 'foul'; ev.push(e); schussZaehlen(L, s, l.quote); }
    for(let i=0;i<tore;i++){ ev.push([minute(), 'tor', s, torschuetze(W.elf,L.rolle[s],md,lage[s].anw).id, ganz(0,TEXTE.tor.length-1)]); schussZaehlen(L, s, schussXg(true)); }
    if(L.ticker){
      const ch = poisson(x*b.chancenFaktor);
      for(let i=0;i<ch;i++){ const w = Math.random(), art = !l ? null : w<b.standard.chancen.ecke ? 'ecke' : w<b.standard.chancen.ecke+b.standard.chancen.frei ? 'frei' : null;
        if(art==='ecke') ecken++; schussZaehlen(L, s, schussXg(false));
        ev.push(art ? stdEreignis(minute(), 'chance', s, art, l) : [minute(), 'chance', s, torschuetze(W.elf,L.rolle[s],md,lage[s].anw).id, wahl([0,1,2,4,5,7])]); } // 3 und 6 sind die alten Texte für Ecke und Freistoß
      if(l) for(let i=poisson(b.standard.eckenRate*len*x/(xH+xG)); i>0; i--){ ev.push(stdEreignis(minute(), 'szene', s, 'ecke', l)); ecken++; }
      if(L.st) (L.st.eck = L.st.eck||[0,0])[s] += ecken;
    }
  });
  if(L.st){ const p0 = begrenzt(0.5 + 0.5*(xH/(xH+xG)-0.5) + BALLBESITZ[L.tk[0].sw] - BALLBESITZ[L.tk[1].sw] + 0.03*(L.tk[0].pr-L.tk[1].pr) + zufall(-0.12,0.12), 0.25, 0.75);
    L.st.bb[0] += p0*len; L.st.bb[1] += (1-p0)*len;
    // grobe Heatmap: 3 Drittel (hinten, Mitte, vorn) mal 3 Bahnen, aus Überlegenheit, Ballbesitz, Taktik
    const hm = L.st.hm || (L.st.hm = [[0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]]), seite = L.seite || (L.seite = [zufall(-0.07,0.07), zufall(-0.07,0.07)]);
    [[xH/(xH+xG), p0, 0], [xG/(xH+xG), 1-p0, 1]].forEach(([d, bb, s])=>{
      const T = L.tk[s], ver = 0.06*T.pr + 0.03*L.aus[s];
      const vorn = begrenzt(0.15+0.35*d+ver, 0.08, 0.6), hinten = begrenzt(0.15+0.35*(1-d)-ver, 0.08, 0.6), bahn = BAHNEN[T.sw];
      const bahnen = [bahn[0]+seite[s], bahn[1], bahn[2]-seite[s]];
      [hinten, 1-vorn-hinten, vorn].forEach((w,dr)=> bahnen.forEach((x,ln)=> hm[s][dr*3+ln] += w*x*bb*len*zufall(0.8,1.2)));
    }); }
  // Spielszenen für die Stimmung: die überlegene Seite hat öfter den Ball
  if(L.ticker && H.elf.length && G.elf.length && Math.random() < b.szenenRate*len){
    const s = Math.random() < xH/(xH+xG) ? 0 : 1, W = s ? G : H;
    const n = TEXTE.szene.length, tr = TEXTE.trocken; L.sz = Math.random() < BALANCE.notizen.ticker ? n + ganz(0,tr.length-1) : ((L.sz ?? -1)%n + ganz(1,n-1) + n) % n; if(L.sz===2) L.sz = 3; // Ecken kommen von oben; nie zweimal dieselbe Szene hintereinander, ab n die trockenen
    const feld = W.elf.filter(p=>((L.rolle[s]&&L.rolle[s][p.id])||p.pos)!=='TW'); // Flanken und Dribblings sind nichts für den Torwart
    ev.push([minute(), 'szene', s, wahl(feld.length ? feld : W.elf).id, L.sz]);
  }
  if(L.ticker) zweikaempfe(L, [H.elf,G.elf], begrenzt(0.5+0.8*(xH/(xH+xG)-0.5), 0.25, 0.75), len, ev.filter(e=>(e[1]==='tor'||e[1]==='chance') && !stdArt(e)).map(e=>e[2]));
  // Karten und Verletzungen: mehr bei strengem Schiri, hohem Einsatz und hohem Pressing
  const sr = schiriVon(S, sp), streng = 0.6 + 0.2*(sr.strenge-1);
  L.gelb = L.gelb||{}; L.karten = L.karten||[];
  [H,G].forEach((W,s)=>{
    const T = L.tk[s], hinten = (s ? sp.tg-sp.th : sp.th-sp.tg) < 0 ? 1.1 : 1;
    const fk = streng*(T.ei==1?b.einsatzKarten:1)*(T.pr==1?b.pressingKarten:1)*hinten, fv = (T.ei==1?b.einsatzVerletzung:1)*(T.pr==1?b.pressingVerletzung:1);
    const an = lage[s].anw, wk = W.elf.map(p=>[p, KARTEN_GEWICHT[(L.rolle[s]&&L.rolle[s][p.id])||p.pos]*(KARTEN_CHARAKTER[p.charakter]||1)*(lage[s].decker[p.id]?b.raum.deckerKarten:1)]), wk0 = an ? wk.reduce((a,x)=>a+x[1],0) : 0; if(an) wk.forEach(x=>{ if(an[x[0].id]) x[1] *= an[x[0].id].ka; });
    const fa = an && wk0 ? wk.reduce((a,x)=>a+x[1],0)/wk0 : 1, wv = W.elf.map(p=>[p, verlRisiko(p)*(an && an[p.id] ? an[p.id].ve : 1)]), risiko = wv.reduce((a,x)=>a+x[1],0)/11*vorbeugung(S, ids[s])*tw[s].verl;
    for(let i=poisson(b.gelbRate*anteil*fk*fa); i>0; i--) ev.push([minute(), 'karte', s, gewichtet(wk).id, 'g']);
    for(let i=poisson(b.rotRate*anteil*fk*fa); i>0; i--) ev.push([minute(), 'karte', s, gewichtet(wk).id, 'r']);
    for(let i=poisson(b.verletzungRate*anteil*fv*risiko*(sp.neutral ? 1 : rasenVerletzung(vs[0]))); i>0; i--) ev.push([minute(), 'verl', s, gewichtet(wv).id, gewichtet(b.verletzungDauer)]);
    W.elf.forEach(p=>{ if(p.rf && Math.random() < p.rf.r*anteil*(an && an[p.id] ? an[p.id].ve : 1)) ev.push([minute(), 'verl', s, p.id, rueckfallDauer(p), 1]); }); // 1: Rückfall
  });
  if(Math.random() < b.schiriElfer*(5-sr.kompetenz)*len){ const s = Math.random()<0.6 ? 0 : 1; if(std[s]){ ev.push([minute(), 'elfer', s, std[s].elfer.id, Math.random() < std[s].quote ? 1 : 0]); schussZaehlen(L, s, std[s].quote); } }
  const m2 = spielerMap(S), nm = p => `${p.vorname} ${p.name}`;
  const halt = (s, text) => { if(L.ticker && mensch[s]){ L.halt = (L.halt ? L.halt+' ' : '') + text; L.haltSeite = s; } };
  ev.sort((a,c)=>a[0]-c[0]).forEach(e=>{
    const s = e[2], pid = e[3];
    if(e[1]==='tor' && Math.random() < b.schiriFehler*(5-sr.kompetenz)) e[1] = 'aberkannt';
    if(e[1]==='tor' || (e[1]==='elfer' && e[4])){ s ? sp.tg++ : sp.th++; sp.tore.push([e[0], pid, s]); e.push(sp.th, sp.tg); }
    if(e.q){ if(e.length<7) e.push(null, null); e[7] = e.q; delete e.q; }
    if(e[1]==='karte'){
      if(!L.elf[s].includes(pid)) return;
      if(e[4]==='g' && L.gelb[pid]){ if(Math.random()<0.7) return; e[4] = 'gr'; } // Vorbelastete halten sich meist zurück
      if(e[4]==='g') L.gelb[pid] = 1;
      else { L.elf[s] = L.elf[s].filter(id=>id!==pid); halt(s, `${e[4]==='r'?'Rot':'Gelb-Rot'} für ${nm(m2[pid])}. ${mensch[0]&&mensch[1] ? vs[s].kurz+' spielt' : 'Ihr spielt'} mit ${L.elf[s].length} Mann weiter.`); }
      L.karten.push([e[0], pid, s, e[4]]);
    }
    if(e[1]==='verl'){
      if(!L.elf[s].includes(pid)) return;
      const p = m2[pid], art = verletzen(S, p, e[4], e[5] && p.rf ? p.rf.a : null);
      if(L.ticker) L.ticker.push(e);
      const selbst = L.ticker && mensch[s] && !L.auto, wartet = selbst && L.wechsel[s]<wechselMax(L) && wechselbar(S, L, s, ids[s]).length>0; // im Live-Spiel entscheidet der Manager
      if(selbst) (L.wund = L.wund||[[],[]])[s].push(pid);
      const ers = selbst ? null : wundErsatz(S, sp, L, s, pid);
      if(!wartet && !(ers && wechseln(S, sp, L, s, pid, ers.id, e[0]))) L.elf[s] = L.elf[s].filter(id=>id!==pid);
      if(mensch[s]){ nachrichtAn(S, ids[s], `${nm(p)} ${e[5]?'hat einen Rückfall erlitten':'hat sich verletzt'} (${art}) und fällt voraussichtlich ${spieleText(e[4])} aus.`, 'verletzt');
        halt(s, `${nm(p)} ${e[5]?'hat sich wieder':'hat sich'} verletzt (${art}). ${wartet ? 'Gewechselt ist noch niemand, du entscheidest.' : `Ein Wechsel ist nicht mehr möglich, es geht mit ${L.elf[s].length} Mann weiter.`}`); }
      return;
    }
    if(L.ticker) L.ticker.push(e);
  });
  [[H,tH,0],[G,tG,1]].forEach(([W,t,s])=>{ const kon = tw[s].kon*kondFaktor(S, ids[s])*(coachStufe(S, ids[s], 'schl')>=2 ? b.coach.ermuedung : mensch[s] ? 1 : 1-b.coach.ki.schl*coachMehr(S, vs[s], 'schl'));
    W.elf.forEach(p=>{ p.frische = Math.max(0, p.frische - (b.frischeKosten + (p.alter>=31?2:0))*kon*anteil*(((L.rolle[s]&&L.rolle[s][p.id])||p.pos)==='TW' ? b.frischeTorwart : t.fr*(lage[s].anw && lage[s].anw[p.id] ? lage[s].anw[p.id].fr : 1))); }); });
  L.min = bis;
  if(L.ticker && bis===45) L.ticker.push([45,'info','Halbzeit']);
  if(bis===90 && mitVerlaengerung(sp)){ L.nv = sp.nv = 1; if(L.ticker) L.ticker.push([90,'info',(sp.vor ? 'Nach Hin- und Rückspiel steht es unentschieden' : 'Unentschieden nach 90 Minuten')+', es geht in die Verlängerung']); }
  else if(L.ticker && bis===90) L.ticker.push([90,'info','Abpfiff']);
  if(L.ticker && bis===105) L.ticker.push([105,'info','Seitenwechsel in der Verlängerung']);
  if(L.ticker && bis===120) L.ticker.push([120,'info',mitElfmetern(sp) ? 'Abpfiff. Jetzt entscheiden die Elfmeter' : 'Abpfiff nach Verlängerung']);
}

// Auslastung eines Ligaspiels, r: Zufall von Spiel zu Spiel
function ligaAuslastung(S, sp, r){
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g), tab = tabelle(S), platz = platzVon(tab, sp.h);
  return titelAndrang(S, sp, tab)*(grundAndrang(vH, vG.ansehen) + (platz<=4?0.08:platz>S.vereine.length-4?-0.08:0) + r)*preisAndrang(S, vH, vG, preisGegen(S,vH,vG))*fanAndrang(S,sp);
}
function auslastungHeute(S, sp){
  if(S.mini) return sp.neutral ? 1 : zufall(0.75,1);
  const r = sp.vv ? sp.vv.r : zufall(-0.05,0.05); // mit Vorverkauf steht der Andrang schon fest
  return istPokal(sp) ? pokalAuslastung(S, sp, r) : ligaAuslastung(S, sp, r);
}
// Zuschauer aus der Auslastung. nurSchau: für die Anzeige im laufenden Spiel, verändert nichts
function besucherZahl(S, sp, ausl, nurSchau){
  const vH = vereinVon(S,sp.h);
  if(S.mini) return Math.round(spielort(S, sp).plaetze*begrenzt(ausl,0.3,1)/10)*10;
  if(sp.neutral) return Math.round(POKALSTADION.plaetze*begrenzt(ausl,0.3,1)/10)*10;
  return Math.max(istPokal(sp) ? 0 : dauerkartenVon(S,vH), nurSchau ? besuchBerechnen(S, vH, ausl, sp.vv ? {...sp, vv:{...sp.vv}} : sp).z : stadionBesuch(S, vH, ausl, sp));
}
function besuchLive(S, sp, L){
  if(typeof L.ausl!=='number') L.ausl = auslastungHeute(S, sp); // Spielstand von früher, mitten im Spiel gespeichert
  return besucherZahl(S, sp, L.ausl, true);
}
function spielEnde(S, sp, L){
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g), pk = istPokal(sp), d = heimDiff(sp);
  sp.tore.sort((x,y)=>x[0]-y[0]);
  const duell_ = istMensch(S,sp.h) && istMensch(S,sp.g);
  if(L.ticker && istMensch(S,sp.h) && !sp.neutral){ sp.laune = stadionLaune(S, sp, L); const x = titelHeute(S, sp, L)[sp.h]; if(x) sp.titel = x.sicher ? 2 : x.k; }
  sp.z = besucherZahl(S, sp, typeof L.ausl==='number' ? L.ausl : auslastungHeute(S, sp));
  if(L.ticker) sp.ticker = L.ticker.filter(e=>e[1]!=='chance' && e[1]!=='szene');
  if(L.st){ sp.stat = [Math.round(L.st.bb[0]/L.min*100), L.st.sch[0], L.st.sch[1], Math.round((L.st.xg||[0,0])[0]*100), Math.round((L.st.xg||[0,0])[1]*100)];
    if(L.st.hm) sp.hm = L.st.hm.map(r=>r.map(x=>Math.round(x*10))); }
  const m = spielerMap(S), noten = [], rueck = {};
  [0,1].forEach(s=>{
    const diff = s ? -d : d, gegen = s ? sp.th : sp.tg;
    L.gespielt[s].forEach(pid=>{ const p = m[pid]; if(!p) return;
      const tore = sp.tore.filter(x=>x[1]===pid).length, n = noteVon(p, L.tf&&L.tf[pid], tore, diff, gegen);
      rueck[pid] = {n, roh:noteRoh(p, L.tf&&L.tf[pid], tore, diff, gegen)};
      if(!pk){ const sn = p.sn || (p.sn = [0,0,0]); sn[0]++; sn[1] += tore; sn[2] += n*2; } // Torjägerliste und Notenschnitt gehören der Liga
      if(L.ticker && istMensch(S, s ? sp.g : sp.h)) noten.push(duell_ ? [pid, n, s] : [pid, n]);
    });
  });
  if(noten.length) sp.noten = noten;
  kartenBuchen(S, sp, L, m); // js/sperren.js
  if(L.ticker) sp.karten = (L.karten||[]).length;
  rueckSammeln(S, sp, L, rueck);
  nachSpiel(S, sp.h, d, L.gespielt[0]);
  nachSpiel(S, sp.g, -d, L.gespielt[1]);
  praemieSpiel(S, sp, sp.h, L.gespielt[0]); praemieSpiel(S, sp, sp.g, L.gespielt[1]);
  klauselSpiel(S, sp, sp.h, L.gespielt[0]);
  klauselSpiel(S, sp, sp.g, L.gespielt[1]);
  fansNachSpiel(S, sp, L);
  epEnde(S, sp, L);
  coachSpiel(S, sp, L); // js/coach.js
  akteSchreiben(S, sp, L);
}

function spielBerechnen(S, sp){
  const L = spielStart(S, sp, false);
  while(L.min<spielLaenge(L)) phase(S, sp, L, L.min+15);
  if(mitElfmetern(sp)){ elferStart(S, sp, L); while(!elferSchuss(S, sp, L)); }
  spielEnde(S, sp, L);
}
const geduldBank = p => p.charakter==='Ruhig' ? 5 : 3; // so viele Spiele auf der Bank nimmt er hin
// Form, Moral und Stammplatz nach dem Spiel, mit Nachrichten für den eigenen Verein
function nachSpiel(S, vid, diff, gespielt){
  const res = Math.sign(diff), dabei = new Set(gespielt), kader = spielerVon(S,vid);
  const schnitt = kader.reduce((a,p)=>a+p.staerke,0)/kader.length;
  const msg = (t, typ) => nachrichtAn(S, vid, t, typ);
  const name = p => `${p.vorname} ${p.name}`;
  kader.forEach(rueckfallAbbau);
  let moralAuf = 0, moralAb = 0;
  const kab = istMensch(S, vid) ? kabineVon(S, vid) : null, halt = (kab ? kapitaenHalt(S, vid, dabei) : 1)*(coachStufe(S, vid, 'mot')>=3 ? BALANCE.coach.ruhe : kab ? 1 : 1-BALANCE.coach.ki.mot*coachMehr(S, coachEcht(S, vid), 'mot')), ohneFuehrung = kab && kabineLuecke(S, kab) ? BALANCE.kabine.lueckeErholung : 1; // js/kabine.js
  kader.forEach(p=>{
    const fVor = p.form;
    if(dabei.has(p.id)){
      p.frische = Math.round(p.frische);
      p.stamm = Math.min(10, p.stamm+1); p.bank = 0; p.einsaetze++; p.einsaetzeHalb++;
      const r = Math.random() - res*0.15, schritt = p.charakter==='Launisch' ? 2 : 1;
      if(r<0.3) p.form += schritt; else if(r>0.7) p.form -= schritt;
      if(res>0 && Math.random()<0.4 && p.moral<3){ p.moral++; moralAuf++; }
      else if(res<0 && Math.random()<0.35*halt && p.moral>-3){ p.moral--; moralAb++; }
      else if(p.moral!==0 && Math.random()<0.15*(p.moral<0 ? ohneFuehrung : 1)) p.moral -= Math.sign(p.moral);
      p.form = begrenzt(p.form,-3,3);
      if(p.form!==fVor && (p.form===3 || p.form===-3 || Math.abs(p.form-fVor)>=2))
        msg(p.form>fVor ? `${name(p)} ist ${p.form===3?'in Topform':'deutlich formverbessert'} (Form ${vz(p.form)}).` : `${name(p)} ${p.form<0?'steckt im Formtief':'lässt in der Form nach'} (Form ${vz(p.form)})${p.charakter==='Launisch'?', typisch für einen launischen Spieler':''}.`, p.form>fVor ? 'plus' : 'minus');
    } else {
      const konnte = einsatzbereit(S, p); // verletzt oder gesperrt: zählt nicht als Bankplatz, also auch keine Beschwerde
      p.stamm = Math.max(0, p.stamm-2); if(konnte) p.bank++;
      if(p.form!==0 && Math.random()<0.3) p.form -= Math.sign(p.form);
      const geduld = geduldBank(p);
      if(konnte && p.bank>=geduld && p.staerke>=schnitt && (p.bank-geduld)%2===0 && p.moral>-3){
        p.moral--; msg(`${name(p)} ist unzufrieden: seit ${p.bank} Spielen nicht eingesetzt (Moral ${MORAL[p.moral]}). Ein Einsatz hebt die Stimmung.`, 'gespraech');
      } else if(p.moral!==0 && Math.random()<0.15*(p.moral<0 ? ohneFuehrung : 1)) p.moral -= Math.sign(p.moral);
    }
    p.moral = begrenzt(p.moral,-3,3);
  });
  if(moralAuf) msg(`Nach dem Sieg steigt bei ${moralAuf===1?'einem Spieler':moralAuf+' Spielern'} die Moral.`, 'plus');
  if(moralAb) msg(`Nach der Niederlage sinkt bei ${moralAb===1?'einem Spieler':moralAb+' Spielern'} die Moral.`, 'minus');
}

// Trainingspunkte einer Halbserie, wie sie bei der Auf- und Abwertung zählen: Über der Grenze bringt mehr Training nur noch wenig
const tpWirksam = tp => { const {satt, sattRest} = BALANCE.training; return Math.min(tp, satt) + Math.max(0, tp-satt)*sattRest; };
const tpSatt = p => (p.tp||0)>=BALANCE.training.satt;
// Auf- und Abwertungsrunde (Winterpause und Saisonende): alle eigenen Spieler in Kaderreihenfolge
function aufAbwertung(S, titel, spieltage){
  const teil = spieltage/17; // die Teile vor und nach der Winterpause sind verschieden lang, die Schwellen für Einsätze wachsen mit
  const listen = {}; S.manager.forEach(m=> listen[m.verein] = []);
  S.spieler.forEach(p=>{
    const a = p.alter;
    let d = a<=21 ? 2 : a<=24 ? 1 : a<=29 ? 0 : a<=32 ? -1 : -2.5;
    if(a<27) d += (p.talent-3)*0.8;
    if(p.charakter==='Ehrgeizig') d += 0.7;
    if(a<29 && p.einsaetzeHalb>=10*teil) d += 0.8;
    if(a<29 && p.einsaetzeHalb<=2*teil) d -= 0.5;
    if(p.leihe && a<=BALANCE.leihe.entwicklungAlter && p.einsaetzeHalb>=BALANCE.leihe.entwicklungSpiele*Math.min(1, teil)) d += BALANCE.leihe.entwicklung;
    // Computervereine haben keine Trainingswoche, ihre Spieler bekommen pauschal Trainingspunkte
    const tp = istMensch(S, p.verein) ? p.tp||0 : Math.max(p.tp||0, BALANCE.training.computer*(0.15+p.talent*0.05));
    d += tpWirksam(tp*(a<=21 && !istMensch(S, p.verein) && p.verein[0]==='v' ? 1+BALANCE.coach.ki.tal*coachMehr(S, vereinVon(S,p.verein), 'tal') : 1))*BALANCE.training.entwicklung*(a<=24 ? 1.3 : a>=30 ? 0.6 : 1); if(p.tp) p.tp = 0;
    d += gauss()*1.3;
    let n = Math.round(p.staerke + d);
    if(n>p.staerke) n = Math.min(n, Math.max(p.staerke, p.potenzial));
    n = begrenzt(n,30,95);
    [p.verein, p.leihe && p.leihe.von].forEach(vid=>{ if(listen[vid]) listen[vid].push([p.id,p.staerke,n,ORD[p.pos],vid===p.verein ? p.itn||0 : 0]); }); // Verliehene auch beim Stammverein
    delete p.itn; p.staerke = n; p.einsaetzeHalb = 0;
  });
  jederManager(S, m=>{ const liste = listen[m.verein].sort((x,y)=>x[3]-y[3] || y[1]-x[1]);
    S.bericht = {titel, liste:liste.map(([id,alt,neu,,schichten])=>schichten ? [id,alt,neu,schichten] : [id,alt,neu]), neu:true, gezeigt:0}; });
}

// ----- Trainingswoche des aktiven Managers: Montag bis Freitag, jeder Tag wird einzeln gerechnet -----
// S.woche = {t, wurf, tage:[{e: Haupteinheit, mehr: Zusatzeinheiten (falls es welche gab), text, fr: Frische der Elf, ev:[{typ, text, pid}]}]}. Spielstände bis Version 13 haben stattdessen
// {t, texte}, dort war die Woche immer schon ganz gelaufen.
const wocheDa = S => !!S.woche && S.woche.t===S.spieltag;
const wocheFertig = S => wocheDa(S) && (!S.woche.tage || S.woche.tage.length>=5);
const wocheBereit = S => (wocheFertig(S) || pokalHalt(S)) && !terminFaellig(S) && !vorfallOffen(S); // Jetzt kann angepfiffen werden
const wocheLaeuft = S => wocheDa(S) && !wocheFertig(S);
// Plan mit den Einheiten, die an den gelaufenen Tagen wirklich dran waren
const planJetzt = S => trainingVon(S).plan.map((e,i)=> wocheLaeuft(S) && S.woche.tage[i] ? S.woche.tage[i].e : i===2 && !wocheFertig(S) && pokalSpielAm(S, S.eigen, S.spieltag) ? 'pokal' : i===jugendtagAm(S, S.spieltag + (wocheFertig(S) ? 1 : 0)) ? 'jugendtag' : e);
const trainingVon = S => S.training || (S.training = {plan:['erholung','spielform','athletik','spezial','erholung'], sf:'tempo'});
const notizTage = () => { const [a,b] = BALANCE.notizen.tag, i = ganz(0,4); return Math.random()<a ? Math.random()<b ? [i, (i+ganz(2,3))%5] : [i] : []; }; // Tage mit einer Randnotiz
function wocheBeginnen(S){
  meldungenAblegen(S); vorstandWoche(S);
  const st = stabVon(S).training, ev = [];
  delete S.gespraeche; S.tw = {sp:0, at:0};
  termineAufraeumen(S);
  if(st && S.stab.auto){ const v = planVorschlag(S); planSetzen(S, v); ev.push({typ:'stab', text:`${STAB.training.namen[st-1]} hat die Woche geplant: ${v.tage.map((e,i)=>einheitenName(e, v.mehr[i])).join(', ')}.`}); }
  ev.push(...medWoche(S), ...belWoche(S), ...itWoche(S));
  spielerVon(S,S.eigen).forEach(p=>{ if(p.verl>0) p.frische = Math.min(100, p.frische + BALANCE.training.frische.erholung[0]); });
  // An welchem Tag etwas passieren kann, steht am Montag fest, ob es passiert, entscheidet sich am Tag selbst
  S.woche = {t:S.spieltag, wurf:{post:ganz(1,3), krank:ganz(0,4), knoechel:ganz(0,4), glanz:ganz(0,4), spaet:ganz(0,4), wunsch:ganz(1,4), notiz:notizTage(), vorfall:vorfallTag(S)}, tage:[]};
  return ev;
}
// Die gleiche Einheit wirkt in einer Woche jedes weitere Mal schwächer: Wert der n-ten (ab 0) und Summe der ersten n
const nteWirkung = (liste, n) => liste ? liste[Math.min(n, liste.length-1)] : 0;
const wirkungBis = (liste, n) => { let x = 0; for(let i=0;i<n;i++) x += nteWirkung(liste, i); return x; };
// Spezialtraining eines Spielers, f: wie viele Einheiten. Liefert true, wenn er eine Stufe aufsteigt
function spezialLernen(p, k, f){
  const stufe = sfStufe(p,k); if(stufe>=3) return false;
  p.sfp = p.sfp || {}; p.sfp[k] = (p.sfp[k]||0) + (0.5 + p.talent*0.25)*(p.charakter==='Ehrgeizig'?1.3:1)*(p.alter>=31?0.6:1)*f;
  if(p.sfp[k] < BALANCE.spezial.schwelle*(stufe+1)) return false;
  p.sfp[k] = 0; p.sf = p.sf||{}; p.sf[k] = stufe+1; return true;
}
// Ein ganzer Tag: Haupteinheit e und Zusatzeinheiten mehr, danach die Extraschichten einzelner Spieler
function trainingstag(S, e, mehr, melden){
  const st = stabVon(S).training, kader = spielerVon(S,S.eigen), vorher = (S.woche && S.woche.tage)||[], heute_ = {e, mehr:[]};
  const X = {tf:1 + BALANCE.stab.trainerBonus*st + hausWirkung(vereinVon(S,S.eigen),'training'), schutz:(1-BALANCE.stab.trainerSchutz*st)*vorbeugung(S, S.eigen), kader, elf:vereinVon(S,S.eigen).elf, melden,
    einzel:new Set(betreute(S, S.eigen).map(p=>p.id)), last:new Map(kader.map(p=>[p.id, belastungVon(S,p)]))}; // steht vor dem Training fest
  const mit = [belElfAnteil(S), belElfAnteil(S, true)];
  einheitRechnen(S, e, false, {...X, mit:mit[0], nr:einheitNr(vorher, e, false), n:pensumTag(e)===1 ? pensumBis(vorher)+1 : 0});
  mehr.forEach(z=>{ const tage = [...vorher, heute_]; einheitRechnen(S, z, true, {...X, mit:mit[1], nr:einheitNr(tage, z, true), n:pensumBis(tage)+1}); heute_.mehr.push(z); });
  einzelnTag(S, e, vorher.filter(x=>itHarterTag(x.e)).length, p=>!(p.verl>0) && !X.einzel.has(p.id) && belAnteil(X.last.get(p.id))>0, X.schutz, melden);
}
// Eine Einheit für den ganzen Kader. zusatz: Nachmittag oder Abend, nr: die wievielte gleiche, n: die wievielte Einheit der Woche überhaupt
function einheitRechnen(S, e, zusatz, {tf, schutz, kader, elf, melden, einzel, last, mit, nr, n}){
  const T = S.training, b = BALANCE.training, nm = p => `${p.vorname} ${p.name}`, hart = itHarterTag(e), fr = einheitFrische(e, nr, zusatz), extra = n ? pensumKosten(n) : 0;
  const teil = p => hart ? belAnteil(last.get(p.id), zusatz) : 1, feld = {spielform:'sp', athletik:'at', angriff:'an', abwehr:'ab', standards:'st', video:'vi', stabil:'pr'}[e]; let froh = 0, sauer = 0;
  if(e==='mplan' && !epUeben(S, hart ? mit : 1)) melden('stab', 'Auf dem Zettel stand „Matchplan einstudieren“, nur gibt es keinen. Die Mannschaft spielt Fußballtennis.');
  if(feld) S.tw[feld] = (S.tw[feld]||0) + (hart ? mit : 1);
  kader.forEach(p=>{
    if(p.verl>0) return;
    const einzeln = e!=='pokal' && einzel.has(p.id), voll = last.get(p.id)==='voll'; // Einzelbetreuung: mehr Erholung, dafür kein Training mit der Mannschaft
    if(zusatz && hart && (einzeln || !voll)) return; // wer kürzertritt, hat nachmittags frei
    p.frische = begrenzt(Math.round(p.frische + (einzeln ? Math.max(0, fr) + (zusatz ? 0 : BALANCE.medizin.frische) : hart && !voll ? BALANCE.belastung.frische[last.get(p.id)][e] : fr) - (einzeln || hart && !voll ? 0 : extra)), 0, 100);
    if(einzeln && e!=='frei' && e!=='team' || !teil(p)) return;
    if(e==='spielform' && elf.includes(p.id)) p.stamm = Math.min(10, p.stamm + b.stamm*teil(p));
    if(e==='athletik'){ p.tp = (p.tp||0) + (0.15 + p.talent*0.05)*tf*teil(p)*(zusatz ? b.zusatz.athletik : 1);
      if(Math.random() < b.verletzung*schutz*verlRisiko(p)*teil(p)){ const art = verletzen(S, p, gewichtet([[1,70],[2,25],[3,5]]));
        melden('verletzt', `${nm(p)} hat sich bei der Athletik leicht verletzt (${art}) und fällt ${spieleText(p.verl)} aus.`, p); return; } }
    if(extra && hart && voll && Math.random() < b.pensum.verletzung*schutz*verlRisiko(p)){ const art = verletzen(S, p, gewichtet([[1,70],[2,25],[3,5]]));
      melden('verletzt', `Eine Einheit zu viel: ${nm(p)} verletzt sich im Training (${art}) und fällt ${spieleText(p.verl)} aus.`, p); return; }
    if(e==='frei' && p.moral<3 && Math.random() < nteWirkung(b.moral, nr)*(p.moral<0 ? b.moralSauer : 1)){ p.moral++; froh++; }
    if(e==='team' && p.moral<1 && Math.random() < nteWirkung(b.teamMoral, nr)*(p.moral<0 ? b.moralSauer : 1)){ p.moral++; froh++; }
    if(n>=b.pensum.murrenAb && p.moral>-3 && p.charakter!=='Ehrgeizig' && Math.random() < b.pensum.murren){ p.moral--; sauer++; }
    if(e==='spezial' && SF[T.sf][1].includes(GRUPPE[p.pos])){
      if(spezialLernen(p, T.sf, tf*teil(p))){ melden('plus', `${nm(p)} verbessert ${SF[T.sf][0]} auf Stufe ${p.sf[T.sf]}.`, p); }
    }
  });
  if(froh) melden('plus', `${e==='team' ? 'Der Teamabend' : 'Der freie Tag'} tut gut: Bei ${froh===1?'einem Spieler':froh+' Spielern'} steigt die Moral.`);
  if(sauer) melden('minus', `Die ${n}. Einheit der Woche. In der Kabine wird gemurrt, bei ${sauer===1?'einem Spieler':sauer+' Spielern'} sinkt die Moral.`);
}
// Rechnet den nächsten Tag der Woche; gibt ihn zurück oder null, wenn die Woche vorbei ist
function wochenTag(S){
  if(S.spieltag>SPIELTAGE || S.live || wocheFertig(S) || pokalHalt(S)) return null;
  planungNachholen(S); winterNachholen(S);
  if(wocheDa(S)) termineAufraeumen(S);
  const start = wocheDa(S) ? [] : wocheBeginnen(S), W = S.woche, i = W.tage.length, e = planJetzt(S)[i], mehr = mehrJetzt(S)[i], v = vereinVon(S,S.eigen), ev = start.slice();
  start.forEach(x=> S.nachrichten.push({t:S.spieltag, text:x.text, typ:x.typ, tag:i}));
  const melden = (typ, text, p) => { ev.push({typ, text, pid:p && p.id}); S.nachrichten.push({t:S.spieltag, text, typ, tag:i}); };
  const fangen = (typ, f) => { const n = S.nachrichten.length; f(); S.nachrichten.slice(n).forEach(x=>{ x.typ = typ; x.tag = i; ev.push({typ, text:x.text}); }); };
  if(i===0){
    if(BALANCE.transferFenster.some(([a])=>a===S.spieltag)) melden('markt', 'Das Transferfenster ist jetzt offen.');
    else if(BALANCE.transferFenster.some(([,c])=>c===S.spieltag)) melden('markt', 'Letzte Woche im Transferfenster. Nach dem Spieltag schließt es, und für einen Kauf brauchst du zwei Gespräche an zwei Tagen.');
    fangen('fans', ()=>fansWochenstart(S, v));
    const presse = presseWoche(S); if(presse) melden('presseruf', presse);
    privatWoche(S, melden);
    kabineWoche(S, melden);
  }
  if(i===W.wurf.post) fangen('post', ()=>fanpostWuerfeln(S, v));
  trainingstag(S, e, mehr, melden);
  if(e==='jugendtag') melden('jugend', jugendtagLaufen(S, v));
  const kader = spielerVon(S,S.eigen).filter(p=>!fehltHeute(S,p)), nm = p => `${p.vorname} ${p.name}`;
  const zufallsfall = (k, chance, wer, f, training) => { if(i!==W.wurf[k]) return;
    if(training && ruhigerTag(e)){ if(i<4) W.wurf[k]++; return; } // am freien Tag trainiert niemand, dann vielleicht morgen
    if(Math.random()<chance && wer.length) f(wahl(wer)); };
  zufallsfall('krank', 0.15, kader, p=>{ p.frische = Math.max(0, p.frische-15); melden('krank', `${wahl([`${nm(p)} ist erkältet und angeschlagen`,`${nm(p)} niest seit dem Frühstück und trainiert mit Schal`,`${nm(p)} hat Schnupfen. Der Rest der Kabine rückt einen Spind weiter`])} (Frische ${Math.round(p.frische)}).`, p); });
  zufallsfall('knoechel', 0.06, kader, p=>{ verletzen(S, p, 1); p.vl.a = 'Knöchelprellung'; melden('verletzt', `${nm(p)} ${wahl(['hat sich beim Freizeitkick am Knöchel verletzt','ist auf der Kellertreppe umgeknickt','ist beim Aussteigen aus dem Auto umgeknickt, es stand noch','wollte dem Nachbarskind einen Trick zeigen und ist umgeknickt'])} und fällt für das Spiel aus.`, p); });
  zufallsfall('glanz', 0.12, kader.filter(p=>p.form<3), p=>{ p.form++; melden('plus', `${nm(p)} ${wahl(['glänzt im Training','trifft im Training alles, auch das, was er gar nicht wollte','spielt im Training so gut, dass die anderen nach den Schuhen fragen'])} (Form ${vz(p.form)}).`, p); }, true);
  zufallsfall('spaet', 0.08, kader.filter(p=>['Launisch','Egoist'].includes(p.charakter) && p.form>-3), p=>{ p.form--; melden('minus', `${nm(p)} ${wahl(['kommt zu spät zum Training und wirkt lustlos','kommt zu spät zum Training. Schuld war der Wecker, dann der Verkehr, dann die Uhr in der Kabine','trabt beim Warmlaufen so gemütlich, dass ihn der Rasenmäher überholt'])} (Form ${vz(p.form)}).`, p); }, true);
  if(!termineVon(S).some(x=>x.t===S.spieltag && x.tag===i)) zufallsfall('wunsch', BALANCE.gespraechswunsch, kader.filter(p=>p.moral<=-2 && !terminVon(S,p.id,'einzel')), p=>{ W.will = p.id; melden('gespraech', `${nm(p)} ist ${MORAL[p.moral]} und möchte mit dir reden.`, p); });
  vorverkaufTag(S, v, i).forEach(sp=> melden('stadion', `Ausverkauft! Für das ${istPokal(sp) ? 'Pokalspiel' : istDerby(v, vereinVon(S,sp.g)) ? 'Derby' : 'Heimspiel'} gegen ${vereinVon(S,sp.g).name} gibt es keine Karten mehr.`));
  if((W.wurf.notiz||[]).includes(i)){ const text = notizTag(S, e); if(text) melden('notiz', text); }
  if(i===BALANCE.privat.tag) melden('privat', privatAbend(S));
  if(i===W.wurf.vorfall){ const x = vorfallEintritt(S); if(x) melden('vorfall', `${x.titel}. Das musst du entscheiden.`); }
  const m = spielerMap(S), elf = v.elf.map(id=>m[id]).filter(Boolean);
  termineOffen(S).filter(x=>x.t===S.spieltag && x.tag===i).forEach(x=> ev.push({typ:'termin', text:`${terminName(S, x)}.`, pid:x.pid, art:terminArt(x)}));
  const tag = {e, ...(mehr.length ? {mehr} : {}), text:[wahl(TRAININGSTEXT[e]), ...mehr.map(z=>wahl(ZUSATZTEXT[z]))].join(' '), fr:Math.round(elf.reduce((a,p)=>a+p.frische,0)/Math.max(1,elf.length)), ev};
  W.tage.push(tag); if(W.tage.length===5) coachWoche(S);
  return tag;
}
// ----- Assistenten -----
// Wie schwer wird der Gegner am Spieltag t? Unterschied der besten Elf in Stärkepunkten, mit Heimvorteil und Schwierigkeitsgrad. null ohne Ligaspiel
function gegnerLage(S, t, elf){
  const sp = S.spiele.find(x=>x.t===t && (x.h===S.eigen || x.g===S.eigen)); if(!sp || !elf.length) return null;
  const heim = sp.h===S.eigen, gid = heim ? sp.g : sp.h, b = BALANCE, schnitt = ps => ps.reduce((a,p)=>a+p.staerke,0)/Math.max(1,ps.length);
  const gElf = spielerVon(S,gid).filter(p=>!fehltHeute(S,p)).sort((x,y)=>y.staerke-x.staerke).slice(0,11);
  const d = schnitt(elf)*(b.schwierigkeit[S.stufe||'mittel']||1) - schnitt(gElf) + (heim ? 1 : -1)*b.trainer.heim;
  return {name:vereinVon(S,gid).name, heim, d, art: d>=b.trainer.klar ? 'leicht' : d<=-b.trainer.klar ? 'stark' : 'eng'};
}
// Welche Fähigkeit bringt der Elf am meisten? Wirkung einer Stufe auf Angriff und Abwehr mal Fortschritt bis dahin.
// Freistoß und Reflexe zählen nur beim Besten der Elf, dort lohnt sich deshalb nur, wer die Mannschaft wirklich weiterbringt
function spezialWahl(S, elf, rolle, tk){
  const b = BALANCE, z = b.spezial, G = p => GRUPPE[rolle[p.id]||p.pos], platz = p => rolle[p.id]||p.pos;
  const summe = g => elf.reduce((a,p)=>a+p.staerke*(g[platz(p)]||0),0)||1, A = summe(b.gewichtAngriff), D = summe(b.gewichtAbwehr);
  const zurTaktik = {tempo:tk.sw==='konter', passspiel:tk.sw==='kurzpass', kopfball:tk.sw==='fluegel', zweikampf:tk.pr==1};
  let best = null;
  for(const k in SF){
    const hoechste = Math.max(0, ...elf.map(p=>sfStufe(p,k))); let w = 0, kopf = null;
    elf.forEach(p=>{ const stufe = sfStufe(p,k); if(stufe>=3 || !SF[k][1].includes(GRUPPE[p.pos])) return;
      const jeEinheit = (0.5 + p.talent*0.25)*(p.charakter==='Ehrgeizig'?1.3:1)*(p.alter>=31?0.6:1)*(1 + b.stab.trainerBonus*stabVon(S).training);
      const rest = Math.max(jeEinheit, z.schwelle*(stufe+1) - ((p.sfp||{})[k]||0)), tempo = jeEinheit/rest;
      const an = z.stufe*p.staerke*(b.gewichtAngriff[platz(p)]||0)/A, ab = z.stufe*p.staerke*(b.gewichtAbwehr[platz(p)]||0)/D;
      let n = k==='freistoss' ? (stufe+1>hoechste ? z.freistoss : 0) : k==='reflexe' ? 1.5*ab : k==='zweikampf' ? ab : k==='kopfball' ? (G(p)==='AB' ? ab : an) : an;
      if(zurTaktik[k]) n += z.taktik;
      if(k==='freistoss') w = Math.max(w, n*tempo); else w += n*tempo;
      if(n>0 && (!kopf || rest/jeEinheit<kopf.n)) kopf = {p, n:rest/jeEinheit, stufe:stufe+1};
    });
    if(!best || w>best.w) best = {k, w, kopf, taktik:!!zurTaktik[k]};
  }
  return best;
}
// Trainingsassistent: vergibt die Tage der Woche einzeln an die Einheit, die gerade am meisten bringt. Jede weitere gleiche Einheit bringt weniger.
// Gelaufene Tage bleiben stehen. Stufe 1 sieht Frische, Gegner und Pokal, Stufe 2 auch Eingespieltheit und Fähigkeiten, Stufe 3 auch schlecht gelaunte Spieler und Talente.
// Gewichte: BALANCE.trainer. Gibt {plan, mehr, tage, sf, gruende} zurück, tage nennt für die Anzeige auch das Pokalspiel
function planVorschlag(S){
  const st = Math.max(1, stabVon(S).training), b = BALANCE.trainer, v = vereinVon(S,S.eigen), kader = spielerVon(S,S.eigen), m = spielerMap(S), gruende = [];
  const danach = wocheFertig(S), t = S.spieltag + (danach ? 1 : 0), fest = wocheLaeuft(S) ? S.woche.tage.map(x=>x.e) : [];
  const elf = v.elf.map(id=>m[id]).filter(p=>p && !fehltHeute(S,p)), schnitt = f => elf.reduce((a,p)=>a+f(p),0)/Math.max(1,elf.length);
  const pokal = !!pokalSpielAm(S, S.eigen, t), pokalKommt = pokal && fest.length<3, jt = jugendtagAm(S, t), jtKommt = jt>=fest.length, geg = gegnerLage(S, t, elf), art = geg ? geg.art : 'eng';
  let fr = schnitt(p=>p.frische); const stamm = schnitt(p=>p.stamm);
  if(danach) fr += BALANCE.frischeErholung + (100-fr)*BALANCE.erholungMuede - BALANCE.frischeKosten; // das Spiel kommt noch davor
  const fehlt = begrenzt(b.frischeZiel + b.zielGegner[art] + (pokalKommt ? b.zielPokal : 0) - fr, -b.frischeGrenze, b.frischeGrenze);
  const sauer = st>=3 ? kader.filter(p=>p.moral<0).length : 0;
  const laune = kader.reduce((a,p)=>a+p.moral,0)/Math.max(1,kader.length);
  const talente = st>=3 ? kader.filter(p=>p.alter<=24 && p.potenzial-p.staerke>=5).length : 0;
  const spez = st>=2 ? spezialWahl(S, elf, feldRollen(S,v,m), taktikVon(v)) : null, kurzDavor = !!(spez && spez.kopf && spez.kopf.n<=1);
  const wert = {
    erholung: b.grund.erholung + fehlt*b.muede,
    spielform: b.grund.spielform + b.spielformGegner[art] + (st>=2 ? Math.max(0, b.stammZiel-stamm)*b.stamm : 0),
    athletik: b.grund.athletik + b.athletikGegner[art] - fehlt*b.muedeAthletik + talente*b.talent,
    spezial: b.grund.spezial + (kurzDavor ? b.kurzDavor : 0),
    frei: b.grund.frei + (b.moralZiel-laune)*b.moral + sauer*b.sauer};
  const n = {}; fest.forEach(e=> n[e] = (n[e]||0)+1);
  const neu = [], offen = 5 - fest.length - (pokalKommt ? 1 : 0) - (jtKommt ? 1 : 0);
  for(let i=0;i<offen;i++){
    const e = Object.keys(wert).filter(k=>!(k==='athletik' && pokal) && !(k==='frei' && n.frei)).sort((x,y)=>(wert[y]-(n[y]||0)*b.nochmal[y])-(wert[x]-(n[x]||0)*b.nochmal[x]))[0];
    n[e] = (n[e]||0)+1; neu.push(e);
  }
  if(!(n.erholung||n.frei) && neu.length){ const e = neu.pop(); n[e]--; n.erholung = 1; neu.push('erholung'); } // ein ruhiger Tag je Woche muss sein
  // Reihenfolge: ruhig in die Woche, Belastung in die Mitte, Spielform kurz vor dem Spiel, am Ende noch einmal ruhig. Vor dem Pokal hilft die Spielform gleich zweimal
  const nimm = (...arten) => { for(const e of arten){ const i = neu.indexOf(e); if(i>=0) return neu.splice(i,1)[0]; } return neu.shift(); };
  const folge = pokalKommt ? [['erholung','frei','spielform'],['spielform','spezial','erholung'],null,['erholung','frei','spezial'],['spezial','spielform','erholung']]
    : [['erholung','spezial','athletik'],['athletik','spezial','spielform'],['athletik','spezial','spielform'],['spielform','spezial','athletik'],['frei','erholung','spielform','spezial']];
  const tage = fest.slice(), ruhe = !pokalKommt && !(jtKommt && jt===4) && fest.length<4 && neu.length>1 ? ['frei','erholung'].map(e=>neu.lastIndexOf(e)).find(i=>i>=0) : undefined;
  const schluss = ruhe===undefined ? null : neu.splice(ruhe,1)[0]; // der Freitag bekommt zuerst seine Ruhe
  for(let i=fest.length;i<5;i++) tage.push(pokalKommt && i===2 ? 'pokal' : jtKommt && i===jt ? 'jugendtag' : i===4 && schluss ? schluss : nimm(...folge[i]));
  // Die zweite Spielform bringt nur noch wenig. Ab Stufe 2 wird aus der ersten gezieltes Üben, je nach Gegner vorn oder hinten
  if(st>=2 && n.spielform>1 && stamm>=b.stammZiel-1){ const i = tage.findIndex((e,k)=>k>=fest.length && e==='spielform'), neu_ = art==='stark' ? 'abwehr' : 'angriff'; if(i>=0){ tage[i] = neu_; n.spielform--; n[neu_] = (n[neu_]||0)+1; } }
  const mehr = zusatzVorschlag(S, tage, fest, {st, fehlt, art, sauer, pokal}), dazu = mehr.slice(fest.length).flat();
  // Begründung: nur, was im Plan auch zu sehen ist
  const f = Math.round(fr), ruhig = (n.erholung||0)+(n.frei||0);
  if(pokalKommt) gruende.push(`Am Mittwoch ist Pokal (Frische ${f}), deshalb keine Athletik${n.spielform && tage[1]==='spielform' ? '. Die Spielform am Dienstag hilft in beiden Spielen' : ''}.`);
  else gruende.push(fehlt>=b.deutlich && ruhig>=2 ? `Die Elf ist müde (Frische ${f}), deshalb ${ruhig} ruhige Tage.` : fehlt<=-b.deutlich && !pokal ? `Die Elf ist frisch (${f}) und verträgt Belastung.` : `Frische ${f}, das passt für diese Woche.`);
  if(geg){ const wo = `${geg.heim ? 'zu Hause gegen' : 'auswärts bei'} ${geg.name}`;
    gruende.push(art==='leicht' ? `Es geht ${wo}, da sind wir klar stärker${n.athletik ? '. Zeit, in die Athletik zu investieren' : ''}.`
      : art==='stark' ? `Es geht ${wo}, die sind stärker${n.spielform ? ', deshalb zählt die Vorbereitung auf das Spiel' : ''}.`
      : `Es geht ${wo}, das wird eng${n.spielform>1 ? `, deshalb ${n.spielform}-mal Spielform` : ''}.`); }
  if(n.angriff) gruende.push('Angriffsspiel, weil vorn etwas zu holen ist.');
  if(n.abwehr) gruende.push('Abwehrarbeit, damit hinten weniger anbrennt.');
  if(dazu.length) gruende.push(`Dazu ${dazu.length===1 ? 'eine Zusatzeinheit' : dazu.length+' Zusatzeinheiten'} (${dazu.map(x=>EINHEIT[x]).join(', ')}), das Pensum bleibt normal.`);
  if(st>=2 && stamm<b.stammZiel-1 && n.spielform) gruende.push('Die Elf ist wenig eingespielt, Spielform hilft.');
  if(n.frei) gruende.push(sauer>=3 ? `${sauer} Spieler sind schlecht gelaunt, ein freier Tag hebt die Stimmung.` : 'Ein freier Tag hebt die Moral.');
  if(talente>=3 && n.athletik) gruende.push(`${talente} Talente haben noch Luft nach oben, Athletik bringt sie voran.`);
  const sf = spez ? spez.k : (S.training||{}).sf || 'tempo';
  if(spez && n.spezial){ const k = spez.kopf, name = SF[sf][0];
    gruende.push(`Spezialtraining ${name}: ${k && k.n<=2 ? `${k.p.vorname} ${k.p.name} steht kurz vor Stufe ${k.stufe}.` : spez.taktik ? 'Das passt zu deiner Taktik.' : 'Das bringt der Elf im Moment am meisten.'}`); }
  return {plan:tage.map(e=>e==='pokal' || e==='jugendtag' ? 'erholung' : e), mehr, tage, sf, gruende};
}
// Scout: probiert Taktiken gegen den nächsten Gegner durch und empfiehlt die beste
function scoutEmpfehlung(S){
  const st = stabVon(S).scout; if(st<2) return null;
  const ich = vereinVon(S,S.eigen), T = taktikVon(ich), alt = JSON.parse(JSON.stringify(T));
  const wert = r => r.prognose[0] - r.prognose[2];
  const jetzt = gegnerBericht(S); if(!jetzt) return null;
  let best = null;
  const mann = st>=3 ? {} : alt.mann||{}; // der Spitzenscout empfiehlt auch die Manndeckung und ersetzt damit die eigene
  jetzt.G.lagen = {};
  const mds = st>=3 ? [null, ...jetzt.G.elf.filter(p=>p.pos!=='TW').sort((a,c)=>heute(c)-heute(a)).slice(0,2).map(p=>p.id)] : [alt.md||null];
  for(const sw of Object.keys(TAKTIK.sw)) for(const pr of [-1,0,1]) for(const aus of [-2,-1,0,1,2]) for(const af of (st>=3?[0,1]:[alt.af||0])) for(const ei of (st>=3?[0,1]:[alt.ei||0])) for(const md of mds){
    Object.assign(T, {sw, pr, af, ei, md, mann, ausrichtung:aus});
    const r = gegnerBericht(S, jetzt.G), w = wert(r) - (ei?0.015:0) - (pr===1?0.01:0) - Math.abs(aus)*0.003;
    if(!best || w>best.w) best = {w, tk:{sw, pr, af, ei, md, mann:{...mann}, ausrichtung:aus}, prog:r.prognose};
  }
  Object.keys(T).forEach(k=>delete T[k]); Object.assign(T, alt);
  return {...best, progJetzt:jetzt.prognose};
}
// Scout: Transfertipps, beste Verstärkung je Euro im Rahmen des freien Geldes
function transferTipps(S){
  const st = stabVon(S).scout; if(!st) return [];
  const kader = spielerVon(S,S.eigen), frei = freiesGeld(S);
  return (S.markt||[]).map(e=>{ const p = S.spieler.find(x=>x.id===e.id); if(!p || p.verein===S.eigen || e.preis>frei || (e.vh && e.vh.phase==='aus')) return null;
    const ps = kader.map(q=>q.staerke*eignung(q,p.pos)).sort((a,c)=>c-a), ref = ps[BEDARF[p.pos]-1] ?? 30;
    const plus = p.staerke-ref + (st>=3 ? Math.max(0,p.potenzial-p.staerke)*0.3 : 0);
    return plus>0 ? {e, p, plus, w:plus/(e.preis/1e6+0.5)} : null; }).filter(Boolean).sort((a,c)=>c.w-a.w).slice(0, st+1);
}
// ----- Spielergespräche: Ablauf und Termine in js/termine.js -----
// Chance, dass er dieses Angebot zur Verlängerung annimmt
function vertragWille(S, p, jahre, gehalt, kl){
  const ford = vertragForderung(S,p);
  return begrenzt(0.6 + p.moral*0.08 - (p.bank>=3?0.15:0) + (gehalt/ford-1 + klSumme(S, p, kl, ford, jahre))*1.8 - laufzeitAbzug(p, jahre, verlaengerungWunsch(S,p))*1.5, 0.03, 0.97);
}
function gespraechFuehren(S, p, art, jahre, gehalt, kl){
  const nm = `${p.vorname} ${p.name}`, w = gespraechWirkung(S, p)*privatFaktor(S);
  if(art==='loben'){ const ok = Math.random() < (p.moral>=2 ? 0.3 : 0.65) * (p.charakter==='Egoist' ? 1.2 : 1) * w;
    if(ok){ p.moral = Math.min(3, p.moral+1); return `${nm} freut sich über das Lob. Moral jetzt ${MORAL[p.moral]}.${lobStrahlt(S, p)}`; } return `${nm} nimmt das Lob zur Kenntnis.`; }
  if(art==='kritik'){ const r = Math.random(), gut = p.charakter==='Ehrgeizig' || p.charakter==='Führungsspieler' ? 0.6 : 0.35, sauer = gut+0.35;
    if(r < gut*w){ p.form = Math.min(3, p.form+1); return `${nm} nimmt die Kritik an und will es zeigen (Form ${vz(p.form)}).`; }
    if(r >= gut && r < sauer){ p.moral = Math.max(-3, p.moral-1); return `${nm} ist beleidigt (Moral ${MORAL[p.moral]}).`; } return `${nm} hört zu, ohne Reaktion.`; }
  if(art==='einsatz'){ if(S.spieltag>SPIELTAGE) return `${nm} winkt ab: Über Einsätze redet ihr, wenn die neue Saison läuft.`;
    if(fehltHeute(S,p)) return `${nm} winkt ab: ${p.verl>0 ? 'Erst muss er wieder fit werden' : 'Erst muss er seine Sperre absitzen'}, dann redet ihr über Einsätze.`;
    const plus = p.bank ? 2 : 1; p.versprechen = S.spieltag; // wer ohnehin spielt, hat weniger davon
    if(Math.random()>=w) return `${nm} nimmt dich beim Wort, wirkt aber wenig beeindruckt. Er rechnet mit seinem Einsatz am ${S.spieltag}. Spieltag.`;
    p.moral = Math.min(3, p.moral+plus); return `${nm} ist erleichtert. Er rechnet fest damit, am ${S.spieltag}. Spieltag zu spielen.`; }
  if(art==='rat' || art==='aussprache') return kabineGespraech(S, p, art, w);
  if(art==='vertrag'){
    const forderung = vertragForderung(S,p), wunsch = verlaengerungWunsch(S,p), wille = vertragWille(S, p, jahre, gehalt, kl);
    if(Math.random() < wille){ p.vertragBis = S.saison + jahre; p.gehalt = gehalt; klAnlegen(p, kl, p.verein, klSaison(S), p.einsaetze-(p.sn ? p.sn[0] : 0)); coachTun(S, 'verh', BALANCE.coach.tun.vertrag);
      return `${nm} verlängert bis ${vertragJahr(p.vertragBis)} für ${(gehalt/1e3).toLocaleString('de-DE')} Tsd. € im Jahr${klLeer(kl) ? '' : `, dazu ${klListe(p, kl).join(', ')}`}.`; }
    return `${nm} lehnt ab. ${klLeer(kl) && gehalt>=forderung ? klWunschText(p)+' ' : ''}${gehalt<forderung ? `Er möchte etwa ${(forderung/1e3).toLocaleString('de-DE')} Tsd. € im Jahr.` : laufzeitAbzug(p, jahre, wunsch) ? `Bei der Laufzeit denkt er an ${jahreText(wunsch)}.` : 'Er will sich noch nicht festlegen, vielleicht hilft bessere Stimmung.'}`;
  }
  return '';
}
const vertragForderung = (S, p) => Math.round(gehaltFuer(p.staerke)*(1.1 - p.moral*0.04 + (p.einsaetzeHalb>=8?0.1:0))/5000)*5000;
// Versprochene Einsätze prüfen
function versprechenPruefen(S, gespielt){
  spielerVon(S,S.eigen).forEach(p=>{ if(p.versprechen && p.versprechen<=S.spieltag){ if(!gespielt.includes(p.id) && einsatzbereit(S, p)){ p.moral = Math.max(-3, p.moral-3); coachTun(S, 'mot', -BALANCE.coach.tun.versprechen);
    S.nachrichten.push({t:S.spieltag, text:`${p.vorname} ${p.name} ist enttäuscht: Der versprochene Einsatz blieb aus (Moral ${MORAL[p.moral]}).`, typ:'gespraech'}); } p.versprechen = null; } });
}

// Spieltag: alle fremden Spiele sofort, das eigene Spiel als Liveticker
// Den Rest der Trainingswoche ohne Halt durchrechnen (nur einmal je Spieltag)
// halt: bei einem fälligen Gesprächstermin stehen bleiben
// und bei einem Vorfall. Ohne Halt entscheidet das Team
function wocheSpielen(S, halt){
  do { if(!halt) vorfallEntscheiden(S); else if(terminFaellig(S) || vorfallOffen(S)) break; } while(wochenTag(S));
  if(!halt) vorfallEntscheiden(S);
  return S.woche;
}
// Vor dem Anpfiff: Computergegner stellen auf, und wer heute fehlt, sitzt dieses Spiel ab
function antreten(S, runde){
  const dabei = new Set(runde.flatMap(sp=>[sp.h,sp.g])), tag = tagNr(S);
  alleVereine(S).forEach(v=>{ if(dabei.has(v.id) && !istMensch(S,v.id)){ const plan = matchplan(S, v); aufstellen(S, v, plan.formation, true, plan.ohne); } });
  S.spieler.concat(pokalSpieler(S)).forEach(p=>{ if(dabei.has(p.verein) && fehltHeute(S,p)){ p.fehlt = tag; sperreAbsitzen(p, sperrJetzt(S, p.verein)); if(p.verl>0) rehaSpiel(S, p); } });
}
// Startet den Spieltag oder, wenn gerade der Pokal dran ist, die Pokalrunde
function spieltagStarten(S){
  const C = dranIn(S), pk = !!C;
  if((S.spieltag>SPIELTAGE && !pk) || amSpieltag(S)) return null; ntVorAnpfiff(S);
  const t = S.spieltag, runde = pk ? C.spiele.filter(sp=>sp.pk===C.runde) : S.spiele.filter(sp=>sp.t===t), liste = pk ? C.spiele : S.spiele; let aufgefuellt = false;
  jederManager(S, (m,i)=>{ if(imEinsatz(S,i) && elfFertigstellen(S) && i===S.aktiv) aufgefuellt = true; });
  const vermutet = {}; jederManager(S, m=>{ vermutet[m.verein] = vermutung(S); }); // vor dem Anpfiff festhalten, wovon jeder ausging
  antreten(S, pk ? runde.filter(sp=>vollGerechnet(S, sp)) : runde);
  const reihe = reihenfolge(S).reverse(), schlange = [];
  [S.aktiv, ...reihe.filter(i=>i!==S.aktiv)].forEach(k=>{ // eigene Spiele als Liveticker, eins nach dem anderen
    const vid = S.manager[k].verein, sp = spielVon(S, vid); if(!sp) return;
    const i = liste.indexOf(sp);
    if(!schlange.some(x=>x.i===i)) schlange.push({i, ...(pk ? {pk:1} : {}), ...(pk && C.w ? {w:C.w} : {}), L:Object.assign(spielStart(S, sp, true), {vermutet:vermutet[vid]}), ohne:managerImSpiel(S, sp).every(j=>S.manager[j].ohne)}); });
  S.schlange = schlange.filter(x=>x.ohne).concat(schlange.filter(x=>!x.ohne));
  S.manager.forEach(m=>{ delete m.ohne; });
  runde.forEach(sp=>{ if(!schlange.some(x=>liste[x.i]===sp)) !pk || vollGerechnet(S, sp) ? spielBerechnen(S, sp) : leichtRechnen(S, sp); });
  while(S.schlange.length && S.schlange[0].ohne){ const x = S.schlange.shift(); S.live = {i:x.i, L:x.L, ...(x.pk ? {pk:1} : {}), ...(x.w ? {w:x.w} : {})}; liveBis(S, Infinity); }
  if(S.schlange.length && managerImSpiel(S, spielZu(S,S.schlange[0])).includes(S.aktiv)){ S.nachspiel = false; naechstesLive(S); }
  return {t, aufgefuellt};
}
// Vor dem Anpfiff für den aktiven Manager: Woche nachholen, Ausfälle ersetzen, unvollständige Elf auffüllen
function elfFertigstellen(S){
  S.nachrichten.forEach(n=>{ if(n.da || n.tag!==undefined || n.t<S.spieltag-1) n.alt = 1; }); // vor der Woche: was sie noch bringt, bleibt neu
  wocheSpielen(S);
  if(!pokalDran(S)) presseAnpfiff(S);
  const t = S.spieltag, eigen = vereinVon(S,S.eigen), m = spielerMap(S);
  if(dauerkartenOffen(S,eigen)) S.nachrichten.push({t, text:dauerkartenVerkaufen(S,eigen,'fair'), typ:'fans'});
  vorverkaufTag(S, eigen, pokalDran(S) ? 1 : 4); // holt nur nach, was die Woche ausgelassen hat
  const ersetzt = [], vergeben = new Set();
  rollenVon(S, eigen, m);
  eigen.elf = eigen.elf.map(id=>{ const p = m[id]; if(!p || !fehltHeute(S,p)) return id;
    const platz = eigen.rolle[id], ers = ersatzFuer(spielerVon(S,S.eigen).filter(q=>!fehltHeute(S,q) && !eigen.elf.includes(q.id) && !vergeben.has(q.id)), platz);
    if(ers){ vergeben.add(ers.id); eigen.rolle[ers.id] = platz; ordnungErben(eigen.ort, taktikVon(eigen), id, ers.id); }
    ersetzt.push(`${p.vorname} ${p.name} fehlt (${sperreHeute(S,p) ? 'gesperrt':'verletzt'})${ers?`, für ihn spielt ${ers.vorname} ${ers.name}`:''}.`);
    return ers ? ers.id : null; }).filter(Boolean);
  const auffuellen = !elfPruefen(S,S.eigen).ok;
  if(auffuellen) aufstellen(S, eigen, eigen.formation);
  S.nachrichten = S.nachrichten.filter(n=>n.t>=t-2);
  ersetzt.forEach(x=> S.nachrichten.push({t, text:x, typ:'elf'}));
  if(auffuellen && mehrere(S)) S.nachrichten.push({t, text:'Die Aufstellung war unvollständig, deshalb hat die beste Elf gespielt.', typ:'elf'});
  return auffuellen;
}
const liveSpiel = S => S.live ? spielZu(S, S.live) : null;
const liveSeite_ = S => liveSpiel(S).h===S.eigen ? 0 : 1;
// Eine Minute weiterspielen; gibt true zurück, wenn das Spiel vorbei ist
function liveMinute(S){
  if(!S.live) return true;
  const L = S.live.L, sp = liveSpiel(S);
  verletzteRaus(L); umbauMelden(S, L);
  if(L.es){ if(!elferSchuss(S, sp, L)) return false; }
  else {
    phase(S, sp, L, L.min+1); titelMinute(S, sp, L);
    if(L.min<spielLaenge(L)) return false;
    if(mitElfmetern(sp)){ verletzteRaus(L); elferStart(S, sp, L); return false; }
  }
  spieltagAbschliessen(S); return true;
}
// ziel Infinity: bis alles entschieden ist, auch durch Verlängerung und Elfmeterschießen
// Mit einer Zielminute hält das Spiel bei einer eigenen Verletzung an, ohne Eingriffe wechselt der Co-Trainer
function liveBis(S, ziel){
  if(S.live && ziel===Infinity){ S.live.L.auto = 1; verletzteErsetzen(S, liveSpiel(S), S.live.L); }
  while(S.live && S.live.L.min<ziel){ liveMinute(S); if(ziel!==Infinity && S.live && verletzteDrin(S.live.L)) break; }
}
function liveTaktik(S, a){
  const sp = liveSpiel(S), L = S.live.L, s = liveSeite_(S);
  if(L.aus[s]===a) return;
  L.aus[s] = a; sp.taktik.push([L.min,s,a]); L.ticker.push([L.min,'taktik',s,a]);
}
function liveTk(S, key, wert){
  const L = S.live.L, s = liveSeite_(S), T = L.tk[s];
  if(T[key]===wert) return;
  T[key] = wert;
  const m = spielerMap(S);
  const text = `ändert die Taktik, ${TAKTIK_NAME[key]}: ${TAKTIK[key][wert]}`;
  L.ticker.push([L.min,'tk',s,text]);
}
function liveWechsel(S, raus, rein){ const L = S.live.L; return wechseln(S, liveSpiel(S), L, liveSeite_(S), raus, rein, L.min); }
function liveFormation(S, f){ const L = S.live.L; umstellen(S, liveSpiel(S), L, liveSeite_(S), f, L.min); }
// Ein Live-Spiel ist aus. War es das letzte, ist der Spieltag für alle zu Ende
function spieltagAbschliessen(S){
  if(S.mini){ ntAbpfiff(S); return; }
  const meins = liveSpiel(S), L = S.live.L;
  spielEnde(S, meins, L);
  if(!istPokal(meins)) managerImSpiel(S, meins).forEach(i=> mitManager(S, i, ()=>{ const g = L.gespielt[meins.h===S.eigen?0:1]; versprechenPruefen(S, g); kabineSpiel(S, g); }));
  S.live = null;
  if(mehrere(S)) S.nachspiel = true;
  if(!(S.schlange||[]).length) istPokal(meins) ? pokaltagAbschliessen(S) : tagAbschliessen(S);
}
function tagAbschliessen(S){
  const t = S.spieltag; if(nmAn(S)){ nmVon(S); nmBis(S, null, true); } // legt die Nationalmannschaften an und holt Versäumtes nach, bevor die nächste Pause kommt
  rueckBauen(S, S.spiele.filter(sp=>sp.t===t), false);
  S.spieler.forEach(p=> p.frische = Math.min(100, Math.round(p.frische + BALANCE.frischeErholung + (100-p.frische)*BALANCE.erholungMuede)));
  jugendSpieltag(S, t); coachSpieltag(S, t);
  jederManager(S, ()=>{ kasseAbrechnen(S, t); klauselSaisonende(S, t); });
  if(t===WINTER) karriereEnden(S);
  // KI-Vereine: grobe Kasse, damit sie Gebote bezahlen können
  const tab = tabelle(S);
  S.vereine.forEach(v=>{ if(!istMensch(S,v.id)) v.konto += Math.round(tvGeldFuer(S, platzVon(tab, v.id))*0.25 + Math.max(0, v.niveau-60)*8000); });
  S.vereine.forEach(v=>stadionTag(S, v));
  weltSpieltag(S, t);
  S.letzterSpieltag = t;
  S.spieltag++;
  jederManager(S, ()=>{ vorvertraegeVollziehen(S); gebote(S); ausstiegPruefen(S); notverkaufPruefen(S); });
  if(t===WINTER || t===SPIELTAGE) weiterMarkt(S);
  freieWoche(S);
  marktAuffrischen(S);
  if(t===WINTER){ aufAbwertung(S,`Auf- und Abwertungen ${zumWinter()}`, WINTER); winterLiga(S); weltEntwickeln(S); weltTausch(S, ganz(...BALANCE.ausland.tauschWinter)); }
  if(t===SPIELTAGE){ aufAbwertung(S,'Auf- und Abwertungen zum Saisonende', SPIELTAGE-WINTER); weltEntwickeln(S); }
  bewerbe(S).forEach(C=>{ delete C.zuletzt; });
  if(t===SPIELTAGE) jederManager(S, ()=>ligaMeldung(S));
  if(!kalUmstellen(S)) freieTage(S);
  pokalPruefen(S); trainerPruefen(S, t);
  if(t===SPIELTAGE) saisonFesthalten(S); // vor der Rückkehr der Leihspieler
  if(!(t===SPIELTAGE && pokalDran(S))) leihenBeenden(S, t); // Stehen Relegation oder Finale noch aus, spielen Leihspieler sie mit
  gaesteHeim(S); jederManager(S, ()=>beobMelden(S));
}
// Einnahmen und Ausgaben des aktiven Managers nach dem Spieltag
// Fernsehgeld je Spieltag nach Tabellenplatz (1 bis 18), im Mittel aller Vereine BALANCE.tvGeld
const tvGeldFuer = (S, platz) => { const n = S.vereine.length; return Math.round((BALANCE.tvGeld + BALANCE.tvPlatz*(1 - 2*(platz-1)/(n-1)))*ligaTeil(S).tv*34/SPIELTAGE/1000)*1000; };
const platzVon = (tab, vid) => tab.findIndex(r=>r.id===vid)+1;
function kasseAbrechnen(S, t){
  const eigen = vereinVon(S,S.eigen), meins = S.spiele.find(sp=>sp.t===t && (sp.h===S.eigen || sp.g===S.eigen));
  spielerVon(S,S.eigen).filter(p=>p.bank===0 && p.frische<50).forEach(p=> S.nachrichten.push({t, text:`${p.vorname} ${p.name} wirkt ausgelaugt (Frische ${p.frische}). Eine Pause hilft.`, typ:'elf'}));
  const buch = (text,betrag,k)=>{ S.buchungen.push({t, text, betrag, k}); eigen.konto += betrag; }, davor = S.buchungen.length;
  const preis = preisGegen(S, eigen, vereinVon(S, meins.h===S.eigen ? meins.g : meins.h));
  const dk = dauerkartenVon(S,eigen), kasse = meins.z-dk; // Dauerkarten sind schon bezahlt
  if(meins.h===S.eigen) buch(`Zuschauer gegen ${vereinVon(S,meins.g).kurz} (${kasse.toLocaleString('de-DE')} zu ${Math.round(vvPreis(meins) || preis)} €${dk?`, dazu ${dk.toLocaleString('de-DE')} Dauerkarten`:''})`, Math.round((meins.vv ? meins.vv.p : kasse*preis)*eintrittFaktor(eigen)), 'Zuschauer');
  stadionAbrechnung(S, eigen, meins, buch);
  fansAbrechnung(S, eigen, meins, buch);
  if(meins.h===S.eigen){ const neu = S.buchungen.slice(davor); heimBilanz(S, eigen, meins, neu, neu[0].betrag); }
  const notiz = notizSpiel(S, meins); if(notiz) S.nachrichten.push({t, text:notiz, typ:'notiz'});
  titelMeldung(S, t);
  const platz = platzVon(tabelle(S), S.eigen);
  buch(`Fernsehgeld (Platz ${platz})`, tvGeldFuer(S, platz), 'Fernsehen');
  if(S.sponsor){ buch(`Sponsor ${S.sponsor.name}`, S.sponsor.fix, 'Sponsor');
    const sieg = (meins.h===S.eigen ? meins.th-meins.tg : meins.tg-meins.th) > 0;
    if(sieg && S.sponsor.sieg) buch(`Siegprämie ${S.sponsor.name}`, S.sponsor.sieg, 'Sponsor');
    if(t===SPIELTAGE && S.sponsor.bonus && platz<=S.sponsor.ziel) buch(`Erfolgsprämie ${S.sponsor.name} für Platz ${platz}`, S.sponsor.bonus, 'Sponsor'); }
  if(eigen.arena) buch(`Stadionname ${arenaName(eigen)}`, eigen.arena.fix, 'Sponsor');
  buch('Gehälter', -Math.round(gehaltKader(S,S.eigen)/SPIELTAGE), 'Gehälter');
  if(gehaltVerliehen(S,S.eigen)) buch('Gehaltsanteil für Verliehene', -Math.round(gehaltVerliehen(S,S.eigen)/SPIELTAGE), 'Gehälter');
  buch('Betriebskosten', -betriebskosten(S), 'Betrieb');
  jugendAbrechnung(S, eigen, buch);
  Object.keys(STAB).forEach(r=>{ const st = stabVon(S)[r]; if(st) buch(`${STAB[r].titel} ${STAB[r].namen[st-1]}`, -BALANCE.stab[r][st], 'Personal'); });
  (S.kredite||[]).forEach(k=>{ const r = Math.min(k.rate, k.rest); k.rest -= r; buch(k.bau?'Rate Baukredit':'Kreditrate', -r, 'Kredit'); });
  S.kredite = (S.kredite||[]).filter(k=>k.rest>0);
  vorfallSpieltag(S, t); // vor dem Vorstand, damit Kosten dieses Tages mitzählen
  vorstandTag(S, meins, buch);
  presseSpieltag(S, meins);
}
function spieltagSpielen(S){ // ohne Eingriffe, für Tests und „Sofort spielen“
  const r = spieltagStarten(S); if(!r) return null;
  liveBis(S, Infinity);
  return r;
}
function tabelle(S){
  const z = {};
  S.vereine.forEach(v=> z[v.id] = {id:v.id, sp:0, s:0, u:0, n:0, tp:0, tm:0, pkt:0});
  S.spiele.forEach(sp=>{
    if(sp.th===null || (amSpieltag(S) && sp.t===S.spieltag)) return;
    const h=z[sp.h], g=z[sp.g];
    h.sp++; g.sp++; h.tp+=sp.th; h.tm+=sp.tg; g.tp+=sp.tg; g.tm+=sp.th;
    if(sp.th>sp.tg){h.s++;g.n++;h.pkt+=3;} else if(sp.th<sp.tg){g.s++;h.n++;g.pkt+=3;} else {h.u++;g.u++;h.pkt++;g.pkt++;}
  });
  S.vereine.forEach(v=>{ z[v.id].pkt -= abzugVon(S, v.id); }); // Strafe für hohe Schulden, js/vorstand.js
  return Object.values(z).sort((a,b)=> b.pkt-a.pkt || (b.tp-b.tm)-(a.tp-a.tm) || b.tp-a.tp);
}

// Tabelle einen Spieltag früher, für die Pfeile vor dem Platz. Nach dem ersten Spieltag gibt es noch nichts zu vergleichen: null
function tabelleVor(S){ const t = Math.min(S.spieltag, SPIELTAGE+1)-1; return t<2 ? null : tabelle({...S, spiele:S.spiele.filter(sp=>sp.t<t)}); }

function kaderRang(S, vid){
  vid = vid || S.eigen;
  const w = S.vereine.map(v=>{ const k = spielerVon(S,v.id).map(p=>p.staerke).sort((a,b)=>b-a).slice(0,14); return [v.id, k.reduce((a,b)=>a+b,0)]; });
  w.sort((a,b)=>b[1]-a[1]);
  return w.findIndex(x=>x[0]===vid)+1;
}

// Kern des Berichts für den Vergleich beim Anpfiff. Bei einem Mitspieler gibt es keine Vermutung
function vermutung(S){
  const r = gegnerBericht(S); if(!r || r.mensch) return null;
  return {formation:r.plan.formation, sw:r.tk.sw, pr:+r.tk.pr, aus:r.ausG, elf:r.G.elf.map(p=>p.id)};
}
// Vergleich von Vermutung und Wirklichkeit für den aktiven Manager; Stand beim Anpfiff
function vermutungPruefen(S){
  const L = S.live && S.live.L, e = L && L.vermutet; if(!e) return null;
  const s = 1-liveSeite_(S), sp = liveSpiel(S), v = vereinVon(S, s ? sp.g : sp.h);
  L.anpfiff = L.anpfiff || {formation:v.formation, sw:L.tk[s].sw, pr:+L.tk[s].pr, aus:L.aus[s], elf:L.elf[s].slice(), rolle:{...L.rolle[s]}, ort:{...ortLive(L)[s]}};
  const w = L.anpfiff, punkte = ['formation','sw','pr','aus'].map(k=>({k, erwartet:e[k], echt:w[k], ok:e[k]===w[k]}));
  return {v, w, punkte, falsch:punkte.filter(x=>!x.ok).length, fehlt:e.elf.filter(id=>!w.elf.includes(id)), neu:w.elf.filter(id=>!e.elf.includes(id))};
}

// Gegnerbericht: voraussichtliche Elf, Werte, letzte Spiele, Prognose
function gegnerBericht(S, vorab){ // vorab: schon ermittelte Gegnerelf, spart beim Durchprobieren Rechenzeit
  const sp = spielVon(S, S.eigen);
  if(!sp) return null;
  const heim = sp.h===S.eigen, gid = heim ? sp.g : sp.h, g = vereinVon(S,gid), ich = vereinVon(S,S.eigen);
  const mensch = istMensch(S,gid); // Taktik eines Mitspielers verrät der Bericht nicht: beste Elf in seiner Formation, alles andere neutral
  const plan = vorab ? vorab.plan : mensch ? {formation:g.formation} : vermuteterPlan(S, g); // nur eine Vermutung, der Gegner kann anders spielen
  const auf = vorab ? {elf:vorab.elf.map(p=>p.id), rolle:vorab.rolle} : besteAufstellung(S, gid, plan.formation, true, plan.ohne), gElf = auf.elf, m = spielerMap(S), meine = feldRollen(S, ich, m);
  const tI = tkVon(taktikVon(ich)), tGg = tkVon(plan.tk); if(tI.md && !gElf.includes(tI.md)) tI.md = null;
  const key = tI.md||'-', lage = (vorab && vorab.lagen && vorab.lagen[key]) || raumLage([{elf:ich.elf.map(id=>m[id]).filter(Boolean), rolle:meine, ort:ich.ort||{}, tk:tI}, {elf:gElf.map(id=>m[id]), rolle:auf.rolle, ort:{}, tk:null}]);
  if(lage[0].anw===undefined){ const A = anwLage([{elf:ich.elf.map(id=>m[id]).filter(Boolean), rolle:meine, ort:ich.ort||{}, tk:tI}, {elf:gElf.map(id=>m[id]), rolle:auf.rolle, ort:{}, tk:tGg}], lage); lage.forEach((x,i)=>{ x.anw = A[i]; }); }
  if(vorab && vorab.lagen) vorab.lagen[key] = lage; // der Scout probiert Hunderte Taktiken durch, die Raumaufteilung hängt nur von der Manndeckung ab
  const W = werteVonIds(S, ich.elf, m, meine, null, lage[0]), G = werteVonIds(S, gElf, m, auf.rolle, null, lage[1]), b = BALANCE;
  let [iA,iD] = b.ausrichtung[taktikVon(ich).ausrichtung];
  const ga = mensch ? 0 : kiAusrichtung(G, W, 0, 0, plan), [gA,gD] = b.ausrichtung[ga];
  const wI = taktikWirkung(tI, tGg, W.eing.abwehr.wert, abwehrZahl(G.elf, auf.rolle), ga, W.sf, G.sf, taktikVon(ich).ausrichtung), wG = taktikWirkung(tGg, tI, G.eing.abwehr.wert, abwehrZahl(W.elf, meine), taktikVon(ich).ausrichtung, G.sf, W.sf, ga);
  const stI = stdLage(W.elf, meine, tI, stdTorwart(G.elf, auf.rolle)), stG = stdLage(G.elf, auf.rolle, null, stdTorwart(W.elf, meine));
  if(stI) wI.a *= 1 + b.spezial.freistoss*stI.freiStufe; if(stG) wG.a *= 1 + b.spezial.freistoss*stG.freiStufe;
  if(!sp.neutral){ const r = rasenKurzpass(heim ? ich : g); if(tI.sw==='kurzpass') wI.a *= r; if(tGg.sw==='kurzpass') wG.a *= r; }
  { const [a,d] = vorbWirkung(plan.vorb, tI); wI.a *= a; wI.d *= d; }
  const ep = epPrognose(S, sp, gid, tI, taktikVon(ich).ausrichtung, W, meine, G, auf.rolle, tGg, ga); wI.a *= ep[0]; wI.d *= ep[1];
  const epG = epPrognoseKi(plan.mp, W, meine, tI, taktikVon(ich).ausrichtung, G, auf.rolle, tGg, ga); wG.a *= epG[0]; wG.d *= epG[1];
  const k = (b.schwierigkeit[S.stufe||'mittel']||1)*lagerSchub(S, S.eigen)*praemienSchub(S, sp, S.eigen), kG = (mensch ? (b.schwierigkeit[feldVon(S,gid,'stufe')||'mittel']||1)*lagerSchub(S, gid)*praemienSchub(S, sp, gid) : 1)*pokalFaktor(S, sp, heim ? 1 : 0);
  iA *= wI.a*k; iD *= wI.d*k; const gA2 = gA*wG.a*kG, gD2 = gD*wG.d*kG;
  const hv0 = heimFaktor(S,sp), hv = heim ? hv0 : 1/hv0, aus = sp.neutral ? 1 : 0.98;
  const xIch = b.torBasis*Math.pow((W.A*iA)/(G.D*gD2), b.staerkeExponent)*hv*(heim?1:aus)*stdTeile(1, stI, ep[2]).summe;
  const xGeg = b.torBasis*Math.pow((G.A*gA2)/(W.D*iD), b.staerkeExponent)/hv*(heim?aus:1)*stdTeile(1, stG, epG[2]).summe;
  const pois = (l,k) => { let p = Math.exp(-l); for(let i=1;i<=k;i++) p*=l/i; return p; };
  let s=0,u=0,nn=0;
  for(let i=0;i<=10;i++) for(let j=0;j<=10;j++){ const p = pois(xIch,i)*pois(xGeg,j); if(i>j) s+=p; else if(i===j) u+=p; else nn+=p; }
  const letzte = S.spiele.filter(x=>x.th!==null && x.t<S.spieltag && (x.h===gid||x.g===gid)).slice(-5)
    .map(x=>{ const d = x.h===gid ? x.th-x.tg : x.tg-x.th; return {e:d>0?'S':d<0?'N':'U', erg: x.h===gid?`${x.th}:${x.tg}`:`${x.tg}:${x.th}`, geg: x.h===gid?x.g:x.h}; });
  const schluessel = G.elf.slice().sort((a,c)=>heute(c)-heute(a)).slice(0,4);
  return {sp, heim, g, gid, mensch, plan, tk:tGg, W:{A:W.A*iA, D:W.D*iD, eing:W.eing, elf:W.elf, sf:W.sf, raum:W.raum}, lage, G:{A:G.A*gA2, D:G.D*gD2, eing:G.eing, elf:G.elf, sf:G.sf, rolle:auf.rolle, plan},
    ausG:ga, formation:formationVon(G.elf, auf.rolle), prognose:[s,u,nn], xIch, xGeg, letzte, schluessel};
}

function neueSaison(S){
  jederManager(S, ()=>juniNachholen(S)); // Abschlussfahrt und Juni, soweit sie noch nicht gelaufen sind
  const turnier = nmSommer(S); // EM oder WM zu Ende spielen, js/national.js
  const tab = tabelle(S);
  saisonFesthalten(S); // nur für Spielstände, die beim Update schon in der Sommerpause waren
  jederManager(S, ()=> S.historie.push({saison:S.saison, meister:tab[0].id, platz:tab.findIndex(r=>r.id===S.eigen)+1, punkte:tab.find(r=>r.id===S.eigen).pkt, pokal:pokalWeg(S, S.eigen), ...(euroVon(S, S.eigen) ? {euro:euroWeg(S, S.eigen)} : {}), ...(S.liga ? {liga:S.liga} : {}), ...saisonBilanz(S)}));
  jederManager(S, ()=>vorstandSaisonende(S)); // vor der Wertung der Fans, deren Stimmung ein Ziel sein kann
  fansSaisonende(S, tab);
  coachSaison(S, tab); // vor dem neuen Ansehen, js/coach.js
  const ruf = ansehenSaison(S, tab), rufText = {}; S.manager.forEach(m=>{ rufText[m.verein] = ansehenBericht(S, m.verein, ruf); }); // js/ansehen.js, vor dem Wechsel der Ligen
  stadionSommer(S, tab);
  karriereEnden(S); // nur falls es in der Winterpause noch nicht lief (ältere Spielstände)
  S.saison++;
  const abgang = {}, schluss = new Set(); S.manager.forEach(m=> abgang[m.verein] = {ende:[], weg:[]});
  klauselJahr(S);
  jederManager(S, m=> abgang[m.verein].weg.push(...rueckkaeufe(S)));
  const frei = freieVollziehen(S);
  S.spieler.forEach((p,i)=>{
    p.alter++;
    if(p.ende){ // Karriereende: Computervereine bekommen sofort Ersatz, beim Menschen rückt die eigene Jugend nach (kaderNachruecken)
      const v = vereinVon(S,p.verein);
      v.elf = v.elf.filter(id=>id!==p.id);
      if(abgang[p.verein]){ schluss.add(p.id); abgang[p.verein].ende.push(`${p.vorname} ${p.name} beendet mit ${p.alter} Jahren seine Karriere.`); return; }
      const neu = neuerSpieler(S, p.pos, v.niveau-6, ganz(18,19), p.verein);
      neu.vertragBis = S.saison+3;
      S.spieler[i] = neu; return;
    }
    if(p.vertragBis<S.saison && abgang[p.verein] && spielerVon(S,p.verein).filter(q=>!q.ende).length>BALANCE.kaderMin){
      const ziel = wahl(S.vereine.filter(v=>!istMensch(S,v.id))), von = vereinVon(S,p.verein); abgang[p.verein].weg.push(`${p.vorname} ${p.name} verlässt den Verein ablösefrei und wechselt zu ${ziel.name}.${fansAbgang(S,von,p,ziel,BALANCE.kabine.abgang.fremd)}`);
      von.elf = von.elf.filter(id=>id!==p.id); p.verein = ziel.id; p.vk = null; }
    if(p.vertragBis<S.saison){ p.vertragBis = S.saison+computerJahre(p)-1; p.gehalt = gehaltFuer(p.staerke); }
    medSommer(p);
    p.frische = 100; p.form = 0; p.bank = 0; p.einsaetzeHalb = 0; p.sn = [0,0,0]; gelbNeustart(p);
  });
  S.spieler = S.spieler.filter(p=>!schluss.has(p.id));
  euroSaisonende(S, tab);
  const tabs = {[ligaKey(S)]:tab.map(r=>r.id), ...weltSaison(S)}, hier = pyramide(ligaKey(S)), wandel = ligenTausch(S, tabs, hier); // Auf- und Abstieg, js/ligen.js
  if(hier!==DEUTSCH) ligenTausch(S, tabs, DEUTSCH);
  delete S.rel; delete S.relErg; ligaMass(S);
  S.spieltag = 1; S.letzterSpieltag = null; pokalNeu(S, 1);
  const jugend = {}; S.manager.forEach(m=>{ const v = vereinVon(S,m.verein), nach = kaderNachruecken(S, v); jugend[m.verein] = {nach, ...jugendSaison(S, v)}; });
  kaderStutzen(S);
  S.spiele = spielplan(S.vereine.map(v=>v.id));
  jederManager(S, m=>{ const a = abgang[m.verein], j = jugend[m.verein];
    S.buchungen = []; S.nachrichten = []; S.termine = []; S.angebote = []; planungSaisonwechsel(S); vorfallSaison(S); presseSaison(S); handratenZahlen(S); const rat = vorstandSaisonstart(S);
    S.bericht = {titel:'Saisonwechsel: Abgänge und Jugend', liste:[], neu:true, gezeigt:0, jugend:1,
      teile:[['Auf- und Abstieg',ligenBericht(S, m.verein, wandel)], ['Der Vorstand',rat], ['Europa',euroZeilen(S, m.verein)], [turnier && turnier[m.verein] ? nmTurnierName(turnier[m.verein].T) : '',nmSommerBericht(S, m.verein, turnier)], ['Ansehen',rufText[m.verein]], ['Ablösefreie Zugänge',frei[m.verein]], ['Karriereende',a.ende], ['Abgänge',a.weg], ['In den Kader aufgerückt',j.nach], ['Rückblick auf die Jugend',j.ab], ['Der neue Jahrgang',j.neu]].filter(x=>x[1].length)}; });
  freieVorab(S); trainerSaison(S); nmAufraeumen(S);
  weltTausch(S, ganz(...BALANCE.ausland.tausch)); marktAuffrischen(S); gaesteHeim(S);
  jederManager(S, ()=>{ beobMelden(S); jobAngebote(S, wandel); euroZeilen(S, S.eigen).forEach(text=>S.nachrichten.push({t:1, text, typ:'pokal'})); });
}
// ----- Transfers -----
function marktwert(p){
  const b = BALANCE, alter = p.alter<=21 ? 1.3 : p.alter<=27 ? 1 : p.alter<=30 ? 0.75 : p.alter<=32 ? 0.5 : 0.3;
  const mw = b.marktwertBasis*Math.pow(b.marktwertSteigung, p.staerke-60)*alter*(1 + Math.max(0,p.potenzial-p.staerke)*0.03);
  return Math.max(50000, Math.round(mw/50000)*50000);
}
const fensterWieder = S => { const n = BALANCE.transferFenster.find(([a])=>a>S.spieltag); return n ? `nach dem ${n[0]-1}. Spieltag` : `nach dem ${SPIELTAGE}. Spieltag in der Sommerpause`; };
const fensterOffen = S => S.spieltag>SPIELTAGE || BALANCE.transferFenster.some(([a,c])=>S.spieltag>=a && S.spieltag<=c);
// Setzt n neue Spieler auf die Transferliste und liefert sie
function marktFuellen(S, n){
  const drin = new Set((S.markt = S.markt||[]).map(e=>e.id)), neu = [];
  const vv = new Set([...alleVorvertraege(S).map(x=>x.pid), ...(S.leihmarkt||[]).map(e=>e.id)]);
  const pool = S.spieler.filter(p=>!p.leihe && !p.ende && !nurAbloesefrei(S,p) && !istMensch(S,p.verein) && !drin.has(p.id) && !vv.has(p.id) && spielerVon(S,p.verein).length>18);
  while(n-->0 && pool.length){
    const p = pool.splice(Math.floor(Math.random()*pool.length),1)[0], preis = Math.round(marktwert(p)*zufall(0.95,1.35)/50000)*50000;
    S.markt.push({id:p.id, preis, versuche:0}); merkerMelden(S, p, preis); neu.push(p);
  }
  return neu;
}
function marktAuffrischen(S){
  S.markt = (S.markt||[]).filter(e=>{ const p = S.spieler.find(x=>x.id===e.id); if(!p || !nurAbloesefrei(S,p)) return true; // ab jetzt kostet er keine Ablöse mehr, siehe js/frei.js
    if(!p.frei) S.manager.forEach((m,i)=>{ const vh = i===S.aktiv ? e.vh : m.daten.vhs[e.id]; if(vh && vh.phase!=='aus') nachrichtAn(S, m.verein, `Das Transferfenster ist zu, die Verhandlung über ${p.vorname} ${p.name} ist beendet. Sein Vertrag endet im Sommer: Verhandle direkt mit ihm über einen ablösefreien Wechsel.`, 'markt'); });
    return false; });
  S.markt = (S.markt||[]).filter(e=>{ const p = S.spieler.find(x=>x.id===e.id); const vs = verhandlungen(S, e.id); return p && !p.leihe && !p.ende && !istMensch(S,p.verein) && !vs.some(v=>v.phase==='aus') && (e.anfrage ? zeitNr(S)-e.anfrage<BALANCE.anfrage.dauer : (hatTermin(S, e.id) || Math.random() < (vs.length ? 0.95 : 0.8))); });
  marktFuellen(S, BALANCE.marktGroesse - S.markt.filter(e=>!e.anfrage).length); // Anfragen nehmen niemandem den Platz weg
  leihmarktAuffrischen(S);
  jederManager(S, ()=>termineAufraeumen(S));
}
// Interesse des Spielers am Wechsel: Ansehen der Vereine und Aussicht auf Einsätze
function interesse(S, p){
  const ich = vereinVon(S,S.eigen), alt = vereinVon(S,p.verein);
  const besser = spielerVon(S,S.eigen).filter(q=>q.staerke*eignung(q,p.pos)>p.staerke).length, plaetze = BEDARF[p.pos];
  let i = 0.55 + (ich.ansehen-alt.ansehen)/120 + (besser<plaetze ? 0.15 : -0.2) + (p.charakter==='Ehrgeizig' ? (ich.ansehen-alt.ansehen)/120 : 0);
  return begrenzt(i, 0.05, 0.95);
}
const wunschGehalt = (S, p) => Math.round(gehaltFuer(p.staerke)*(1.05+0.4*(1-interesse(S,p)))/5000)*5000;
// Zusage des Spielers: Interesse, Gehalt gegenüber Wunsch, Laufzeit
function zusageChance(S, p, gehalt, jahre){
  return begrenzt(interesse(S,p) + (gehalt/wunschGehalt(S,p)-1)*1.6 - laufzeitAbzug(p, jahre, laufzeitWunsch(p))*1.5, 0.02, 0.97);
}
// Angebot: Ablöse an den Verein, Gehalt und Laufzeit an den Spieler. Der Verein kann ein Gegenangebot machen.
function angebotMachen(S, pid, betrag, gehalt, jahre){
  const e = (S.markt||[]).find(x=>x.id===pid), p = S.spieler.find(x=>x.id===pid), ich = vereinVon(S,S.eigen);
  if(!e || !p) return {ok:false, text:'Der Spieler steht nicht mehr auf der Liste.'};
  if(!fensterOffen(S)) return {ok:false, text:'Das Transferfenster ist geschlossen.'};
  if(vorstandSperre(S)) return {ok:false, text:vorstandSperre(S)};
  if(spielerVon(S,S.eigen).length>=BALANCE.kaderMax) return {ok:false, text:`Der Kader ist voll (${BALANCE.kaderMax} Spieler).`};
  gehalt = gehalt || wunschGehalt(S,p); jahre = jahre || laufzeitWunsch(p);
  if(e.vereinOk) betrag = e.vereinOk;
  if(ich.konto<betrag) return {ok:false, text:'Dafür reicht das Geld nicht.'};
  if(e.versuche>=BALANCE.verhandlungen) return {ok:false, text:`${vereinVon(S,p.verein).kurz} und ${p.name} verhandeln nicht mehr mit dir.`};
  e.versuche++;
  const r = betrag/e.preis, alt = vereinVon(S,p.verein);
  if(!e.vereinOk){
    if(r<0.8){ e.gegen = null; return {ok:false, text:`${alt.name} lehnt ab. Unter 80 % des Preises wird gar nicht verhandelt.`}; }
    if(r<1 && Math.random() > (r-0.8)/0.2){ e.gegen = Math.round(e.preis*zufall(0.92,1.02)/50000)*50000;
      return {ok:false, text:`${alt.name} lehnt ab, bietet dir ${p.name} aber für ${(e.gegen/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})} Mio. € an.`}; }
    e.vereinOk = betrag; e.gegen = null;
  }
  if(Math.random() > zusageChance(S,p,gehalt,jahre)){
    const mind = Math.round(wunschGehalt(S,p)*zufall(0.95,1.1)/5000)*5000;
    const tipp = gehalt < mind ? `Unter etwa ${(mind/1e3).toLocaleString('de-DE')} Tsd. € im Jahr will er nicht.` : laufzeitAbzug(p, jahre, laufzeitWunsch(p)) ? `Bei der Laufzeit denkt er an ${jahreText(laufzeitWunsch(p))}.` : 'Er zögert noch, mehr Gehalt könnte ihn überzeugen.';
    return {ok:false, text:`${alt.kurz} ist für ${(betrag/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})} Mio. € einverstanden, aber ${p.vorname} ${p.name} sagt ab. ${tipp}`};
  }
  // Wechsel
  ich.konto -= betrag;
  S.buchungen.push({t:S.spieltag, text:`Kauf ${p.vorname} ${p.name} von ${alt.kurz}`, betrag:-betrag, k:'Transfers'});
  alt.konto += betrag; alt.elf = alt.elf.filter(id=>id!==p.id);
  const ersatz = neuerSpieler(S, p.pos, alt.niveau-5, ganz(18,20), alt.id); ersatz.vertragBis = S.saison+3; S.spieler.push(ersatz);
  Object.assign(p, {verein:S.eigen, gehalt, vertragBis:vertragEnde(S, jahre), stamm:0, bank:0, vk:null});
  S.markt = S.markt.filter(x=>x.id!==pid);
  S.nachrichten.push({t:S.spieltag-1, text:`Neuzugang: ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt für ${(betrag/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})} Mio. € von ${alt.name}.`, typ:'markt'});
  fansZugang(S, ich, p);
  return {ok:true, text:`${p.vorname} ${p.name} unterschreibt bis ${vertragJahr(p.vertragBis)} für ${(gehalt/1e3).toLocaleString('de-DE')} Tsd. € im Jahr.`};
}
// ----- Kredit: sofort Geld, Rückzahlung mit Zinsen in Raten je Spieltag -----
const kreditRahmen = S => Math.round((BALANCE.kreditBasis + vereinVon(S,S.eigen).ansehen*BALANCE.kreditJeAnsehen)*vertrauenKredit(S)/500000)*500000;
const kreditOffen = S => (S.kredite||[]).filter(k=>!k.bau).reduce((a,k)=>a+k.rest,0); // Baukredite zählen extra
function kreditAufnehmen(S, summe){
  const frei = kreditRahmen(S) - kreditOffen(S);
  if(summe>frei) return `Die Bank gibt höchstens noch ${mioT(Math.max(0,frei))}.`;
  const rest = Math.round(summe*(1+BALANCE.kreditZins));
  (S.kredite = S.kredite||[]).push({summe, rest, rate:Math.ceil(rest/SPIELTAGE/1000)*1000});
  vereinVon(S,S.eigen).konto += summe;
  S.buchungen.push({t:S.spieltag, text:`Kredit aufgenommen`, betrag:summe, k:'Kredit'});
  return `${mioT(summe)} gutgeschrieben. Rate ${tsdT(Math.ceil(rest/SPIELTAGE/1000)*1000)} je Spieltag.`;
}
// ----- Vorverträge: Einigung bei geschlossenem Fenster, Wechsel zur nächsten Wechselphase -----
const gebunden = S => (S.vorvertraege||[]).reduce((a,x)=>a+ersteRate(x.abl, x.deal && x.deal.raten),0); // beim Wechsel fällig, spätere Raten nicht
const freiesGeld = S => vereinVon(S,S.eigen).konto - gebunden(S) - pausenReserve(S); // Was die laufende Pause noch kostet, ist verplant
function transferVollziehen(S, p, abl, gehalt, jahre, deal, kl){ // deal: Bedingungen des Vereins, kl: Klauseln im Vertrag, siehe js/klausel.js
  const ich = vereinVon(S,S.eigen), alt = vereinVon(S,p.verein), erste = ersteRate(abl, deal && deal.raten);
  ich.konto -= erste;
  if(erste) S.buchungen.push({t:S.spieltag, text:`Kauf ${p.vorname} ${p.name} von ${alt.kurz}${erste<abl?', erste Rate':''}`, betrag:-erste, k:'Transfers'});
  alt.konto += erste; weiterverkauf(S, p, alt.id, abl); alt.elf = alt.elf.filter(id=>id!==p.id);
  const ersatz = neuerSpieler(S, p.pos, alt.niveau-5, ganz(18,20), alt.id); ersatz.vertragBis = S.saison+3; S.spieler.push(ersatz);
  Object.assign(p, {verein:S.eigen, gehalt, vertragBis:vertragEnde(S, jahre), stamm:0, bank:0, vk:null, moral:Math.min(3,p.moral+1)});
  coachTun(S, 'verh', BALANCE.coach.tun.kauf); klAnlegen(p, kl, S.eigen, klSaison(S)); dealAnlegen(S, p, alt, abl, deal);
  if(alt.land) weltNews(S, p, alt.id, S.eigen);
  S.nachrichten.push({t:S.spieltag-1, text:`Neuzugang: ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt von ${alt.name}. Vereinbart: ${gebotText(S, p, {...deal, abl, tausch:null})}.`, typ:'markt'});
  fansZugang(S, ich, p);
}
function vorvertraegeVollziehen(S){
  if(!(S.vorvertraege||[]).length || !fensterOffen(S)) return;
  const jetzt = S.saison*100+S.spieltag, dran = S.vorvertraege.filter(x=>!x.ab || x.ab<=jetzt); // ab: vereinbartes Fenster, fehlt in älteren Spielständen
  S.vorvertraege = S.vorvertraege.filter(x=>!dran.includes(x));
  dran.forEach(x=>{ const p = S.spieler.find(q=>q.id===x.pid), ich = vereinVon(S,S.eigen);
    if(!p) return;
    if(ich.konto < ersteRate(x.abl, x.deal && x.deal.raten)){ S.nachrichten.push({t:S.spieltag-1, text:`Transfer geplatzt: Für ${p.vorname} ${p.name} fehlt die Ablöse von ${mioT(x.abl)}. Das Handgeld ist verloren.`, typ:'markt'}); return; }
    transferVollziehen(S, p, x.abl, x.gehalt, x.jahre, x.deal, x.kl); });
}
// ----- Verhandlung in Runden: erst der Verein (Ablöse), dann der Berater (Gehalt, Laufzeit, Handgeld) -----
const mioT = x => (x/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})+' Mio. €', tsdT = x => x>=1e6 ? mioT(x) : (x/1e3).toLocaleString('de-DE')+' Tsd. €';
const vereinsGrenze = e => Math.round(e.preis*0.85/50000)*50000; // tiefer geht kein Verein
function verhandlungVon(S, e){
  const p = S.spieler.find(x=>x.id===e.id);
  if(!e.vh){ const konk = Math.random() < BALANCE.konkurrenzChance;
    const hart = BALANCE.coach.ki.verh*coachMehr(S, coachEcht(S,p.verein), 'verh'), ask = hart ? Math.round(e.preis*(1+hart)/50000)*50000 : e.preis, tipp = coachStufe(S, S.eigen, 'verh')>=2;
    e.vh = {phase:'verein', ask, geduld:BALANCE.verhandlungen-(konk?1:0)+(coachStufe(S, S.eigen, 'verh')>=1 ? 1 : 0), konk, art:vereinsArt(S, p), log:[]};
    e.vh.log.push(['v', konk ? `${vereinVon(S,p.verein).kurz}: „Für ${p.name} wollen wir ${mioT(ask)}. ${VEREINSART[e.vh.art]} Ein anderer Verein ist auch dran, lassen Sie sich nicht zu viel Zeit.“` : `${vereinVon(S,p.verein).kurz}: „Für ${p.name} wollen wir ${mioT(ask)}. ${VEREINSART[e.vh.art]}“`]);
    if(tipp) e.vh.log.push(['x', `Dein Gefühl sagt dir: Unter ${mioT(vereinsGrenze(e))} ist hier nichts zu machen.`]); }
  return e.vh;
}
function verhandelnVerein(S, pid, gebot){ // gebot: Betrag oder {abl, raten, weiter, einsatz, erfolg, rueck, tausch}
  const e = (S.markt||[]).find(x=>x.id===pid), p = S.spieler.find(x=>x.id===pid), ich = vereinVon(S,S.eigen);
  if(!e || !p || istMensch(S,p.verein)) return 'Der Spieler steht nicht mehr auf der Liste.';
  if(vorstandSperre(S)) return vorstandSperre(S);
  if(spielerVon(S,S.eigen).length+(S.vorvertraege||[]).length>=BALANCE.kaderMax) return `Der Kader ist voll (${BALANCE.kaderMax} Spieler, vereinbarte Zugänge mitgezählt).`;
  if(!wechselZeit(S,p)) return 'Wähle zuerst, wann er kommen soll.';
  if(wechselFrei(S,p)) return 'Im Sommer kostet er keine Ablöse. Verhandle direkt mit seinem Berater.';
  const v = verhandlungVon(S,e), kurz = vereinVon(S,p.verein).kurz;
  if(v.phase!=='verein') return '';
  const d = typeof gebot==='object' ? gebot : {abl:gebot}, art = v.art || (v.art = vereinsArt(S, p));
  if(ersteRate(d.abl, d.raten)>freiesGeld(S)) return 'Dafür reicht das Geld nicht, vereinbarte Ablösen sind schon eingeplant.';
  if(d.tausch && wechselZeit(S,p)!=='sofort') return 'Ein Tausch geht nur, wenn beide sofort wechseln.';
  if(!tauschGilt(S, p, d)) return 'Dieser Tausch geht nicht mehr.';
  const betrag = Math.round(vereinsWert(S, p, d, art)); // was das Paket dem Verein heute wert ist
  v.log.push(['i', `Du bietest ${gebotText(S, p, d)}.`]);
  if(betrag>=v.ask){ v.phase = 'spieler'; v.abl = d.abl; v.deal = {...d}; v.log.push(['v', `${kurz}: „Einverstanden. Reden Sie mit seinem Berater.“`]); beraterStart(S, e, p); return `${kurz} ist einverstanden.`; }
  const r = betrag/v.ask;
  v.geduld -= r<0.75 ? 2 : 1;
  if(v.konk && Math.random()<0.2){ v.phase = 'aus'; v.log.push(['x', `Zu spät: ${p.name} unterschreibt bei einem anderen Verein.`]); return 'Die Konkurrenz war schneller.'; }
  if(v.geduld<=0){ v.phase = 'aus'; v.log.push(['v', `${kurz}: „So kommen wir nicht zusammen. Die Gespräche sind beendet.“`]);
    if(v.konk) v.log.push(['x', `${p.name} wechselt zu einem anderen Verein.`]); return `${kurz} bricht die Verhandlung ab.`; }
  if(r<0.75){ v.log.push(['v', `${kurz}: „Das ist für uns kein ernsthaftes Angebot. Wir bleiben bei ${mioT(v.ask)}.“`]); return `${kurz} ist verärgert.`; }
  v.ask = Math.max(vereinsGrenze(e), Math.round((v.ask - (v.ask-betrag)*zufall(0.25,0.55))/50000)*50000);
  v.log.push(['v', `${kurz}: „Wir kommen Ihnen entgegen: ${mioT(v.ask)}.${betrag<v.ask ? vereinsTipp(S, p, d, v) : ''}${v.geduld===1?' Das ist unser letztes Wort.':''}“`]);
  return `Gegenangebot: ${mioT(v.ask)}.`;
}
function beraterStart(S, e, p){
  const v = e.vh, i = interesse(S,p);
  v.forderung = Math.round(gehaltFuer(p.staerke)*(1.05+0.45*(1-i))*zufall(0.95,1.1)/5000)*5000;
  v.bGeduld = BALANCE.beraterGeduld + (i>0.6 ? 1 : 0) + (coachStufe(S, S.eigen, 'verh')>=1 ? 1 : 0);
  v.log.push(['b', `Berater: „Mein Mandant will ${tsdT(v.forderung)} im Jahr und einen Vertrag über ${jahreText(laufzeitWunsch(p))}. ${klWunschText(p)}${i<0.4?' Ehrlich gesagt zögert er noch.':''}“`]);
}
function verhandelnSpieler(S, pid, gehalt, jahre, handgeld, kl){
  const e = (S.markt||[]).find(x=>x.id===pid), p = S.spieler.find(x=>x.id===pid), ich = vereinVon(S,S.eigen);
  if(!e || !p || !e.vh || e.vh.phase!=='spieler') return '';
  if(vorstandSperre(S)) return vorstandSperre(S);
  const v = e.vh, alt = vereinVon(S,p.verein), zeit = wechselZeit(S,p), ab = naechstesFenster(S);
  if(!zeit) return 'Wähle zuerst, wann er kommen soll.';
  if(wechselFrei(S,p)) return 'Im Sommer kostet er keine Ablöse. Verhandle direkt mit seinem Berater.';
  if(!tauschGilt(S, p, v.deal)){ v.phase = 'verein'; delete v.deal; v.log.push(['v', `${alt.kurz}: „Der Tausch ist geplatzt, also reden wir noch einmal über die Ablöse.“`]); return 'Der Tausch ist geplatzt. Der Verein will neu verhandeln.'; }
  if(ersteRate(v.abl, v.deal && v.deal.raten)+handgeld>freiesGeld(S)) return 'Ablöse und Handgeld übersteigen das freie Geld.';
  v.log.push(['i', `Du bietest ${tsdT(gehalt)} im Jahr, ${jahreText(jahre)}${handgeld?`, dazu ${tsdT(handgeld)} Handgeld`:''}${klLeer(kl)?'':`, ${klListe(p, kl).join(', ')}`}.`]);
  const abzug = laufzeitAbzug(p, jahre, laufzeitWunsch(p)), wert = gehalt/v.forderung + handgeld/v.forderung*0.6 - abzug + klSumme(S, p, kl, v.forderung, jahre);
  if(wert >= 1 - zufall(0,0.03)){
    S.manager.forEach((x,i)=>{ const o = i!==S.aktiv && x.daten.vhs[pid]; // Mitspieler, die auch verhandelt haben
      if(o && o.phase!=='aus') nachrichtAn(S, x.verein, `${p.vorname} ${p.name} hat sich für ${ich.name} entschieden. Deine Verhandlung ist beendet.`, 'markt'); });
    S.markt = S.markt.filter(x=>x.id!==pid);
    if(handgeld){ ich.konto -= handgeld; S.buchungen.push({t:S.spieltag, text:`Handgeld ${p.name}`, betrag:-handgeld, k:'Transfers'}); }
    if(zeit==='spaeter'){
      (S.vorvertraege = S.vorvertraege||[]).push({pid, abl:v.abl, gehalt, jahre, von:alt.id, ab, ...(v.deal ? {deal:v.deal} : {}), ...(klLeer(kl) ? {} : {kl})});
      S.nachrichten.push({t:S.spieltag-1, text:`Vorvertrag: ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt ${fensterText(S,ab)} für ${mioT(v.abl)} von ${alt.name}.`, typ:'markt'});
      return `Einigung! ${p.vorname} ${p.name} wechselt ${fensterText(S,ab)}.`;
    }
    transferVollziehen(S, p, v.abl, gehalt, jahre, v.deal, kl);
    return `${p.vorname} ${p.name} unterschreibt bis ${vertragJahr(p.vertragBis)}!`;
  }
  v.bGeduld -= wert<0.85 ? 2 : 1;
  if(v.bGeduld<=0){ v.phase = 'aus'; v.log.push(['b', 'Berater: „Wir sehen keine Basis. Mein Mandant bleibt, wo er ist.“']); return 'Der Berater bricht ab.'; }
  v.forderung = Math.round((v.forderung - Math.max(0, v.forderung-gehalt)*zufall(0.15,0.35))/5000)*5000;
  const tipp = abzug ? ` Und die Laufzeit passt ihm nicht, er denkt an ${jahreText(laufzeitWunsch(p))}.` : handgeld===0 && wert>0.9 ? ' Mit einem Handgeld wären wir schnell einig.' : '';
  v.log.push(['b', `Berater: „${wert<0.85?'Da liegen wir weit auseinander.':'Wir nähern uns.'} ${tsdT(v.forderung)} im Jahr.${tipp}${v.bGeduld===1?' Letzte Chance.':''}“`]);
  return 'Der Berater fordert nach.';
}

// Eigene Listenspieler: andere Vereine bieten nach dem Spieltag
function gebote(S){
  S.angebote = (S.angebote||[]).filter(a=>{ if(fensterOffen(S) && S.spieltag-a.t<2) return true;
    const p = S.spieler.find(x=>x.id===a.pid), v = vereinVon(S,a.vid);
    if(p && p.verein===S.eigen && v) S.nachrichten.push({t:S.spieltag-1, text:`${v.name} hat auf deine Antwort gewartet. Das Gebot über ${mioT(a.betrag)} für ${p.vorname} ${p.name} gilt nicht mehr.`, typ:'markt'});
    return false; });
  if(!fensterOffen(S)) return;
  spielerVon(S,S.eigen).filter(p=>p.vk && !p.leihe && !p.ende && !p.frei).forEach(p=>{
    if(S.angebote.some(a=>a.pid===p.id)) return;
    const q = marktwert(p)/p.vk;
    if(Math.random() > BALANCE.gebotChance*q*q) return;
    const kaeufer = S.vereine.filter(v=>!istMensch(S,v.id) && v.konto>p.vk*0.8 && spielerVon(S,v.id).length<26);
    const fremd = auslandInteressenten(S, p, p.vk*0.8), weit = fremd.length && (!kaeufer.length || Math.random()<BALANCE.ausland.gebot);
    if(!kaeufer.length && !weit) return;
    const v = wahl(weit ? fremd : kaeufer), betrag = Math.round(p.vk*zufall(0.8,1.02)*(weit ? LAND[v.land].aufschlag : 1)/50000)*50000;
    S.angebote.push({pid:p.id, vid:v.id, betrag, t:S.spieltag});
    S.nachrichten.push({t:S.spieltag-1, text:`${v.name}${v.land ? ` (${LAND[v.land].kurz})` : ''} bietet ${(betrag/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})} Mio. € für ${p.vorname} ${p.name}. Annehmen oder ablehnen im Markt.`, typ:'gebot'});
  });
}
// Statt mehr Geld eine Beteiligung am nächsten Verkauf fordern. Sagt der Verein nein, bleibt sein Gebot stehen
function beteiligungFordern(S, i, pct){
  const a = (S.angebote||[])[i]; if(!a) return 'Das Angebot gilt nicht mehr.';
  const p = S.spieler.find(x=>x.id===a.pid), v = vereinVon(S,a.vid); if(a.nach) return `${v.kurz} hat schon einmal nachgegeben.`;
  a.nach = 1;
  if(Math.random() < 0.95 - pct*3 - (p.alter<=23 ? 0.1 : 0)){ a.wv = pct; return `${v.name} ist einverstanden: Beim nächsten Verkauf von ${p.name} bekommst du ${anteilText(pct)}.`; }
  return `${v.name} will dich nicht beteiligen. Das Gebot über ${mioT(a.betrag)} steht noch.`;
}
function nachverhandeln(S, i){
  const a = (S.angebote||[])[i]; if(!a) return 'Das Angebot gilt nicht mehr.';
  const p = S.spieler.find(x=>x.id===a.pid), v = vereinVon(S,a.vid);
  if(a.nach) return `${v.kurz} hat schon einmal nachgelegt.`;
  if(Math.random() < (coachStufe(S, S.eigen, 'verh')>=3 ? BALANCE.coach.nachlegen : 0.55) && v.konto > a.betrag*1.15){ a.betrag = Math.round(a.betrag*zufall(1.06,1.15)/50000)*50000; a.nach = 1; return `${v.name} legt nach: jetzt ${(a.betrag/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})} Mio. € für ${p.name}.`; }
  S.angebote.splice(i,1); return `${v.name} zieht das Gebot für ${p.name} zurück.`;
}
function angebotAnnehmen(S, i){
  const a = (S.angebote||[])[i]; if(!a) return 'Das Angebot gilt nicht mehr.';
  const p = S.spieler.find(x=>x.id===a.pid), v = vereinVon(S,a.vid), ich = vereinVon(S,S.eigen);
  if(!p || p.verein!==S.eigen || p.leihe) return 'Das Angebot gilt nicht mehr.';
  if(!fensterOffen(S)) return 'Das Transferfenster ist geschlossen.';
  if(spielerVon(S,S.eigen).length<=BALANCE.kaderMin) return `Mindestens ${BALANCE.kaderMin} Spieler müssen im Kader bleiben.`;
  if(S.live) return 'Während eines Spiels geht das nicht.';
  const echo = fansAbgang(S, ich, p, v); coachTun(S, 'verh', BALANCE.coach.tun.verkauf);
  ich.konto += a.betrag; v.konto -= a.betrag;
  S.buchungen.push({t:S.spieltag, text:`Verkauf ${p.vorname} ${p.name} an ${v.kurz}`, betrag:a.betrag, k:'Transfers'});
  weiterverkauf(S, p, ich.id, a.betrag); if(a.wv) p.wv = {v:v.id, von:ich.id, pct:a.wv};
  ich.elf = ich.elf.filter(id=>id!==p.id);
  Object.assign(p, {verein:v.id, vk:null, gehalt:gehaltFuer(p.staerke), vertragBis:vertragEnde(S, computerJahre(p)), stamm:0, bank:0});
  if(v.land) weltNews(S, p, ich.id, v.id);
  S.angebote = S.angebote.filter(x=>x.pid!==p.id);
  return `${p.vorname} ${p.name} wechselt zu ${v.name}.${echo}`;
}
// ================= ENGINE END =================

