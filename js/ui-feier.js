// ================= Meisterfeier: drei Bilder über der ganzen Seite. Schale im Stadion, Rede auf dem Rathausbalkon, Zahlen der Saison =================
// Öffnet sich je Titel einmal von selbst (feierMelden, vor dem Rückblick auf den Spieltag), später über das goldene Band im Büro und „Frühere Saisons“.
// Das Stadion ist ein Standbild (feierBild), Mannschaft und Rathaus sind SVG. Bewegt wird nur das Konfetti auf einem eigenen Blatt, höchstens 30 Bilder je Sekunde und nach KONFETTI.dauer ist Ruhe.
const KONFETTI = {dauer:14000, teile:110, bild:33};
let feierAuf = null, konfettiLauf = null; // feierAuf: {saison, vid, D: Daten, seite, antwort, neu}

const feierStoff = v => { const f = vereinsfarben(v).f, g = szHell(f[0]) && szHell(f[1]) ? '#17402a' : ''; return [f[0], f[1], g || f[1]]; };
function schaleSvg(x, y, g, v){ // eigene Form: Silberteller mit Lorbeerkranz und Steinen in den Vereinsfarben
  const [a,b] = feierStoff(v), stein = Array.from({length:10}, (_,i)=>{ const w = i*Math.PI/5; return `<circle cx="${(Math.cos(w)*38).toFixed(1)}" cy="${(Math.sin(w)*38).toFixed(1)}" r="4.2" fill="${i%2?a:b}" stroke="#7d8a93" stroke-width="1.2"/>`; }).join('');
  const blatt = Array.from({length:14}, (_,i)=>{ const w = i*360/14; return `<ellipse cx="0" cy="-25" rx="3" ry="6.5" fill="#aab6bd" transform="rotate(${w.toFixed(0)}) rotate(24 0 -25)"/>`; }).join('');
  return `<g transform="translate(${x} ${y}) scale(${g/100})"><circle r="50" fill="url(#f-silber)" stroke="#6f7c85" stroke-width="2"/><circle r="45.5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>${stein}<circle r="31" fill="#dfe6ea" stroke="#8c99a2" stroke-width="1.5"/>${blatt}<circle r="16.5" fill="url(#f-gold)" stroke="#8a6a12" stroke-width="1.4"/><path d="M0 -10.5L3 -3.6L10.4 -3L4.8 1.8L6.5 9.2L0 5.2L-6.5 9.2L-4.8 1.8L-10.4 -3L-3 -3.6Z" fill="#fff8dc"/><path class="f-blitz" d="M-30 -30L-26 -22L-18 -18L-26 -14L-30 -6L-34 -14L-42 -18L-34 -22Z" fill="#fff"/></g>`;
}
const feierDefs = `<defs>${verlaufDef('f-silber','x1="0" y1="0" x2="1" y2="1"',[[0,'#ffffff',1],[.35,'#c3ced5',1],[.6,'#f3f6f8',1],[1,'#8f9ca5',1]])}${verlaufDef('f-gold','x1="0" y1="0" x2="1" y2="1"',[[0,'#ffe9a3',1],[1,'#cf9a1d',1]])}${verlaufDef('f-abend','x1="0" y1="0" x2="0" y2="1"',[[0,'#14233f',1],[.55,'#5a4a78',1],[1,'#e58a5a',1]])}</defs>`;
// Porträt ohne Hintergrund als Teil eines größeren Bildes, gut gelaunt und im Trikot der Meistersaison
const feierKopf = (x, vid, X, Y, g) => portraet({...x.p, verein:vid, moral:3, frische:100, verl:0, sperre:0}, 'frei').replace('<svg ', `<svg x="${X}" y="${Y}" width="${g}" height="${g}" `);
const feierArm = (v, x0, y0, x1, y1, d) => { const [r,a] = vereinsfarben(v).t; return `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#0005" stroke-width="${d+2.5}" stroke-linecap="round"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="${a===r?r:a}" stroke-width="${d}" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="${d*.55}" fill="#eabf9b" stroke="#0004"/>`; };

// Ausschnitt passend zur Fläche: mehr Himmel im Hochformat, mehr Umgebung im Querformat. Gezeichnet wird in B mal H, der Rest liegt darüber und daneben
function feierRahmen(B, H, b, h){ const a = b/h, W = Math.max(B, H*a), T = Math.max(H, B/a); return {x:(B-W)/2, y:H-T, W, T, vb:`${((B-W)/2).toFixed(1)} ${(H-T).toFixed(1)} ${W.toFixed(1)} ${T.toFixed(1)}`}; }
// Bild 1: die Mannschaft hinter der Meisterwand, der Kapitän hebt die Schale
function feierMannschaft(D, v, b, h){
  const handy = b<h*1.15, B = handy ? 480 : 800, H = handy ? 500 : 450, R = feierRahmen(B, H, b, h), g = handy ? 104 : 118, [f0,f1,zeichen] = feierStoff(v), k = D.kapitaen, rest = D.elf.filter(x=>x!==k), reihen = handy ? [rest.slice(8), rest.slice(4,8), rest.slice(0,4)] : [rest.slice(4), rest.slice(0,4)]; // über dem Kapitän bleibt Platz für die Schale
  const vorn = H-(handy ? 118 : 112), ab = handy ? 66 : 74; let html = '';
  const arm = (cx, y, i) => { const s = i%2 ? 1 : -1, d = g*.12; return feierArm(v, cx+s*g*.35, y+g*.92, cx+s*g*.43, y+g*(i%3===0 ? .1 : .25), d); };
  reihen.forEach((l,r)=>{ if(r===reihen.length-1) return; const y = vorn-g*.86-(reihen.length-1-r)*ab, w = B/(handy ? 5 : 7.2), n = Math.ceil(l.length/2), ort = i => B/2+(i<n ? i-n : i-n+1)*w;
    html += `<g class="f-huepf" style="animation-delay:${-r*.31}s">${l.map((x,i)=>arm(ort(i), y, i+r)+feierKopf(x, D.vid, ort(i)-g/2, y, g)).join('')}</g>`; });
  const l = reihen[reihen.length-1].slice(); l.splice(Math.floor(l.length/2), 0, k); const y = vorn-g*.86, w = B/(l.length+(handy?.1:1.2)), x0 = (B-w*(l.length-1))/2, ki = l.indexOf(k), kx = x0+ki*w, G = g*1.16, ky = vorn-G*.86, sg = handy ? 128 : 142, sy = ky-sg*.3;
  html += `<g class="f-huepf" style="animation-delay:-.5s">${l.map((x,i)=>x===k?'':feierKopf(x, D.vid, x0+i*w-g/2, y, g)).join('')}</g>
    <g class="f-heben">${feierArm(v, kx-G*.36, ky+G*.92, kx-sg*.42, sy+sg*.22, G*.13)}${feierArm(v, kx+G*.36, ky+G*.92, kx+sg*.42, sy+sg*.22, G*.13)}${schaleSvg(kx, sy, sg, v)}</g>${k ? feierKopf(k, D.vid, kx-G/2, ky, G) : ''}`;
  const zaun = szHell(f0) ? '#14241c' : '#fff';
  return `<svg class="fteam" viewBox="${R.vb}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${feierDefs}${html}
    <path d="M-900 ${vorn}H${B+900}V${H+4}H-900Z" fill="${f0}"/><path d="M-900 ${vorn}H${B+900}V${vorn+7}H-900Z" fill="${f1}"/><path d="M-900 ${H-12}H${B+900}V${H+4}H-900Z" fill="#0004"/>
    <text x="${B/2}" y="${vorn+(handy?64:66)}" text-anchor="middle" font-size="${handy?66:70}" fill="${zaun}" letter-spacing="3">MEISTER</text><text x="${B/2}" y="${vorn+(handy?92:95)}" text-anchor="middle" font-size="25" fill="${zaun}" opacity=".85" letter-spacing="2">${saisonText(D.saison)}</text>
    ${[-1,1].map(s=>`<svg x="${B/2+s*(handy?192:235)-28}" y="${vorn+22}" width="56" height="56" viewBox="0 0 48 48">${wappen(v).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>`).join('')}</svg>`;
}
// Bild 2: Rathaus am Abend, Trainer am Mikrofon, unten der volle Platz
function feierBalkon(D, v, b, h){
  const handy = b<h*1.15, B = handy ? 480 : 800, H = handy ? 470 : 440, R = feierRahmen(B, H, b, h), breit = R.W/B, [f0,f1] = feierStoff(v), r = festerZufall('platz'+D.saison), m = B/2, boden = H-86, by = H-(handy?190:180), hb = handy ? 196 : 270;
  const fenster = (x, y, b, h) => `<path d="M${x} ${y+h}V${y+b/2}A${b/2} ${b/2} 0 0 1 ${x+b} ${y+b/2}V${y+h}Z" fill="#ffd98a" stroke="#6e5140" stroke-width="4"/><path d="M${x+b/2} ${y}V${y+h}M${x} ${y+h*.55}H${x+b}" stroke="#6e5140" stroke-width="2.5"/>`;
  const fahne = (x, y) => `<g class="f-wehen" style="transform-origin:${x}px ${y}px"><path d="M${x-15} ${y}H${x}V${y+92}L${x-15} ${y+82}Z" fill="${f0}"/><path d="M${x} ${y}H${x+15}V${y+82}L${x} ${y+92}Z" fill="${f1}"/></g><path d="M${x-19} ${y}H${x+19}" stroke="#3b2a20" stroke-width="4" stroke-linecap="round"/>`;
  const koepfe = [D.kapitaen, D.tor, D.note, ...D.elf].filter((x,i,a)=>x && a.indexOf(x)===i).slice(0, 4), g = handy ? 82 : 88, halb = koepfe.length/2, k0 = koepfe[0];
  const platz = koepfe.map((x,i)=>{ const s = i<halb ? -1 : 1, n = i<halb ? i : i-halb; return [x, m+s*((handy?88:98)+n*(handy?74:78))-g/2]; });
  const leute = Array.from({length:Math.round((handy?90:150)*breit)}, (_,i)=>{ const t = r(), y = boden-6+t*92, s = .7+t*.9, x = R.x+r()*R.W, f = [f0,f1,'#2f3b46',f0][Math.floor(r()*4)]; return [y, `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})"><path d="M-11 24V8Q-11 -1 0 -1T11 8V24Z" fill="${f}" stroke="#0003"/><circle cy="-8" r="7.6" fill="${['#2b201a','#4a3322','#8f6534','#1b1512'][Math.floor(r()*4)]}"/>${r()<.4?`<path d="M-9 8L-14 -14M9 8L14 -14" stroke="${f}" stroke-width="5" stroke-linecap="round"/>`:''}</g>`]; }).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('');
  const fahnen = Math.round((handy?3:5)*breit), schwenk = Array.from({length:fahnen}, (_,i)=>{ const x = R.x+R.W*(i+.4)/fahnen, y = boden+18+(i%2)*14; return `<g class="f-wehen" style="transform-origin:${x}px ${y+40}px;animation-delay:${-i*.4}s"><path d="M${x} ${y+50}V${y-46}" stroke="#d9d4c8" stroke-width="3.5"/><path d="M${x} ${y-46}Q${x+22} ${y-56} ${x+54} ${y-44}V${y-28}Q${x+22} ${y-40} ${x} ${y-30}Z" fill="${f0}" stroke="#0003"/><path d="M${x} ${y-30}Q${x+22} ${y-40} ${x+54} ${y-28}V${y-12}Q${x+22} ${y-24} ${x} ${y-14}Z" fill="${f1}" stroke="#0003"/></g>`; }).join('');
  return `<svg class="frathaus" viewBox="${R.vb}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${feierDefs}<path d="M${R.x} ${R.y}h${R.W}v${R.T}h${-R.W}Z" fill="url(#f-abend)"/>
    ${Array.from({length:Math.ceil(R.W/98)+1}, (_,i)=>{ const x = R.x+i*98-20, h = 90+r()*70; return `<path d="M${x} ${boden}V${boden-h}L${x+46} ${boden-h-42}L${x+92} ${boden-h}V${boden}Z" fill="#3a2f4d"/><path d="M${x+22} ${boden-h+22}h14v18h-14zM${x+56} ${boden-h+22}h14v18h-14z" fill="#ffcf7a" opacity=".8"/>`; }).join('')}
    <path d="M${m-26} 12L${m} -30L${m+26} 12Z" fill="#3f6b5c"/><path d="M${m-24} 12H${m+24}V80H${m-24}Z" fill="#a5674a"/><circle cx="${m}" cy="42" r="15" fill="#fbf6e6" stroke="#4a3022" stroke-width="3"/><path d="M${m} 42V32M${m} 42L${m+7} 46" stroke="#4a3022" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M${m-hb} ${boden+10}V118H${m-hb+26}V104H${m-hb+60}V90H${m-hb+100}V76H${m+hb-100}V90H${m+hb-60}V104H${m+hb-26}V118H${m+hb}V${boden+10}Z" fill="#b5714f"/><path d="M${m-hb} 172H${m+hb}V178H${m-hb}Z" fill="#8d5238"/>
    ${[-3,-2,-1,1,2,3].filter(i=>!handy||Math.abs(i)<3).map(i=>fenster(m+i*(handy?74:78)-21, handy?186:182-0, 42, 74)).join('')}${fenster(m-32, handy?180:174, 64, 96)}
    ${fahne(m-hb+(handy?22:32), 124)}${fahne(m+hb-(handy?22:32), 124)}
    ${platz.map(([x,X],i)=>`<g class="f-huepf" style="animation-delay:${(-i*.17).toFixed(2)}s">${feierKopf(x, D.vid, X, by-g*.8, g)}</g>`).join('')}
    ${k0 ? `<g class="f-heben">${schaleSvg(platz[0][1]+g/2, by-g*.8-(handy?26:30), handy?70:78, v)}</g>` : ''}
    <svg x="${m-68}" y="${by-105}" width="136" height="113">${trainerBild(v,'jubel').replace(/^<svg[^>]*>/,'<svg viewBox="0 0 120 100">')}</svg>
    <path d="M${m-hb+(handy?6:26)} ${by}H${m+hb-(handy?6:26)}V${by+13}H${m-hb+(handy?6:26)}Z" fill="#e9dcc4"/><path d="M${m-hb+(handy?14:36)} ${by+13}H${m+hb-(handy?14:36)}V${by+52}H${m-hb+(handy?14:36)}Z" fill="#d8c8ab"/>
    <path d="M${m-(handy?140:190)} ${by+8}H${m+(handy?140:190)}V${by+58}H${m-(handy?140:190)}Z" fill="#fbfbf4" stroke="#0003"/><text x="${m}" y="${by+45}" text-anchor="middle" font-size="${handy?32:38}" fill="${szHell(f0)?'#14241c':f0}" letter-spacing="1">DANKE, ${esc(kurzname(v, S.vereine)).toUpperCase()}!</text>
    <path d="M${m+20} ${by}V${by-34}" stroke="#20272b" stroke-width="3.5"/><path d="M${m+15} ${by-45}h10v13h-10z" fill="#20272b"/>
    <path d="M${R.x} ${boden}h${R.W}V${H}h${-R.W}Z" fill="#2a2433"/>${leute}${schwenk}</svg>`;
}
// Bild 3: Zahlen und Gesichter der Saison
function feierZahlen(D, v){
  const kopf = (titel, x, text) => x ? `<button class="fheld" ${spielerMap(S)[x.p.id] ? `data-fprofil="${x.p.id}"` : 'disabled'}>${portraet({...x.p, verein:D.vid, moral:3, verl:0, sperre:0})}<span><span class="leise">${titel}</span><b>${esc(x.p.vorname)} ${esc(x.p.name)}</b><span>${text}</span></span></button>` : '';
  const t = D.spiele, eigene = D.tab.find(x=>x[0]===D.vid), zweiter = D.tab.find(x=>x[0]!==D.vid), d = eigene[1]-zweiter[1], n = titelZahl(S);
  return `<div class="fblatt"><p class="leise mitte">${meisterVon(saisonLiga(S, D.saison))} ${saisonText(D.saison)}</p><h2 class="mitte">${esc(v.name)}</h2>
    <p class="mitte">${eigene[1]} Punkte, ${d ? `${d===1?'einer':d} mehr als ${esc(vereinVon(S,zweiter[0]).name)}` : `punktgleich mit ${esc(vereinVon(S,zweiter[0]).name)} und nur durch die Tore vorn`}.${t ? ` ${t.s} Siege, ${t.u} Unentschieden, ${t.n} Niederlagen, ${t.tp}:${t.tm} Tore.` : ''} ${n>1 ? `Es ist dein ${n}. Titel. Die Vitrine wird eng.` : 'Dein erster Titel. Zeugwart Pahl hat die Vitrine zweimal geputzt.'}</p>
    <div class="fhelden">${kopf('Kapitän', D.kapitaen, `${D.kapitaen ? D.kapitaen.z[0] : 0} Spiele`)}${kopf('Bester Torschütze', D.tor, D.tor ? `${D.tor.z[1]} ${D.tor.z[1]===1?'Tor':'Tore'}` : '')}${kopf('Beste Noten', D.note, D.note ? `im Schnitt ${noteText(D.schnitt(D.note))}` : '')}${kopf('Dauerbrenner', D.dauer!==D.note && D.dauer!==D.kapitaen && D.dauer, `${D.dauer ? D.dauer.z[0] : 0} Spiele`)}${kopf('Jüngster Meister', D.jung, D.jung ? `${D.saison===S.saison ? '' : 'heute '}${D.jung.p.alter} Jahre` : '')}</div>
    <div class="karte" style="padding:6px 8px"><table>${D.tab.slice(0,5).map(([id,p],i)=>`<tr class="${id===D.vid?'eigen':''}"><td class="r">${i+1}.</td><td>${wp(id)}${vname(id,1)}</td><td class="r"><b>${p}</b> Pkt</td></tr>`).join('')}</table></div></div>`;
}
function feierHtml(){
  const x = feierAuf, D = x.D, v = vereinVon(S, x.vid), m = S.manager[S.aktiv], schon = (m.rede||0)>=x.saison;
  const punkte = `<span class="fpunkte" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i===x.seite?'an':''}"></i>`).join('')}</span>`;
  const fuss = `<div class="ffuss">${x.seite ? '<button class="knopf" data-fseite="-1">‹ Zurück</button>' : '<button class="knopf" data-feier="zu">Überspringen</button>'}${punkte}${x.seite<2 ? '<button class="knopf voll" data-fseite="1">Weiter ›</button>' : '<button class="knopf voll" data-feier="zu">Fertig gefeiert</button>'}</div>`;
  const seite = [()=>`<div class="fbild" data-feier="konfetti">${feierBild(v)}</div><div class="ftext"><h1>${esc(v.name)} ist ${meisterVon(saisonLiga(S, D.saison))}!</h1><p>${D.kapitaen ? `${esc(D.kapitaen.p.vorname)} ${esc(D.kapitaen.p.name)} stemmt die Schale in den Nachthimmel.` : ''} Zeugwart Pahl wollte sie vorher noch einmal putzen, kam aber nicht durch.</p></div>`,
    ()=>`<div class="fbild rathaus"></div><div class="ftext"><h2>Auf dem Rathausbalkon</h2>${x.antwort ? `<p>${esc(x.antwort)}</p>` : schon ? `<p>${m.redeWahl && m.rede===x.saison ? `Deine Worte: ${esc(MEISTERREDE[m.redeWahl].name)}` : 'Der Platz singt bis in die Nacht.'}</p>`
      : `<p>Der Platz ist voll bis in die Seitenstraßen. Jemand drückt dir ein Mikrofon in die Hand.</p><div class="freden">${Object.keys(MEISTERREDE).map(k=>`<button class="knopf" data-frede="${k}"><b>${MEISTERREDE[k].name}</b><span>${MEISTERREDE[k].wirkt}</span></button>`).join('')}</div>`}</div>`,
    ()=>feierZahlen(D, v)][x.seite]();
  return `<div class="feier s${x.seite}" role="dialog" aria-modal="true" aria-label="Meisterfeier">${seite}${fuss}<canvas id="konfetti" aria-hidden="true"></canvas></div>`;
}
function feierMalen(knall){ const e = $('feier'); e.innerHTML = feierHtml(); e.scrollTop = 0; szBilder();
  const f = e.querySelector('.fbild'); if(f) f.insertAdjacentHTML('beforeend', [feierMannschaft, feierBalkon][feierAuf.seite](feierAuf.D, vereinVon(S, feierAuf.vid), f.clientWidth, f.clientHeight)); // erst jetzt steht die Größe fest
  if(knall!==false && feierAuf.seite<2) konfettiStart(); else konfettiStop(); }
function feierZeigen(saison, vid, neu){
  const D = feierDaten(S, saison, vid); if(!vereinVon(S, vid) || !D.tab.some(x=>x[0]===vid)) return false;
  let e = $('feier'); if(!e){ e = document.createElement('div'); e.id = 'feier'; document.body.appendChild(e); }
  feierAuf = {saison, vid, D, seite:0, neu}; e.hidden = false; document.body.classList.add('gesperrt'); $('meldung').style.display = 'none';
  feierMalen(); wegAngleichen(); return true;
}
// Von selbst, je Titel und Manager einmal. Liefert true, wenn gefeiert wird
function feierMelden(){
  if(!S || S.live || S.uebergabe || (S.schlange||[]).length || probe || feierAuf) return !!feierAuf;
  const x = feierOffen(S); if(!x) return false;
  S.manager[S.aktiv].feier = x.saison; speichern(); return feierZeigen(x.saison, x.verein, true);
}
function feierSchliessen(){
  if(!feierAuf) return; const neu = feierAuf.neu; feierAuf = null; konfettiStop(); $('feier').hidden = true; $('feier').innerHTML = ''; document.body.classList.remove('gesperrt'); wegAngleichen();
  renderHalten(); if(neu) rueckMelden();
}
// Goldenes Band im Büro, solange der Titel gilt
function feierBand(){
  const x = titelTraeger(S); return x ? `<button class="meisterband" data-feier="${x.saison}|${x.verein}"><svg class="bandschale" viewBox="-52 -52 104 104" aria-hidden="true">${feierDefs}${schaleSvg(0, 0, 100, vereinVon(S, x.verein))}</svg><span><b>${x.saison===S.saison ? `${meisterVon(S.liga)} ${saisonText(x.saison)}` : saisonLiga(S, x.saison) ? meisterVon(saisonLiga(S, x.saison)) : 'Amtierender Meister'}</b> Zur Meisterfeier</span><i class="pfeil"></i></button>` : '';
}
function feierKlick(d){
  if(d.fprofil && feierAuf){ profilZeigen(d.fprofil); return true; }
  if(d.fseite && feierAuf){ feierAuf.seite = begrenzt(feierAuf.seite + +d.fseite, 0, 2); feierMalen(); return true; }
  if(d.frede && feierAuf){ feierAuf.antwort = feierRede(S, feierAuf.saison, d.frede); speichern(); feierMalen(); return true; }
  if(!d.feier) return false;
  if(d.feier==='zu'){ feierSchliessen(); return true; }
  const [saison, vid] = d.feier.split('|'); if(vid && !feierAuf) feierZeigen(+saison, vid, false); return true;
}
document.addEventListener('click', e=>{ if(feierAuf && !profilAuf && e.target.closest('.fbild')) konfettiStart(); }); // antippen: noch eine Ladung
document.addEventListener('keydown', e=>{ if(feierAuf && !profilAuf && e.key==='Escape') feierSchliessen(); });
window.addEventListener('resize', ()=>{ const b = window.innerWidth; if(feierAuf && feierAuf.breite!==b){ feierAuf.breite = b; feierMalen(false); } });

// ----- Konfetti und Feuerwerk: einfache Rechtecke, keine Verläufe, fester Vorrat -----
function konfettiStop(){ if(konfettiLauf) cancelAnimationFrame(konfettiLauf.id); konfettiLauf = null; const cv = $('konfetti'); if(cv) cv.getContext('2d').clearRect(0,0,cv.width,cv.height); }
function konfettiStart(){
  const cv = $('konfetti'); if(!cv || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  if(konfettiLauf) cancelAnimationFrame(konfettiLauf.id);
  const b = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight, c = cv.getContext('2d'), [f0,f1] = feierStoff(vereinVon(S, feierAuf.vid)), farben = [f0,f1,'#f5cf6b',f0,'#ffffff'], z = (a,b)=>a+Math.random()*(b-a);
  const teile = Array.from({length:KONFETTI.teile}, (_,i)=> i%2 ? {x:z(0,b), y:z(-h,0), vx:z(-20,20), vy:z(60,130), g:z(5,10), w:z(0,6), d:z(2,6), f:farben[i%5]} // von oben, dazu zwei Kanonen von den Seiten
    : {x:i%4 ? -10 : b+10, y:h*.75, vx:(i%4 ? 1 : -1)*z(.25,.95)*b*.75, vy:-z(.5,1.15)*h, g:z(5,10), w:z(0,6), d:z(3,8), f:farben[i%5]});
  const lauf = konfettiLauf = {id:0}, start = performance.now(); let vor = start, naechste = 700; const funken = [];
  const bild = t => { if(konfettiLauf!==lauf) return; lauf.id = requestAnimationFrame(bild); const dt = Math.min(.08, (t-vor)/1000); if(t-vor<KONFETTI.bild-4) return; vor = t; const zeit = t-start, aus = zeit>KONFETTI.dauer;
    c.clearRect(0,0,b,h); let da = 0;
    if(!aus && zeit>naechste){ naechste = zeit+z(700,1500); const x = z(.12,.88)*b, y = z(.06,.3)*h, f = farben[Math.floor(z(0,5))], s = Math.min(b,h)*.22; for(let i=0;i<22;i++){ const w = i/22*6.283; funken.push({x, y, vx:Math.cos(w)*s*z(.8,1.1), vy:Math.sin(w)*s*z(.8,1.1), l:1, f}); } }
    for(let i=funken.length-1;i>=0;i--){ const p = funken[i]; p.l -= dt*.95; if(p.l<=0){ funken.splice(i,1); continue; } p.x += p.vx*dt; p.y += p.vy*dt+14*dt; p.vx *= 1-1.2*dt; p.vy *= 1-1.2*dt; c.globalAlpha = p.l; c.fillStyle = p.f; c.fillRect(p.x-2,p.y-2,4,4); }
    c.globalAlpha = 1;
    teile.forEach(p=>{ if(p.y>h+20){ if(aus) return; p.x = z(0,b); p.y = -15; p.vx = z(-20,20); p.vy = z(60,130); } da++; p.vy += (110-p.vy)*Math.min(1,1.6*dt); p.vx *= 1-1.1*dt; p.x += (p.vx+Math.sin(p.w)*18)*dt; p.y += p.vy*dt; p.w += p.d*dt; const k = Math.cos(p.w); c.fillStyle = p.f; c.fillRect(p.x-p.g/2, p.y-p.g*.35*Math.abs(k), p.g, Math.max(1.5, p.g*.8*Math.abs(k))); });
    if(aus && !da && !funken.length) konfettiStop(); };
  lauf.id = requestAnimationFrame(bild);
}
