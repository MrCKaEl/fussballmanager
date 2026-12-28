// ================= Belastung je Spieler ohne Oberfläche: voll, dosiert oder geschont trainieren =================
// p.bl = {v: Verein, m: 'voll' | 'dosiert' | 'schonen'}: feste Vorgabe des Managers. Ohne p.bl entscheidet die Automatik nach Frische, ist sie aus, trainiert der Spieler voll.
// S.training.bl = {auto, min}: Automatik und ihre Grenze. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Werte in BALANCE.belastung.
// Gilt nur an Belastungstagen (itHarterTag). Belastende Zusatzeinheiten am Nachmittag oder Abend macht nur mit, wer voll trainiert. Die Einzelbetreuung geht vor.
const BELASTUNG = {voll:'Voll', dosiert:'Dosiert', schonen:'Geschont'};
const belRegel = S => ({auto:false, min:BALANCE.belastung.min, ...trainingVon(S).bl});
const belFest = (S, p) => p.bl && p.bl.v===S.eigen ? p.bl.m : '';
function belastungVon(S, p){
  const fest = belFest(S, p), R = belRegel(S); if(fest) return fest;
  return !R.auto || p.frische>=R.min ? 'voll' : p.frische<R.min-BALANCE.belastung.schonen ? 'schonen' : 'dosiert';
}
function belSetzen(S, p, m){
  if(p.verein!==S.eigen) return;
  if(BELASTUNG[m]) p.bl = {v:S.eigen, m}; else delete p.bl;
}
const belAnteil = (stufe, zusatz) => zusatz && stufe!=='voll' ? 0 : BALANCE.belastung.anteil[stufe];
// Wie viel vom Training kommt bei der Elf an? 1, wenn alle voll mitmachen. Davon hängen Spielform und Kondition der Mannschaft im nächsten Spiel ab
function belElfAnteil(S, zusatz){
  const m = spielerMap(S), hier = betreute(S, S.eigen), elf = vereinVon(S,S.eigen).elf.map(id=>m[id]).filter(p=>p && !(p.verl>0) && !hier.includes(p));
  return elf.length ? elf.reduce((a,p)=>a+belAnteil(belastungVon(S,p), zusatz),0)/elf.length : 1;
}
// Montag: sagen, wen die Automatik kürzertreten lässt
function belWoche(S){
  if(!belRegel(S).auto) return [];
  const L = spielerVon(S, S.eigen).filter(p=>!(p.verl>0) && !belFest(S,p) && !istBetreut(S,p)), namen = m => L.filter(p=>belastungVon(S,p)===m).map(p=>p.name).join(', ');
  const d = namen('dosiert'), g = namen('schonen');
  return d || g ? [{typ:'stab', text:`Kürzer treten im Training: ${[d && `${d} (dosiert)`, g && `${g} (geschont)`].filter(Boolean).join(', ')}.`}] : [];
}
