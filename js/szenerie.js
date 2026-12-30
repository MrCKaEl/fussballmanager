// ================= Szenerie: das laufende Spiel wie im Fernsehen =================
// Reine Anzeige auf Grundlage von js/spielfeld.js: Dort laufen Spieler und Ball, hier entsteht daraus das Bild mit Figuren, Tribünen, Wetter und Kamera.
// Stadion und Rasen werden je Spiel einmal gemalt (szBuehne), Figuren je Haltung und Richtung einmal (szFigur). Pro Bild wird nur noch kopiert, das hält alte Tablets flüssig.
// Voreinstellung ist „mix“: das Spiel von oben, nur Tore und wichtige Szenen räumlich. Diese kurzen Szenen haben eine stehende Kamera und sind viel leichter (Abschnitt „Kurze Szenen in 3D“).
// Läuft das ganze Spiel räumlich und ruckelt, schaltet szTempo erst Feinheiten ab und danach auf „mix“.
const SICHTEN = {mix:'Tore in 3D', oben:'Nur von oben', tv:'Alles in 3D', ganz:'Ganzes Stadion', aus:'Ohne Feld'};
let feldSicht = (()=>{ try{ let x = localStorage.getItem('fm_feldsicht');
  // Einmalig: „oben“ kam bisher meist von der Bremse und nicht als Wunsch, solche Geräte bekommen die neue Mischung
  if(!localStorage.getItem('fm_mix')){ localStorage.setItem('fm_mix','1'); if(x==='oben') localStorage.setItem('fm_feldsicht', x = 'mix'); }
  if(SICHTEN[x]) return x; }catch(e){} return vogelAn ? 'mix' : 'aus'; })();
function sichtSetzen(x){ if(!SICHTEN[x]) return; feldSicht = x; vogelSetzen(x!=='aus'); try{ localStorage.setItem('fm_feldsicht', x); }catch(e){} }
vogelAn = feldSicht!=='aus';
const raeumlich = () => feldSicht==='tv' || feldSicht==='ganz';

// ----- Kamera: Einheit ist ein Meter an der vorderen Seitenlinie. x 0 bis 105, y 0 (hinten) bis 68 (vorn), z nach oben -----
const SZ = {tiefe:110, hoehe:118, x0:-27, x1:132, y0:30, y1:127, gross:1.9, tv:70, handy:45};
const szS = y => SZ.tiefe/(SZ.tiefe+68-y);
const szP = (x, y, z) => { const s = szS(y); return [52.5+(x-52.5)*s, (SZ.hoehe-(z||0))*s]; };

// ----- Rahmen des Spiels: Wetter und Tageszeit hängen fest am Spiel, nicht am Zufall des Augenblicks -----
const WETTER = {klar:'', regen:'Regen', schnee:'Schneefall', nebel:'Nebel'};
const szGroesse = n => n>=65000 ? 3 : n>=40000 ? 2 : n>=25000 ? 1 : 0;
function szLage(){ const sp = liveSpiel(S), ort = spielort(S, sp); return szLageVon(sp, ort, !!S.live.pk, monatVon(Math.min(S.spieltag, SPIELTAGE)), besuchLive(S, sp, S.live.L)/(sp.neutral ? ort.plaetze : platzAngebot(ort))); }
// Titelkampf des Gastgebers: 0 nichts, bis 1 Choreo auf den Rängen, 2 schon Meister. Nach dem Spiel steht der Wert am Spiel, davor kommt er aus der Tabelle
function titelRang(sp, ort, pokal){
  if(!S || pokal || sp.g==='-' || sp.h!==ort.id) return 0;
  const x = sp.titel!==undefined ? sp.titel : S.live && liveSpiel(S)===sp ? titelHeute(S, sp, S.live.L)[sp.h] : sp.th===null ? titelLage(S, sp.h, sp.t) : 0;
  const k = x && x.k ? (x.sicher ? 2 : x.k) : x || 0; return k>=BALANCE.titel.zeigen ? k : 0;
}
function szLageVon(sp, ort, pokal, monat, voll){
  const r = festerZufall(`${S ? S.saison : 0}|${sp.h}|${sp.g}|${pokal ? 'pokal' : 'liga'}`), a = r(), b = r(), geg = S && vereinVon(S, sp.g);
  const winter = monat===11 || monat<=1, grau = winter || monat===10 || monat===2 || monat===9, zu = ort.stadion && ort.stadion.stufe && ort.stadion.stufe.dach>=4;
  const wetter = zu ? 'klar' : winter && a<0.35 ? 'schnee' : a<(grau ? 0.6 : 0.2) ? 'regen' : grau && a>0.93 ? 'nebel' : 'klar';
  return {sp, ort, titel:titelRang(sp, ort, pokal), wetter, zu, nacht: zu || b<(pokal ? 0.8 : winter ? 0.6 : 0.35), schnee:winter && wetter==='schnee', voll:Math.min(1, voll), gast:geg ? vereinsfarben(geg).f : ['#c9ced1','#54606a'], gr:szGroesse(ort.plaetze), rasen: ort.stadion && ort.stadion.rasen!==undefined ? ort.stadion.rasen : 80};
}
const szLageText = () => { const l = szLage(), w = l.zu ? 'Dach geschlossen' : WETTER[l.wetter]; return [l.nacht && !l.zu ? 'Flutlicht' : '', w].filter(Boolean).join(', '); };
const BANDEN = ['Wurst-Wolle: heiß seit 1974','Fliesen Fuchsbau','Taxi Blitz & Donner','Bäckerei Krümel','Autohaus Rostfrei','Möbel Wackelig','Optik Abseits','Umzüge Rückpass'];

// ----- Bühne: Himmel, Tribünen, Rasen, Tore. Liefert zwei Fassungen der Ränge, damit das Publikum sich bewegen kann -----
function szBuehne(ppu, lage, feinheit){
  const {ort, nacht, gr, sp} = lage, r = festerZufall(ort.name+'|'+sp.h+sp.g), v = vereinsfarben(ort).f, gast = lage.gast, st = ort.stadion;
  const neu = (h) => { const o = document.createElement('canvas'); o.width = Math.round((SZ.x1-SZ.x0)*ppu); o.height = Math.round(h*ppu); const c = o.getContext('2d'); c.setTransform(ppu,0,0,ppu,-SZ.x0*ppu,-SZ.y0*ppu); return [o,c]; };
  const [bild, c] = neu(SZ.y1-SZ.y0), hart = '#0b2417';
  const weg = (c, ps) => { c.beginPath(); ps.forEach((p,i)=>{ const q = szP(...p); if(i) c.lineTo(q[0],q[1]); else c.moveTo(q[0],q[1]); }); }, flaeche = (ps, f) => { weg(c, ps); c.closePath(); c.fillStyle = f; c.fill(); };
  const verlauf = (x0,y0,x1,y1,...st) => { const g = c.createLinearGradient(x0,y0,x1,y1); st.forEach(([o,f])=>g.addColorStop(o,f)); return g; };
  const schein = (x,y,rad,f,a) => { const g = c.createRadialGradient(x,y,0,x,y,rad); g.addColorStop(0,`rgba(${f},${a})`); g.addColorStop(1,`rgba(${f},0)`); c.fillStyle = g; c.fillRect(x-rad,y-rad,2*rad,2*rad); };
  // Himmel
  const truebe = lage.wetter!=='klar';
  c.fillStyle = nacht ? verlauf(0,30,0,74,[0,'#07131f'],[.6,'#12293a'],[1,'#27475a']) : truebe ? verlauf(0,30,0,74,[0,'#8d9ea8'],[1,'#c6d0d3']) : verlauf(0,30,0,74,[0,'#4f9fd0'],[.7,'#a8d6ea'],[1,'#e3f0ea']);
  c.fillRect(SZ.x0, SZ.y0, SZ.x1-SZ.x0, 50);
  if(nacht && !truebe){ c.fillStyle = '#fff'; for(let i=0;i<60;i++){ c.globalAlpha = 0.2+r()*0.6; c.fillRect(SZ.x0+r()*159, SZ.y0+r()*22, .16, .16); } c.globalAlpha = 1; }
  if(!nacht) for(let i=0;i<7;i++){ const x = SZ.x0+r()*159, y = 32+r()*12, b = 5+r()*8; for(let k=0;k<5;k++) schein(x+(k-2)*b*.5, y+Math.abs(k-2)*.7, b*.62, '255,255,255', truebe ? .16 : .4); }
  // Hügel, Häuser und Bäume hinter kleinen Plätzen
  if(gr<2){ c.fillStyle = nacht ? '#0f2630' : '#7ea596'; c.beginPath(); c.moveTo(SZ.x0,72); for(let x=SZ.x0;x<=SZ.x1;x+=6) c.lineTo(x, 57+Math.sin(x*.07)*3+r()*1.4); c.lineTo(SZ.x1,72); c.fill();
    for(let i=0;i<46;i++){ const x = SZ.x0+r()*159, h = 3+r()*4; c.fillStyle = nacht ? '#0c2119' : ['#3f7a50','#4b8a59','#356b46'][i%3]; c.beginPath(); c.ellipse(x, 66-h*.6, 1.6+r()*1.5, h, 0, 0, 6.3); c.fill(); if(i%6===0){ c.fillStyle = nacht ? '#1c2f38' : '#c9b9a2'; c.fillRect(x+3,60,5,6); c.fillStyle = nacht ? '#ffd977' : '#8c4a3a'; c.fillRect(x+4,61.5,1,1.2); c.fillRect(x+6,61.5,1,1.2); } } }
  // Boden rundum
  c.fillStyle = lage.schnee ? (nacht ? '#8fa3ad' : '#dfe8ea') : nacht ? '#173f2a' : '#2c6b45'; const hinten = szP(0,-7,0)[1]; c.fillRect(SZ.x0, hinten, SZ.x1-SZ.x0, SZ.y1-hinten);

  // Ränge: Reihe k liegt weiter außen und höher. Große Stadien schließen die Ecken
  const reihen = [6,13,21,28][gr], bruch = gr>=2 ? Math.round(reihen*.55) : 99, tief = .95, steig = .78, ecken = gr>=2;
  const hoch = k => 1.4+k*steig+(k>=bruch ? 3 : 0), aussen = k => 7.5+k*tief+(k>=bruch ? .6 : 0), oben = hoch(reihen), rand = aussen(reihen);
  const vonX = k => ecken ? -aussen(k) : gr ? -2 : 18, bisX = k => ecken ? 105+aussen(k) : gr ? 107 : 87, seitenVon = k => ecken ? -aussen(k) : 2;
  const beton = nacht ? '#2a3833' : '#8e9a94', wand = nacht ? '#18231f' : '#5e6c66', seiteDa = gr>0;
  const farben = new Map(), farben2 = new Map(), mal = (m, f, x, y, b, h) => { let l = m.get(f); if(!l) m.set(f, l = []); l.push(x,y,b,h); };
  const dunst = lage.zu ? .8 : 1, haut = ['#e9bf98','#c98f62','#f0cda8','#7d5236'], zivil = ['#2f3b46','#54606a','#7a2f2f','#c9ccc9','#3f4f3f','#23303a'];
  const choreo = lage.titel ? Math.min(1, lage.titel) : 0; // im Titelkampf weicht die Alltagskleidung breiten Streifen in den Vereinsfarben
  const platz = (x, y, z, s, g) => { // ein Sitz: leer oder mit Zuschauer, in der zweiten Fassung reißen manche die Arme hoch
    const q = [52.5+(x-52.5)*s, (SZ.hoehe-z)*s], b = .62*s;
    if(r()>lage.voll*dunst){ mal(farben, nacht ? '#3b4b45' : '#a9b4ae', q[0]-b/2, q[1]-.5*s, b, .4*s); mal(farben2, nacht ? '#3b4b45' : '#a9b4ae', q[0]-b/2, q[1]-.5*s, b, .4*s); return; }
    const w = r(), f = choreo && g!==gast && r()<.35+choreo*.55 ? g[Math.floor((x<0 || x>105 ? y : x)/8.5+40)%2] : w<.44 ? g[0] : w<.62 ? g[1] : zivil[Math.floor(r()*zivil.length)], h = haut[Math.floor(r()*4)], hoch2 = r()<.55 ? .42*s : 0, ruck = (r()-.5)*.14;
    mal(farben, f, q[0]-b/2+ruck, q[1]-.95*s, b, .95*s); mal(farben, h, q[0]-.2*s+ruck, q[1]-1.4*s, .4*s, .46*s);
    mal(farben2, f, q[0]-b/2+ruck, q[1]-.95*s-hoch2, b, .95*s+hoch2); mal(farben2, h, q[0]-.2*s+ruck, q[1]-1.4*s-hoch2, .4*s, .46*s);
    if(hoch2){ mal(farben2, h, q[0]-b*.72+ruck, q[1]-1.75*s-hoch2, .16*s, .8*s); mal(farben2, h, q[0]+b*.5+ruck, q[1]-1.75*s-hoch2, .16*s, .8*s); } };
  // Unterbau
  const unterbau = (a, b) => { const z = [hoch(a)-1.2, hoch(b)];
    flaeche([[vonX(a),-aussen(a),z[0]],[bisX(a),-aussen(a),z[0]],[bisX(b),-aussen(b),z[1]],[vonX(b),-aussen(b),z[1]]], beton);
    if(seiteDa) [0,1].forEach(s=>{ const X = o => s ? 105+o : -o; flaeche([[X(aussen(a)),seitenVon(a),z[0]],[X(aussen(a)),82,z[0]],[X(aussen(b)),82,z[1]],[X(aussen(b)),seitenVon(b),z[1]]], beton); }); };
  flaeche([[vonX(reihen)-1,-rand-1,0],[bisX(reihen)+1,-rand-1,0],[bisX(reihen)+1,-rand-1,oben+4],[vonX(reihen)-1,-rand-1,oben+4]], wand);
  unterbau(0, Math.min(bruch,reihen)); if(bruch<reihen) unterbau(bruch, reihen);
  // Zwischen den Rängen: Logen mit Licht
  if(bruch<reihen){ const a = aussen(bruch)-.7, z0 = hoch(bruch)-4.2, z1 = hoch(bruch)-.9; const band = (von,bis,f) => { flaeche([[-a,-a,von],[105+a,-a,von],[105+a,-a,bis],[-a,-a,bis]], f); [-a,105+a].forEach(x=>flaeche([[x,-a,von],[x,82,von],[x,82,bis],[x,-a,bis]], f)); };
    band(z0, z1, '#12201c'); band(z0+.9, z1-.7, nacht ? '#ffd98a' : '#9fc4d2'); band(z1-.35, z1+.1, v[0]==='#fff' ? v[1] : v[0]);
    c.strokeStyle = '#12201c'; c.lineWidth = .18; c.beginPath(); for(let x=-a;x<105+a;x+=3){ const p = szP(x,-a,z0), q = szP(x,-a,z1); c.moveTo(p[0],p[1]); c.lineTo(q[0],q[1]); } c.stroke(); }
  // Publikum
  const eins = ['#fff', v[1]===v[0] ? '#ccc' : v[1]], heim = v[0]==='#fff' ? [v[1],'#fff'] : v; if(!heim[1]) heim[1] = eins[0];
  for(let k=reihen-1;k>=0;k--){ const y = -aussen(k)-.4, z = hoch(k), s = szS(y);
    for(let x=vonX(k)+.6;x<bisX(k)-.4;x+=1){ if(Math.abs(((x+500)%17)-8)<.6) continue; platz(x, y, z, s, x>88 && k<reihen*.8 && gr ? gast : heim); }
    if(seiteDa) for(let y2=seitenVon(k)+.5;y2<82;y2+=1.12){ if(Math.abs(((y2+500)%17)-8)<.6) continue; const s2 = szS(y2); platz(-aussen(k)-.4, y2, z, s2, heim); platz(105.4+aussen(k), y2, z, s2, y2<14 ? gast : heim); } }
  // Fassung 1 auf die Bühne, Fassung 2 auf ein eigenes Blatt nur mit den Rängen
  const schuetten = (c, m) => m.forEach((l,f)=>{ c.fillStyle = f; c.beginPath(); for(let i=0;i<l.length;i+=4) c.rect(l[i],l[i+1],l[i+2],l[i+3]); c.fill(); });
  const unten = SZ.y1-SZ.y0; let jubel = null;
  // Banner der Kurve und Fahnen im Publikum
  const tuecher = c => { if(!choreo) return;
    const fl = (ps, f) => { c.beginPath(); ps.forEach((p,i)=>{ const q = szP(...p); if(i) c.lineTo(q[0],q[1]); else c.moveTo(q[0],q[1]); }); c.closePath(); c.fillStyle = f; c.fill(); }, z = festerZufall(ort.name+'|tuch');
    for(let i=0;i<8+gr*8;i++){ const k = Math.floor(z()*Math.min(reihen, 20)), x = vonX(0)+3+z()*(bisX(0)-vonX(0)-6), q = szP(x,-aussen(k),hoch(k)+1.2), s = szS(-aussen(k)), b = (2.6+z()*2.2)*s, h = b*.62, d = z()<.5 ? -1 : 1; if(x>88) continue;
      c.strokeStyle = '#d9ddd6'; c.lineWidth = .14; c.beginPath(); c.moveTo(q[0],q[1]); c.lineTo(q[0]+d*.5,q[1]-3.4*s); c.stroke(); const X = q[0]+d*.5, Y = q[1]-3.4*s;
      [0,1].forEach(j=>{ c.fillStyle = heim[(i+j)%2]; c.beginPath(); c.moveTo(X,Y+j*h/2); c.quadraticCurveTo(X+d*b*.5,Y+j*h/2-.5,X+d*b,Y+j*h/2+.2); c.lineTo(X+d*b,Y+(j+1)*h/2+.2); c.quadraticCurveTo(X+d*b*.5,Y+(j+1)*h/2-.5,X,Y+(j+1)*h/2); c.fill(); }); }
    if(gr && lage.titel>=BALANCE.titel.matchball){ const k = 2, y = -aussen(k), u = hoch(k), text = lage.titel>1 ? 'HIER SPIELT DER MEISTER' : 'HOLT DAS DING'; fl([[29,y,u],[76,y,u],[76,y,u+4.4],[29,y,u+4.4]], '#10301f'); fl([[29.4,y,u+.3],[75.6,y,u+.3],[75.6,y,u+4.1],[29.4,y,u+4.1]], '#fbfbf4');
      const q = szP(52.5,y,u+1), s = szS(y); c.font = `700 ${3.5*s}px "Barlow Condensed",sans-serif`; c.textAlign = 'center'; c.fillStyle = szHell(heim[0]) ? '#14241c' : heim[0]; c.fillText(text, q[0], q[1], 44*s); } };
  const vordergrund = c => { tuecher(c); // Schatten unter dem Dach, Dach, Masten, Banden: gehört in beide Fassungen
    const fl = (ps,f) => { weg(c, ps); c.closePath(); c.fillStyle = f; c.fill(); };
    const g = c.createLinearGradient(0, szP(0,-rand,oben)[1], 0, szP(0,-7,0)[1]); g.addColorStop(0, nacht ? 'rgba(4,14,12,.62)' : 'rgba(10,30,24,.45)'); g.addColorStop(1,'rgba(10,30,24,0)');
    fl([[vonX(0),-7,0],[bisX(0),-7,0],[bisX(reihen),-rand,oben+2],[vonX(reihen),-rand,oben+2]], g);
    if(gr){ const da = oben+4.5, vor = rand*(gr>=2 ? .52 : .45), dach = nacht ? '#22312c' : '#dfe6e2', kante = nacht ? '#fff7d6' : '#f7faf8';
      const lx = ecken ? -rand-2 : vonX(reihen), rx = ecken ? 107+rand : bisX(reihen), ilx = ecken ? -vor : lx, irx = ecken ? 105+vor : rx;
      if(ecken) [[lx,ilx],[rx,irx]].forEach(([a,i])=>{ fl([[a,-rand-2,da+1.5],[a,84,da+1.5],[i,84,da],[i,-vor,da]], nacht ? '#1b2824' : '#c5cfca'); fl([[i,-vor,da],[i,84,da],[i,84,da-1],[i,-vor,da-1]], kante); });
      fl([[lx,-rand-2,da+1.5],[rx,-rand-2,da+1.5],[irx,-vor,da],[ilx,-vor,da]], dach); fl([[ilx,-vor,da],[irx,-vor,da],[irx,-vor,da-1.1],[ilx,-vor,da-1.1]], v[0]==='#fff' ? v[1] : v[0]);
      c.strokeStyle = nacht ? '#31443d' : '#b3beb8'; c.lineWidth = .15; c.beginPath(); for(let x=0;x<=1;x+=1/18){ const a = szP(lx+(rx-lx)*x,-rand-2,da+1.5), b = szP(ilx+(irx-ilx)*x,-vor,da); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]); } c.stroke();
      // Strahlerreihe unter der Dachkante
      if(nacht || gr===3) for(let x=.04;x<1;x+=.046){ const q = szP(ilx+(irx-ilx)*x,-vor,da-1.7); c.fillStyle = '#fffbe8'; c.fillRect(q[0]-.5,q[1]-.25,1,.45); if(nacht){ const h = c.createRadialGradient(q[0],q[1],0,q[0],q[1],3.4); h.addColorStop(0,'rgba(255,248,214,.55)'); h.addColorStop(1,'rgba(255,248,214,0)'); c.fillStyle = h; c.fillRect(q[0]-3.4,q[1]-3.4,6.8,6.8); } }
      if(lage.schnee) fl([[lx,-rand-2,da+1.7],[rx,-rand-2,da+1.7],[(irx*2+rx)/3,-vor-3,da+.6],[(ilx*2+lx)/3,-vor-3,da+.6]], '#f2f7f9');
    } else fl([[18,-rand-1,oben+4],[87,-rand-1,oben+4],[87,-8,oben+3.2],[18,-8,oben+3.2]], nacht ? '#22312c' : '#8a5a45');
    // Flutlichtmasten
    if(gr<3) [[-11,-14],[116,-14]].forEach(([x,y])=>{ const f = szP(x,y,0), t = szP(x,y,gr===2 ? 41 : 33); c.strokeStyle = nacht ? '#4a5b55' : '#77857f'; c.lineWidth = .5; c.beginPath(); c.moveTo(f[0]-.5,f[1]); c.lineTo(t[0],t[1]); c.moveTo(f[0]+.5,f[1]); c.lineTo(t[0],t[1]); c.stroke();
      c.fillStyle = '#26352f'; c.fillRect(t[0]-2.6,t[1]-2,5.2,3.4); c.fillStyle = nacht ? '#fffbe2' : '#dfe8e4'; for(let i=0;i<4;i++) for(let k=0;k<2;k++) c.fillRect(t[0]-2.2+i*1.2,t[1]-1.6+k*1.5,.8,1);
      if(nacht){ const h = c.createRadialGradient(t[0],t[1],0,t[0],t[1],17); h.addColorStop(0,'rgba(255,250,220,.75)'); h.addColorStop(.25,'rgba(255,250,220,.2)'); h.addColorStop(1,'rgba(255,250,220,0)'); c.fillStyle = h; c.fillRect(t[0]-17,t[1]-17,34,34); } });
    // Wird gebaut, steht ein Kran dahinter. Kleine Plätze haben einen Stammgast im Baum, der sich das Eintrittsgeld spart
    if(st && st.bau && st.bau.length){ const f = szP(84,-rand-4,0), t = [f[0], szP(84,-rand-4,oben+16)[1]]; c.strokeStyle = '#e0a21c'; c.lineWidth = .8; c.beginPath(); c.moveTo(f[0],szP(84,-rand-3,oben+5)[1]); c.lineTo(t[0],t[1]); c.stroke(); c.lineWidth = .5; c.beginPath(); c.moveTo(t[0]-19,t[1]+1); c.lineTo(t[0]+8,t[1]+1); c.moveTo(t[0]-19,t[1]+1); c.lineTo(t[0],t[1]-2.5); c.lineTo(t[0]+8,t[1]+1); c.moveTo(t[0],t[1]); c.lineTo(t[0],t[1]-2.5); c.stroke(); c.strokeStyle = '#3a4640'; c.lineWidth = .16; c.beginPath(); c.moveTo(t[0]-14,t[1]+1); c.lineTo(t[0]-14,t[1]+7); c.stroke(); c.fillStyle = '#b9b4a8'; c.fillRect(t[0]-16,t[1]+7,4,1.4); c.fillStyle = '#6b7a72'; c.fillRect(t[0]+5,t[1]+1,3,2); }
    if(!gr){ const q = szP(12,-9,0); c.fillStyle = '#5d4127'; c.fillRect(q[0]-.5,q[1]-6,1,6); c.fillStyle = nacht ? '#1f5a36' : '#3f8a50'; [[0,-8,3.6],[-2.4,-6.4,2.4],[2.4,-6.6,2.2]].forEach(([x,y,g])=>{ c.beginPath(); c.arc(q[0]+x,q[1]+y,g,0,6.3); c.fill(); }); c.fillStyle = heim[0]; c.fillRect(q[0]+1.6,q[1]-7.4,1.5,1.7); c.fillStyle = '#f0cda8'; c.beginPath(); c.arc(q[0]+2.35,q[1]-8,.62,0,6.3); c.fill(); c.fillStyle = '#222'; c.fillRect(q[0]+2.3,q[1]-8.15,1.1,.32); }
    // Zaunfahnen der Kurve
    const nameKurz = ort.kurz || ''; [[26,'IMMER WEITER'],[62,nameKurz ? `KURVE ${nameKurz}` : 'KURVE']].forEach(([x,t],i)=>{ fl([[x,-7.2,0],[x+19,-7.2,0],[x+19,-7.2,2.5],[x,-7.2,2.5]], heim[i%2]); const q = szP(x+9.5,-7.2,.65), s = szS(-7.2); c.font = `700 ${1.9*s}px "Barlow Condensed",sans-serif`; c.textAlign = 'center'; c.fillStyle = heim[(i+1)%2]; c.fillText(t,q[0],q[1],17*s); });
    // Banden
    const hoheB = 1.7, eigen = S && ort.id===S.eigen, texte = [ort.name, eigen && S.sponsor ? S.sponsor.name : BANDEN[0], ...BANDEN.slice(1)], n = 7, start = eigen ? 0 : [...ort.name].length%5;
    for(let i=0;i<n;i++){ const a = -3+i*111/n, b = a+111/n-.25, f = i%3===0 ? heim[0] : i%3===1 ? '#f4f7f5' : '#13241c', tx = i===3 ? ort.name : texte[1+(i+start)%(texte.length-1)];
      fl([[a,-4,0],[b,-4,0],[b,-4,hoheB],[a,-4,hoheB]], f); const q = szP((a+b)/2,-4,.45), s = szS(-4); c.font = `600 ${1.15*s}px Barlow,sans-serif`; c.textAlign = 'center'; c.fillStyle = i%3===1 ? '#13241c' : i%3===0 && heim[0]!=='#17181a' && szHell(heim[0]) ? '#13241c' : '#fff'; c.fillText(tx,q[0],q[1],(b-a-1)*s); }
    [[-6,1],[111,-1]].forEach(([x])=>{ for(let y=-3;y<74;y+=11) fl([[x,y,0],[x,y+10.7,0],[x,y+10.7,hoheB],[x,y,hoheB]], ((y+3)/11)%2 ? heim[0] : '#f4f7f5'); });
  };
  if(feinheit){ const o = document.createElement('canvas'); o.width = bild.width; o.height = Math.round(unten*ppu*.62); const c2 = o.getContext('2d'); c2.drawImage(bild,0,0); c2.setTransform(ppu,0,0,ppu,-SZ.x0*ppu,-SZ.y0*ppu); schuetten(c2, farben2); vordergrund(c2); jubel = o; }
  schuetten(c, farben); vordergrund(c);

  // Rasen
  const gras = lage.schnee ? ['#8fb39b','#9cbda6'] : nacht ? ['#1f7d47','#27904f'] : ['#2b8a4a','#379c56'], S2 = 14;
  flaeche([[-4,-3,0],[109,-3,0],[109,75,0],[-4,75,0]], gras[0]);
  for(let i=0;i<S2;i+=2) flaeche([[i*105/S2,-3,0],[(i+1)*105/S2,-3,0],[(i+1)*105/S2,75,0],[i*105/S2,75,0]], gras[1]);
  c.globalAlpha = .06; for(let y=0;y<68;y+=13.6) flaeche([[-4,y,0],[109,y,0],[109,y+6.8,0],[-4,y+6.8,0]], '#fff'); c.globalAlpha = 1;
  weg(c, [[-4,-3,0],[109,-3,0],[109,75,0],[-4,75,0]]); c.closePath(); c.save(); c.clip();
  // Halme als feine Striche, abgespielte Stellen je nach Zustand
  for(const f of ['rgba(255,255,255,.07)','rgba(0,40,15,.12)']){ c.fillStyle = f; c.beginPath(); for(let i=0;i<2600;i++){ const q = szP(-4+r()*113, -3+r()*78, 0); c.rect(q[0],q[1],.12+r()*.3,.12); } c.fill(); }
  const kahl = begrenzt((72-lage.rasen)/50, 0, 1); [[6,34],[99,34],[52.5,34],[11,30],[94,38],[30,20],[75,50],[52,66],[88,12],[20,55]].forEach(([x,y],i)=>{ if(kahl<=0 || i>2+kahl*8) return; c.fillStyle = `rgba(118,92,52,${.10+kahl*.2})`; for(let k=0;k<70;k++){ const w = r()*6.3, d = r()*r(), q = szP(x+Math.cos(w)*d*9, y+Math.sin(w)*d*13, 0); c.beginPath(); c.ellipse(q[0],q[1],.3+r()*.7,.12+r()*.24,0,0,6.3); c.fill(); } });
  if(lage.schnee){ c.fillStyle = 'rgba(255,255,255,.5)'; for(let i=0;i<240;i++){ const q = szP(-4+r()*113,-3+r()*78,0); c.beginPath(); c.ellipse(q[0],q[1],r()*2.6,r()*.7,0,0,6.3); c.fill(); } }
  if(lage.wetter==='regen') for(let i=0;i<16;i++){ const q = szP(r()*105,r()*68,0); c.fillStyle = nacht ? 'rgba(210,235,255,.13)' : 'rgba(225,240,250,.17)'; c.beginPath(); c.ellipse(q[0],q[1],2+r()*5,.4+r()*.9,0,0,6.3); c.fill(); }
  // Licht: Sonne wirft den Schatten der Tribüne, Flutlicht macht die Mitte hell
  if(nacht){ const m = szP(52.5,34,0), g = c.createRadialGradient(m[0],m[1],8,m[0],m[1],72); g.addColorStop(0,'rgba(240,255,225,.2)'); g.addColorStop(.55,'rgba(240,255,225,.03)'); g.addColorStop(1,'rgba(0,18,10,.42)'); c.fillStyle = g; c.fillRect(SZ.x0,60,160,70); }
  else if(!truebe && gr) flaeche([[-4,-3,0],[109,-3,0],[109,7+gr*2,0],[60,5+gr*2,0],[-4,11+gr*2,0]], 'rgba(4,38,20,.27)');
  c.restore();
  // Linien
  const linie = (ps, zu) => { weg(c, ps.map(p=>[p[0],p[1],0])); if(zu) c.closePath(); c.stroke(); }, bogen = (x,y,r,a,b) => linie(Array.from({length:33},(_,i)=>{ const w = a+(b-a)*i/32; return [x+Math.cos(w)*r, y+Math.sin(w)*r]; }));
  c.strokeStyle = lage.schnee ? '#c8442b' : 'rgba(255,255,255,.86)'; c.lineWidth = .24; c.lineJoin = 'round';
  linie([[0,0],[105,0],[105,68],[0,68]],1); linie([[52.5,0],[52.5,68]]); bogen(52.5,34,9.15,0,6.2832);
  [[0,1],[105,-1]].forEach(([x,d])=>{ linie([[x,13.8],[x+16.5*d,13.8],[x+16.5*d,54.2],[x,54.2]]); linie([[x,24.8],[x+5.5*d,24.8],[x+5.5*d,43.2],[x,43.2]]); const w = Math.acos(5.5/9.15); d>0 ? bogen(11,34,9.15,-w,w) : bogen(94,34,9.15,Math.PI-w,Math.PI+w);
    c.fillStyle = c.strokeStyle; const q = szP(x+11*d,34,0); c.beginPath(); c.ellipse(q[0],q[1],.26,.13,0,0,6.3); c.fill(); });
  { const q = szP(52.5,34,0); c.beginPath(); c.ellipse(q[0],q[1],.5,.25,0,0,6.3); c.fill(); }
  if(!lage.schnee){ const m = szP(r()<.5 ? 24+r()*14 : 66+r()*14, 5+r()*4, 0); c.fillStyle = '#5a3c22'; c.beginPath(); c.ellipse(m[0],m[1],1.15,.5,0,Math.PI,0); c.fill(); c.fillStyle = '#2b2523'; c.beginPath(); c.ellipse(m[0],m[1]-.35,.42,.6,0,Math.PI,0); c.fill(); c.fillStyle = '#f0a0a0'; c.fillRect(m[0]-.09,m[1]-.8,.18,.16); } // der Maulwurf kennt keinen Spielplan
  // Eckfahnen
  [[0,0],[105,0],[0,68],[105,68]].forEach(([x,y])=>{ const a = szP(x,y,0), b = szP(x,y,2.6), s = szS(y); c.strokeStyle = '#f2f2f2'; c.lineWidth = .16; c.beginPath(); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]); c.stroke(); c.fillStyle = v[0]==='#fff' ? v[1] : v[0]; c.beginPath(); c.moveTo(b[0],b[1]); c.lineTo(b[0]+1.5*s,b[1]+.45*s); c.lineTo(b[0],b[1]+.95*s); c.fill(); });
  // Netze liegen auf einem eigenen Blatt über Ball und Spielern
  const netze = [0,1].map(s=>{ const X = o => s ? 105+o : -o, a = 29.4, b = 38.6, h = 3.7, t = 3.2, o = document.createElement('canvas'), ecke = [X(0),X(t)].flatMap(x=>[szP(x,a,h),szP(x,b,0),szP(x,b,h),szP(x,a,0)]), x0 = Math.min(...ecke.map(p=>p[0]))-.6, y0 = Math.min(...ecke.map(p=>p[1]))-.6, w = Math.max(...ecke.map(p=>p[0]))+.6-x0, hh = Math.max(...ecke.map(p=>p[1]))+.6-y0;
    o.width = Math.ceil(w*ppu); o.height = Math.ceil(hh*ppu); const n = o.getContext('2d'); n.setTransform(ppu,0,0,ppu,-x0*ppu,-y0*ppu); n.lineCap = 'round';
    const L = (p,q) => { const u = szP(...p), v = szP(...q); n.moveTo(u[0],u[1]); n.lineTo(v[0],v[1]); }, zurueck = z => t*(1-.55*z/h);
    n.strokeStyle = 'rgba(255,255,255,.42)'; n.lineWidth = .07; n.beginPath();
    for(let i=0;i<=12;i++){ const y = a+(b-a)*i/12; L([X(0),y,h],[X(zurueck(h)),y,h]); L([X(zurueck(h)),y,h],[X(t),y,0]); }
    for(let i=0;i<=6;i++){ const z = h*i/6, d = zurueck(z); L([X(d),a,z],[X(d),b,z]); L([X(0),a,z],[X(d),a,z]); L([X(0),b,z],[X(d),b,z]); }
    for(let i=1;i<4;i++){ const d = t*i/4; L([X(d),b,0],[X(Math.min(d,zurueck(h))),b,h]); L([X(d),a,0],[X(Math.min(d,zurueck(h))),a,h]); }
    n.stroke(); n.strokeStyle = '#7f8c86'; n.lineWidth = .5; n.beginPath(); L([X(0),a,0],[X(0),a,h]); L([X(0),a,h],[X(0),b,h]); L([X(0),b,h],[X(0),b,0]); n.stroke(); n.strokeStyle = '#fff'; n.lineWidth = .34; n.stroke();
    return {o, x:x0, y:y0, w, h:hh}; });
  if(lage.wetter==='nebel'){ const g = c.createLinearGradient(0,40,0,120); g.addColorStop(0,'rgba(205,218,222,.72)'); g.addColorStop(.6,'rgba(205,218,222,.34)'); g.addColorStop(1,'rgba(205,218,222,.08)'); [c].forEach(x=>{ x.fillStyle = g; x.fillRect(SZ.x0,SZ.y0,160,100); }); }
  // Fassung 2 braucht denselben Rasenrand, damit beim Wechsel nichts springt
  if(jubel){ const grenze = szP(0,-4,0)[1]; jubel = {o:jubel, h:grenze-SZ.y0}; }
  return {bild, jubel, netze, lage, ppu};
}
const szRgb = c => { const x = c.length===4 ? [...c.slice(1)].map(z=>z+z) : c.slice(1).match(/../g); return x.map(z=>parseInt(z,16)); };
const szHell = c => { const [r,g,b] = szRgb(c); return r*.3+g*.59+b*.11>150; };
const szTon = (c, x) => '#'+szRgb(c).map(z=>Math.round(begrenzt(x<0 ? z*(1+x) : z+(255-z)*x, 0, 255)).toString(16).padStart(2,'0')).join('');
const szAbstand = (a, b) => { const p = szRgb(a), q = szRgb(b); return Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]); };

// ----- Figuren: ein kleines Skelett, aus jeder Richtung gezeichnet. Haltungen: 0 bis 5 Laufen, danach die unten -----
const SZ_POSE = {steht:6, schuss:7, jubel1:8, jubel2:9, frust:10, hechtL:11, hechtR:12, boden:13, karte:14, winkt:15};
const SZ_ZELLE = [4.6, 5.4, 4.2]; // Breite, Höhe, Höhe der Füße in Metern der Figur, schon vergrößert
function szFigurMalen(c, u, richtung, h, look){
  const w = richtung*Math.PI/4, cs = Math.cos(w), sn = Math.sin(w), G = SZ.gross*u;
  const liegt = h===SZ_POSE.hechtL ? -1 : h===SZ_POSE.hechtR ? 1 : 0, boden = h===SZ_POSE.boden;
  const P = (a, b, z) => { if(liegt){ const t = z-.85; z = .55+b*liegt*-1*.6+t*.25; b = t*liegt; } else if(boden){ const t = z; z = .16+a*.5+(t>1.2 ? .25 : 0); a = .4-t*.75; }
    const x = a*cs-b*sn, y = a*sn+b*cs; return [x*G, (-z+y*.42)*G, y]; };
  const f = h<6 ? h/6*Math.PI*2 : 0, lauf = h<6, schlag = h===SZ_POSE.schuss, jubel = h===SZ_POSE.jubel1 || h===SZ_POSE.jubel2, hoch = lauf ? Math.abs(Math.cos(f))*.07 : h===SZ_POSE.jubel2 ? .3 : 0, vor = lauf ? .13 : schlag ? -.12 : 0;
  const teile = [], seg = (p, q, dicke, farbe) => teile.push({p, q, d:dicke*G, f:farbe, t:(p[2]+q[2])/2});
  [-1,1].forEach(s=>{ const ph = f+(s>0 ? Math.PI : 0);
    let hu = lauf ? Math.sin(ph)*.85 : schlag ? (s>0 ? 1.15 : -.35) : liegt ? s*.25 : boden ? (s>0 ? .5 : 0) : h===SZ_POSE.jubel2 ? s*.35 : 0, kn = lauf ? Math.max(0, Math.cos(ph))*1.35+.15 : schlag ? .15 : h===SZ_POSE.jubel2 ? .9 : boden ? .6 : .06;
    const st = lauf || schlag ? .1 : .14, hz = .92+hoch, H = [0,s*st*.9,hz], K = [Math.sin(hu)*.45, s*st*1.1, hz-Math.cos(hu)*.45], F = [K[0]+Math.sin(hu-kn)*.44, s*st*1.2, K[2]-Math.cos(hu-kn)*.44], M = [(H[0]+K[0]*1.4)/2.2, s*st, (H[2]+K[2]*1.3)/2.3];
    seg(P(...K), P(...F), .15, look.stutzen); seg(P(...F), P(F[0]+.15,F[1],F[2]-.02), .13, look.schuh); seg(P(...H), P(...K), .19, look.bein || look.haut); seg(P(...H), P(...M), .25, look.hose);
    const S0 = [vor, s*.21, 1.42+hoch]; let E, D;
    if(jubel || liegt){ E = [vor+.05,s*.36,1.68+hoch]; D = [vor+.05,s*(h===SZ_POSE.jubel1 ? .42 : .28),1.98+hoch]; }
    else if((h===SZ_POSE.karte || h===SZ_POSE.winkt) && s>0){ E = [.1,.26,1.68]; D = [.12,.24,1.98]; }
    else if(h===SZ_POSE.frust){ E = [vor-.05,s*.44,1.2]; D = [vor+.05,s*.2,1.0]; }
    else if(schlag){ E = [-s*.2,s*.42,1.3]; D = [-s*.3,s*.62,1.35]; }
    else { const a = lauf ? -Math.sin(ph)*.95 : .08; E = [vor+Math.sin(a)*.28, s*.29, 1.42+hoch-Math.cos(a)*.28]; D = lauf ? [E[0]+Math.cos(a)*.2+.04, s*.24, E[2]+Math.sin(a)*.2+.04] : [E[0]+.05, s*.3, E[2]-.26]; }
    seg(P(...E), P(...D), .1, look.langarm ? look.aermel : look.haut); seg(P(...S0), P(...E), .14, look.aermel); if(look.handschuh) seg(P(...D), P(...D), .17, '#f4f4f4'); });
  // Rumpf als kräftiger Strich zwischen Schultern und Hüfte
  const rumpf = [P(vor,-.13,1.36+hoch), P(vor,.13,1.36+hoch), P(0,.1,.98+hoch), P(0,-.1,.98+hoch)], kopf = P(vor*1.5, 0, (h===SZ_POSE.frust ? 1.62 : 1.7)+hoch), rt = rumpf.reduce((a,p)=>a+p[2],0)/4, R = .165*G;
  const strich = (t, plus, farbe) => { c.lineCap = 'round'; c.lineWidth = t.d+plus; c.strokeStyle = farbe; c.beginPath(); c.moveTo(t.p[0],t.p[1]); c.lineTo(t.q[0]+.01,t.q[1]); c.stroke(); };
  const koerper = (plus, farbe) => { c.lineJoin = 'round'; c.lineWidth = .2*G+plus; c.strokeStyle = c.fillStyle = farbe; c.beginPath(); rumpf.forEach((p,i)=> i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.closePath(); c.fill(); c.stroke(); };
  const rand = Math.max(1.2, .07*G), umriss = 'rgba(8,26,18,.72)';
  teile.forEach(t=>strich(t, rand, umriss)); koerper(rand, umriss); c.fillStyle = umriss; c.beginPath(); c.arc(kopf[0],kopf[1],R+rand/2,0,6.3); c.fill();
  teile.sort((a,b)=>a.t-b.t); const hinten = teile.filter(t=>t.t<rt-.01), vorn = teile.filter(t=>t.t>=rt-.01);
  hinten.forEach(t=>{ strich(t, 0, szTon(t.f,-.16)); });
  koerper(0, look.trikot);
  // Lichtkante links, Schatten rechts
  c.lineWidth = .1*G; c.strokeStyle = szTon(look.trikot,.32); const li = rumpf.slice().sort((a,b)=>a[0]-b[0]), re = li.slice(2).sort((a,b)=>a[1]-b[1]); const l2 = li.slice(0,2).sort((a,b)=>a[1]-b[1]);
  c.beginPath(); c.moveTo(l2[0][0]-.03*G,l2[0][1]); c.lineTo(l2[1][0]-.03*G,l2[1][1]); c.stroke(); c.strokeStyle = szTon(look.trikot,-.22); c.beginPath(); c.moveTo(re[0][0]+.04*G,re[0][1]); c.lineTo(re[1][0]+.04*G,re[1][1]); c.stroke();
  vorn.forEach(t=>strich(t, 0, t.f));
  // Kopf: Haare liegen auf der abgewandten Seite
  const kx = kopf[0], ky = kopf[1], haare = () => { c.fillStyle = look.haar; c.beginPath(); c.arc(kx-cs*.045*G, ky-.05*G-sn*.02*G, R*.98, 0, 6.3); c.fill(); }, gesicht = () => { c.fillStyle = look.haut; c.beginPath(); c.arc(kx+cs*.05*G, ky+.045*G, R*.84, 0, 6.3); c.fill(); };
  if(sn>-.5){ haare(); gesicht(); if(look.haar!==look.haut){ c.fillStyle = look.haar; c.beginPath(); c.arc(kx-cs*.03*G, ky-.05*G, R*.96, Math.PI*1.03, Math.PI*1.97); c.fill(); } } else { gesicht(); haare(); }
  c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(kx-.06*G, ky-.08*G, R*.4, 0, 6.3); c.fill();
}
function szFigur(B, look, richtung, h, p){
  const k = look.k+richtung+'_'+h; let o = B.zellen.get(k);
  if(!o && B.fest && p){ if(B.neu>=2 && p.zelle) return p.zelle; B.neu++; } // höchstens zwei neue Haltungen je Bild, sonst bleibt kurz die alte stehen
  if(!o && B.zellen.size>900) B.zellen.clear(); // Speicher alter Geräte schonen
  if(!o){ o = document.createElement('canvas'); const u = B.fein; o.width = Math.ceil(SZ_ZELLE[0]*u); o.height = Math.ceil(SZ_ZELLE[1]*u); const c = o.getContext('2d'); c.translate(o.width/2, SZ_ZELLE[2]*u); szFigurMalen(c, u, richtung, h, look); B.zellen.set(k, o); }
  if(p) p.zelle = o;
  return o;
}
// Aussehen je Spieler: Trikot des Vereins, Haut und Haare ähnlich dem Porträt, auf wenige Töne gerundet, damit sich Mitspieler die gemalten Figuren teilen
const szHaar = h => h==='#8d8a84' ? h : HAARFARBE.hell.includes(h) ? HAARFARBE.hell[1] : HAARFARBE.braun.includes(h) ? HAARFARBE.braun[1] : HAARFARBE.dunkel[0];
function szLook(B, p){
  if(p.look && p.lookVon===B) return p.look;
  const q = spielerMap(S)[p.id], a = q ? aussehen(q) : {haut:HAUT[1], haar:'#3a2617', frisur:'kurz'}, tw = p.rolle==='TW', haut = HAUT[(B.fest ? [0,0,2,2,4,4] : [0,0,2,3,4,4])[Math.max(0, HAUT.indexOf(a.haut))]][0], [t,h] = tw ? B.torwart[p.s] : B.farben[p.s];
  const look = {trikot:t, aermel:tw ? szTon(t,-.18) : szAbstand(t,h)<40 ? t : h, hose:tw ? szTon(t,-.45) : h, stutzen:tw ? szTon(t,-.45) : t, haut, haar:['glatze','kranz'].includes(a.frisur) ? haut : B.fest ? (szHell(szHaar(a.haar)) ? HAARFARBE.hell[1] : HAARFARBE.braun[0]) : szHaar(a.haar), schuh:'#15191b', langarm:tw || B.lage.schnee, handschuh:tw};
  look.k = Object.values(look).join('|')+'|'; p.look = look; p.lookVon = B; return look;
}
const SZ_SCHIRI = [['#16191b','#16191b'],['#f2dc2e','#16191b'],['#f08bbd','#16191b'],['#5fd0e8','#16191b']], SZ_TW = ['#f2c21a','#ee6a2c','#3fa7dd','#9a5cc0','#37c27a','#c9ced1'];

// ----- Aufbau vor dem ersten Bild -----
let szLager = null; // Bühne des laufenden Spiels, damit nach jeder Pause nicht neu gemalt wird
function szAufbauen(cv, f, sparsam){
  const lage = szLage(), breite = cv.clientWidth || 600, dpr = sparsam ? 1 : Math.min(window.devicePixelRatio||1, 2), hoehe = Math.round(breite/1.6), handy = breite<480;
  cv.width = Math.round(breite*dpr); cv.height = Math.round(hoehe*dpr);
  const grund = handy ? SZ.handy : SZ.tv, ppu = Math.min(sparsam ? 9 : 15, breite*dpr/grund*1.1), schluessel = [vogel.spiel, Math.round(ppu*4), !!sparsam, lage.sp.z].join('|');
  if(!szLager || szLager.schluessel!==schluessel) szLager = Object.assign(szBuehne(ppu, lage, !sparsam), {schluessel, zellen:new Map()});
  const B = {cv, c:cv.getContext('2d'), breite, hoehe, dpr, handy, grund, sparsam, lage, farben:f, buehne:szLager, zellen:szLager.zellen, fein:Math.min(sparsam ? 9 : 19, breite*dpr/grund*1.15), schrift:handy ? 12 : 14};
  const V = vogel; if(!V.cam) V.cam = {x:52.5, y:92, w:SZ.x1-SZ.x0-24}; // erstes Bild: Anflug aus der Totalen
  B.tropfen = szTropfen(lage, sparsam ? 0 : 1);
  return szAusstatten(B);
}
const szTropfen = (lage, anteil) => lage.wetter==='regen' || lage.wetter==='schnee' ? Array.from({length:Math.round(85*anteil)}, ()=>[Math.random(),Math.random(),.6+Math.random()*.8]) : [];
// Trikots der Torhüter und Schiedsrichter, Trainer, Schatten
function szAusstatten(B){
  const f = B.farben, lage = B.lage, naehe = (x, zu) => Math.min(...zu.map(z=>szAbstand(Array.isArray(x) ? x[0] : x, z))), weit = (liste, zu) => liste.slice().sort((a,b)=>naehe(b,zu)-naehe(a,zu)); // die Farbe, die am wenigsten verwechselt wird, zuerst
  const tw0 = weit(SZ_TW, [f[0][0],f[1][0],'#2b8a4a'])[0], tw1 = weit(SZ_TW, [f[0][0],f[1][0],tw0,'#2b8a4a'])[0]; B.torwart = [[tw0,tw0],[tw1,tw1]];
  const sr = weit(SZ_SCHIRI, [f[0][0],f[1][0],tw0,tw1,'#2b8a4a'])[0]; B.schiriLook = {trikot:sr[0], aermel:sr[0], hose:sr[1], stutzen:sr[1], haut:HAUT[2][0], haar:'#17130f', schuh:'#111', langarm:false, k:'sr'+sr[0]};
  B.trainerLook = f.map((x,i)=>({trikot:'#22303a', aermel:'#22303a', hose:'#1a252d', stutzen:'#1a252d', bein:'#1a252d', haut:HAUT[1][0], haar:i ? '#3a2617' : '#8d8a84', schuh:'#111', langarm:true, k:'tr'+i}));
  // Schatten: bei Flutlicht vier schwache Arme, bei Sonne ein langer, sonst ein weicher Fleck
  const u = B.fein, o = document.createElement('canvas'), g = o.getContext('2d'); o.width = Math.ceil(7*u); o.height = Math.ceil(3*u); g.translate(o.width/2, o.height/2);
  const fleck = (x,y,rx,ry,w,a) => { g.save(); g.translate(x*u,y*u); g.rotate(w); g.scale(rx*u,ry*u); const v = g.createRadialGradient(0,0,0,0,0,1); v.addColorStop(0,`rgba(3,24,12,${a})`); v.addColorStop(.6,`rgba(3,24,12,${a*.7})`); v.addColorStop(1,'rgba(3,24,12,0)'); g.fillStyle = v; g.beginPath(); g.arc(0,0,1,0,6.3); g.fill(); g.restore(); };
  fleck(0,0,1,.42,0,.5);
  if(lage.nacht) [[1.2,.5,.42],[-1.2,.5,-.42],[1.2,-.5,-.42],[-1.2,-.5,.42]].forEach(([x,y,w])=>fleck(x,y,1.5,.24,w,.26)); else if(lage.wetter==='klar') fleck(1.3,.35,1.8,.34,.25,.42);
  B.schatten = o;
  const V = vogel; V.sr = V.sr || {x:52.5, y:26, ph:0}; V.lr = V.lr || [{x:30,y:-1.6,ph:0},{x:75,y:69.8,ph:1}];
  return B;
}

// ----- Ein Bild -----
function szGang(p, dt){ // Richtung und Schrittphase aus der Bewegung
  const dx = p.x-(p.lx===undefined ? p.x : p.lx), dy = p.y-(p.ly===undefined ? p.y : p.ly), weg = Math.hypot(dx,dy), v = weg/Math.max(dt,1)*1000; p.lx = p.x; p.ly = p.y;
  p.v = (p.v||0)*.7+v*.3; p.schritt = ((p.schritt||0)+Math.min(weg*1.15,.95))%6; if(p.v>1.7 && weg>.01) p.w = Math.atan2(dy,dx);
  p.rennt = p.rennt ? p.v>1.5 : p.v>2.4; }
const szRicht = w => ((Math.round(w/(Math.PI/4))%8)+8)%8;
function szZeichnen(B, jetzt, dt){
  const V = vogel, c = B.c, b = V.ball, L = B.buehne, sicher = Math.min(dt,120), leute = Object.values(V.leute);
  // Jubel beginnt: Konfetti, Schriftzug, bebendes Bild
  if(V.jubel && B.jubelVon!==V.jubel){ B.jubelVon = V.jubel; B.jubelAb = jetzt; const f = B.farben[V.jubel.s]; B.konfetti = Array.from({length:B.fest ? [30,14,0][B.stufe] : B.sparsam ? 0 : 90},()=>({x:Math.random(), y:-.15-Math.random()*.7, v:.25+Math.random()*.3, s:Math.random()*6, f:[f[0],f[1],'#fff','#f5cf6b'][Math.floor(Math.random()*4)]})); }
  if(!V.jubel) B.jubelVon = null;
  const jubelt = !!V.jubel, seit = jetzt-(B.jubelAb||0);
  // Kamera folgt dem Ball weich, bei Angriffen fährt sie heran
  const bp = szP(b.x, b.y, 0), ganz = feldSicht==='ganz', K = B.fest || V.cam, form = B.breite/B.hoehe, ziel = V.jubel ? szP(V.jubel.x, V.jubel.y, 0) : V.platz ? szP(V.platz.ort.x, V.platz.ort.y, 0) : bp;
  if(!B.fest){ const wZ = V.platz && V.platz.pfiff ? (B.handy ? 24 : 32) : ganz ? 136 : B.grund*(jubelt ? .66 : V.name ? .8 : 1), traege = 1-Math.exp(-sicher/(V.skript||jubelt ? 420 : 800)); K.w += (wZ-K.w)*traege;
  const hK = K.w/form; K.x += ((ganz && !V.platz ? 52.5 : ziel[0])-K.x)*traege; K.y += ((ganz && !V.platz ? 86 : ziel[1]-hK*.13)-K.y)*traege; }
  const hK = K.w/form, wackel = jubelt && !B.fest && seit<700 ? Math.sin(seit/28)*(1-seit/700)*.35 : 0, x0 = begrenzt(K.x-K.w/2, SZ.x0, SZ.x1-K.w)+wackel*0, y0 = begrenzt(K.y-hK/2, SZ.y0, SZ.y1-hK)+wackel, m = B.breite*B.dpr/K.w;
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled = true;
  const blatt = (bild, bis) => { const p = L.ppu, h = Math.min(hK, bis===undefined ? hK : SZ.y0+bis-y0); if(h<=.1) return; c.drawImage(bild, (x0-SZ.x0)*p, Math.max(0,(y0-SZ.y0)*p), K.w*p, h*p, 0, 0, K.w*m, h*m); };
  if(B.fest) c.clearRect(0, 0, B.cv.width, B.cv.height); else blatt(L.bild); // bei stehender Kamera liegt das Stadion als eigenes Blatt darunter
  // Publikum: sonst schunkelt es gemächlich, beim Tor springt es
  if(L.jubel && !B.fest && Math.floor(jetzt/(jubelt && V.jubel.s===0 ? 170 : jubelt ? 700 : V.name ? 420 : 1500))%2) blatt(L.jubel.o, L.jubel.h);
  c.setTransform(m,0,0,m,-x0*m,-y0*m);
  if(B.lage.nacht && !B.sparsam && !B.fest && Math.random()<(jubelt ? .9 : .12)){ const q = szP(Math.random()*105, -9-Math.random()*12, 2+Math.random()*10); c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0],q[1],.35,0,6.3); c.fill(); } // Blitzlicht

  // Schiedsrichter, Assistenten und Trainer spielen nur fürs Auge mit
  const zu = (p, x, y, t) => { const w = 1-Math.exp(-sicher/t); p.x += (x-p.x)*w; p.y += (y-p.y)*w; }, sr = V.sr, karte = V.karte;
  if(V.platz){} else if(karte) zu(sr, karte.p.x-2.6, karte.p.y+.6, 260); else zu(sr, begrenzt(b.x+(b.x>52.5 ? -8 : 8),8,97), begrenzt(b.y+(b.y>34 ? -7 : 7),5,63), 1300);
  const letzter = s => { const xs = leute.filter(p=>p.s===s && !p.ab && p.rolle!=='TW').map(p=>p.x); return xs.length ? (s ? Math.max(...xs) : Math.min(...xs)) : 52; };
  zu(V.lr[0], Math.min(52, letzter(0)), -1.6, 500); zu(V.lr[1], Math.max(53, letzter(1)), 69.8, 500);
  leute.forEach(p=>szGang(p, dt)); szGang(sr, dt); V.lr.forEach(p=>szGang(p, dt));
  const tr = V.tr || (V.tr = [{x:44,y:72.2},{x:61,y:72.2}]);
  const alle = leute.map(p=>[p.y,p,0]).concat([[sr.y,sr,1],[V.lr[0].y,V.lr[0],2],[V.lr[1].y,V.lr[1],2],[tr[0].y,tr[0],3],[tr[1].y,tr[1],4]]).sort((x,y)=>x[0]-y[0]);
  const zeig = (bild, x, y, br, ho, fuss, s) => c.drawImage(bild, x-br/2*s, y-fuss*s, br*s, ho*s);
  alle.forEach(([,p])=>{ const q = szP(p.x,p.y,0); zeig(B.schatten, q[0], q[1], 7, 3, 1.5, szS(p.y)*.8); });
  const traeger = b.ziel && b.ziel.id && b.t>=1 ? b.ziel : null;
  // Fußring: wer den Ball hat, dazu die Schwachstelle in Gelb
  const ring = (p, f, br) => { const q = szP(p.x,p.y,0), s = szS(p.y); c.strokeStyle = f; c.lineWidth = br; c.beginPath(); c.ellipse(q[0],q[1],1.35*s,.6*s,0,0,6.3); c.stroke(); };
  (V.schwach||[]).forEach(p=>{ if(!p.ab) ring(p,'#ffcf4d',.28); }); if(traeger && !jubelt) ring(traeger,'rgba(255,255,255,.85)',.2);
  const ballBild = () => { const h = b.t<1 ? Math.sin(Math.PI*b.t)*(b.bogen*3.4+(b.schuss ? .9 : .15)) : 0, s = szS(b.y), q = szP(b.x,b.y,0), k = szP(b.x,b.y,h+.45), rad = Math.max(.46*s, 2.6*B.dpr/m);
    c.fillStyle = 'rgba(3,24,12,.42)'; c.beginPath(); c.ellipse(q[0],q[1],rad*1.05,rad*.5,0,0,6.3); c.fill();
    const sp = B.spur || (B.spur = []); if(b.t<1) sp.push(k); else sp.length = 0; if(sp.length>7) sp.shift();
    if(sp.length>2 && (b.schuss || b.bogen)){ c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = rad*1.1; c.lineCap = 'round'; c.beginPath(); sp.forEach((x,i)=> i ? c.lineTo(x[0],x[1]) : c.moveTo(x[0],x[1])); c.stroke(); }
    c.fillStyle = '#0b2417'; c.beginPath(); c.arc(k[0],k[1],rad+.09,0,6.3); c.fill(); c.fillStyle = B.lage.schnee ? '#ff7a2c' : '#fff'; c.beginPath(); c.arc(k[0],k[1],rad,0,6.3); c.fill();
    const d = (b.x+b.y)*1.3; c.fillStyle = '#26332d'; for(let i=0;i<3;i++){ c.beginPath(); c.arc(k[0]+Math.cos(d+i*2.1)*rad*.55, k[1]+Math.sin(d+i*2.1)*rad*.5, rad*.24, 0, 6.3); c.fill(); } };
  let ballDa = false;
  alle.forEach(([,p,art])=>{
    if(!ballDa && p.y>b.y+.3){ ballBild(); ballDa = true; }
    const s = szS(p.y), q = szP(p.x,p.y,0); let h = p.rennt ? (B.fest ? Math.floor(p.schritt/1.5)*1.5 : Math.floor(p.schritt)) : SZ_POSE.steht, w = p.rennt && p.w!==undefined ? p.w : Math.atan2(b.y-p.y, b.x-p.x), look, auf = 0;
    if(art===0){ look = szLook(B, p);
      if(p.pose){ h = p.pose.h; w = p.pose.w; }
      else if(p.hecht && jetzt-p.hecht.t<p.hecht.ms){ const n = (jetzt-p.hecht.t)/p.hecht.ms; w = p.s ? Math.PI : 0; h = (p.hecht.y<0)===(p.s===0) ? SZ_POSE.hechtL : SZ_POSE.hechtR; auf = Math.sin(Math.min(1,n*1.4)*Math.PI)*1.1; }
      else if(p.sprung && jetzt-p.sprung<420){ auf = Math.sin((jetzt-p.sprung)/420*Math.PI)*.9; } // Kopfball
      else if(p.kick && jetzt-p.kick<230) h = SZ_POSE.schuss;
      else if(jubelt && p.s===V.jubel.s && !p.rennt){ const n = Math.floor(jetzt/230+p.ph)%2; h = n ? SZ_POSE.jubel2 : SZ_POSE.jubel1; w = Math.PI/2; auf = n ? .5 : 0; }
      else if(jubelt && p.s!==V.jubel.s){ if(!p.rennt){ h = SZ_POSE.frust; w = B.fest ? Math.PI/2 : p.ph; } }
      else if(p.blass>jetzt) h = SZ_POSE.boden; }
    else if(art===1){ look = B.schiriLook; if(karte && Math.hypot(sr.x-karte.p.x, sr.y-karte.p.y)<4.5){ h = SZ_POSE.karte; w = V.platz ? (V.platz.s ? .5 : Math.PI-.5) : .6; } }
    else if(art===2) look = B.schiriLook;
    else { const i = art-3; look = B.trainerLook[i]; w = jubelt && V.jubel.s===i ? Math.PI/2 : -Math.PI/2; if(jubelt) h = V.jubel.s===i ? (Math.floor(jetzt/230)%2 ? SZ_POSE.jubel1 : SZ_POSE.jubel2) : SZ_POSE.frust; else if(V.name && V.name.s===i) h = SZ_POSE.winkt; }
    zeig(szFigur(B, look, szRicht(w), h, p), q[0], q[1]-auf*s, ...SZ_ZELLE, s);
    if(art===0 && p.gelb && !p.ab && !B.fest){ const x = q[0]+.75*s, y = q[1]-4.6*s; c.fillStyle = '#0b2417'; c.fillRect(x-.1, y-.1, 1.1, 1.5); c.fillStyle = '#ffd21f'; c.fillRect(x, y, .9, 1.3); } // Verwarnte
    if(art===1 && h===SZ_POSE.karte){ c.save(); if(karte.ab) c.translate(q[0]+(V.platz && !V.platz.s ? -.45 : 0)*s, q[1]-4.95*s); else c.translate(q[0]-.2*s, q[1]-4.5*s); c.rotate(-.12); if(karte.ab){ const n = Math.min(1,(jetzt-karte.ab)/260), g = n*((V.nah ? .72 : 1)+.5*Math.sin(n*Math.PI)); c.scale(g,g); } if(karte.zwei){ c.save(); c.translate(-1.25,.1); c.rotate(-.2); c.fillStyle = '#0b2417'; c.fillRect(-.75,-1.05,1.5,2.1); c.fillStyle = '#f2c21a'; c.fillRect(-.63,-.93,1.26,1.86); c.restore(); } c.fillStyle = '#0b2417'; c.fillRect(-.75,-1.05,1.5,2.1); c.fillStyle = karte.f; c.fillRect(-.63,-.93,1.26,1.86); c.restore(); }
  });
  if(!ballDa) ballBild();
  L.netze.forEach((n,i)=>(!B.fest || i===K.seite) && c.drawImage(n.o, n.x, n.y, n.w, n.h));

  // Ab hier in Bildschirmpunkten: Schilder, Wetter, Schriftzug, Übersicht
  c.setTransform(B.dpr,0,0,B.dpr,0,0); const e = B.breite/K.w, bs = (x,y,z) => { const q = szP(x,y,z); return [(q[0]-x0)*e, (q[1]-y0)*e]; };
  const schild = (p, grund, farbe) => { const q = bs(p.x,p.y,0); if(q[0]<-20 || q[0]>B.breite+20) return; c.font = `600 ${B.schrift}px Barlow,sans-serif`; c.textAlign = 'center'; const w = c.measureText(p.name).width/2+6, x = begrenzt(q[0], w+2, B.breite-w-2), y = Math.min(q[1]+5, B.hoehe-B.schrift-8); c.fillStyle = grund; c.fillRect(x-w,y,2*w,B.schrift+5); c.fillStyle = farbe; c.fillText(p.name,x,y+B.schrift); };
  (V.schwach||[]).forEach(p=>{ if(p!==V.name && p!==traeger && !p.ab) schild(p,'#ffcf4d','#1d1500'); });
  if(V.name) schild(V.name,'#082316','#fff'); else if(traeger) schild(traeger, (V.schwach||[]).includes(traeger) ? '#ffcf4d' : 'rgba(8,35,22,.72)', (V.schwach||[]).includes(traeger) ? '#1d1500' : '#fff');
  if(B.tropfen.length){ const schnee = B.lage.wetter==='schnee', t = jetzt/1000; c.beginPath();
    B.tropfen.forEach(([x,y,g],i)=>{ const yy = ((y+t*(schnee ? .09 : 1.5)*g)%1)*B.hoehe, xx = ((x+(schnee ? Math.sin(t*.8+i)*.02+t*.012 : -t*.12*g)-K.x*.004)%1+1)%1*B.breite; if(schnee){ c.moveTo(xx+2*g,yy); c.arc(xx,yy,1.7*g,0,6.3); } else { c.moveTo(xx,yy); c.lineTo(xx-2.4*g,yy+13*g); } });
    if(schnee){ c.fillStyle = 'rgba(255,255,255,.88)'; c.fill(); } else { c.strokeStyle = 'rgba(220,236,246,.42)'; c.lineWidth = 1.1; c.stroke(); } }
  if(jubelt){ const f = B.farben[V.jubel.s], rein = Math.min(1, seit/240), a = Math.min(rein, begrenzt((2300-seit)/400,0,1)), gross = B.breite*(.3-.09*rein), y = B.hoehe*.17; (B.konfetti||[]).forEach(k=>{ const yy = (k.y+seit/1000*k.v)*B.hoehe; if(yy<0 || yy>B.hoehe) return; c.save(); c.translate(k.x*B.breite+Math.sin(seit/300+k.s)*9, yy); if(!B.fest) c.rotate(k.s+seit/260); c.fillStyle = k.f; c.fillRect(-4,-2.2,8,4.4); c.restore(); });
    if(a>0 && !B.fest){ c.globalAlpha = a; c.font = `700 ${gross}px "Barlow Condensed",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = gross*.12; c.strokeStyle = szHell(f[0]) ? '#0b2417' : '#fff'; c.strokeText('TOR!', B.breite/2, y+gross*.25); c.fillStyle = f[0]; c.fillText('TOR!', B.breite/2, y+gross*.25); c.globalAlpha = 1; } }
  // Übersicht über das ganze Feld, damit trotz Kamerafahrt die Ordnung sichtbar bleibt
  if(bp[0]<44) B.rechts = true; else if(bp[0]>61) B.rechts = false; // liegt immer auf der Seite, auf der gerade nichts los ist
  if(!ganz && !B.fest){ const w = B.handy ? 92 : 132, h = w*68/105, x = B.rechts ? B.breite-w-8 : 8, y = B.hoehe-h-8, punkt = B.handy ? 2.3 : 3; c.fillStyle = 'rgba(6,30,18,.66)'; c.fillRect(x-3,y-3,w+6,h+6); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.strokeRect(x,y,w,h); c.beginPath(); c.moveTo(x+w/2,y); c.lineTo(x+w/2,y+h); c.stroke();
    [0,1].forEach(s=>{ [[punkt+1,szHell(B.farben[s][0]) ? '#0b2417' : '#e8f1ec'],[punkt,B.farben[s][0]]].forEach(([r,f])=>{ c.fillStyle = f; c.beginPath(); leute.forEach(p=>{ if(p.s!==s || p.ab) return; const px = x+p.x/105*w, py = y+p.y/68*h; c.moveTo(px+r,py); c.arc(px,py,r,0,6.3); }); c.fill(); }); });
    c.fillStyle = '#f5cf6b'; c.beginPath(); c.arc(x+begrenzt(b.x,0,105)/105*w, y+begrenzt(b.y,0,68)/68*h, punkt*.85, 0, 6.3); c.fill(); }
}

// ----- Tempo im Blick: zu langsame Geräte bekommen erst weniger Feinheiten, dann die Ansicht von oben -----
let szSparsam = false, szMess = [];
function szTempo(dt){ // liefert true, wenn neu aufgebaut werden muss
  if(dt>600) return false; // Bildschirm war aus oder die Bühne wurde gerade gemalt
  szMess.push(dt); if(szMess.length<90) return false;
  const mitte = szMess.sort((a,b)=>a-b)[60]; szMess = []; if(mitte<75) return false;
  if(!szSparsam){ szSparsam = true; return true; }
  sichtSetzen('mix'); melde('Ein ganzes Spiel in 3D ist zu viel für das Gerät. Jetzt gibt es nur noch Tore und wichtige Szenen in 3D.'); return true;
}

// ----- Kurze Szenen in 3D: Das Spiel läuft von oben, bei Toren und wichtigen Szenen blendet das Bild um -----
// Drei Blätter liegen übereinander: Stadion (steht still), springendes Publikum (wird nur ein- und ausgeblendet) und die Figuren. Neu gezeichnet werden nur die Figuren.
// Die Fahrt auf das Tor zu macht der Browser selbst über CSS. Figuren entstehen vorab in den ruhigen Minuten (szVorwaermen).
const RAUM = {breite:[720,560,420], fein:[10,8,6.5], jeSpiel:5, langsam:80}; // Bildbreite und Figurengröße je Stufe, Szenen ohne Tor je Spiel, ab wann (ms je Bild) es eine Stufe einfacher wird
let raumStufe = (()=>{ try{ return begrenzt(+localStorage.getItem('fm_raumstufe') || 0, 0, 2); }catch(e){ return 0; } })();
const raumHtml = () => `<div id="raumSzene" class="raumszene" hidden aria-hidden="true"><div class="rfahrt"><canvas id="raumGrund"></canvas><canvas id="raumJubel"></canvas><canvas id="raumLeute"></canvas></div><b class="rtorruf">TOR!</b></div>`;
function raumAufbauen(f){
  const cv = $('raumLeute'); if(!cv) return null;
  const lage = szLage(), feld = $('vogelBild'), breite = feld.clientWidth || 600, hoehe = Math.round(breite*74/111), handy = breite<480, w = handy ? 58 : 76, schluessel = ['mix', vogel.spiel, breite, lage.sp.z].join('|');
  if(!szLager || szLager.schluessel!==schluessel){ // einmal je Spiel: Stadion malen, die beiden Torseiten ausschneiden, den Rest wegwerfen
    const ppu = Math.min(9.5, Math.max(breite,480)/w), b = szBuehne(ppu, lage, true), h = w/1.5;
    const seiten = [0,1].map(s=>{ const x0 = s ? -7 : 112-w, y0 = handy ? 70 : 61; // s: Tor rechts (0) oder links (1)
      const schnitt = (q, hoch) => { const o = document.createElement('canvas'); o.width = Math.round(w*ppu); o.height = Math.round(hoch*ppu); o.getContext('2d').drawImage(q, -(x0-SZ.x0)*ppu, -(y0-SZ.y0)*ppu); return o; };
      return {x0, y0, grund:schnitt(b.bild, h), jubel:schnitt(b.jubel.o, Math.max(1, b.jubel.h+SZ.y0-y0))}; });
    szLager = {schluessel, seiten, netze:b.netze, ppu, zellen:new Map()}; }
  const B = {cv, c:cv.getContext('2d'), breite, hoehe, handy, sparsam:true, stufe:raumStufe, lage, farben:f, buehne:szLager, zellen:szLager.zellen, schrift:handy ? 12 : 14, fest:{w, x:0, y:0, seite:0}, neu:0, reihe:null, zeiten:[]};
  B.tropfen = szTropfen(lage, [.45,.2,0][raumStufe]); raumGroesse(B); return szAusstatten(B);
}
function raumGroesse(B){ B.dpr = Math.min(RAUM.breite[B.stufe]/B.breite, window.devicePixelRatio||1); B.cv.width = Math.round(B.breite*B.dpr); B.cv.height = Math.round(B.hoehe*B.dpr); const u = Math.min(RAUM.fein[B.stufe], B.breite*B.dpr/B.fest.w*1.1); if(szLager.fein!==u){ szLager.fein = u; B.zellen.clear(); B.reihe = null; } B.fein = u; }
// Seite 0: Tor rechts, 1: Tor links
function raumAn(seite, weit){ // weit: erst die ganze Ecke zeigen, die Fahrt beginnt mit der Flanke
  const B = vogel.raum, e = $('raumSzene'); if(!B || !e) return;
  const s = B.buehne.seiten[seite], legen = (id, bild) => { const o = $(id); o.width = bild.width; o.height = bild.height; o.getContext('2d').drawImage(bild,0,0); o.style.height = bild.height/s.grund.height*100+'%'; };
  Object.assign(B.fest, {seite, x:s.x0+B.fest.w/2, y:s.y0+B.fest.w/1.5/2}); legen('raumGrund', s.grund); legen('raumJubel', s.jubel);
  e.className = 'raumszene s'+seite; e.hidden = false; vogel.in3d = true; B.zeiten = [];
  Object.values(vogel.leute).concat(vogel.sr, vogel.lr).forEach(p=>{ p.lx = p.x; p.ly = p.y; p.zelle = null; });
  void e.offsetWidth; if(!weit) e.classList.add('nah');
}
function raumAus(){
  if(!vogel || !vogel.in3d) return;
  vogel.in3d = false; vogel.nah = null; const e = $('raumSzene'), B = vogel.raum; if(e) e.hidden = true;
  if(!B || B.zeiten.length<15) return;
  const z = B.zeiten.slice(5).sort((a,b)=>a-b), mitte = z[z.length>>1]; B.zeiten = [];
  if(mitte>RAUM.langsam && B.stufe<2){ B.stufe = ++raumStufe; try{ localStorage.setItem('fm_raumstufe', raumStufe); }catch(e){} B.tropfen = szTropfen(B.lage, [.45,.2,0][raumStufe]); raumGroesse(B); szAusstatten(B); Object.values(vogel.leute).forEach(p=>{ p.zelle = null; }); }
}
function raumZeichnen(B, jetzt, dt){
  B.neu = 0; if(dt<600) B.zeiten.push(dt); szZeichnen(B, jetzt, dt);
  if(vogel.jubel){ const e = $('raumSzene'), v = vogel.jubel.s; if(!e.classList.contains('tor')){ const f = B.farben[v]; e.style.setProperty('--f', f[0]); e.style.setProperty('--r', szHell(f[0]) ? '#0b2417' : '#fff'); e.classList.add('tor'); if(!v) e.classList.add('heim'); } }
}
// In den ruhigen Minuten je Bild ein paar Figuren auf Vorrat malen, damit die Szene selbst nur noch kopieren muss
function szVorwaermen(B){
  if(!B.reihe){ const gesehen = {}, r = []; Object.values(vogel.leute).forEach(p=>{ const l = szLook(B, p); if(gesehen[l.k]) return; gesehen[l.k] = 1;
      [0,1.5,3,4.5,SZ_POSE.steht].forEach(h=>{ for(let d=0;d<8;d++) r.push([l,d,h]); }); [SZ_POSE.jubel1,SZ_POSE.jubel2,SZ_POSE.frust].forEach(h=>r.push([l,2,h])); if(p.rolle==='TW') [0,4].forEach(d=>r.push([l,d,SZ_POSE.hechtL],[l,d,SZ_POSE.hechtR])); else for(let d=0;d<8;d++) r.push([l,d,SZ_POSE.schuss]); });
    [0,1.5,3,4.5,SZ_POSE.steht].forEach(h=>{ for(let d=0;d<8;d++) r.push([B.schiriLook,d,h]); }); B.reihe = r.reverse(); }
  const ab = performance.now(); while(B.reihe.length && performance.now()-ab<4){ const [l,d,h] = B.reihe.pop(); szFigur(B, l, d, h); }
}
// Was räumlich gezeigt wird: Tore, Elfmeter, aberkannte Tore (Platzverweise: js/platzverweis.js), dazu ein paar Paraden und Pfostentreffer
function raumWichtig(e){
  if(feldSicht!=='mix' || !vogel.raum) return false;
  if(['tor','elfer','aberkannt'].includes(e[1])) return true;
  if(e[1]!=='chance' || !['gehalten','pfosten'].includes(vogelAusgang(e)) || (vogel.zahl3d||0)>=RAUM.jeSpiel) return false;
  vogel.zahl3d = (vogel.zahl3d||0)+1; return true;
}

// ----- Standbild des Stadions für Büro, Spielbericht, Stadionseite und Startseite: dieselbe Bühne, kleiner gemalt und gemerkt -----
// Startseite: immer Flutlicht, immer ausverkauft
const titelBild = () => { const html = stadionbild({name:'Fußballmanager', kurz:'BRE', plaetze:70000}, 1, 8, {h:'start', g:'-'}); Object.assign(szBestellt[szBestellt.length-1], {nacht:true, wetter:'klar', schnee:false}); return html; };
// Meisterfeier: das eigene Stadion bei Flutlicht, voll und in Vereinsfarben
const feierBild = v => { const html = stadionbild(v, 1, 4, {h:v.id, g:'-'}); Object.assign(szBestellt[szBestellt.length-1], {nacht:true, wetter:'klar', schnee:false, titel:2, voll:1}); return html; };
let szBestellt = []; const szBilderLager = new Map();
const naechstesDort = v => S && (S.spieltag<=SPIELTAGE || pokalDran(S)) ? [spielVon(S, v.id)].find(sp=>sp && spielort(S, sp)===v) : null;
function stadionbild(v, auslastung, monat, sp){
  sp = sp || naechstesDort(v) || {h:v.id||v.kurz, g:'-'};
  const lage = szLageVon(sp, v, !!(S && istPokal(sp)), monat, auslastung); szBestellt.push(lage);
  return `<canvas class="stadion" data-bild="${szBestellt.length-1}" role="img" aria-label="Stadion von ${esc(v.name)}, ${v.plaetze.toLocaleString('de-DE')} Plätze"></canvas>`;
}
function szBilder(){ // nach jedem Aufbau der Seite
  const da = document.querySelectorAll('canvas[data-bild]');
  da.forEach(cv=>{ const l = szBestellt[+cv.dataset.bild]; delete cv.dataset.bild; if(!l || !cv.clientWidth) return;
    const dpr = Math.min(window.devicePixelRatio||1, 2), b = cv.clientWidth, h = cv.clientHeight, w = begrenzt(b/h*46, 92, 136), hoch = w*h/b, ppu = Math.min(12, b*dpr/w), st = l.ort.stadion;
    const k = JSON.stringify([l.ort.name, l.ort.plaetze, l.sp.h, l.sp.g, l.wetter, l.nacht, l.schnee, l.titel, Math.round(l.voll*20), Math.round(l.rasen/8), st && st.bau && st.bau.length, Math.round(ppu*3)]);
    let B = szBilderLager.get(k); if(!B){ B = szBuehne(ppu, l, false); szBilderLager.set(k, B); if(szBilderLager.size>4) szBilderLager.delete(szBilderLager.keys().next().value); }
    cv.width = Math.round(b*dpr); cv.height = Math.round(h*dpr); const c = cv.getContext('2d'), p = B.ppu, x0 = 52.5-w/2, y0 = begrenzt(98-hoch*.98, SZ.y0, [50,45,39,36][l.gr]);
    c.drawImage(B.bild, (x0-SZ.x0)*p, (y0-SZ.y0)*p, w*p, hoch*p, 0, 0, cv.width, cv.height);
    const m = cv.width/w; c.setTransform(m,0,0,m,-x0*m,-y0*m); B.netze.forEach(n=>c.drawImage(n.o,n.x,n.y,n.w,n.h)); c.setTransform(dpr,0,0,dpr,0,0);
    const r = festerZufall(k); if(l.wetter==='regen' || l.wetter==='schnee'){ c.beginPath(); for(let i=0;i<b/5;i++){ const x = r()*b, y = r()*h; if(l.schnee){ c.moveTo(x+1.6,y); c.arc(x,y,.7+r(),0,6.3); } else { c.moveTo(x,y); c.lineTo(x-2,y+11); } } if(l.schnee){ c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); } else { c.strokeStyle = 'rgba(225,238,246,.4)'; c.lineWidth = 1; c.stroke(); } } });
  szBestellt = [];
}
let szBreite = window.innerWidth; // nur Drehen zählt, die eingeblendete Tastatur ändert bloß die Höhe
window.addEventListener('resize', ()=>{ if(window.innerWidth===szBreite) return; szBreite = window.innerWidth; if(!uhr && document.querySelector('canvas.stadion')) renderHalten(); });
