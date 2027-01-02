// ================= Seite „Länderspiele“: Nationalmannschaften, Qualifikation, EM und WM, Rangliste. Das Amt des Nationaltrainers liegt beim Trainer (js/ui-nationaltrainer.js) =================
let nmTeil = '', nmNat = '', nmGruppe = -1; // '' zeigt, was gerade wichtig ist
const nmFlagge = k => { const c = nmLand(k)[1]; return !c ? '' : `<span class="flagge" aria-hidden="true">${c.length===3 ? '\u{1F3F4}'+[...({ENG:'gbeng', SCO:'gbsct', WAL:'gbwls'})[c]].map(x=>String.fromCodePoint(0xE0000+x.charCodeAt(0))).join('')+'\u{E007F}' : [...c].map(x=>String.fromCodePoint(0x1F1A5+x.charCodeAt(0))).join('')}</span>`; };
const nmLandTeil = k => `${nmFlagge(k)}${esc(nmName(k))}`;
const nmKnopf = k => `<button class="tknopf" data-nmland="${k}">${nmLandTeil(k)}</button>`;
const nmHier = () => nmNat || (S.nt && S.nt.land) || nmHeimat(S);
const nmTag_ = d => `${new Date(d).getUTCDate()}. ${MONATE[new Date(d).getUTCMonth()]}`;
const nmMeine = nat => spielerVon(S, S.eigen).filter(p=>!nat || p.nat===nat);
const nmZeile = (x, nat, datum) => `<tr class="${nat && (x[0]===nat || x[1]===nat) ? 'eigen' : ''}"><td>${esc(nmName(x[0]))} ${nmFlagge(x[0])}</td><td>${x[2]===undefined ? '–' : nmErg(x).replace(/ \((.*)\)/, '<small>$1</small>').replace(' n. V.', '<small>n. V.</small>')}</td><td>${nmFlagge(x[1])} ${esc(nmName(x[1]))}${datum ? ` <small class="leise">${datum}</small>` : ''}</td></tr>`;
const nmErgTafel = z => `<div class="karte" style="padding:6px 8px"><table class="erg">${z.join('')}</table></div>`;
function nmTabTeil(t, zone, nat, vor){ // vor: Tabelle einen Spieltag früher oder null, ohne Angabe entfällt die Spalte
  return `<table class="liga"><thead><tr>${vor===undefined ? '' : PBEW_KOPF}<th class="r">Pl.</th><th>Land</th><th class="r">Sp</th><th class="r weg">S</th><th class="r weg">U</th><th class="r weg">N</th><th class="r">Tore</th><th class="r">Pkt</th></tr></thead><tbody>${t.map((r,i)=>`<tr class="${r.id===nat?'eigen ':''}${zoneZeile(zone, i+1, t.length)}">${vor===undefined ? '' : platzBew(vor, r.id, i+1)}<td class="r platz">${i+1}</td><td>${nmKnopf(r.id)}</td><td class="r">${r.sp}</td><td class="r weg">${r.s}</td><td class="r weg">${r.u}</td><td class="r weg">${r.n}</td><td class="r">${r.tp}:${r.tm}</td><td class="r"><b>${r.pkt}</b></td></tr>`).join('')}</tbody></table>`;
}
// Nächstes Länderspiel eines Landes in der Qualifikation, sofern die Paarung schon feststeht
function nmNaechstes(nat){
  const N = S.nm, s = Math.floor(N.z/10), i = N.z%10; if(!N.q || i>7) return '';
  const gr = N.q.gr.find(g=>g.includes(nat)), r = s%2===0 ? i-2 : i+6; for(let j=Math.max(r,0); gr && j<10 && (s%2 ? j-6 : j+2)<8; j++){ const p = nmPaarungen(gr, j).find(x=>x.includes(nat)), tag = nmTag_(nmZeit(s, s%2 ? j-6 : j+2)); return `${p[0]===nat ? `gegen ${nmName(p[1])}` : nmIn(p[0])}, ${tag}`; }
  return `Testspiel, ${nmTag_(nmZeit(s,i))}`;
}
function nmLandSeite(){
  const N = S.nm, k = nmHier(), T = N.T && N.T.kader[k] && Array.isArray(N.T.kader[k]) ? N.T : null, K = T ? nmTurnierKader(S, k) : nmKader(S, k), gr = N.q && N.q.gr.find(g=>g.includes(k)), t = gr && nmTabelle(S, gr, N.q.sp), p = t && t.findIndex(r=>r.id===k)+1, next = nmNaechstes(k);
  const spiele = [...(N.q ? N.q.sp.filter(x=>x.includes(k)).map(x=>[x, 'Quali']) : []), ...N.sp.filter(x=>x[0]===k || x[1]===k).map(x=>[x, 'Test']), ...(N.T ? N.T.sp.filter(x=>x[0]===k || x[1]===k).map(x=>[x, NMTURNIER[N.T.art].kurz]) : [])].slice(-10).reverse();
  const verein = r => r.fremd!==undefined ? 'spielt anderswo im Ausland' : esc(vereinVon(S, r.v).name), titel = N.titel.filter(x=>x.s===k);
  const land = `<select id="nmLandWahl" aria-label="Land wählen">${NMLISTE.slice().sort((a,b)=>nmName(a).localeCompare(nmName(b),'de')).map(x=>`<option value="${x}" ${x===k?'selected':''}>${esc(nmName(x))}</option>`).join('')}</select>`;
  return `${land}<div class="tafel"><p class="leise mitte">${NMKONF[Object.keys(NMLAND).find(x=>NMLAND[x][k])]} · Weltrangliste Platz ${nmRang(S,k)}</p><p class="zahl mitte">${nmLandTeil(k)}</p>
    <p class="mitte">${N.T && N.T.kader[k] && N.T.saison>=S.saison-1 && !(N.q && N.q.saison===S.saison && N.q.sp.length) ? `${nmTurnierName(N.T)}: ${esc(nmWeg(N.T, k))}.` : N.dabei ? (N.dabei.includes(k) ? 'Für das Turnier im Sommer qualifiziert.' : 'Im Sommer nicht dabei.') : t ? `Qualifikation: Platz ${p} in Gruppe ${'ABCDEFGHI'[N.q.gr.indexOf(gr)]}, ${t[p-1].pkt} Punkte nach ${t[p-1].sp} Spielen.` : ''}${next ? ` Nächstes Spiel: ${esc(next)}.` : ''}</p>${titel.length ? `<p class="mitte">${titel.map(x=>`${NMTURNIER[x.art].name} ${x.j}`).join(', ')}</p>` : ''}</div>
  <h3>${T ? `Kader bei der ${nmTurnierName(T)}` : 'Wer zurzeit nominiert würde'}</h3><div class="karte liste">${K.slice().sort((a,b)=>a.g-b.g || b.st-a.st).map(r=>{ const [n,tor] = nmStand(S,r), mein = r.v===S.eigen;
    return `<div class="zeile nmz ${mein?'an':''}" ${mein ? `data-pid="${r.id}"` : ''}>${posTafel(r.pos)}<span><span class="name">${esc(r.vor)} ${esc(r.name)}</span><br><span class="info">${r.alt} J · ${verein(r)}</span></span><span class="st">${sk(r.st)}<small>${n} Sp${tor?`, ${tor} T`:''}</small></span></div>`; }).join('')}</div>
  <p class="leise">26 Spieler aus allen Ligen. ${T ? '' : 'Form zählt, Erfahrung auch, und jeder Nationaltrainer hat seine Lieblinge. Verletzte bleiben zu Hause. '}Sp sind Länderspiele, T Tore.</p>
  ${spiele.length ? `<h3>Zuletzt gespielt</h3>${nmErgTafel(spiele.map(([x,a])=>nmZeile(x, k, a)))}` : ''}<button class="knopf" data-nav="nationaltrainer" style="width:100%">${S.nt ? 'Dein Amt als Nationaltrainer' : 'Selbst Nationaltrainer werden'}</button>`;
}
const nmQualiZone = art => p => p===1 || art==='em' && p===2 ? 'auf' : p===2 || art==='em' && p===3 ? 'po' : 'ab';
function nmQualiSeite(){
  const q = S.nm.q, art = nmTurnierArt(q.saison+1), X = NMTURNIER[art], h = nmHier(), fertig = q.sp.length>=270, r = Math.floor(q.sp.length/27), T = nmQualiTabellen(S), eig = q.gr.findIndex(g=>g.includes(h));
  const folge = T.map((_,i)=>i).sort((a,b)=>(b===eig)-(a===eig) || a-b);
  return `<div class="tafel"><p class="leise mitte">Europa, neun Gruppen</p><p class="zahl mitte">Qualifikation ${X.kurz} ${q.saison+2}</p><p class="mitte">${fertig ? 'Abgeschlossen.' : r ? `${r} von 10 Spieltagen sind gespielt.` : 'Die Gruppen sind ausgelost, im Herbst geht es los.'} ${art==='em' ? 'Die ersten zwei jeder Gruppe und die sechs besten Dritten fahren zur EM.' : 'Die Gruppensieger und die sieben besten Zweiten fahren zur WM.'}</p></div>
  ${zoneLegende(nmQualiZone(art), 6, {auf:'qualifiziert', po:art==='em' ? 'die sechs besten Dritten' : 'die sieben besten Zweiten', ab:'nicht dabei'})}
  ${folge.map(i=>{ const letzte = q.sp.filter(x=>x[4]===r-1 && q.gr[i].includes(x[0])); return `<h3>Gruppe ${'ABCDEFGHI'[i]}</h3><div class="karte" style="padding:6px 8px">${nmTabTeil(T[i], nmQualiZone(art), h, r<2 ? null : nmTabelle(S, q.gr[i], q.sp.filter(x=>x[4]<r-1)))}${letzte.length ? `<details><summary>Ergebnisse vom ${r}. Spieltag</summary><table class="erg">${letzte.map(x=>nmZeile(x,h)).join('')}</table></details>` : ''}</div>`; }).join('')}
  ${S.nm.dabei ? `<div class="karte"><h3>Dabei bei der ${X.kurz}</h3><p>${S.nm.dabei.map(nmLandTeil).join(', ')}</p></div>` : art==='wm' ? '<p class="leise">Auf den anderen Kontinenten wird auch gespielt, hier kommen nur die Ergebnisse an: Im Herbst vor der WM stehen alle 48 Teilnehmer fest.</p>' : ''}`;
}
function nmTurnierSeite(){
  const T = S.nm.T, X = T && NMTURNIER[T.art], h = nmHier(), titel = S.nm.titel.slice().reverse(), frueher = l => l.length ? `<div class="karte"><h3>Frühere Turniere</h3>${l.map(x=>`<p>${NMTURNIER[x.art].kurz} ${x.j}: <b>${nmLandTeil(x.s)}</b>, Finale gegen ${esc(nmName(x.f))} ${esc(x.e)}${x.tor ? `. <span class="leise">Torschützenkönig ${esc(x.tor[1])}, ${x.tor[0]} Tore</span>` : ''}</p>`).join('')}</div>` : '';
  if(!T){ const s = S.saison%2 ? S.saison : S.saison+1; return `<div class="karte"><p>Das nächste Turnier ist die ${NMTURNIER[nmTurnierArt(s)].name} im Sommer ${s+1}.</p></div>${frueher(titel)}`; }
  const offen = !T.sieger && T.saison===S.saison && nmSommerTurnier(S), G = nmGruppenTab(S, T), eig = T.gr.findIndex(g=>g.includes(h)), folge = G.map((_,i)=>i).sort((a,b)=>(b===eig)-(a===eig) || a-b), meine = Array.isArray(Object.values(T.kader)[0]) ? nmMeine().filter(p=>(T.kader[p.nat]||[]).includes(p.id)) : [];
  const runden = T.ko.map((l,i)=>{ if(l.length<2) return ''; const z = []; for(let j=0;j<l.length;j+=2) z.push(T.sp.find(x=>x[4]===i+3 && x[0]===l[j] && x[1]===l[j+1]) || [l[j],l[j+1]]); return `<h3>${X.runden[i]}</h3>${nmErgTafel(z.map(x=>nmZeile(x,h)))}`; }).reverse().join('');
  const gruppen = `<h3>Gruppen</h3>${folge.map(i=>`<div class="karte" style="padding:6px 8px"><b>Gruppe ${'ABCDEFGHIJKL'[i]}</b>${nmTabTeil(G[i], p=>p<3 ? 'auf' : p===3 ? 'po' : 'ab', h)}${T.runde ? `<details><summary>Ergebnisse</summary><table class="erg">${T.sp.filter(x=>x[4]<3 && T.gr[i].includes(x[0])).map(x=>nmZeile(x,h)).join('')}</table></details>` : ''}</div>`).join('')}<p class="leise">Die ersten zwei und die ${X.dritte===4 ? 'vier' : 'acht'} besten Dritten kommen weiter.</p>`;
  const tore = Object.values(T.tore).sort((a,b)=>b[0]-a[0]).slice(0,8);
  return `${ntSpielKarte()}<div class="tafel"><p class="leise mitte">${X.name}</p><p class="zahl mitte">${T.sieger ? nmLandTeil(T.sieger) : nmTurnierName(T)}</p><p class="mitte">${T.sieger ? `${T.art==='em' ? 'Europameister' : 'Weltmeister'} ${T.jahr}. Im Finale gegen ${esc(nmName(S.nm.titel.at(-1).f))} ${esc(S.nm.titel.at(-1).e)}.` : `Als Nächstes: ${nmRundeName(T, T.runde)}.`}${T.kader[h] ? ` ${esc(nmName(h))}: ${esc(nmWeg(T,h))}.` : ''}</p>${offen && !(S.nm.offen||[]).length ? `<button class="gross" data-nmakt="runde">${T.runde<3 ? `${T.runde+1}. Gruppenspieltag spielen` : `${X.runden[T.runde-3]} spielen`}</button><button class="knopf" data-nmakt="ende" style="width:100%">Bis zum Finale durchspielen</button>` : ''}</div>
  ${meine.length ? `<div class="karte"><h3>Aus deinem Kader dabei</h3>${meine.map(p=>`<p>${pname(p)}, ${nmLandTeil(p.nat)}: ${esc(nmWeg(T,p.nat))}${T.tore[p.id] ? `, ${T.tore[p.id][0]===1 ? 'ein Tor' : T.tore[p.id][0]+' Tore'}` : ''}</p>`).join('')}</div>` : ''}
  ${runden}${gruppen}
  ${tore.length ? `<div class="karte"><h3>Torjäger</h3>${tore.map(([n,name,k])=>`<p><b>${n}</b> ${esc(name)} <span class="leise">${nmLandTeil(k)}</span></p>`).join('')}</div>` : ''}${frueher(titel.filter(x=>x.j!==T.jahr))}`;
}
function nmRangSeite(){
  const l = nmRangliste(S), h = nmHier();
  return `<div class="karte" style="padding:6px 8px"><table class="liga"><thead><tr><th class="r">Pl.</th><th>Land</th><th class="weg">Kontinent</th><th class="r">Punkte</th></tr></thead><tbody>${l.map((k,i)=>`<tr class="${k===h?'eigen':''}"><td class="r platz">${i+1}</td><td>${nmKnopf(k)}</td><td class="weg">${NMKONF[Object.keys(NMLAND).find(x=>NMLAND[x][k])]}</td><td class="r"><b>${S.nm.pkt[k].toLocaleString('de-DE')}</b></td></tr>`).join('')}</tbody></table></div><p class="leise">Siege gegen Stärkere bringen mehr Punkte, Pflichtspiele mehr als Testspiele.</p>`;
}
const NMTEILE = {land:['Team', ()=>nmLandSeite()], quali:['Quali', ()=>nmQualiSeite()], turnier:['EM, WM', ()=>nmTurnierSeite()], rang:['Rangliste', ()=>nmRangSeite()]};
function nationalSeite(){
  if(!nmAn(S)) return '<h2>Länderspiele</h2><div class="karte"><p>Die Nationalmannschaften sind abgeschaltet. Einschalten kannst du sie in den Optionen.</p></div>';
  nmVon(S); nmBis(S); const T = nmSommerTurnier(S), teil = nmTeil || (T ? 'turnier' : 'land');
  return `<h2>Länderspiele</h2><div class="reihe suchpos landwahl">${Object.entries(NMTEILE).map(([k,[n]])=>`<button class="knopf ${k===teil?'voll':''}" data-nmteil="${k}">${n}</button>`).join('')}</div>${NMTEILE[teil][1]()}`;
}
const nmProfil = p => { const l = nmAn(S) && S.nm && S.nm.ls[p.id]; return l && l[0] ? `<div><b>Nationalmannschaft</b>${esc(nmName(p.nat))}: ${l[0]===1 ? 'ein Länderspiel' : l[0]+' Länderspiele'}, ${l[1]===1 ? 'ein Tor' : l[1]+' Tore'}</div>` : ''; };
const nmAufgaben = () => { if(!nmAn(S)) return []; const T = nmSommerTurnier(S); return ntMein(S) || S.ntRuft && !S.nt ? ntAufgaben() : T && !T.sieger ? [[true, 'pokal', T.runde ? `${nmTurnierName(T)}: weiter mit ${T.runde<3 ? `dem ${nmRundeName(T, T.runde)}` : `dem ${nmRundeName(T, T.runde)}`}` : `Die ${nmTurnierName(T)} beginnt. Mitfiebern?`, 'data-nav="national"']] : []; };
const nmOption = () => `<div class="karte"><h3>Nationalmannschaften</h3><button class="knopf ${nmAn(S)?'voll':''}" data-nmakt="schalter">${nmAn(S)?'✓ Länderspiele, EM und WM':'Länderspiele, EM und WM einschalten'}</button><p class="leise">Ausgeschaltet verschwinden die Länderspiele unter „Liga“ und das Amt des Nationaltrainers, und in den Länderspielpausen reisen wieder einfach die Besten. Titel und Länderspiele bleiben gespeichert. Gilt für alle Mitspieler.</p></div>`;
function nationalKlick(d){
  if(ntKlick(d)) return true;
  if(d.nmteil){ nmTeil = d.nmteil; ansicht = 'national'; render(); window.scrollTo(0,0); return true; }
  if(d.nmland){ nmNat = d.nmland; nmTeil = 'land'; ansicht = 'national'; render(); window.scrollTo(0,0); return true; }
  if(d.nmakt==='schalter'){ if(S.nmAus) delete S.nmAus; else S.nmAus = 1; speichern(); renderHalten(); return true; }
  if(d.nmakt==='runde' || d.nmakt==='ende'){ const T = nmSommerTurnier(S); if(T && !T.sieger){ nmTeil = 'turnier'; do nmTurnierRunde(S, null, d.nmakt==='ende'); while(d.nmakt==='ende' && !T.sieger); speichern(); render(); window.scrollTo(0,0); } return true; }
  return false;
}
document.addEventListener('change', e=>{ if(e.target.id==='nmLandWahl'){ nmNat = e.target.value; renderHalten(); } });
