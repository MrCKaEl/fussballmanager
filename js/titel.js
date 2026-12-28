// ================= Titelkampf und Meisterfeier (ohne Oberfläche, in Node ladbar) =================
// titelLage sagt für einen Verein, wie heiß der Titelkampf vor einem Spieltag ist: k von 0 bis 1. Davon hängen ab: Andrang (ligaAuslastung), angezeigte Stimmung (stadionLaune),
// Choreo auf den Rängen (js/szenerie.js), Zeilen in Büro und Spiel, Meldungen in der Woche und die Zwischenstände der Verfolger im Ticker. Die Spielstärke bleibt unberührt.
// Die Feier (js/ui-feier.js) zeigt jeder Manager einmal je Titel: S.manager[i].feier ist die Saison des zuletzt gefeierten, .rede die der letzten Rede.
// Neue Texte: eine Zeile in den Listen unten. Stellschrauben: BALANCE.titel. Alles wird bei Bedarf angelegt, ohne neue Formatnummer.
const MEISTERREDE = {
  fans:  {name:'„Dieser Titel gehört euch!“', wirkt:'Die Fans sind noch glücklicher', antwort:'Der Platz antwortet mit einem Lied, das elf Strophen hat. Die Mannschaft kann zwei davon.'},
  team:  {name:'„Ich habe nur an der Seitenlinie gestanden.“', wirkt:'Hebt bei vielen Spielern die Moral', antwort:'Die Mannschaft trägt dich einmal über den Balkon. Er ist nicht besonders breit, es dauert neun Sekunden.'},
  chef:  {name:'„Danke an den Vorstand für die Geduld.“', wirkt:'Stärkt das Vertrauen des Vorstands', antwort:'Präsident Oltmanns winkt so lange, bis Frau Kassebaum ihm den Arm herunterdrückt.'}};
const TITELNOTIZ = { // Meldungen in der Woche: {G} nächster Gegner, {V} schärfster Verfolger oder der Tabellenführer
  sicher:['Der Titel ist sicher. In der Geschäftsstelle geht seitdem niemand mehr ans Telefon, man hört nur Gesang.','Zeugwart Pahl poliert schon einen Platz in der Vitrine. Er hat vorsichtshalber zwei Größen vorbereitet.'],
  heim:['Vor der Geschäftsstelle stehen die Leute seit fünf Uhr früh nach Karten für das Spiel gegen {G} an. Frau Behrens verteilt Kaffee.','Titelkampf: Für das Heimspiel gegen {G} sind die Telefone besetzt. Alle drei.','Beim Bäcker gibt es Meisterbrötchen. Der Bäcker sagt, man dürfe das jetzt sagen.','In der Stadt hängen eure Fahnen aus den Fenstern. An einem Haus hängt eine von {V}, dort klingelt oft jemand.','Die Kurve malt seit Tagen in einer Turnhalle. Der Hausmeister hat unterschrieben, dass er nichts gesehen hat.'],
  aus:['Zum Spiel bei {G} wollen mehr Fans mitfahren, als der Gästeblock Plätze hat. Einige lernen jetzt den dortigen Dialekt.','Busfahrer Lüdemann hat für die Fahrt zu {G} ein frisches Hemd bereitgelegt. Es ist das vom letzten Titelkampf, die Größe stimmt nicht mehr.','Auf dem Marktplatz soll das Spiel bei {G} auf einer Leinwand laufen. Das Ordnungsamt möchte gern in der ersten Reihe sitzen.']};
const TITELANPFIFF = {
  sicher:'Die Gäste stehen Spalier, die Ränge singen seit einer Stunde: Hier spielt der Meister',
  matchball:'Vor dem Anpfiff bebt das Stadion. Über der ganzen Tribüne hängt ein Banner: „Holt das Ding“',
  heim:'Titelkampf. Schon beim Aufwärmen ist es so laut, dass der Stadionsprecher aufgibt',
  aus:'Der Gästeblock ist voll und viel lauter, als er dürfte. Die Fans sind im Titelkampf mitgereist'};
const RADIO = { // {V} Konkurrent, {G} dessen Gegner, {S} Zwischenstand aus Sicht des Konkurrenten
  gut:['Jubel auf den Rängen, obwohl hier gar nichts passiert: Gegentor für {V}, dort steht es {S}','Tausend Radios gleichzeitig: {G} trifft gegen {V}, {S}','Auf der Bank flüstert jemand dem Trainer etwas zu, der nickt. {V} hat ein Tor kassiert, {S}'],
  schlecht:['Ein Raunen geht durchs Stadion: {V} trifft gegen {G}, {S}','Die Leute mit dem Radio am Ohr verziehen das Gesicht. Tor für {V}, {S}','Jemand reicht einen Zettel auf die Bank: {V} trifft, {S}. Der Zettel wird gegessen']};

const titelOffen = r => 3*Math.max(0, SPIELTAGE-r.sp); // so viele Punkte kann ein Verein noch holen
// Ist der Titel rechnerisch entschieden? Nach dem letzten Spiel zählt die Tabelle, davor nur ein uneinholbarer Vorsprung an Punkten
function titelSicher(S, vid, tab){
  tab = tab || tabelle(S); const ich = tab.find(r=>r.id===vid);
  return tab.every(r=>r.sp>=SPIELTAGE) ? tab[0].id===vid : tab.every(r=>r===ich || ich.pkt>r.pkt+titelOffen(r));
}
// Lage vor dem Spieltag t, null ohne Titelkampf. ab: Vorsprung (negativ: Rückstand), reicht: was heute zum Titel genügt (punkt, sieg oder glueck, also mit Hilfe der anderen)
function titelLage(S, vid, t, tab){
  const b = BALANCE.titel; if(t<b.ab || t>SPIELTAGE) return null;
  tab = tab || tabelle(S); const ich = tab.find(r=>r.id===vid), andere = tab.filter(r=>r!==ich), v = andere[0], ab = ich.pkt-v.pkt, rest = SPIELTAGE-t+1;
  if(titelSicher(S, vid, tab)) return {k:1, sicher:1, ab, rest, v:v.id};
  if(andere.some(r=>titelSicher(S, r.id, tab)) || -ab>Math.min(b.naehe, 3*rest)) return null;
  const x = {k:(t-b.ab+1)/(SPIELTAGE-b.ab+1)*(ab>=0 ? 1 : 1+ab/(b.naehe+3)), ab, rest, v:v.id};
  if(ich.sp===t-1){ // nur für das nächste Spiel, nicht für den Vorverkauf späterer
    const hoch = Math.max(...andere.map(r=>r.pkt+titelOffen(r))), tief = Math.max(...andere.map(r=>r.pkt+Math.max(0, titelOffen(r)-3)));
    x.reicht = ich.pkt+1>hoch ? 'punkt' : ich.pkt+3>hoch ? 'sieg' : ich.pkt+3>tief || (rest===1 && ich.pkt+3===tief) ? 'glueck' : '';
    if(x.reicht) x.k = Math.max(x.k, b.matchball);
  }
  x.k = Math.round(x.k*100)/100; return x;
}
const titelSatz = (S, x) => { if(!x) return ''; const v = vereinVon(S, x.v).name, n = Math.abs(x.ab), pkt = n===1 ? 'einen Punkt' : `${n} Punkte`;
  if(x.sicher) return 'Der Titel ist sicher, heute wird gefeiert';
  if(x.reicht==='punkt') return 'Ein Punkt reicht zur Meisterschaft';
  if(x.reicht==='sieg') return `Mit einem Sieg seid ihr ${meisterVon(S.liga)}`;
  if(x.reicht==='glueck') return `Mit einem Sieg könnt ihr heute Meister werden, wenn ${v} mitspielt`;
  return `Titelkampf: ${x.ab===0 ? `punktgleich mit ${v}` : x.ab>0 ? `${pkt} vor ${v}` : `${pkt} hinter ${v}`}, noch ${x.rest===1 ? 'ein Spiel' : x.rest+' Spiele'}`; };

// ----- Andrang: Faktor auf die Auslastung. Das eigene Titelrennen zieht am meisten, ein Gast im Titelrennen auch ein wenig -----
function titelAndrang(S, sp, tab){
  const b = BALANCE.titel; if(sp.t<b.ab) return 1;
  const h = titelLage(S, sp.h, sp.t, tab), g = titelLage(S, sp.g, sp.t, tab);
  return 1 + (h ? h.k*b.andrang : 0) + (g ? g.k*b.andrangGast : 0);
}

// ----- Im laufenden Spiel: Die Lage steht beim Anpfiff fest (L.titel), dazu kommen die Spiele der Konkurrenz mit ihren Toren zur richtigen Minute -----
function titelHeute(S, sp, L){
  if(L.titel) return L.titel;
  const x = L.titel = {}; if(istPokal(sp)) return x;
  const tab = tabelle(S);
  [sp.h, sp.g].forEach(id=>{ const l = titelLage(S, id, sp.t, tab); if(l) x[id] = l; });
  return x;
}
// Spiele der Konkurrenten, die noch mitreden, höchstens zwei. Spiele anderer Manager, die erst noch kommen, bleiben außen vor
function titelRivalen(S, sp, vid, tab){
  const ich = tab.find(r=>r.id===vid);
  return tab.filter(r=>r.id!==vid && Math.abs(r.pkt-ich.pkt)<=Math.min(BALANCE.titel.naehe, titelOffen(r))).slice(0,2)
    .map(r=>({id:r.id, x:S.spiele.find(s=>s.t===sp.t && s!==sp && (s.h===r.id || s.g===r.id))})).filter(r=>r.x && r.x.th!==null && !(S.schlange||[]).some(q=>spielZu(S,q)===r.x));
}
// Zwischenstand eines anderen Spiels zur Minute min: [Tore von vid, Gegentore]
const standZu = (x, vid, min) => x.tore.reduce((a,t)=>{ if(t[0]<=min) a[(t[2] ? x.g : x.h)===vid ? 0 : 1]++; return a; }, [0,0]);
// Tabelle, wenn jetzt überall Schluss wäre
function blitzTabelle(S, sp, min){
  const tab = tabelle(S).map(r=>({...r})), da = o => tab.find(r=>r.id===o), offen = new Set((S.schlange||[]).map(q=>spielZu(S,q)));
  S.spiele.forEach(x=>{ if(x.t!==sp.t || (x!==sp && (x.th===null || offen.has(x)))) return;
    const [a,b] = x===sp ? [sp.th, sp.tg] : standZu(x, x.h, min), h = da(x.h), g = da(x.g);
    h.tp += a; h.tm += b; g.tp += b; g.tm += a; h.sp++; g.sp++; h.pkt += a>b ? 3 : a===b ? 1 : 0; g.pkt += b>a ? 3 : a===b ? 1 : 0; });
  return tab.sort((a,b)=>b.pkt-a.pkt || (b.tp-b.tm)-(a.tp-a.tm) || b.tp-a.tp);
}
// Aufruf nach jeder gespielten Minute eines Livespiels
function titelMinute(S, sp, L){
  if(!L.ticker || istPokal(sp)) return;
  const lage = titelHeute(S, sp, L), menschen = [sp.h, sp.g].filter(id=>istMensch(S,id) && lage[id]);
  if(!menschen.length) return;
  const vid = menschen.includes(S.eigen) ? S.eigen : menschen[0], x = lage[vid];
  if(L.min===1 && !L.titelruf){ L.titelruf = 1; if(x.k>=BALANCE.titel.zeigen) L.ticker.push([1,'info', vid===sp.h ? TITELANPFIFF[x.sicher ? 'sicher' : x.reicht ? 'matchball' : 'heim'] : TITELANPFIFF.aus]); }
  if(x.sicher || x.k<BALANCE.titel.zeigen || menschen.length>1) return; // spielen zwei Manager gegeneinander, wäre jede Meldung für einen falsch
  titelRivalen(S, sp, vid, tabelle(S)).forEach(r=> r.x.tore.filter(t=>t[0]===L.min).slice(-1).forEach(t=>{ // zwei Tore in einer Minute: eine Meldung mit dem neuen Stand
    const seins = (t[2] ? r.x.g : r.x.h)===r.id, st = standZu(r.x, r.id, L.min), g = r.x.h===r.id ? r.x.g : r.x.h, l = RADIO[seins ? 'schlecht' : 'gut'];
    L.ticker.push([L.min,'radio', l[(L.min+st[0]+st[1])%l.length].replace('{V}', vereinVon(S,r.id).name).replace('{G}', vereinVon(S,g).name).replace('{S}', `${st[0]}:${st[1]}`)]);
    (L.radio = L.radio||[]).push([L.min, seins ? -1 : 1]);
  }));
}
// Zuschlag auf die angezeigte Stimmung der Heimfans
function titelLaune(S, sp, L){
  const b = BALANCE.titel, x = titelHeute(S, sp, L)[sp.h]; if(!x) return 0;
  return x.k*(x.sicher ? b.launeSicher : b.laune) + (L.radio||[]).reduce((a,[min,s])=>{ const her = L.min-min; return a + (her>=0 && her<b.radioNachhall ? s*b.radio*(1-her/b.radioNachhall) : 0); }, 0);
}
// Nach dem Spieltag t, für den aktiven Manager: eine Meldung zur Woche, solange es um den Titel geht
function titelMeldung(S, t){
  const tab = tabelle(S), m = S.manager[S.aktiv], sag = text => S.nachrichten.push({t, text, typ:'titel'});
  if(t<BALANCE.titel.ab-1) return;
  if(titelSicher(S, S.eigen, tab)){ if(m.titel!==S.saison){ m.titel = S.saison; sag(`${vereinVon(S,S.eigen).name} ist ${meisterVon(S.liga)} ${S.saison}/${String(S.saison+1).slice(2)}${t<SPIELTAGE ? `, ${SPIELTAGE-t===1 ? 'einen Spieltag' : SPIELTAGE-t+' Spieltage'} vor Schluss` : ''}!`); return; } }
  if(t>=SPIELTAGE) return;
  const x = titelLage(S, S.eigen, t+1, tab), sp = spielAm(S, vereinVon(S,S.eigen), t+1); if(!x || x.k<BALANCE.titel.zeigen || !sp) return;
  const l = TITELNOTIZ[x.sicher ? 'sicher' : sp.h===S.eigen ? 'heim' : 'aus'], g = vereinVon(S, sp.h===S.eigen ? sp.g : sp.h).name;
  sag(l[(t+S.saison)%l.length].replace('{G}', g).replace('{V}', vereinVon(S,x.v).name));
}

// ----- Meisterfeier -----
// Titel, den der aktive Manager noch nicht gefeiert hat: {saison, verein} oder null. Auch der aus der Vorsaison, falls das Update erst danach kam
function feierOffen(S){
  const m = S.manager[S.aktiv], alt = S.historie[S.historie.length-1];
  const x = S.spieltag>BALANCE.titel.ab && !amSpieltag(S) && titelSicher(S, S.eigen) ? {saison:S.saison, verein:S.eigen}
    : alt && alt.saison===S.saison-1 && alt.platz===1 ? {saison:alt.saison, verein:alt.meister} : null;
  return x && (m.feier||0)<x.saison ? x : null;
}
const titelZahl = S => S.historie.filter(h=>h.platz===1).length + (S.spieltag>BALANCE.titel.ab && !amSpieltag(S) && titelSicher(S, S.eigen) ? 1 : 0);
// Der Titel, der gerade gilt: bis der nächste Meister feststeht. null, wenn ihn der aktive Manager nicht hat
function titelTraeger(S){
  if(S.spieltag>BALANCE.titel.ab && !amSpieltag(S)){ const tab = tabelle(S); if(titelSicher(S, tab[0].id, tab)) return tab[0].id===S.eigen ? {saison:S.saison, verein:S.eigen} : null; }
  const alt = S.historie[S.historie.length-1];
  return alt && alt.saison===S.saison-1 && alt.platz===1 && alt.meister===S.eigen ? {saison:alt.saison, verein:alt.meister} : null;
}
// Mannschaft und Zahlen der Meistersaison. Nach dem letzten Spieltag stehen die Zahlen in p.hist, davor in p.sn. Wer den Verein verlassen hat, feiert mit
function feierDaten(S, saison, vid){
  const zahlen = p => { const h = (p.hist||[]).find(x=>x[0]===saison && x[1]===vid); return h ? h.slice(2) : saison===S.saison && p.verein===vid && p.sn && !(p.hist||[]).some(x=>x[0]===saison) ? p.sn : null; };
  const kader = S.spieler.map(p=>({p, z:zahlen(p)})).filter(x=>x.z && x.z[0]).sort((a,b)=>b.z[0]-a.z[0] || b.p.staerke-a.p.staerke);
  const tw = kader.find(x=>x.p.pos==='TW'), elf = [tw, ...kader.filter(x=>x.p.pos!=='TW')].filter(Boolean).slice(0,11), viel = kader.filter(x=>x.z[0]>=10), schnitt = x => x.z[2]/2/x.z[0];
  const chronik = (S.chronik||[]).find(c=>c.saison===saison), tab = chronik ? chronik.tab : tabelle(S).map(r=>[r.id, r.pkt]);
  return {saison, vid, elf, tab, spiele:saison===S.saison ? tabelle(S).find(r=>r.id===vid) : null,
    kapitaen:(saison>=S.saison-1 && elf.find(x=>x.p.id===kapitaenId(S, vid))) || elf.find(x=>x.p.charakter==='Führungsspieler') || elf.filter(x=>x!==tw).sort((a,b)=>b.p.alter-a.p.alter)[0] || elf[0],
    tor:kader.filter(x=>x.z[1]).sort((a,b)=>b.z[1]-a.z[1])[0], note:viel.slice().sort((a,b)=>schnitt(a)-schnitt(b))[0], dauer:kader[0], jung:viel.slice().sort((a,b)=>a.p.alter-b.p.alter)[0], schnitt};
}
// Rede auf dem Rathausbalkon, einmal je Titel. Liefert den Text danach
function feierRede(S, saison, k){
  const m = S.manager[S.aktiv], b = BALANCE.titel.rede; if((m.rede||0)>=saison || !MEISTERREDE[k]) return '';
  m.rede = saison; m.redeWahl = k;
  if(k==='chef') vertrauenAendern(S, b.vorstand, 'Rede auf dem Rathausbalkon');
  if(k==='fans') fanGefuehl(fansVon(S, vereinVon(S,S.eigen)), b.fans);
  const n = k==='team' ? launeAendern(spielerVon(S,S.eigen), b.moral) : 0;
  return `${MEISTERREDE[k].antwort}${n ? ' '+launeText(n, true) : ''}`;
}
