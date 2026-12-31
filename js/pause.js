// ================= Zeitraffer der Sommer- und Winterpause: rechnet den Plan Tag für Tag, hält bei besonderen Fällen an (ohne Oberfläche, in Node ladbar) =================
// Drei Abschnitte benutzen dieselbe Maschine: winter (S.winter), juni (S.sommer, bis zum 30. Juni) und juli (S.vorb, Vorbereitung bis zum ersten Spieltag).
// Solange ein Abschnitt läuft, hat er ein Feld lauf = {tag, n, log, z, faelle, fall, rest}. tag: Tage vor dem Start der nächsten Runde, n: so viele Schritte sind gerechnet,
// z: Zwischenwerte (beim Start festgelegt, unterwegs verändert), faelle: [{k, tag}], fall: {k, d} wartet auf eine Entscheidung, rest: was der Plan noch kostet.
// Die Schritte leiten sich jedes Mal neu aus dem Plan ab (winterSchritte, juniSchritte, juliSchritte), der Kader wird je Schritt frisch gelesen. Transfers unterwegs wirken also mit.
// Ohne Halt (pausenRest) entscheidet das Team die offenen Fälle, neue kommen nicht dazu. Stellschrauben: BALANCE.pause.
const PAUSENART = {
  winter:{plan:S=>winterVon(S), v:S=>datumVon(S,WINTER), schritte:(S,v,x)=>winterSchritte(S,v,x), start:(S,v,x)=>winterStart(S,v,x), ende:(S,v,x)=>winterEnde(S,v,x), get t(){ return WINTER+1; }, posten:'Winterpause', fehlt:'fehlt zum Start ins neue Jahr'},
  juni:  {plan:S=>sommerVon(S), schritte:(S,v,x)=>juniSchritte(S,v,x), start:(S,v,x)=>juniStart(S,v,x), ende:()=>{}, get t(){ return SPIELTAGE+1; }, posten:'Vorbereitung', fehlt:'fehlt zum Start'},
  juli:  {plan:S=>planungVon(S), schritte:(S,v,x)=>juliSchritte(S,v,x), start:(S,v,x)=>juliStart(S,v,x), ende:(S,v,x)=>juliEnde(S,v,x), t:0, posten:'Vorbereitung', fehlt:'fehlt zum Start'}};
const tageBis = (start, tag) => Math.round((start-tag)/864e5);
const pausenStart = (S, art) => art==='winter' ? datumVon(S,WINTER+1) : art==='juni' ? datumVon(naechsteSaison(S),1) : datumVon(S,1); // der Tag, bis zu dem gezählt wird

// Der laufende Abschnitt des aktiven Managers: {art, x: Plan, L: Lauf} oder null
function pausenStand(S){
  const g = (art, x) => x && x.saison===S.saison && x.lauf ? {art, x, L:x.lauf} : null;
  return winterOffen(S) ? g('winter', S.winter) : planungOffen(S) ? g('juli', S.vorb) : sommerOffen(S) ? g('juni', S.sommer) : null;
}
const pausenReserve = S => { const P = pausenStand(S); return P ? P.L.rest : 0; };
function pausenSchritte(S, art, x){
  const v = vereinVon(S,S.eigen), l = [...PAUSENART[art].schritte(S, v, x), ...x.lauf.faelle.map(f=>({tag:f.tag, f:K=>fallStellen(K, f.k)}))];
  return l.sort((a,b)=>b.tag-a.tag);
}
function pausenStarten(S, art, mitFaellen){
  const A = PAUSENART[art], v = vereinVon(S,S.eigen), x = A.plan(S); if(x.lauf) return x.lauf;
  const z = A.start(S, v, x); // {von: erster Tag, markt: Tag, an dem der Markt sich bewegt, ...}
  x.lauf = {tag:z.von, n:0, log:[], z, faelle:[], fall:null, rest:0};
  if(mitFaellen) x.lauf.faelle = faelleZiehen(S, art, x);
  x.lauf.rest = pausenOffen(S, art, x);
  return x.lauf;
}
const pausenOffen = (S, art, x) => pausenSchritte(S, art, x).slice(x.lauf.n).reduce((a,s)=>a+(s.kosten||0), 0);
// Alles, was ein Schritt oder ein Fall braucht
function pausenKontext(S, P, tag){
  const A = PAUSENART[P.art], v = vereinVon(S,S.eigen), nm = p => `${p.vorname} ${p.name}`;
  const K = {S, v, art:P.art, x:P.x, L:P.L, z:P.L.z, tag, nm, f:fansVon(S,v), kader:spielerVon(S,v.id),
    p:id=>K.kader.find(p=>p.id===id), fit:()=>K.kader.filter(p=>!(p.verl>0)),
    buch:(text, betrag)=>{ if(!betrag) return; v.konto += betrag; S.buchungen.push({t:A.t, text, betrag, k:A.posten}); },
    merken:(art, titel, texte, ton)=> P.L.log.push({tag, art, titel, texte:texte.filter(Boolean), ...(ton!==undefined ? {ton} : {})}),
    stamm:(p, n)=>{ p.stamm = begrenzt(p.stamm+n, 0, 10); },
    mued:(p, n)=>{ const m = K.z.mued = K.z.mued||{}; m[p.id] = (m[p.id]||0)+n; },
    ausfall:(p, spiele)=>{ const was = vorbVerletzung(S, p, spiele); return `${nm(p)} verletzt sich${was?` (${was})`:''} und ${A.fehlt} ${spiele===1?'ein Spiel':spiele+' Spiele'}.`; },
    verletzt:(chance, wer, max)=>{ const w = wer.filter(p=>!(p.verl>0)); return !w.length || Math.random()>=chance ? '' : K.ausfall(wahl(w), ganz(1,max)); }};
  return K;
}
// Ein Schritt weiter. Liefert tag (ein ruhiger Tag ist vergangen), ereignis, still, fall (wartet auf eine Entscheidung) oder ende
function pausenTick(S, ohneHalt){
  const P = pausenStand(S); if(!P) return 'ende'; const L = P.L; if(L.fall) return 'fall';
  const schritte = pausenSchritte(S, P.art, P.x), s = schritte[L.n], vorher = L.log.length;
  if(s && s.tag<L.tag){ L.tag = ohneHalt ? s.tag : L.tag-1; return 'tag'; }
  if(s){ L.n++; s.f(pausenKontext(S, P, s.tag)); L.rest = pausenOffen(S, P.art, P.x); }
  if(L.n>=schritte.length){ pausenBeenden(S, P); return 'ende'; }
  return L.fall ? 'fall' : L.log.length>vorher ? 'ereignis' : 'still';
}
function pausenBeenden(S, P){
  P.x.log = P.L.log.map((l,i)=>[l,i]).sort((a,b)=>b[0].tag-a[0].tag || a[1]-b[1]).map(a=>a[0]); delete P.x.lauf;
  PAUSENART[P.art].ende(S, vereinVon(S,S.eigen), P.x);
}
// Rest ohne Halt. Noch nicht gestellte Fälle entfallen, ein offener wird vom Team entschieden
function pausenRest(S){
  const P = pausenStand(S); if(!P) return;
  P.L.ohne = 1; if(P.L.fall) fallEntscheiden(S);
  while(pausenTick(S, true)!=='ende');
}
// Ein ganzer Abschnitt auf einmal, für Simulation und alle, die nicht planen
function pausenDurch(S, art){ pausenStarten(S, art, false); pausenRest(S); }

// Neue Namen auf der Transferliste und Gebote für eigene Spieler, einmal je Abschnitt
function pausenMarkt(K){
  const {S} = K, neu = marktFuellen(S, BALANCE.pause.markt).sort((a,b)=>b.staerke-a.staerke), da = new Set((S.angebote||[]).map(a=>a.pid)); gebote(S);
  const g = (S.angebote||[]).filter(a=>!da.has(a.pid));
  if(neu.length) K.merken('markt', 'Bewegung auf dem Transfermarkt', [`Neu auf der Liste: ${neu.map(p=>`${K.nm(p)} (${p.pos}, Stärke ${sk(p.staerke)}, ${vereinVon(S,p.verein).kurz})`).join(', ')}.`]);
  if(g.length && !K.L.ohne) K.L.fall = {k:'gebot', d:{pid:g[0].pid, liste:1}};
}

// ----- Besondere Fälle -----
// wo: Abschnitte. tage(F): mögliche Tage, F = {S, x, art, z, auftakt, lager, tests, bis}. such(K): Einzelheiten für diesen Kader oder null, dann fällt der Fall aus.
// text(K,d), wahl(K,d): [[Knopf, was daran hängt, Wirkung(K,d) => Text]]. egal: das nimmt das Team, wenn niemand entscheidet. gilt(K,d): hat der Fall noch einen Sinn?
const spanne = (a, b) => Array.from({length:Math.max(0, a-b+1)}, (_,i)=>a-i);
const einer = (K, f, daten) => { const w = K.fit().filter(p=>!p.leihe && f(p)); return w.length ? {pid:wahl(w).id, ...(daten||{})} : null; };
const auchSie = (K, d) => K.kader.filter(p=>p.id!==d.pid);
const PAUSENFALL = {
  spaet:{wo:['winter','juli'], tage:F=>[F.auftakt], egal:1, titel:'Einer fehlt beim Auftakt', such:K=>einer(K, p=>p.charakter!=='Ehrgeizig'),
    text:(K,d)=>`${K.nm(K.p(d.pid))} ist nicht da. Sein Flug gehe erst morgen, schreibt er. Auf dem Foto dazu sieht man einen Pool und zwei Strohhalme.`,
    wahl:()=>[
      [`Geldstrafe, ${tsdT(BALANCE.pause.strafe)}`, 'Ordnung im Kader, schlechte Laune bei ihm', (K,d)=>{ launeAendern([K.p(d.pid)], -1); auchSie(K,d).forEach(p=>K.stamm(p, 0.2)); K.buch('Geldstrafe', BALANCE.pause.strafe); return 'Er zahlt. Die Kabine nimmt es zur Kenntnis, und am nächsten Morgen sind alle zehn Minuten zu früh.'; }],
      ['Unter vier Augen', 'Ihm fehlt etwas Trainingszeit, sonst bleibt es ruhig', (K,d)=>{ K.stamm(K.p(d.pid), -0.5); return 'Er entschuldigt sich, auch für die Strohhalme.'; }],
      ['Schwamm drüber', 'Er freut sich, manche andere nicht', (K,d)=>{ launeAendern([K.p(d.pid)], 1); return `Er bringt Kekse mit. ${launeText(launeAendern(auchSie(K,d), -0.08), false)}`; }]]},
  absage:{wo:['winter','juli'], tage:F=>F.tests.filter(t=>t.art!=='frei' && t.art!=='europa' && t.tag+2<F.auftakt).map(t=>t.tag+2), egal:0, titel:'Der Testspielgegner sagt ab',
    such:K=>{ const t = (K.art==='winter' ? winterTests(K.x) : vorbTests(K.S)).find(t=>t.tag===K.tag-2); return t && t.art!=='frei' ? {i:t.i, art:t.art} : null; },
    text:()=>'Magen-Darm, meldet der Gegner fürs Wochenende. Betroffen seien alle bis auf den Koch.',
    wahl:()=>[
      ['Dorfklub einladen', 'Ersatz aus der Nachbarschaft, kostet wenig Kraft', (K,d)=>{ (K.z.test = K.z.test||{})[d.i] = 'dorf'; return 'Der Dorfklub sagt nach vier Sekunden zu und fragt nach den Umkleiden.'; }],
      ['Trainieren statt spielen', 'Etwas eingespielter, etwas müder', (K,d)=>{ (K.z.test = K.z.test||{})[d.i] = 'frei'; K.kader.forEach(p=>K.stamm(p, 0.5)); K.z.last += 2; return 'Zwei Einheiten, eine Ansprache. Die Ansprache war länger.'; }],
      ['Allen freigeben', 'Frischere Beine und etwas Moral, dafür fehlt das Spiel', (K,d)=>{ (K.z.test = K.z.test||{})[d.i] = 'frei'; K.z.last -= 2; return `Um elf ist der Parkplatz leer, einschließlich der Trainer. ${launeText(launeAendern(K.kader, 0.12), true)}`; }]]},
  karten:{wo:['winter','juli'], tage:F=>F.x.lager==='heim' ? [] : [F.lager-2], egal:2, titel:'Licht in Zimmer 12', such:K=>K.fit().length>4 ? {pids:mischen(K.fit()).slice(0,5).map(p=>p.id)} : null,
    text:(K,d)=>`Halb drei in der Nacht. Fünf Mann um ein Kartenspiel, auf dem Tisch liegt Kleingeld. ${K.nm(K.p(d.pids.find(id=>K.p(id)))||K.kader[0])} hat ein gutes Blatt und ein schlechtes Versteck.`,
    wahl:()=>[
      ['Licht aus, morgen Strafrunden', 'Mehr Disziplin, einige sind sauer', K=>{ K.kader.forEach(p=>K.stamm(p, 0.4)); return `Fünf Mann laufen, zwanzig schauen beim Frühstück zu. ${launeText(launeAendern(K.kader, -0.08), false)}`; }],
      ['Dazusetzen', 'Gut für die Moral, der nächste Vormittag ist hin', K=>{ K.z.last += 2; return `Du verlierst 40 € und gewinnst die Kabine. ${launeText(launeAendern(K.kader, 0.15), true)}`; }],
      ['Nichts gesehen', 'Die fünf sind morgen müde', (K,d)=>{ d.pids.forEach(id=>{ const p = K.p(id); if(p) K.mued(p, -4); }); return 'Beim Frühstück haben fünf Spieler auffällig kleine Augen und einer auffällig viel Kleingeld.'; }]]},
  gebot:{wo:['winter','juni','juli'], tage:F=>spanne(F.z.von-3, F.bis+3), egal:2, titel:'Ein Verein ruft an',
    such:K=>{ const S = K.S; if(!fensterOffen(S) || K.kader.length<=BALANCE.kaderMin) return null; const elf = new Set(besteElf(S, K.v.id, K.v.formation, true));
      const p = wahl(K.kader.filter(p=>!p.leihe && !p.ende && !p.frei && !(p.verl>0) && p.alter<=31 && !(S.angebote||[]).some(a=>a.pid===p.id)).sort((a,b)=>b.staerke-a.staerke).slice(0,14)); if(!p) return null;
      const betrag = Math.round(marktwert(p)*zufall(...BALANCE.pause.gebot)/50000)*50000, w = S.vereine.filter(v=>!istMensch(S,v.id) && v.konto>betrag && spielerVon(S,v.id).length<26).concat(mischen(auslandInteressenten(S, p, betrag)).slice(0,8)); if(!w.length) return null;
      (S.angebote = S.angebote||[]).push({pid:p.id, vid:wahl(w).id, betrag, t:S.spieltag}); return {pid:p.id, elf:elf.has(p.id) ? 1 : 0}; },
    gilt:(K,d)=>!!K.p(d.pid) && (K.S.angebote||[]).some(a=>a.pid===d.pid),
    text:(K,d)=>{ const a = K.S.angebote.find(a=>a.pid===d.pid), p = K.p(d.pid), v = vereinVon(K.S,a.vid);
      return `${v.name} bietet ${mioT(a.betrag)} für ${K.nm(p)} (${p.pos}, Stärke ${sk(p.staerke)}, Marktwert ${mioT(marktwert(p))}). ${a.nach ? 'Mehr geben sie nicht, sagen sie. Diesmal klingt es ehrlich.' : d.liste ? 'Er steht auf deiner Verkaufsliste.' : d.elf ? 'Er gehört in deine Elf. Schatzmeisterin Kassebaum hat trotzdem schon den Taschenrechner auf dem Tisch.' : 'Er steht nicht in deiner ersten Elf.'}${K.f.liebling===p.id ? ' Die Fans lieben ihn, ein Verkauf würde sie entsetzen.' : ''}`; },
    wahl:(K,d)=>{ const S = K.S, i = S.angebote.findIndex(a=>a.pid===d.pid), a = S.angebote[i], weg = ()=>{ S.angebote = S.angebote.filter(a=>a.pid!==d.pid); };
      return [
        [`Verkaufen für ${mioT(a.betrag)}`, 'Er ist sofort weg', ()=>angebotAnnehmen(S, i)],
        a.nach ? null : ['Mehr verlangen', 'Kann das Gebot heben oder platzen lassen', ()=>{ const r = nachverhandeln(S, i); return S.angebote.some(a=>a.pid===d.pid) ? {weiter:r} : r; }],
        ['Ablehnen', 'Er bleibt', ()=>{ const p = K.p(d.pid); weg(); const boese = p.charakter==='Ehrgeizig' && Math.random()<0.4 && launeAendern([p], -1); return boese ? `${p.name} hätte gern gewechselt und lässt es dich merken.` : `${p.name} bleibt und tut so, als hätte er von nichts gewusst.`; }]].filter(Boolean); }},
  sonder:{wo:['winter','juli'], tage:F=>spanne(F.auftakt-2, F.bis+3), egal:1, titel:'Bitte um Sonderurlaub', such:K=>einer(K, p=>p.alter>=20),
    text:(K,d)=>`${K.nm(K.p(d.pid))} möchte drei Tage frei. Seine Schwester heiratet. Es ist in diesem Jahr das zweite Mal, er habe aber ein gutes Gefühl.`,
    wahl:()=>[
      ['Drei Tage frei', 'Hebt seine Moral, kostet Eingespieltheit', (K,d)=>{ const p = K.p(d.pid); launeAendern([p], 1); K.stamm(p, -1); return 'Er kommt mit einem Stück Torte für die Geschäftsstelle zurück. Frau Behrens hat es allein gegessen.'; }],
      ['Ein Tag muss reichen', 'Niemand jubelt, niemand schmollt', (K,d)=>{ K.stamm(K.p(d.pid), -0.3); return 'Er schafft Standesamt und Buffet, das Tanzen verpasst er. Er wirkt erleichtert.'; }],
      ['Geht nicht', 'Er bleibt im Training, die Moral sinkt', (K,d)=>{ launeAendern([K.p(d.pid)], -1); return 'Er verfolgt die Trauung per Video, auf der Massagebank, mit Ton.'; }]]},
  blessur:{wo:['winter','juli'], tage:F=>spanne(F.auftakt-3, F.bis+2), egal:0, titel:'Einer humpelt', such:K=>einer(K, ()=>true),
    text:(K,d)=>`${K.nm(K.p(d.pid))} zieht nach dem Vormittag das Bein nach. „Geht schon“, sagt er. Der Physiotherapeut sagt nichts, aber sehr deutlich.`,
    wahl:()=>[
      ['Ein paar Tage schonen', 'Verliert Eingespieltheit, sonst passiert nichts', (K,d)=>{ K.stamm(K.p(d.pid), -1); K.mued(K.p(d.pid), 4); return 'Er fährt drei Tage Ergometer und kennt jetzt jede Fliese in diesem Raum.'; }],
      [`Zum Spezialisten, ${tsdT(BALANCE.pause.arzt)}`, 'Kostet Geld, er verpasst fast nichts', (K,d)=>{ K.buch('Untersuchung beim Spezialisten', -BALANCE.pause.arzt); K.stamm(K.p(d.pid), -0.2); return 'Der Spezialist verschreibt andere Einlagen und ein Autogramm für seinen Sohn.'; }],
      ['Durchziehen', 'Geht oft gut. Oft ist nicht immer', (K,d)=>{ const p = K.p(d.pid); if(Math.random()<BALANCE.pause.durchziehen) return K.ausfall(p, ganz(1,4)); K.stamm(p, 0.7); return 'Am nächsten Morgen ist nichts mehr zu sehen. Der Physiotherapeut schaut trotzdem so.'; }]]},
  talent:{wo:['winter','juli'], tage:F=>F.x.lager==='heim' ? [] : [Math.min(F.auftakt, F.lager+1)], egal:1, titel:'Der U19-Trainer fragt',
    such:K=>{ const p = jugendVon(K.S,K.v).spieler.filter(p=>p.alter>=16).sort((a,b)=>b.staerke-a.staerke)[0]; return p ? {pid:p.id, jung:1} : null; }, gilt:(K,d)=>jugendVon(K.S,K.v).spieler.some(p=>p.id===d.pid),
    text:(K,d)=>{ const p = K.v.jugend.spieler.find(p=>p.id===d.pid); return `${jname(p)} (${p.alter}) darf ins Trainingslager mit, wenn du willst. Seine Mutter hat schon zugesagt, sein Mathelehrer noch nicht.`; },
    wahl:()=>[
      ['Mitnehmen', 'Bringt ihn voran, die Profis üben etwas weniger zusammen', (K,d)=>{ const p = K.v.jugend.spieler.find(p=>p.id===d.pid); p.staerke = Math.round(Math.min(p.potenzial, p.staerke+BALANCE.pause.talent)*10)/10; K.fit().forEach(q=>K.stamm(q, -0.2)); return `${p.name} tunnelt den Kapitän und trägt danach drei Tage lang die Bälle.`; }],
      ['Nur zwei Einheiten', 'Ein kleiner Schritt für ihn', (K,d)=>{ const p = K.v.jugend.spieler.find(p=>p.id===d.pid); p.staerke = Math.round(Math.min(p.potenzial, p.staerke+BALANCE.pause.talent/3)*10)/10; return 'Er darf mitlaufen und behält den Leibchenbeutel als Andenken.'; }],
      ['Erst die Schule', 'Die Profis bleiben unter sich', K=>{ K.fit().forEach(q=>K.stamm(q, 0.1)); return 'Der Mathelehrer schickt eine Postkarte.'; }]]},
  zaun:{wo:['winter','juli'], tage:F=>spanne(F.auftakt-2, F.bis+2), egal:1, titel:'Ein Bus zu viel', such:()=>({}),
    text:()=>'Ein Fanklub hat sich im Datum geirrt und steht mit 50 Leuten und zwei Kuchen am Zaun. Heute sollte geheim trainiert werden.',
    wahl:()=>[
      ['Tor auf', 'Freut die Fans, das Training wird ein Volksfest', K=>{ fanGefuehl(K.f, {kurve:3, stamm:3, familie:3}); K.kader.forEach(p=>K.stamm(p, -0.3)); return 'Der Kuchen reicht für alle, die Konzentration für niemanden.'; }],
      ['Eine halbe Stunde Autogramme', 'Ein kleines Plus bei den Fans', K=>{ fanGefuehl(K.f, {stamm:1, familie:2}); return 'Ein Junge lässt sich seinen Gipsarm unterschreiben. Auf dem steht schon der Name des Nachbarvereins.'; }],
      ['Vorhang zu', 'Das Training bleibt geheim, die Kurve murrt', K=>{ fanGefuehl(K.f, {kurve:-3, stamm:-2}); K.kader.forEach(p=>K.stamm(p, 0.4)); return 'Die Standardvariante sitzt. Der Kuchen steht noch am Zaun.'; }]]},
  frost:{wo:['winter'], tage:F=>['sonne','golf'].includes(F.x.lager) ? [] : spanne(F.auftakt-1, F.bis+2), egal:1, titel:'Der Platz ist gefroren', such:()=>({}),
    text:()=>'Minus elf Grad. Der Platzwart hat den Ball fallen lassen, um es zu zeigen. Der Ball ist kaputt.',
    wahl:()=>[
      [`Soccerhalle mieten, ${tsdT(BALANCE.pause.halle)}`, 'Kostet Geld, das Training läuft', K=>{ K.buch('Miete der Soccerhalle', -BALANCE.pause.halle); K.kader.forEach(p=>K.stamm(p, 0.5)); return 'Auf dem Nachbarfeld feiert jemand Kindergeburtstag. Es steht 2:0 für die Achtjährigen.'; }],
      ['Waldlauf', 'Kostet etwas Kraft', K=>{ K.z.last += 1; K.kader.forEach(p=>K.stamm(p, 0.2)); return 'Zweiundzwanzig laufen los, zwanzig kommen an. Zwei sitzen beim Bäcker.'; }],
      ['Tee und Taktiktafel', 'Schont die Beine', K=>{ K.z.last -= 1; return 'Nach vierzig Minuten hebt jemand die Hand. Er wollte nur wissen, ob es noch Tee gibt.'; }]]},
  heimweh:{wo:['winter','juni'], tage:F=>F.art==='juni' ? spanne(F.z.von-12, F.bis+2) : spanne(Math.min(30, F.z.von), F.auftakt+2), egal:2, titel:'Anruf aus dem Urlaub', such:K=>einer(K, p=>p.moral<=-1 && !p.frei && !p.ende && !p.vk),
    text:(K,d)=>`${K.nm(K.p(d.pid))} ruft an, im Hintergrund rauscht das Meer. Er denke gerade viel nach. Vor allem über andere Vereine.`,
    wahl:(K,d)=>[
      ['Zuhören', 'Kann seine Moral heben', (K,d)=>{ const p = K.p(d.pid); if(Math.random()<0.65){ launeAendern([p], 1); return 'Zwei Stunden, dann ist sein Akku leer und seine Laune besser.'; } return 'Nach zehn Minuten hält er das Telefon ins Meer. Er nennt es ein Funkloch.'; }],
      [`Auf die Verkaufsliste, ${mioT(marktwert(K.p(d.pid)))}`, 'Andere Vereine können jetzt für ihn bieten', (K,d)=>{ const p = K.p(d.pid); p.vk = marktwert(p); return 'Du findest ihn im Markt unter „Verkaufen“. Er hat sein Profilbild schon geändert.'; }],
      ['Schönen Urlaub noch', 'Erledigt sich vielleicht von selbst', (K,d)=>{ if(Math.random()<0.4) launeAendern([K.p(d.pid)], -1); return 'Er schickt ein Foto vom Sonnenuntergang. Ohne Text.'; }]]},
  trikot:{wo:['juni'], tage:F=>spanne(F.z.von-10, F.bis+2), egal:2, titel:'Drei Entwürfe fürs neue Trikot', such:()=>({}),
    text:()=>'Der Ausrüster schickt drei Entwürfe: einen von früher, einen von übermorgen und einen Brief, dass es eilt.',
    wahl:()=>[
      ['Den von früher', 'Gefällt der Kurve und den Stammgästen', K=>{ fanGefuehl(K.f, {kurve:3, stamm:3, familie:-1}); return 'Beirat Stelljes hat noch das Original im Schrank. Es passt ihm nicht mehr, er sagt, es sei eingelaufen.'; }],
      ['Den von übermorgen', 'Gefällt den Familien, die Kurve schluckt', K=>{ fanGefuehl(K.f, {kurve:-3, stamm:-1, familie:6}); return 'Das Muster stellt laut Ausrüster Wind dar. Die Kurve sieht eine Tapete.'; }],
      ['Die Fans abstimmen lassen', 'Ein wenig Sympathie überall', K=>{ fanGefuehl(K.f, {kurve:1, stamm:1, familie:1}); return 'Es gewinnt der Brief mit 41 Prozent. Ihr nehmt den Zweitplatzierten.'; }]]},
  stadtfest:{wo:['juni'], tage:F=>spanne(F.z.von-10, F.bis+2), egal:0, titel:'Anfrage vom Stadtfest', such:()=>({}),
    text:()=>'Zwischen Feuerwehrkapelle und Kürung der Spargelkönigin sind zwanzig Minuten frei. Ob der Verein etwas beitragen möchte.',
    wahl:()=>[
      ['Zeugwart Pahl schicken', 'Kostet nichts, bringt etwas Sympathie', K=>{ fanGefuehl(K.f, {stamm:2, familie:1}); return 'Pahl erklärt zwanzig Minuten lang, wie man Rasenflecken entfernt. Es gibt Zwischenapplaus.'; }],
      [`Torwandschießen, ${tsdT(BALANCE.pause.stadtfest)}`, 'Kostet Geld, gut für Familien und Stammgäste', K=>{ K.buch('Torwandschießen beim Stadtfest', -BALANCE.pause.stadtfest); fanGefuehl(K.f, {kurve:1, stamm:3, familie:5}); return 'Die Spargelkönigin trifft drei von sechs. Der Scout bittet um ihre Nummer, rein beruflich.'; }],
      ['Präsident Oltmanns singt', 'Kann alles bedeuten', K=>{ const gut = Math.random()<0.5; fanGefuehl(K.f, gut ? {kurve:4, stamm:4, familie:2} : {kurve:-2, stamm:-2}); return gut ? 'Oltmanns singt drei Zugaben, zwei davon wurden verlangt.' : 'Oltmanns singt. Die Feuerwehrkapelle rückt zu einem Einsatz aus, den es nicht gibt.'; }]]},
  vertrag:{wo:[], egal:0, titel:'Noch eine Woche bis zum 30. Juni', such:K=>{ const l = K.kader.filter(p=>laeuftAus(K.S,p)); return l.length ? {n:l.length} : null; }, gilt:K=>K.kader.some(p=>laeuftAus(K.S,p)),
    text:K=>{ const l = K.kader.filter(p=>laeuftAus(K.S,p)); return `Danach ${l.length===1?'ist er':'sind sie'} weg: ${l.map(p=>`${K.nm(p)} (${p.pos}, ${sk(p.staerke)})`).join(', ')}. Verlängern kannst du unter „Verträge“, der Zeitraffer wartet so lange.`; },
    wahl:()=>[['Gut so, weiter', 'Wer keinen neuen Vertrag hat, geht', ()=>'Frau Behrens legt vorsorglich die Abschiedskarten bereit.']]}};

// Wählt beim Start die Fälle dieses Abschnitts, nie zwei an benachbarten Tagen
function faelleZiehen(S, art, x){
  const z = x.lauf.z, F = {S, x, art, z, bis:z.bis, auftakt:z.auftakt, lager:z.lager, tests:art==='winter' ? winterTests(x) : art==='juli' ? vorbTests(S) : []}, l = art==='juni' ? [{k:'vertrag', tag:z.bis+7}] : [], n = l.length + BALANCE.pause.faelle[art];
  mischen(Object.keys(PAUSENFALL).filter(k=>PAUSENFALL[k].wo.includes(art))).forEach(k=>{ if(l.length>=n) return;
    const t = PAUSENFALL[k].tage(F).filter(t=>t>z.bis && t<=z.von && !l.some(f=>Math.abs(f.tag-t)<2)); if(t.length) l.push({k, tag:wahl(t)}); });
  return l;
}
function fallStellen(K, k){ if(K.L.ohne) return; const d = PAUSENFALL[k].such(K); if(d) K.L.fall = {k, d}; }
// Passt der offene Fall noch? Der Spieler kann inzwischen verkauft oder das Gebot im Markt angenommen sein
function fallGilt(K){ const {k, d} = K.L.fall, F = PAUSENFALL[k]; return F.gilt ? F.gilt(K,d) : !d.pid || !!K.p(d.pid); }
// Der offene Fall zum Anzeigen: {titel, text, wahl:[[Knopf, Folge]]}. Hat er sich erledigt, wird er gestrichen
function fallOffen(S){
  const P = pausenStand(S); if(!P || !P.L.fall) return null;
  const K = pausenKontext(S, P, P.L.tag), {k, d} = P.L.fall, F = PAUSENFALL[k];
  if(!fallGilt(K)){ P.L.fall = null; return null; }
  return {k, d, titel:F.titel, text:F.text(K,d), wahl:F.wahl(K,d)};
}
// i: gewählte Möglichkeit. Ohne i entscheidet das Team, Gebote lässt es liegen. Liefert einen Text, wenn der Fall offen bleibt
function fallEntscheiden(S, i){
  const o = fallOffen(S), P = pausenStand(S); if(!o) return '';
  const K = pausenKontext(S, P, P.L.tag), team = i===undefined, F = PAUSENFALL[o.k];
  if(team && o.k==='gebot'){ P.L.fall = null; K.merken('fall', o.titel, [o.text, 'Das Gebot liegt noch im Markt unter „Verkaufen“.']); return ''; }
  const w = o.wahl[team ? F.egal : i]; if(!w) return '';
  const r = w[2](K, o.d); if(r && r.weiter) return r.weiter;
  P.L.fall = null; P.L.rest = pausenOffen(S, P.art, P.x);
  K.merken('fall', o.titel, [o.text, `${team ? 'Das Team hat entschieden' : 'Deine Entscheidung'}: ${w[0]}.`, r]); return '';
}
