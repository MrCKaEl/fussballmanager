// ================= Oberfläche der Sommerpause, Teil 1: geführter Ablauf vom letzten Spieltag bis zum Saisonwechsel. Danach geht es mit der Saisonplanung weiter =================
const SOMMERSCHRITT = ['Rückblick','Abschlussfahrt','Urlaub','Kader und Wechsel'];
const datumText = d => `${WTAGE[(d.getUTCDay()+6)%7]}, ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`;
const naechsterStart = () => datumVon({saison:S.saison+1}, 1);
// Knöpfe im Büro nach dem letzten Spieltag
function sommerKnoepfe(){
  const angefangen = S.sommer && S.sommer.saison===S.saison && S.sommer.schritt;
  const P = pausenStand(S), da = P || S.sommer && S.sommer.saison===S.saison && S.sommer.log;
  if(da) return P ? `<button class="gross" data-nav="sommer">Sommerpause fortsetzen (${pausenDatum(P)})</button>${sommerWeiter('knopf', 'Gleich in die neue Saison')}` : `${sommerWeiter('gross', `Weiter in die Saison ${saisonText(S.saison+1)}`)}<button class="knopf" data-nav="sommer" style="width:100%">Bericht aus dem Juni</button>`;
  return `<button class="gross" data-nav="sommer">${angefangen ? 'Sommerpause weiter planen' : 'Sommerpause planen'}</button>${sommerWeiter('knopf', 'Gleich in die neue Saison')}`;
}
// Weiter in die neue Saison oder, zu mehreren, ans nächste Büro. Der Probelauf zeigt nur den eigenen Sommer
function sommerWeiter(klasse, text){
  const j = mehrere(S) && !probe ? naechsterImBuero(S) : undefined;
  return `<button class="${klasse}" data-akt="sommerWeiter" ${klasse==='knopf'?'style="width:100%"':''}>${j!==undefined ? `Fertig, weiter an ${esc(managerName(S,j))}` : text}</button>`;
}
function saisonUrteil(platz, rang){
  const d = rang-platz;
  const was = folgeAmEnde(S, S.eigen, platz), um = platzFolge(ligaKey(S), platz);
  if(was==='auf') return `${platz===1 ? 'Meister und aufgestiegen' : 'Aufgestiegen'}. In der ${rangName(pyramide(ligaKey(S))[pyramide(ligaKey(S)).indexOf(ligaKey(S))-1])} haben sie euer Stadion schon auf der Karte gesucht.`;
  if(was==='ab') return 'Abgestiegen. Der Pressesprecher nennt es einen Neuanfang, der Zeugwart nennt es anders.';
  if(um==='po') return 'Bis in die Playoffs, dort war Schluss. Der Zeugwart hat die Aufstiegsshirts noch im Karton, sie passen auch nächstes Jahr.';
  if(um==='rel') return 'Gerettet, in der Verlängerung der Saison. Der Präsident hat seitdem ein Glas Wasser in der Hand, das kein Wasser ist.';
  return platz===1 ? 'Meister. Der Platzwart hat vor Rührung den Rasensprenger angelassen.' : d>=5 ? 'Die Konkurrenz verlangt eine Dopingprobe vom ganzen Verein, inklusive Bratwurststand.' : d>=2 ? 'Mehr, als der Kader hergeben dürfte. In der Vereinsgaststätte gibt es ein Schnitzel mit deinem Namen.' : d>=-1 ? 'Ungefähr da, wo ihr nach dem Kader hingehört. Die Dauerkarten verkaufen sich, die Trikots so lala.' : d>=-4 ? 'Da war mehr drin. Das Schnitzel mit deinem Namen heißt jetzt wieder Jägerschnitzel.' : 'Der Kader kann mehr, als die Tabelle zugibt. Immerhin: Ab August steht ihr wieder punktgleich mit dem Meister.';
}
function schrittAbschluss(v){
  const tab = tabelle(S), platz = platzVon(tab, v.id), rang = kaderRang(S), kader = spielerVon(S,v.id), posten = saisonBilanz(S).posten||{}, summe = Object.values(posten).reduce((a,b)=>a+b,0), pokal = pokalWeg(S, S.eigen);
  const tor = kader.filter(p=>p.sn && p.sn[1]).sort((a,b)=>b.sn[1]-a.sn[1])[0], note = kader.filter(p=>p.sn && p.sn[0]>=10).sort((a,b)=>notenSchnitt(a)-notenSchnitt(b))[0], jung = kader.filter(p=>p.alter<=21 && p.sn && p.sn[0]>=10).sort((a,b)=>b.sn[0]-a.sn[0])[0];
  return `<div class="raster wert"><div class="karte"><p class="leise">Tabelle</p><p class="zahl">Platz ${platz}</p><p class="leise">${tab[platz-1].pkt} Punkte</p></div>
      <div class="karte"><p class="leise">Kaderstärke in der Liga</p><p class="zahl">Rang ${rang}</p></div>
      <div class="karte"><p class="leise">Kontostand</p><p class="zahl ${v.konto<0?'minus':''}">${mio(v.konto)}</p><p class="leise">${summe>=0?'+':'−'}${mio(Math.abs(summe))} im Betrieb</p></div></div>
    <div class="karte"><h3>Die Saison ${saisonText(S.saison)}</h3><p>${saisonUrteil(platz, rang)}</p>
      <p>${platz===1?'':`${meisterVon(S.liga)}: ${vname(tab[0].id)}. `}${pokal?`Pokal: ${esc(pokal)}.`:''}${euroVon(S, S.eigen) ? ` ${esc(euroWeg(S, S.eigen))}.` : ''}</p>
      <p>${tor ? `Bester Torschütze: ${pname(tor)} mit ${tor.sn[1]===1?'einem Tor':tor.sn[1]+' Toren'}. ` : ''}${note ? `Beste Durchschnittsnote: ${pname(note)} (${notenSchnitt(note).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})}). ` : ''}${jung ? `Bei den Jungen fiel ${pname(jung)} auf (${jung.alter}, ${jung.sn[0]} Spiele).` : ''}</p>
      <div class="reihe"><button class="knopf" data-nav="tabelle">Tabelle</button><button class="knopf" data-nav="geld">Finanzen</button>${S.bericht?`<button class="knopf" data-nav="bericht">${esc(S.bericht.titel)}</button>`:''}</div></div>
    ${typeof vorstandUrteilTeil==='function' ? vorstandUrteilTeil() : ''}
    <div class="karte"><h3>So läuft der Sommer</h3><p>Bis zum 30. Juni klärst du Abschlussfahrt, Urlaub und Verträge. Ab Juli folgen Preise, Sponsoren, Trainingslager und Testspiele für die neue Saison.</p></div>`;
}
function schrittFahrt(x){
  const B = BALANCE.sommer.fahrt;
  return `<p>Am ${datumText(fahrtDatum(S))} ist die Saison endgültig vorbei. Wie verabschiedet ihr euch?</p>
    <div class="karte liste">${Object.keys(ABSCHLUSS).map(k=>wahlZeile(`data-sfahrt="${k}"`, x.fahrt===k, ABSCHLUSS[k].name, `${ABSCHLUSS[k].text}<br>${ABSCHLUSS[k].wirkt}`, geldKurz(-B[k].kosten), !fahrtGeht(S,k))).join('')}</div>`;
}
function schrittSommerurlaub(x){
  const start = naechsterStart();
  return `<p>Der erste Spieltag ist am ${datumText(start)}. Wann sollen alle wieder da sein?</p>
    <div class="karte liste">${Object.keys(SOMMERURLAUB).map(k=>{ const U = SOMMERURLAUB[k], d = plusTage(start, -U.zurueck);
      return wahlZeile(`data-surlaub="${k}"`, x.urlaub===k, U.name, `${U.text}<br>Wirkung: ${U.wirkt}`, `<small>zurück am</small>${d.getUTCDate()}. ${MONATE[d.getUTCMonth()].slice(0,3)}.`); }).join('')}</div>
    <p class="leise">Verletzte erholen sich in jedem Fall: Der Sommer zählt für sie wie ${BALANCE.medizin.sommer} Spiele.</p>`;
}
function schrittSommerkader(v, x){
  const kader = spielerVon(S,v.id), endet = auslaufende(), weg = kader.filter(p=>p.ende || p.frei), kommt = freiZugaenge(S,v.id), alt18 = jugendAbschluss(S,v), f = terminFaellig(S), frei = pausenTage(S);
  const bleibt = kader.filter(p=>!endet.includes(p) && !weg.includes(p)), eng = Object.keys(BEDARF).filter(r=>bleibt.concat(kommt).filter(p=>p.pos===r).length<=BEDARF[r]).map(r=>POSITION[r]);
  const namen = (l, grund) => l.map(p=>`${pname(p)} (${p.pos}, ${sk(p.staerke)}${grund?`, ${grund(p)}`:''})`).join(', ');
  return `<div class="karte"><h3>Der Kader am 1. Juli</h3><p>${bleibt.length} Spieler bleiben sicher${kommt.length?`, ${kommt.length===1?'einer kommt':kommt.length+' kommen'} ablösefrei dazu`:''}. ${eng.length ? `Danach dünn besetzt: ${eng.join(', ')}.` : 'Danach fehlt nirgends jemand.'}</p>
      ${endet.length?`<p class="gelb"><b>Vertrag endet am 30. Juni:</b> ${namen(endet)}. Ohne Verlängerung sind sie weg.</p>`:''}
      ${weg.length?`<p><b>Gehen sicher:</b> ${namen(weg, p=>p.ende?'hört auf':'wechselt ablösefrei')}.</p>`:''}
      ${kommt.length?`<p><b>Kommen ablösefrei:</b> ${namen(kommt)}.</p>`:''}
      ${alt18.length?`<p><b>Zu alt für die U19:</b> ${namen(alt18)}. Sie brauchen jetzt einen Profivertrag, sonst verabschieden sie sich.</p>`:''}
      <p>Das Transferfenster ist offen, auch im Juli noch. In der Pause finden Gespräche sofort statt, auch wenn du den Zeitraffer unterwegs anhältst, ${frei>0 ? `noch ${frei===1?'eines ist':frei+' sind'} möglich` : 'mehr sind aber nicht drin'}.</p>
      <div class="reihe"><button class="knopf ${endet.length?'voll':''}" data-nav="vertraege">Verträge</button><button class="knopf" data-nav="markt">Kaufen</button><button class="knopf" data-nav="verkaufen">Verkaufen</button><button class="knopf" data-nav="leihen">Leihen</button><button class="knopf ${alt18.length?'voll':''}" data-nav="jugend">Jugend</button></div></div>
    <div class="karte"><h3>Euer Juni</h3><p>${ABSCHLUSS[x.fahrt].name}${BALANCE.sommer.fahrt[x.fahrt].kosten?` für ${tsdT(BALANCE.sommer.fahrt[x.fahrt].kosten)}`:''}. Trainingsauftakt am ${datumText(plusTage(naechsterStart(), -SOMMERURLAUB[x.urlaub].zurueck))}.</p></div>
    ${f ? `<p class="gelb">Vorher steht noch ein Gespräch an: ${esc(terminName(S, f))}.</p><button class="gross" data-nav="woche">Zum Gespräch</button>` : '<button class="gross" data-akt="sommerStart">Ab in den Sommer</button>'}`;
}
function sommerSeite(){
  if(!sommerOffen(S)) return buero();
  const P = pausenStand(S); if(P) return pausenSeite(P);
  if(S.sommer && S.sommer.saison===S.saison && S.sommer.log) return pausenBericht('juni', `Saison ${saisonText(S.saison)}`, 'Der Juni ist geschafft', S.sommer, (auslaufende().length ? '<button class="knopf" data-nav="vertraege" style="width:100%;margin-bottom:10px">Zu den Verträgen</button>' : '') + sommerWeiter('gross', `Weiter in die Saison ${saisonText(S.saison+1)}`));
  const v = vereinVon(S,S.eigen), x = sommerVon(S), n = SOMMERSCHRITT.length, i = begrenzt(x.schritt, 0, n-1);
  const seite = [()=>schrittAbschluss(v), ()=>schrittFahrt(x), ()=>schrittSommerurlaub(x), ()=>schrittSommerkader(v,x)][i]();
  return `<div class="tafel"><p class="leise mitte">Sommerpause, Teil 1 von 2: bis zum 30. Juni · ${esc(v.name)}</p><h2 class="mitte" style="margin:4px 0 12px">${SOMMERSCHRITT[i]}</h2>
      <div class="schritte" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${SOMMERSCHRITT.map((t,k)=>`<button data-sschritt="${k}" class="${k===i?'an':k<i?'vorbei':''}" ${k===i?'aria-current="step"':''} aria-label="${t}"><b>${k+1}</b><i>${k===n-1?'Kader':t}</i></button>`).join('')}</div></div>
    ${seite}
    <div class="planfuss">${i?`<button class="knopf" data-sschritt="${i-1}">‹ Zurück</button>`:'<button class="knopf" data-nav="buero">Später</button>'}${i<n-1?`<button class="knopf voll" data-sschritt="${i+1}">Weiter: ${SOMMERSCHRITT[i+1]} ›</button>`:''}</div>`;
}
// Wer zwischendurch verlängert oder einkauft, findet zurück
const sommerRueckweg = () => ansicht==='sommer' || ansicht==='buero' || S.live || !sommerOffen(S) || !(S.sommer && S.sommer.saison===S.saison && (S.sommer.schritt || S.sommer.lauf || S.sommer.log)) ? '' : '<button class="knopf voll" data-nav="sommer" style="width:100%;margin-bottom:12px">‹ Zurück zur Sommerpause</button>';
// Was im Juni war, steht im ersten Schritt der Saisonplanung
function sommerKarte(){
  const x = sommerVorher(S); if(!x || !x.log.length) return '';
  const start = datumVon(S,1);
  return `<div class="karte"><h3>Was seit dem letzten Spieltag war</h3>${x.log.map(l=>`<p><span class="leise">${datumText(plusTage(start, -l.tag))}</span><br>${l.art==='geschichte'?'':`<b>${esc(l.titel)}.</b> `}${l.texte.map(esc).join(' ')}</p>`).join('')}
    ${S.bericht && S.bericht.jugend ? '<button class="knopf" data-nav="bericht">Abgänge, Zugänge und Jugend</button>' : ''}</div>`;
}

// Einträge für den Kalender: [Datum, Art, Text]. Erst Teil 1 nach dem letzten Spieltag, dann die Vorbereitung auf die laufende Saison
function sommerTermine(){
  const l = [], ab = n => plusTage(datumVon(S,1), -n), x = S.sommer, u = sommerVorher(S), p = S.vorb && S.vorb.saison===S.saison ? S.vorb : null;
  if(u) l.push([ab(SOMMERURLAUB[u.urlaub].zurueck), 'termin', 'Trainingsauftakt nach dem Urlaub']);
  if(p){
    if(p.lager!=='heim') l.push([ab(vorbTage(S).lager), 'termin', LAGER[p.lager].name]);
    vorbTests(S).filter(t=>t.art!=='frei').forEach(t=> l.push([ab(t.tag), 'termin', `Testspiel: ${TESTGEGNER[t.art].name}`]));
    if(p.blitz) l.push([ab(BLITZTAG), 'termin', 'Blitzturnier']);
  }
  if(x && x.saison===S.saison){
    if(x.fahrt!=='keine') l.push([fahrtDatum(S), 'termin', ABSCHLUSS[x.fahrt].name]);
    l.push([plusTage(fahrtDatum(S), 5), 'termin', 'Urlaub beginnt'], [plusTage(naechsterStart(), -SOMMERURLAUB[x.urlaub].zurueck), 'termin', 'Trainingsauftakt nach dem Urlaub']);
  }
  return l;
}

function sommerKlick(d){
  if(!S || !sommerOffen(S)) return false;
  const halten = () => { speichern(); renderHalten(); return true; };
  const geplant = !pausenStand(S) && !sommerVon(S).log;
  if(d.sschritt!==undefined && geplant){ sommerVon(S).schritt = +d.sschritt; $('meldung').style.display = 'none'; speichern(); render(); window.scrollTo(0,0); return true; }
  if(d.sfahrt && geplant){ sommerVon(S).fahrt = d.sfahrt; return halten(); }
  if(d.surlaub && geplant){ sommerVon(S).urlaub = d.surlaub; return halten(); }
  if(d.akt!=='sommerWeiter' && !(d.akt==='sommerStart' && geplant)) return false;
  if(terminFaellig(S)){ zeige('woche'); melde('Hier steht noch ein Gespräch an.'); return true; }
  if(d.akt==='sommerStart') return pausenBeginnen('juni');
  $('meldung').style.display = 'none';
  if(mehrere(S) && !probe) zugBeenden(S); else neueSaison(S);
  speichern(); zeige(startOrt()); return true;
}
