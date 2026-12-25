// ================= Seite „Pokal“, Pokalspielbericht und Elfmeterschießen =================
const anlass = () => pokalDran(S) || istPokal(liveSpiel(S)) ? `Pokal, ${POKALRUNDE[S.pokal.runde]}` : `${S.spieltag}. Spieltag`;
const ortText = sp => sp.neutral ? 'im Pokalstadion' : sp.h===S.eigen ? 'Heimspiel' : 'Auswärtsspiel';
// Welcher Bericht nach dem Abpfiff kommt: Pokal oder Liga
const berichtNach = () => S.pokal && (amSpieltag(S) ? pokalDran(S) : S.pokal.zuletzt!==undefined) ? 'pokalspiel' : 'spieltag';
const pokalspielSeite = () => berichtNach()==='pokalspiel' ? spieltagSeite(true) : pokalSeite();
const pokalDatum = r => { const t = S.pokal.termine[r]; return t>SPIELTAGE ? plusTage(datumVon(S,SPIELTAGE), 7) : plusTage(datumVon(S,t), -3); };
const ligaMarke = vid => { const v = vereinVon(S,vid); return v.liga ? ` <small class="leise">${esc(v.liga)}</small>` : ''; };

function pokalSeite(){
  const P = S.pokal, sieger = (S.pokalsieger||[]).slice().reverse();
  const tafel = sieger.length ? `<div class="karte"><h3>Pokalsieger</h3>${sieger.map(x=>`<p>${saisonText(x.saison)}: <b>${esc(x.name)}</b></p>`).join('')}</div>` : '';
  if(!P || !P.termine) return `<h2>Pokal</h2><div class="karte"><p>Für diese Saison ist es zu spät, der Pokal beginnt mit der nächsten.</p></div>${tafel}`;
  const weg = pokalWeg(S, S.eigen), b = BALANCE.pokal, m = spielerMap(S), offen = sp => sp.th===null || (pokalDran(S) && amSpieltag(S) && sp.pk===P.runde);
  const zeile = sp => `<tr class="${sp.h===S.eigen||sp.g===S.eigen?'eigen':''}"><td>${vname(sp.h,1)}${mensch(sp.h)}${wp(sp.h)}${ligaMarke(sp.h)}</td><td>${offen(sp)?'–':`${sp.th}:${sp.tg}${sp.nv?`<small>${sp.elf?`${sp.elf[0]}:${sp.elf[1]} i. E.`:'n. V.'}</small>`:''}`}</td><td>${wp(sp.g)}${vname(sp.g,1)}${mensch(sp.g)}${ligaMarke(sp.g)}</td></tr>`;
  const runden = [4,3,2,1,0].map(r=>{ const sp = pokalSpiele(S,r), d = pokalDatum(r), datum = `${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`;
    const kopf = `${POKALRUNDE[r]} <span class="leise">${datum}, Prämie ${mio(b.praemie[r])}</span>`;
    if(!sp.length) return `<p style="margin:0 0 10px">${kopf}</p>`;
    const inhalt = `<table class="erg">${sp.map(zeile).join('')}</table>`;
    return r===P.runde || r===4 || r===P.runde-1 ? `<h3>${kopf}</h3><div class="karte" style="padding:6px 8px">${inhalt}</div>` : `<details class="karte"><summary>${kopf}</summary>${inhalt}</details>`; }).join('');
  const tore = {}; P.spiele.forEach(sp=>{ if(!offen(sp)) (sp.tore||[]).forEach(x=>{ tore[x[1]] = (tore[x[1]]||0)+1; }); });
  const jaeger = Object.entries(tore).filter(([id,n])=>m[id] && n>1).sort((x,y)=>y[1]-x[1]).slice(0,5);
  return `<h2>Pokal ${saisonText(P.saison)}</h2>
  <div class="tafel"><p class="leise mitte">${esc(vereinVon(S,S.eigen).name)}</p><p class="zahl mitte">${weg ? weg[0].toUpperCase()+weg.slice(1) : 'Noch nicht ausgelost'}</p>
    <p class="mitte">${P.sieger ? `Pokalsieger ist ${vname(P.sieger)}.` : `32 Klubs, ein Spiel, kein Rückspiel. Steht es nach 90 Minuten unentschieden, folgen Verlängerung und Elfmeterschießen.`}</p></div>
  ${runden}
  ${jaeger.length?`<div class="karte"><h3>Torjäger im Pokal</h3><table>${jaeger.map(([id,n])=>`<tr class="${m[id].verein===S.eigen?'eigen':''}"><td>${pname(m[id])}</td><td>${wp(m[id].verein)}${esc(vereinVon(S,m[id].verein).kurz)}</td><td class="r"><b>${n}</b></td></tr>`).join('')}</table></div>`:''}
  ${tafel}
  <p class="leise">Gespielt wird mittwochs, das Training fällt an diesem Tag aus. Klubs aus den unteren Ligen haben gegen Erstligisten immer Heimrecht. Die Zuschauereinnahmen teilen sich beide Vereine, der Sieger bekommt zusätzlich ${mio(b.siegpraemie)}. Gelbe Karten zählen nur im jeweiligen Spiel, Sperren nach Platzverweis gelten auch in der Liga.</p>`;
}
// Pokaltermine für den Kalender: eigene Spiele, dazu die kommenden Runden, solange man noch dabei ist
function pokalTage(){
  const P = S.pokal; if(!P || !P.termine) return [];
  const liste = P.spiele.filter(sp=>sp.h===S.eigen || sp.g===S.eigen), letzte = liste[liste.length-1];
  const T = liste.map(sp=>{ const heim = sp.h===S.eigen, gesp = sp.th!==null && liveSpiel(S)!==sp;
    return [pokalDatum(sp.pk), 'spiel', `Pokal, ${POKALRUNDE[sp.pk]}: ${sp.neutral||heim?'gegen':'bei'} ${vereinVon(S, heim?sp.g:sp.h).name}${gesp?`, ${ergebnis(sp)}`:''}`, {erg:gesp?ausgang(sp):'', heim}]; });
  if(letzte && letzte.th===null) for(let r=letzte.pk+1;r<5;r++) T.push([pokalDatum(r), 'termin', `Pokal, ${POKALRUNDE[r]}`, {}]);
  return T;
}

// ----- Elfmeterschießen -----
// Punktreihe je Mannschaft: grün getroffen, rot verschossen, leer noch offen
function elferPunkte(L){
  const t = [[],[]]; L.ticker.forEach(e=>{ if(e[1]==='elfmeter') t[e[2]].push(e[4]); });
  const reihe = s => Array.from({length:Math.max(5, t[0].length, t[1].length)}, (_,i)=>`<i class="${t[s][i]===undefined?'':t[s][i]?'drin':'weg'}"></i>`).join('');
  return `<div class="elferreihe" aria-hidden="true"><span>${reihe(0)}</span><span>${reihe(1)}</span></div>`;
}
function elferWahl(L, s, m){
  const e = L.es, tw = torwartVon(L, 1-s, m), dran = Math.floor((e.n + (s===e.erst ? 1 : 0))/2);
  const duell = duellLive(S) ? `<div class="reihe" style="margin-bottom:10px">${managerImSpiel(S,liveSpiel(S)).map(i=>`<button class="knopf ${i===S.aktiv?'voll':''}" data-coach="${i}" style="flex:1 1 130px">${esc(managerName(S,i))} wählt</button>`).join('')}</div>` : '';
  return `${duell}<h3>Deine Schützen</h3><p class="leise">${e.n ? 'Wer noch nicht geschossen hat, kann weiter umsortiert werden.' : 'Antippen rückt einen Spieler einen Platz nach vorn.'} Die Quote hängt von Stärke, Form, Frische, Nerven und Freistoßkönnen ab, im Tor steht ${tw ? pname(tw) : 'kein Torwart'}.</p>
  <div class="karte liste">${e.reihe[s].map((id,i)=>{ const p = m[id];
    return `<button class="zeile" data-elfer="${id}" ${i<=dran && e.n ? 'disabled' : ''}><b>${i+1}.</b><span>${spielerName(p)} <span class="info">${p.pos} · ${esc(p.charakter)}${sfStufe(p,'freistoss')?' · Freistoß '+'★'.repeat(sfStufe(p,'freistoss')):''}</span></span><span class="st">${Math.round(elferQuote(p,tw)*100)}<small>Prozent</small></span><span>▲</span></button>`; }).join('')}</div>`;
}
