// ================= Versuch: das laufende Spiel aus der Vogelperspektive =================
// Reine Anzeige: 22 Punkte und ein Ball bebildern, was die Spielberechnung in den Ticker schreibt. Hier wird nichts entschieden und nichts gespeichert.
// Zweikämpfe kommen aus L.zkNeu (js/engine.js): Wer dort verliert, wird hier überspielt. Zähler und Schwachstelle in der Pause bleiben auch ohne diese Datei.
// Das Bild dazu kommt in zwei Ansichten aus js/szenerie.js (Fernsehkamera, ganzes Stadion), die schlichte Ansicht von oben zeichnet vogelZeichnen.
// Wieder ausbauen: diese Datei, js/szenerie.js, den Block „Spielfeld“ in css/style.css, die Einträge in index.html, werkzeuge/bauen.py und README.md
// und in js/ui.js alle Zeilen mit „vogel“ (Knopf, Feld neben dem Ticker, uhrTick, uhrStart, Klick).
let vogelAn = (()=>{ try{ const x = localStorage.getItem('fm_spielfeld'); return x ? x==='1' : !matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return true; } })();
function vogelSetzen(an){ vogelAn = an; try{ localStorage.setItem('fm_spielfeld', an?'1':'0'); }catch(e){} }

const VOGEL = {bilder:30, pass:{1000:900, 500:650, 200:430}, szene:{1000:2800, 500:2000, 200:1100}, duell:{1000:1300, 500:950, 200:650}}; // Bilder je Sekunde; Dauer in ms je Tempo
const vogelDauer = art => VOGEL[art][tempo] || VOGEL[art][500];
let vogel = null; // {spiel, leute:{id:{s,x,y,…}}, ball, team, skript, lauf, …}, nur im Arbeitsspeicher

// ----- Farben: Der eigene Verein behält sein Trikot, der Gegner weicht bei ähnlichen Farben aus -----
function vogelFarben(h, g){
  const rgb = c => { const x = c.length===4 ? [...c.slice(1)].map(z=>z+z) : c.slice(1).match(/../g); return x.map(z=>parseInt(z,16)); };
  const abstand = (a,b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]); };
  const gastEigen = g.id===S.eigen, a = vereinsfarben(gastEigen ? g : h).t, b = vereinsfarben(gastEigen ? h : g).t;
  const gegner = [[b[0],b[1]],[b[1],b[0]],['#17181a','#fff'],['#f7d117','#17181a']].find(([f])=>abstand(f,a[0])>=130 && abstand(f,'#23884f')>=70);
  return gastEigen ? [gegner, [a[0],a[1]]] : [[a[0],a[1]], gegner];
}
function vogelHtml(){
  const sp = liveSpiel(S), v = [vereinVon(S,sp.h), vereinVon(S,sp.g)], f = vogelFarben(v[0], v[1]);
  const punkt = s => `<i style="background:${f[s][0]};border-color:${f[s][1]}"></i>`;
  if(raeumlich()) return `<div class="vogel raum"><div class="vogelfeld tv"><canvas id="vogelBild" role="img" aria-label="Spielfeld aus Sicht der Fernsehkamera"></canvas><b class="vogelruf" id="vogelRuf" hidden></b></div><div class="vogelkopf"><span>${punkt(0)}${esc(v[0].kurz)} ▸</span><span class="leise">${szLageText()}</span><span>◂ ${esc(v[1].kurz)}${punkt(1)}</span></div><p class="vogeltext leise" id="vogelText"></p></div>`;
  return `<div class="vogel"><div class="vogelkopf"><span>${punkt(0)}${esc(v[0].kurz)} ▸</span><span>◂ ${esc(v[1].kurz)}${punkt(1)}</span></div>
    <div class="vogelfeld"><svg viewBox="-3 -3 111 74" aria-hidden="true"><rect x="-3" y="-3" width="111" height="74" fill="#1d7f49"/>${[0,1,2,3,4,5].map(i=>`<rect x="${i*17.5}" y="-3" width="8.75" height="74" fill="#23884f"/>`).join('')}
    <g fill="none" stroke="#ffffffb0" stroke-width=".4"><path d="M0 0H105V68H0ZM52.5 0V68M0 13.8H16.5V54.2H0M105 13.8H88.5V54.2H105M0 24.8H5.5V43.2H0M105 24.8H99.5V43.2H105M0 1.8A1.8 1.8 0 0 0 1.8 0M103.2 0A1.8 1.8 0 0 0 105 1.8M0 66.2A1.8 1.8 0 0 1 1.8 68M103.2 68A1.8 1.8 0 0 1 105 66.2"/><circle cx="52.5" cy="34" r="9.15"/><path d="M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3"/><path d="M0 30.3H-2V37.7H0M105 30.3H107V37.7H105" stroke="#fff" stroke-width=".6"/></g>${[[0,0],[105,0],[0,68],[105,68]].map(([x,y])=>`<path d="M${x} ${y}v-2.6" stroke="#fff" stroke-width=".35"/><path d="M${x} ${y-2.6}l1.9 .7l-1.9 .7z" fill="#ffcf4d"/>`).join('')}</svg><canvas id="vogelBild" role="img" aria-label="Spielfeld von oben"></canvas>${feldSicht==='mix' ? raumHtml() : ''}<b class="vogelruf" id="vogelRuf" hidden></b></div><p class="vogeltext leise" id="vogelText"></p></div>`;
}

// ----- Orte: Tiefe 0 (eigenes Tor) bis 100 (gegnerisches Tor), q 0 (links) bis 1 (rechts). Heim spielt nach rechts -----
const vogelOrt = (s, tiefe, q) => s ? {x:105-tiefe*1.05, y:(1-q)*68} : {x:tiefe*1.05, y:q*68};
const vogelTiefe = (s, x) => (s ? 105-x : x)/1.05;

// Grundstellung aus Formation, Ausrichtung und Pressing; Ausgewechselte und Vom-Platz-Gestellte laufen zur Bank
let cvNr = 0; // zählt neu aufgebaute Seiten, damit die Textzeile danach wieder gefüllt wird
function vogelMannschaften(){
  const L = S.live.L, m = spielerMap(S), da = {};
  for(let s=0;s<2;s++){
    const orte = orteVon(L.elf[s].map(id=>m[id]), L.rolle[s], ortLive(L)[s]).orte, mann = (L.tk && L.tk[s].mann)||{}, zone = (L.tk && L.tk[s].zone)||{}, gruppen = {}, schub = 2.5*begrenzt(L.aus[s] + (L.tk ? +L.tk[s].pr : 0), -2, 2);
    L.elf[s].forEach(id=>{ const r = L.rolle[s][id] || m[id].pos; (gruppen[r] = gruppen[r]||[]).push(id); });
    for(const r in gruppen) gruppen[r].forEach((id,i,a)=>{
      const q = r[0]==='L' ? 0.12 : r[0]==='R' ? 0.88 : 0.5 + (i-(a.length-1)/2)*(a.length===2 ? 0.26 : 0.22), neu = ortLive(L)[s][id] ? orte[id] : null; // selbst verschobene Spieler stehen auch hier dort, wo du sie hinstellst
      const tiefe = r==='TW' ? 3 : 24 + schub + (FELD_Y.IV-(neu ? neu[1] : FELD_Y[r]))/(FELD_Y.IV-FELD_Y.ST)*38 + ({vorn:7, hinten:-6}[(anwAktiv(L.tk && L.tk[s], id, r)||{}).w]||0);
      const p = vogel.leute[id] || (vogel.leute[id] = Object.assign({id, s, ph:Math.random()*6.3}, vogel.neu ? vogelOrt(s, Math.min(tiefe,47), q) : {x:52.5, y:70}));
      const z = zone[id]; Object.assign(p, {rolle:r, q:neu ? neu[0]/100 : q, tiefe, mann:mann[id]||null, zone:z && (z[0] || z[1]) ? [z[0]/100, -z[1]*0.6] : null, name:m[id].name, gelb:!!(L.gelb && L.gelb[id]), tempo:0.55+0.45*m[id].frische/100, ab:false}); da[id] = 1;
    });
  }
  Object.values(vogel.leute).forEach(p=>{ if(!da[p.id]) p.ab = true; });
  vogel.neu = false;
  // Schwachstelle nur für menschlich geführte Teams: gelbes Namensschild auf dem Feld, Grund als Zeile darunter
  const sp = liveSpiel(S), x = [sp.h,sp.g].map((id,s)=> istMensch(S,id) ? schwachstelle(S,L,s) : null), t = $('vogelText');
  vogel.schwach = x.filter(Boolean).map(y=>vogel.leute[y.p.id]).filter(Boolean);
  const html = x.filter(Boolean).map(schwachText).join('<br>'); if(t && vogel.text!==html+cvNr){ vogel.text = html+cvNr; t.innerHTML = html; }
}
const vogelTeam = s => Object.values(vogel.leute).filter(p=>p.s===s && !p.ab && !p.weg);
const vogelTorwart = s => vogelTeam(s).find(p=>p.rolle==='TW');
const vogelNaechster = (liste, x, y) => liste.reduce((a,p)=>{ const d = Math.hypot(p.x-x,p.y-y); return !a || d<a[1] ? [p,d] : a; }, null);

// Ball auf den Weg bringen: zu einem Spieler (id) oder an einen festen Ort
function vogelPass(ziel, ms, bogen, kurve){ const b = vogel.ball; if(b.ziel && b.ziel.id && b.ziel!==ziel) b.ziel.kick = performance.now(); b.schuss = false; Object.assign(b, {vx:b.x, vy:b.y, ziel, t:0, ms, bogen:bogen||0, kurve:kurve||0}); if(ziel.id) vogel.team = ziel.s; }
function vogelSpielzug(){ // ruhiges Hin und Her nach Ballbesitz
  const L = S.live.L, b = vogel.ball, bb = L.st ? L.st.bb : [1,1], p0 = (bb[0]+3)/(bb[0]+bb[1]+6);
  const seite = Math.random()<0.3 ? (Math.random()<p0 ? 0 : 1) : vogel.team, eigen = vogelTeam(seite).filter(p=>p!==b.ziel);
  if(!eigen.length) return;
  if(seite!==vogel.team){ vogelPass(vogelNaechster(eigen, b.x, b.y)[0], vogelDauer('pass')*0.5); return; } // Ballverlust: der Nächste nimmt ihn mit
  // Spielweise prägt die Pässe, dazu ab und zu ein Seitenwechsel, ein Rückpass oder ein Lauf mit Ball
  const sw = L.tk ? L.tk[seite].sw : 'normal', laune = Math.random(), wer = b.ziel && b.ziel.id && b.ziel.s===seite ? b.ziel : null;
  if(wer && wer.rolle!=='TW' && laune<0.14){ vogel.lauf = {[wer.id]:vogelOrt(seite, begrenzt(vogelTiefe(seite,wer.x)+zufall(8,15), 10, 82), begrenzt(wer.q+zufall(-0.12,0.12),0.06,0.94))}; b.ruhe = -vogelDauer('pass')*0.5; return; }
  vogel.lauf = {};
  const weite = laune>0.88 ? 42 : sw==='kurzpass' ? 11 : sw==='konter' ? 26 : 17, vorn = laune>0.78 && laune<=0.88 ? 0.3 : sw==='konter' ? 2.2 : 1.4;
  const ziel = gewichtet(eigen.map(p=>{ const d = Math.hypot(p.x-b.x, p.y-b.y), vor = vogelTiefe(seite,p.x)-vogelTiefe(seite,b.x); return [p, (p.rolle==='TW'?0.15:1)*(vor>0?vorn:1)*(sw==='fluegel' && (p.q<0.2||p.q>0.8)?2:1)/(6+Math.abs(d-weite))]; }));
  const d = Math.hypot(ziel.x-b.x, ziel.y-b.y); vogelPass(ziel, vogelDauer('pass')*(0.45+d*0.008), d>32 ? 1.5 : 0);
}
// Ein Zweikampf: Anspiel, der Gegenspieler stellt sich in den Weg, dann ist einer vorbei oder der Ball weg. Der Verlierer bleibt kurz verblasst stehen
function vogelDuell(z, T){
  const [s, aid, did, sieg] = z, a = vogel.leute[aid], d = vogel.leute[did]; if(!a || !d || a.ab || d.ab) return [];
  let ort;
  return [[0, ()=>{ const t = begrenzt(vogelTiefe(s,a.x), 12, 80), q = s ? 1-a.y/68 : a.y/68; ort = [t,q]; vogel.lauf[d.id] = vogelOrt(s, t+5, q); vogel.lauf[a.id] = vogelOrt(s, t+1, q); vogelPass(a, T*0.35); }],
    [T*0.5, ()=>{ vogelBesiegt(sieg ? d : a, T);
      if(sieg){ vogel.lauf[a.id] = vogelOrt(s, Math.min(ort[0]+17,86), begrenzt(ort[1]+(ort[1]<0.5?0.07:-0.07),0.05,0.95)); vogel.lauf[d.id] = {x:d.x, y:d.y}; }
      else { vogelPass(d, T*0.12); vogel.lauf[a.id] = {x:a.x, y:a.y}; vogel.lauf[d.id] = vogelOrt(s, ort[0]-6, ort[1]); } }], [T, ()=>{}]];
}
const vogelBesiegt = (p, T) => { p.blass = performance.now()+T*0.9; };

// ----- Szenen aus dem Ticker -----
// Ausgang je Torchance, passend zur Reihenfolge von TEXTE.chance in js/daten.js
const VOGEL_CHANCE = ['drueber','gehalten','pfosten','vorbei','geblockt','vorbei','vorbei','gehalten'];
// Dasselbe nach Standards, passend zu TEXTE.standard (js/daten.js)
const STD_AUSGANG = {chance:{ecke:['vorbei','gehalten','pfosten','geblockt'], frei:['vorbei','gehalten','pfosten','drueber']}, szene:{ecke:['geklaert','gefangen','zuweit']}};
const vogelAusgang = e => { const a = stdArt(e); return a ? (STD_AUSGANG[e[1]][a]||[])[e[4]-STD_AB[a]] : VOGEL_CHANCE[e[4]]; };
// Banner über dem Feld, damit ein Standard sofort zu erkennen ist
function vogelRuf(was, p, art){ const e = $('vogelRuf'); if(!e) return; e.hidden = !was; e.className = 'vogelruf '+(art||''); if(was) e.innerHTML = `${was}<span>${esc(p.name)}</span>`; }
// Ecke: Der Schütze läuft zur Fahne, im Strafraum sucht sich jeder seinen Gegenspieler, dann fliegt der Ball herein. fern: hintere Ecke, nur sie ist in der 3D-Szene ganz im Bild
function vogelEcke(s, schuetze, ziel, punkt, T, fern){
  const q = fern ? (s ? 0.985 : 0.015) : Math.random()<0.5 ? 0.015 : 0.985, seite = q<0.5 ? -1 : 1, lauf = (p, tiefe, quer) => { vogel.lauf[p.id] = vogelOrt(s, tiefe, quer); };
  const gross = p => ({IV:3, ST:3, OM:2, DM:2}[p.rolle]||1), vorn = vogelTeam(s).filter(p=>p.rolle!=='TW' && p!==schuetze).sort((a,b)=>(b===ziel)-(a===ziel) || gross(b)-gross(a)), hinten = vogelTeam(1-s).filter(p=>p.rolle!=='TW').sort((a,b)=>gross(b)-gross(a));
  const platz = [[88.5,0.5],[90,0.40],[90.5,0.60],[86,0.44],[86,0.57],[92.5,0.5]], box = vorn.slice(0,6), mann = hinten.slice(0,box.length), rest = hinten.slice(box.length);
  return [[0, ()=>{ vogel.name = schuetze; vogel.standard = {art:'ecke', ort:vogelOrt(s, 100, q)}; vogelRuf('Ecke', schuetze); vogelPass(vogelOrt(s, 99.7, q), T*0.1);
      lauf(schuetze, 98.5, q+seite*0.03); box.forEach((p,i)=>lauf(p, ...platz[i])); mann.forEach((p,i)=>lauf(p, platz[i][0]+2.4, platz[i][1]+seite*0.02));
      vorn.slice(6).forEach((p,i)=>lauf(p, 74-i*14, 0.5+(i%2 ? 0.14 : -0.1))); rest.forEach((p,i)=> i===0 ? lauf(p, 98, 0.5+seite*0.055) : i===1 ? lauf(p, 95.5, 0.5+seite*0.13) : lauf(p, 70-i*5, 0.4+i*0.05));
      const tw = vogelTorwart(1-s); if(tw) lauf(tw, 98.6, 0.5); }],
    [T*0.4, ()=>{ lauf(schuetze, 99.6, q); }],
    [T*0.48, ()=>{ schuetze.kick = performance.now(); vogel.name = ziel; if(vogel.in3d) $('raumSzene').classList.add('nah'); vogelPass(punkt, T*0.25, 2.6, (s ? -1 : 1)*seite*-4.5);
      box.forEach((p,i)=>{ if(p!==ziel) lauf(p, platz[i][0]+4, platz[i][1]-seite*0.015); }); if(ziel && ziel.s===s) vogel.lauf[ziel.id] = punkt; }]];
}
// Geklärte Ecke: Kopfball der Abwehr, Torwart fängt oder der Ball segelt über alle hinweg
function vogelEckeOhne(e, T){
  const s = e[2], sch = vogel.leute[e[7]||e[3]], aus = vogelAusgang(e), tw = vogelTorwart(1-s); if(!sch || sch.ab) return [];
  const abwehr = vogelTeam(1-s).filter(p=>p.rolle!=='TW'), held = aus==='gefangen' && tw || abwehr.find(p=>p.rolle==='IV') || abwehr[0]; if(!held) return [];
  const punkt = aus==='gefangen' ? vogelOrt(s, 96.3, 0.5) : aus==='zuweit' ? vogelOrt(s, 90, 0.5) : vogelOrt(s, 93.5, 0.48), x = vogelEcke(s, sch, aus==='zuweit' ? null : held, punkt, T, false);
  if(aus==='zuweit'){ x[2][1] = (alt=>()=>{ alt(); const b = vogel.ball, o = vogel.standard.ort, y = 68-o.y; vogelPass({x:vogelOrt(s, 86, 0).x, y:y<34 ? -2 : 70}, T*0.42, 3, 0); vogel.name = sch; })(x[2][1]); return [...x, [T, ()=>{}]]; }
  return [...x, [T*0.6, ()=>{ vogel.lauf[held.id] = punkt; }], [T*0.73, ()=>{ if(aus==='gefangen') vogelPass(held, T*0.05); else { held.sprung = performance.now(); vogelPass(vogelOrt(s, 70, zufall(0.25,0.75)), T*0.24, 1.6); } }], [T, ()=>{}]];
}
function vogelAngriff(e, T, in3d){ // liefert Schritte [Zeitpunkt, Handlung]
  const s = e[2], sch = vogel.leute[e[3]], elfer = e[1]==='elfer', tor = e[1]==='tor' || e[1]==='aberkannt' || (elfer && e[4]);
  if(!sch || sch.ab) return [];
  const std = stdArt(e) || (elfer ? 'elfer' : e[1]==='chance' && e[4]===6 ? 'frei' : null), ausgang = tor ? 'tor' : elfer ? 'gehalten' : vogelAusgang(e) || 'vorbei', eck = Math.random()<0.5 ? -1 : 1;
  const fern = e[1]==='chance' && (e[4]===0 || e[4]===6), punkt = vogelOrt(s, elfer ? 89.5 : fern ? 81 : zufall(89,93), elfer ? 0.5 : zufall(0.42,0.58));
  const schuss = () => { const tw = vogelTorwart(1-s), ziel = ausgang==='tor' ? vogelOrt(s, 101.4, 0.5+eck*0.035) : ausgang==='gehalten' ? vogelOrt(s, 98.5, 0.5+eck*0.03) : ausgang==='geblockt' ? vogelOrt(s, 95, 0.5+eck*0.05)
      : ausgang==='pfosten' ? vogelOrt(s, 100, 0.5+eck*0.055) : vogelOrt(s, 102.4, 0.5+eck*(ausgang==='drueber' ? 0.03 : 0.085));
    if(std==='ecke') sch.sprung = performance.now();
    vogelPass(ziel, T*0.14, ausgang==='drueber' ? 2 : std==='frei' ? 1.1 : 0, std==='frei' ? eck*2.5*(s ? -1 : 1) : 0);
    vogel.ball.schuss = true; sch.kick = performance.now();
    if(tw) tw.hecht = {t:performance.now()+T*0.04, ms:T*0.24, y:ziel.y-tw.y};
    if(tw) vogel.lauf[tw.id] = ausgang==='gehalten' ? ziel : vogelOrt(s, 98.5, 0.5-(tor?eck:-eck)*0.02); };
  const schluss = () => { if(tor){ vogelRuf(); vogel.jubel = sch; return; } if(ausgang==='pfosten') vogelPass(vogelOrt(s, 88, 0.5+eck*0.2), T*0.2); };
  vogel.name = sch;
  const lauf = (p, tiefe, q) => { vogel.lauf[p.id] = vogelOrt(s, tiefe, q); }, ende = [[T*0.74, schuss], [T*0.88, schluss]];
  if(elfer) return [[0, ()=>{ vogelRuf('Elfmeter', sch); lauf(sch, 86, 0.5); vogel.elfer = s; vogelPass(punkt, T*0.2); }], [T*0.6, ()=>{ vogel.lauf[sch.id] = punkt; }], ...ende];
  const flanke = vogel.leute[e[7]]; if(std==='ecke' && flanke && !flanke.ab && flanke!==sch) return [...vogelEcke(s, flanke, sch, vogelOrt(s, zufall(92,94), 0.5+eck*zufall(0.01,0.06)), T, in3d), ...ende];
  // Wer spielt mit: Aufbau aus dem Mittelfeld, Vorlage, dazu der überspielte Gegenspieler aus der Spielberechnung
  const andere = vogelTeam(s).filter(p=>p!==sch && p.rolle!=='TW'), mf = andere.filter(p=>GRUPPE[p.rolle]==='MF'), auf = mf.length ? wahl(mf) : andere[0];
  const zk = (S.live.L.zkNeu||[]).find(z=>z[4] && z[0]===s && !z.gezeigt), rest = andere.filter(p=>p!==auf), aussen = rest.filter(p=>p.q<0.3 || p.q>0.7);
  if(zk) zk.gezeigt = true;
  const vor = zk && rest.find(p=>p.id===zk[1]) || (rest.length ? wahl(rest) : auf), opfer = zk && vogel.leute[zk[2]] && !vogel.leute[zk[2]].ab ? vogel.leute[zk[2]] : null;
  if(!auf) return [[0, ()=>{ vogel.lauf[sch.id] = punkt; vogelPass(sch, T*0.3); }], ...ende];
  // Der Gegenspieler steht im Weg und wird stehen gelassen
  const stellen = (tiefe, q) => { if(opfer) lauf(opfer, tiefe, q); }, vorbei = () => { if(opfer){ vogel.lauf[opfer.id] = {x:opfer.x, y:opfer.y}; vogelBesiegt(opfer, T*0.5); } };
  const sw = S.live.L.tk ? S.live.L.tk[s].sw : 'normal', frei = gewichtet([['steil', sw==='konter'?4:1], ['doppel', sw==='kurzpass'?3:1], ['solo',1], ['flanke', sw==='fluegel'?4:1], ['kombi', sw==='kurzpass'?3:1]]);
  const art = std==='frei' ? 'freistoss' : std==='ecke' ? 'ecke' : (e[1]==='tor' ? VOGEL_TORART : e[1]==='chance' ? VOGEL_CHANCENART : [])[e[4]] || frei, q0 = begrenzt(sch.q, 0.25, 0.75), sq = eck<0 ? 0.1 : 0.9;
  const ZUG = {
    fern: () => [[0, ()=>{ lauf(sch, 74, q0); stellen(80, q0); vogelPass(auf, T*0.22); }], [T*0.32, ()=> vogelPass(sch, T*0.18)], [T*0.55, ()=>{ vorbei(); vogel.lauf[sch.id] = vogelOrt(s, 81, 0.5+(q0-0.5)*0.5); }]],
    steil: () => [[0, ()=>{ lauf(sch, 70, q0); stellen(74, q0); vogelPass(auf, T*0.25); }], [T*0.38, ()=>{ vogel.lauf[sch.id] = punkt; vorbei(); }], [T*0.44, ()=> vogelPass(sch, T*0.26)]],
    doppel: () => [[0, ()=>{ lauf(sch, 72, q0); lauf(vor, 82, 1-q0); stellen(79, q0); vogelPass(sch, T*0.2); }], [T*0.3, ()=>{ vogelPass(vor, T*0.14); vogel.lauf[sch.id] = punkt; vorbei(); }], [T*0.54, ()=> vogelPass(sch, T*0.14)]],
    solo: () => [[0, ()=>{ lauf(sch, 62, q0); stellen(74, q0); vogelPass(sch, T*0.22); }], [T*0.28, ()=> lauf(sch, 72, q0)], [T*0.46, ()=>{ vorbei(); vogel.lauf[sch.id] = punkt; }]],
    flanke: () => { const f = aussen.includes(vor) ? vor : aussen.length ? wahl(aussen) : vor, q = f.q<0.5 ? 0.08 : 0.92;
      return [[0, ()=>{ lauf(f, 76, q); lauf(sch, 80, q0); stellen(84, q); vogelPass(auf, T*0.16); }], [T*0.2, ()=> vogelPass(f, T*0.18)], [T*0.42, ()=>{ lauf(f, 93, q); vorbei(); }], [T*0.52, ()=>{ vogel.lauf[sch.id] = punkt; vogelPass(sch, T*0.2, 2); }]]; },
    kombi: () => [[0, ()=>{ lauf(vor, 74, vor.q); lauf(sch, 80, q0); stellen(80, vor.q); vogelPass(auf, T*0.14); }], [T*0.18, ()=> vogelPass(vor, T*0.13)], [T*0.34, ()=>{ lauf(auf, 82, 1-q0); vogelPass(auf, T*0.13); vorbei(); }], [T*0.52, ()=>{ vogel.lauf[sch.id] = punkt; vogelPass(sch, T*0.14); }]],
    ecke: () => [[0, ()=>{ lauf(vor, 99, sq<0.5?0.01:0.99); lauf(sch, 86, 0.5); lauf(auf, 88, 0.4); vogelPass(vogelOrt(s, 99.6, sq<0.5?0.01:0.99), T*0.2); }], [T*0.5, ()=>{ vogel.lauf[sch.id] = punkt; vogelPass(sch, T*0.22, 2); }]],
    freistoss: () => [[0, ()=>{ vogelRuf('Freistoß', sch); vogel.standard = {art:'frei', ort:vogelOrt(s, 78, q0)}; if(vor!==auf) lauf(vor, 90, 0.5-(q0-0.5)*0.8); lauf(auf, 86, 0.5-(q0-0.5)*0.4); lauf(sch, 72, q0); vogelPass(vogelOrt(s, 78, q0), T*0.2); vogelTeam(1-s).filter(p=>p.rolle!=='TW').slice(0,4).forEach((p,i)=> lauf(p, 87, 0.5+(q0-0.5)*0.6+(i-1.5)*0.036)); }], [T*0.6, ()=> lauf(sch, 77, q0)]],
    abstauber: () => [[0, ()=>{ lauf(vor, 80, 1-q0); lauf(sch, 86, q0); stellen(84, 1-q0); vogelPass(vor, T*0.2); }], [T*0.32, vorbei], [T*0.4, ()=>{ const tw = vogelTorwart(1-s), o = vogelOrt(s, 97, 0.5-eck*0.04); if(tw) vogel.lauf[tw.id] = o; vogelPass(o, T*0.13); }], [T*0.55, ()=>{ vogel.lauf[sch.id] = punkt; vogelPass(punkt, T*0.13); }]]};
  return [...ZUG[art](), ...ende];
}
// Passend zur Reihenfolge von TEXTE.tor und TEXTE.chance; leer heißt: je nach Spielweise
const VOGEL_TORART = ['steil','','fern','flanke','abstauber','kombi','solo'], VOGEL_CHANCENART = ['fern','','','ecke','','steil','freistoss','flanke'];
// Neue Tickermeldungen einer Minute zeigen. Liefert die Millisekunden, die Anzeigetafel und Ticker noch warten, damit das Feld nichts verspätet zeigt
function vogelSzene(neu){
  if(!vogelAn || !vogel || !$('vogelBild') || document.hidden) return 0;
  const anstoss = vogel.jubel, laeuft = vogel.skript && vogel.skript.duell ? vogel.skript : null, laufend = vogel.lauf; vogelRuhe(); vogelMannschaften();
  if(anstoss){ // nach einem Tor stehen alle wieder in der eigenen Hälfte, der Gegner stößt an
    vogel.anstoss = performance.now()+vogelDauer('pass'); Object.assign(vogel.ball, {x:52.5, y:34, t:1});
    const st = vogelTeam(1-anstoss.s).sort((a,b)=>b.tiefe-a.tiefe)[0]; if(st) vogelPass(st, 200); }
  let warten = 0; const T = vogelDauer('szene'), skript = [];
  neu.forEach(e=>{ const p = istPlatzverweis(e) && vogel.leute[e[3]]; if(p) p.ab = false; }); // steht bis zu seiner Szene noch auf dem Platz
  neu.forEach(e=>{
    if(['tor','chance','elfer','aberkannt'].includes(e[1])){ const start = warten, in3d = raumWichtig(e), std = stdArt(e) || e[1]==='elfer', dauer = std ? T*1.7 : in3d ? T*1.35 : T, zug = vogelAngriff(e, dauer, in3d);
      if(zug.length){ skript.push([start, ()=>{ vogelRuf(); vogel.standard = null; if(in3d) raumAn(e[2], stdArt(e)==='ecke'); else raumAus(); }]); zug.forEach(([t,f])=> skript.push([start+t, f])); warten = start+dauer; } }
    else if(e[1]==='szene' && stdArt(e)){ const start = warten, dauer = T*1.5, zug = vogelEckeOhne(e, dauer); if(zug.length){ zug.forEach(([t,f])=> skript.push([start+t, f])); skript.push([start+dauer, ()=>{ vogelRuf(); vogel.standard = null; }]); warten = start+dauer; } }
    else if(e[1]==='szene'){ const p = vogel.leute[e[3]]; if(p && !p.ab) skript.push([warten, ()=>{
      if(e[4]===2){ vogelPass(vogelOrt(p.s, 100, Math.random()<0.5?0.01:0.99), T*0.3); return; } // Ecke
      if(e[4]===5 || e[4]===10) vogel.lauf[p.id] = vogelOrt(p.s, 88, e[4]===5 ? 0.5 : p.q<0.5 ? 0.08 : 0.92);
      vogelPass(p, T*0.25); }]); }
    else if(istPlatzverweis(e)){ const p = vogel.leute[e[3]], start = warten, dauer = PLATZ.dauer[tempo] || PLATZ.dauer[500], zug = platzSzene(e, dauer); if(!p) return; // js/platzverweis.js
      p.weg = true; if(!zug.length){ p.ab = true; return; }
      skript.push([start, raumAus]); zug.forEach(([t,f])=> skript.push([start+t, f])); warten = start+dauer; }
    else if(e[1]==='karte'){ const p = vogel.leute[e[3]]; if(p) skript.push([warten, ()=>{ vogel.karte = {p, f:'#f2c21a'}; }]); }
  });
  // In ruhigen Minuten ein Zweikampf, wenn der letzte schon vorbei ist
  if(!skript.length && !anstoss){ const z = (S.live.L.zkNeu||[]).find(z=>!z[4]);
    if(laeuft){ vogel.skript = laeuft; vogel.lauf = laufend; } else if(z) skript.push(...vogelDuell(z, vogelDauer('duell'))); }
  if(skript.length) vogel.skript = {start:performance.now(), schritte:skript, ende:Math.max(warten, warten ? 0 : vogelDauer('duell')), duell:!warten && skript.length===3};
  return warten;
}
function vogelRuhe(){ platzEnde(); raumAus(); vogelRuf(); Object.assign(vogel, {standard:null, skript:null, lauf:{}, jubel:null, name:null, karte:null, elfer:null, anstoss:0}); }

// ----- Bewegung und Zeichnen -----
function vogelBewegen(jetzt, dt){
  const V = vogel, b = V.ball, k = V.skript;
  if(k){ const t = jetzt-k.start; while(k.schritte.length && k.schritte[0][0]<=t) k.schritte.shift()[1]();
    if(t>k.ende && !k.schritte.length && !V.jubel){ V.skript = null; V.lauf = {}; V.name = null; V.elfer = null; V.standard = null; vogelRuf(); b.t = 1; b.ruhe = 0; } }
  if(b.t<1){ b.t = Math.min(1, b.t+dt/b.ms); const w = 1-(1-b.t)*(1-b.t); b.x = b.vx+(b.ziel.x-b.vx)*w; b.y = b.vy+(b.ziel.y-b.vy)*w; b.ruhe = 0;
    if(b.kurve){ const dx = b.ziel.x-b.vx, dy = b.ziel.y-b.vy, l = Math.hypot(dx,dy)||1, k = Math.sin(Math.PI*w)*b.kurve; b.x -= dy/l*k; b.y += dx/l*k; } } // angeschnittener Ball
  else { if(b.ziel && b.ziel.id){ const r = b.ziel.s ? -1.3 : 1.3; b.x += (b.ziel.x+r-b.x)*Math.min(1,dt/60); b.y += (b.ziel.y+0.6-b.y)*Math.min(1,dt/60); }
    if(!V.skript && !V.jubel && (b.ruhe += dt) > vogelDauer('pass')*0.4){ vogelSpielzug(); b.ruhe = 0; } }
  const jagd = [0,1].map(s=>{ if(s===V.team || V.elfer!==null || V.standard || V.jubel || V.platz) return null; const n = vogelNaechster(vogelTeam(s).filter(p=>p.rolle!=='TW'), b.x, b.y); return n && n[0]; });
  const zug = 1-Math.exp(-dt/(V.skript||V.jubel ? 260 : 520));
  platzSchiri(dt);
  for(const id in V.leute){ const p = V.leute[id];
    if(platzBewegen(p, dt)) continue;
    if(p.ab){ const d = 70-p.y; p.x += (52.5-p.x)*zug*0.5; p.y += d*zug*0.5; if(d<1) delete V.leute[id]; continue; }
    const bt = vogelTiefe(p.s, b.x); let z;
    if(p.rolle==='TW') z = {x:vogelOrt(p.s, 3+Math.max(0,bt-50)*0.12, 0).x, y:34+(b.y-34)*0.15};
    else { z = vogelOrt(p.s, jetzt<V.anstoss ? Math.min(p.tiefe,48) : begrenzt(p.tiefe+(bt-50)*0.42, 6, 93), p.q); z.y += (b.y-z.y)*0.18;
      if(V.team!==p.s){ // beim Verteidigen: zum Gegenspieler oder in die verschobene Zone
        const er = p.mann && V.leute[p.mann]; if(er && !er.ab) z = {x:er.x+(p.s ? 2 : -2), y:er.y+(34-er.y)*0.06};
        else if(p.zone){ const w = vogelOrt(p.s, begrenzt(vogelTiefe(p.s,z.x)+p.zone[1], 6, 93), 0.5); z = {x:w.x, y:z.y+(p.s ? -1 : 1)*p.zone[0]*68}; } } }
    if(V.elfer!==null && p.rolle!=='TW') z.x = V.elfer ? Math.max(z.x, 19) : Math.min(z.x, 86);
    if(jagd[p.s]===p){ z.x += (b.x-z.x)*0.6; z.y += (b.y-z.y)*0.6; }
    if(V.jubel && V.jubel.s===p.s && p.rolle!=='TW'){ const w = p.ph, e = vogelOrt(p.s, 93, 0.14); z = p===V.jubel ? e : {x:e.x+Math.cos(w)*6, y:e.y+Math.sin(w)*5}; }
    else if(V.lauf[id]) z = V.lauf[id];
    platzAbstand(z);
    if(p.rolle==='TW' && vogelTiefe(p.s, z.x)>16) z = {x:vogelOrt(p.s, 16, 0).x, y:z.y}; // der Torwart verlässt seinen Strafraum nie
    const w = zug*p.tempo; p.x += (z.x+Math.sin(jetzt/900+p.ph)*0.9-p.x)*w; p.y += (z.y+Math.cos(jetzt/1100+p.ph)*0.9-p.y)*w;
  }
}
function vogelZeichnen(c, B, jetzt){
  const e = B.breite/111, X = x => (x+3)*e, Y = y => (y+3)*e, b = vogel.ball, r = B.r;
  c.clearRect(0, 0, B.breite, B.breite*74/111);
  // Standard: pulsierender Ring am ruhenden Ball, danach die Flugbahn
  const st = vogel.standard; if(st){
    if(Math.hypot(b.x-st.ort.x, b.y-st.ort.y)<2.5){ const w = (jetzt%900)/900; c.strokeStyle = `rgba(255,207,77,${1-w})`; c.lineWidth = 3; c.beginPath(); c.arc(X(st.ort.x), Y(st.ort.y), r*(1+1.8*w), 0, 6.3); c.stroke(); }
    if(b.t<1 && b.bogen>1){ const dx = b.ziel.x-b.vx, dy = b.ziel.y-b.vy, l = Math.hypot(dx,dy)||1, w = 1-(1-b.t)*(1-b.t); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.setLineDash([5,5]); c.beginPath();
      for(let i=0;i<=14;i++){ const n = w*i/14, k = Math.sin(Math.PI*n)*b.kurve; c.lineTo(X(b.vx+dx*n-dy/l*k), Y(b.vy+dy*n+dx/l*k-Math.sin(Math.PI*(1-Math.sqrt(1-n)))*b.bogen)); } c.stroke(); c.setLineDash([]); } }
  for(const id in vogel.leute){ const p = vogel.leute[id]; c.globalAlpha = p.blass>jetzt ? 0.4 : 1; c.drawImage(B.punkt[p.s], X(p.x)-r-2, Y(p.y)-r-2, 2*r+4, 2*r+4); }
  c.globalAlpha = 1;
  for(const id in vogel.leute){ const p = vogel.leute[id]; if(p.gelb && !p.ab){ const x = X(p.x)+r*0.55, y = Y(p.y)-r*1.75, w = Math.max(5, r*0.85), h = w*1.4; c.fillStyle = '#0b2417'; c.fillRect(x-1, y-1, w+2, h+2); c.fillStyle = '#ffd21f'; c.fillRect(x, y, w, h); } } // Verwarnte tragen eine kleine Karte
  const k = vogel.karte; if(vogel.platz) platzZeichnen(c, X, Y, r, jetzt); else if(k){ c.fillStyle = k.f; c.fillRect(X(k.p.x)+r*0.6, Y(k.p.y)-r*2.4, r*1.1, r*1.6); }
  const schild = (p, grund, schrift) => { c.font = `600 ${B.schrift}px Barlow,sans-serif`; c.textAlign = 'center'; const w = c.measureText(p.name).width/2+4, x = begrenzt(X(p.x), w, B.breite-w), y = Y(p.y)+r+3;
    c.fillStyle = grund; c.fillRect(x-w, y, 2*w, B.schrift+5); c.fillStyle = schrift; c.fillText(p.name, x, y+B.schrift); };
  (vogel.schwach||[]).forEach(p=>{ if(p!==vogel.name && !p.ab) schild(p, '#ffcf4d', '#1d1500'); });
  if(vogel.name) schild(vogel.name, '#082316', '#fff');
  const h = b.t<1 ? Math.sin(Math.PI*b.t)*b.bogen : 0, br = Math.max(3.6, r*0.56)*(1+h*0.4);
  c.beginPath(); c.arc(X(b.x), Y(b.y-h), br, 0, 6.3); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#0b2417'; c.stroke();
}
// Nach dem Zeichnen der Seite aufrufen. Die Schleife endet von selbst, sobald die Uhr steht oder das Bild nicht mehr auf der Seite ist
function vogelStart(){
  szMess = [];
  const cv = $('vogelBild'); if(!cv || !uhr || !S.live) return;
  const sp = liveSpiel(S), spiel = `${S.saison}-${S.live.pk ? S.live.w||'pokal' : 'liga'}-${S.live.i}`, f = vogelFarben(vereinVon(S,sp.h), vereinVon(S,sp.g));
  if(!vogel || vogel.spiel!==spiel || S.live.L.min===0) vogel = {spiel, neu:true, leute:{}, team:0, ball:{x:52.5, y:34, vx:52.5, vy:34, t:1, ms:1, bogen:0, ruhe:0, ziel:null}};
  if(vogel.jubel) Object.assign(vogel.ball, {x:52.5, y:34, t:1, ziel:null});
  cvNr++; vogelRuhe(); vogelMannschaften();
  const dpr = Math.min(window.devicePixelRatio||1, 2), c = cv.getContext('2d'), B = {};
  const messen = () => { B.breite = cv.clientWidth; cv.width = Math.round(B.breite*dpr); cv.height = Math.round(B.breite*74/111*dpr); c.setTransform(dpr,0,0,dpr,0,0);
    B.r = Math.max(5, B.breite*0.0125); B.schrift = B.breite<500 ? 12 : 14;
    B.punkt = f.map(([innen,rand])=>{ const o = document.createElement('canvas'), g = o.getContext('2d'), m = B.r+2; o.width = o.height = Math.ceil(2*m*dpr); g.scale(dpr,dpr);
      [[B.r+1,'#0b2417'],[B.r,rand],[B.r*0.72,innen]].forEach(([q,x])=>{ g.beginPath(); g.arc(m,m,q,0,6.3); g.fillStyle = x; g.fill(); }); return o; }); };
  vogel.in3d = false; vogel.raum = feldSicht==='mix' ? raumAufbauen(f) : null;
  let B3 = raeumlich() ? szAufbauen(cv, f, szSparsam) : null; if(!B3) messen();
  let zuletzt = performance.now(), breit = window.innerWidth;
  const bild = jetzt => {
    if(!uhr || !cv.isConnected) return;
    requestAnimationFrame(bild);
    const dt = jetzt-zuletzt; if(dt < 1000/VOGEL.bilder-4) return;
    zuletzt = jetzt;
    if(window.innerWidth!==breit){ breit = window.innerWidth; if(B3) B3 = szAufbauen(cv, f, szSparsam); else { messen(); raumAus(); vogel.raum = feldSicht==='mix' ? raumAufbauen(f) : null; } }
    vogelBewegen(jetzt, Math.min(dt,120));
    if(vogel.in3d && vogel.raum){ raumZeichnen(vogel.nah || vogel.raum, jetzt, dt); return; }
    if(!B3){ vogelZeichnen(c, B, jetzt); if(vogel.raum) szVorwaermen(vogel.raum); return; }
    szZeichnen(B3, jetzt, dt);
    if(szTempo(dt)){ if(raeumlich()) B3 = szAufbauen(cv, f, szSparsam); else { uhrStop(); uhrStart(); } }
  };
  requestAnimationFrame(bild);
}
