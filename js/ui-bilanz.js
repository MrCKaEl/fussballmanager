// ================= Verein, Reiter „Finanzen“: Säulen je Spieltag, Ausschläge und Spieltag im Einzelnen =================
const BILANZSICHT = {alles:'Alles', laufend:'Tagesgeschäft', konto:'Kontostand'};
let bilanzSicht = 'alles', bilanzTag = null, buchOffen = false; // bilanzTag null: der letzte abgerechnete Spieltag
const tagName = t => t>SPIELTAGE ? 'Nach dem letzten Spieltag' : t ? `${t}. Spieltag` : 'Vorbereitung';
const plusEuro = x => (x>0?'+':'') + euro(x), farbe = x => x<0 ? 'minus' : 'plus';
const gegnerVon = x => x.heim ? x.spiel.g : x.spiel.h;
const spielZeile = x => x.spiel ? `${x.heim?'Heimspiel gegen':'Auswärts bei'} ${esc(vereinVon(S,gegnerVon(x)).name)}, ${x.heim?`${x.spiel.th}:${x.spiel.tg}`:`${x.spiel.tg}:${x.spiel.th}`}` : x.fertig ? '' : 'Noch nicht gespielt, bisher gebucht';
const wertVon = x => x[{alles:'summe', laufend:'laufend', konto:'konto'}[bilanzSicht]];
const gruendeVon = x => bilanzSicht==='laufend' ? x.gruende.filter(g=>!istEinmalig(g.k)) : x.gruende;

// Achse mit runden Schritten, höchstens vier Linien über die ganze Höhe
function achse(min, max){
  const roh = Math.max(max-min, 1e5)/4, z = Math.pow(10, Math.floor(Math.log10(roh))), s = [1,2,5,10].find(f=>f*z>=roh)*z;
  const von = Math.floor(min/s)*s, bis = Math.max(Math.ceil(max/s)*s, von+s), l = []; for(let w=von; w<=bis+s/2; w+=s) l.push(Math.round(w));
  return {von, bis, l};
}
function saeulen(tage, wahl){
  const w = tage.map(wertVon), a = achse(Math.min(0,...w), Math.max(0,...w)), hoch = x => (x-a.von)/(a.bis-a.von)*100, null_ = hoch(0);
  const ab = tage[0].t, bis = Math.max(tage[tage.length-1].t, ab+11), felder = []; for(let t=ab; t<=bis; t++) felder.push(tage.find(x=>x.t===t) || {t, leer:true});
  const saeule = x => { if(x.leer) return `<span class="bs"><small>${x.t%5===0 && x.t && x.t<=SPIELTAGE ? x.t : ''}</small></span>`;
    const y = wertVon(x), g = gruendeVon(x), h = Math.max(1, Math.abs(hoch(y)-null_));
    return `<button class="bs ${x.t===wahl?'an':''} ${x.fertig?'':'offen'}" data-btag="${x.t}" aria-pressed="${x.t===wahl}" aria-label="${tagName(x.t)}: ${euro(y)}${g.length?', auffällig':''}"><span class="bf">
      <i class="${y<0?'N':''}" style="height:${h}%;bottom:${y<0?null_-h:null_}%"></i>${g.length?`<b style="${y<0?`top:${100-null_+h}%`:`bottom:${null_+h}%`}">!</b>`:''}</span><small>${x.t===wahl || x.t%5===0 ? x.t || 'V' : ''}</small><em class="${x.heim?'heim':''}"></em></button>`; };
  return `<div class="bild"><div class="bachse" aria-hidden="true">${a.l.map(x=>`<span class="${x===0?'nullinie':''}" style="bottom:${hoch(x)}%"><small>${(x/1e6).toLocaleString('de-DE',{maximumFractionDigits:2}).replace('-','−')}</small></span>`).join('')}</div><div class="bsaeulen">${felder.map(saeule).join('')}</div></div>`;
}
// Ein Satz je Ausschlag: bei Einmaligem die größte Buchung, sonst der Vergleich
function grundText(x, g){
  if(!istEinmalig(g.k)) return `${g.k} ${euro(Math.abs(g.ist))} statt sonst ${euro(Math.abs(g.sonst))}`;
  const l = x.buchungen.filter(b=>postenVon(b)===g.k), top = l.slice().sort((a,c)=>Math.abs(c.betrag)-Math.abs(a.betrag))[0];
  return esc(top.text) + (l.length>1 ? ` und ${l.length-1} weitere ${l.length>2?'Buchungen':'Buchung'}` : '');
}
function ausschlaege(tage, wahl){
  const l = tage.map(x=>({x, g:gruendeVon(x)[0]})).filter(y=>y.g).sort((a,c)=>Math.abs(c.g.diff)-Math.abs(a.g.diff)).slice(0, BALANCE.bilanz.zeilen);
  if(!l.length) return '<p class="leise">Keine starken Ausschläge. Der Kassenwart schläft ruhig.</p>';
  return `<h3>Die stärksten Ausschläge</h3><div class="liste">${l.map(({x,g})=>`<button class="ausschlag ${x.t===wahl?'an':''}" data-btag="${x.t}"><span class="bpfeil ${farbe(g.diff)}" aria-hidden="true">${g.diff<0?'▼':'▲'}</span><span><b>${tagName(x.t)}</b><br><span class="leise">${grundText(x,g)}</span></span><b class="${farbe(g.diff)}">${plusEuro(g.diff)}</b></button>`).join('')}</div>`;
}
const postenSeite = (titel, z, max) => z.liste.length ? `<div><div class="reihe" style="justify-content:space-between"><b>${titel}</b><b class="${farbe(z.summe)}">${euro(z.summe)}</b></div>
  <div class="pbalken">${z.liste.map(([k,x])=>`<div><span>${esc(k)}</span><span>${euro(Math.abs(x))} <small class="leise">${Math.round(x/z.summe*100)} %</small></span><div class="balken ${x<0?'N':''}"><i style="width:${Math.max(1,Math.abs(x)/max*100)}%"></i></div></div>`).join('')}</div></div>` : '';
function postenBild(buchungen){
  const {ein, aus} = postenGeteilt(buchungen), max = Math.max(...[...ein.liste, ...aus.liste].map(x=>Math.abs(x[1])), 1);
  return `<div class="pzwei">${postenSeite('Einnahmen', ein, max)}${postenSeite('Ausgaben', aus, max)}</div>`;
}
function tagKarte(tage, x){
  const i = tage.indexOf(x), d = x.sonst ? x.laufend-x.sonst.mitte : 0, einmal = x.summe-x.laufend;
  const vergleich = x.sonst ? `Tagesgeschäft ${euro(x.laufend)}, ${Math.abs(d)<BALANCE.bilanz.gleich ? `wie bei den meisten ${x.heim?'Heimspielen':'Auswärtsspielen'}` : `das sind ${euro(Math.abs(d))} ${d>0?'besser':'schlechter'} als bei einem üblichen ${x.heim?'Heimspiel':'Auswärtsspiel'}`}.` : einmal && x.laufend ? `Tagesgeschäft ${euro(x.laufend)}.` : '';
  const knopf = (n, zeichen, text) => `<button class="knopf" ${n?`data-btag="${n.t}"`:'disabled'} aria-label="${text}">${zeichen}</button>`;
  return `<div class="karte" id="bilanzTag"><div class="reihe" style="justify-content:space-between;flex-wrap:nowrap">${knopf(tage[i-1],'‹','Vorheriger Spieltag')}<span class="mitte"><b style="font-size:20px">${tagName(x.t)}</b><br><span class="leise">${spielZeile(x)}</span></span>${knopf(tage[i+1],'›','Nächster Spieltag')}</div>
    <p class="zahl mitte ${farbe(x.summe)}">${plusEuro(x.summe)}</p>
    <p class="mitte">${vergleich}${einmal ? ` Einmaliges ${plusEuro(einmal)}.` : ''} Kontostand danach ${mio(x.konto)}.</p>
    ${x.gruende.map(g=>`<div class="grund"><span class="bpfeil ${farbe(g.diff)}" aria-hidden="true">${g.diff<0?'▼':'▲'}</span><span><b>${esc(g.k)}</b>: ${grundText(x,g)}</span><b class="${farbe(g.diff)}">${plusEuro(g.diff)}</b></div>`).join('')}
    ${postenBild(x.buchungen)}
    <details class="buchauf" ${buchOffen?'open':''}><summary>Alle Buchungen (${x.buchungen.length})</summary><table>${x.buchungen.map(b=>`<tr><td>${esc(b.text)}</td><td class="r ${farbe(b.betrag)}">${euro(b.betrag)}</td></tr>`).join('')}</table></details></div>`;
}
function bilanzTeil(){
  const {tage, schnitt} = spieltagBilanz(S); if(!tage.length) return '<p class="leise">Die Bilanz erscheint, sobald das erste Geld fließt.</p>';
  const x = tage.find(y=>y.t===bilanzTag) || tage.filter(y=>y.fertig).slice(-1)[0] || tage[tage.length-1];
  const was = {alles:'Was nach jedem Spieltag übrig blieb, in Mio. €.', laufend:'Ohne Transfers, Dauerkarten, Pokal, Bau und anderes Einmaliges, in Mio. €.', konto:'Geld auf dem Konto nach jedem Spieltag, in Mio. €.'}[bilanzSicht];
  const mittel = (n, s) => s.n ? `<div><span class="leise">${n}</span><b class="${farbe(s.laufend)}">${plusEuro(Math.round(s.laufend/1000)*1000)}</b></div>` : '';
  return `<div class="karte"><h3>Bilanz der Spieltage</h3>
    <div class="reiter bsicht">${Object.entries(BILANZSICHT).map(([k,t])=>`<button class="knopf ${k===bilanzSicht?'voll':''}" data-bsicht="${k}" aria-pressed="${k===bilanzSicht}">${t}</button>`).join('')}</div>
    <p class="leise">${was}</p>${saeulen(tage, x.t)}
    <p class="leise blegende"><span><em class="heim"></em> Heimspiel</span><span><b>!</b> starker Ausschlag</span><span>Säule antippen für Einzelheiten</span></p>
    ${bilanzSicht==='konto' || !(schnitt.heim.n || schnitt.gast.n) ? '' : `<div class="bschnitt">${mittel('Tagesgeschäft je Heimspiel', schnitt.heim)}${mittel('Tagesgeschäft je Auswärtsspiel', schnitt.gast)}</div>`}
    ${ausschlaege(tage, x.t)}</div>${tagKarte(tage, x)}
    <div class="karte"><h3>Die ganze Saison</h3>${postenBild(S.buchungen)}</div>`;
}
function bilanzKlick(d){
  if(d.bsicht){ bilanzSicht = d.bsicht; renderHalten(); return true; }
  if(d.btag!==undefined){ bilanzTag = +d.btag; renderHalten(); return true; }
  return false;
}
document.addEventListener('toggle', e=>{ if(e.target.classList.contains('buchauf')) buchOffen = e.target.open; }, true);
