// ================= Individualtraining ohne Oberfläche: Extraschichten für einzelne Spieler =================
// p.it = {v: Verein, a: Programm, n: Einheiten bisher, auto: automatisch gezogen}. Programme: 'staerke', 'sf:<Fähigkeit>', 'pos:<Position>'. Nur bei Spielern mit Programm vorhanden.
// p.npp = {Position: Punkte bis zur neuen Nebenposition}, p.itn: Extraschichten in Stärke seit der letzten Auf- und Abwertung (für den Bericht).
// Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in BALANCE.einzeln.
const itPlaetze = S => BALANCE.einzeln.plaetze[stabVon(S).training||0] + (coachStufe(S, S.eigen, 'schl')>=1 ? 1 : 0);
// S.training.it = {auto: freie Plätze automatisch besetzen, min: Mindestfrische}. p.it.auto: automatisch gezogen, sonst dauerhaft gesetzt
const itRegel = S => ({auto:false, min:BALANCE.einzeln.pauseUnter, ...trainingVon(S).it});
const itListe = S => spielerVon(S, S.eigen).filter(p=>p.it && p.it.v===S.eigen);
const itFeste = S => itListe(S).filter(p=>!p.it.auto);
const itAutos = S => itListe(S).filter(p=>p.it.auto);
const itPause = (S, p) => p.verl>0 ? 'verletzt' : betreute(S, S.eigen).includes(p) ? 'in der Einzelbetreuung' : p.frische<itRegel(S).min ? `Frische unter ${itRegel(S).min}` : belastungVon(S,p)==='schonen' ? 'wird im Training geschont' : '';
// Mehr dauerhafte Programme als Plätze gibt es nur, wenn der Assistent geht oder ein Verliehener zurückkommt. Dann warten die letzten
const itAktiv = (S, p) => !!p.it.auto || itFeste(S).slice(0, itPlaetze(S)).includes(p);
// Plätze, die gerade niemand Dauerhaftes nutzt. Setzt einer aus, darf auf seinem Platz ein anderer trainieren
const itOffen = S => itPlaetze(S) - itFeste(S).slice(0, itPlaetze(S)).filter(p=>!itPause(S,p)).length;
const itTeil = a => a.split(':');
function itName(a){ const [art, k] = itTeil(a); return art==='staerke' ? 'Stärke' : art==='sf' ? SF[k][0] : `Umschulung ${k}`; }
const itPaar = (liste, a, b) => VERWANDT[liste].includes(a+'-'+b) || VERWANDT[liste].includes(b+'-'+a);
// Welche Programme passen zu diesem Spieler?
function itProgramme(p){
  const g = GRUPPE[p.pos], np = p.np||[];
  return ['staerke', ...Object.keys(SF).filter(k=>SF[k][1].includes(g) && sfStufe(p,k)<3).map(k=>'sf:'+k),
    ...Object.keys(POSITION).filter(r=>r!==p.pos && !np.includes(r) && (itPaar('nah',p.pos,r) || itPaar('mittel',p.pos,r))).map(r=>'pos:'+r)];
}
// So viele Punkte braucht das Ziel, und so viele sind schon da. null bei Stärke, dort gibt es kein festes Ziel
function itZiel(p, a){
  const [art, k] = itTeil(a), b = BALANCE.einzeln;
  return art==='sf' ? {soll:BALANCE.spezial.schwelle*(sfStufe(p,k)+1), ist:(p.sfp||{})[k]||0}
    : art==='pos' ? {soll:(itPaar('nah',p.pos,k) ? b.nah : b.mittel)*(1 + b.jeWeitere*(p.np||[]).length), ist:(p.npp||{})[k]||0} : null;
}
// Punkte einer Extraschicht. Talentierte, ehrgeizige und jüngere Spieler lernen schneller, wie im Spezialtraining der Mannschaft
function itSchritt(S, p, a){
  const [art] = itTeil(a), b = BALANCE.einzeln, tf = 1 + BALANCE.stab.trainerBonus*(stabVon(S).training||0) + hausWirkung(vereinVon(S,S.eigen),'training');
  if(art==='staerke') return (b.staerke[0] + p.talent*b.staerke[1])*tf;
  const lernen = (0.5 + p.talent*0.25)*(p.charakter==='Ehrgeizig'?1.3:1)*(p.alter>=31?0.6:1)*tf;
  return lernen*(art==='sf' ? b.faehigkeit : b.position);
}
// Stärke hilft nur, solange Luft nach oben ist, oder im Alter gegen den Abbau
const itAusgereizt = p => p.alter<30 && p.staerke>=p.potenzial;
function itSetzen(S, p, a){
  if(p.verein!==S.eigen) return '';
  if(!a){ if(!p.it) return ''; delete p.it; return `${p.vorname} ${p.name} trainiert wieder nur mit der Mannschaft.`; }
  if(!itProgramme(p).includes(a)) return '';
  const hat = p.it && p.it.v===S.eigen, fest = hat && !p.it.auto;
  if(!fest && itFeste(S).length>=itPlaetze(S)) return 'Alle Plätze im Individualtraining sind dauerhaft vergeben.';
  if(!hat || p.it.a!==a) p.it = {v:S.eigen, a, n:0};
  delete p.it.auto;
  return `${p.vorname} ${p.name} schiebt ab jetzt Extraschichten: ${itName(a)}.`;
}
// Ziel erreicht: Dauerhaft gesetzte Spieler machen mit dem Nächsten weiter, das etwas bringt, automatisch gezogene räumen den Platz
function itWeiter(S, p){
  const a = p.it.auto ? '' : !itAusgereizt(p) ? 'staerke' : itProgramme(p).find(x=>x.startsWith('sf'));
  if(!a){ delete p.it; return 'Im Individualtraining ist ein Platz frei.'; }
  p.it = {v:S.eigen, a, n:0}; return `Im Individualtraining geht es mit ${itName(a)} weiter.`;
}
// Montag: Wer den Verein verlassen hat, verliert sein Programm
const itAufraeumen = S => S.spieler.forEach(p=>{ if(p.it && !istMensch(S, p.verein)) delete p.it; });
// Ein Trainingstag. nr: wie viele Belastungstage diese Woche schon waren. dabei(p): trainiert der Spieler heute mit?
function einzelnTag(S, e, nr, dabei, schutz, melden){
  if(!itHarterTag(e)) return;
  const b = BALANCE.einzeln, nm = p => `${p.vorname} ${p.name}`;
  itBesetzen(S);
  itListe(S).filter(p=>itAktiv(S,p) && dabei(p) && !itPause(S,p)).forEach(p=>{
    const [art, k] = itTeil(p.it.a), x = itSchritt(S, p, p.it.a);
    p.it.n++; p.frische = Math.max(0, p.frische - nteWirkung(b.frische, nr));
    if(art==='staerke'){ p.tp = (p.tp||0) + x; p.itn = (p.itn||0) + 1; }
    else {
      const z = itZiel(p, p.it.a), feld = art==='sf' ? 'sfp' : 'npp', neu = z.ist + x;
      p[feld] = p[feld]||{}; p[feld][k] = neu;
      if(neu>=z.soll && art==='sf'){ p.sfp[k] = 0; p.sf = p.sf||{}; p.sf[k] = sfStufe(p,k)+1;
        melden('plus', `Die Extraschichten zahlen sich aus: ${nm(p)} verbessert ${SF[k][0]} auf Stufe ${p.sf[k]}.`, p);
        if(p.sf[k]>=3){ melden('plus', `Mehr geht bei ${SF[k][0]} nicht. ${itWeiter(S, p)}`); return; } }
      else if(neu>=z.soll){ delete p.npp[k]; if(!Object.keys(p.npp).length) delete p.npp; p.np = [...(p.np||[]), k];
        melden('plus', `Umschulung geschafft: ${nm(p)} kann jetzt auch ${POSITION[k]} (${k}) spielen. ${itWeiter(S, p)}`, p); return; }
    }
    if(Math.random() < b.verletzung*schutz*verlRisiko(p)){ const d = verletzen(S, p, gewichtet([[1,75],[2,25]]));
      melden('verletzt', `${nm(p)} hat sich in der Extraschicht verletzt (${d}) und fällt ${spieleText(p.verl)} aus.`, p); return; }
    if(Math.random() < b.laune){
      if(p.charakter==='Ehrgeizig' && p.moral<3){ p.moral++; melden('plus', `${nm(p)} blüht im Individualtraining auf und bleibt freiwillig länger (Moral ${MORAL[p.moral]}).`, p); }
      else if(['Launisch','Egoist'].includes(p.charakter) && p.moral>-3){ p.moral--; melden('minus', `${nm(p)} fragt, warum die anderen schon duschen dürfen (Moral ${MORAL[p.moral]}).`, p); } }
  });
}
// ----- Automatik: freie Plätze passend zum Wochenplan besetzen -----
// Athletik zieht Spieler für Stärke, Spezialtraining für die Fähigkeit der Woche, Spielform für Umschulungen und Fähigkeiten, die zur Taktik passen
function itKandidaten(S, art){
  const kader = spielerVon(S, S.eigen), v = vereinVon(S, S.eigen), tk = taktikVon(v), sf = trainingVon(S).sf, zurTaktik = itZurTaktik(tk), aus = [];
  const bester = Math.max(0, ...kader.filter(p=>v.elf.includes(p.id)).map(p=>sfStufe(p,'freistoss')));
  kader.filter(p=>!(p.it && p.it.v===S.eigen) && !p.ende && !p.frei && !p.leihe && !itPause(S,p)).forEach(p=>{
    const luft = p.potenzial-p.staerke, elf = v.elf.includes(p.id) ? 1 : 0, frisch = p.frische*0.004;
    if(art==='athletik'){ if(p.alter<30 ? luft>=2 : elf) aus.push({p, a:'staerke', w:frisch + (p.alter<30 ? 1 + Math.min(luft,14)*0.1 + Math.max(0,25-p.alter)*0.1 : 0.4) - (tpSatt(p) ? 1 : 0)}); return; } // wer in der Halbserie schon viel trainiert hat, lässt anderen den Vortritt
    itProgramme(p).forEach(a=>{ const [t, k] = itTeil(a), z = itZiel(p, a); let w = -1; if(!z) return;
      if(k==='freistoss' && (!elf || sfStufe(p,k)<bester)) return; // dort zählt nur der beste Schütze der Elf
      if(t==='sf') w = art==='spezial' ? (k===sf ? 1 : -1) : zurTaktik[k] ? 0.6 : -1;
      else if(art==='spielform' && p.alter<=30 && itLuecke(kader, p, k)) w = 1.4;
      if(w>0) aus.push({p, a, w:w + frisch + elf*0.5 + z.ist/z.soll*0.8 - (t==='sf' ? sfStufe(p,k)*0.2 : 0)}); });
  });
  return aus.sort((x,y)=>y.w-x.w);
}
const itZurTaktik = tk => ({tempo:tk.sw==='konter', passspiel:tk.sw==='kurzpass', kopfball:tk.sw==='fluegel', zweikampf:tk.pr==1});
// Fehlt auf Position k Ersatz, und ist p auf seiner eigenen entbehrlich?
const itLuecke = (kader, p, k) => itPaar('nah',p.pos,k) && BEDARF[k] && kader.filter(q=>q.pos===k || (q.np||[]).includes(k)).length<=BEDARF[k] && kader.filter(q=>q.pos===p.pos).length>BEDARF[p.pos];
// Welche Belastung bestimmt die Woche? Häufigste Einheit zuerst, danach verteilen sich die Plätze reihum auf die Belastungstage
function itSchwerpunkte(S){
  const n = {}; trainingVon(S); planJetzt(S).filter(itHarterTag).map(e=>e==='athletik' || e==='spezial' ? e : 'spielform').forEach(e=>n[e]=(n[e]||0)+1); // alles mit Ball zählt wie Spielform
  const arten = Object.keys(n).sort((x,y)=>n[y]-n[x]), folge = [];
  for(let i=0;i<5;i++) arten.forEach(e=>{ if(n[e]>i) folge.push(e); });
  return folge;
}
// Besetzt offene Plätze. neu: alle automatisch gezogenen Spieler neu wählen (Wochenbeginn, geänderter Plan), sonst nur nachrücken lassen
function itBesetzen(S, neu){
  const auto = itRegel(S).auto, folge = auto ? itSchwerpunkte(S) : [];
  itAutos(S).forEach(p=>{ if(neu || !auto || itPause(S,p)) delete p.it; });
  itAutos(S).slice(Math.max(0, itOffen(S))).forEach(p=>{ delete p.it; });
  if(!folge.length) return;
  for(let i=itAutos(S).length; i<itOffen(S); i++){
    const start = i%folge.length, arten = [...new Set([...folge.slice(start), ...folge.slice(0,start), 'athletik'])]; let x = null; // passt niemand zum Schwerpunkt, geht der Platz an Stärke
    for(const e of arten){ x = itKandidaten(S, e).find(y=>y.a!=='sf:freistoss' && !y.a.startsWith('pos') || !itListe(S).some(q=>q.it.a===y.a)); if(x) break; } // Freistoß und Umschulung auf dieselbe Position nur einmal zugleich
    if(!x) return;
    x.p.it = {v:S.eigen, a:x.a, n:0, auto:1};
  }
}
// Montag: neu ziehen und sagen, wer dran ist
function itWoche(S){
  itAufraeumen(S); itBesetzen(S, true);
  const L = itAutos(S);
  return L.length ? [{typ:'stab', text:`Zu den Extraschichten bittet das Trainerteam diese Woche ${L.map(p=>`${p.vorname} ${p.name} (${itName(p.it.a)})`).join(', ')}.`}] : [];
}
// Vorschlag des Trainingsassistenten für freie Plätze: Lücken im Kader, Talente, dann Fähigkeiten der Elf, die zur Taktik passen
function itVorschlag(S){
  const kader = spielerVon(S, S.eigen), v = vereinVon(S, S.eigen), tk = taktikVon(v), frei = itPlaetze(S) - itFeste(S).length, kand = [];
  if(!stabVon(S).training || frei<=0) return [];
  const zurTaktik = itZurTaktik(tk);
  // Beim Freistoß zählt nur der beste Schütze der Elf, einer in Arbeit genügt
  const besterFs = Math.max(0, ...kader.filter(p=>v.elf.includes(p.id)).map(p=>sfStufe(p,'freistoss'))), fsLaeuft = itListe(S).some(p=>p.it.a==='sf:freistoss');
  kader.filter(p=>!(p.it && p.it.v===S.eigen) && !p.verl && !p.ende && !p.frei && !p.leihe && p.frische>=itRegel(S).min).forEach(p=>{
    const luft = p.potenzial-p.staerke, elf = v.elf.includes(p.id);
    if(p.alter<=25 && luft>=4 && !tpSatt(p)) kand.push({p, a:'staerke', w:1 + Math.min(luft,14)*0.12 + (p.alter<=21?0.4:0), grund:`${p.alter} Jahre und noch viel Luft nach oben`});
    itProgramme(p).forEach(a=>{ const [art, k] = itTeil(a), z = itZiel(p, a);
      if(art==='sf' && elf && p.alter<=31 && !(k==='freistoss' && (sfStufe(p,k)<besterFs || fsLaeuft))) kand.push({p, a, w:0.7 + (zurTaktik[k]?0.7:0) + z.ist/z.soll*0.6 - sfStufe(p,k)*0.3, grund:zurTaktik[k] ? 'passt zu deiner Taktik' : 'macht die Elf stärker'});
      if(art==='pos' && p.alter<=30 && itLuecke(kader, p, k)) kand.push({p, a, w:2.2 + z.ist/z.soll*0.6, grund:`auf ${k} fehlt uns Ersatz`}); });
  });
  const aus = [], hoechstens = Math.ceil(itPlaetze(S)/2); let kraft = itListe(S).filter(p=>p.it.a==='staerke').length; // nicht alle Plätze für Stärke
  kand.sort((x,y)=>y.w-x.w).forEach(x=>{ if(aus.length<frei && !(x.a==='staerke' && kraft>=hoechstens) && !aus.some(y=>y.p===x.p || ((x.a.startsWith('pos') || x.a==='sf:freistoss') && y.a===x.a))){ aus.push(x); if(x.a==='staerke') kraft++; } });
  return aus;
}
