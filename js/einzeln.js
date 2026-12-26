// ================= Individualtraining ohne Oberfläche: Extraschichten für einzelne Spieler =================
// p.it = {v: Verein, a: Programm, n: Einheiten bisher}. Programme: 'staerke', 'sf:<Fähigkeit>', 'pos:<Position>'. Nur bei Spielern mit Programm vorhanden.
// p.npp = {Position: Punkte bis zur neuen Nebenposition}, p.itn: Extraschichten in Stärke seit der letzten Auf- und Abwertung (für den Bericht).
// Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in BALANCE.einzeln.
const itPlaetze = S => BALANCE.einzeln.plaetze[stabVon(S).training||0];
const itListe = S => spielerVon(S, S.eigen).filter(p=>p.it && p.it.v===S.eigen);
// Mehr Programme als Plätze gibt es nur, wenn der Assistent geht oder ein Verliehener zurückkommt. Dann warten die letzten
const itAktiv = (S, p) => itListe(S).slice(0, itPlaetze(S)).includes(p);
const itPause = p => p.verl>0 ? 'verletzt' : p.frische<BALANCE.einzeln.pauseUnter ? 'zu müde' : '';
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
  if(!a){ delete p.it; return `${p.vorname} ${p.name} trainiert wieder nur mit der Mannschaft.`; }
  if(!itProgramme(p).includes(a)) return '';
  const hat = p.it && p.it.v===S.eigen;
  if(!hat && itListe(S).length>=itPlaetze(S)) return 'Alle Plätze im Individualtraining sind vergeben.';
  if(!hat || p.it.a!==a) p.it = {v:S.eigen, a, n:0};
  return `${p.vorname} ${p.name} schiebt ab jetzt Extraschichten: ${itName(a)}.`;
}
const itHarterTag = e => e==='spielform' || e==='athletik' || e==='spezial';
// Montag: Wer den Verein verlassen hat, verliert sein Programm
const itAufraeumen = S => S.spieler.forEach(p=>{ if(p.it && !istMensch(S, p.verein)) delete p.it; });
// Ein Trainingstag. nr: wie viele Belastungstage diese Woche schon waren. dabei(p): trainiert der Spieler heute mit?
function einzelnTag(S, e, nr, dabei, schutz, melden){
  if(!itHarterTag(e)) return;
  const b = BALANCE.einzeln, nm = p => `${p.vorname} ${p.name}`;
  itListe(S).slice(0, itPlaetze(S)).forEach(p=>{
    if(!dabei(p) || itPause(p)) return;
    const [art, k] = itTeil(p.it.a), x = itSchritt(S, p, p.it.a);
    p.it.n++; p.frische = Math.max(0, p.frische - nteWirkung(b.frische, nr));
    if(art==='staerke'){ p.tp = (p.tp||0) + x; p.itn = (p.itn||0) + 1; }
    else {
      const z = itZiel(p, p.it.a), feld = art==='sf' ? 'sfp' : 'npp', neu = z.ist + x;
      p[feld] = p[feld]||{}; p[feld][k] = neu;
      if(neu>=z.soll && art==='sf'){ p.sfp[k] = 0; p.sf = p.sf||{}; p.sf[k] = sfStufe(p,k)+1;
        melden('plus', `Die Extraschichten zahlen sich aus: ${nm(p)} verbessert ${SF[k][0]} auf Stufe ${p.sf[k]}.`, p);
        if(p.sf[k]>=3){ delete p.it; melden('plus', `Mehr geht bei ${SF[k][0]} nicht. Im Individualtraining ist ein Platz frei.`); return; } }
      else if(neu>=z.soll){ delete p.npp[k]; if(!Object.keys(p.npp).length) delete p.npp; p.np = [...(p.np||[]), k]; delete p.it;
        melden('plus', `Umschulung geschafft: ${nm(p)} kann jetzt auch ${POSITION[k]} (${k}) spielen. Im Individualtraining ist ein Platz frei.`, p); return; }
    }
    if(Math.random() < b.verletzung*schutz*verlRisiko(p)){ const d = verletzen(S, p, gewichtet([[1,75],[2,25]]));
      melden('verletzt', `${nm(p)} hat sich in der Extraschicht verletzt (${d}) und fällt ${spieleText(p.verl)} aus.`, p); return; }
    if(Math.random() < b.laune){
      if(p.charakter==='Ehrgeizig' && p.moral<3){ p.moral++; melden('plus', `${nm(p)} blüht im Individualtraining auf und bleibt freiwillig länger (Moral ${MORAL[p.moral]}).`, p); }
      else if(['Launisch','Egoist'].includes(p.charakter) && p.moral>-3){ p.moral--; melden('minus', `${nm(p)} fragt, warum die anderen schon duschen dürfen (Moral ${MORAL[p.moral]}).`, p); } }
  });
}
// Vorschlag des Trainingsassistenten für freie Plätze: Lücken im Kader, Talente, dann Fähigkeiten der Elf, die zur Taktik passen
function itVorschlag(S){
  const kader = spielerVon(S, S.eigen), v = vereinVon(S, S.eigen), tk = taktikVon(v), frei = itPlaetze(S) - itListe(S).length, kand = [];
  if(!stabVon(S).training || frei<=0) return [];
  const kann = r => kader.filter(p=>p.pos===r || (p.np||[]).includes(r)).length, gelernt = r => kader.filter(p=>p.pos===r).length;
  const zurTaktik = {tempo:tk.sw==='konter', passspiel:tk.sw==='kurzpass', kopfball:tk.sw==='fluegel', zweikampf:tk.pr==1};
  // Beim Freistoß zählt nur der beste Schütze der Elf, einer in Arbeit genügt
  const besterFs = Math.max(0, ...kader.filter(p=>v.elf.includes(p.id)).map(p=>sfStufe(p,'freistoss'))), fsLaeuft = itListe(S).some(p=>p.it.a==='sf:freistoss');
  kader.filter(p=>!(p.it && p.it.v===S.eigen) && !p.verl && !p.ende && !p.frei && !p.leihe && p.frische>=BALANCE.einzeln.pauseUnter+5).forEach(p=>{
    const luft = p.potenzial-p.staerke, elf = v.elf.includes(p.id);
    if(p.alter<=25 && luft>=4) kand.push({p, a:'staerke', w:1 + Math.min(luft,14)*0.12 + (p.alter<=21?0.4:0), grund:`${p.alter} Jahre und noch viel Luft nach oben`});
    itProgramme(p).forEach(a=>{ const [art, k] = itTeil(a), z = itZiel(p, a);
      if(art==='sf' && elf && p.alter<=31 && !(k==='freistoss' && (sfStufe(p,k)<besterFs || fsLaeuft))) kand.push({p, a, w:0.7 + (zurTaktik[k]?0.7:0) + z.ist/z.soll*0.6 - sfStufe(p,k)*0.3, grund:zurTaktik[k] ? 'passt zu deiner Taktik' : 'macht die Elf stärker'});
      if(art==='pos' && p.alter<=30 && itPaar('nah',p.pos,k) && BEDARF[k] && kann(k)<=BEDARF[k] && gelernt(p.pos)>BEDARF[p.pos]) kand.push({p, a, w:2.2 + z.ist/z.soll*0.6, grund:`auf ${k} fehlt uns Ersatz`}); });
  });
  const aus = [], hoechstens = Math.ceil(itPlaetze(S)/2); let kraft = itListe(S).filter(p=>p.it.a==='staerke').length; // nicht alle Plätze für Stärke
  kand.sort((x,y)=>y.w-x.w).forEach(x=>{ if(aus.length<frei && !(x.a==='staerke' && kraft>=hoechstens) && !aus.some(y=>y.p===x.p || ((x.a.startsWith('pos') || x.a==='sf:freistoss') && y.a===x.a))){ aus.push(x); if(x.a==='staerke') kraft++; } });
  return aus;
}
