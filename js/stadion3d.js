// ================= Räumliche Ansicht von Stadion und Gelände =================
// Ein stehendes SVG aus wenigen Flächen, keine 3D-Bibliothek und keine Animation: So bleibt es auch auf alten Tablets schnell.
// Maße in Metern, der Anstoßpunkt ist (0,0,0), x zeigt zur Gästekurve, y zur Haupttribüne, z nach oben. Gedreht wird in Achtelschritten.
const BLICK = {drehung:0, hoehe:40*Math.PI/180}; // drehung: 0 bis 7
const BAUPLATZ = [[-66,-116],[0,-116],[66,-116],[-66,116],[0,116],[66,116]]; // Mittelpunkte, je 46 mal 34 Meter
const mischFarbe = (f, k) => { // k<0 dunkler, k>0 heller
  let h = f.slice(1); if(h.length===3) h = [...h].map(c=>c+c).join('');
  const z = k<0 ? 0 : 255; return '#'+[0,2,4].map(i=>{ const c = parseInt(h.slice(i,i+2),16); return Math.round(c+(z-c)*Math.abs(k)).toString(16).padStart(2,'0'); }).join('');
};
function stadion3d(v, o){ // o: {ghost: Angebot, das als Vorschau erscheint, trib: gewählte Tribüne, platz: gewählter Bauplatz}
  const st = stadionVon(v), w = BLICK.drehung*Math.PI/4 + 0.42, c = Math.cos(w), s = Math.sin(w), sh = Math.sin(BLICK.hoehe), ch = Math.cos(BLICK.hoehe), nacht = istDunkel(), [f1,f2] = vereinsfarben(v).f, g = o.ghost;
  const schau = [s*ch, c*ch, sh], sonne = [-0.45*c+0.5*s, 0.45*s+0.5*c, 0.75]; // die Sonne steht immer links hinter dem Betrachter
  const pr = ([x,y,z]) => `${Math.round((x*c-y*s)*10)/10} ${Math.round(((x*s+y*c)*sh-(z||0)*ch)*10)/10}`;
  const poly = p => 'M'+p.map(pr).join('L')+'Z', flaeche = (p, fill, mehr) => `<path d="${poly(p)}" fill="${fill}" ${mehr||''}/>`;
  const rechteck = (x0,y0,x1,y1,z) => [[x0,y0,z||0],[x1,y0,z||0],[x1,y1,z||0],[x0,y1,z||0]];
  const linie = ps => ps.map(p=>'M'+p.map(pr).join('L')).join('');
  // Konvexer Körper: sichtbare Seiten mit Licht. seiten: [Punkte, Farbe, Zusatz über dieser Seite]. geist: durchscheinende Vorschau
  const koerper = (seiten, geist) => {
    const alle = seiten.flatMap(x=>x[0]), m = [0,1,2].map(i=>alle.reduce((a,p)=>a+p[i],0)/alle.length);
    return seiten.map(([p, farbe, extra])=>{
      const a = p[0], b = p[1], d = p[p.length-1], u = b.map((x,i)=>x-a[i]), q = d.map((x,i)=>x-a[i]);
      let n = [u[1]*q[2]-u[2]*q[1], u[2]*q[0]-u[0]*q[2], u[0]*q[1]-u[1]*q[0]]; const l = Math.hypot(...n)||1;
      const mitte = [0,1,2].map(i=>p.reduce((r,x)=>r+x[i],0)/p.length); if(n.reduce((r,x,i)=>r+x*(mitte[i]-m[i]),0)<0) n = n.map(x=>-x);
      if(n.reduce((r,x,i)=>r+x*schau[i],0)/l <= 0.01) return '';
      if(geist) return flaeche(p, '#f0b429', 'fill-opacity=".38" stroke="#b97700" stroke-width="1" stroke-dasharray="4 2.5"');
      const licht = n.reduce((r,x,i)=>r+x*sonne[i],0)/l;
      return flaeche(p, mischFarbe(farbe, (licht-0.75)*0.42 - (nacht ? 0.22 : 0))) + (extra||'');
    }).join('');
  };
  const quader = (x0,y0,x1,y1,z0,z1,wand,dach,geist,fenster) => koerper([
    [rechteck(x0,y0,x1,y1,z1), dach||wand],
    ...[[[x0,y0],[x1,y0]],[[x1,y0],[x1,y1]],[[x1,y1],[x0,y1]],[[x0,y1],[x0,y0]]].map(([a,b])=>[[[...a,z0],[...b,z0],[...b,z1],[...a,z1]], wand, fenster && !geist ? fensterband(a,b,z0,z1,fenster) : ''])], geist);
  const fensterband = (a,b,z0,z1,n) => { const ps = []; for(let i=1;i<=n;i++){ const z = z0+(z1-z0)*(i-0.4)/n; ps.push([[a[0]+(b[0]-a[0])*.07,a[1]+(b[1]-a[1])*.07,z],[a[0]+(b[0]-a[0])*.93,a[1]+(b[1]-a[1])*.93,z]]); }
    return `<path d="${linie(ps)}" stroke="${nacht?'#ffd977':'#37505f'}" stroke-width="1.7" stroke-dasharray="2.2 1.6" fill="none"/>`; };
  const giebel = (x0,y0,x1,y1,h,first,wand,dach,geist) => { const m = (y0+y1)/2; return koerper([
    [[[x0,y0,0],[x1,y0,0],[x1,y0,h],[x0,y0,h]],wand], [[[x0,y1,0],[x1,y1,0],[x1,y1,h],[x0,y1,h]],wand],
    [[[x0,y0,0],[x0,y0,h],[x0,m,first],[x0,y1,h],[x0,y1,0]],wand], [[[x1,y0,0],[x1,y0,h],[x1,m,first],[x1,y1,h],[x1,y1,0]],wand],
    [[[x0,y0,h],[x1,y0,h],[x1,m,first],[x0,m,first]],dach], [[[x0,y1,h],[x1,y1,h],[x1,m,first],[x0,m,first]],dach]], geist); };
  const baum = (x,y,r) => { const [a,b] = pr([x,y,0]).split(' ').map(Number); return `<path d="M${a} ${b}v${-r*1.2}" stroke="#5d4127" stroke-width="1.6"/><circle cx="${a}" cy="${b-r*1.7}" r="${r}" fill="${nacht?'#1f5a36':'#3f8a50'}"/><circle cx="${a-r*.3}" cy="${b-r*2}" r="${r*.55}" fill="${nacht?'#28693f':'#5aa568'}"/>`; };
  const kran = (x,y) => { const [a,b] = pr([x,y,0]).split(' ').map(Number); return `<g stroke="#e0a21c" fill="none" stroke-width="2.2"><path d="M${a} ${b}v-62"/><path d="M${a-14} ${b-56}h50M${a} ${b-64}l32 8M${a} ${b-64}l-12 8" stroke-width="1.4"/><path d="M${a+28} ${b-56}v20" stroke="#777" stroke-width=".8"/></g><rect x="${a+24}" y="${b-37}" width="8" height="4" fill="#b9b4a8"/><rect x="${a-15}" y="${b-56}" width="7" height="5" fill="#6b7a72"/>`; };
  const teile = []; // {x0,y0,x1,y1, svg}: Grundflächen überschneiden sich nicht, daraus folgt die Reihenfolge beim Zeichnen
  const teil = (x0,y0,x1,y1,svg) => teile.push({x0,y0,x1,y1,svg});

  // ----- Tribünen -----
  const LAGE = {haupt:[110,(u,a,z)=>[u,40+a,z]], gegen:[110,(u,a,z)=>[-u,-40-a,z]], kurve:[72,(u,a,z)=>[-58.5-a,u,z]], gast:[72,(u,a,z)=>[58.5+a,-u,z]]};
  const mass = (k,n) => { const tief = 4 + 1.1*Math.pow(Math.max(n,500)/LAGE[k][0], .65); return [tief, 3 + tief*.6]; };
  const dachStufe = g && g.was==='dach' ? g.stufe : st.stufe.dach, logenStufe = g && g.was==='logen' ? g.stufe : st.stufe.logen, bauT = st.bau.find(x=>x.trib);
  const dachTiefe = (k, n) => n>=3 ? 0.02 : n===2 ? 0.35 : (k==='kurve'||k==='gast') ? (n ? 0.45 : 1) : 0.6; // Anteil der Tribüne vor der Dachkante, 1 heißt kein Dach
  const logenAuf = (k, n) => n>=3 || (n>=1 && k==='haupt') || (n>=2 && k==='gegen');
  for(const k in LAGE){
    const [lang, P] = LAGE[k], n = st.trib[k], [t,h] = mass(k,n), L = lang/2, q = (u0,a0,z0,u1,a1,z1) => [P(u0,a0,z0),P(u1,a0,z0),P(u1,a1,z1),P(u0,a1,z1)];
    const z = a => 1.5 + (h-1.5)*a/t, rang = (a0,a1,u0,u1) => q(u0*L,a0*t,z(a0*t),u1*L,a1*t,z(a1*t));
    const gaenge = []; for(let u=-L+lang/8; u<L-1; u+=lang/8) gaenge.push([P(u,0,1.5),P(u,t,h)]);
    const oben = t>24, gewaehlt = o.trib===k, licht = nacht ? -.25 : 0;
    const sitze = flaeche(rang(0,1,-.5,.5), mischFarbe(f2, licht-.04)) + (oben ? `<path d="${linie([[P(-L,t*.52,z(t*.52)),P(L,t*.52,z(t*.52))]])}" stroke="#2a332e" stroke-width="1.6"/>` : '') + `<path d="${linie(gaenge)}" stroke="#fff" stroke-opacity=".45" stroke-width=".9" fill="none"/>`
      + (logenAuf(k,logenStufe) ? `<path d="${poly(rang(.5,.6,-.94,.94))}" fill="#14222b"/><path d="${linie([[P(-L*.92,t*.55,z(t*.55)),P(L*.92,t*.55,z(t*.55))]])}" stroke="${logenAuf(k,st.stufe.logen)?'#ffe39a':'#f0b429'}" stroke-width="2.2" stroke-dasharray="4 2"/>` : '')
      + (bauT && bauT.trib===k ? flaeche(rang(0,1,0,1), 'url(#zaun3d)') : '');
    let svg = koerper([[rang(0,1,-1,1), f1, sitze], [q(-L,t,0,L,t,h),'#8d9a93', `<path d="${linie([[P(-L,t,h*.45),P(L,t,h*.45)]])}" stroke="${nacht?'#ffd977':'#3f5058'}" stroke-width="1.6" stroke-dasharray="3 3"/>`],
      [[P(-L,0,0),P(-L,t,0),P(-L,t,h),P(-L,0,1.5)],'#a5b0aa'], [[P(L,0,0),P(L,t,0),P(L,t,h),P(L,0,1.5)],'#a5b0aa'], [q(-L,0,0,L,0,1.5),f2]]);
    let dt = t, dh = h;
    if(g && g.trib===k){ [dt,dh] = mass(k, n+g.menge); const zz = a => 1.5+(dh-1.5)*a/dt; // der geplante Ausbau legt sich als Hülle um den Bestand
      svg += koerper([[[P(-L,0,1.5),P(L,0,1.5),P(L,dt,zz(dt)),P(-L,dt,zz(dt))]], [q(-L,dt,0,L,dt,dh)], [[P(-L,0,0),P(-L,dt,0),P(-L,dt,dh),P(-L,0,1.5)]], [[P(L,0,0),P(L,dt,0),P(L,dt,dh),P(L,0,1.5)]]], true); }
    const vorn = dachTiefe(k, dachStufe);
    if(vorn<1 && !(g && g.trib===k)){ const neu = vorn<dachTiefe(k, st.stufe.dach), za = h+4.5, a0 = t*vorn, a1 = t+1.5, kante = [P(-L-1,a0,za+1.5),P(L+1,a0,za+1.5)];
      svg += `<path d="${linie([-1,-.33,.33,1].map(u=>[P(L*u*.97,t,h),P(L*u*.97,t,za)]))}" stroke="#5b6660" stroke-width="1.3"/>` + `<path d="${poly([P(-L-1,a0,za+1.5),P(L+1,a0,za+1.5),P(L+1,a1,za),P(-L-1,a1,za)])}" fill="${neu?'#f0b429':nacht?'#4a5d53':'#dfe8e3'}" fill-opacity="${neu?.5:.62}" stroke="${neu?'#b97700':nacht?'#6f8478':'#9fb0a7'}" stroke-width=".9" ${neu?'stroke-dasharray="4 2.5"':''}/>` + (dachStufe && !neu ? `<path d="${linie([kante])}" stroke="${nacht?'#fff3c0':'#fff'}" stroke-width="1.6" stroke-dasharray="1.5 3"/>` : ''); }
    if(gewaehlt) svg += `<path d="${poly([P(-L,0,1.5),P(L,0,1.5),P(L,t,h),P(-L,t,h)])}" fill="none" stroke="#ffd75e" stroke-width="2.6"/>`;
    if(bauT && bauT.trib===k){ const [x,y] = P(L*.6,t+4,0); svg += kran(x,y); }
    const ecken = [P(-L,0),P(L,dt+2)], xs = ecken.map(e=>e[0]), ys = ecken.map(e=>e[1]);
    teil(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), `<g data-trib="${k}" class="tipp" role="button" tabindex="0" aria-pressed="${gewaehlt}" aria-label="${TRIBUENE[k]}, ${stk(n)} Plätze">${svg}</g>`);
  }
  // Flutlicht in den Ecken
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y])=>{ const [a,b] = pr([x*61,y*43,0]).split(' ').map(Number); teil(x*61-1,y*43-1,x*61+1,y*43+1, `<path d="M${a} ${b}v-46" stroke="#66746d" stroke-width="1.8"/><rect x="${a-6}" y="${b-51}" width="12" height="7" rx="1" fill="#46544d"/><path d="M${a-4} ${b-49}h8M${a-4} ${b-46}h8" stroke="${nacht?'#fff3c0':'#e9f1ec'}" stroke-width="1.6" stroke-dasharray="1.7 1.3"/>`); });

  // ----- Bauplätze und Gebäude -----
  const rasenplatz = (x0,y0,x1,y1) => flaeche(rechteck(x0,y0,x1,y1,.1),'#2f9a5b') + `<path d="${poly(rechteck(x0+2,y0+2,x1-2,y1-2,.1))}${linie([[[(x0+x1)/2,y0+2,.1],[(x0+x1)/2,y1-2,.1]]])}" fill="none" stroke="#fff" stroke-width="1"/>`;
  const fahne = (x,y,h) => { const [a,b] = pr([x,y,0]).split(' ').map(Number); return `<path d="M${a} ${b}v${-h}" stroke="#777" stroke-width="1"/><path d="M${a} ${b-h}h10v6h-10Z" fill="${f1}"/><path d="M${a} ${b-h+2}h10v2h-10Z" fill="${f2}"/>`; };
  const BAU = { // x,y: Mittelpunkt, n: Stufe, q: Vorschau
    shop:(x,y,n,q)=> quader(x-16,y-10,x+16,y+10,0,8,'#dfe5e1',f1,q,1) + (n>1 ? quader(x-11,y-7,x+11,y+7,8,16,'#eef2ef',f1,q,1) : ''),
    museum:(x,y,n,q)=> giebel(x-15,y-9,x+15,y+9,8,15,'#e4d6bd','#9a5a41',q) + (n>1 ? fahne(x+17,y+10,26) : ''),
    hotel:(x,y,n,q)=> n>1 ? quader(x-9,y-9,x+13,y+7,0,38,'#c9d3dc','#7f8d98',q,7) : quader(x-16,y-8,x+16,y+8,0,16,'#d8c9b4','#8a7560',q,3),
    fanhaus:(x,y,n,q)=> giebel(x-12,y-8,x+12,y+8,6,13,f1,'#4d3b32',q) + (n>1 ? quader(x-21,y-6,x-13,y+8,0,6,'#b9b0a0','#8d8474',q,1) : '') + (q?'':fahne(x+15,y+8,22)),
    solar:(x,y,n,q)=> Array.from({length:n>1?4:2},(_,i)=>{ const a = y-14+i*8; return koerper([[[[x-19,a,6],[x+19,a,6],[x+19,a+6,2.5],[x-19,a+6,2.5]],'#21457c',`<path d="${linie([-12,-4,4,12].map(u=>[[x+u,a,6],[x+u,a+6,2.5]]))}" stroke="#8fb2dd" stroke-width=".7"/>`],[[[x-19,a,0],[x+19,a,0],[x+19,a,6],[x-19,a,6]],'#77858f'],[[[x-19,a,0],[x-19,a,6],[x-19,a+6,2.5],[x-19,a+6,0]],'#77858f'],[[[x+19,a,0],[x+19,a,6],[x+19,a+6,2.5],[x+19,a+6,0]],'#77858f']],q); }).join(''),
    training:(x,y,n,q)=> (q ? koerper([[rechteck(x-21,y-15,x+21,y+15,1),'#fff'],[rechteck(x-21,y-15,x+21,y+15,0),'#fff']],q) : rasenplatz(x-21,y-15,x+(n>1?6:21),y+15)) + (n>1 ? quader(x+8,y-14,x+21,y+14,0,11,'#d5dcd8',f1,q,1) : ''),
    internat:(x,y,n,q)=> giebel(x-18,y-12,x+4,y+2,8,14,'#efe3cf','#b4513a',q) + (n>1 ? giebel(x-4,y+4,x+19,y+15,8,14,'#efe3cf','#b4513a',q) : ''),
    reha:(x,y,n,q)=> quader(x-15,y-9,x+15,y+9,0,n>1?15:8,'#f3f6f5','#c5d3cc',q,n>1?2:1) + (q ? '' : (z=>`<path d="${poly(rechteck(x-6,y-1.6,x+6,y+1.6,z))}${poly(rechteck(x-1.6,y-6,x+1.6,y+6,z))}" fill="#1d9053"/>`)(n>1?15:8))};
  BAUPLATZ.forEach(([x,y],p)=>{
    const h = st.haus.find(a=>a.p===p), bau = st.bau.find(a=>a.haus && a.platz===p), gh = g && g.haus && g.platz===p, mein = p<st.land, an = o.platz===p;
    let svg = flaeche(rechteck(x-23,y-17,x+23,y+17), mein ? (h ? (nacht?'#46534b':'#c3c9c3') : nacht?'#5a4a33':'#c9ae83') : (nacht?'#1b3f2a':'#7fb184'), `stroke="${an?'#ffd75e':mein?'#fff':'#5b7a63'}" stroke-width="${an?2.8:1}" ${h||an?'':'stroke-dasharray="4 3"'}`);
    if(h && !gh) svg += BAU[h.k](x,y,h.n);
    if(gh) svg += (h ? BAU[h.k](x,y,h.n) : '') + BAU[g.haus](x,y,g.stufe,true);
    if(bau) svg += (h ? '' : flaeche(rechteck(x-15,y-9,x+15,y+9,.2),'url(#zaun3d)')) + kran(x+12,y+6);
    if(!mein){ const [a,b] = pr([x,y,0]).split(' ').map(Number); svg += `<path d="M${a} ${b}v-9" stroke="#6b4a2a" stroke-width="1.6"/><rect x="${a-10}" y="${b-19}" width="20" height="10" rx="1" fill="#fff" stroke="#6b4a2a" stroke-width=".8"/><text x="${a}" y="${b-11.4}" font-size="8" font-weight="700" text-anchor="middle" fill="#6b4a2a">frei</text>`; }
    else if(!h && !bau && !gh){ const [a,b] = pr([x,y,0]).split(' ').map(Number); svg += `<path d="M${a-6} ${b}h12M${a} ${b-6}v12" stroke="#fff" stroke-width="2.6"/>`; }
    teil(x-23,y-17,x+23,y+17, `<g data-platz="${p}" class="tipp" role="button" tabindex="0" aria-pressed="${an}" aria-label="Bauplatz ${p+1}: ${h ? HAUS[h.k].name : bau ? 'im Bau' : mein ? 'frei' : 'nicht im Besitz'}">${svg}</g>`);
  });

  // ----- Anreise: Parkplatz, Bus, Bahnhof -----
  const an = g && g.was==='anbindung' ? g.stufe : st.stufe.anbindung, anNeu = g && g.was==='anbindung', r = festerZufall('auto'+v.kurz), autos = [];
  const [px0,px1] = [-164,-126], voll = an>=1 ? 60 : 28;
  for(let y=-voll+4; y<voll; y+=9) for(let x=px0+4; x<px1-4; x+=11) if(r()<.72) autos.push(quader(x,y,x+7,y+4,0,3,['#c8202f','#2b6fc2','#e8ecea','#33383b','#d9a520'][r()*5|0]));
  teil(px0,-voll,px1,voll, flaeche(rechteck(px0,-voll,px1,voll), nacht?'#2b322e':'#8b938e', anNeu && an===1 ? 'stroke="#f0b429" stroke-width="2.5" stroke-dasharray="4 2.5"' : '') + autos.join(''));
  if(an>=2){ const q = anNeu && an===2; teil(126,20,140,52, quader(128,24,133,48,3.5,4.5,'#8aa0ab','#a9bcc6',q) + (q ? '' : quader(135,26,140,44,0,6,f1,mischFarbe(f1,.3),false,1))); }
  if(an>=3){ const q = anNeu; teil(142,-62,166,14, (q ? '' : `<path d="${linie([[[160,-110,0],[160,110,0]],[[164,-110,0],[164,110,0]]])}" stroke="#5a5148" stroke-width="1.1"/>`) + giebel(142,-34,155,-6,8,14,'#c98f6b','#6b4436',q) + (q ? '' : quader(159,-60,165,-16,0,7,f1,'#d9dedb',false,1) + quader(159,-14,165,14,0,7,f1,'#d9dedb',false,1))); }
  [[-150,-96],[-138,-116],[-112,-128],[118,-126],[142,-106],[150,-88],[-150,92],[-134,112],[-108,130],[112,128],[136,114],[150,90],[-33,-122],[33,-110],[-33,112],[33,124],[112,-84],[-112,84]].forEach(([x,y],i)=>teil(x-3,y-3,x+3,y+3,baum(x,y,6+i%3)));

  // Wer hinten steht, wird zuerst gezeichnet: für je zwei Grundflächen entscheidet die Achse, auf der sie getrennt liegen
  const vor = (a,b) => { let e = 0; const pruef = (r) => { if(e===0) e = r; else if(r!==e) e = 9; };
    if(Math.abs(s)>.01){ if(a.x1<=b.x0) pruef(s>0?-1:1); else if(b.x1<=a.x0) pruef(s>0?1:-1); }
    if(e!==9 && Math.abs(c)>.01){ if(a.y1<=b.y0) pruef(c>0?-1:1); else if(b.y1<=a.y0) pruef(c>0?1:-1); } return e===9 ? 0 : e; };
  const offen_ = teile.slice().sort((a,b)=>((a.x0+a.x1)*s+(a.y0+a.y1)*c)-((b.x0+b.x1)*s+(b.y0+b.y1)*c)), reihe = [];
  while(offen_.length){ let i = offen_.findIndex(a=>offen_.every(b=>a===b || vor(a,b)<=0)); if(i<0) i = 0; reihe.push(offen_.splice(i,1)[0]); }

  const gut = st.rasen/100, gruen = mischFarbe('#2f9f52', nacht ? -.3 : 0), braun = nacht ? '#5d4a2c' : '#9a7d48', rf = festerZufall('rasen'+v.kurz), flecken = Array.from({length:Math.round((1-gut)*26)},()=>{ const [a,b] = pr([(rf()-.5)*92,(rf()-.5)*56,0]).split(' ').map(Number), q = 3+rf()*6; return `<ellipse cx="${a}" cy="${b}" rx="${q}" ry="${q*sh}"/>`; });
  const streifen = []; for(let x=-52.5;x<52;x+=21) streifen.push(poly(rechteck(x,-34,x+10.5,34)));
  const kreis = Array.from({length:25},(_,i)=>[9.15*Math.cos(i*Math.PI/12),9.15*Math.sin(i*Math.PI/12),0]);
  const feld = flaeche(rechteck(-57,-38.5,57,38.5), mischFarbe(gruen,-.16)) + flaeche(rechteck(-52.5,-34,52.5,34), gruen) + `<path d="${streifen.join('')}" fill="#fff" fill-opacity=".1"/><g fill="${braun}" fill-opacity=".6">${flecken.join('')}</g><path d="${poly(rechteck(-52.5,-34,52.5,34))}${linie([[[0,-34],[0,34]],kreis])}${poly(rechteck(-52.5,-20,-36,20))}${poly(rechteck(36,-20,52.5,20))}" fill="none" stroke="#fff" stroke-width="1.1"/>`;
  const boden = flaeche(rechteck(-174,-142,174,142), nacht?'#173a26':'#8fc08f', `stroke="${nacht?'#2b5a3d':'#6fa474'}" stroke-width="1.5"`) + flaeche(rechteck(-122,-94,122,94), nacht?'#36413b':'#cfd4cf')
    + flaeche(rechteck(-174,-4,-122,4), nacht?'#36413b':'#cfd4cf') + flaeche(rechteck(122,-4,174,4), nacht?'#36413b':'#cfd4cf');
  return `<svg class="stadion3d" viewBox="-222 -158 444 304" role="group" aria-label="Räumliche Ansicht von Stadion und Gelände"><defs><pattern id="zaun3d" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#e0a21c" fill-opacity=".85"/><rect width="4.5" height="9" fill="#2b2a24" fill-opacity=".85"/></pattern></defs>${boden}${feld}${reihe.map(t=>t.svg).join('')}</svg>`;
}
