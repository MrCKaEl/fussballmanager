// ================= Gegnerische Trainer: Name, Charakter, Lieblingstaktik und Gedächtnis, ohne Oberfläche =================
// v.trainer = {i: Kennung, vorname, name, nat, alter, c: Charakter, seit:[Saison, Spieltag]} bei allen Computervereinen, seine Lieblingstaktik ist v.stil.
// S.trainerfrei: entlassene Trainer, die woanders wieder auftauchen und dabei nichts vergessen.
// S.akte gehört dem Manager: je Spiel [Saison, Spieltag, Kennung des Trainers, Spielweise, Pressing, Ausrichtung, Tordifferenz, Idee des eigenen Matchplans]. Es zählt, was am längsten gespielt wurde.
// Der Weg: musterFuer liest aus der Akte, womit ein Trainer rechnet, matchplan (js/engine.js) macht daraus manchmal einen Gegenplan, trainerReagiert stellt im Spiel um. Werte in BALANCE.gegentrainer.
const TRAINERTYP = {
 fuchs:    {name:'Taktikfuchs', text:'Merkt sich viel und stellt auch während des Spiels gern um. Wer sich wiederholt, hilft ihm.'},
 daten:    {name:'Datenmensch', text:'Kennt deine letzten Spiele besser als du und bereitet sich gründlich vor. Läuft es anders als berechnet, braucht er lange.'},
 stur:     {name:'Alte Schule', text:'Spielt sein System, seit es Schnürsenkel gibt. Was der Gegner macht, ist dessen Problem.'},
 zocker:   {name:'Zocker', text:'Überrascht gern, manchmal auch die eigene Mannschaft. Vorhersagen lohnen sich bei ihm selten.'},
 maurer:   {name:'Mauermeister', text:'Hinten soll nichts passieren, vorn darf. Ein 0:0 hängt bei ihm gerahmt im Büro.'},
 motivator:{name:'Motivator', text:'Mit Taktiktafeln hat er es nicht so. Liegt seine Elf zur Halbzeit nicht vorn, wird es in der Kabine laut, und das wirkt.'}};
const TRAINERSPRUCH = { // nach dem Spiel, {T} ist der Trainer, {W} die Spielweise
 passt:['{T} nach dem Spiel: „{W}? Hatten wir am Mittwoch. Und am Donnerstag.“','{T} zeigt der Presse seinen Zettel vom Montag. Darauf steht: „{W}“, zweimal unterstrichen.','{T}: „Wir haben uns auf {W} eingestellt. Man muss ja kein Hellseher sein.“','{T} bedankt sich nach dem Spiel bei dir für die Planbarkeit.','{T} hatte {W} erwartet und bekommen. Er wirkt fast ein wenig enttäuscht.'],
 falsch:['{T} nach dem Spiel: „Wir waren auf alles vorbereitet. Nur nicht darauf.“','{T} hatte die ganze Woche {W} trainieren lassen. Er möchte darüber heute nicht sprechen.','{T} faltet seinen Matchplan zusammen. Es wird ein kleiner Flieger, er fliegt nicht weit.','{T}: „Im Training hat unsere B-Elf ganz anders gespielt.“ Gemeint ist: anders als ihr.']};
const WEISE = {konter:'Konter', kurzpass:'Kurzpassspiel', fluegel:'Flügelspiel', normal:'ausgewogenes Spiel'};

const PRESSWORT = {'-1':'tief stehen', 0:'normales Pressing', 1:'hohes Pressing'};

const trainerSaat = text => { let x = 2166136261; for(const z of text) x = Math.imul(x^z.charCodeAt(0), 16777619); return () => { x = x + 0x6D2B79F5 | 0; let t = Math.imul(x^(x>>>15), 1|x); t = t + Math.imul(t^(t>>>7), 61|t) ^ t; return ((t^(t>>>14))>>>0)/4294967296; }; };
const trainerName = t => `${t.vorname} ${t.name}`;
// Fester Zufall aus Verein und Zeitpunkt: Auch ohne Speichern steht beim nächsten Mal derselbe Mann an der Linie
function trainerNeu(S, v){
  const kennung = `${v.kurz}${v.id}-${S.saison}-${S.spieltag}`, r = trainerSaat(kennung), aus = l => { let x = r()*l.reduce((a,p)=>a+p[1],0); for(const p of l) if((x -= p[1])<=0) return p[0]; return l[0][0]; };
  const heim = v.land && NATIONEN[v.land] ? v.land : LAENDER.includes(pyramide(ligaKey(S))[0]) ? pyramide(ligaKey(S))[0] : 'GER';
  const nat = r()<BALANCE.gegentrainer.heimisch ? heim : aus(Object.entries(NATIONEN).map(([k,n])=>[k,n[2]||1])), [vor, nach] = namenListe({nat});
  const weg = new Set([...S.vereine.map(x=>x.trainer && x.trainer.name), ...(S.trainerfrei||[]).map(t=>t.name)]), frei = nach.filter(n=>!weg.has(n)), l = frei.length ? frei : nach;
  const st = v.stil, tief = st.ausrichtung<0 || (st.tk && st.tk.pr==-1), typen = Object.entries(BALANCE.gegentrainer.typ).map(([k,t])=>[k, t.oft*(k==='maurer' ? (tief ? 3 : 0) : k==='zocker' && tief ? 0.3 : 1)]);
  return {i:kennung, vorname:vor[Math.floor(r()*vor.length)], name:l[Math.floor(r()*l.length)], nat, alter:36+Math.floor(r()*27), c:aus(typen), seit:[S.saison, 0]};
}
const trainerVon = (S, v) => v.trainer || (v.trainer = v.src && (vereinVon(S, v.src)||{}).trainer || trainerNeu(S, v)); // src: Pokalteilnehmer aus einer anderen Liga
const typVon = (S, v) => BALANCE.gegentrainer.typ[trainerVon(S,v).c] || BALANCE.gegentrainer.typ.motivator;
function trainerDazu(S){ S.vereine.forEach(v=>{ if(istMensch(S,v.id)) delete v.trainer; else trainerVon(S,v); }); coachDazu(S); } // neues Spiel, ältere Spielstände, Saisonwechsel

// ----- Gedächtnis -----
// Womit rechnet der Trainer? sicher: 0 bis 1, null ohne erkennbares Muster. grund: 'serie' oder 'treffen' (er hat gegen diese Spielweise verloren)
function musterFuer(akte, t){
  const b = BALANCE.gegentrainer, l = (akte||[]).slice(-b.fenster).reverse(), treffen = t && (akte||[]).filter(e=>e[2]===t.i).at(-1), typ = (t && b.typ[t.c]) || {};
  const haeufig = k => { const z = {}; l.forEach(e=>{ z[e[k]] = (z[e[k]]||0)+1; }); return Object.entries(z).sort((x,y)=>y[1]-x[1])[0] || [null,0]; }; // bei Gleichstand das Neuere
  const [sw, n] = haeufig(3), [pr, m] = haeufig(4), serie = n>=b.ab && sw!=='normal', rache = !!treffen && treffen[6]>0 && treffen[3]!=='normal';
  const hoch = m>=(serie ? b.ab : b.abPressing) && +pr!==0 ? +pr : null; // ein auffälliges Pressing ist auch ein Muster
  if(!serie && !rache && hoch===null) return null;
  const x = {sw:serie ? sw : rache ? treffen[3] : 'normal', pr:serie || !rache ? hoch||0 : +treffen[4], n:serie ? n : hoch!==null ? m : 0, von:l.length, grund:serie || hoch!==null && !rache ? 'serie' : 'treffen'};
  x.aus = serie || !rache ? Math.round(l.reduce((a,e)=>a+e[5],0)/l.length) : treffen[5];
  x.sicher = Math.min(1, (x.grund==='serie' ? b.sicher[Math.min(x.n, b.sicher.length-1)] : b.rache) + (x.grund==='serie' && typ.mehr || 0) + (serie && rache && treffen[3]===sw ? b.racheDazu : 0));
  return x;
}
// Der Manager, gegen den der Verein als Nächstes spielt, sonst null
function gegnerMensch(S, v){ const sp = spielVon(S, v.id), id = sp && (sp.h===v.id ? sp.g : sp.h); return id && istMensch(S, id) && !istMensch(S, v.id) ? id : null; }
const erwartungVon = (S, v) => { const id = gegnerMensch(S, v); return id ? musterFuer(feldVon(S, id, 'akte'), trainerVon(S, v)) : null; };
// Chance, dass er sich eigens vorbereitet
const gegenChance = (S, v) => { const e = erwartungVon(S, v); return e ? e.sicher*Math.min(1, typVon(S,v).merkt*(1+BALANCE.coach.ki.takt*coachMehr(S,v,'takt'))) : 0; };

// Wie gut passt die Taktik g gegen die Taktik m? Seiten: {T, aus, ab: Zahl der Verteidiger, sf: Stärken der Mannschaftsteile oder null}
function taktikNutzen(g, m){
  const ein = BALANCE.taktik.abseitsEingespielt, x = taktikWirkung(g.T, m.T, ein, m.ab, m.aus, g.sf, m.sf, g.aus), y = taktikWirkung(m.T, g.T, ein, g.ab, g.aus, m.sf, g.sf, m.aus);
  return Math.log(x.a*x.d/(y.a*y.d));
}
// Gegenplan zu dem, was er erwartet. Es zählt nur, was gerade gegen diese Spielweise mehr hilft als gegen eine beliebige
function gegenPlan(S, v, e, kraft){
  const b = BALANCE.gegentrainer, plan = ueblicherPlan(v), T0 = plan.tk = {...tkVon(v.stil.tk)}, ab = +plan.formation[0];
  const soll = {T:{...tkVon(), sw:e.sw, pr:e.pr}, aus:e.aus, ab:4}, egal = {T:tkVon(), aus:0, ab:4}; let best = null;
  const formen = [plan.formation]; if(e.sw==='fluegel' && ab<5 && kraft('5-3-2')>=kraft(plan.formation)*BALANCE.gegnerPlan.formationMin) formen.push('5-3-2');
  for(const f of formen) for(const sw of Object.keys(TAKTIK.sw)) for(const pr of [-1,0,1]){
    const g = {T:{...T0, sw, pr}, aus:plan.ausrichtung, ab:+f[0]}, w = taktikNutzen(g, soll) - taktikNutzen(g, egal) - b.fremd*((sw!==T0.sw) + (pr!==+T0.pr) + (f!==plan.formation));
    if(!best || w>best.w+1e-9) best = {w, f, sw, pr}; }
  plan.formation = best.f; T0.sw = best.sw; T0.pr = best.pr; plan.vorb = {sw:e.sw, pr:e.pr};
  return plan;
}
// Wirkung der Vorbereitung auf den Manager: Angriff und Abwehr. Wer etwas anderes spielt, als der Gegner geübt hat, ist leicht im Vorteil
function vorbWirkung(vorb, T){
  const b = BALANCE.gegentrainer.vorbereitet; if(!vorb) return [1,1];
  return [vorb.sw==='normal' ? 1 : T.sw===vorb.sw ? b.angriff : b.ueberrascht, +vorb.pr!==0 && +T.pr===+vorb.pr ? b.abwehr : 1];
}

// ----- Im laufenden Spiel gegen einen Manager -----
// s: Seite des Computervereins, W: Werte beider Seiten, vor: sein Vorsprung
function trainerReagiert(S, L, s, W, von, vor, vid){
  const b = BALANCE.gegentrainer, v = vereinVon(S, vid), t = trainerVon(S, v), typ = typVon(S, v), T = L.tk[s], M = L.tk[1-s], tick = text => { if(L.ticker) L.ticker.push([von,'tk',s,text]); };
  if(von===45 && typ.predigt && vor<=0){ L.f[s] *= 1+(typ.predigt-1)*(1+BALANCE.coach.ki.mot*coachMehr(S,v,'mot')); tick(`kommt verändert aus der Kabine. Die Ansprache von ${trainerName(t)} war bis zum Getränkestand zu hören`); }
  const e = L.vorb && L.vorb[s];
  if(e && von===15 && e.sw!=='normal') tick(M.sw===e.sw ? `wirkt auf ${WEISE[e.sw]} bestens vorbereitet. ${trainerName(t)} nickt zufrieden` : `hatte mit ${WEISE[e.sw]} gerechnet. ${trainerName(t)} blättert in seinen Unterlagen`);
  if(e && von===45 && M.sw!==e.sw) L.vorb[s] = null; // zur Halbzeit ist die Überraschung vorbei
  if(!b.wann.includes(von) || (L.gt||0)>=b.umstellungen || (von<45 && vor>=0)) return;
  if(epKiHaelt(L, s) || Math.random() >= typ.live*(1+BALANCE.coach.ki.takt*coachMehr(S,v,'takt'))*(vor>0 ? b.fuehrung : 1)) return; // ein Matchplan, der greift, bleibt
  epKiAufgeben(L, s, von, t);
  const seite = (i, tk) => ({T:tk, aus:L.aus[i], ab:abwehrZahl(W[i].elf, L.rolle[i]), sf:W[i].sf}), m = seite(1-s, M), jetzt = taktikNutzen(seite(s,T), m); let best = null;
  for(const sw of Object.keys(TAKTIK.sw)) for(const pr of [-1,0,1]){ const w = taktikNutzen(seite(s,{...T, sw, pr}), m); if(!best || w>best.w) best = {w, sw, pr}; }
  if(best.w-jetzt<b.lohnt) return;
  const teile = [best.sw!==T.sw ? TAKTIK.sw[best.sw] : '', best.pr!==+T.pr ? PRESSWORT[best.pr] : ''].filter(Boolean);
  T.sw = best.sw; T.pr = best.pr; L.gt = (L.gt||0)+1; tick(`stellt um. ${trainerName(t)} hat genug gesehen und will jetzt: ${teile.join(', ')}`);
}
// Womit der Manager wie lange spielt, für die Akte
function akteZaehlen(L, s, len){ const n = L.nutz = L.nutz||[{},{}], T = L.tk[s], k = [T.sw, +T.pr, L.aus[s]].join(); n[s][k] = (n[s][k]||0)+len; }
function akteSchreiben(S, sp, L){
  if(!L.nutz) return;
  [sp.h, sp.g].forEach((vid,s)=>{ const z = Object.entries(L.nutz[s]).sort((a,b)=>b[1]-a[1])[0]; if(!z || !istMensch(S,vid)) return;
    const [sw, pr, aus] = z[0].split(','), gid = s ? sp.h : sp.g, g = vereinVon(S,gid), t = istMensch(S,gid) ? null : trainerVon(S,g), d = s ? -heimDiff(sp) : heimDiff(sp);
    mitManager(S, managerIdx(S,vid), ()=>{ S.akte = [...(S.akte||[]), [S.saison, S.spieltag, t ? t.i : '', sw, +pr, +aus, d, ...(L.ep && L.ep[s] && L.ep[s].z[0]>0 ? [L.ep[s].a] : [])]].slice(-BALANCE.gegentrainer.akte); });
    const e = L.vorb && L.vorb[1-s]; if(!t || !e || e.sw==='normal') return;
    const art = sw===e.sw ? (d<=0 ? 'passt' : '') : d>0 ? 'falsch' : '';
    if(art && Math.random()<BALANCE.gegentrainer.spruch) nachrichtAn(S, vid, wahl(TRAINERSPRUCH[art]).replace('{T}', trainerName(t)).replace('{W}', WEISE[e.sw]), 'notiz'); });
}

// ----- Entlassungen und Neue -----
function trainerWeg(S, v){ if(v.trainer) S.trainerfrei = [...(S.trainerfrei||[]), v.trainer].slice(-BALANCE.gegentrainer.wartend); delete v.trainer; }
// Neuer Trainer mit eigener Lieblingstaktik. Manchmal kommt ein alter Bekannter
function trainerHolen(S, v, weg){
  const b = BALANCE.gegentrainer, alt = weg ? weg.i : '', da = (S.trainerfrei||[]).filter(t=>t.i!==alt && t.alter<b.rente); let t = da.length && Math.random()<b.bekannt ? (coachAn(S) ? coachSuche(S, v, alt) : wahl(da)) : null;
  stilWuerfeln(v);
  if(t){ S.trainerfrei = S.trainerfrei.filter(x=>x!==t); if(t.stil) v.stil = t.stil; delete t.stil; t.seit = [S.saison, S.spieltag]; }
  else { t = trainerNeu(S, v); t.seit[1] = S.spieltag; if(t.c==='maurer') v.stil.ausrichtung = -1; if(t.c==='zocker') v.stil.ausrichtung = Math.max(0, v.stil.ausrichtung); }
  v.trainer = t; return t;
}
function trainerTausch(S, v, ruhestand){
  const weg = trainerVon(S,v); if(!ruhestand) coachPlus(S, v.id, -BALANCE.coach.raus); if(ruhestand) delete v.trainer; else { weg.stil = v.stil; trainerWeg(S, v); }
  const neu = trainerHolen(S, v, weg), kennt = vid => (feldVon(S, vid, 'akte')||[]).some(e=>e[2]===neu.i);
  S.manager.forEach(m=>nachrichtAn(S, m.verein, `${ruhestand ? `${trainerName(weg)} geht in den Ruhestand` : `${v.name} trennt sich von ${trainerName(weg)}`}. Neuer Trainer${ruhestand ? ` bei ${v.name}` : ''}: ${trainerName(neu)}, ${TRAINERTYP[neu.c].name}.${kennt(m.verein) ? ' Ihr kennt euch, und er vergisst nichts.' : ''}`, 'trainer'));
}
// Nach jedem Ligaspieltag: Wer lange nichts holt, muss gehen
function trainerPruefen(S, t){
  const b = BALANCE.gegentrainer.raus; if(t<b.ab || t>SPIELTAGE-b.schluss) return;
  const reif = S.vereine.filter(v=>{ if(istMensch(S,v.id)) return false; const [s, tag] = trainerVon(S,v).seit; if(s===S.saison && t-tag<b.schonzeit) return false;
    const l = S.spiele.filter(sp=>sp.th!==null && sp.t<=t && spieltMit(sp, v.id)).slice(-b.spiele); return l.length===b.spiele && l.reduce((a,sp)=>{ const d = (sp.th-sp.tg)*(sp.h===v.id ? 1 : -1); return a+(d>0 ? 3 : d===0 ? 1 : 0); },0)<=b.punkte; });
  if(reif.length && Math.random()<b.chance) trainerTausch(S, wahl(reif));
}
// Zum Saisonwechsel: ein Jahr älter, Ruhestand, Aufsteiger und Absteiger bringen ihren Trainer mit
function trainerSaison(S){
  trainerDazu(S); (S.trainerfrei||[]).forEach(t=>{ t.alter++; }); S.trainerfrei = (S.trainerfrei||[]).filter(t=>t.alter<BALANCE.gegentrainer.rente);
  S.vereine.forEach(v=>{ if(istMensch(S,v.id)) return; if(++v.trainer.alter>=BALANCE.gegentrainer.rente) trainerTausch(S, v, true); });
  coachWelt(S); // js/coach.js
}
