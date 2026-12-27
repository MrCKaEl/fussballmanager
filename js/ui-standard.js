// ================= Karte „Standardschützen“: in der Taktik und in jeder Pause des laufenden Spiels =================
// Die Regeln stehen in js/standard.js, gespeichert wird in T.std (k: Ergebnis von eigeneOrdnung).
function standardKarte(k){
  const tw = k.geg ? stdTorwart(k.geg.elf, k.geg.rolle) : null, l = stdLage(k.elf, k.rolle, k.T, tw), auto = l && stdLage(k.elf, k.rolle, null, tw); if(!l) return '';
  const rol = p => k.rolle[p.id] || p.pos, feld = k.elf.filter(p=>rol(p)!=='TW'), std = k.T.std||{};
  const wert = {ecke:p=>`Flanken ${sk(stdFlanke(p))}`, frei:p=>stdFrei(p) ? `${'★'.repeat(stdFrei(p))}` : `Stärke ${sk(heute(p))}`, elfer:p=>`${Math.round(elferQuote(p,tw)*100)} %`};
  const rang = {ecke:l.eckeVon, frei:p=>stdFrei(p)*1000+heute(p), elfer:p=>elferQuote(p,tw)};
  const zeile = art => { const id = std[art], fehlt = id && !feld.some(p=>p.id===id) ? k.m[id] : null;
    return `<label class="stdzeile"><span>${STD[art]}</span><select data-std="${art}"><option value="">Auto: ${esc(auto[art].name)}, ${wert[art](auto[art])}</option>${fehlt ? `<option value="${fehlt.id}" selected>${esc(fehlt.name)} (nicht auf dem Platz)</option>` : ''}${feld.slice().sort((a,b)=>rang[art](b)-rang[art](a)).map(p=>`<option value="${p.id}" ${p.id===id?'selected':''}>${esc(p.name)} (${rol(p)}), ${wert[art](p)}</option>`).join('')}</select></label>${fehlt ? `<p class="leise">Solange ${pname(fehlt)} fehlt, übernimmt ${pname(l[art])}.</p>` : ''}`; };
  const kopfMann = l.kopf.slice(0,2).some(x=>x[0]===l.ecke);
  return `<div class="karte" id="standards"><h3>Standardschützen</h3>${Object.keys(STD).map(zeile).join('')}
    ${kopfMann ? `<p class="minus">${pname(l.ecke)} ist einer deiner Besten im Kopfball und fehlt in der Mitte, wenn er die Ecken selbst schießt.</p>` : ''}
    <p class="leise">„Auto“ nimmt den Besten, der gerade auf dem Platz steht. Bei Elfmetern siehst du die Trefferquote. Bei Ecken zählt neben Stärke, Passspiel und Schusstechnik auch, wer in der Mitte zum Kopfball bereitsteht.${S.live ? ' Was du hier im Spiel änderst, gilt nur bis zum Abpfiff.' : ''}</p></div>`;
}
function standardSetzen(art, id){ const k = eigeneOrdnung(S, null), std = k.T.std = {...k.T.std}; if(id) std[art] = id; else delete std[art]; speichern(); renderHalten(); }
