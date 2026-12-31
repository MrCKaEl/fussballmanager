// ================= Oberfläche der Winterpause: geführter Ablauf zwischen Hin- und Rückrunde, danach der Bericht =================
const WINTERSCHRITT = ['Halbzeit','Urlaub','Advent','Trainingslager','Testspiele','Kader und Start'];
const tagImWinter = n => { const d = plusTage(datumVon(S,WINTER+1), -n); return `${WTAGE[(d.getUTCDay()+6)%7]}, ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`; };
const winterFrische = () => { const l = Math.round(winterLast(S)); return `<div class="karte"><p style="margin-bottom:4px">Die Elf startet mit Frische <b>${100-l}</b> ins neue Jahr, ${lastText(l)}</p><div class="balken ${l>24?'N':l>14?'U':''}"><i style="width:${100-l}%"></i></div></div>`; };

const testZahl = n => ['kein Testspiel','ein Testspiel','zwei Testspiele','drei Testspiele'][n];

function winterKnoepfe(){
  const angefangen = S.winter && S.winter.saison===S.saison && S.winter.schritt;
  const P = pausenStand(S); if(P) return `<button class="gross" data-nav="winter">Winterpause fortsetzen (${pausenDatum(P)})</button>`;
  return `<button class="gross" data-nav="winter">${angefangen ? 'Winterpause weiter planen' : 'Winterpause planen'}</button>
    <button class="knopf" data-akt="winterSchnell" style="width:100%">Mein Team soll das regeln</button>`;
}
function halbzeitUrteil(platz, rang){
  const d = rang-platz;
  return d>=5 ? 'Die Konkurrenz fragt, was ihr ins Mineralwasser tut.' : d>=2 ? 'Mehr, als der Kader hergeben dürfte. Der Präsident grüßt wieder auf dem Flur.' : d>=-1 ? 'Ungefähr da, wo ihr nach dem Kader hingehört. Niemand jubelt, niemand packt.' : d>=-4 ? 'Da war mehr drin. Der Kassenwart sagt das auch, nur lauter.' : 'Der Kader kann mehr, als die Tabelle zugibt. In der Vereinsgaststätte gibt es inzwischen 400 Trainer.';
}
function schrittHalbzeit(v){
  const tab = tabelle(S), platz = platzVon(tab, v.id), rang = kaderRang(S), kader = spielerVon(S,v.id), gespielt = kader.filter(p=>p.sn && p.sn[0]>=5);
  const tor = kader.filter(p=>p.sn && p.sn[1]).sort((a,b)=>b.sn[1]-a.sn[1])[0], note = gespielt.sort((a,b)=>notenSchnitt(a)-notenSchnitt(b))[0], muede = kader.filter(p=>v.elf.includes(p.id) && p.frische<70).length, krank = kader.filter(p=>p.verl>0);
  return `<div class="raster wert"><div class="karte"><p class="leise">Tabelle</p><p class="zahl">Platz ${platz}</p><p class="leise">${tab[platz-1].pkt} Punkte</p></div>
      <div class="karte"><p class="leise">Kaderstärke in der Liga</p><p class="zahl">Rang ${rang}</p></div>
      <div class="karte"><p class="leise">Kontostand</p><p class="zahl ${v.konto<0?'minus':''}">${mio(v.konto)}</p></div></div>
    <div class="karte"><h3>Bisher</h3><p>${halbzeitUrteil(platz, rang)}</p>
      <p>${tor ? `Bester Torschütze: ${pname(tor)} mit ${tor.sn[1]===1?'einem Tor':tor.sn[1]+' Toren'}. ` : ''}${note ? `Beste Durchschnittsnote: ${pname(note)} (${notenSchnitt(note).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})}).` : ''}</p>
      <p>${muede ? `${muede===1?'Einer':muede} aus deiner Elf ${muede===1?'geht':'gehen'} auf dem Zahnfleisch.` : 'Deine Elf wirkt noch frisch.'}${krank.length ? ` Verletzt: ${krank.map(p=>`${pname(p)} (${spieleText(p.verl)})`).join(', ')}. Die Pause zählt für sie wie ${winterMass().heilt} Spiele.` : ''}</p></div>
    <div class="karte warn"><p><b>Lieber gleich weiterspielen?</b> Dein Team entscheidet alles, was offen ist: ${URLAUB.normal.name.toLowerCase()} Urlaub, Hallenturnier, ${testZahl(URLAUB.normal.tests)} und ein Trainingslager in der Sonne, falls die Kasse es hergibt.</p><button class="knopf voll" data-akt="winterSchnell" style="width:100%">Mein Team soll das regeln</button></div>`;
}
function schrittUrlaub(x){
  return `<div class="karte liste">${Object.keys(URLAUB).map(k=>wahlZeile(`data-wurlaub="${k}"`, x.urlaub===k, URLAUB[k].name, `${URLAUB[k].text}<br>Wirkung: ${URLAUB[k].wirkt}. Vor dem nächsten Spieltag ist Zeit für ${testZahl(URLAUB[k].tests)}`, `<small>zurück am</small>${tagImWinter(URLAUB[k].zurueck).replace(/^.., (\d+\.) (.{3}).*$/, '$1 $2.')}`)).join('')}</div>${winterFrische()}`;
}
function schrittAdvent(x){
  const B = BALANCE.winter;
  return `<h3>Ein Hallenturnier?</h3><div class="karte liste">${wahlZeile('data-whalle="1"', x.halle, `Hallenturnier am ${tagImWinter(WINTERTAGE-winterMass().halle)}`, `Vier Vereine, kurze Hosen, lange Theke. ${tsdT(B.halle.antritt)} Antrittsgeld, bis zu ${tsdT(B.halle.preis[0])} für den Sieger. Kleine Verletzungsgefahr, Frische −${B.halle.last}`, geldKurz(B.halle.antritt))}</div>
    <h3>Weihnachtsfeier</h3><div class="karte liste">${Object.keys(FEIER).map(k=>wahlZeile(`data-wfeier="${k}"`, x.feier===k, FEIER[k].name, `${FEIER[k].text}<br>${k==='keine'?'Drückt bei einigen die Moral':k==='nobel'?'Hebt bei vielen die Moral, kann bei den Fans schlecht ankommen':'Hebt bei einigen die Moral'}`, geldKurz(-B.feier[k].kosten))).join('')}</div>
    <h3>Für die Fans</h3><div class="karte liste">${Object.keys(WINTERFANS).map(k=>wahlZeile(`data-wfans="${k}"`, x.fans.includes(k), WINTERFANS[k].name, `${WINTERFANS[k].text}<br>${wirkungText(B.fans[k].wirkung,1)}`, geldKurz(-B.fans[k].kosten))).join('')}</div>`;
}
function schrittWinterlager(v, x){
  const B = BALANCE.winter.lager;
  return `<div class="karte liste">${Object.keys(WINTERLAGER).map(k=>{ const L = WINTERLAGER[k], g = k==='golf' ? golfErloes(v)-B[k].kosten : -B[k].kosten;
    return wahlZeile(`data-wlager="${k}"`, x.lager===k, L.name, `${L.text}<br>Wirkung: ${L.wirkt}${k==='klausur'?` (${SF[trainingVon(S).sf][0]})`:''}`, `<span class="${g>0?'plus':''}">${geldKurz(g)}</span>`, B[k].kosten>Math.max(0, freiesGeld(S))); }).join('')}</div>${pensumWahl(x)}${winterFrische()}
    <p class="leise">Wer jetzt noch verpflichtet wird, fährt mit. Wer erst nach dem Lager kommt, nicht.</p>`;
}
function schrittWintertests(v, x){
  const T = winterTests(x), g = testErloes(S, v, T.map(t=>t.art));
  return `<div class="karte"><h3>${T.length ? (T.length===1?'Ein Termin':(T.length===2?'Zwei':'Drei')+' Termine')+' bis zum nächsten Spieltag' : 'Kein Termin frei'}</h3>${T.map((t,k)=>`<div class="testzeile"><b>${tagImWinter(t.tag)}</b><select data-wtest="${t.i}" aria-label="Testspiel am ${tagImWinter(t.tag)}">${Object.keys(TESTGEGNER).map(a=>`<option value="${a}" ${a===t.art?'selected':''}>${TESTGEGNER[a].name}</option>`).join('')}</select><span class="${g[k]>0?'plus':'leise'}">${geldKurz(g[k])}</span></div>`).join('')}<p class="leise">${T.length ? 'Je länger der Urlaub, desto weniger Termine.' : 'Bei diesem Urlaub bleibt vor dem nächsten Spieltag keine Zeit für ein Testspiel.'}</p></div>
    <div class="karte">${Object.keys(TESTGEGNER).map(k=>`<p><b>${TESTGEGNER[k].name}:</b> ${TESTGEGNER[k].text}</p>`).join('')}<p class="leise">Jedes Spiel kostet Frische und kann einen Verletzten bringen.</p></div>
    <h3>Wer spielt?</h3><div class="karte liste">${Object.keys(EINSATZ).map(k=>wahlZeile(`data-weinsatz="${k}"`, x.einsatz===k, ...EINSATZ[k], '')).join('')}</div>${winterFrische()}`;
}
function schrittWinterkader(v, x){
  const kader = spielerVon(S,v.id), k = winterKosten(S,v), zuTeuer = winterZuTeuer(S,v), endet = auslaufende().length, frei = pausenTage(S), f = terminFaellig(S);
  const eng = Object.keys(BEDARF).filter(r=>kader.filter(p=>p.pos===r && !p.ende).length<=BEDARF[r]).map(r=>POSITION[r]), T = winterTests(x).filter(t=>t.art!=='frei');
  return `<div class="karte"><h3>Der Kader für den Rest der Saison</h3><p>${kader.length} Spieler. ${eng.length ? `Dünn besetzt: ${eng.join(', ')}.` : 'Auf dem Papier fehlt nirgends jemand.'} ${endet ? `${endet===1?'Ein Vertrag läuft':endet+' Verträge laufen'} im Sommer aus.` : ''}</p>
      <p>Das Transferfenster ist offen und schließt nach dem ${BALANCE.transferFenster[1][1]}. Spieltag. In der Pause finden Gespräche sofort statt, auch wenn du den Zeitraffer unterwegs anhältst, ${frei>0 ? `noch ${frei===1?'eines ist':frei+' sind'} möglich` : 'mehr sind aber nicht drin'}.</p>
      <div class="reihe"><button class="knopf" data-nav="markt">Kaufen</button><button class="knopf" data-nav="verkaufen">Verkaufen</button><button class="knopf" data-nav="leihen">Leihen</button><button class="knopf" data-nav="vertraege">Verträge</button></div></div>
    <div class="karte"><h3>Euer Winter</h3><p>Urlaub: ${URLAUB[x.urlaub].name.replace(/^./, c=>c.toLowerCase())}. ${WINTERLAGER[x.lager].name}, Training ${VORBPENSUM[x.pensum||0].name.toLowerCase().replace('tag','Tag')}. Testspiele: ${T.map(t=>TESTGEGNER[t.art].name).join(', ')||'keine'}. ${x.halle?'Dazu das Hallenturnier. ':''}${x.feier==='keine'?'':`${FEIER[x.feier].name}. `}${x.fans.length?`Für die Fans: ${x.fans.map(a=>WINTERFANS[a].name).join(', ')}.`:''}</p>
      <p>Kosten <b>${tsdT(k.aus)}</b>${k.ein?`, sichere Einnahmen <b class="plus">${tsdT(k.ein)}</b>`:''}. Auf dem Konto: <b>${mio(v.konto)}</b>.</p></div>${winterFrische()}
    ${zuTeuer?`<p class="minus">So viel Geld ist nicht frei. Streich etwas.</p>`:''}
    ${f ? `<p class="gelb">Vorher steht noch ein Gespräch an: ${esc(terminName(S, f))}.</p><button class="gross" data-nav="woche">Zum Gespräch</button>` : `<button class="gross" data-akt="winterStart" ${zuTeuer?'disabled':''}>Ab in die Winterpause</button>`}`;
}
const winterBericht = x => pausenBericht('winter', `Saison ${saisonText(S.saison)}`, 'So war eure Winterpause', x, '<button class="gross" data-nav="buero">Ins Büro, es geht weiter</button>');
function winterSeite(){
  const v = vereinVon(S,S.eigen);
  if(S.winter && S.winter.saison===S.saison && S.winter.fertig) return winterBericht(S.winter);
  if(!winterOffen(S)) return buero();
  const P = pausenStand(S); if(P) return pausenSeite(P);
  const x = winterVon(S), n = WINTERSCHRITT.length, i = begrenzt(x.schritt, 0, n-1);
  const seite = [()=>schrittHalbzeit(v), ()=>schrittUrlaub(x), ()=>schrittAdvent(x), ()=>schrittWinterlager(v,x), ()=>schrittWintertests(v,x), ()=>schrittWinterkader(v,x)][i]();
  return `<div class="tafel"><p class="leise mitte">Winterpause ${saisonText(S.saison)} · ${esc(v.name)}</p><h2 class="mitte" style="margin:4px 0 12px">${WINTERSCHRITT[i]}</h2>
      <div class="schritte" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${WINTERSCHRITT.map((t,k)=>`<button data-wschritt="${k}" class="${k===i?'an':k<i?'vorbei':''}" ${k===i?'aria-current="step"':''} aria-label="${t}"><b>${k+1}</b><i>${k===n-1?'Start':t}</i></button>`).join('')}</div></div>
    ${seite}
    <div class="planfuss">${i?`<button class="knopf" data-wschritt="${i-1}">‹ Zurück</button>`:'<button class="knopf" data-nav="buero">Später</button>'}${i<n-1?`<button class="knopf voll" data-wschritt="${i+1}">Weiter: ${WINTERSCHRITT[i+1]} ›</button>`:''}</div>`;
}
// Wer zwischendurch auf den Markt geht oder ein Gespräch führt, findet zurück
const winterRueckweg = () => ansicht==='winter' || ansicht==='buero' || S.live || !winterOffen(S) || !(S.winter && (S.winter.schritt || S.winter.lauf)) ? '' : '<button class="knopf voll" data-nav="winter" style="width:100%;margin-bottom:12px">‹ Zurück zur Winterpause</button>';

// Einträge für den Kalender: [Datum, Art, Text]
function winterTermine(){
  const am = n => plusTage(datumVon(S,WINTER+1), -n), x = S.winter && S.winter.saison===S.saison ? S.winter : null, l = [[plusTage(datumVon(S,WINTER),1), 'termin', `Auf- und Abwertungen ${zumWinter()}${mitPause() ? ', danach Winterpause' : ''}`]];
  if(!x || !mitPause()) return l;
  if(x.halle) l.push([am(WINTERTAGE-winterMass().halle), 'termin', 'Hallenturnier']);
  l.push([am(urlaubStart()), 'termin', 'Urlaub beginnt'], [am(URLAUB[x.urlaub].zurueck), 'termin', 'Trainingsauftakt nach dem Urlaub']);
  if(x.lager!=='heim') l.push([am(lagerBeginn(x)), 'termin', WINTERLAGER[x.lager].name]);
  winterTests(x).filter(t=>t.art!=='frei').forEach(t=> l.push([am(t.tag), 'termin', `Testspiel: ${TESTGEGNER[t.art].name}`]));
  return l;
}

function winterKlick(d){
  if(!S || !winterOffen(S) || pausenStand(S)) return false;
  const halten = () => { speichern(); renderHalten(); return true; };
  if(d.wschritt!==undefined){ winterVon(S).schritt = +d.wschritt; speichern(); render(); window.scrollTo(0,0); return true; }
  if(d.wurlaub){ winterVon(S).urlaub = d.wurlaub; return halten(); }
  if(d.wlager){ winterVon(S).lager = d.wlager; return halten(); }
  if(d.vpensum){ winterVon(S).pensum = +d.vpensum; return halten(); }
  if(d.weinsatz){ winterVon(S).einsatz = d.weinsatz; return halten(); }
  if(d.wfeier){ winterVon(S).feier = d.wfeier; return halten(); }
  if(d.whalle){ const x = winterVon(S); x.halle = !x.halle; return halten(); }
  if(d.wfans){ const x = winterVon(S); x.fans = x.fans.includes(d.wfans) ? x.fans.filter(k=>k!==d.wfans) : [...x.fans, d.wfans]; return halten(); }
  const v = vereinVon(S,S.eigen);
  if((d.akt==='winterStart' || d.akt==='winterSchnell') && terminFaellig(S)){ zeige('woche'); melde('Hier steht noch ein Gespräch an.'); return true; }
  if(d.akt==='winterStart'){ return winterZuTeuer(S,v) || pausenBeginnen('winter'); }
  if(d.akt==='winterSchnell'){ winterVorschlag(S, v); return pausenBeginnen('winter'); }
  return false;
}
