// ================= Oberfläche der neuen Fanartikel: Karte „Neue Artikel“ und Zusätze im Fanshop =================
let artikelWeg = null; // Artikel, dessen Streichen noch bestätigt werden muss
const anklangText = g => g<BALANCE.fans.entwicklung.flop ? ['wird sich schwertun','N'] : g<1.05 ? ['ordentliche Chancen','U'] : g<BALANCE.fans.entwicklung.renner ? ['gute Chancen','S'] : ['könnte ein Renner werden','S'];
function entwicklungKarte(v, st){
  const e = entwicklungVon(S,v), s = shopVon(S,v), kopf = '<h3 style="margin-top:0">Neue Artikel</h3>', platz = Object.keys(s.neu).length, max = BALANCE.fans.entwicklung.plaetze;
  if(e.lauf){ const rest = Math.max(1, e.lauf.fertig-artZeit(S)), N = NEUHEIT[e.lauf.k];
    return `<div class="karte">${kopf}<p><b>${N.name}</b> ist in Arbeit und kommt nach ${rest===1?'diesem Spieltag':rest+' Spieltagen'} mit ${stk(e.lauf.menge)} Stück ins Regal.</p><p class="leise">${N.idee}</p></div>`; }
  if(!e.ideen.length) return `<div class="karte">${kopf}<p class="leise">Gerade liegt keine Idee auf dem Tisch. Alle paar Wochen kommen neue.</p></div>`;
  const sperre = entwicklungSperre(S,v), frist = amSpieltag(S) ? 0 : ideenFrist(S,v), wer = st ? STAB.fanartikel.namen[st-1] : '';
  return `<div class="karte">${kopf}<p class="leise">${wer ? `${wer} hat drei Ideen und eine Meinung dazu.` : 'Drei Ideen aus dem Kasten am Fanshop. Ob sie ankommen, ist Bauchsache, ein Fanartikel-Assistent könnte es einschätzen.'} Eine kannst du entwickeln lassen. Der Preis enthält Entwurf und erste Auflage.${platz?` Im Regal: ${platz} von ${max} neuen Artikeln.`:''}</p>
    ${sperre?`<p class="minus">${sperre}</p>`:''}
    <div class="liste">${e.ideen.map(i=>{ const N = NEUHEIT[i.k], B = BALANCE.fans.neuheit[i.k], a = entwicklungsAngebot(S,v,i.k), [pt,pf] = anklangText(i.g);
      return `<button class="zeile" data-artneu="${i.k}" ${sperre||a.kosten>v.konto?'disabled':''} style="grid-template-columns:minmax(0,1fr) auto"><span><b>${N.name}</b><br><span class="info">${N.idee}<br>${stk(a.menge)} Stück zu ${B.preis} €, ${ARTZEIT[B.zeit]}. Im Regal ab dem ${a.ab}. Spieltag${a.naechste?' der neuen Saison':''}${a.zuSpaet?', <span class="minus">zu spät für Weihnachten</span>':''}.${wer?`<br>Einschätzung: <b class="${pf}">${pt}</b>`:''}</span></span><span class="st" style="font-size:20px">${tsdT(a.kosten)}</span></button>`; }).join('')}</div>
    ${frist ? `<p class="leise">${fristSatz(frist)}, dann kommen andere Ideen.</p><button class="knopf" data-artnein="1">Diesmal nichts davon</button>` : ''}</div>`;
}
// Zeile unter dem Namen in der Karte eines neuen Artikels, dazu der Knopf zum Streichen
function neuheitStand(v, k){
  const n = artikelNeu(S,v)[k]; if(!n) return '';
  const alt = laeuftAusArtikel(S,k,n), [t, f] = alt ? ['Auslaufmodell, kaum noch gefragt','N'] : !n.urteil ? ['Neu im Regal','S'] : n.urteil==='renner' ? ['Renner','S'] : n.urteil==='flop' ? ['Ladenhüter','N'] : ['Verkauft sich ordentlich','U'];
  return `<p style="margin:2px 0 0"><b class="${f}">${t}</b>${!alt && n.urteil && artikelAlter(S,n)>=10 ? ' <span class="leise">Der Reiz des Neuen lässt nach.</span>' : ''}</p>`;
}
function neuheitWeg(v, k){
  if(!artikelNeu(S,v)[k]) return '';
  const r = restErloes(S,v,k);
  return `<button class="knopf" data-artweg="${k}" ${amSpieltag(S)?'disabled':''} style="width:100%;margin-top:8px">${artikelWeg===k ? `Wirklich streichen?${r?` Der Rest bringt ${euro(r)}`:''}` : 'Aus dem Sortiment nehmen'}</button>`;
}
document.addEventListener('click', e=>{
  const b = e.target.closest('button'), frage = artikelWeg; artikelWeg = null;
  if(!b || !S) return;
  const d = b.dataset, v = vereinVon(S,S.eigen), fertig = r => { speichern(); renderHalten(); melde(r); };
  if(d.artnein){ const e = entwicklungVon(S,v); e.weg = e.seit; fertig('In Ordnung. Die nächsten Ideen stehen wieder im Büro.'); return; }
  if(d.artneu){ fertig(artikelEntwickeln(S, v, d.artneu)); return; }
  if(d.artweg){ if(frage===d.artweg) fertig(artikelStreichen(S, v, d.artweg)); else { artikelWeg = d.artweg; renderHalten(); } }
});
