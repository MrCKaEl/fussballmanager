// ================= Oberfläche des Nationaltrainers: Amt, freie Stellen, Nominierung und die Seiten rund um ein Länderspiel =================
const NTSEITEN = {elf:['Aufstellung', ()=>elfSeite()], taktik:['Taktik', ()=>taktikSeite()], deckung:['Deckung', ()=>deckungSeite()], anweisung:['Anweisungen', ()=>anweisungSeite()]};
let ntFrage = '', ntTeil = ''; // ntTeil 'wahl' zeigt die Nominierung
const nationaltrainerSeite = () => { if(!nmAn(S)) return nationalSeite(); nmVon(S); nmBis(S); return ntTeil==='wahl' ? ntWahlSeite() : ntAmtSeite(); };
const ntGegner = o => o.a===S.nt.land ? `gegen ${nmName(o.b)}` : nmIn(o.a);
const ntPaar = (o, sp) => `<div class="paar"><div>${nmFlagge(o.a)}<b>${esc(nmName(o.a))}</b></div><div class="zahl vs">${sp && sp.th!==null ? `${sp.th}:${sp.tg}` : 'gegen'}</div><div>${nmFlagge(o.b)}<b>${esc(nmName(o.b))}</b></div></div>`;
const ntAnlass = o => o.art==='q' ? `Qualifikation ${NMTURNIER[ntArt(S)].kurz}, ${o.r+1}. Spieltag` : o.art==='f' ? 'Testspiel' : `${nmTurnierName(S.nm.T)}, ${nmRundeName(S.nm.T, o.r)}`;
function ntSpielKarte(){
  const o = ntMein(S); if(!o) return (S.nm.offen||[]).length ? '<div class="karte"><p>Ein anderer Manager hat sein Länderspiel noch vor sich. Danach geht es weiter.</p></div>' : '';
  return `<div class="tafel"><p class="leise mitte">${esc(ntAnlass(o))}</p>${ntPaar(o)}<button class="gross" data-ntakt="spiel">Zum Länderspiel</button><button class="knopf" data-ntakt="co" style="width:100%">Der Co-Trainer macht das</button></div>`;
}
const ntChanceText = k => { const c = ntChance(S,k); return S.ntRuft===k ? 'will dich' : c===1 ? 'gute Aussichten' : c ? 'Außenseiterchance' : 'noch zu groß'; };
function ntAmtSeite(){
  const nt = S.nt, N = S.nm, ruf = Math.round(NTRUF(S,S.eigen));
  if(nt){ const [s,u,n] = nt.bil, art = ntArt(S), gr = N.q && N.q.gr.find(g=>g.includes(nt.land)), t = gr && nmTabelle(S, gr, N.q.sp), p = t && t.findIndex(r=>r.id===nt.land)+1, next = nmNaechstes(nt.land);
    return `${ntSpielKarte()}<div class="karte"><h3>${nmLandTeil(nt.land)}</h3><p><b>Auftrag:</b> ${esc(ntZielText(S, nt, art))}.${nt.warn ? ' <span class="minus">Noch ein Fehlschlag, und du bist den Posten los.</span>' : ''}</p>
      <p>Im Amt seit ${saisonText(nt.seit)}, ${s===1 ? 'ein Sieg' : s+' Siege'}, ${u} Remis, ${n===1 ? 'eine Niederlage' : n+' Niederlagen'}. Weltrangliste Platz ${nmRang(S, nt.land)}.${!N.dabei && t ? ` In der Qualifikation Platz ${p} nach ${t[p-1].sp} Spielen.` : ''}${next && !ntMein(S) ? ` Nächstes Spiel: ${esc(next)}.` : ''}</p>
      <div class="reihe"><button class="knopf voll" data-ntteil="wahl">Kader nominieren</button><button class="knopf" data-nmland="${nt.land}">Team und Ergebnisse</button></div></div>
    <div class="karte"><p class="leise">Länderspiele liegen in den Pausen der Liga, EM und WM im Sommer. Spielst du sie nicht selbst, übernimmt vor dem nächsten Vereinsspiel der Co-Trainer. Treffen zwei Manager aufeinander, rechnet das Spiel von allein.</p>
      ${ntFrage==='weg' ? '<p><b>Wirklich zurücktreten?</b></p><div class="reihe"><button class="knopf voll" data-ntakt="wegJa">Ja, ich höre auf</button><button class="knopf" data-ntakt="nein">Nein</button></div>' : '<button class="knopf" data-ntakt="weg">Zurücktreten</button>'}</div>`; }
  const l = ntFrei(S).slice().sort((a,b)=>(b===S.ntRuft)-(a===S.ntRuft) || ntRufFuer(S,b)-ntRufFuer(S,a)), zu = S.ntNein===N.z;
  return `<div class="tafel"><p class="leise mitte">Dein Ruf</p><p class="zahl mitte">${ruf}<small style="font-size:20px"> von 100</small></p><p class="mitte">Als Nationaltrainer behältst du deinen Verein. Je besser dein Ruf, desto größer das Land.</p></div>
  <h3>Freie Stellen</h3><div class="karte liste">${l.map(k=>{ const c = ntChance(S,k); return `<button class="zeile" data-ntjob="${k}" ${!c || zu ? 'disabled' : ''} style="grid-template-columns:auto minmax(0,1fr) auto">${nmFlagge(k)}<span><b>${esc(nmName(k))}</b><br><span class="info">Weltrangliste Platz ${nmRang(S,k)} · gesucht wird ein Ruf um ${ntRufFuer(S,k)}</span></span><span class="info ${c===1?'plus':c?'':'minus'}">${ntFrage===k ? '<b>Wirklich?</b>' : ntChanceText(k)}</span></button>`; }).join('')}</div>
  <p class="leise">${zu ? 'Nach einer Absage oder einem Abschied geht es erst nach der nächsten Länderspielpause weiter. ' : ''}Nach jeder Länderspielpause werden Stellen besetzt und neue frei, vor allem nach verpassten Turnieren.</p>`;
}
// Nominierung: 26 Spieler, mindestens zwei Torhüter
function ntWahlListe(){ const k = S.nt.land, K = new Set(ntKaderHier().map(r=>r.id)); return {K, l:(nmPool(S)[k]||[]).filter(r=>!r.weg).concat(nmFremd(S,k)).sort((a,b)=>b.st-a.st)}; }
const ntKaderHier = () => { const k = S.nt.land; if(ntFest()) return nmTurnierKader(S,k); const K = nmKader(S,k); return S.nt.kader ? K.filter(r=>S.nt.kader.includes(r.id)) : K; }; // selbst gestrichene Plätze bleiben sichtbar leer
const ntTurnierJetzt = () => { const T = S.nm.T; return T && T.saison===S.saison && !T.sieger && Array.isArray(T.kader[S.nt.land]); };
const ntFest = () => ntTurnierJetzt() && (S.nm.T.runde>0 || (S.nm.offen||[]).length>0);
function ntWahlSeite(){
  if(!S.nt) return ntAmtSeite(); const {K, l} = ntWahlListe(), fest = ntFest();
  return `<div class="leiste"><div class="karte"><div class="reihe" style="justify-content:space-between"><b class="zahl" style="font-size:26px">${K.size}/26</b><span class="leise">${nmLandTeil(S.nt.land)}</span></div>${fest ? '<p class="leise">Der Kader ist für das Turnier gemeldet und steht fest.</p>' : '<div class="reihe" style="margin-top:6px"><button class="knopf" data-ntakt="auto">Vorschlag des Co-Trainers</button><button class="knopf voll" data-nav="nationaltrainer">Fertig</button></div>'}</div></div>
  <p class="leise">Antippen nimmt jemanden auf oder streicht ihn. Plätze, die du frei lässt, und Verletzte füllt der Co-Trainer auf.</p>
  ${NMPLATZ.map(([pos,n])=>{ const r = l.filter(x=>pos.includes(x.pos)), zeigen = r.filter((x,i)=>i<n*2+2 || K.has(x.id)); return `<h3>${POSITION[pos[0]]} <span class="leise">${r.filter(x=>K.has(x.id)).length} nominiert</span></h3><div class="karte liste">${zeigen.map(x=>{ const [s,t] = nmStand(S,x);
    return `<button class="zeile nmz ${K.has(x.id)?'an':''}" data-ntwahl="${x.id}" ${fest?'disabled':''} aria-pressed="${K.has(x.id)}">${posTafel(x.pos)}<span><span class="name">${esc(x.vor)} ${esc(x.name)}</span><br><span class="info">${x.alt} J · ${x.v ? esc(vereinVon(S,x.v).name)+(x.form ? ` · Form ${vz(x.form)}` : '') : 'anderswo im Ausland'} · ${s} Sp${t?`, ${t} T`:''}</span></span><span class="st">${sk(x.st)}<small>${K.has(x.id)?'dabei':''}</small></span></button>`; }).join('')}</div>`; }).join('')}`;
}
function ntWaehlen(id){
  const K = ntKaderHier().map(r=>r.id), da = K.includes(id), {l} = ntWahlListe(), tw = K.filter(x=>x!==id && (l.find(r=>r.id===x)||{}).pos==='TW').length;
  if(!da && K.length>=26){ melde('26 sind nominiert. Erst jemanden streichen.'); return; }
  if(da && (l.find(r=>r.id===id)||{}).pos==='TW' && tw<2){ melde('Zwei Torhüter müssen mit.'); return; }
  ntKaderSetzen(da ? K.filter(x=>x!==id) : [...K, id]);
}
function ntKaderSetzen(ids){
  S.nt.kader = ids; nmMerk = {}; if(ntTurnierJetzt() && !ntFest()) S.nm.T.kader[S.nt.land] = nmKader(S,S.nt.land).map(r=>r.id); speichern(); renderHalten();
}
// ----- Im Länderspiel: S ist der kleine Spielstand -----
function ntMiniSeite(){
  const main = $('inhalt'), M = S.mini; $('nav').hidden = true;
  if(S.nachspiel){ main.innerHTML = spieltagSeite(true); return; }
  const seite = NTSEITEN[ansicht] ? ansicht : 'elf', o = M.o; ansicht = seite;
  main.innerHTML = `<div class="haupt">${Object.entries(NTSEITEN).filter(([k])=>k!=='anweisung' || seite===k).map(([k,[n]])=>`<button data-nav="${k}" class="${k===seite?'an':''}">${n}</button>`).join('')}</div>
    <div class="tafel"><p class="leise mitte">${esc(rundeText(S, S.pokal.spiele[0]))}</p>${ntPaar(o)}<button class="gross" data-ntakt="anpfiff">Anpfiff</button><button class="knopf" data-ntakt="spaeter" style="width:100%">Noch nicht, zurück ins Büro</button></div>${NTSEITEN[seite][1]()}`;
}
function ntProfil(p){ return `<div class="detail"><div><b>Position</b>${posText(p)}</div><div><b>Verein</b>${esc(p.klub || 'anderswo im Ausland')}</div><div><b>Alter</b>${p.alter} Jahre</div><div><b>Charakter</b>${esc(p.charakter)}: ${esc(CHARAKTER[p.charakter][2])}</div><div><b>Starker Fuß</b>${p.fuss}</div>
  <div><b>Stärke</b>${sk1(p.staerke)}, heute ${sk1(heute(p))}</div><div><b>Form, Moral, Frische</b>${vz(p.form)}, ${MORAL[p.moral]}, ${Math.round(p.frische)}</div><div><b>Fähigkeiten</b>${sfText(p)||'keine'}</div></div>`; }
function ntKlick(d){
  const neu = a => { ansicht = a; speichern(); render(); window.scrollTo(0,0); };
  if(d.nav==='nationaltrainer') ntTeil = ''; // weiter mit dem gewöhnlichen Seitenwechsel
  if(d.ntteil){ ntTeil = d.ntteil; render(); window.scrollTo(0,0); return true; }
  if(d.ntwahl){ ntWaehlen(d.ntwahl); return true; }
  if(d.ntjob){ if(ntFrage!==d.ntjob){ ntFrage = d.ntjob; renderHalten(); } else { ntFrage = ''; const r = ntBewerben(S, d.ntjob); speichern(); render(); window.scrollTo(0,0); melde(r); } return true; }
  if(d.akt==='weitergeben' && S.mini){ S = ntZurueck(S); if(S.nm.T && S.nm.T.saison===S.saison && !S.nm.T.sieger){ nmTeil = 'turnier'; neu('national'); } else { ntTeil = ''; neu('nationaltrainer'); } return true; }
  switch(d.ntakt){
    case 'weg': ntFrage = 'weg'; renderHalten(); return true;
    case 'nein': ntFrage = ''; renderHalten(); return true;
    case 'wegJa': ntFrage = ''; if((S.nm.offen||[]).length) ntRechnen(S); if(S.nt) ntWeg(S, S.aktiv, `Du bist als Nationaltrainer ${nmVonwo(S.nt.land)} zurückgetreten. Der Verband bedauert es schriftlich.`); speichern(); render(); return true;
    case 'auto': ntKaderSetzen(null); return true;
    case 'co': { const o = ntMein(S); if(o){ const [x, zus] = nmSpiel(S, o.a, o.b, o.art, ntKader(S,o.a,o.art), ntKader(S,o.b,o.art)); ntEintragen(S, o, x, zus); nmBis(S); speichern(); render(); melde(`${nmName(x[0])} gegen ${nmName(x[1])} ${nmErg([...x, 0, zus])}`); } return true; }
    case 'spiel': { const o = ntMein(S); if(o){ S = ntSpiel(S, o); neu('elf'); } return true; }
    case 'spaeter': ntMerken(S, S.eltern); S.eltern.gespeichert = S.gespeichert; S = S.eltern; ntTeil = ''; neu('nationaltrainer'); return true;
    case 'anpfiff': if(ntAnpfiff(S)) melde('Die Aufstellung war unvollständig, die beste Elf in deiner Formation spielt.'); neu('live'); return true;
  }
  return false;
}
const ntAufgaben = () => { const o = ntMein(S); return [...(o ? [[true, 'pokal', `Länderspiel: ${esc(nmName(o.a))} gegen ${esc(nmName(o.b))}`, 'data-nav="nationaltrainer"']] : []), ...(S.ntRuft && !S.nt ? [[true, 'vorstand', `${esc(nmName(S.ntRuft))} sucht dich als Nationaltrainer`, 'data-nav="nationaltrainer"']] : [])]; };
