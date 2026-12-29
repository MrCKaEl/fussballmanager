// ================= Ersatzbank: wer im Spieltagskader steht, ohne Oberfläche =================
// Neben der Elf dürfen höchstens BALANCE.bank.plaetze Spieler auf die Bank, wie in Bundesliga und Pokal. Alle anderen sitzen auf der Tribüne und können nicht eingewechselt werden.
// v.bank: Bank, die ein Manager selbst bestimmt hat (Spieler-IDs). Fehlt sie oder fällt jemand aus, wird sinnvoll aufgefüllt. Im Spiel steht sie fest in L.bank[Seite].
// Nicht verwechseln mit p.bank: Das zählt, wie viele Spiele ein Spieler zuletzt nicht eingesetzt wurde.
function bankVon(S, v, bereit){
  const b = BALANCE.bank, frei = spielerVon(S, v.id).filter(p=>!v.elf.includes(p.id) && (bereit ? bereit(p) : !fehltHeute(S,p)));
  const bank = (istMensch(S, v.id) && v.bank || []).map(id=>frei.find(p=>p.id===id)).filter(Boolean).slice(0, b.plaetze);
  const zahl = f => bank.filter(f).length, rest = frei.filter(p=>!bank.includes(p));
  // Der nächste Platz geht an den Besten, gleiche Positionen zählen jedes Mal weniger
  const naechster = passt => { const l = rest.filter(passt).map(p=>[heute(p)*Math.pow(b.doppelt, zahl(q=>q.pos===p.pos)), p]).sort((x,y)=>y[0]-x[0])[0]; if(!l) return false; bank.push(l[1]); rest.splice(rest.indexOf(l[1]),1); return true; };
  for(const g in b.soll) while(bank.length<b.plaetze && zahl(p=>GRUPPE[p.pos]===g)<b.soll[g] && naechster(p=>GRUPPE[p.pos]===g));
  while(bank.length<b.plaetze && (naechster(p=>p.pos!=='TW') || naechster(()=>true)));
  return bank.map(p=>p.id);
}
// Wer in diesem Spiel noch eingewechselt werden kann. Spiele, die vor dieser Regel angepfiffen wurden, haben kein L.bank
const wechselbar = (S, L, s, vid) => spielerVon(S, vid).filter(p=>!L.elf[s].includes(p.id) && !L.gespielt[s].includes(p.id) && (!L.bank || L.bank[s].includes(p.id)) && einsatzbereit(S, p));

// Vor dem Spiel: rein kommt für raus (Spieler-ID oder 'platz:LV'). Wer rausgeht, nimmt den Platz auf der Bank oder der Tribüne ein
function elfTausch(S, v, raus, rein){
  const bank = bankVon(S, v), i = v.elf.indexOf(raus), j = bank.indexOf(rein), rolle = rollenVon(S, v);
  if(v.elf.includes(rein)) return false;
  if(i>=0){ v.elf[i] = rein; rolle[rein] = rolle[raus]; ordnungErben(v.ort, taktikVon(v), raus, rein); }
  else if(raus && raus.startsWith('platz:') && v.elf.length<11){ v.elf.push(rein); rolle[rein] = raus.slice(6); }
  else return false;
  if(j>=0){ if(i>=0) bank[j] = raus; else bank.splice(j,1); }
  v.bank = bank; return true;
}
// Einer von der Bank auf die Tribüne, ein anderer dafür auf die Bank
function bankTausch(S, v, raus, rein){
  const bank = bankVon(S, v), i = bank.indexOf(raus); if(i<0 || bank.includes(rein) || v.elf.includes(rein)) return false;
  bank[i] = rein; v.bank = bank; return true;
}
