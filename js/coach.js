// ================= Trainerprofil ohne Oberfläche: Ruf und Schwerpunkte für Manager und Computertrainer, Fortbildung, Rangliste =================
// Nicht verwechseln: js/trainer.js steuert, was gegnerische Trainer im Spiel tun. Hier geht es um ihren Werdegang und den des Managers.
// Ruf 0 bis 100 und Schwerpunkte sp = {takt, tal, mot, schl, verh}, je 0 bis 100. Bei Computertrainern am Trainer (v.trainer.ruf, v.trainer.sp), auch in den schlanken Ligen.
// S.coach = {ruf, sp, log:[[Saison, Spieltag, Änderung, Grund]], auf: Ruf zu Saisonbeginn, verlauf:[[Saison, Ruf]], kurs: Saison der letzten Fortbildung, kurse:{Schwerpunkt: Zahl}, rede: Spiele bis zur nächsten Ansprache}
// gehört dem Manager, überlebt den Vereinswechsel und entsteht bei Bedarf, ohne neue Formatnummer.
// S.coachAus: abgeschaltet. Dann wirkt nichts davon, das Spiel rechnet wie ohne diese Datei. Ruf und Schwerpunkte laufen unsichtbar weiter, damit Einschalten nichts verliert.
// Für andere Teile des Spiels: coachRuf(S, vid), coachPlus(S, vid, wert, grund), coachListe(S). Werte in BALANCE.coach.
const SCHWERPUNKT = {
  takt:{name:'Taktiker', was:'Taktik', durch:'Matchpläne, die aufgehen, Plan B im richtigen Moment und Siege gegen stärkere Gegner.',
    stufen:['Plan B auch für den Gleichstand ab der 60. Minute', 'Zwei gespeicherte Matchpläne mehr, und ein neuer Plan sitzt schon ein wenig, bevor er geübt ist', 'Der Scout erkennt Gegenpläne, die eigens gegen dich geübt wurden, so gut wie alle anderen'],
    kurs:['Raumdeutung für Fortgeschrittene','Drei Tage Magnettafel. Das Buffet ist in Dreierkette aufgebaut.']},
  tal:{name:'Talentförderer', was:'Talente', durch:'Einsätze für Spieler bis 21 Jahre und Profiverträge für die eigene Jugend.',
    stufen:['Ein Platz mehr im Profitraining für die U19', 'Der Talentsichter reist einmal mehr je Saison', 'Andere Vereine versuchen nur noch halb so oft, deine Jugend abzuwerben'],
    kurs:['Führen ohne Bart','Wie man mit Siebzehnjährigen redet. Der Dozent ist neunzehn.']},
  mot:{name:'Motivator', was:'Motivation', durch:'Gute Moral im Kader und Einzelgespräche. Gebrochene Versprechen kosten etwas.',
    stufen:['Ansprache zur Halbzeit, höchstens in jedem vierten Spiel', 'Ansprache in jedem zweiten Spiel', 'Nach Niederlagen verlieren deine Spieler seltener die Laune'],
    kurs:['Die Kabine als Bühne','Stimmbildung, freie Rede und das richtige Werfen einer Trinkflasche.']},
  schl:{name:'Schleifer', was:'Fitness', durch:'Athletikeinheiten und Wochen mit vollem Programm.',
    stufen:['Ein Platz mehr im Individualtraining', 'Deine Spieler ermüden im Spiel etwas langsamer', 'Etwas weniger Verletzungen in Spiel und Training'],
    kurs:['Berglauf und Verantwortung','Eine Woche Allgäu. Der Seminarraum liegt oben.']},
  verh:{name:'Verhandler', was:'Verhandlung', durch:'Abgeschlossene Käufe, Verkäufe, Leihen und Vertragsverlängerungen.',
    stufen:['Vereine und Berater haben eine Runde mehr Geduld mit dir', 'Du erkennst, unter welchem Preis bei einem Verein nichts zu machen ist', 'Beim Nachverhandeln von Geboten legt der Käufer öfter etwas drauf'],
    kurs:['Schweigen für Profis','Zwei Tage Seminar. Wer zuerst redet, zahlt das Mittagessen.']}};
const SPKEYS = Object.keys(SCHWERPUNKT);
const RUFNAME = [[85,'Trainerlegende'],[75,'Spitzentrainer'],[63,'Am Markt gefragt'],[50,'In der Liga geachtet'],[38,'Solider Ruf'],[25,'Man kennt dich im Umland'],[0,'Ein unbeschriebenes Blatt']];
const rufName = r => RUFNAME.find(([ab])=>r>=ab)[1];
const coachAn = S => !S.coachAus;
const coachRund = x => Math.round(begrenzt(x,0,100)*10)/10;

// ----- Anlegen -----
// Werte eines Computertrainers: fester Zufall aus seiner Kennung, damit sie auch ohne Speichern gleich bleiben
function coachWerte(t, ansehen){
  if(t.ruf!==undefined) return t;
  const b = BALANCE.coach, r = trainerSaat('coach'+t.i), zwei = SPKEYS[Math.floor(r()*SPKEYS.length)], kann = b.typ[t.c]||[], jahre = (t.alter-36)/27;
  t.ruf = coachRund(ansehen - 4 + (r()-0.5)*16);
  t.sp = Object.fromEntries(SPKEYS.map(k=>[k, Math.round(begrenzt(8 + r()*20 + (kann.includes(k) ? 28 + jahre*12 : 0) + (k===zwei ? 18 : 0) + (t.ruf-50)*0.25, 3, 92))]));
  return t;
}
// Alle Trainer der Welt, auch in den schlanken Ligen. Läuft beim Laden, bei neuen Spielen und nach jedem Saisonwechsel
function coachDazu(S){
  S.vereine.forEach(v=>{ if(v.trainer) coachWerte(v.trainer, v.ansehen); });
  if(S.welt) S.welt.ligen.forEach(L=>L.klubs.forEach(v=>{ coachWerte(v.trainer || (v.trainer = trainerNeu(S, v)), v.ansehen); }));
  (S.trainerfrei||[]).forEach(t=>coachWerte(t, 45));
}
// Profil des aktiven Managers. In laufenden Spielständen zählen Ansehen des Vereins und frühere Titel
function coachVon(S){
  if(S.coach) return S.coach;
  const b = BALANCE.coach, h = S.historie||[], ruf = coachRund(vereinVon(S,S.eigen).ansehen - b.start + h.reduce((a,x)=>a+(x.platz===1 ? b.startTitel : 0), 0));
  return S.coach = {ruf, sp:Object.fromEntries(SPKEYS.map(k=>[k, b.spStart])), log:[], auf:ruf, verlauf:[], kurse:{}, rede:0};
}
const coachFuer = (S, vid, f) => mitManager(S, managerIdx(S, vid), ()=>f(coachVon(S)));

// ----- Ruf -----
const coachEcht = (S, vid) => { const v = vereinVon(S, vid); return v && v.src && vereinVon(S, v.src) || v; }; // Pokalteilnehmer aus anderen Ligen sind Kopien
const coachDa = (S, v) => v.trainer || v.stil ? coachWerte(trainerVon(S, v), v.ansehen) : null; // einige Europapokalgegner stehen nur mit Namen im Spiel und haben keinen Trainer
function coachRuf(S, vid){
  if(istMensch(S, vid)) return coachFuer(S, vid, c=>c.ruf);
  const v = coachEcht(S, vid), t = v && coachDa(S, v); return t ? t.ruf : v ? v.ansehen : 0;
}
function coachPlus(S, vid, wert, grund){
  if(istMensch(S, vid)) coachFuer(S, vid, c=>{ const alt = c.ruf; c.ruf = coachRund(c.ruf+wert); const d = Math.round((c.ruf-alt)*10)/10;
    if(grund && d) c.log = [...c.log, [S.saison, S.spieltag, d, grund]].slice(-BALANCE.coach.log); });
  else { const v = coachEcht(S, vid), t = v && coachDa(S, v); if(t) t.ruf = coachRund(t.ruf+wert); }
}
// Alle Trainer nach Ruf: {i, name, nat, c, sp, ruf, vid, liga, mensch}. Ohne Verein ist vid leer
function coachListe(S){
  const aus = (t, vid, liga) => ({i:t.i, name:trainerName(t), nat:t.nat, c:t.c, sp:t.sp, ruf:t.ruf, vid, liga, mensch:false});
  const l = S.vereine.filter(v=>!istMensch(S,v.id)).map(v=>aus(coachWerte(trainerVon(S,v), v.ansehen), v.id, ligaKey(S)));
  if(S.welt) S.welt.ligen.forEach(L=>L.klubs.forEach(v=>{ if(v.trainer) l.push(aus(coachWerte(v.trainer, v.ansehen), v.id, L.land)); }));
  (S.trainerfrei||[]).forEach(t=>l.push(aus(coachWerte(t, 45), '', '')));
  S.manager.forEach((m,i)=>{ const c = coachFuer(S, m.verein, x=>x); l.push({i:'m'+i, name:m.name || (mehrere(S) ? managerName(S,i) : 'Du'), c:'', sp:c.sp, ruf:c.ruf, vid:m.verein, liga:ligaKey(S), mensch:true}); });
  return l.sort((a,b)=>b.ruf-a.ruf || b.mensch-a.mensch);
}
// Erwartung für das Heimteam, 0 bis 1. k: Stärke der besten 14 je Verein
const coachErwartet = (a, b, heim) => { const c = BALANCE.coach; return begrenzt(0.5 + (a-b)*c.jeStaerke + heim*c.heim, 0.1, 0.9); };
function coachKraft(S){
  const k = {}; S.spieler.forEach(p=>{ (k[p.verein] = k[p.verein]||[]).push(p.staerke); });
  return id => { const l = k[id]; if(!l) return 60; if(Array.isArray(l)) k[id] = mittel(l.sort((a,b)=>b-a).slice(0,14)); return k[id]; };
}
// Nach jedem Ligaspieltag: Ergebnis gegen die Erwartung. Was der eine gewinnt, verliert der andere
function coachSpieltag(S, t){
  const b = BALANCE.coach, kraft = coachKraft(S);
  S.spiele.forEach(sp=>{ if(sp.t!==t || sp.th===null) return;
    const e = coachErwartet(kraft(sp.h), kraft(sp.g), 1), d = sp.th-sp.tg, x = ((d>0 ? 1 : d<0 ? 0 : 0.5) - e)*b.spiel;
    coachPlus(S, sp.h, x); coachPlus(S, sp.g, -x); });
}
// Am Saisonende, vor ansehenSaison und dem Hochzählen: Platz gegen die Möglichkeiten des Vereins, Titel, neue Werte der Computertrainer
function coachSaison(S, tab){
  const b = BALANCE.coach;
  const liga = (klubs, reihe, [ao, au]) => { const rang = klubs.slice().sort((x,y)=>y.ansehen-x.ansehen).map(v=>v.id);
    reihe.forEach((id,i)=>{ const ziel = ao-(ao-au)*i/(reihe.length-1), d = begrenzt((ziel-coachRuf(S,id))*b.tempo + (rang.indexOf(id)-i)*b.jePlatz, -b.sprung, b.sprung);
      coachPlus(S, id, d, `Platz ${i+1} in der Abschlusstabelle`); if(!i) coachPlus(S, id, b.titel, 'Erster geworden'); }); };
  liga(S.vereine, tab.map(r=>r.id), ligaTeil(S).spanne);
  if(S.welt) S.welt.ligen.forEach(L=>{ const t = auslandTabelle(L); if(t[0].sp) liga(L.klubs, t.map(r=>r.id), LAND[L.land].ansehen); });
  bewerbe(S).forEach(C=>{ if(C.sieger && C.w!=='rel') coachPlus(S, C.sieger, istEuro(C.w) ? b.europa[EUROS.indexOf(C.w)] : b.pokal, istEuro(C.w) ? `${EURO[C.w].name} gewonnen` : 'Pokal gewonnen'); });
  // Computertrainer bauen aus, was sie ohnehin können, und fördern die Jugend, wenn sie sie spielen lassen
  const jung = {}; S.spieler.forEach(p=>{ const n = (p.sn||[0])[0], j = jung[p.verein] = jung[p.verein]||[0,0]; j[0] += n; if(p.alter<=21) j[1] += n; });
  coachAlle(S, (t, v)=>{ const j = jung[v.id], r = trainerSaat(`${t.i}-${S.saison}`), kann = b.typ[t.c]||[];
    SPKEYS.forEach(k=>{ const plus = r()*4 + (kann.includes(k) ? 5 : 0) + (k==='tal' && j && j[0] ? j[1]/j[0]*25 : 0); t.sp[k] = Math.round(begrenzt(t.sp[k]*b.fade + plus*(1-t.sp[k]/100), 2, 95)); }); });
  jederManager(S, ()=>{ const c = coachVon(S); c.verlauf = [...c.verlauf, [S.saison, c.ruf]].slice(-b.verlauf); c.auf = c.ruf; c.rede = 0; SPKEYS.forEach(k=>{ c.sp[k] = coachRund(c.sp[k]*b.fade); }); });
}
function coachAlle(S, f){
  S.vereine.forEach(v=>{ if(!istMensch(S,v.id)) f(coachWerte(trainerVon(S,v), v.ansehen), v); });
  if(S.welt) S.welt.ligen.forEach(L=>L.klubs.forEach(v=>{ if(v.trainer) f(coachWerte(v.trainer, v.ansehen), v); }));
}
// Nach dem Wechsel der Ligen: Ruhestand und Entlassungen in den schlanken Ligen. Die ausführliche regelt trainerSaison
function coachWelt(S){
  if(S.welt) S.welt.ligen.forEach(L=>{
    L.klubs.forEach(v=>{ if(v.trainer && ++v.trainer.alter>=BALANCE.gegentrainer.rente) delete v.trainer; });
    const l = L.klubs.filter(v=>v.trainer && v.trainer.seit[0]<S.saison-1).sort((x,y)=>(x.trainer.ruf-x.ansehen)-(y.trainer.ruf-y.ansehen))[0];
    if(l && Math.random()<BALANCE.coach.weltWechsel){ const alt = l.trainer; alt.ruf = coachRund(alt.ruf-BALANCE.coach.raus); trainerWeg(S, l); const t = coachSuche(S, l, alt.i);
      if(t){ S.trainerfrei = S.trainerfrei.filter(x=>x!==t); delete t.stil; t.seit = [S.saison, 0]; l.trainer = t; } } });
  coachDazu(S);
}

// ----- Schwerpunkte des Managers: wachsen durch das, was er tut -----
// Stufe 0 bis 3, abgeschaltet immer 0. Nur für Vereine mit Manager
function coachStufe(S, vid, k){
  if(!coachAn(S) || !istMensch(S, vid)) return 0; const c = feldVon(S, vid, 'coach'); return c ? BALANCE.coach.stufen.filter(ab=>c.sp[k]>=ab).length : 0;
}
function coachTun(S, k, x){
  const c = coachVon(S), n = () => BALANCE.coach.stufen.filter(ab=>c.sp[k]>=ab).length, alt = n();
  c.sp[k] = Math.round(begrenzt(c.sp[k] + (x>0 ? x*(1-c.sp[k]/100) : x), 0, 100)*100)/100;
  if(n()>alt && coachAn(S)) S.nachrichten.push({t:S.spieltag, typ:'coach', text:`Dein Profil als ${SCHWERPUNKT[k].name} wächst, Stufe ${n()} ist erreicht. Neu: ${SCHWERPUNKT[k].stufen[n()-1]}.`});
}
// In spielEnde, nach epEnde. Auch für Manager, die gerade nicht dran sind
function coachSpiel(S, sp, L){
  const b = BALANCE.coach.tun, m = spielerMap(S); let kraft = null;
  [sp.h, sp.g].forEach((vid,s)=>{ if(!istMensch(S, vid)) return; kraft = kraft || coachKraft(S);
    const jung = L.gespielt[s].filter(id=>m[id] && m[id].alter<=21).length, k = spielerVon(S, vid), laune = mittel(k.map(p=>p.moral)), x = (sp.mp||{})[vid], e = L.ep && L.ep[s], d = (s ? -1 : 1)*heimDiff(sp);
    const plan = x && x.w!==undefined ? {auf:b.auf, halb:b.halb, nicht:0}[epUrteil(x.w)] : 0, geg = s ? sp.h : sp.g, klein = d>0 && !vereinVon(S,geg).id.startsWith('k') && coachErwartet(kraft(vid), kraft(geg), sp.neutral ? 0 : s ? -1 : 1)<b.aussen;
    coachFuer(S, vid, c=>{ if(c.rede>0) c.rede--;
      if(jung) coachTun(S, 'tal', Math.min(jung, b.jungMax)*b.jung);
      if(laune>0) coachTun(S, 'mot', Math.min(laune, 1.5)*b.laune);
      const t = plan + (e && e.schub ? b.planB : 0) + (klein ? b.sensation : 0); if(t) coachTun(S, 'takt', t); }); });
}
// Nach dem Freitag, für den aktiven Manager
function coachWoche(S){
  const b = BALANCE.coach.tun, T = S.woche.tage, n = T.reduce((a,x)=>a+[x.e, ...(x.mehr||[])].filter(e=>e==='athletik').length, 0), x = Math.min(n, 3)*b.athletik + Math.max(0, pensumBis(T)-5)*b.pensum;
  if(x) coachTun(S, 'schl', x);
}

// ----- Fortbildung: eine je Saison, in der Sommerpause oder bis zum ersten Spieltag. Wer das Profil zum ersten Mal hat, darf sofort -----
const kursOffen = S => { const c = coachVon(S); return coachAn(S) && !amSpieltag(S) && c.kurs!==S.saison && (c.kurs===undefined || S.spieltag===1); };
function kursWaehlen(S, k){
  if(!SCHWERPUNKT[k] || !kursOffen(S)) return 'Das geht gerade nicht.';
  const c = coachVon(S); c.kurs = S.saison; c.kurse[k] = (c.kurse[k]||0)+1; coachTun(S, k, BALANCE.coach.kurs/(1-Math.min(c.sp[k],90)/100)); // ohne den üblichen Abzug für Fortgeschrittene
  return `Angemeldet: „${SCHWERPUNKT[k].kurs[0]}“. ${SCHWERPUNKT[k].was} steigt auf ${Math.round(c.sp[k])}.`;
}

// ----- Ansprache zur Halbzeit (Motivator ab Stufe 1) -----
const redeMoeglich = S => { if(!S.live) return false; const L = S.live.L, s = liveSeite_(S); return L.min===45 && !(L.rede||[])[s] && coachStufe(S, S.eigen, 'mot')>0 && coachVon(S).rede<=0; };
function redeHalten(S){
  if(!redeMoeglich(S)) return false; const b = BALANCE.coach, L = S.live.L, s = liveSeite_(S), c = coachVon(S);
  (L.rede = L.rede||[0,0])[s] = 1; L.f[s] *= b.rede; c.rede = b.redePause[coachStufe(S, S.eigen, 'mot')-1]+1; // dieses Spiel zählt beim Abpfiff schon herunter
  L.ticker.push([45, 'tk', s, 'kommt mit roten Ohren aus der Kabine. Die Ansprache hat gesessen']); return true;
}

// ----- Wirkung der Computertrainer: kleine Abweichungen um den üblichen Wert ihres Typs, -1 bis 1 -----
function coachMehr(S, v, k){
  if(!coachAn(S) || istMensch(S, v.id)) return 0; const b = BALANCE.coach, t = coachDa(S, v); if(!t) return 0;
  return begrenzt((t.sp[k] - ((b.typ[t.c]||[]).includes(k) ? b.ueblich[1] : b.ueblich[0]))/50, -1, 1);
}

// ----- Welcher Verein sucht welchen Trainer? -----
// Nach dem Kader und der letzten Saison, im Vergleich zum Durchschnitt. Liefert den Schwerpunkt
function vereinSucht(S, vid){
  const v = vereinVon(S, vid), b = BALANCE.coach.sucht, L = istAusland(vid) && ligaVon(S, vid), nr = +vid.slice(1);
  const k = L ? L.sp.filter(z=>z[AZ.v]===nr).map(z=>[z[AZ.alt], z[AZ.pot]-z[AZ.st]]) : spielerVon(S, vid).map(p=>[p.alter, p.potenzial-p.staerke]); if(!k.length) return 'takt';
  const klubs = L ? L.klubs : S.vereine, rang = klubs.filter(x=>x.ansehen>v.ansehen).length, vor = ((S.welt||{}).vor||{})[schlankId(vid)], geld = klubs.filter(x=>x.konto<v.konto).length/klubs.length;
  const w = {takt:b.takt, tal:(k.filter(([a,l])=>a<=22 && l>=6).length/k.length - b.jung)*b.jungJe, schl:(mittel(k.map(x=>x[0]))-b.alter)*b.alterJe, verh:(rang<klubs.length/2 ? 0.5 : 0) + (0.3-geld)*b.geld, mot:vor ? ((vor%100)-1-rang)/b.absturz : 0};
  return SPKEYS.reduce((a,x)=>w[x]>w[a] ? x : a, 'takt');
}
const coachBeste = sp => SPKEYS.slice().sort((a,b)=>sp[b]-sp[a]);
// Passt der aktive Manager? Einer seiner zwei stärksten Schwerpunkte, und der muss schon etwas wert sein
const coachPasst = (S, k) => { const sp = coachVon(S).sp; return sp[k]>=BALANCE.coach.stufen[0] && coachBeste(sp).slice(0,2).includes(k); };
// Ein Trainer ohne Verein, der zu diesem Verein passt, sonst null
function coachSuche(S, v, ausser){
  const k = vereinSucht(S, v.id), l = (S.trainerfrei||[]).filter(t=>t.i!==ausser && t.alter<BALANCE.gegentrainer.rente).map(t=>[Math.abs(coachWerte(t,45).ruf-v.ansehen) - (coachBeste(t.sp)[0]===k ? BALANCE.coach.passt : 0), t]).sort((a,b)=>a[0]-b[0]);
  return l.length && l[0][0]<BALANCE.coach.zuWeit ? l[0][1] : null;
}
