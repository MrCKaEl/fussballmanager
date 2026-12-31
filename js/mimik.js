// ================= Mimik am Verhandlungstisch: Wer dir gegenübersitzt, sieht man an, wie es läuft =================
// Reine Anzeige. Die Laune folgt aus Geduld und letztem Satz im Protokoll, im Spielstand steht davon nichts. Texte und Figuren in js/mimik-daten.js.
// Launen: 0 strahlt, 1 freundlich, 2 skeptisch, 3 verstimmt, 4 kocht, 5 geplatzt, 6 einig, 7 ein anderer war schneller
const LAUNE = ['bester Laune','freundlich','skeptisch','verstimmt','kurz vor dem Platzen','außer sich','einverstanden','weg'];
const MIMIK_GESICHT = { // br: Brauen innen tiefer (+) oder höher (−), bh: Brauen angehoben, a: Augenöffnung, rot: Zornesröte
 0:{br:-1.2, bh:2, a:2.1, rot:0}, 1:{br:-.5, bh:.6, a:2.9, rot:0}, 2:{br:.6, bh:0, a:2.5, rot:0}, 3:{br:2.6, bh:-.8, a:2.1, rot:.1},
 4:{br:4, bh:-1.6, a:2.7, rot:.32}, 5:{br:4.6, bh:1.5, a:5, rot:.5}, 6:{br:-1.4, bh:2.4, a:1.9, rot:0}, 7:{br:-2.8, bh:1.6, a:3.1, rot:0}};
const MIMIK_ZAEHNE = '<path d="M37.5 57.5Q50 61 62.5 57.5Q61.5 70.5 50 70.5Q38.5 70.5 37.5 57.5Z" fill="#5a1a14" stroke="#7d3a2a" stroke-width="1.4"/><path d="M39 58.6Q50 61.8 61 58.6Q60.4 64.4 50 64.6Q39.6 64.4 39 58.6Z" fill="#fff"/><path d="M44 60V64M50 60.6V64.6M56 60V64" stroke="#cfd6d2" stroke-width=".7"/><path d="M36 56Q37 58 38.6 58.4M64 56Q63 58 61.4 58.4" fill="none" stroke="#7d3a2a" stroke-width="1.4" stroke-linecap="round"/>';
const mimikStrich = d => `<path d="${d}" fill="none" stroke="#7d3a2a" stroke-width="2.2" stroke-linecap="round"/>`;
const MIMIK_MUND = {0:MIMIK_ZAEHNE, 6:MIMIK_ZAEHNE, 1:mimikStrich('M40.5 59.5Q50 67.5 59.5 59.5'), 2:mimikStrich('M43 63.5Q50 63 58 59.8'), 3:mimikStrich('M41 65Q50 58 59 65'), 7:mimikStrich('M42 62Q46 59.5 50 62T58 62'),
 4:'<path d="M39.5 60.5Q50 57.5 60.5 60.5Q62 64 60.5 68Q50 65.5 39.5 68Q38 64 39.5 60.5Z" fill="#fff" stroke="#6b2217" stroke-width="1.6"/><path d="M39 64.2Q50 61.5 61 64.2M44 59.6V66.6M48 59V66M52 59V66M56 59.6V66.6" fill="none" stroke="#9aa39e" stroke-width=".8"/>',
 5:'<path d="M37 57Q50 51.5 63 57Q66 72 50 72.5Q34 72 37 57Z" fill="#4a0f0b" stroke="#6b2217" stroke-width="1.4"/><path d="M39 57.6Q50 53.6 61 57.6L60.4 60.4Q50 57.4 39.6 60.4Z" fill="#fff"/><path d="M42 69Q50 62.5 58 69Q55 71.8 50 71.8Q45 71.8 42 69Z" fill="#c9554d"/>'};
const MIMIK_HAAR = { // Frisuren, die es bei Spielern nicht gibt
 dutt:{hinten:'M41 9A9 9 0 1 1 59 9L60 20H40Z', vorn:'M30 44Q27 16 50 15Q73 16 70 44L67 39Q64 28 50 27Q36 28 33 39Z'},
 bob:{hinten:'M27 40Q22 66 30 70H70Q78 66 73 40Z', vorn:'M29 56Q23 14 50 13Q77 14 71 56Q69 38 60 27Q46 36 34 35Q31 44 29 56Z'}};

// Wer sitzt da? {name, rolle, a: Aussehen, regie, ...Kleidung}
function mimikPartner(art, p, geg){
  if(art==='vertrag') return {name:`${p.vorname} ${p.name}`, kurz:p.name, rolle:'Verhandelt heute selbst', a:aussehen(p), regie:SPIELERREGIE, v:vereinVon(S, S.eigen), trikot:1};
  if(art==='berater' || art==='frei'){ const b = BERATER[Math.floor(klZufall(p, 53)*BERATER.length)]; return {...b, kurz:b.name.replace(/^Dr\. /, '').split(' ').pop(), rolle:`Berater. ${b.rolle}`.replace(/^Berater(?=.*Fachanwältin|.*Backt selbst)/, 'Beraterin'), a:{auge:'#4c3a2a', abstand:9.8, ohr:.5, ...b.a, haut:HAUT[b.a.haut]}}; }
  const v = vereinVon(S, geg || p.verein), r = festerZufall(`sportchef|${v.kurz}|${v.name}`), nat = v.land && NATIONEN[v.land] ? v.land : 'GER', [vor, nach] = namenListe({nat}), aus = l => l[Math.floor(r()*l.length)];
  const q = {id:`sc${v.kurz}`, vorname:aus(vor), name:aus(nach), nat, alter:44+Math.floor(r()*20)}, a = aussehen(q); if(['afro','zopf','vokuhila'].includes(a.frisur)) a.frisur = 'ecken';
  return {...aus(SPORTCHEF), name:`${q.vorname} ${q.name}`, kurz:q.name, a:{...a, band:false}, sakko:aus(['#22303a','#2b2f38','#3b3a36','#2c3a52']), hemd:'#f5f7f6', schlips:vereinsfarben(v).f[0], v};
}

// ----- Laune -----
const MIMIK_FRECH = /weit auseinander|kein ernsthaftes/; // der letzte Satz nach einem unverschämten Angebot
function mimikLaune(art, p, geg){
  if(art==='vertrag') return p.moral>=2 ? 0 : p.moral>=0 ? 1 : p.moral===-1 ? 2 : 3;
  if(art==='gebot') return 1;
  if(art==='leihe'){ const n = (S.leihversuche||{})[p.id]||0; return n ? Math.min(4, 1+n) : 0; }
  const g = art==='frei' ? freiGespraech(S, p.id) : ((S.markt||[]).find(e=>e.id===p.id)||{}).vh; if(!g) return 0;
  // Beim Berater zählen nur die Angebote seit seinem ersten Satz
  const l = art==='berater' ? g.log.slice(Math.max(0, g.log.findIndex(x=>x[0]==='b'))) : g.log, geduld = art==='berater' ? g.bGeduld : g.geduld;
  if(!l.some(x=>x[0]==='i')) return 0;
  return begrenzt((geduld>=3 ? 1 : geduld===2 ? 2 : 3) + (MIMIK_FRECH.test((l.at(-1)||[])[1]) ? 1 : 0), 1, 4);
}
// Reaktion auf den Zettel, solange noch nichts ausgesprochen ist. q: Anteil an der Forderung, beim eigenen Vertrag die Chance auf ein Ja
function mimikBlick(art, q, laune){
  const s = art==='vertrag' ? (q>=0.6 ? 0 : q>=0.35 ? 1 : q>=0.15 ? 2 : 3) : q>=0.995 ? 0 : q>=0.9 ? 1 : q>=0.75 ? 2 : 3;
  return [s, [Math.max(0, laune-2), laune, Math.min(4, Math.max(2, laune+1)), Math.min(4, Math.max(3, laune+2))][s]];
}
const mimikWahl = (l, text) => l[Math.floor(festerZufall(text)()*l.length)];
// Wie das Gespräch ausging, nach dem Text, den die Verhandlung geliefert hat (x.r). Nichts Passendes: kein Bild
function mimikAusgang(x){
  const r = x.r||''; if(x.vertagt || terminArt(x)==='einzel') return -1;
  if(/schneller/.test(r)) return 7;
  if(/bricht (die Verhandlung )?ab|beendet die Gespräche|zieht das Gebot|nimmt das Angebot von/.test(r)) return 5;
  if(/ist einverstanden|Einigung|unterschreibt bis|verlängert bis|legt nach|kommt .* von /.test(r)) return 6;
  return /lehnt ab/.test(r) ? (x.frech ? 5 : 3) : /will dich nicht beteiligen/.test(r) ? 3 : -1;
}

// ----- Zeichnung -----
const KEKS = (x, y, d) => `<g transform="translate(${x} ${y}) rotate(${d||0})"><ellipse rx="8.5" ry="4.6" cy="1.6" fill="#8a5524"/><ellipse rx="8.5" ry="4.6" fill="#d39a4e"/><circle cx="-3" cy="-1" r="1.3" fill="#4a2a14"/><circle cx="2.4" cy="1" r="1.3" fill="#4a2a14"/><circle cx="3.6" cy="-1.8" r="1" fill="#4a2a14"/></g>`;
// Kopf im Maß der Spielerporträts (100 × 100), blick: schaut auf den Zettel
function mimikKopf(P, laune, blick){
  const a = P.a, m = MIMIK_GESICHT[laune], [haut, schatten] = a.haut, li = 50-a.abstand, re = 50+a.abstand, haar = a.haar, f = MIMIK_HAAR[a.frisur] || FRISUR[P.muetze ? 'kranz' : a.frisur], wild = laune===5, dick = (1.8+a.brauen*1.5).toFixed(1);
  const bl = blick ? 2 : laune===2 || laune===3 ? .2 : 0, seit = blick ? -1.4 : laune===3 ? 1.6 : laune===7 ? -1.8 : 0;
  const auge = x => `<ellipse cx="${x}" cy="46" rx="${wild?4.8:4.1}" ry="${m.a}" fill="#fff"/><circle cx="${x+seit}" cy="${46.2+Math.min(bl, m.a-1)}" r="${wild?1.3:Math.min(2.1, m.a)}" fill="${a.auge}"/><circle cx="${x+seit}" cy="${46.2+Math.min(bl, m.a-1)}" r="${wild?.7:1}" fill="#120b07"/><path d="M${x-4.6} ${47.4-m.a}Q${x} ${44.6-m.a} ${x+4.6} ${47.4-m.a}" fill="none" stroke="#1d120c" stroke-width="1.3"/>${laune===0||laune===6?`<path d="M${x-4.4} 48.6Q${x} 46.8 ${x+4.4} 48.6" fill="none" stroke="${schatten}" stroke-width="1.3"/>`:laune>=3&&laune<5?`<path d="M${x-3.6} 50Q${x} 51.6 ${x+3.6} 50" fill="none" stroke="${schatten}" stroke-width="1.3"/>`:''}`;
  const hoch = laune===2 ? 3.4 : 0; // eine Augenbraue zweifelt
  const brauen = `<path d="M${li-5} ${39.5-m.bh-m.br*.6}L${li+5} ${39.5-m.bh+m.br*.6}" /><path d="M${re+5} ${39.5-m.bh-m.br*.6-hoch}Q${re} ${38.6-m.bh-hoch*1.5} ${re-5} ${39.5-m.bh+m.br*.6-hoch}"/>`;
  const bart = {stoppeln:`<path d="M31.5 52Q34 70 50 73Q66 70 68.5 52Q66 56 59 56Q50 53 41 56Q34 56 31.5 52Z" fill="${haar}" opacity=".26"/>`, voll:`<path d="M31 47Q31 73 50 77Q69 73 69 47Q67 56 60 56.5Q50 53.5 40 56.5Q33 56 31 47Z" fill="${haar}"/>`,
    schnauzer:`<path d="M39 58.5Q42 53.5 50 54.5Q58 53.5 61 58.5Q55 57 50 57.4Q45 57 39 58.5Z" fill="${haar}"/>`, kinn:`<path d="M42 70Q50 68 58 70Q57 77 50 78Q43 77 42 70Z" fill="${haar}"/>`}[a.bart]||'';
  const haarteil = `${f.seiten?`<path d="${f.seiten}" fill="${haar}" opacity=".5"/>`:''}${f.vorn?`<path d="${f.vorn}" fill="${haar}" ${f.d?`opacity="${f.d}"`:''}/><path d="${f.vorn}" fill="url(#gl-haar)"/>`:''}`;
  const lupf = P.toupet ? {3:'rotate(5 50 28)', 4:'translate(3 -1) rotate(11 50 28)', 5:'translate(12 -21) rotate(26 50 28)'}[laune]||'' : '';
  return `${f.hinten?`<path d="${f.hinten}" fill="${haar}"/><path d="${f.hinten}" fill="url(#gl-haar)"/>`:''}<path d="M41 62H59V84H41Z" fill="${schatten}"/><path d="M41 66Q50 76 59 66V76Q50 84 41 76Z" fill="#2a0f05" opacity=".2"/>
    <ellipse cx="30.5" cy="48" rx="${3.2+a.ohr}" ry="5.4" fill="${schatten}"/><ellipse cx="69.5" cy="48" rx="${3.2+a.ohr}" ry="5.4" fill="${schatten}"/><path d="${KOPFFORM[a.kopf]}" fill="${haut}"/>${m.rot?`<path d="${KOPFFORM[a.kopf]}" fill="#d3200f" opacity="${m.rot}"/><ellipse cx="30.5" cy="48" rx="3.6" ry="5.4" fill="#d3200f" opacity="${m.rot}"/><ellipse cx="69.5" cy="48" rx="3.6" ry="5.4" fill="#d3200f" opacity="${m.rot}"/>`:''}
    ${laune<2||laune===6?`<ellipse cx="37" cy="55" rx="4.6" ry="3" fill="#e0523a" opacity=".22"/><ellipse cx="63" cy="55" rx="4.6" ry="3" fill="#e0523a" opacity=".22"/>`:''}${bart}<path d="${KOPFFORM[a.kopf]}" fill="url(#gl-haut)"/>
    ${P.toupet||a.frisur==='glatze'||a.frisur==='kranz'?'<path d="M40 27Q46 23 53 24" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round"/>':''}<g ${lupf?`transform="${lupf}"`:''}>${haarteil}</g>
    ${P.muetze?`<g ${wild?'transform="translate(-4 -14) rotate(-14 50 30)"':''}><path d="M30 33Q29 12 50 12Q71 12 70 33Q50 25 30 33Z" fill="${P.muetze}"/><path d="M28 34Q50 23 72 34Q74 38 70 38Q50 29 30 38Q26 38 28 34Z" fill="#1f4468"/></g>`:''}
    ${auge(li)}${auge(re)}<g fill="none" stroke="${haar}" stroke-width="${dick}" stroke-linecap="round">${brauen}</g>${laune>=3&&laune<6?`<path d="M48 36.5V40.5M52 36.5V40.5" stroke="${schatten}" stroke-width="1.3" stroke-linecap="round"/>`:''}
    <path d="${['M50 45Q47 53 47.5 54Q50 56 52.5 54','M51 45L47 54H52.5','M46 53.5Q50 57 54 53.5'][a.nase]}" fill="none" stroke="${schatten}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>${MIMIK_MUND[laune]}
    ${P.brille?`<g fill="#fff" fill-opacity=".14" stroke="#33251a" stroke-width="1.5" transform="translate(0 ${blick||laune===2?4:0}) ${wild?'rotate(-9 50 46)':''}"><rect x="${li-7}" y="41" width="14" height="10.5" rx="4"/><rect x="${re-7}" y="41" width="14" height="10.5" rx="4"/><path d="M${li+7} 45H${re-7}"/></g>`:''}
    ${P.sonnenbrille?`<g transform="translate(0 ${laune===4?20:wild?-10:0}) ${wild?'rotate(12 50 24)':''}"><path d="M32 22H68V25Q67 32 59 32Q52 32 51 26H49Q48 32 41 32Q33 32 32 25Z" fill="#14181b"/><path d="M36 24L41 29M55 24L60 29" stroke="#fff" stroke-opacity=".4" stroke-width="1.4"/></g>`:''}${P.kopfhoerer?'<path d="M69 50Q72 53 70.5 58" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>':''}
    ${(laune===4&&!P.muetze||wild)&&a.frisur!=='bob'?`<path d="M35 32L38 29L37 25L41 23" fill="none" stroke="#a3140a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`:''}${laune===4||laune===7?'<path d="M66 33Q70 39 66.6 40.6Q63 39.6 66 33Z" fill="#8fd0ee" stroke="#4d9cc2" stroke-width=".6"/>':''}`;
}
// Ganze Szene: Raum, Oberkörper, Tisch mit Keksteller, Kaffee und Vertrag
function mimikBild(P, laune, blick, klasse){
  lagerAnlegen();
  const wild = laune===5, einig = laune===6, [f1, f2] = P.v ? vereinsfarben(P.v).f : ['#5d6f66','#e9e2cf'], [rumpf, aermel] = P.trikot ? vereinsfarben(P.v).t : [P.sakko, P.sakko], haut = P.a.haut[0], klein = klasse==='mbild-kopf';
  const arm = d => `<path d="${d}" fill="none" stroke="#0003" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${aermel}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>`, hand = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="${haut}" stroke="${P.a.haut[1]}" stroke-width="1.4"/>`;
  // Hände: gefaltet, verschränkte Arme, Fäuste auf dem Tisch, hochgerissen, Schulterzucken
  const arme = wild ? arm('M118 146L84 112L78 62')+arm('M202 146L236 112L242 62')+hand(77,48)+hand(243,48)
    : laune===3 ? arm('M112 140L118 166L184 158')+arm('M208 140L204 170L136 162')+hand(130,157) : laune===4 ? arm('M114 140L92 172')+arm('M206 140L228 172')+hand(94,176)+hand(226,176)
    : laune===7 ? arm('M116 142L82 154L64 128')+arm('M204 142L238 154L256 128')+hand(60,120)+hand(260,120) : einig ? arm('M116 142L104 172L140 178')+arm('M204 142L240 142L246 108')+hand(146,178)+hand(247,96) : arm('M114 142L104 172L146 178')+arm('M206 142L216 172L174 178')+hand(151,177)+hand(168,178);
  const kragen = P.trikot ? `<path d="M143 115Q160 136 177 115" fill="none" stroke="${aermel}" stroke-width="6"/>` : `<path d="M142 114L160 176L178 114L170 108H150Z" fill="${P.hemd}"/>${P.schlips ? `<path d="M155 122H165L163 130L169 164L160 174L151 164L157 130Z" fill="${P.schlips}" stroke="#0002" ${wild?'transform="rotate(38 160 122)"':laune===4?'transform="rotate(10 160 122)"':''}/>` : P.dame ? '' : `<path d="M160 128V170" stroke="#0002" stroke-width="1.6"/>`}<path d="M142 112L128 120L150 172L160 184L160 172ZM178 112L192 120L170 172L160 184L160 172Z" fill="${P.sakko}" stroke="#0004" stroke-width="1.2"/>`;
  const schmuck = `${P.kette?'<path d="M147 119Q160 146 173 119" fill="none" stroke="#e2b53a" stroke-width="3.4" stroke-dasharray="3 1.6"/>':''}${P.perlen?'<path d="M146 117Q160 142 174 117" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 5.4"/>':''}${P.tuch?`<path d="M186 146L192 136L197 144L203 137L204 149Z" fill="${P.schlips}"/>`:''}`;
  // Der Teller steht erst vor dir, dann in der Mitte, dann bei ihm
  const [tx, ty] = [[76,208],[76,208],[118,203],[246,196],[262,192],[250,196],[76,208],[96,206]][laune], n = [5,5,4,3,1,0,5,2][laune], ORTE = [[-9,-3],[9,-3],[0,1],[-4,-8],[5,-8]];
  const teller = `<g transform="translate(${tx} ${ty})"><ellipse rx="30" ry="9.5" cy="3" fill="#0003"/><ellipse rx="29" ry="9" fill="#fbfbf8" stroke="#cfd6d2"/><ellipse rx="20" ry="5.6" fill="#e9eeeb"/>${ORTE.slice(0,n).map(([x,y],i)=>KEKS(x,y,i*40-60)).join('')}${n<3?'<path d="M-12 1h2M-5 3h2M6 0h2M12 2h2M1 -2h2" stroke="#b5803c" stroke-width="2" stroke-linecap="round"/>':''}</g>`;
  const flug = wild ? `<g class="m-flug">${[[34,60,-30],[62,24,50],[118,18,15],[214,16,70],[276,30,-20],[298,84,40]].map(([x,y,d])=>KEKS(x,y,d)).join('')}</g><path d="M150 108l-5 6M172 108l5 6M161 110v7" stroke="#8fd0ee" stroke-width="2.4" stroke-linecap="round"/>` : '';
  const dampf = laune===4 ? '<g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".85" class="m-dampf"><path d="M126 62Q118 58 114 48T102 34M122 72Q110 72 106 64T92 58"/><path d="M194 62Q202 58 206 48T218 34M198 72Q210 72 214 64T228 58"/></g>' : '';
  return `<svg class="mbild ${klasse||''}" viewBox="${klein?'104 6 112 112':'0 0 320 222'}" role="img" aria-label="${esc(P.name)} ist ${LAUNE[laune]}"><path d="M0 0H320V222H0Z" fill="${wild?'#8e4a3c':laune===4?'#a98a72':'#8fa79a'}"/><path d="M0 0H320V222H0Z" fill="url(#gl-grund)" opacity=".55"/>
    ${P.v ? `<path d="M18 16H92V88H18Z" fill="#cfe6f2" stroke="#f4f7f5" stroke-width="5"/><path d="M20 72Q40 58 58 68T90 62V86H20Z" fill="#5c9a68"/><path d="M55 16V88M18 52H92" stroke="#f4f7f5" stroke-width="3"/><g ${wild?'transform="rotate(9 262 14)"':''}><path d="M240 14H284V66L262 84L240 66Z" fill="${f1}" stroke="#0003"/><path d="M240 30H284V44H240Z" fill="${f2}"/><path d="M234 14H290" stroke="#6b4a2a" stroke-width="4" stroke-linecap="round"/></g>`
      : `<path d="M22 88Q14 52 34 36Q34 62 40 70Q46 40 66 32Q64 62 50 88Z" fill="#3f7a57"/><path d="M26 86H60L55 120H31Z" fill="#b5673f"/><g ${wild?'transform="rotate(-8 264 50)"':''}><path d="M232 18H296V66H232Z" fill="#efe6d0" stroke="#6b4a2a" stroke-width="5"/><path d="M236 58L252 38L264 50L276 30L292 58Z" fill="#7ba08a"/><circle cx="246" cy="30" r="4" fill="#e2b53a"/></g>`}
    <g class="m-figur"><path d="M82 230Q84 146 126 126L146 116H174L194 126Q236 146 238 230Z" fill="${rumpf}"/><path d="M82 230Q84 146 126 126L146 116H174L194 126Q236 146 238 230Z" fill="url(#gl-stoff)"/>${kragen}${schmuck}
    ${wild||laune===7?arme:''}<g class="m-kopf" transform="translate(${wild?94:92} ${wild?14:laune===4?8:4}) scale(${wild?1.32:1.36})">${mimikKopf(P, laune, blick)}</g></g>${dampf}
    <path d="M0 180H320V222H0Z" fill="#7a4e2c"/><path d="M0 180H320V186H0Z" fill="#a06c40"/><path d="M0 200H320M0 212H320" stroke="#0002" stroke-width="1.5"/>${wild||laune===7?'':arme}
    <g transform="translate(${einig?168:176} 204) rotate(${wild?-14:-4})"><path d="M-24 -9H22L28 10H-30Z" fill="#fff" stroke="#c3ccc7"/><path d="M-19 -5H16M-21 0H19M-22 5H4" stroke="#aab5af" stroke-width="1.5"/>${einig?'<path d="M2 6q4 -7 6 0t7 -2t8 0" fill="none" stroke="#1c4fa0" stroke-width="1.8" stroke-linecap="round"/>':''}</g>
    ${teller}${einig?'<g transform="translate(247 90)"><path d="M-8 -28H8L6 -6Q0 0 -6 -6Z" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="1.6"/><path d="M-7 -19H7L6 -7Q0 -1 -6 -7Z" fill="#f0c048"/><path d="M0 -3V10" stroke="#fff" stroke-width="2"/></g>':''}
    <g transform="translate(${wild?286:290} 200) ${wild?'rotate(70)':''}"><path d="M-11 -12H11L8 9H-8Z" fill="#fff" stroke="#c3ccc7"/><path d="M11 -8Q20 -7 17 0Q15 4 9 3" fill="none" stroke="#fff" stroke-width="3"/><ellipse cy="-12" rx="11" ry="3" fill="#4a2a14"/></g>${wild?'<path d="M296 206Q314 204 318 212T300 217Q288 214 296 206Z" fill="#4a2a14"/>':''}${flug}</svg>`;
}

// ----- Tafel über dem Verhandlungstisch -----
let mimikZuletzt = null, mimikQ = null; // mimikZuletzt: 'Art|Spieler|Laune', damit sich die Szene nur bei einem Wechsel bewegt. mimikQ: Wert des Zettels, setzen balken und die Vertragsbewertung (js/ui-klausel.js)
const mimikRegie = (P, laune, saat) => (laune===7 ? mimikWahl(MIMIK_WEG, saat) : mimikWahl(P.regie[laune], `${saat}|${laune}`)).replaceAll('{N}', P.kurz);
function mimikTafel(art, p, geg, laune, satz, saat){
  const P = mimikPartner(art, p, geg), jetzt = `${art}|${p.id}|${laune}`, neu = mimikZuletzt!==jetzt && szenenAn && !(laune<2 && !(mimikZuletzt||'').startsWith(`${art}|${p.id}|`)); mimikZuletzt = jetzt;
  return `<div class="mimik" data-mimik="${art}|${p.id}|${geg||''}|${laune}"><div class="mszene">${mimikBild(P, laune, false, neu ? `m-neu m-l${laune}` : '')}</div>
    <div class="mtext"><b>${esc(P.name)}</b><span class="leise">${esc(P.rolle)}</span>${satz ? `<p class="blase">${esc(satz)}</p>` : ''}<p class="mregie">${esc(mimikRegie(P, laune, saat))}</p></div></div>`;
}
// Letzter Satz des Gegenübers, ohne Namen und Anführungszeichen davor
const mimikSatz = log => { const l = (log||[]).filter(x=>x[0]==='v' || x[0]==='b').at(-1); return l ? l[1].replace(/^[^„]*„/, '').replace(/“$/, '') : ''; };
// Oben im Gespräch. Was vorher gesagt wurde, liegt eingeklappt darunter
function mimikGespraech(art, p, geg, log, verlauf){
  const laune = mimikLaune(art, p, geg), n = (log||[]).length;
  return `${mimikTafel(art, p, geg, laune, mimikSatz(log), `${p.id}|${n}|${(S.leihversuche||{})[p.id]||0}`)}${n>1 && verlauf ? `<details class="mverlauf"><summary>Was bisher gesagt wurde</summary>${verlauf}</details>` : ''}`;
}
// Nach dem Gespräch: ein letzter Blick in das Gesicht gegenüber
function mimikErgebnis(x, p){
  const l = mimikAusgang(x), art = terminArt(x); if(l<0) return '';
  const log = art==='frei' ? (freiGespraech(S, p.id)||{}).log : art==='verein' || art==='berater' ? ((S.markt.find(e=>e.id===p.id)||{}).vh||{}).log : null, w = {verein:'v'}[art]||'b';
  const satz = l===5 && log ? mimikSatz(log.filter(y=>y[0]===w)) : l===6 && art==='verein' && log ? mimikSatz(log.filter(y=>y[0]==='v')) : '';
  return mimikTafel(art, p, x.geg, l, satz, `${p.id}|ende|${x.t}|${x.tag}`);
}
// Dasselbe Gesicht klein neben der Bewertung: Auf dem Handy ist die große Szene beim Einstellen längst aus dem Bild. Aufruf nach tischWert, das mimikQ setzt
const mimikKlein = (art, p) => mimikBild(mimikPartner(art, p, p.verein), mimikBlick(art, mimikQ, mimikLaune(art, p))[1], true, 'mbild-kopf');
// Während du einstellst: Das Gegenüber schielt auf den Zettel
function mimikSchielen(){
  const box = document.querySelector('.mimik[data-mimik]'); if(!box || mimikQ===null) return;
  const [art, pid, geg, laune] = box.dataset.mimik.split('|'), p = spielerMap(S)[pid], P = mimikPartner(art, p, geg), [stufe, l] = mimikBlick(art, mimikQ, +laune);
  box.querySelector('.mszene').innerHTML = mimikBild(P, l, true); box.querySelector('.mregie').textContent = mimikWahl(MIMIK_BLICK[stufe], `${pid}|${laune}|${stufe}`).replaceAll('{N}', P.kurz);
  const k = document.querySelector('.mklein'); if(k) k.innerHTML = mimikBild(P, l, true, 'mbild-kopf');
}
