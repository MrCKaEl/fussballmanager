// ================= Seite „Pokal“, Pokalspielbericht, Relegation und Elfmeterschießen =================
const anlass = () => { const sp = liveSpiel(S) || spielVon(S, S.eigen); return istPokal(sp) ? rundeText(S, sp) : `${S.spieltag}. Spieltag`; };
const ortText = sp => sp.neutral ? 'im Pokalstadion' : sp.h===S.eigen ? 'Heimspiel' : 'Auswärtsspiel';
// Welcher Bericht nach dem Abpfiff kommt: Pokal oder Liga
const berichtNach = () => (amSpieltag(S) ? pokalDran(S) : !!zuletztIn(S)) ? 'pokalspiel' : 'spieltag';
const pokalspielSeite = () => { const C = berichtNach()==='pokalspiel' && (amSpieltag(S) ? dranIn(S) : zuletztIn(S)); if(!C) return pokalSeite(); pokalSicht = istEuro(C.w) ? C.w : ''; return spieltagSeite(true); };
const relDatum = r => plusTage(datumVon(S,SPIELTAGE), 3+3*r);
const pokalDatum = r => { const t = S.pokal.termine[r]; return t<=SPIELTAGE ? plusTage(datumVon(S,t), -3) : S.rel ? relDatum(planVon(S.rel).length+1) : plusTage(datumVon(S,SPIELTAGE), 7); };
const ligaMarke = vid => { const v = vereinVon(S,vid); return v.liga ? ` <small class="leise">${esc(v.liga)}</small>` : ''; };
const ergKurz = sp => `${sp.th}:${sp.tg}${sp.elf ? `<small>${sp.elf[0]}:${sp.elf[1]} i. E.</small>` : sp.nv ? '<small>n. V.</small>' : ''}`;
// Rückspiel: Stand mit dem Hinspiel
const gesamtZeile = (sp, aus) => !sp.vor ? '' : `<p class="leise mitte">Hinspiel ${sp.vor[0]}:${sp.vor[1]}, zusammen ${sp.vor[0]+sp.th}:${sp.vor[1]+sp.tg}${aus && gesamt(sp)===0 && !sp.elf ? `. Weiter ist ${vname(pokalSieger(sp))}, der Besserplatzierte` : ''}</p>`;
const wbZeile = (sp, offen) => `<tr class="${spieltMit(sp, S.eigen)?'eigen':''}"><td>${vname(sp.h,1)}${mensch(sp.h)}${wp(sp.h)}${ligaMarke(sp.h)}</td><td>${offen(sp) ? '–' : ergKurz(sp)}</td><td>${wp(sp.g)}${vname(sp.g,1)}${mensch(sp.g)}${ligaMarke(sp.g)}</td></tr>`;
const wbOffen = C => sp => sp.th===null || (C.dran && amSpieltag(S) && sp.pk===C.runde);
const POKALTEXT = {
  GER:'64 Klubs: 1. und 2. Liga, zwölf aus der 3. Liga und 16 aus den Regionalligen. In der ersten Runde haben die Kleinen Heimrecht, danach hat es, wer Amateur ist.',
  ENG:'Die beiden ersten Ligen steigen erst in der 3. Runde ein. Halbfinale und Finale werden auf neutralem Platz gespielt.',
  ESP:'Der Kleinere hat Heimrecht. Die besten vier der Vorsaison steigen im Sechzehntelfinale ein, nur das Halbfinale hat Hin- und Rückspiel.',
  ITA:'44 Klubs, gesetzt nach der Vorsaison, der Stärkere hat Heimrecht. Die ersten acht steigen im Achtelfinale ein, nur das Halbfinale hat Hin- und Rückspiel.',
  FRA:'Die 2. Liga beginnt in der 7. Runde, die 1. Liga im Zweiunddreißigstelfinale. Bis zum Halbfinale folgt nach 90 Minuten sofort das Elfmeterschießen. Wer zwei Klassen tiefer spielt, hat Heimrecht.'};

// Siegprämie im Büro vor einem Pokal- oder Europaspiel
function praemieTeil(sp){
  if(!istPokal(sp) || sp.th!==null || amSpieltag(S)) return '';
  const st = praemieStufe(sp, S.eigen), frei = Math.max(0, freiesGeld(S)), w = Math.round(praemieWirkung(S, S.eigen, st)*1000)/10, g = praemieGewohnt(S, S.eigen), wort = sp.bein===2 || !sp.liga && sp.bein!==1 ? 'fürs Weiterkommen' : 'für einen Sieg';
  return `<label class="praemie"><b>Siegprämie</b><select data-siegpraemie="1">${PRAEMIENSTUFE.map((n,i)=>{ const x = praemieBetrag(S, S.eigen, i); return `<option value="${i}" ${i===st?'selected':''} ${i && x>frei?'disabled':''}>${n}${i ? `, ${tsdT(x)}` : ''}</option>`; }).join('')}</select>
    <small>${w ? `Angriff und Abwehr ${w>0?'+':'−'}${Math.abs(w).toLocaleString('de-DE')} %. ` : ''}${st ? `Gezahlt wird nur ${wort}.` : 'Eine Prämie macht die Elf bissiger.'}${g>=0.4 ? ' Die Mannschaft hat sich an Prämien gewöhnt, das dämpft die Wirkung.' : ''}</small></label>`;
}
function praemieWahl(t){
  if(!t.dataset.siegpraemie) return false;
  const sp = spielVon(S, S.eigen), st = +t.value; if(!istPokal(sp) || sp.th!==null || amSpieltag(S)) return true;
  if(st) sp.pr = {...sp.pr, [S.eigen]:st}; else if(sp.pr) delete sp.pr[S.eigen];
  speichern(); renderHalten(); return true;
}
function pokalSeite(){ return pokalWahl()+(S[pokalSicht] ? europaSeite(pokalSicht) : pokalTeil()); }
function pokalTeil(){
  const P = S.pokal, sieger = (S.pokalsieger||[]).slice().reverse();
  const tafel = sieger.length ? `<div class="karte"><h3>Pokalsieger</h3>${sieger.map(x=>`<p>${saisonText(x.saison)}${x.land ? `, ${LAND[x.land].name}` : ''}: <b>${esc(x.name)}</b></p>`).join('')}</div>` : '';
  if(!P || !P.termine) return `<h2>Pokal</h2><div class="karte"><p>Für diese Saison ist es zu spät, der Pokal beginnt mit der nächsten.</p></div>${tafel}`;
  const weg = pokalWeg(S, S.eigen), b = BALANCE.pokal, m = spielerMap(S), offen = wbOffen(P), plan = planVon(P);
  const runden = plan.map((R,r)=>{ const sp = pokalSpiele(S,r), d = pokalDatum(r), datum = `${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`;
    const kopf = `${R.n} <span class="leise">${datum}${R.bein===2 ? '' : `, Prämie ${mio(b.praemie[R.s])}`}</span>`;
    if(!sp.length) return `<p style="margin:0 0 10px">${kopf}</p>`;
    const meins = sp.find(x=>spieltMit(x, S.eigen)), inhalt = `<table class="erg">${sp.map(x=>wbZeile(x, offen)).join('')}</table>`;
    return sp.length<=16 && r>=P.runde-1 ? `<h3>${kopf}</h3><div class="karte" style="padding:6px 8px">${inhalt}</div>`
      : `${meins && r===P.runde ? `<h3>${kopf}</h3><div class="karte" style="padding:6px 8px"><table class="erg">${wbZeile(meins, offen)}</table></div>` : ''}<details class="karte"><summary><span>${meins && r===P.runde ? `Alle ${sp.length} Spiele` : kopf}</span></summary>${inhalt}</details>`; }).reverse().join('');
  const tore = {}; P.spiele.forEach(sp=>{ if(!offen(sp)) (sp.tore||[]).forEach(x=>{ tore[x[1]] = (tore[x[1]]||0)+1; }); });
  const jaeger = Object.entries(tore).filter(([id,n])=>m[id] && m[id].verein[0]==='v' && n>1).sort((x,y)=>y[1]-x[1]).slice(0,5);
  return `<h2>Pokal ${saisonText(P.saison)}</h2>
  <div class="tafel"><p class="leise mitte">${esc(vereinVon(S,S.eigen).name)}</p><p class="zahl mitte">${weg ? weg[0].toUpperCase()+weg.slice(1) : 'Nicht dabei'}</p>
    <p class="mitte">${P.sieger ? `Pokalsieger ist ${vname(P.sieger)}.` : P.f ? POKALTEXT[P.f] : '32 Klubs, ein Spiel, kein Rückspiel.'}</p>${losKnoepfe(P)}</div>
  ${runden}
  ${jaeger.length?`<div class="karte"><h3>Pokaltore aus unserer Liga</h3><table>${jaeger.map(([id,n])=>`<tr class="${m[id].verein===S.eigen?'eigen':''}"><td>${pname(m[id])}</td><td>${wp(m[id].verein)}${esc(vereinVon(S,m[id].verein).kurz)}</td><td class="r"><b>${n}</b></td></tr>`).join('')}</table></div>`:''}
  ${tafel}
  <p class="leise">Gespielt wird mittwochs, das Training fällt an diesem Tag aus. Die Zuschauereinnahmen teilen sich beide Vereine, der Sieger bekommt zusätzlich ${mio(b.siegpraemie)}. Gelbe Karten zählen nur im jeweiligen Spiel, Sperren nach Platzverweis gelten auch in der Liga.</p>`;
}
// Relegation und Playoffs unter der Tabelle, sobald sie beginnen
function relKarte(){
  const C = S.rel, E = S.relErg||{}, P = pyramide(ligaKey(S)), offen = C && wbOffen(C), teile = [];
  if(C && !C.sieger){ const plan = planVon(C); teile.push(plan.map((R,r)=>{ const sp = C.spiele.filter(x=>x.pk===r); return sp.length ? `<p><b>${R.n}</b></p><table class="erg">${sp.map(x=>wbZeile(x, offen)).join('')}</table>` : ''; }).join('')); }
  P.forEach((k,i)=>{ if(E[k] && E[k].txt.length) teile.push(`<p class="leise">${P[i+1] ? `Zwischen ${rangName(k)} und ${rangName(P[i+1])}` : rangName(k)}</p>${E[k].txt.map(t=>`<p>${esc(t)}.</p>`.replace('..','.')).join('')}`); });
  return teile.length ? `<div class="karte"><h3>Relegation und Playoffs</h3>${teile.join('')}</div>` : '';
}
// Termine für den Kalender: eigene Spiele, dazu die kommenden Runden, solange man noch dabei ist
function pokalTage(){
  const eigene = (C, datum) => C.spiele.filter(sp=>spieltMit(sp, S.eigen)).map(sp=>{ const heim = sp.h===S.eigen, gesp = sp.th!==null && liveSpiel(S)!==sp;
    return [datum(sp.pk), 'spiel', `${rundeText(S, sp)}: ${sp.neutral||heim?'gegen':'bei'} ${vereinVon(S, heim?sp.g:sp.h).name}${gesp?`, ${ergebnis(heim ? sp : {...sp, th:sp.tg, tg:sp.th, elf:sp.elf && [sp.elf[1], sp.elf[0]]})}`:''}`, {erg:gesp?ausgang(sp):'', heim}]; });
  const P = S.pokal, T = [...(S.rel ? eigene(S.rel, relDatum) : []), ...EUROS.filter(w=>S[w]).flatMap(w=>eigene(S[w], euroDatum(S[w])))]; if(!P || !P.termine) return T;
  const plan = planVon(P), letzte = P.spiele.filter(sp=>spieltMit(sp, S.eigen)).pop(); T.push(...eigene(P, pokalDatum));
  const ab = letzte ? (letzte.th===null || !P.sieger && letzte.pk===P.runde ? letzte.pk+1 : 99) : (P.spaeter||{})[S.eigen]>=P.runde ? P.spaeter[S.eigen] : 99;
  for(let r=ab;r<plan.length;r++) T.push([pokalDatum(r), 'termin', `Pokal, ${plan[r].n}`, {}]);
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
