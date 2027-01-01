// ================= Trainingseinheiten ohne Oberfläche: bis zu drei je Tag, ihr Pensum und was sie an Frische kosten =================
// S.training.plan = [Haupteinheit Montag … Freitag], S.training.mehr = [[Nachmittag, Abend], …] mit '' für keine Einheit. Gelaufene Tage tragen ihre Zusatzeinheiten in x.mehr.
// Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in BALANCE.training (frische, zusatz, pensum).
// Spezialtraining gibt es nur als Haupteinheit, und Extraschichten einzelner Spieler hängen nur an der Haupteinheit. Zusatzeinheiten bringen Fähigkeitssterne also nie schneller.
const TAGESZEIT = ['Vormittag','Nachmittag','Abend'];
const EINHEIT_TEXT = {
  erholung:'Auslaufen, Massage, Eisbad. Bringt Frische, am Vormittag viel, als Zusatzeinheit wenig.',
  spielform:'Elf gegen elf. Die ganze Mannschaft spielt sich ein und ist im nächsten Spiel hinten wie vorn etwas stärker.',
  angriff:'Abschlüsse und Laufwege in die Spitze. Im nächsten Spiel deutlich mehr Angriff, hinten ändert sich nichts.',
  abwehr:'Verschieben, Zweikämpfe, Abstände. Im nächsten Spiel deutlich mehr Abwehr, vorn ändert sich nichts.',
  standards:'Ecken und Freistöße. Im nächsten Spiel fallen daraus mehr eigene Tore. Kostet keine Frische.',
  mplan:'Den eigenen Matchplan einüben, Plan A und Plan B. Nach zwei Einheiten sitzt er. Ohne Plan bringt das nichts. Kostet keine Frische.',
  athletik:'Laufen und Kraft. Weniger müde Beine im nächsten Spiel und bessere Aussichten bei der Aufwertung, dafür anstrengend.',
  spezial:'Eine Fähigkeit für alle, die sie lernen können. Nur als Haupteinheit am Vormittag.',
  video:'Den Gegner auf der Leinwand zerlegen. Hilft im nächsten Spiel ein wenig, hinten wie vorn. Kostet keine Frische.',
  stabil:'Rumpf, Gelenke, Balance. Weniger Verletzungen im nächsten Spiel. Kostet keine Frische.',
  team:'Kegeln, Grillen, Kartenspielen. Hebt die Laune derer, die gerade keine haben. Nur nachmittags oder abends.',
  frei:'Kein Training, auch keine Zusatzeinheit. Hebt die Moral und bringt etwas Frische.'};
const HAUPTEINHEIT = Object.keys(EINHEIT_TEXT).filter(e=>e!=='team'), ZUSATZEINHEIT = Object.keys(EINHEIT_TEXT).filter(e=>e!=='frei' && e!=='spezial');
const itHarterTag = e => ['spielform','angriff','abwehr','standards','mplan','athletik','spezial'].includes(e); // Belastungstag: hier gelten Belastung je Spieler und Extraschichten
const ruhigerTag = e => e==='frei' || e==='pokal' || e==='jugendtag'; // An diesen Tagen trainiert die Mannschaft nicht

// Zusatzeinheiten je Tag, passend zu planJetzt: gelaufene Tage so, wie sie waren, an ruhigen Tagen keine
function mehrJetzt(S, plan = planJetzt(S)){
  const M = trainingVon(S).mehr||[], tage = wocheLaeuft(S) ? S.woche.tage : [];
  return plan.map((e,i)=> tage[i] ? tage[i].mehr||[] : ruhigerTag(e) ? [] : (M[i]||[]).filter(z=>ZUSATZEINHEIT.includes(z)));
}
function mehrSetzen(S, tag, slot, e){
  const T = trainingVon(S); T.mehr = Array.from({length:5}, (_,i)=>[0,1].map(k=>((T.mehr||[])[i]||[])[k]||''));
  T.mehr[tag][slot] = ZUSATZEINHEIT.includes(e) ? e : '';
}
function planSetzen(S, v){ const T = trainingVon(S); T.plan = v.plan; T.sf = v.sf; T.mehr = v.mehr.map(m=>[m[0]||'', m[1]||'']); }
const einheitenName = (e, mehr) => [e, ...(mehr||[])].map(x=>EINHEIT[x]).join(' + ');

// Pensum: So viele Einheiten zählt ein Tag. Freie Tage zählen nicht, ein Pokalspiel wie zwei
const pensumTag = (e, mehr) => e==='pokal' ? 2 : ruhigerTag(e) ? 0 : 1 + (mehr||[]).length;
const pensumBis = tage => tage.reduce((a,x)=>a+pensumTag(x.e, x.mehr), 0);
// Zusätzlicher Frischeverlust der n-ten Einheit der Woche (ab 1)
const pensumKosten = n => { const b = BALANCE.training.pensum; return n<=b.frei ? 0 : nteWirkung(b.frische, n-b.frei-1); };
const pensumText = n => { const b = BALANCE.training.pensum; return n<=5 ? 'locker' : n<=b.frei ? 'normal' : n<b.murrenAb ? 'hoch' : 'zu viel für den Ligaalltag'; };
// Die wievielte gleiche Einheit der Woche ist das (ab 0)? Erholung zählt als Haupt- und als Zusatzeinheit getrennt
function einheitNr(tage, e, zusatz){
  return tage.reduce((a,x)=> a + (e==='erholung' && zusatz ? 0 : x.e===e ? 1 : 0) + (e==='erholung' && !zusatz ? 0 : (x.mehr||[]).filter(z=>z===e).length), 0);
}
// Frische, die eine Einheit bringt oder kostet, noch ohne Pensum
const einheitFrische = (e, nr, zusatz) => nteWirkung(zusatz && e==='erholung' ? BALANCE.training.zusatz.erholung : BALANCE.training.frische[e], nr);
// Frischeänderung einer ganzen Woche für einen Spieler, der alles voll mitmacht. pensum: Zahl der Einheiten, zuviel: Frische, die allein das Pensum kostet
function wochenFrische(plan, mehr){
  const tage = []; let frische = 0, zuviel = 0;
  plan.forEach((e,i)=>{ const tag = {e, mehr:[]}, liste = [...tage, tag]; let n = pensumBis(tage);
    frische += einheitFrische(e, einheitNr(tage, e, false), false); if(pensumTag(e)===1) zuviel += pensumKosten(n+1);
    (mehr[i]||[]).forEach(z=>{ n = pensumBis(liste); frische += einheitFrische(z, einheitNr(liste, z, true), true); zuviel += pensumKosten(n+1); tag.mehr.push(z); });
    tage.push(tag); });
  return {frische:frische-zuviel, zuviel, pensum:pensumBis(tage)};
}
// Wirkung von n gleichen Einheiten nach einer Liste. n darf ein Bruch sein, wenn ein Teil der Elf weniger trainiert hat
const listenWirkung = (l, n = 0) => { const g = Math.floor(n+1e-9); return wirkungBis(l, g) + Math.max(0, n-g)*nteWirkung(l, g); };
// Was die Trainingswoche (S.tw) im nächsten Spiel bringt: Faktoren für Angriff und Abwehr, Tore nach Standards, Verletzungen und Frischeverlust
function wochenWirkung(tw){
  const b = BALANCE.training, w = tw||{}, beide = listenWirkung(b.spielformBonus, w.sp) + listenWirkung(b.videoBonus, w.vi);
  return {an:1 + beide + listenWirkung(b.angriffBonus, w.an), ab:1 + beide + listenWirkung(b.abwehrBonus, w.ab), st:1 + listenWirkung(b.standardBonus, w.st),
    verl:1 - listenWirkung(b.stabilBonus, w.pr), kon:1 - b.kondition*Math.min(b.konditionMax, w.at||0)};
}

// ----- Vorschlag des Trainingsassistenten für Zusatzeinheiten. lage: aus planVorschlag. Bleibt immer im normalen Pensum -----
function zusatzVorschlag(S, tage, fest, lage){
  const b = BALANCE.trainer.zusatz, mehr = tage.map((e,i)=> i<fest.length ? (S.woche.tage[i].mehr||[]) : []), {st, fehlt, art, sauer, pokal} = lage;
  let platz = Math.min(b.jeStufe[st] - mehr.flat().length, BALANCE.training.pensum.frei - tage.reduce((a,e,i)=>a+pensumTag(e, mehr[i]),0));
  // Der eigene Matchplan geht vor: eine Einheit, oder so viele, wie der Manager selbst eingeplant hatte
  if(!wocheFertig(S) && epPlan(S, S.eigen, spielVon(S, S.eigen))){ let n = begrenzt(epGeplant(S), 1, 2) - mehr.flat().filter(z=>z==='mplan').length, frei = BALANCE.training.pensum.frei - tage.reduce((a,e,i)=>a+pensumTag(e, mehr[i]),0);
    for(const i of pokalDran(S) ? [1,0] : [2,3,1,0,4]) if(n>0 && frei>0 && i>=fest.length && !ruhigerTag(tage[i]) && !mehr[i].length){ mehr[i] = ['mplan']; n--; frei--; platz--; } }
  const wert = {video:b.grund.video + (art==='stark' ? b.passt : 0), standards:b.grund.standards + (art==='eng' ? b.passt : 0), erholung:b.grund.erholung + fehlt*b.muede,
    stabil:b.grund.stabil + Math.max(0,fehlt)*b.muede/2, team:st>=3 ? b.grund.team + sauer*b.sauer : -1, angriff:art==='leicht' && fehlt<=0 && !pokal ? b.grund.spiel : -1, abwehr:art==='stark' && fehlt<=0 && !pokal ? b.grund.spiel : -1};
  const wahl_ = Object.keys(wert).filter(e=>wert[e]>0 && !mehr.some(m=>m.includes(e)) && !tage.includes(e)).sort((x,y)=>wert[y]-wert[x]);
  for(const e of wahl_){ if(platz<=0) break;
    const i = (itHarterTag(e) ? [2,1,3,0] : e==='erholung' ? [2,1,3,0,4] : [3,4,1,2,0]).find(k=>k>=fest.length && !ruhigerTag(tage[k]) && !mehr[k].length);
    if(i===undefined) break; mehr[i] = [e]; platz--; }
  return mehr;
}

// ----- Pensum in der Vorbereitung (Sommer und Winter), siehe js/saison.js und js/winter.js. x.pensum: 0 bis 2 -----
const VORBPENSUM = [
  {name:'Einmal am Tag', text:'Morgens Training, nachmittags Beine hoch. Reicht für einen ordentlichen Start.', wirkt:'keine besondere Wirkung'},
  {name:'Zweimal am Tag', text:'Vormittags laufen, nachmittags Ball. So macht es fast jeder in der Liga.', wirkt:'eingespielter und bessere Aussichten bei der nächsten Aufwertung'},
  {name:'Dreimal am Tag', text:'Vor dem Frühstück geht es in den Wald. Die Physiotherapeuten haben schon Urlaub beantragt.', wirkt:'noch etwas mehr davon, dazu schlechte Laune und eine spürbare Verletzungsgefahr'}];
const vorbPensum = x => BALANCE.training.vorbereitung[x.pensum||0];
function vorbPensumWirken(K, x){ // im Schritt des Trainingslagers, liefert Sätze für das Protokoll
  const b = vorbPensum(x); if(!x.pensum) return [];
  K.kader.forEach(p=>{ if(p.verl>0) return; p.tp = (p.tp||0) + b.tp*(0.15+p.talent*0.05); K.stamm(p, b.stamm); });
  const n = b.moral ? launeAendern(K.kader, b.moral) : 0;
  return [x.pensum===1 ? 'Zwei Einheiten am Tag, und abends wird freiwillig früh geschlafen.' : `Drei Einheiten am Tag. Beim Abendessen schläft der Erste im Kartoffelbrei ein.${n?` Bei ${n===1?'einem Spieler':n+' Spielern'} sinkt die Moral.`:''}`, K.verletzt(b.verletzung, K.kader, 2)];
}
