// ================= Räumliche Ansicht von Stadion und Gelände =================
// Ein SVG aus wenigen Flächen ohne 3D-Bibliothek. Gezeichnet wird nur beim Tippen und Drehen, sonst steht das Bild: So bleibt es auch auf alten Tablets schnell.
// Maße in Metern, der Anstoßpunkt ist (0,0,0), x zeigt zur Gästekurve, y zur Haupttribüne, z nach oben. Die Pfeile drehen um eine Achtelumdrehung, der Finger stufenlos.
const BLICK = {drehung:0, hoehe:40*Math.PI/180}; // drehung: in Achteln, beim Drehen auch dazwischen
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
  let boden2 = ''; const teile = []; // {x0,y0,x1,y1, svg}: Grundflächen überschneiden sich nicht, daraus folgt die Reihenfolge beim Zeichnen
  const teil = (x0,y0,x1,y1,svg) => teile.push({x0,y0,x1,y1,svg});

  // ----- Tribünen -----
  const LAGE = {haupt:[110,(u,a,z)=>[u,40+a,z]], gegen:[110,(u,a,z)=>[-u,-40-a,z]], kurve:[72,(u,a,z)=>[-58.5-a,u,z]], gast:[72,(u,a,z)=>[58.5+a,-u,z]]};
  const mass = (k,n) => { const tief = 4 + 1.1*Math.pow(Math.max(n,500)/LAGE[k][0], .65); return [tief, 3 + tief*.6]; };
  // Einrichtungen: Was geplant ist oder gerade entsteht, erscheint gelb
  const plan = k => g && g.was===k ? g : st.bau.find(x=>x.was===k), stufe = k => { const p = plan(k); return p ? p.stufe : st.stufe[k]; }, form = k => { const p = plan(k); return (p && p.form) || formVon(v,k); };
  const dachStufe = stufe('dach'), dachForm = form('dach'), logenStufe = stufe('logen'), bauT = st.bau.find(x=>x.trib), kanten = {}, masse = {};
  const AMBER = 'fill="#f0b429" fill-opacity=".5" stroke="#b97700" stroke-width="1" stroke-dasharray="4 2.5"';
  const haut = st.stufe.fassade || plan('fassade') ? form('fassade') : null, wandFarbe = haut==='klinker' ? '#a8573f' : haut==='farben' ? f1 : haut==='led' ? '#26343c' : '#8d9a93', seitenFarbe = haut ? wandFarbe : '#a5b0aa';
  const aussen = (a,b,h) => { // Außenwand zwischen zwei Grundpunkten
    const q = (u,z) => [a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u, z], band = (z,f,br,da) => `<path d="${linie([[q(0,z),q(1,z)]])}" stroke="${f}" stroke-width="${br}" ${da?`stroke-dasharray="${da}"`:''}/>`, neu = plan('fassade') ? flaeche([q(0,0),q(1,0),q(1,h),q(0,h)],'none','stroke="#f0b429" stroke-width="2.4" stroke-dasharray="4 2.5"') : '';
    if(haut==='klinker') return band(h*.3,nacht?'#ffd977':'#4b2a20',4,'2.5 4')+band(h*.68,nacht?'#ffd977':'#4b2a20',3,'2.5 4')+band(h*.94,'#e4d6bd',1.4)+neu;
    if(haut==='farben'){ const n = Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/9)); return Array.from({length:n},(_,i)=>i%2?'':flaeche([q(i/n,.1),q((i+1)/n,.1),q((i+1)/n,h),q(i/n,h)],mischFarbe(f2,nacht?-.3:-.06))).join('')+neu; }
    if(haut==='led') return band(h*.25,mischFarbe(f1,.35),2.6,'7 2')+band(h*.5,'#f4fbf7',2.2,'3 5')+band(h*.75,mischFarbe(f1,.35),2.6,'7 2')+neu;
    return band(h*.45,nacht?'#ffd977':'#3f5058',1.6,'3 3')+neu; };
  // Dachfläche aus vier Eckpunkten: vorn links, vorn rechts, hinten rechts, hinten links
  const zw = (a,b,u) => a.map((x,i)=>x+(b[i]-x)*u), dachFlaeche = (e, felder, neu) => {
    const feld = (i,n) => [zw(e[0],e[1],i/n), zw(e[3],e[2],i/n)], rippen = Array.from({length:felder-1},(_,i)=>feld(i+1,felder)), hell = nacht ? -.45 : 0;
    if(neu) return `<path d="${poly(e)}" ${AMBER}/><path d="${linie(rippen)}" stroke="#b97700" stroke-width=".6"/>` + (dachForm==='solar' ? `<path d="${linie(rippen)}" stroke="#21457c" stroke-width="3" stroke-opacity=".6"/>` : '');
    if(dachForm==='zelt') return Array.from({length:felder},(_,i)=>{ const [a,b] = feld(i,felder), [c1,d1] = feld(i+1,felder), m = zw(a,c1,.5), n = zw(b,d1,.5); m[2] += 3.5; n[2] += 3.5;
      return flaeche([a,m,n,b],mischFarbe('#fbfbf6',hell)) + flaeche([m,c1,d1,n],mischFarbe('#d9ded9',hell)); }).join('');
    const glas = dachForm==='glas', fuell = glas ? (nacht?'#5f8ea3':'#bfe3f0') : mischFarbe('#cdd6d1',hell);
    let x = `<path d="${poly(e)}" fill="${fuell}" fill-opacity="${glas?.45:.96}" stroke="${glas?'#eaf6fa':'#7f8f87'}" stroke-width="1"/><path d="${linie(rippen)}" stroke="${glas?'#fff':'#93a29a'}" stroke-width="${glas?1:.8}"/>`;
    if(dachForm==='solar') x += Array.from({length:felder},(_,i)=>{ const [a,b] = feld(i+.12,felder), [c1,d1] = feld(i+.88,felder); return flaeche([zw(a,b,.16),zw(c1,d1,.16),zw(c1,d1,.86),zw(a,b,.86)], nacht?'#152c50':'#23498a','stroke="#8fb2dd" stroke-width=".5"'); }).join('');
    return x; };
  const dachTiefe = (k, n) => n>=3 ? 0.02 : n===2 ? 0.4 : (k==='kurve'||k==='gast') ? 1 : n ? 0.45 : k==='haupt' ? 0.6 : 1; // Anteil der Tribüne vor der Dachkante, 1 heißt kein Dach
  const logenAuf = (k, n) => n>=3 || (n>=1 && k==='haupt') || (n>=2 && k==='gegen');
  for(const k in LAGE){
    const [lang, P] = LAGE[k], n = st.trib[k], [t,h] = mass(k,n), L = lang/2, q = (u0,a0,z0,u1,a1,z1) => [P(u0,a0,z0),P(u1,a0,z0),P(u1,a1,z1),P(u0,a1,z1)];
    const z = a => 1.5 + (h-1.5)*a/t, rang = (a0,a1,u0,u1) => q(u0*L,a0*t,z(a0*t),u1*L,a1*t,z(a1*t));
    const gaenge = []; for(let u=-L+lang/8; u<L-1; u+=lang/8) gaenge.push([P(u,0,1.5),P(u,t,h)]);
    const oben = t>24, gewaehlt = o.trib===k, licht = nacht ? -.25 : 0;
    const sitze = flaeche(rang(0,1,-.5,.5), mischFarbe(f2, licht-.04)) + (oben ? `<path d="${linie([[P(-L,t*.52,z(t*.52)),P(L,t*.52,z(t*.52))]])}" stroke="#2a332e" stroke-width="1.6"/>` : '') + `<path d="${linie(gaenge)}" stroke="#fff" stroke-opacity=".45" stroke-width=".9" fill="none"/>`
      + (logenAuf(k,logenStufe) ? `<path d="${poly(rang(.5,.6,-.94,.94))}" fill="#14222b"/><path d="${linie([[P(-L*.92,t*.55,z(t*.55)),P(L*.92,t*.55,z(t*.55))]])}" stroke="${logenAuf(k,st.stufe.logen)?'#ffe39a':'#f0b429'}" stroke-width="2.2" stroke-dasharray="4 2"/>` : '')
      + (bauT && bauT.trib===k ? flaeche(rang(0,1,0,1), 'url(#zaun3d)') : '');
    let svg = koerper([[rang(0,1,-1,1), f1, sitze], [q(-L,t,0,L,t,h), wandFarbe, aussen(P(-L,t,0),P(L,t,0),h)],
      [[P(-L,0,0),P(-L,t,0),P(-L,t,h),P(-L,0,1.5)],seitenFarbe], [[P(L,0,0),P(L,t,0),P(L,t,h),P(L,0,1.5)],seitenFarbe], [q(-L,0,0,L,0,1.5),f2]]);
    let dt = t, dh = h;
    if(g && g.trib===k){ [dt,dh] = mass(k, n+g.menge); const zz = a => 1.5+(dh-1.5)*a/dt; // der geplante Ausbau legt sich als Hülle um den Bestand
      svg += koerper([[[P(-L,0,1.5),P(L,0,1.5),P(L,dt,zz(dt)),P(-L,dt,zz(dt))]], [q(-L,dt,0,L,dt,dh)], [[P(-L,0,0),P(-L,dt,0),P(-L,dt,dh),P(-L,0,1.5)]], [[P(L,0,0),P(L,dt,0),P(L,dt,dh),P(L,0,1.5)]]], true); }
    masse[k] = [dt,dh];
    const vorn = dachTiefe(k, dachStufe); kanten[k] = vorn;
    if(vorn<1){ // Das Dach sitzt auf der Tribüne in ihrer geplanten Größe
      const neu = !!plan('dach'), za = dh+4.5, a0 = dt*vorn, a1 = dt+1.5, felder = lang>100 ? 10 : 7, fluten = stufe('licht') && form('licht')==='ring';
      svg += `<path d="${linie([-1,-.33,.33,1].map(u=>[P(L*u*.97,dt,dh),P(L*u*.97,dt,za)]))}" stroke="#5b6660" stroke-width="1.3"/>`;
      const zelt = dachForm==='zelt' && !neu ? `<path d="${linie([-.8,-.4,0,.4,.8].flatMap(u=>[[P(L*u,dt+3,0),P(L*u,dt+3,za+14)],[P(L*u,dt+3,za+14),P(L*u,(a0+a1)/2,za+3)]]))}" stroke="#e8ece9" stroke-width="1.3"/>` : '';
      const kante = [P(-L-1,a0,za+1.5),P(L+1,a0,za+1.5)];
      svg += dachFlaeche([kante[0],kante[1],P(L+1,a1,za),P(-L-1,a1,za)], felder, neu) + zelt + `<path d="${linie([kante])}" stroke="${neu?'#b97700':nacht?'#c8d3cd':'#fff'}" stroke-width="1.6"/>`;
      if(fluten) svg += `<path d="${linie([kante])}" stroke="${plan('licht')?'#f0b429':nacht?'#fff6cf':'#fffbe6'}" stroke-width="${2.6+stufe('licht')*.7}" stroke-dasharray="3 1.6"/>`; }
    // Videowand über den Kurven: vorn das Bild, hinten das Gestell
    if((k==='gast' && stufe('tafel')>0) || (k==='kurve' && stufe('tafel')>1)){ const gross = stufe('tafel')>1 ? 13 : 9, z0 = dh+(vorn<1?7:2), a = dt*.92, e = [P(-gross,a,z0),P(gross,a,z0),P(gross,a,z0+gross*.8),P(-gross,a,z0+gross*.8)], m = P(0,a,0), sicht = -(m[0]*schau[0]+(Math.abs(m[0])>1?0:m[1]*schau[1]))>0, [mx,my] = pr(P(0,a,z0+gross*.36)).split(' ').map(Number);
      svg += `<path d="${linie([[P(-gross*.6,a,dh),P(-gross*.6,a,z0)],[P(gross*.6,a,dh),P(gross*.6,a,z0)]])}" stroke="#46544d" stroke-width="1.5"/><path d="${poly(e)}" fill="${sicht?'#10212b':'#59665f'}" stroke="${plan('tafel')?'#f0b429':'#2a332e'}" stroke-width="${plan('tafel')?2.4:1.2}" ${plan('tafel')?'stroke-dasharray="4 2.5"':''}/>` + (sicht ? `<text x="${mx}" y="${my+2.4}" font-size="${gross*.62}" font-weight="700" text-anchor="middle" fill="#ffe39a">2:1</text>` : ''); }
    if(gewaehlt) svg += `<path d="${poly([P(-L,0,1.5),P(L,0,1.5),P(L,t,h),P(-L,t,h)])}" fill="none" stroke="#ffd75e" stroke-width="2.6"/>`;
    if(bauT && bauT.trib===k){ const [x,y] = P(L*.6,t+4,0); svg += kran(x,y); }
    const ecken = [P(-L,0),P(L,dt+2)], xs = ecken.map(e=>e[0]), ys = ecken.map(e=>e[1]);
    teil(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), `<g data-trib="${k}" class="tipp" role="button" tabindex="0" aria-pressed="${gewaehlt}" aria-label="${TRIBUENE[k]}, ${stk(n)} Plätze">${svg}</g>`);
  }
  // ----- Geschlossene Ecken und Flutlicht -----
  const eckenStufe = stufe('ecken'), eckeNeu = !!plan('ecken'), lichtStufe = stufe('licht'), lichtForm = lichtStufe ? form('licht') : 'mast', lichtNeu = !!plan('licht');
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([x,y],i)=>{
    const gerade = y>0?'haupt':'gegen', kurve = x>0?'gast':'kurve', [tg,hg] = masse[gerade], [tk,hk] = masse[kurve], zu = eckenStufe>1 || (eckenStufe===1 && x<0), neu = eckeNeu && (eckenStufe>1 ? x>0 : x<0), E = (a,b,z) => [x*a,y*b,z];
    const mx = 58.5+tk*.76, my = 40+tg*.76, hm = (hg+hk)/2;
    if(zu){ const I = z => E(56.5,38,z), A = z => E(55,40+tg,z), M = z => E(mx,my,z), K = z => E(58.5+tk,36,z), hell = mischFarbe(f1,.12);
      let svg = koerper([[[I(1.5),A(hg),M(hm)],hell],[[I(1.5),M(hm),K(hk)],hell],[[A(0),M(0),M(hm),A(hg)],wandFarbe,aussen(A(0),M(0),Math.min(hg,hm))],[[M(0),K(0),K(hk),M(hm)],wandFarbe,aussen(M(0),K(0),Math.min(hm,hk))]], neu);
      if(kanten[gerade]<1 && kanten[kurve]<1){ const vg = kanten[gerade], vk = kanten[kurve], zg = hg+4.5, zk = hk+4.5, vorn = zw(E(56,40+tg*vg,zg+1.5),E(58.5+tk*vk,37,zk+1.5),.5), hinten = E(mx+1.5,my+1.5,(zg+zk)/2), dn = !!plan('dach') || neu;
        svg += dachFlaeche([E(56,40+tg*vg,zg+1.5),vorn,hinten,E(56,41.5+tg,zg)],2,dn) + dachFlaeche([vorn,E(58.5+tk*vk,37,zk+1.5),E(60+tk,37,zk),hinten],2,dn); }
      teil(Math.min(x*55,x*(58.5+tk)),Math.min(y*36,y*(40+tg)),Math.max(x*55,x*(58.5+tk)),Math.max(y*36,y*(40+tg)),svg); }
    if(lichtForm==='ring') return;
    // Masten stehen in der offenen Ecke, sonst außen davor
    const ax = zu || lichtForm==='schraeg' ? mx+5 : 61, ay = zu || lichtForm==='schraeg' ? my+5 : 43, hoch = 60 + (lichtStufe>1?6:0), kopf = lichtForm==='schraeg' ? E(ax-15,ay-13,hoch) : E(ax,ay,hoch), [a,b] = pr(kopf).split(' ').map(Number), br = 12+lichtStufe*2.5, ho = 7+(lichtStufe>1?4:0), stahl = lichtNeu ? '#d9950f' : lichtForm==='schraeg' ? (nacht?'#c3cdc8':'#f3f6f4') : '#66746d';
    let svg = `<path d="${linie([[E(ax,ay,0),kopf]])}" stroke="${stahl}" stroke-width="${lichtForm==='schraeg'?3:1.8}"/>` + (lichtForm==='schraeg' ? `<path d="${linie([[E(ax+5,ay+4,0),zw(E(ax,ay,0),kopf,.62)]])}" stroke="${stahl}" stroke-width="1.4"/>` : '');
    svg += `<rect x="${a-br/2}" y="${b-ho/2}" width="${br}" height="${ho}" rx="1" fill="${lichtNeu?'#d9950f':'#46544d'}"/><path d="${Array.from({length:lichtStufe>1?3:2},(_,r)=>`M${a-br/2+2} ${b-ho/2+2+r*3}h${br-4}`).join('')}" stroke="${nacht||lichtStufe?'#fff3c0':'#e9f1ec'}" stroke-width="1.6" stroke-dasharray="1.7 1.3"/>`;
    teil(x*ax-1,y*ay-1,x*ax+1,y*ay+1,svg); });
  // Lichtkegel: bei der Lichtshow in den Vereinsfarben, sonst nur im dunklen Design
  const kegel = lichtStufe>2 || (nacht && lichtStufe) ? [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y],i)=>`<path d="${poly([[x*52,y*36,42],[x*30,y*4,0],[x*4,y*26,0]])}" fill="${lichtStufe>2?(i%2?f2:mischFarbe(f1,.4)):'#fff3c0'}" fill-opacity="${nacht?.2:.24}"/>`).join('') : '';
  // Schließbares Dach: zwei Hälften, zur Seite gefahren, auf Trägern über dem Spielfeld
  let schiebedach = '';
  if(dachStufe>3){ const z = Math.max(...Object.values(masse).map(m=>m[1]))+9, neu = !!plan('dach'); schiebedach = `<path d="${linie([[[-60,-41,z],[60,-41,z]],[[-60,41,z],[60,41,z]]])}" stroke="${neu?'#b97700':'#f3f6f4'}" stroke-width="2.4"/>` + [[-60,-31],[31,60]].map(([a,b])=>dachFlaeche([[a,-41,z],[b,-41,z],[b,41,z],[a,41,z]],4,neu)).join(''); }

  // ----- Bauplätze und Gebäude -----
  const rasenplatz = (x0,y0,x1,y1) => flaeche(rechteck(x0,y0,x1,y1,.1),'#2f9a5b') + `<path d="${poly(rechteck(x0+2,y0+2,x1-2,y1-2,.1))}${linie([[[(x0+x1)/2,y0+2,.1],[(x0+x1)/2,y1-2,.1]]])}" fill="none" stroke="#fff" stroke-width="1"/>`;
  const fahne = (x,y,h) => { const [a,b] = pr([x,y,0]).split(' ').map(Number); return `<path d="M${a} ${b}v${-h}" stroke="#777" stroke-width="1"/><path d="M${a} ${b-h}h10v6h-10Z" fill="${f1}"/><path d="M${a} ${b-h+2}h10v2h-10Z" fill="${f2}"/>`; };
  let stil = null; const W = f => stil && stil[1] || f, D = f => stil && stil[2] || f; // Baustil überschreibt Wand und Dach
  const kiste = (x0,y0,x1,y1,z0,z1,wand,dach,q,n) => quader(x0,y0,x1,y1,z0,z1,W(wand),D(dach),q,n), haus = (x0,y0,x1,y1,h,first,wand,dach,q) => giebel(x0,y0,x1,y1,h,first,W(wand),D(dach),q);
  const schirm = (x,y) => { const [a,b] = pr([x,y,0]).split(' ').map(Number); return `<path d="M${a} ${b}v-5" stroke="#6b4a2a"/><path d="M${a-4.5} ${b-4}q4.5 -6 9 0Z" fill="${f1}" stroke="#fff" stroke-width=".6"/>`; };
  const BAU = { // x,y: Mittelpunkt, n: Stufe, q: Vorschau
    shop:(x,y,n,q)=> kiste(x-(n>2?20:16),y-(n>2?13:10),x+(n>2?20:16),y+(n>2?13:10),0,8,'#dfe5e1',f1,q,1) + (n>1 ? kiste(x-11,y-7,x+11,y+7,8,16,'#eef2ef',f1,q,1) : '') + (n>2 ? kiste(x-6,y-4,x+6,y+4,16,24,'#eef2ef',f1,q,1) : ''),
    museum:(x,y,n,q)=> (n>2 ? quader(x-21,y-13,x-13,y+13,0,12,'#8fbdd3','#dbe8ee',q,3) : '') + haus(x-(n>2?12:15),y-9,x+15,y+9,8,15,'#e4d6bd','#9a5a41',q) + (n>1 && !q ? fahne(x+17,y+10,26) : ''),
    hotel:(x,y,n,q)=> n>2 ? kiste(x-20,y-12,x+18,y+12,0,8,'#dfe5e9','#7f8d98',q,1) + kiste(x-10,y-9,x+10,y+7,8,56,'#c9d3dc','#7f8d98',q,9) + kiste(x-12,y-11,x+12,y+9,56,61,'#8fbdd3','#5f6d78',q,1) : n>1 ? kiste(x-9,y-9,x+13,y+7,0,38,'#c9d3dc','#7f8d98',q,7) : kiste(x-16,y-8,x+16,y+8,0,16,'#d8c9b4','#8a7560',q,3),
    fanhaus:(x,y,n,q)=> haus(x-12,y-(n>2?12:8),x+12,y+(n>2?4:8),n>2?9:6,n>2?17:13,f1,'#4d3b32',q) + (n>1 ? kiste(x-21,y-6,x-13,y+8,0,6,'#b9b0a0','#8d8474',q,1) : '') + (q?'':fahne(x+15,y+8,22)) + (n>2 && !q ? [[-8,11],[1,11],[10,11]].map(([a,b])=>schirm(x+a,y+b)).join('') : ''),
    solar:(x,y,n,q)=> Array.from({length:n>1?4:2},(_,i)=>{ const a = y-14+i*8; return koerper([[[[x-19,a,6],[x+19,a,6],[x+19,a+6,2.5],[x-19,a+6,2.5]],'#21457c',`<path d="${linie([-12,-4,4,12].map(u=>[[x+u,a,6],[x+u,a+6,2.5]]))}" stroke="#8fb2dd" stroke-width=".7"/>`],[[[x-19,a,0],[x+19,a,0],[x+19,a,6],[x-19,a,6]],'#77858f'],[[[x-19,a,0],[x-19,a,6],[x-19,a+6,2.5],[x-19,a+6,0]],'#77858f'],[[[x+19,a,0],[x+19,a,6],[x+19,a+6,2.5],[x+19,a+6,0]],'#77858f']],q); }).join('') + (n>2 ? (()=>{ const [a,b] = pr([x+18,y+13,0]).split(' ').map(Number), c1 = q?'#d9950f':'#f4f7f5'; return `<path d="M${a} ${b}v-52" stroke="${c1}" stroke-width="2.4"/><path d="M${a} ${b-52}l-3 -20M${a} ${b-52}l19 8M${a} ${b-52}l-16 12" stroke="${c1}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${a}" cy="${b-52}" r="2" fill="#8d9a93"/>`; })() : ''),
    parkhaus:(x,y,n,q)=> { let r1 = ''; for(let i=0;i<=n;i++) r1 += kiste(x-19,y-12,x+19,y+12,i*6,i*6+3.4,'#c3cac6','#9aa39e',q) + (i<n ? quader(x-17,y-10,x+17,y+10,i*6+3.4,i*6+6,'#3d4844','#3d4844',q) : ''); const z = n*6+3.4; return r1 + (q ? '' : [[-14,-8,'#c8202f'],[-4,-8,'#e8ecea'],[8,-8,'#2b6fc2'],[-12,4,'#33383b'],[2,4,'#d9a520'],[11,4,'#e8ecea']].map(([a,b,c1])=>quader(x+a,y+b,x+a+6,y+b+4,z,z+3,c1)).join('')); },
    soccer:(x,y,n,q)=> { const kaefig = (x0,y0,x1,y1,sand) => q ? koerper([[rechteck(x0,y0,x1,y1,1),'#fff'],[rechteck(x0,y0,x1,y1,0),'#fff']],q) : flaeche(rechteck(x0,y0,x1,y1,.1),sand?'#e6cf96':'#3aa565') + `<path d="${poly(rechteck(x0,y0,x1,y1,.1))}${poly(rechteck(x0,y0,x1,y1,4))}${linie([[[(x0+x1)/2,y0,.1],[(x0+x1)/2,y1,.1]]])}" fill="none" stroke="#fff" stroke-width=".9"/>`;
      return n<2 ? kaefig(x-20,y-13,x+20,y-1) + kaefig(x-20,y+2,x+20,y+14) : kiste(x-20,y-14,x+20,y+(n>2?2:6),0,10,'#d5dcd8',f1,q,1) + kaefig(x-20,y+(n>2?5:9),x+20,y+15,n>2); },
    training:(x,y,n,q)=> (q ? koerper([[rechteck(x-21,y-15,x+21,y+15,1),'#fff'],[rechteck(x-21,y-15,x+21,y+15,0),'#fff']],q) : rasenplatz(x-21,y-15,x+(n>1?6:21),y+15)) + (n>1 ? kiste(x+8,y-14,x+21,y+14,0,n>2?15:11,'#d5dcd8',f1,q,n>2?2:1) : '') + (n>2 && !q ? [[-21,-15],[5,-15],[-21,15],[5,15]].map(([a,b])=>{ const [c1,d1] = pr([x+a,y+b,0]).split(' ').map(Number); return `<path d="M${c1} ${d1}v-20" stroke="#66746d" stroke-width="1.2"/><rect x="${c1-3.5}" y="${d1-23}" width="7" height="4" fill="#fff3c0" stroke="#46544d" stroke-width=".8"/>`; }).join('') : ''),
    internat:(x,y,n,q)=> haus(x-18,y-12,x+4,y+2,8,14,'#efe3cf','#b4513a',q) + (n>2 ? kiste(x+8,y-13,x+20,y+1,0,14,'#efe3cf','#b4513a',q,2) : '') + (n>1 ? haus(x-4,y+4,x+19,y+15,8,14,'#efe3cf','#b4513a',q) : ''),
    reha:(x,y,n,q)=> { const z = n>2?22:n>1?15:8; return kiste(x-15,y-9,x+15,y+9,0,z,'#f3f6f5','#c5d3cc',q,n) + (n>2 ? quader(x-21,y-6,x-15,y+14,0,8,'#f3f6f5','#5f6d68',q,1) : '') + (q ? '' : n>2 ? (([a,b])=>`<ellipse cx="${a}" cy="${b}" rx="9" ry="6" fill="#4d5a55" stroke="#fff"/><text x="${a}" y="${b+3.4}" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">H</text>`)(pr([x,y,z]).split(' ').map(Number)) : `<path d="${poly(rechteck(x-6,y-1.6,x+6,y+1.6,z))}${poly(rechteck(x-1.6,y-6,x+1.6,y+6,z))}" fill="#1d9053"/>`); }};
  BAUPLATZ.forEach(([x,y],p)=>{
    const h = st.haus.find(a=>a.p===p), bau = st.bau.find(a=>a.haus && a.platz===p), gh = g && g.haus && g.platz===p, mein = p<st.land, an = o.platz===p;
    let svg = flaeche(rechteck(x-23,y-17,x+23,y+17), mein ? (h ? (nacht?'#46534b':'#c3c9c3') : nacht?'#5a4a33':'#c9ae83') : (nacht?'#1b3f2a':'#7fb184'), `stroke="${an?'#ffd75e':mein?'#fff':'#5b7a63'}" stroke-width="${an?2.8:1}" ${h||an?'':'stroke-dasharray="4 3"'}`);
    stil = h && BAUSTIL[h.s];
    if(h && !gh) svg += BAU[h.k](x,y,h.n);
    if(gh){ // Ausbau: alter Bestand unter der gelben Hülle. Neubau: das Gebäude im gewählten Stil mit gelbem Rand am Grundstück
      if(h) svg += BAU[h.k](x,y,h.n) + BAU[g.haus](x,y,g.stufe,true);
      else { stil = BAUSTIL[g.stil]; svg += `<g opacity=".8">${BAU[g.haus](x,y,g.stufe)}</g>` + flaeche(rechteck(x-23,y-17,x+23,y+17),'#f0b429','fill-opacity=".18" stroke="#f0b429" stroke-width="2.6" stroke-dasharray="4 2.5"'); } }
    if(bau) svg += (h ? '' : flaeche(rechteck(x-15,y-9,x+15,y+9,.2),'url(#zaun3d)')) + kran(x+12,y+6);
    if(!mein){ const [a,b] = pr([x,y,0]).split(' ').map(Number); svg += `<path d="M${a} ${b}v-9" stroke="#6b4a2a" stroke-width="1.6"/><rect x="${a-10}" y="${b-19}" width="20" height="10" rx="1" fill="#fff" stroke="#6b4a2a" stroke-width=".8"/><text x="${a}" y="${b-11.4}" font-size="8" font-weight="700" text-anchor="middle" fill="#6b4a2a">frei</text>`; }
    else if(!h && !bau && !gh){ const [a,b] = pr([x,y,0]).split(' ').map(Number); svg += `<path d="M${a-6} ${b}h12M${a} ${b-6}v12" stroke="#fff" stroke-width="2.6"/>`; }
    teil(x-23,y-17,x+23,y+17, `<g data-platz="${p}" class="tipp" role="button" tabindex="0" aria-pressed="${an}" aria-label="Bauplatz ${p+1}: ${h ? HAUS[h.k].name : bau ? 'im Bau' : mein ? 'frei' : 'nicht im Besitz'}">${svg}</g>`);
  });

  // ----- Anreise: Parkplatz, Bus, Bahnhof -----
  const an = stufe('anbindung'), anNeu = !!plan('anbindung'), r = festerZufall('auto'+v.kurz), autos = [];
  const [px0,px1] = [-164,-126], voll = an>=1 ? 60 : 28;
  for(let y=-voll+4; y<voll; y+=9) for(let x=px0+4; x<px1-4; x+=11) if(r()<.72) autos.push(quader(x,y,x+7,y+4,0,3,['#c8202f','#2b6fc2','#e8ecea','#33383b','#d9a520'][r()*5|0]));
  teil(px0,-voll,px1,voll, flaeche(rechteck(px0,-voll,px1,voll), nacht?'#2b322e':'#8b938e', anNeu && an===1 ? 'stroke="#f0b429" stroke-width="2.5" stroke-dasharray="4 2.5"' : '') + autos.join(''));
  if(an>=2){ const q = anNeu && an===2; teil(126,20,140,52, quader(128,24,133,48,3.5,4.5,'#8aa0ab','#a9bcc6',q) + (q ? '' : quader(135,26,140,44,0,6,f1,mischFarbe(f1,.3),false,1))); }
  if(an>=3){ const q = anNeu; teil(142,-62,166,14, (q ? '' : `<path d="${linie([[[160,-110,0],[160,110,0]],[[164,-110,0],[164,110,0]]])}" stroke="#5a5148" stroke-width="1.1"/>`) + giebel(142,-34,155,-6,8,14,'#c98f6b','#6b4436',q) + (q ? '' : quader(159,-60,165,-16,0,7,f1,'#d9dedb',false,1) + quader(159,-14,165,14,0,7,f1,'#d9dedb',false,1))); }
  [[-150,-96],[-138,-116],[-112,-128],[118,-126],[142,-106],[150,-88],[-150,92],[-134,112],[-108,130],[112,128],[136,114],[150,90],[-33,-122],[33,-110],[-33,112],[33,124],[112,-84],[-112,84]].forEach(([x,y],i)=>teil(x-3,y-3,x+3,y+3,baum(x,y,6+i%3)));

  // ----- Vorplatz an der Straße zum Bahnhof -----
  const vp = stufe('vorplatz'), vpNeu = !!plan('vorplatz');
  if(vp){ for(const y of [-9,9]) for(const x of [107,119]) teil(x-2,y-2,x+2,y+2,baum(x,y,5));
    const platz = `<path d="${poly(rechteck(100,-24,125,24,.1))}" fill="${nacht?'#5b5347':'#e2d3b8'}" ${vpNeu?'stroke="#f0b429" stroke-width="2.4" stroke-dasharray="4 2.5"':'stroke="#b9a98a" stroke-width=".8"'}/>`; boden2 += platz;
    if(vp>1) for(const y of [-22,-16,16,22]) teil(103,y-2.5,111,y+2.5, giebel(103,y-2.5,111,y+2.5,4,7,'#f3ead8',y%4?f1:'#c8202f',false));
    if(vp>2){ const [a,b] = pr([113,0,0]).split(' ').map(Number), w3 = form('vorplatz'), fig = w3==='ball' ? `<circle cx="${a}" cy="${b-15}" r="8" fill="#f7f9f8" stroke="#33413a"/><path d="M${a} ${b-19}l4 3-1.5 4.5h-5L${a-4} ${b-16}ZM${a-7.5} ${b-17}l3.5 1M${a+7.5} ${b-17}l-3.5 1M${a-2.5} ${b-11.5}l-2 3.5M${a+2.5} ${b-11.5}l2 3.5M${a} ${b-19}v-4" fill="#33413a" stroke="#33413a"/>`
        : w3==='pokal' ? `<path d="M${a-7} ${b-26}h14q0 11 -5 13v4h3v3h-10v-3h3v-4q-5 -2 -5 -13Z" fill="#e3b53a" stroke="#96700f"/><path d="M${a-7} ${b-24}q-5 0 -3 5q1 3 5 3M${a+7} ${b-24}q5 0 3 5q-1 3 -5 3" fill="none" stroke="#c4952a" stroke-width="1.6"/>`
        : `<circle cx="${a}" cy="${b-26}" r="3" fill="#e3b48c"/><path d="M${a-3.5} ${b-23}h7v9h-7Z" fill="${f1}" stroke="${f2}"/><path d="M${a-2} ${b-14}l-1 8M${a+2} ${b-14}l6 5M${a-3.5} ${b-22}l-5 4M${a+3.5} ${b-22}l5 -3" stroke="${mischFarbe(f1,-.3)}" stroke-width="2.2"/><circle cx="${a+10}" cy="${b-8}" r="2.4" fill="#fff" stroke="#333" stroke-width=".7"/>`;
      teil(107,-6,119,6, `<ellipse cx="${a}" cy="${b}" rx="12" ry="7.6" fill="#7cc3dc" stroke="#d9dedb" stroke-width="2.4"/><path d="M${a-4} ${b+1}v-7h8v7Z" fill="#b9b4a8"/>${fig}`); } }
  if(kegel || schiebedach) teil(-54.5,-38,54.5,38, kegel+schiebedach);
  if(st.bau.some(x=>['dach','ecken','licht','tafel','fassade','logen','gastro'].includes(x.was))) teil(80,60,84,64,kran(82,62));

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
  return `<svg class="stadion3d" viewBox="-222 -158 444 304" role="group" aria-label="Räumliche Ansicht von Stadion und Gelände"><defs><pattern id="zaun3d" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#e0a21c" fill-opacity=".85"/><rect width="4.5" height="9" fill="#2b2a24" fill-opacity=".85"/></pattern></defs>${boden}${boden2}${feld}${reihe.map(t=>t.svg).join('')}</svg>`;
}
