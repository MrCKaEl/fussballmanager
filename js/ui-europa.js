// ================= Internationale Wettbewerbe auf der Seite „Pokale“ =================
let pokalSicht = ''; // '' nationaler Pokal, sonst 'cl', 'el' oder 'ec'
const pokalWahl = () => !S.cl ? '' : `<div class="reihe suchpos landwahl">${[['','Pokal'], ...EUROS.map(w=>[w, EURO[w].name])].map(([w,n])=>`<button class="knopf ${pokalSicht===w?'voll':''}" data-pokalsicht="${w||'pokal'}">${n}${w && euroVon(S, S.eigen)===w ? ' ★' : ''}</button>`).join('')}</div>`;
const euroDatum = C => r => { const t = C.termine[r]; return t<=SPIELTAGE ? plusTage(datumVon(S,t), -3) : plusTage(pokalDatum(planVon(S.pokal).length-1), 7+7*EUROS.indexOf(C.w)); };
// Zusatz unter der Tabelle einer ersten Liga
const euroHinweis = liga => EUROPLATZ[liga] ? `Auch der Pokalsieger spielt in der ${EURO.el.name}. Steht er in der Liga schon so weit oben, rückt ein Platz nach. ` : '';
// Bereiche der Ligaphase
const euroZone = platz => platz<=8 ? 'auf' : platz<=24 ? 'po' : 'ab';
function europaSeite(w){
  const C = S[w], E = EURO[w], plan = planVon(C), offen = wbOffen(C), dabei = euroVon(S, S.eigen)===w, datum = euroDatum(C), tag = d => `${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`, b = BALANCE.europa[w];
  const tab = euroTabelle(S, C), vor = euroTabelleVor(S, C), land = id => id[0]==='v' ? '' : ` <small class="leise">${esc(landInfo(pokalKlub(S,id).land).name)}</small>`, letzte = plan.filter(R=>R.liga).length, meine = C.spiele.filter(sp=>spieltMit(sp, S.eigen)), tage = plan.findIndex(R=>R.liga);
  const runden = plan.map((R,r)=>[R,r]).filter(([R])=>!R.liga).map(([R,r])=>{ const sp = C.spiele.filter(x=>x.pk===r); if(!sp.length) return R.quali ? '' : `<p style="margin:0 0 10px">${R.n} <span class="leise">${tag(datum(r))}</span></p>`;
    const inhalt = `<table class="erg">${sp.map(x=>wbZeile(x, offen)).join('')}</table>`, kopf = `${R.n} <span class="leise">${tag(datum(r))}</span>`;
    return r>=C.runde-1 && !R.quali ? `<h3>${kopf}</h3><div class="karte" style="padding:6px 8px">${inhalt}</div>` : `<details class="karte"><summary><span>${kopf}</span></summary>${inhalt}</details>`; }).reverse().join('');
  const titel = (S.eurosieger||[]).filter(x=>x.w===w).reverse();
  return `<h2>${E.name} ${saisonText(C.saison)}</h2>
  <div class="tafel"><p class="leise mitte">${dabei ? esc(vereinVon(S,S.eigen).name) : 'Ohne euch'}</p><p class="zahl mitte">${dabei ? meine.length ? esc(euroWeg(S, S.eigen).replace(`${E.name}, `,'').replace(/^./, x=>x.toUpperCase())) : 'Dabei' : C.sieger ? vname(C.sieger) : plan[C.runde].n}</p>
    <p class="mitte">${C.sieger ? `Sieger ist ${vname(C.sieger)}.` : `36 Klubs, jeder hat in der Ligaphase ${letzte} Gegner. Die ersten acht stehen im Achtelfinale, die Plätze 9 bis 24 spielen eine Zwischenrunde.`}</p>${losKnoepfe(C)}</div>
  ${meine.length ? `<h3>Eure Spiele</h3><div class="karte" style="padding:6px 8px"><table class="erg">${meine.map(sp=>wbZeile(sp, offen)).join('')}</table></div>` : ''}
  ${C.folge && dabei && C.runde<tage+letzte-1 ? `<p class="leise">Danach: ${C.folge.slice(C.runde-tage+1).map((l,i)=>{ const p = l.map(x=>x.map(j=>C.liste[j])).find(x=>x.includes(S.eigen)); return p ? `${tag(datum(C.runde+1+i))} ${p[0]===S.eigen ? 'gegen' : 'bei'} ${vname(p[0]===S.eigen ? p[1] : p[0],1)}` : ''; }).filter(Boolean).join(', ')}.</p>` : ''}
  ${C.rang || C.sieger ? runden : ''}
  ${tab.length ? `<h3>Ligaphase</h3><div class="karte" style="padding:6px 8px"><table class="liga"><thead><tr>${PBEW_KOPF}<th class="r">Pl.</th><th>Verein</th><th class="r">Sp</th><th class="r weg">S</th><th class="r weg">U</th><th class="r weg">N</th><th class="r">Diff</th><th class="r">Pkt</th></tr></thead><tbody>
  ${tab.map((r,i)=>`<tr class="${r.id===S.eigen?'eigen ':''}${zoneZeile(euroZone, i+1, tab.length)}">${platzBew(vor, r.id, i+1)}<td class="r platz">${i+1}</td><td><span class="tknopf">${wp(r.id)}<span>${vname(r.id,1)}${mensch(r.id)}${land(r.id)}</span></span></td><td class="r">${r.sp}</td><td class="r weg">${r.s}</td><td class="r weg">${r.u}</td><td class="r weg">${r.n}</td><td class="r">${vz(r.tp-r.tm)}</td><td class="r"><b>${r.pkt}</b></td></tr>`).join('')}</tbody></table></div>${zoneLegende(euroZone, tab.length, {auf:'Achtelfinale', po:'Zwischenrunde', ab:'Ausgeschieden'})}`
    : '<p class="leise">Die Ligaphase wird nach der Qualifikation ausgelost.</p>'}
  ${C.rang || C.sieger ? '' : runden}
  ${titel.length ? `<div class="karte"><h3>Frühere Sieger</h3>${titel.map(x=>`<p>${saisonText(x.saison)}: <b>${esc(x.name)}</b> <span class="leise">${esc(landInfo(x.land).name)}</span></p>`).join('')}</div>` : ''}
  <p class="leise">Antrittsgeld ${mio(b.start)}, je Sieg ${mio(b.sieg)}, ab dem Achtelfinale ${b.runde.map(mio).join(', ')}, für den Titel noch einmal ${mio(b.titel)}. Die Zuschauereinnahmen behält der Gastgeber. Gespielt wird mittwochs, das Training fällt an diesem Tag aus.</p>`;
}
