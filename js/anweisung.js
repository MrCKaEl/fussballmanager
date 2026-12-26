// ================= Anweisungen je Spieler: Laufwege, Einsatz, Spiel am Ball (ohne Oberfläche) =================
// Sie stehen in der Taktik als anw {Spieler-ID: {w, e, b}}, fehlende Schlüssel heißen „normal“. Im laufenden Spiel gilt die Kopie in L.tk[Seite].anw.
// Eine Anweisung gehört dem Spieler, nicht dem Platz: Sie bleibt, wenn er auf der Bank sitzt, und wirkt nur auf Plätzen, für die es sie gibt.
// Ohne Anweisungen liefert anwLage null und es wird genauso gerechnet wie ohne diese Datei. Werte in BALANCE.anweisung.
const ANW = {
  w:{name:'Laufwege', opt:{hinten:'Hinten absichern', vorn:'Mit nach vorn'}},
  e:{name:'Einsatz', opt:{ruhig:'Zurückhalten', hart:'Hart rangehen'}},
  b:{name:'Am Ball', opt:{einfach:'Einfach spielen', dribbel:'Ins Dribbling', schuss:'Abschluss suchen', regie:'Spiel lenken'}}};
const ANW_BALL = {IV:['einfach'], LV:['einfach','dribbel'], RV:['einfach','dribbel'], DM:['einfach','schuss','regie'], LM:['einfach','dribbel','schuss','regie'], RM:['einfach','dribbel','schuss','regie'],
  OM:['einfach','dribbel','schuss','regie'], LA:['einfach','dribbel','schuss'], RA:['einfach','dribbel','schuss'], ST:['einfach','dribbel','schuss']};
// Auf welchem Platz er sich dabei wiederfindet. Wer den auch gelernt hat, dem liegt die Aufgabe
const ANW_ZIEL = {vorn:{IV:'DM', LV:'LM', RV:'RM', DM:'OM', LM:'ST', RM:'ST', OM:'ST', LA:'ST', RA:'ST', ST:'ST'}, hinten:{IV:'IV', LV:'IV', RV:'IV', DM:'IV', LM:'LV', RM:'RV', OM:'DM', LA:'LM', RA:'RM', ST:'OM'}};
const anwErlaubt = (r, k, x) => r!=='TW' && (k==='b' ? (ANW_BALL[r]||[]).includes(x) : !!ANW[k].opt[x]);
const anwVon = (T, id) => (T && T.anw && T.anw[id]) || null;
// Nur was auf diesem Platz möglich ist
function anwAktiv(T, id, r){ const a = anwVon(T, id); if(!a) return null; const aus = {}; for(const k in a) if(anwErlaubt(r, k, a[k])) aus[k] = a[k]; return Object.keys(aus).length ? aus : null; }
const anwText = a => a ? ['w','e','b'].filter(k=>a[k]).map(k=>ANW[k].opt[a[k]]).join(', ') : '';

const anwEignung = (p, r, x) => { const e = eignung(p, ANW_ZIEL[x][r]); return e>1-BALANCE.malusNeben-0.001 ? 1 : e>1-BALANCE.malusNah-0.001 ? 0 : -1; }; // 1 liegt ihm, 0 geht, -1 liegt ihm nicht
// Stärke der direkten Gegenspieler: die Verteidiger auf seiner Bahn, in der Mitte Innenverteidiger und Sechser
function anwGegen(p, r, g){
  const bahn = {L:'R', R:'L'}[r[0]], gr = q => (g.rolle && g.rolle[q.id]) || q.pos; let ps = bahn ? g.elf.filter(q=>gr(q)===bahn+'V') : [];
  if(!ps.length) ps = g.elf.filter(q=>['IV','DM'].includes(gr(q)));
  return ps.length ? ps.reduce((s,q)=>s+heute(q)*eignungFeld(q, g.rolle, g.ort), 0)/ps.length : 0;
}
// Vorteil im Dribbling gegen die direkten Gegenspieler und als Spielmacher gegenüber den Mitspielern, 0 heißt gleich stark
const anwDribbel = (p, r, t, g) => { const er = anwGegen(p, r, g); return er ? heute(p)*eignungFeld(p, t.rolle, t.ort)*(1+BALANCE.anweisung.dribbelTempo*sfStufe(p,'tempo'))/er - 1 : 0; };
function anwRegie(p, t){
  let s = 0, w = 0; t.elf.forEach(q=>{ const g = BALANCE.gewichtAngriff[(t.rolle && t.rolle[q.id]) || q.pos]; s += g*heute(q)*eignungFeld(q, t.rolle, t.ort); w += g; });
  return s ? heute(p)*eignungFeld(p, t.rolle, t.ort)*(1+BALANCE.anweisung.regiePass*sfStufe(p,'passspiel'))/(s/w) - 1 : 0;
}
// Beide Mannschaften, seiten wie bei raumLage: [{elf, rolle, ort, tk}], lage: Ergebnis von raumLage. Je Seite null oder {Spieler-ID: Werte, team}
// wa und wd: Zuschlag auf das Gewicht in Angriff und Abwehr, a und d: Faktoren, tf: Anteil der Tagesform, fr Frische, ka Karten, ve Verletzung, tor Torschütze
function anwLage(seiten, lage){
  const b = BALANCE.anweisung;
  return seiten.map((t,s)=>{
    const g = seiten[1-s], G = g.tk||{}, rol = p => (t.rolle && t.rolle[p.id]) || p.pos, an = [];
    t.elf.forEach(p=>{ const a = anwAktiv(t.tk, p.id, rol(p)); if(a) an.push([p, rol(p), a]); });
    if(!an.length) return null;
    const aus = {}; let team = 1;
    const vorn = an.filter(x=>x[2].w==='vorn').length, ball = an.filter(x=>x[2].b==='dribbel' || x[2].b==='schuss').length;
    an.forEach(([p, r, a])=>{
      const z = aus[p.id] = {wa:0, wd:0, a:1, d:1, tf:1, fr:1, ka:1, ve:1, tor:1}, gut = x => x>0 ? x*Math.min(1, b.ballVoll/ball) : x; // Wenn jeder den Abschluss oder das Dribbling sucht, bringt es dem Einzelnen weniger
      if(a.w){ const [ga, gd] = b[a.w][r], f = b.eignung[anwEignung(p, r, a.w)+1];
        if(a.w==='vorn'){ z.wa = ga*f; z.wd = -gd*(1+b.vornMehr*Math.max(0,vorn-2))*(G.sw==='konter' ? b.vornKonter : +G.pr===-1 ? b.vornTief : 1); }
        else { z.wa = -ga; z.wd = gd*f; } }
      if(a.e==='hart'){ z.a *= b.hart.a; z.d *= b.hart.d + b.hartZweikampf*sfStufe(p,'zweikampf'); z.fr *= b.hart.frische; z.ka = b.hart.karten; z.ve = b.hart.verletzung; }
      if(a.e==='ruhig'){ z.a *= b.ruhig.a; z.d *= b.ruhig.d; z.fr *= b.ruhig.frische; z.ka = b.ruhig.karten; z.ve = b.ruhig.verletzung; }
      if(a.b==='einfach'){ z.tf = b.einfachTagesform; z.a *= b.einfachAngriff; }
      if(a.b==='dribbel'){ z.a *= 1 + gut(begrenzt((anwDribbel(p, r, t, g)-b.dribbelAb)*b.dribbelWucht, -b.dribbelMax, b.dribbelMax)); z.d *= b.dribbelAbwehr; z.fr *= b.ballFrische; }
      if(a.b==='schuss'){ z.a *= 1 + gut(b.schuss + b.schussTechnik*sfStufe(p,'freistoss') + (+G.pr===-1 ? b.schussTief : 0)); z.tor = b.schussTor; }
      if(a.b==='regie'){ team *= 1 + begrenzt((anwRegie(p, t)-b.regieAb)*b.regieWucht, -b.regieMax, b.regieMax) - (lage && lage[s].gedeckt[p.id] ? b.regieGedeckt : 0); z.fr *= b.ballFrische; }
    });
    aus.team = team;
    return aus;
  });
}

// ----- Eingriffe des aktiven Managers, k: Ergebnis von eigeneOrdnung -----
const anwRolle = (k, id) => k.ids.includes(id) ? mischungVon(k.m[id], k.rolle, k.ort)[0][0] : k.m[id].pos;
function anwSetzen(k, id, key, x){
  const A = k.T.anw = k.T.anw||{}; umbauMerken(k); let text = '';
  if(x && !anwErlaubt(anwRolle(k, id), key, x)) return 'Das geht auf diesem Platz nicht.';
  if(x==='regie') for(const i in A) if(i!==id && A[i].b==='regie'){ // nur einer lenkt das Spiel
    if(k.ids.includes(i)) text = `${k.m[id].name} lenkt jetzt das Spiel statt ${k.m[i].name}.`; delete A[i].b; if(!Object.keys(A[i]).length) delete A[i]; }
  const a = {...A[id]}; if(x) a[key] = x; else delete a[key];
  if(Object.keys(a).length) A[id] = a; else delete A[id];
  return text;
}
function anwLoeschen(k, id){ umbauMerken(k); if(id) delete (k.T.anw||{})[id]; else k.T.anw = {}; }
// Wer eingewechselt wird und keine eigene Anweisung hat, übernimmt die seines Vorgängers
function anwErben(T, alt, neu){ const A = T && T.anw; if(!A || !A[alt]) return; A[neu] = A[neu] || A[alt]; delete A[alt]; }

// Was die Anweisungen bringen, verglichen mit „alles normal“: {a, d} als Faktoren. id: nur dieser Spieler, sonst die ganze Elf. L: laufendes Spiel, wenn die Tagesform schon zu sehen ist
function anwWirkung(S, k, id, L){
  const tk = {...k.T, anw:{...k.T.anw}}, ohne = {...k.T, anw:id ? {...k.T.anw} : {}}; if(id) delete ohne.anw[id];
  const gegner = k.geg ? {elf:k.geg.elf, rolle:k.geg.rolle, ort:k.geg.ort, tk:k.geg.plan||k.geg.tk} : {elf:[], tk:null}, rolle = Object.fromEntries(k.ids.filter(i=>k.m[i]).map(i=>[i, anwRolle(k, i)]));
  const lage = k.geg ? raumLage([{elf:k.elf, rolle, ort:k.ort, tk}, {...gegner, tk:k.L ? gegner.tk : null}]) : null;
  const [mit, sonst] = [tk, ohne].map(T=>{ const x = lage ? {...lage[0]} : {ort:k.ort}; x.anw = anwLage([{elf:k.elf, rolle, ort:k.ort, tk:T}, gegner], lage)[0]; return werteVonIds(S, k.ids, k.m, rolle, L||null, x); });
  return {a:mit.A/sonst.A, d:mit.D/sonst.D};
}
// Passt die Anweisung zu ihm und zum Gegner? [-1/0/1, Grund]
function anwPasst(k, id, key, x){
  const p = k.m[id], r = anwRolle(k, id), t = {elf:k.elf, rolle:k.rolle, ort:k.ort}, G = (k.geg && (k.geg.plan||k.geg.tk))||{}, b = BALANCE.anweisung, L = k.L;
  if(key==='w'){ const e = anwEignung(p, r, x);
    if(x==='vorn' && G.sw==='konter') return [-1, 'Der Gegner kontert und stößt in die Lücke hinter ihm.'];
    if(x==='vorn' && +G.pr===-1 && e>=0) return [1, 'Der Gegner steht tief, hinter ihm brennt wenig an.'];
    return [e, e>0 ? 'Das liegt ihm, den Weg kennt er.' : e<0 ? 'Dort fühlt er sich nicht wohl.' : 'Das kann er.']; }
  if(x==='hart') return L && L.gelb && L.gelb[id] ? [-1, 'Er hat schon Gelb gesehen.'] : p.rf ? [-1, 'Er kommt gerade erst von einer Verletzung zurück.'] : p.frische<60 ? [-1, 'Dafür fehlt ihm die Frische.'] : sfStufe(p,'zweikampf') ? [1, 'Er ist stark im Zweikampf.'] : [0, 'Bringt etwas mehr Druck.'];
  if(x==='ruhig') return L && L.gelb && L.gelb[id] ? [1, 'Er hat schon Gelb gesehen.'] : p.rf ? [1, 'Er kommt gerade erst von einer Verletzung zurück.'] : p.frische<60 ? [1, 'Er ist müde und spart so Kraft.'] : [0, 'Spart Kraft und Karten.'];
  if(x==='einfach') return L && L.min>=15 && tfVon(L,id)<=-0.04 ? [1, 'Er hat einen schlechten Tag.'] : L && L.min>=15 && tfVon(L,id)>=0.04 ? [-1, 'Er hat einen starken Tag, den nimmst du ihm damit.'] : [0, 'Lohnt sich, wenn er einen schlechten Tag erwischt.'];
  if(x==='schuss') return sfStufe(p,'freistoss') ? [1, 'Er hat eine gute Schusstechnik.'] : +G.pr===-1 ? [1, 'Gegen tief stehende Gegner hilft ein Schuss aus der Distanz.'] : [-1, 'Ihm fehlt die Schusstechnik.'];
  if(x==='dribbel'){ if(!k.geg) return [0, 'Hängt vom Gegenspieler ab.']; const q = anwDribbel(p, r, t, k.geg)-b.dribbelAb; return q>0.03 ? [1, 'Er ist seinen Gegenspielern überlegen.'] : q<-0.03 ? [-1, 'Seine Gegenspieler sind zu stark.'] : [0, 'Ein Duell auf Augenhöhe.']; }
  if(L && wirdGedeckt(L, k.s, id)) return [-1, 'Er wird eng gedeckt.'];
  const q = anwRegie(p, t)-b.regieAb; return q>0.03 ? [1, 'Er ist besser als seine Mitspieler.'] : q<-0.03 ? [-1, 'Andere sind besser als er.'] : [0, 'Er ist nicht besser als die anderen.'];
}
