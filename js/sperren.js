// ================= Sperren je Wettbewerb (ohne Oberfläche, in Node ladbar) =================
// Eine Sperre gilt nur in dem Wettbewerb, in dem sie entstanden ist: p.sperren = {l: Liga, g: Liga nach Gelben Karten, p: Pokal, e: international}, Spiele ab 1, leere Felder fehlen.
// Relegation und Playoffs gehören zur Liga, die drei internationalen Wettbewerbe zählen als einer. g verfällt mit der Saison (gelbNeustart), alles andere läuft in der nächsten im selben Wettbewerb weiter.
const SPERRORT = {l:['Liga','in der Liga'], p:['Pokal','im Pokal'], e:['Europa','im Europapokal']};
const sperrFeld = sp => !istPokal(sp) || sp.w==='rel' ? 'l' : istEuro(sp.w) ? 'e' : 'p';
const sperrJetzt = (S, vid) => dranIn(S) ? sperrFeld(spielVon(S, vid)) : 'l'; // Wettbewerb des nächsten Spiels
const sperreIn = (p, f) => !p.sperren ? 0 : f==='l' ? (p.sperren.l||0)+(p.sperren.g||0) : p.sperren[f]||0;
const sperreHeute = (S, p) => p.sperren ? sperreIn(p, sperrJetzt(S, p.verein)) : 0; // so viele Spiele fehlt er noch, vom nächsten Spiel an
const fehltHeute = (S, p) => p.verl>0 || sperreHeute(S, p)>0;
function sperreDazu(p, f, n){ (p.sperren = p.sperren||{})[f] = (p.sperren[f]||0)+n; }
function sperreWeg(p, f, n){ if(!p.sperren || !p.sperren[f]) return; p.sperren[f] -= n; if(p.sperren[f]<=0) delete p.sperren[f]; if(!Object.keys(p.sperren).length) delete p.sperren; }
function sperreAbsitzen(p, f){ if(sperreIn(p, f)) sperreWeg(p, f==='l' && p.sperren.g ? 'g' : f, 1); }
const gelbNeustart = p => { p.gelb = 0; sperreWeg(p, 'g', 99); };
// Karten eines Spiels: Gelbe zählen nur in der Liga und in der Relegation, bei Gelb-Rot zählt die Gelbe aus demselben Spiel nicht
function kartenBuchen(S, sp, L, m){
  const f = sperrFeld(sp), karten = L.karten||[], gelbRot = new Set(karten.filter(k=>k[3]==='gr').map(k=>k[1]));
  karten.forEach(([min, pid, s, typ])=>{ const p = m[pid]; if(!p || (typ==='g' && (f!=='l' || gelbRot.has(pid)))) return; const nm = `${p.vorname} ${p.name}`;
    if(typ==='g'){ p.gelb = (p.gelb||0)+1; if(p.gelb%BALANCE.gelbSperre) return; sperreDazu(p, 'g', 1);
      nachrichtAn(S, p.verein, `${nm} sieht seine ${p.gelb}. Gelbe Karte und ist im nächsten Ligaspiel gesperrt.${S.spieltag>=SPIELTAGE ? ' Zur neuen Saison verfällt die Sperre.' : ''}`, 'gesperrt'); return; }
    const n = typ==='r' ? BALANCE.rotSperre : BALANCE.gelbRotSperre; sperreDazu(p, f, n);
    nachrichtAn(S, p.verein, `${nm} ist nach ${typ==='r'?'der Roten':'Gelb-Rot'} für ${n===1?'ein Spiel':n+' Spiele'} ${SPERRORT[f][1]} gesperrt.`, 'gesperrt'); });
}
// Bis zum 29.12.2026 gab es nur p.sperre für alle Wettbewerbe. Wo die Karte fiel, verrät bei Managern die Meldung, sonst war es die Liga.
// Eine einzelne Sperre vor dem 1. Spieltag stammt fast immer von der fünften Gelben der alten Saison und verfällt
function sperrenRichten(S){
  const rest = p => { const n = p.sperre; delete p.sperre; if(!(n>0) || (n===1 && S.spieltag===1 && !p.gelb && !amSpieltag(S))) return;
    if(istMensch(S, p.verein)){ const nm = `${p.vorname} ${p.name}`, x = (feldVon(S, p.verein, 'nachrichten')||[]).filter(y=>y.typ==='gesperrt' && y.text.startsWith(nm+' ')).pop(), sp = x && x.pk && pokalSpielAm(S, p.verein, x.t), f = sperrFeld(sp);
      if(f!=='l'){ sperreDazu(p, f, n); nachrichtAn(S, p.verein, `Das Sportgericht hat seine Akten sortiert: ${nm} ist nur noch ${SPERRORT[f][1]} gesperrt (${n===1?'ein Spiel':n+' Spiele'}). In den anderen Wettbewerben darf er spielen.`, 'plus'); return; } }
    const g = p.gelb>0 && p.gelb%BALANCE.gelbSperre===0 ? 1 : 0; if(g) sperreDazu(p, 'g', 1); if(n>g) sperreDazu(p, 'l', n-g); };
  S.spieler.concat(pokalSpieler(S)).forEach(p=>{ if(p.sperre!==undefined) rest(p); });
}
