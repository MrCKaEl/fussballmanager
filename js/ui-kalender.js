// ================= Seite „Kalender“: heutiger Tag und nächstes Spiel, Woche, Monat, Spielplan. Die Termine sammelt termine() in js/ui.js =================
// Heute: in der Saison der Stand der Trainingswoche, am Pokalabend der Tag des Spiels, in den Pausen der Tag des Zeitraffers
function heuteDatum(T){
  const P = pausenStand(S); if(P) return pausenTag(P.art, P.L.tag);
  if(S.spieltag>SPIELTAGE){ // erst die letzten Pokalspiele, dann die Sommerpause
    const l = Object.keys(T).filter(k=>T[k].some(x=>x.typ==='spiel')).sort(), offen = l.find(k=>T[k].some(x=>x.offen));
    return offen ? tagVon(offen) : S.sommer && S.sommer.saison===S.saison && S.sommer.log ? new Date(Date.UTC(S.saison+1,5,30)) : plusTage(tagVon(l.at(-1)), 1);
  }
  if(winterOffen(S)) return plusTage(datumVon(S,WINTER), 1);
  if(planungOffen(S)) return new Date(Date.UTC(S.saison,6,1));
  return tagDatum(S, S.spieltag, amSpieltag(S) && !pokalDran(S) ? 5 : wochenStelle().i);
}
const langTag = d => `${['Sonntag',...WOCHENTAG][d.getUTCDay()]}, ${kurzTag(d)}`;
const tagVon = k => new Date(k+'T00:00:00Z'), montagVon = d => plusTage(d, -((d.getUTCDay()+6)%7));
// Am Sonntag ist die nächste Woche die aktuelle, der Sonntag selbst steht dann als erste Zeile darüber
const wocheVon = d => d.getUTCDay()===0 ? plusTage(d, 1) : montagVon(d);
const spielTag = (T, h) => Object.keys(T).filter(k=>k>=tagKey(h) && T[k].some(x=>x.offen)).sort()[0];
function kalHeute(){ kWoche = kMonat = 0; kTag = null; }
function kalSpringen(k){
  const d = tagVon(k), h = heuteDatum(termine());
  kWoche = Math.round((montagVon(d)-wocheVon(h))/WOCHE); kMonat = (d.getUTCFullYear()-h.getUTCFullYear())*12+d.getUTCMonth()-h.getUTCMonth(); kTag = k;
}
function kalenderSeite(){
  const T = termine(), heute = heuteDatum(T), hk = tagKey(heute), nk = spielTag(T, heute);
  const kopf = `<h2>Kalender ${saisonText(S.saison)}</h2><div class="reiter">${[['woche','Woche'],['monat','Monat'],['liste','Spielplan']].map(([k,tx])=>`<button class="knopf ${kTab===k?'voll':''}" data-ktab="${k}" style="flex:1">${tx}</button>`).join('')}</div>`;
  // zu: Das nächste Spiel liegt nicht in dem Ausschnitt, der gerade zu sehen ist
  const stand = zu => { const n = nk && Math.round((tagVon(nk)-heute)/TAG);
    return `<div class="karte kstand"><p><b>Heute ist ${langTag(heute)}</b></p>${nk ? `<p>Nächstes Spiel: <b>${n ? `${langTag(tagVon(nk))}, ${n===1 ? 'morgen' : `in ${n} Tagen`}` : 'heute'}</b><br>${T[nk].filter(x=>x.offen).map(x=>esc(x.text)).join('<br>')}</p>` : '<p>In dieser Saison steht kein Spiel mehr an.</p>'}${nk && zu ? `<button class="knopf" data-kspiel="${nk}">Zum nächsten Spiel</button>` : ''}</div>`; };
  const klasse = d => { const k = tagKey(d); return `${fensterAm(d)?'fen':''} ${k===hk?'heute':k<hk?'alt':''} ${k===nk?'naechst':''}`; };
  const liste = k => (T[k]||[]).map(x=>`<div class="ktermin ${x.typ} ${x.erg||''}">${esc(x.text)}</div>`).join('');
  if(kTab==='liste') return `${kopf}${stand()}${planSeite()}`;
  if(kTab==='woche'){
    const mo = plusTage(wocheVon(heute), kWoche*7), tage = [0,1,2,3,4,5,6].map(i=>plusTage(mo,i)); if(!kWoche && heute<mo) tage.unshift(heute);
    const zeile = d => { const k = tagKey(d), marke = (k===hk ? '<span class="kmerk jetzt">Heute</span> ' : '')+(k===nk ? '<span class="kmerk spiel">Nächstes Spiel</span>' : '');
      return `<div class="kwoche ${klasse(d)}" ${k===hk?'aria-current="date"':''}><div class="kdat"><b>${WTAGE[(d.getUTCDay()+6)%7]}</b><span>${d.getUTCDate()}.${d.getUTCMonth()+1}.</span></div><div>${marke}${liste(k) || '<div class="leise">frei</div>'}</div></div>`; };
    return `${kopf}${stand(!tage.some(d=>tagKey(d)===nk))}
    <div class="reihe wblatt"><button class="knopf" data-kw="-1">‹ Woche</button><b>${kurzTag(tage[0])} bis ${kurzTag(tage.at(-1))}</b><button class="knopf" data-kw="1">Woche ›</button></div>
    <div class="karte liste">${tage.map(zeile).join('')}</div>
    <div class="reihe"><button class="knopf" data-nav="training">Training planen</button>${kWoche ? '<button class="knopf voll" data-kw="0">Zurück zu heute</button>' : ''}</div>
    <p class="leise">Grün hinterlegt: Transferfenster offen.</p>`;
  }
  const m0 = new Date(Date.UTC(heute.getUTCFullYear(), heute.getUTCMonth()+kMonat, 1)), jahr = m0.getUTCFullYear(), mon = m0.getUTCMonth();
  const zellen = Array((m0.getUTCDay()+6)%7).fill('<div class="ktag leer"></div>');
  for(let d = m0; d.getUTCMonth()===mon; d = plusTage(d,1)){ const k = tagKey(d), ts = T[k]||[], sp = ts.find(x=>x.typ==='spiel');
    const marken = (sp?`<i class="kball ${sp.erg||''}">${sp.heim?'H':'A'}</i>`:'') + (ts.some(x=>x.typ==='training')?'<i class="kpunkt"></i>':'') + (ts.some(x=>x.typ==='termin'||x.typ==='fenster')?'<i class="kstern">★</i>':'');
    zellen.push(`<button class="ktag ${klasse(d)} ${kTag===k?'an':''}" data-ktag="${k}" ${k===hk?'aria-current="date"':''}><span>${d.getUTCDate()}</span>${k===hk?'<span class="kmarke">Heute</span>':''}${marken}</button>`); }
  return `${kopf}${stand(!nk || nk.slice(0,7)!==tagKey(m0).slice(0,7))}
  <div class="reihe" style="justify-content:space-between;align-items:center;margin-bottom:8px"><button class="knopf" data-km="-1" aria-label="Voriger Monat">‹</button><b style="font-size:20px">${MONATE[mon]} ${jahr}</b><button class="knopf" data-km="1" aria-label="Nächster Monat">›</button></div>
  <div class="kmonat">${WTAGE.map(w=>`<div class="kkopf">${w}</div>`).join('')}${zellen.join('')}</div>
  ${kMonat ? '<button class="knopf voll" data-km="0">Zurück zu heute</button>' : ''}
  <p class="leise">Dunkelgrün: heute. Goldener Rahmen: nächstes Spiel. H/A: Heim- oder Auswärtsspiel, nach dem Spiel grün, gelb oder rot. Punkt: Training. Stern: Termin. Hellgrün hinterlegt: Transferfenster. Tag antippen für Details.</p>
  ${kTag && T[kTag] ? `<div class="karte"><b>${langTag(tagVon(kTag))}</b>${liste(kTag)}</div>` : ''}`;
}
