// ================= Platzverweis im laufenden Spiel: Foul, Schiedsrichter, Karte groß im Bild, Abgang =================
// Reine Anzeige. Die Entscheidung fällt in js/engine.js, dort ist der Spieler beim Zeigen der Szene schon aus der Elf gestrichen. Deshalb bleibt er hier
// bis zum Ende der Szene auf dem Rasen (p.weg: spielt nicht mehr mit, p.ab: läuft zur Bank).
const PLATZ = {dauer:{1000:5600, 500:4800, 200:3600}, breit:24, breitHandy:19, fein:26}; // Dauer in ms je Tempo, Bildausschnitt der Nahaufnahme in Metern, Feinheit der Figuren
// Der Grund hängt fest an Minute und Spieler, damit Ticker, Einblendung und Bild dasselbe erzählen und der Spielbericht dabei bleibt
const PLATZ_GRUND = {
  graetsche:{kurz:'Grobes Foul', r:'Mit gestrecktem Bein in den Gegenspieler, da gibt es keine zwei Meinungen.', gr:'Wieder kommt er mit der Grätsche zu spät.'},
  notbremse:{kurz:'Notbremse', r:'Eine Notbremse, der Schiedsrichter zögert keine Sekunde.', gr:''},
  halten:{kurz:'Trikot gezogen', r:'', gr:'Er zieht am Trikot, obwohl er schon verwarnt ist.'},
  ball:{kurz:'Ball weggeschlagen', r:'', gr:'Er drischt vor Ärger den Ball weg, obwohl er schon verwarnt ist.'}};
function platzGrund(e, p){
  const x = festerZufall(`${e[0]}|${e[3]}|karte`)(), g = p ? GRUPPE[p.pos] : 'MF';
  if(e[4]==='gr') return g==='TW' ? 'ball' : x<0.4 ? 'graetsche' : x<0.75 ? 'halten' : 'ball';
  return g==='TW' || (g!=='ST' && x<0.5) ? 'notbremse' : 'graetsche';
}
const istPlatzverweis = e => e[1]==='karte' && e[4]!=='g';

// Schritte der Szene [Zeitpunkt, Handlung], gleiche Bauart wie vogelAngriff
function platzSzene(e, T){
  const p = vogel.leute[e[3]], s = e[2], grund = platzGrund(e, spielerMap(S)[e[3]]), gr = e[4]==='gr'; if(!p) return [];
  const o = (vogelNaechster(vogelTeam(1-s).filter(x=>x.rolle!=='TW'), p.x, p.y)||[])[0]; if(!o) return [];
  const tiefe = p.rolle==='TW' ? 13 : grund==='notbremse' ? 24 : begrenzt(p.tiefe, 24, 36), q = begrenzt(p.q, 0.36, 0.64), ort = vogelOrt(s, tiefe, q), vor = s ? 1 : -1; // vor: Laufrichtung des Gefoulten
  const zu = (x, dx, dy) => { vogel.lauf[x.id] = {x:ort.x+dx*vor, y:ort.y+dy}; }, pose = (x, h, w) => { x.pose = h===null ? null : {h, w}; };
  const karte = (f, zwei) => { vogel.karte = {p, f, zwei, ab:performance.now()}; };
  return [
    [0, ()=>{ vogelRuf(); p.ab = false; vogel.standard = null; vogel.name = null; vogel.platz = {p, o, ort, s, seit:performance.now()};
      zu(o, -5, -0.4); if(p.rolle==='TW') zu(p, 6, 0.6); else zu(p, -8.5, 1.2); vogelPass(o, T*0.1); }],
    [T*0.13, ()=>{ const r = vogel.sr = vogel.sr || {ph:0}; r.x = ort.x-11*vor; r.y = ort.y-5; if(vogel.raum) platzNah(ort, s); zu(o, 1.2, 0); zu(p, p.rolle==='TW' ? 1.8 : -0.9, 0.7); }],
    [T*0.23, ()=>{ if(grund==='graetsche' || p.rolle==='TW' && grund==='notbremse') pose(p, SZ_POSE.boden, vor>0 ? 0 : Math.PI); }],
    [T*0.26, ()=>{ if(grund==='ball'){ p.kick = performance.now(); vogelPass({x:ort.x-24*vor, y:ort.y-20}, T*0.16, 2.4); return; }
      pose(o, SZ_POSE.boden, vor>0 ? 0 : Math.PI); zu(o, 2.2, 0.1); vogelPass({x:ort.x+4.5*vor, y:ort.y-2.4}, T*0.12); }],
    [T*0.33, ()=>{ vogelRuf(PLATZ_GRUND[grund].kurz, p); vogel.platz.pfiff = true; }],
    [T*0.43, ()=>{ pose(p, SZ_POSE.frust, Math.PI/2); zu(p, -1.4, 0.8); platzHeran(); }],
    [T*0.5, ()=>{ if(gr) karte('#f2c21a'); else { karte('#e0281c'); vogelRuf('Rote Karte', p, 'rot'); } }],
    [T*0.62, ()=>{ if(gr){ karte('#e0281c', true); vogelRuf('Gelb-Rot', p, 'gelbrot'); } }],
    [T*0.8, ()=>{ pose(p, null); vogel.platz.geht = true; if(grund!=='ball') pose(o, null); }],
    [T, ()=>{ platzEnde(); }]];
}
function platzEnde(){ if(!vogel) return; const X = vogel.platz; if(X){ X.p.ab = true; X.p.pose = X.o.pose = null; } vogel.platz = null; vogel.karte = null; vogel.nah = null; vogelRuf(); raumAus(); }

// Bewegung während der Szene. Liefert true, wenn der Spieler damit fertig ist
function platzBewegen(p, dt){
  const X = vogel.platz; if(!X) return false;
  if(p===X.p && X.geht){ const v = dt/1000*4.2, dx = 52.5-p.x, dy = 71-p.y, l = Math.hypot(dx,dy)||1; p.x += dx/l*v; p.y += dy/l*v; return true; } // mit gesenktem Kopf Richtung Bank
  const z = vogel.lauf[p.id]; if(p!==X.p && p!==X.o || !z) return false;
  const w = 1-Math.exp(-dt/230); p.x += (z.x-p.x)*w; p.y += (z.y-p.y)*w; return true;
}
function platzSchiri(dt){ const X = vogel.platz, r = vogel.sr; if(!X || !r) return; // kommt angelaufen, sobald gepfiffen ist, und stellt sich auf die freie Seite
  const zx = X.pfiff ? X.ort.x-4.6*(X.s ? 1 : -1) : r.x, zy = X.pfiff ? X.ort.y+0.6 : r.y, dx = zx-r.x, dy = zy-r.y, l = Math.hypot(dx,dy), v = Math.min(l, dt/1000*13); if(l>0.05){ r.x += dx/l*v; r.y += dy/l*v; } }
// Unbeteiligte halten Abstand, damit die drei Hauptpersonen frei stehen
function platzAbstand(z){ const X = vogel.platz; if(!X) return; const dx = z.x-X.ort.x, dy = z.y-X.ort.y, l = Math.hypot(dx,dy)||1, r = 9.5; if(l<r){ z.x = X.ort.x+dx/l*r; z.y = X.ort.y+(dy>0 && Math.abs(dy)>Math.abs(dx) ? -1 : 1)*dy/l*r; } }

// ----- Nahaufnahme: derselbe Stapel wie bei den Toren, nur ein enger Ausschnitt mit größer gemalten Figuren -----
function platzNah(ort, s){
  const B = vogel.raum, e = $('raumSzene'); if(!B || !e) return;
  const seite = s ? 0 : 1, q = B.buehne.seiten[seite], w = B.handy ? PLATZ.breitHandy : PLATZ.breit, h = w/1.5, p = szP(ort.x, ort.y, 1.6), ppu = B.buehne.ppu;
  const x0 = begrenzt(p[0]-w/2, q.x0, q.x0+B.fest.w-w), y0 = begrenzt(p[1]-h*0.52, q.y0, q.y0+B.fest.w/1.5-h);
  raumAn(seite, true); // blendet ein und stellt die Figuren um
  const g = $('raumGrund'), c = (g.width = B.breite, g.height = B.hoehe, g.getContext('2d')); c.imageSmoothingQuality = 'high';
  c.drawImage(q.grund, (x0-q.x0)*ppu, (y0-q.y0)*ppu, w*ppu, h*ppu, 0, 0, g.width, g.height); g.style.height = '100%';
  const N = Object.assign({}, B, {fest:{w, x:x0+w/2, y:y0+h/2, seite}, zellen:new Map(), fein:Math.min(PLATZ.fein, B.breite*B.dpr/w*1.1), zeiten:[], spur:[], tropfen:[]});
  vogel.nah = szAusstatten(N); e.classList.add('rotszene');
}
function platzHeran(){ const e = $('raumSzene'); if(e && vogel.nah) e.classList.add('nah'); }

// ----- Ansicht von oben: Schiedsrichter als schwarzer Punkt, pulsierender Ring und eine große Karte -----
function platzZeichnen(c, X, Y, r, jetzt){
  const P = vogel.platz, k = vogel.karte, sr = vogel.sr; if(!P) return;
  const w = (jetzt%900)/900; if(P.pfiff){ c.strokeStyle = `rgba(224,40,28,${1-w})`; c.lineWidth = 3; c.beginPath(); c.arc(X(P.p.x), Y(P.p.y), r*(1.2+1.8*w), 0, 6.3); c.stroke(); }
  if(sr){ c.beginPath(); c.arc(X(sr.x), Y(sr.y), r, 0, 6.3); c.fillStyle = '#111'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke(); }
  if(!k) return;
  const n = Math.min(1, (jetzt-k.ab)/260), g = n*(1+0.35*Math.sin(n*Math.PI)), b = r*2.6*g, h = b*1.45, x = X(sr ? sr.x : P.p.x)-b/2, y = Y(sr ? sr.y : P.p.y)-r*1.6-h;
  const blatt = (x, f) => { c.fillStyle = '#0b2417'; c.fillRect(x-2, y-2, b+4, h+4); c.fillStyle = f; c.fillRect(x, y, b, h); };
  if(k.zwei) blatt(x-b*0.75, '#f2c21a'); blatt(x, k.f);
}
