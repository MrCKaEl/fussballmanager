// ================= Eigener Matchplan: Seite „Matchplan“, Zeile im Büro, Knöpfe im laufenden Spiel, Auswertung im Spielbericht =================
// Die Regeln stehen in js/eigenplan.js. Die Seite öffnet sich aus Taktik, Gegnerbericht und Büro.
const epStufe = (x, gut, mittel, schlecht) => x>=0.6 ? `<em class="S">✓ ${gut}</em>` : x>=0.42 ? `<em class="U">~ ${mittel}</em>` : `<em class="N">✗ ${schlecht}</em>`;
const epSitzt = g => g>=0.9 ? 'sitzt' : g>=0.55 ? 'sitzt halbwegs' : 'kaum eingeübt';
const epGegner = r => esc(kurzname(r.g, S.vereine));
const epName = x => x.a ? `${EPIDEE[x.a].name}${x.a==='star' && spielerMap(S)[x.wen] ? ` (${spielerMap(S)[x.wen].name})` : ''}` : '';
const epLageText = b => [b.f, b.aus!==undefined && AUSRICHTUNG[b.aus], b.sw && TAKTIK.sw[b.sw], b.pr!==undefined && PRESSWORT[b.pr], b.ei!==undefined && (+b.ei ? 'hoher Einsatz' : 'normaler Einsatz')].filter(Boolean).join(', ');
// Was mit einer Idee bisher herauskam
function epBisher(a){ const l = (S.akte||[]).filter(e=>e[7]===a), n = f => l.filter(f).length; return l.length ? `Zuletzt ${l.length}-mal gespielt: ${n(e=>e[6]>0)} S, ${n(e=>e[6]===0)} U, ${n(e=>e[6]<0)} N.` : ''; }

function epZeile(){ // im Büro beim nächsten Spiel
  const sp = naechstesSpiel(); if(!sp || amSpieltag(S)) return ''; const P = epPlan(S, S.eigen, sp);
  return `<button class="vvzeile" data-nav="matchplan"><span>Matchplan: <b>${P ? esc(epName(P)) : 'keiner'}</b></span><span>${P ? epSitzt(epGeuebt(S, S.eigen, P.a, epGeplant(S))) : 'festlegen'}</span></button>`;
}
function epKarte(r){ // auf der Taktikseite und beim Gegner
  if(!r) return ''; const P = epPlan(S, S.eigen, r.sp), T = taktikVon(vereinVon(S,S.eigen)), b = Object.keys(epB(S, S.eigen)).length;
  return `<div class="karte"><h3>Matchplan</h3><p>${P ? `<b>${esc(epName(P))}</b>, ${epSitzt(epGeuebt(S, S.eigen, P.a, epGeplant(S)))}.` : 'Für dieses Spiel gibt es noch keinen.'} ${b ? `Plan B für ${b===1 ? 'eine Lage' : b+' Lagen'} liegt bereit.` : ''}</p>
    ${P && !epGilt(P.a, tkVon(T), T.ausrichtung, P.wen) ? '<p class="minus">Deine Taktik passt nicht mehr zum Plan, so wirkt er nicht.</p>' : ''}<button class="knopf ${P?'':'voll'}" data-nav="matchplan">${P ? 'Matchplan ansehen' : 'Matchplan festlegen'}</button></div>`;
}

// Was der Scout über den Matchplan des Gegners weiß. Ob es stimmt oder ob es überhaupt einen gibt, zeigt erst das Spiel
function epGegnerText(r){
  const mp = r.plan.mp, st = stabVon(S).scout, wer = mp && mp.wen!==undefined && spielerMap(S)[mp.wen];
  if(!mp) return `<p class="leise">${st ? 'Dein Scout hat nichts über einen Matchplan des Gegners herausgefunden. Das heißt nicht, dass es keinen gibt.' : 'Ob der Gegner einen Matchplan hat, könnte nur ein Scout herausfinden.'}</p>`;
  const T = taktikVon(vereinVon(S,S.eigen)), g = epPasst(mp.a, epSeite(r.G.elf, r.G.rolle, r.tk, r.ausG), epSeite(r.W.elf, feldRollen(S, vereinVon(S,S.eigen)), tkVon(T), T.ausrichtung), mp.wen).geg, da = !wer || r.W.elf.includes(wer);
  return `<p><b>Der Scout hat ihren Matchplan gesehen:</b> Sie wollen ${EPGEGEN[mp.a][0]}${wer ? ` (${esc(wer.name)})` : ''}.</p><p>${!da ? `<b class="plus">✓ ${esc(wer.name)} spielt nicht, der Plan hat keine Wirkung.</b>` : g>=0.6 ? '<b class="minus">✗ Dafür seid ihr gerade anfällig.</b>' : g>=0.42 ? '<b class="gelb">~ Das könnte ihnen gelingen.</b>' : '<b class="plus">✓ Darauf seid ihr gut eingestellt.</b>'} ${da ? EPGEGEN[mp.a][1] : ''}</p>`;
}
const epGegnerKarte = r => r.mensch || S.mini ? '' : `<div class="karte"><h3>Matchplan des Gegners</h3>${epGegnerText(r)}</div>`;

function matchplanSeite(){
  const r = gegnerBericht(S), zurueck = '<div class="reihe" style="margin-bottom:8px"><button class="knopf" data-nav="taktik">‹ Zur Taktik</button></div><h2>Matchplan</h2>';
  if(!r || amSpieltag(S)) return `${zurueck}<p class="leise">Gerade ist kein Spiel angesetzt.</p>${epBKarte()}`;
  const P = epPlan(S, S.eigen, r.sp), T = taktikVon(vereinVon(S,S.eigen)), dazu = epGeplant(S), st = stabVon(S).scout, m = spielerMap(S);
  const ideen = Object.keys(EPIDEE).map(a=>{ const wen = a==='star' ? (P && P.a==='star' && P.wen || epStars(r)[0].id) : undefined; return {a, wen, v:epVorschau(S, r, a, wen, P && P.a===a ? dazu : 0), c:epChance(S, r, a, wen)}; });
  const tipp = st>=2 && !r.mensch ? ideen.slice().sort((x,y)=>(y.c[0]-y.c[2])-(x.c[0]-x.c[2]))[0].a : '';
  const kachel = ({a, wen, v, c})=>{ const an = P && P.a===a; return `<button class="epidee ${an?'an':''}" data-ep="${a}" aria-pressed="${!!an}"><b>${EPIDEE[a].name}${a===tipp ? '<i class="eptipp">Tipp vom Scout</i>' : ''}</b><span class="leise">${a==='star' ? `${esc(m[wen].vorname)} ${esc(m[wen].name)}, ${m[wen].pos}` : EPIDEE[a].text}</span>
      <span>${r.mensch ? '' : epStufe(v.geg, 'passt zum Gegner', 'beim Gegner offen', 'passt nicht zum Gegner')}${epStufe(v.wir, 'passt zu uns', 'geht mit unseren Leuten', 'nicht unsere Stärke')}</span>
      <small>${[r.mensch ? '' : v.gruende[0], v.gruende[1], epBisher(a)].filter(Boolean).map(esc).join(' ')}${v.x>=0.25 ? ' <em class="N">Der Gegner rechnet damit.</em>' : ''}</small><span class="epsieg">Sieg ${prozent(c[0])}</span></button>`; };
  const jetzt = r.prognose, gilt = P && epGilt(P.a, tkVon(T), T.ausrichtung, P.wen);
  return `${zurueck}<div class="karte"><p><b>Plan A gegen ${epGegner(r)}.</b> Eine Idee für dieses Spiel. ${r.mensch ? 'Was dein Mitspieler vorhat, weiß hier niemand.' : `Die Einschätzung beruht auf ${st ? `dem Bericht von ${STAB.scout.namen[st-1]}` : 'der üblichen Spielweise des Gegners'} und kann danebenliegen.`}</p>
    <p class="leise">Mit deiner jetzigen Taktik${P ? ' und diesem Plan' : ', ohne Plan'}: Sieg ${prozent(jetzt[0])}, Remis ${prozent(jetzt[1])}, Niederlage ${prozent(jetzt[2])}.</p></div>
  <div class="epliste">${ideen.map(kachel).join('')}</div>
  ${epGegnerKarte(r)}${P ? `<div class="karte"><h3>${esc(epName(P))}</h3>
    ${P.a==='star' ? `<select data-epwen="1" aria-label="Wer wird abgemeldet?" style="width:100%">${[...new Set([P.wen, ...epStars(r).map(p=>p.id)])].filter(id=>m[id]).map(id=>`<option value="${id}" ${id===P.wen?'selected':''}>${esc(m[id].vorname)} ${esc(m[id].name)} (${m[id].pos})</option>`).join('')}</select>` : ''}
    ${gilt ? `<p class="plus">Deine Taktik passt zum Plan.</p>` : `<p class="minus">Deine Taktik passt nicht mehr zum Plan, so wirkt er nicht.</p><button class="knopf voll" data-ep="stellen">Taktik wieder anpassen</button>`}
    <p><b>Einstudieren:</b> ${epUebenText(P, dazu)}</p>${epUebenKnopf(dazu)}
    <div class="reihe" style="margin-top:10px"><button class="knopf" data-ep="speichern" ${P.nr || (S.mplaene||[]).length>=epMax(S)?'disabled':''}>${P.nr ? '✓ Gespeichert' : 'Plan speichern'}</button><button class="knopf" data-ep="">Ohne Plan spielen</button></div></div>` : ''}
  ${epBKarte()}${epGespeichert()}
  <details class="karte"><summary>Wie ein Matchplan wirkt</summary><p>Am meisten zählt, ob die Idee zu dem passt, was der Gegner am Spieltag wirklich tut. Dazu kommt, ob deine Leute dafür gemacht sind und wie gut ihr geübt habt. Passt alles, hilft der Plan kräftig. Passt wenig, schadet er fast ebenso stark. Ohne Plan passiert weder das eine noch das andere.</p>
    <p>Für die Gegner gilt dasselbe. Manche Trainer kommen oft mit einem Plan, andere fast nie, und nicht jeder wählt klug. Greift ihr Plan nicht, werfen einige ihn im Spiel über den Haufen.</p>
    <p>Zwei Einheiten „Matchplan“ in der Woche reichen, eine bringt schon das meiste. Wer dieselbe Idee oft spielt, beherrscht sie besser, wird aber auch leichter ausgerechnet, vor allem von Taktikfüchsen und Datenmenschen.</p>
    <p>Plan B löst du im Spiel selbst aus. Kommt er in der passenden Lage, gibt das einmal für ${BALANCE.eigenplan.schubMinuten} Minuten einen kleinen Vorteil, ungeübt die Hälfte.</p></details>`;
}
function epUebenText(P, dazu){
  const n = (epWoche(S, S.eigen).mp||{})[P.a]||0, da = Math.round(n*10)/10, zahl = x => `${x.toLocaleString('de-DE')} ${x===1 ? 'Einheit' : 'Einheiten'}`;
  return `${da ? `${zahl(da)} geübt` : 'noch nicht geübt'}${dazu ? `, ${zahl(dazu)} geplant` : ''}. Zum Anpfiff: ${epSitzt(epGeuebt(S, S.eigen, P.a, dazu))}.`;
}
// Erster Tag, an dem nachmittags noch Platz ist
function epFreierPlatz(){
  if(wocheFertig(S) || pokalHalt(S)) return null; const plan = planJetzt(S), mehr = (trainingVon(S).mehr||[]), ab = wocheDa(S) ? S.woche.tage.length : 0, bis = pokalDran(S) ? 2 : 5;
  for(const i of [2,3,1,4,0]) if(i>=ab && i<bis && !ruhigerTag(plan[i]) && plan[i]!=='mplan' && !(mehr[i]||[]).includes('mplan')) for(const k of [0,1]) if(!(mehr[i]||[])[k]) return [i,k];
  return null;
}
function epUebenKnopf(dazu){
  const f = epFreierPlatz(); if(wocheFertig(S) || pokalHalt(S)) return '<p class="leise">Für dieses Spiel wird nicht mehr trainiert.</p>';
  return `<div class="reihe">${f && dazu<2 ? `<button class="knopf voll" data-ep="ueben">Einheit am ${TAGNAME[f[0]]}${f[1] ? 'abend' : 'nachmittag'} einplanen</button>` : ''}<button class="knopf" data-nav="training">Zum Wochenplan</button></div>`;
}
function epBKarte(){
  const B = (S.mplan && S.mplan.b)||{}, wahlen = {f:['Formation', Object.fromEntries(Object.keys(FORMATIONEN).map(f=>[f,f]))], aus:['Ausrichtung', AUSRICHTUNG], sw:['Spielweise', TAKTIK.sw], pr:['Pressing', TAKTIK.pr], ei:['Einsatz', TAKTIK.ei]};
  const sel = (k, f) => { const w = (B[k]||{})[f], [n, o] = wahlen[f], keys = f==='aus' || f==='pr' ? Object.keys(o).sort((x,y)=>x-y) : Object.keys(o); return `<select data-epb="${k}|${f}" aria-label="${EPLAGE[k]}: ${n}"><option value="">${n}: bleibt</option>${keys.map(x=>`<option value="${x}" ${String(w)===x?'selected':''}>${n}: ${o[x]}</option>`).join('')}</select>`; };
  return `<div class="karte"><h3>Plan B</h3><p class="leise">Umstellungen in der Tasche. Im Spiel genügt ein Tipp, von selbst passiert nichts. Sie bleiben stehen, bis du sie änderst.</p>
    ${epArten(S, S.eigen).map(k=>`<details class="epb" ${epBOffen===k?'open':''} data-epoffen="${k}"><summary><span><b>${EPLAGE[k]}:</b> ${epHatB(B[k]) ? epLageText(B[k]) : 'nichts vorbereitet'}</span></summary><div class="epwahl">${Object.keys(wahlen).map(f=>sel(k,f)).join('')}</div><div class="reihe"><button class="knopf" data-epvor="${k}">Vorschlag einsetzen</button>${epHatB(B[k]) ? `<button class="knopf" data-epleer="${k}">Leeren</button>` : ''}</div></details>`).join('')}</div>`;
}
let epBOffen = '';
function epGespeichert(){
  const l = S.mplaene||[]; if(!l.length) return '';
  return `<div class="karte"><h3>Gespeicherte Pläne</h3>${l.map(x=>`<div class="epplan"><span><b>${EPIDEE[x.a].name}</b><br><span class="leise">${x.f}, ${TAKTIK.sw[x.tk.sw]}, ${AUSRICHTUNG[x.tk.ausrichtung]}${Object.keys(x.b).length ? ', mit Plan B' : ''}<br>${x.bil.some(Boolean) ? `${x.bil[0]} S, ${x.bil[1]} U, ${x.bil[2]} N` : 'noch nicht gespielt'}</span></span><button class="knopf ${S.mplan && S.mplan.nr===x.id && epPlan(S, S.eigen, naechstesSpiel()) ? 'voll' : ''}" data-epnimm="${x.id}">Nehmen</button><button class="knopf" data-epweg="${x.id}" aria-label="Plan löschen">✕</button></div>`).join('')}<p class="leise">„Nehmen“ stellt Formation, Taktik, Plan A und Plan B ein. Höchstens ${epMax(S)} Pläne.</p></div>`;
}
function epKlick(d){
  if(d.epplan!==undefined){ epLiveKlick(d.epplan); return true; }
  if(d.epvor){ S.mplan = S.mplan||{}; (S.mplan.b = S.mplan.b||{})[d.epvor] = {...EPB_VORSCHLAG[d.epvor]}; epBOffen = d.epvor; speichern(); renderHalten(); return true; }
  if(d.epleer){ delete S.mplan.b[d.epleer]; epBOffen = d.epleer; speichern(); renderHalten(); return true; }
  if(d.epweg){ S.mplaene = S.mplaene.filter(x=>x.id!==+d.epweg); if(S.mplan && S.mplan.nr===+d.epweg) delete S.mplan.nr; speichern(); renderHalten(); melde('Plan gelöscht.'); return true; }
  if(d.epnimm){ const ok = epLaden(S, +d.epnimm, gegnerBericht(S)); speichern(); renderHalten(); melde(ok ? 'Plan übernommen, Formation und Taktik sind eingestellt.' : 'Diesen Plan gibt es nicht mehr.'); return true; }
  if(d.ep===undefined) return false;
  const P = S.mplan, T = taktikVon(vereinVon(S,S.eigen));
  if(d.ep==='speichern'){ epSpeichern(S); speichern(); renderHalten(); melde('Plan gespeichert. Ab jetzt zählt auch seine Bilanz.'); return true; }
  if(d.ep==='stellen'){ epEinstellen(T, P.a, P.wen, T.ausrichtung, x=>{ T.ausrichtung = x; }); speichern(); renderHalten(); return true; }
  if(d.ep==='ueben'){ const f = epFreierPlatz(); if(f) mehrSetzen(S, f[0], f[1], 'mplan'); speichern(); renderHalten(); melde('Steht im Wochenplan.'); return true; }
  const r = gegnerBericht(S), neu = P && epPlan(S, S.eigen, r.sp) && P.a===d.ep ? '' : d.ep; epWaehlen(S, neu, r); speichern(); renderHalten();
  const s = neu && EPIDEE[neu].soll; melde(!neu ? 'Ohne Matchplan. Deine Taktik bleibt, wie sie ist.' : s.sw || s.pr ? `Plan steht. Eingestellt: ${[s.sw && TAKTIK.sw[s.sw], s.pr!==undefined && PRESSWORT[s.pr]].filter(Boolean).join(', ')}.` : neu==='star' ? 'Plan steht, die Manndeckung ist eingestellt.' : 'Plan steht.'); return true;
}
function epWahl(t){
  if(t.dataset.epwen){ epWaehlen(S, 'star', gegnerBericht(S), t.value); speichern(); renderHalten(); return true; }
  if(t.dataset.epb){ const [k,f] = t.dataset.epb.split('|'); epBOffen = k; epBSetzen(S, k, f, t.value); speichern(); renderHalten(); return true; }
  return false;
}

// ----- Im laufenden Spiel -----
// Knöpfe unter der Uhr: während sie läuft nur, was zur Lage passt, in der Pause alles Vorbereitete
function epKnoepfe(){ return wgRede() + epPlanKnoepfe(); }
function epPlanKnoepfe(){
  const L = S.live.L, s = liveSeite_(S), e = L.ep && L.ep[s]; if(!e || L.es || L.min===0) return '';
  const lage = epLagen(liveSpiel(S), L, s), aktiv = e.weg.length ? e.weg.at(-1)[1] : '', k = Object.keys(e.b).filter(x=>(!uhr || lage.includes(x)) && x!==aktiv);
  const a = e.a && !epGilt(e.a, L.tk[s], L.aus[s], e.wen) && (!uhr || aktiv);
  return `${k.map(x=>`<button class="knopf ${lage.includes(x)?'voll':''}" data-epplan="${x}">Plan B: ${EPLAGE[x]}</button>`).join('')}${a ? '<button class="knopf" data-epplan="a">Zurück zu Plan A</button>' : ''}`;
}
let epStand = '';
const epHtml = () => `<div id="epLeiste" class="gelbleiste">${epStand = epKnoepfe()}</div>`;
function epZeigen(){ const e = $('epLeiste'), neu = epKnoepfe(); if(e && neu!==epStand) e.innerHTML = epStand = neu; }
function epLiveKlick(k){
  if(!S.live) return; const lief = !!uhr; if(lief) uhrStop();
  const ok = epAusloesen(S, k); wechselRaus = null; speichern(); if(lief) uhrStart(); else renderHalten();
  if(ok) melde(k==='a' ? 'Zurück zu Plan A.' : `Plan B läuft: ${epLageText(S.live.L.ep[liveSeite_(S)].b[k])}.`);
}
// Karte in der Spielpause: wie es um Plan A steht
function epLiveKarte(W){
  const L = S.live.L, s = liveSeite_(S), e = L.ep && L.ep[s], geg = epLiveGegner(L, 1-s); if(!e) return geg;
  const B = Object.keys(e.b), bText = B.length ? `<p class="leise">Plan B in der Tasche: ${B.map(k=>`${EPLAGE[k]} (${epLageText(e.b[k])})`).join(' · ')}.${L.min===0 ? ' Die Knöpfe dafür stehen nach dem Anpfiff unter der Uhr.' : ''}</p>` : '';
  if(!e.a) return `<div class="karte"><h3 style="margin-top:0">Dein Matchplan</h3>${bText}</div>${geg}`;
  const m = spielerMap(S), g = 1-s, seite = i => epSeite(L.elf[i].map(id=>m[id]).filter(Boolean), L.rolle[i], L.tk[i], L.aus[i]), ich = seite(s), er = seite(g), gilt = epLaeuft(L, s), v = epPasst(e.a, ich, er, e.wen), u = epUrteil(epWert(v, e.g, e.x)), gr = epGruende(e.a, ich, er, e.wen);
  return `<div class="karte"><h3 style="margin-top:0">Dein Matchplan: ${esc(epName(e))}</h3>
    ${gilt ? `<p class="${{auf:'plus', halb:'gelb', nicht:'minus'}[u]}" style="font-weight:600">${{auf:L.min ? 'Der Plan greift.' : 'Der Plan passt zu dem, was der Gegner vorhat.', halb:L.min ? 'Der Plan greift nur zum Teil.' : 'Der Plan passt nur zum Teil.', nicht:L.min ? 'Der Plan greift nicht. Zeit für etwas anderes?' : 'Der Plan passt nicht zu dem, was der Gegner vorhat. Noch kannst du umstellen.'}[u]}</p>` : '<p class="minus" style="font-weight:600">Ihr spielt gerade nicht nach Plan A.</p>'}
    <p>${esc(gr[0])} ${esc(gr[1])}</p>${e.x>=0.25 ? '<p class="minus">Ihr Trainer hat damit gerechnet.</p>' : ''}${bText}</div>${geg}`;
}
// Der Matchplan des Gegners wird sichtbar, sobald er im Ticker aufgefallen ist
function epLiveGegner(L, g){
  const e = L.ep && L.ep[g]; if(!e || !e.ki || !e.u) return ''; const an = epLaeuft(L, g) && e.jetzt!==undefined, u = an && epUrteil(e.jetzt);
  return `<div class="karte"><h3 style="margin-top:0">Ihr Matchplan</h3><p>Sie wollen ${EPGEGEN[e.a][0]}. ${!an ? '<b>Davon ist gerade nichts zu sehen.</b>' : {auf:`<b class="minus">Das gelingt ihnen.</b> ${EPGEGEN[e.a][1]}`, halb:'<b class="gelb">Das gelingt ihnen nur teilweise.</b>', nicht:'<b class="plus">Das gelingt ihnen nicht.</b>'}[u]}</p></div>`;
}

// ----- Auswertung im Spielbericht -----
function epBericht(sp){
  const geg = epBerichtGegner(sp), e = (sp.mp||{})[S.eigen]; if(!e) return geg ? `<div class="karte"><h3>Matchplan des Gegners</h3>${geg}</div>` : ''; const s = sp.h===S.eigen ? 0 : 1, zeile = (t, x, text) => `<tr><td>${t}</td><td>${x>=0.6 ? '<b class="plus">✓</b>' : x>=0.42 ? '<b class="U">~</b>' : '<b class="minus">✗</b>'} ${text}</td></tr>`;
  const aus = e.a && e.n ? epUrteil(e.w) : '', lief = !aus ? '' : `<p class="${{auf:'plus', halb:'gelb', nicht:'minus'}[aus]}" style="font-weight:600">${{auf:'Der Plan ist aufgegangen.', halb:'Der Plan ist nur zum Teil aufgegangen.', nicht:'Der Plan ist nicht aufgegangen.'}[aus]} ${aus==='auf' && ausgang(sp)==='N' ? 'Am Plan lag es nicht, am Ergebnis ändert das leider wenig.' : aus==='nicht' && ausgang(sp)==='S' ? 'Gewonnen habt ihr trotzdem. Der Zettel verschwindet unauffällig.' : EPSPRUCH[aus][(sp.t||sp.pk||0)%EPSPRUCH[aus].length]}</p>
    <table>${zeile('Gegner', e.geg, e.geg>=0.6 ? 'gab genau das her' : e.geg>=0.42 ? 'war weder anfällig noch gewappnet' : 'war dafür der falsche')}${zeile('Unsere Leute', e.wir, e.wir>=0.6 ? 'sind dafür gemacht' : e.wir>=0.42 ? 'kamen damit zurecht' : 'taten sich schwer damit')}${zeile('Einstudiert', e.g>=0.9 ? 1 : e.g>=0.55 ? 0.5 : 0, e.g>=0.9 ? 'saß' : e.g>=0.55 ? 'saß halbwegs' : 'kaum geübt')}${e.x>=0.1 ? zeile('Überraschung', 1-e.x*1.5, e.x>=0.4 ? 'keine, der Gegner kannte den Plan' : 'etwas weniger, der Gegner ahnte es') : ''}</table>${e.n<85 ? `<p class="leise">Gespielt habt ihr ihn ${Math.round(e.n)} Minuten.</p>` : ''}`;
  const weg = e.weg.map(([min, k, h, g], i)=>{ const bis = e.weg[i+1], th = bis ? bis[2] : sp.th, tg = bis ? bis[3] : sp.tg, t = s ? [tg-g, th-h] : [th-h, tg-g]; return `<p>${min}. Minute, ${k==='a' ? 'zurück zu Plan A' : `Plan B (${EPLAGE[k]})`}: danach ${t[0]}:${t[1]} Tore${bis ? ` bis zur ${bis[0]}. Minute` : ''}.</p>`; }).join('');
  return `<div class="karte"><h3>Matchplan${e.a ? `: ${esc(epName(e))}` : ''}</h3>${lief || (e.a ? '<p>Plan A kam nicht zum Einsatz, die Taktik passte nicht dazu.</p>' : '')}${weg}${geg}</div>`;
}
function epBerichtGegner(sp){
  const gid = sp.h===S.eigen ? sp.g : sp.h, e = (sp.mp||{})[gid]; if(!e || istMensch(S, gid) || !e.n) return ''; const u = epUrteil(e.w);
  return `<p><b>${esc(vereinVon(S, gid).kurz)}</b> wollte ${EPGEGEN[e.a][0]}. ${e.vorbei ? `Ab der ${e.vorbei}. Minute war davon keine Rede mehr.` : {auf:'<span class="minus">Das ist gelungen.</span>', halb:'Das gelang nur zum Teil.', nicht:'<span class="plus">Das ging schief.</span>'}[u]}</p>`;
}
document.addEventListener('toggle', e=>{ const k = e.target.dataset && e.target.dataset.epoffen; if(k && e.target.open) epBOffen = k; else if(k && epBOffen===k) epBOffen = ''; }, true);
