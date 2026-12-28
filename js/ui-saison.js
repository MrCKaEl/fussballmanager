// ================= Oberfläche der Saisonplanung: geführter Ablauf vor dem ersten Spieltag, Preise und Sponsor (auch in den Finanzen), Probelauf =================
const PLANSCHRITT = ['Ausblick','Eintritt','Sponsoren','Trainingslager','Testspiele','Fans','Haushalt'];
let sponsorOffen = null, sponsorJahre = 1, probe = null; // probe: echter Spielstand als Text, solange der Probelauf läuft
// Ein neues Spiel und ein neuer Verein beginnen im Büro. Nur wer aus der Sommerpause kommt, plant ohne Umweg weiter
const startOrt = () => planungOffen(S) && !S.uebergabe && sommerVorher(S) ? 'planung' : 'buero';
function planungsKnoepfe(){
  const P = pausenStand(S); if(P) return `<button class="gross" data-nav="planung">Vorbereitung fortsetzen (${pausenDatum(P)})</button>`;
  return `<button class="gross" data-nav="planung">${S.vorb && S.vorb.schritt ? 'Saisonplanung fortsetzen' : `Saison ${saisonText(S.saison)} planen`}</button>
    <button class="knopf" data-akt="planSchnell" style="width:100%">Mein Team soll das regeln</button>`;
}
const ganzProzent = x => `${Math.round(x*100)} %`;
const tagVorStart = n => datumText(plusTage(datumVon(S,1), -n));
const wahlZeile = (attr, an, titel, text, rechts, aus) => `<button class="zeile ${an?'an':''}" ${attr} aria-pressed="${!!an}" ${aus?'disabled':''} style="grid-template-columns:minmax(0,1fr) auto 28px"><span><b>${titel}</b><br><span class="info">${text}</span></span><span class="st" style="font-size:20px">${rechts}</span><span class="haken">${an?'✓':''}</span></button>`;
const geldKurz = x => x ? (x>0?'+':'−')+tsdT(Math.abs(x)) : '0 €';

// ----- Bausteine, die auch in den Finanzen stehen -----
function preisTeil(v){
  const preis = S.ticketpreis||BALANCE.ticketpreis, fair = fairerPreis(v), z = S.zuschlag||{}, platz = S.spieltag>5 ? platzVon(tabelle(S), v.id) : planungVon(S).platz;
  const stufen = [-0.4,-0.3,-0.2,-0.1,0,0.1,0.2,0.3,0.4,0.5,0.6,0.8,1];
  const w = euroVon(S, S.eigen), aufschlag = (art, name) => `<select data-zuschlag="${art}" aria-label="Preis ${name}">${[...new Set([...stufen, z[art]||0])].sort((a,c)=>a-c).map(x=>`<option value="${x}" ${x===(z[art]||0)?'selected':''}>${preisArt(preis,{x},'x')} €${x?` (${x>0?'+':'−'}${Math.round(Math.abs(x)*100)} %)`:''}</option>`).join('')}</select>`;
  const wettbewerbe = ['pokal', ...(w ? [w] : [])].map(k=>{ const b = BALANCE.preise.wettbewerb[k], f = Math.round(fair*b.duldung), p = preisArt(preis, z, k);
    return `<div class="preiszeile"><div><b>${w===k ? EURO[k].name : 'Pokal'}</b><span class="leise">alle Heimspiele</span></div>${aufschlag(k, w===k ? EURO[k].im : 'im Pokal')}
      <p>Fair wären ${f} €, ab dem Achtelfinale mehr.${p>f*1.04?' <span class="minus">Die Fans murren.</span>':''}</p></div>`; }).join('');
  return `<select id="preisWahl" aria-label="Normaler Eintrittspreis">${[...new Set([10,12,14,16,18,20,22,25,28,32,36,40,50,60,fair,preis])].sort((a,c)=>a-c).map(x=>`<option value="${x}" ${x===preis?'selected':''}>Normaler Preis: ${x} €</option>`).join('')}</select>
    <p class="leise">Fair fänden die Fans etwa ${fair} €. Je Gegnerart kannst du davon abweichen.</p>
    ${preisVorschau(S, v, platz).map(r=>`<div class="preiszeile"><div><b>${GEGNERART[r.art]}</b><span class="leise">${r.gs.length>6 ? `${r.gs.length} Vereine` : r.gs.map(g=>esc(kurzname(g,S.vereine))).join(', ')}</span></div>
      ${r.art==='normal' ? `<b class="preisfest">${r.preis} €</b>` : aufschlag(r.art, 'gegen '+GEGNERART[r.art])}
      <p>Etwa ${stk(r.z)} Zuschauer, das Stadion ist zu ${ganzProzent(r.voll)} voll. Tageskasse ${tsdT(tsdRund(r.geld))} je Spiel.${r.zuviel?` <span class="minus">Fair wären ${r.fair} €, die Fans murren.</span>`:''}</p></div>`).join('')}
    ${wettbewerbe}<p class="leise">Den Preis für ein einzelnes Pokal- oder Europaspiel stellst du unter „Vorverkauf und Heimspiele“ ein.</p>
    <p class="leise">Für Derbys und große Namen zahlen Fans mehr, ohne wegzubleiben. Gegen Kellerkinder entscheidet der Preis, ob sie überhaupt kommen. Ein leereres Stadion kostet Heimvorteil, ein volleres bringt welchen.</p>`;
}
const sponsorText = o => `${euro(o.fix)} je Spieltag${o.sieg?`, ${euro(o.sieg)} je Sieg`:''}${o.bonus?`, ${mio(o.bonus)} am Ende für Platz ${o.ziel===1?'1':`${o.ziel} oder besser`}`:''}`;
function sponsorKarte(){
  const s = S.sponsor, siege = siegeBei(planungVon(S).platz);
  if(s) return `<div class="karte"><h3 style="margin-top:0">Hauptsponsor</h3><p><b>${esc(s.name)}</b>: ${sponsorText(s)}. ${s.bis>S.saison ? `Vertrag bis ${saisonText(s.bis)}.` : 'Vertrag bis Saisonende.'}</p>${arenaZeile()}</div>`;
  return `<div class="karte"><h3 style="margin-top:0">Hauptsponsor</h3><p>Festgeld ist sicher, Prämien lohnen sich bei Erfolg. Antippen, um zu verhandeln oder zu unterschreiben.</p>
    <div class="liste">${(S.sponsorWahl||[]).map((o,i)=>{ const auf = sponsorOffen===i, j = sponsorJahre;
      return `<button class="zeile ${auf?'an':''}" data-sponsorauf="${i}" aria-expanded="${auf}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(o.name)}</b>${o.letzt?' <span class="minus">verliert die Geduld</span>':''}<br><span class="info">${sponsorText(o)}</span></span><span class="st">${mio(o.fix*SPIELTAGE + o.sieg*siege)}<small>${o.sieg?`bei ${siege} Siegen`:o.bonus?`ohne, ${mio(o.fix*SPIELTAGE+o.bonus)} mit Prämie`:'sicher'}</small></span></button>
      ${auf?`<div class="angebot"><p><b>Mehr fordern</b></p><div class="reihe">${Object.keys(BALANCE.saison.sponsor.chance).map(p=>`<button class="knopf" data-sponsormehr="${i}|${p}">${p} % mehr <span class="leise">(Chance ${ganzProzent(sponsorChance(o,+p))})</span></button>`).join('')}</div>
        <p class="leise">${o.letzt?'Lehnen sie noch einmal ab, ist das Angebot weg.':'Beim ersten Nein bleibt das Angebot stehen, beim zweiten gehen sie. Jede Runde macht sie zäher.'}</p>
        <p><b>Laufzeit</b></p><div class="reiter">${[1,2,3].map(n=>`<button class="knopf ${j===n?'voll':''}" data-sponsorjahre="${n}">${n===1?'1 Jahr':n+' Jahre'}</button>`).join('')}</div>
        <p class="leise">${j===1?'Nächsten Sommer verhandelst du neu, mit dem Ansehen, das ihr dann habt.':`${Math.round(BALANCE.saison.sponsor.jeJahr*(j-1)*100)} % mehr Geld für die lange Bindung. Steigt euer Ansehen, sitzt du auf einem zu billigen Vertrag.`}</p>
        <button class="knopf voll" data-sponsor="${i}" style="width:100%">Bei ${esc(o.name)} unterschreiben</button></div>`:''}`; }).join('')}</div>${arenaZeile()}</div>`;
}
const arenaZeile = () => { const v = vereinVon(S,S.eigen); return v.arena ? `<p>Stadionname: <b>${esc(arenaName(v))}</b>, ${euro(v.arena.fix)} je Spieltag bis ${saisonText(v.arena.bis)}.</p>` : ''; };
const POSTENFOLGE = ['Zuschauer','Dauerkarten','Fernsehen','Sponsor','Fanartikel','Stadion','Pokal','Europa','Vorstand','Vorbereitung','Winterpause','Gehälter','Betrieb','Personal','Jugend','Kredit'];
const postenTabelle = (P, ist) => `<table>${ist?'<thead><tr><th></th><th class="r">Plan</th><th class="r">bisher</th></tr></thead>':''}${POSTENFOLGE.filter(k=>P[k] || (ist && ist[k])).map(k=>`<tr><td>${k}</td><td class="r ${!ist?(P[k]<0?'minus':'plus'):''}">${mio(P[k]||0)}</td>${ist?`<td class="r ${(ist[k]||0)<0?'minus':'plus'}">${mio(ist[k]||0)}</td>`:''}</tr>`).join('')}</table>`;
function planVergleich(){
  const p = S.plan; if(!p || p.saison!==S.saison || S.spieltag<2) return '';
  const ist = saisonBilanz(S).posten || {}, n = Math.min(S.spieltag-1, SPIELTAGE);
  return `<details class="karte" style="padding:4px 16px"><summary>Haushaltsplan: Plan und Wirklichkeit</summary><p class="leise">Der Plan gilt für die ganze Saison und rechnet mit Platz ${p.platz}. Gelaufen sind ${n} von ${SPIELTAGE} Spieltagen, das sind ${ganzProzent(n/SPIELTAGE)}.</p>${postenTabelle(p.posten, ist)}</details>`;
}

// ----- Die sieben Schritte -----
function schrittAusblick(v, x){
  const alt = S.historie.find(h=>h.saison===S.saison-1), rang = kaderRang(S), h = haushaltsplan(S,v,x.platz), n = S.vereine.length;
  const ziele = [['Vorsichtig', Math.min(n, rang+4)], ['Wie der Kader', rang], ['Mutig', Math.max(1, rang-4)]].filter(([,p],i,a)=>a.findIndex(y=>y[1]===p)===i);
  return `<div class="raster wert"><div class="karte"><p class="leise">Kaderstärke in der Liga</p><p class="zahl">Rang ${rang}</p></div>
      <div class="karte"><p class="leise">Erwartete Zuschauer je Heimspiel</p><p class="zahl">${stk(h.zuschauer)}</p><p class="leise">${alt && alt.z ? `letzte Saison ${stk(alt.z)}` : `von ${stk(v.plaetze)} Plätzen`}</p></div>
      <div class="karte"><p class="leise">Kontostand</p><p class="zahl ${v.konto<0?'minus':''}">${mio(v.konto)}</p></div></div>
    ${sommerKarte()}${typeof vorstandZielTeil==='function' ? vorstandZielTeil() : ''}
    ${alt && alt.z && !(sommerVorher(S)||{}).schritt ? `<div class="karte"><h3>Rückblick auf ${saisonText(alt.saison)}</h3><p>Platz ${alt.platz} mit ${alt.punkte} Punkten. Das Stadion war im Schnitt zu ${ganzProzent(alt.voll)} voll. Eintritt und Dauerkarten brachten ${mio((alt.posten.Zuschauer||0)+(alt.posten.Dauerkarten||0))}, Sponsoren ${mio(alt.posten.Sponsor||0)}, die Gehälter kosteten ${mio(-(alt.posten['Gehälter']||0))}.</p></div>` : ''}
    <div class="karte"><h3>Mit welchem Platz rechnest du?</h3><p class="leise">Danach richten sich Fernsehgeld, Zuschauer und Siegprämien im Haushaltsplan. Auf dem Papier darfst du träumen, auf dem Konto nicht.</p>
      <div class="reiter">${ziele.map(([t,p])=>`<button class="knopf ${x.platz===p?'voll':''}" data-planplatz="${p}">${t}: ${p}.</button>`).join('')}</div>
      <p>Bei Platz ${x.platz} bleiben am Saisonende ohne Transfers etwa <b class="${h.summe<0?'minus':'plus'}">${mio(h.summe)}</b>${S.sponsor?'':', noch ohne Hauptsponsor'}.</p></div>
    <div class="karte warn"><p><b>Keine Lust auf Papierkram?</b> Dein Team entscheidet alles, was noch offen ist: faire Preise, ein solider Sponsor, eine vernünftige Vorbereitung.</p><button class="knopf voll" data-akt="planSchnell" style="width:100%">Vorschläge übernehmen, Saison vorbereiten</button></div>`;
}
function schrittEintritt(v){
  return `<div class="karte"><h3>Eintrittspreise</h3>${preisTeil(v)}<button class="knopf" data-akt="preisVorschlag">Zuschläge vorschlagen lassen</button></div>
    ${dauerkartenKarte().replace('<button class="knopf" data-nav="geld">Eintrittspreise ändern</button>','')}<p class="leise">Erst die Preise, dann die Dauerkarten: Sie werden aus dem Durchschnitt aller Heimspiele berechnet und lassen sich danach nicht mehr ändern.</p>`;
}
function schrittSponsoren(v){
  const a = arenaAngebot(S,v);
  return `${sponsorKarte()}${a ? `<div class="karte"><h3>Wer kauft den Stadionnamen?</h3><p><b>${esc(a.name)}</b> bietet ${euro(a.fix)} je Spieltag für ${BALANCE.saison.arena.jahre} Jahre, zusammen ${mio(a.fix*SPIELTAGE*BALANCE.saison.arena.jahre)}. Euer Stadion hieße dann „${esc(a.name)}-Arena“.</p>
    <p class="leise">Die Kurve hängt an ihrem Namen. Ihre Laune sinkt sofort um etwa ${Math.abs(BALANCE.saison.arena.ja.kurve)} Punkte, und damit der Heimvorteil. Über die Saison legt sich das.</p>
    <div class="reihe"><button class="knopf voll" data-arena="1">Namen verkaufen</button><button class="knopf" data-arena="0">Der Name bleibt</button></div></div>` : ''}`;
}
const lastText = x => x<=4 ? 'frisch' : x<=14 ? 'leicht müde' : x<=24 ? 'müde' : 'auf dem Zahnfleisch';
// Wie viel am Tag trainiert wird, für Sommer und Winter
const pensumWahl = x => `<h3>Wie oft am Tag?</h3><div class="karte liste">${VORBPENSUM.map((P,i)=>wahlZeile(`data-vpensum="${i}"`, (x.pensum||0)===i, P.name, `${P.text}<br>Wirkung: ${P.wirkt}`, BALANCE.training.vorbereitung[i].last ? `−${BALANCE.training.vorbereitung[i].last}<small>Frische</small>` : '')).join('')}</div>`;
const lastKarte = () => { const l = Math.round(vorbLast(S)); return `<div class="karte"><p style="margin-bottom:4px">Die Elf startet mit Frische <b>${100-l}</b>, ${lastText(l)}</p><div class="balken ${l>24?'N':l>14?'U':''}"><i style="width:${100-l}%"></i></div></div>`; };
function schrittLager(v, x){
  const B = BALANCE.saison.lager;
  return `<div class="karte liste">${Object.keys(LAGER).map(k=>{ const L = LAGER[k], g = k==='reise' ? reiseErloes(v)-B[k].kosten : -B[k].kosten;
    return wahlZeile(`data-lager="${k}"`, x.lager===k, L.name, `${L.text}<br>Wirkung: ${L.wirkt}`, `<span class="${g>0?'plus':''}">${geldKurz(g)}</span>`, B[k].kosten>v.konto); }).join('')}</div>${pensumWahl(x)}${lastKarte()}
    <p class="leise">Wer erst nach dem Trainingslager zum Kader stößt, war nicht dabei. Neuzugänge also am besten vorher holen, die Planung wartet so lange.</p>`;
}
function schrittTests(v, x){
  const T = vorbTests(S), g = testErloes(S, v, T.map(t=>t.art)), b = BALANCE.saison.blitz;
  return `<div class="karte"><h3>${T.length===4?'Vier':'Drei'} Samstage bis zum ersten Spieltag</h3>${T.map(({tag,i,art},k)=>`<div class="testzeile"><b>${tagVorStart(tag)}</b><select data-test="${i}" aria-label="Testspiel am ${tagVorStart(tag)}">${Object.keys(TESTGEGNER).map(a=>`<option value="${a}" ${a===art?'selected':''}>${TESTGEGNER[a].name}</option>`).join('')}</select><span class="${g[k]>0?'plus':'leise'}">${geldKurz(g[k])}</span></div>`).join('')}</div>
    <div class="karte">${Object.keys(TESTGEGNER).map(k=>`<p><b>${TESTGEGNER[k].name}:</b> ${TESTGEGNER[k].text}</p>`).join('')}<p class="leise">Jedes Spiel kostet Frische und kann einen Verletzten bringen. Der zweite große Name im Stadion zieht schon weniger Zuschauer als der erste.</p></div>
    <div class="karte liste">${wahlZeile('data-blitz="1"', x.blitz, `Blitzturnier am ${tagVorStart(BLITZTAG)}`, `Vier Vereine der Liga, halbe Spielzeit, ein Nachmittag. ${tsdT(b.antritt)} Antrittsgeld, bis zu ${tsdT(b.preis[0])} für den Sieger. Spielt etwas ein, kleine Verletzungsgefahr, Frische −${b.last}`, geldKurz(b.antritt))}</div>
    <h3>Wer spielt?</h3><div class="karte liste">${Object.keys(EINSATZ).map(k=>wahlZeile(`data-einsatz="${k}"`, x.einsatz===k, ...EINSATZ[k], '')).join('')}</div>${lastKarte()}`;
}
function schrittFans(v, x){
  const B = BALANCE.saison.fans, plan = fansGeplant(x);
  return `<p>Such dir aus, was du willst, auch mehreres oder gar nichts. Gute Laune im August heißt mehr Heimvorteil, mehr Zuschauer und mehr verkaufte Trikots.</p>
    <div class="karte liste">${Object.keys(FANSAISON).map(k=>{ const F = FANSAISON[k], geht = !F.wenn || F.wenn(x);
      return wahlZeile(`data-fansaison="${k}"`, plan.includes(k), F.name, `${F.text}<br>${wirkungText(B[k].wirkung,1)}${B[k].last?`, Frische −${B[k].last}`:''}`, geldKurz(-B[k].kosten), !geht); }).join('')}</div>${lastKarte()}`;
}
function schrittHaushalt(v, x){
  const h = haushaltsplan(S,v,x.platz), k = vorbKosten(S,v), zuTeuer = k.aus > Math.max(0, freiesGeld(S)), f = terminFaellig(S), frei = pausenTage(S);
  const offen_ = [!S.sponsor && ['Ohne Hauptsponsor fehlt der größte Vertrag.', 2], dauerkartenOffen(S,v) && ['Der Preis der Dauerkarten ist offen, sonst gilt beim Anpfiff der übliche.', 1], arenaAngebot(S,v) && ['Das Angebot für den Stadionnamen liegt noch auf dem Tisch.', 2]].filter(Boolean);
  return `${offen_.length?`<div class="pult"><h3>Noch offen</h3>${offen_.map(([t,i])=>`<button data-planschritt="${i}">${symbol('vertrag')}<span>${t}</span><i class="pfeil"></i></button>`).join('')}</div>`:''}
    <div class="karte"><h3>Haushaltsplan ${saisonText(S.saison)} bei Platz ${x.platz}</h3>${postenTabelle(h.posten)}
      <p>Überschuss ohne Transfers: <b class="${h.summe<0?'minus':'plus'}">${mio(h.summe)}</b>. Jetzt auf dem Konto: <b>${mio(v.konto)}</b>.</p>
      <p class="leise">Fanartikel und Zuschauer sind geschätzt, der Pokal ist nur mit der ersten Runde eingerechnet. In den Finanzen siehst du während der Saison, wie weit Plan und Wirklichkeit auseinanderliegen.</p></div>
    <div class="karte"><h3>Kader</h3><p>${spielerVon(S,v.id).length} Spieler. Das Transferfenster ist offen und schließt nach dem ${BALANCE.transferFenster[0][1]}. Spieltag. Bis zum ersten Spieltag gehen Gespräche sofort, auch wenn du den Zeitraffer unterwegs anhältst, ${frei>0 ? `noch ${frei===1?'eines ist':frei+' sind'} möglich` : 'mehr sind aber nicht drin'}.</p>
      <div class="reihe"><button class="knopf" data-nav="markt">Kaufen</button><button class="knopf" data-nav="verkaufen">Verkaufen</button><button class="knopf" data-nav="leihen">Leihen</button><button class="knopf" data-nav="kader">Kader</button></div></div>
    <div class="karte"><h3>Eure Vorbereitung</h3><p>${LAGER[x.lager].name}, Training ${VORBPENSUM[x.pensum||0].name.toLowerCase().replace('tag','Tag')}. Testspiele: ${vorbTests(S).filter(t=>t.art!=='frei').map(t=>TESTGEGNER[t.art].name).join(', ')||'keine'}. ${x.blitz?'Dazu das Blitzturnier. ':''} ${fansGeplant(x).length?`Für die Fans: ${fansGeplant(x).map(f=>FANSAISON[f].name).join(', ')}.`:'Für die Fans ist nichts geplant.'}</p></div>${lastKarte()}
    ${zuTeuer?`<p class="minus">Die Vorbereitung kostet ${tsdT(k.aus)}, so viel ist nicht frei. Streich etwas.</p>`:''}
    ${f ? `<p class="gelb">Vorher steht noch ein Gespräch an: ${esc(terminName(S, f))}.</p><button class="gross" data-nav="woche">Zum Gespräch</button>` : `<button class="gross" data-akt="planStart" ${zuTeuer?'disabled':''}>Vorbereitung starten</button>`}`;
}
const planungBericht = x => pausenBericht('juli', `Saison ${saisonText(S.saison)}`, 'Die Vorbereitung ist gelaufen', x, '<button class="gross" data-nav="buero">Ins Büro, die Saison beginnt</button>');
function planungSeite(){
  const v = vereinVon(S,S.eigen), x = planungVon(S);
  if(x.fertig) return planungBericht(x);
  if(!planungOffen(S)) return buero();
  const P = pausenStand(S); if(P) return pausenSeite(P);
  const i = begrenzt(x.schritt, 0, PLANSCHRITT.length-1), seite = [schrittAusblick, schrittEintritt, schrittSponsoren, schrittLager, schrittTests, schrittFans, schrittHaushalt][i](v, x);
  return `<div class="tafel"><p class="leise mitte">${sommerVorher(S) ? 'Sommerpause, Teil 2 von 2: ' : ''}Saisonplanung ${saisonText(S.saison)} · ${esc(v.name)}</p><h2 class="mitte" style="margin:4px 0 12px">${PLANSCHRITT[i]}</h2>
      <div class="schritte">${PLANSCHRITT.map((t,k)=>`<button data-planschritt="${k}" class="${k===i?'an':k<i?'vorbei':''}" ${k===i?'aria-current="step"':''} aria-label="${t}"><b>${k+1}</b><i>${t}</i></button>`).join('')}</div></div>
    ${seite}
    <div class="planfuss">${i?`<button class="knopf" data-planschritt="${i-1}">‹ Zurück</button>`:'<button class="knopf" data-nav="buero">Später</button>'}${i<PLANSCHRITT.length-1?`<button class="knopf voll" data-planschritt="${i+1}">Weiter: ${PLANSCHRITT[i+1]} ›</button>`:''}</div>`;
}
// Wer zwischendurch auf den Markt geht, findet zurück
const planungsRueckweg = () => ansicht==='planung' || ansicht==='buero' || S.live || !planungOffen(S) || !(S.vorb && (S.vorb.schritt || S.vorb.lauf)) ? '' : '<button class="knopf voll" data-nav="planung" style="width:100%;margin-bottom:12px">‹ Zurück zur Saisonplanung</button>';

function saisonKlick(d){
  if(!S) return false; // Startseite
  const v = vereinVon(S,S.eigen), fertig = r => { speichern(); renderHalten(); if(r) melde(r); return true; }, oben = () => { $('meldung').style.display = 'none'; speichern(); render(); window.scrollTo(0,0); return true; };
  if(d.sponsorauf!==undefined){ sponsorOffen = sponsorOffen===+d.sponsorauf ? null : +d.sponsorauf; sponsorJahre = 1; renderHalten(); return true; }
  if(d.sponsorjahre){ sponsorJahre = +d.sponsorjahre; renderHalten(); return true; }
  if(d.sponsormehr){ const [i,p] = d.sponsormehr.split('|').map(Number), n = S.sponsorWahl.length, r = sponsorNachverhandeln(S, i, p); if(S.sponsorWahl.length<n) sponsorOffen = null; return fertig(r); }
  if(d.sponsor!==undefined){ const r = sponsorUnterschreiben(S, +d.sponsor, sponsorJahre); sponsorOffen = null; sponsorJahre = 1; return fertig(r); }
  if(d.akt==='probeEnde'){ probeBeenden(); return true; }
  if(d.akt==='probeStart'){ probeStarten(); return true; }
  if(!planungOffen(S) || pausenStand(S)) return false;
  const x = planungVon(S);
  if(d.planschritt!==undefined){ x.schritt = +d.planschritt; sponsorOffen = null; return oben(); }
  if(d.planplatz){ x.platz = +d.planplatz; return fertig(); }
  if(d.lager){ x.lager = d.lager; return fertig(); }
  if(d.vpensum){ x.pensum = +d.vpensum; return fertig(); }
  if(d.einsatz){ x.einsatz = d.einsatz; return fertig(); }
  if(d.fansaison){ x.fans = x.fans.includes(d.fansaison) ? x.fans.filter(k=>k!==d.fansaison) : [...x.fans, d.fansaison]; return fertig(); }
  if(d.blitz){ x.blitz = !x.blitz; return fertig(); }
  if((d.akt==='planStart' || d.akt==='planSchnell') && terminFaellig(S)){ zeige('woche'); melde('Hier steht noch ein Gespräch an.'); return true; }
  if(d.arena!==undefined) return fertig(arenaEntscheiden(S, v, d.arena==='1'));
  if(d.akt==='preisVorschlag'){ S.zuschlag = PREISVORSCHLAG(S); return fertig('Große Spiele kosten jetzt mehr, Spiele gegen Abstiegskandidaten weniger.'); }
  if(d.akt==='planStart'){ if(vorbKosten(S,v).aus > Math.max(0, freiesGeld(S))) return true; return pausenBeginnen('juli'); }
  if(d.akt==='planSchnell'){ planungVorschlag(S, v); return pausenBeginnen('juli'); }
  return false;
}

// ----- Probelauf: der nächste Sommer zum Ausprobieren, auf einer Kopie. Gespeichert wird dabei nichts, auch ein Neuladen führt zum echten Stand zurück -----
function probeKarte(){
  const geht = !amSpieltag(S) && !S.nachspiel && !probe && !planungOffen(S) && !sommerOffen(S);
  return `<div class="karte"><h3>Sommerpause ausprobieren</h3><p class="leise">Rechnet den Rest dieser Saison auf einer Kopie durch und zeigt dir die Sommerpause danach. Dein echter Spielstand bleibt, wie er ist. Du kannst jederzeit zurück.</p>
    <button class="knopf" data-akt="probeStart" ${geht?'':'disabled'}>Probelauf starten</button></div>`;
}
const probeBand = () => probe ? '<div class="probe"><span><b>Probelauf.</b> Nichts davon wird gespeichert.</span><button class="knopf" data-akt="probeEnde">Beenden</button></div>' : '';
function probeStarten(){
  if(probe || amSpieltag(S) || S.nachspiel) return;
  speichern(); const text = JSON.stringify(S);
  $('inhalt').innerHTML = '<div class="tafel"><h2 class="mitte">Der Rest der Saison wird gerechnet …</h2><p class="mitte">Auf älteren Geräten dauert das einen Moment.</p></div>'; window.scrollTo(0,0);
  setTimeout(()=>{ probe = text; let ok = false;
    try{ S = JSON.parse(text); ok = probeVorspulen(S); }catch(e){ console.error(e); }
    if(!ok){ probeBeenden(); melde('Der Probelauf hat nicht geklappt. Dein Spielstand ist unverändert.'); return; }
    S.uebergabe = false; zeige('sommer'); }, 60);
}
function probeBeenden(){ if(!probe) return; S = JSON.parse(probe); probe = null; zeige('buero'); melde('Zurück in deinem Spielstand.'); }
// Was den echten Spielstand berühren würde, ist im Probelauf gesperrt
function probeSperre(d){
  if(!probe || !['neuJa','neuFrage','importText','export','kopieren'].includes(d.akt)) return false;
  melde('Erst den Probelauf beenden.'); return true;
}
