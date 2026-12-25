// ================= Bilder: Spielerporträts, Stadion und kurze Szenen, alles als SVG gezeichnet =================
// Ein Porträt entsteht aus Kennung und Name und sieht deshalb immer gleich aus, im Spielstand steht nichts davon.
// Alter, Moral, Frische, Verletzung und Sperre verändern das Gesicht.
const HAUT = [['#f6d3b8','#dfae8e'],['#eabf9b','#cd9a75'],['#d19c70','#b07c53'],['#a56f47','#845433'],['#7a4e31','#5d3921'],['#583722','#412616']];
const HAUT_POOL = { // Gewichte der sechs Hauttöne je Namenspool
 de:[42,30,10,8,6,4], nl:[42,25,8,10,9,6], da:[60,28,4,3,3,2], pl:[58,36,4,1,1,0], hr:[35,48,16,1,0,0], sr:[35,48,16,1,0,0], tr:[14,44,36,5,1,0],
 fr:[24,24,15,14,14,9], wa:[0,0,1,14,42,43], pt:[12,28,26,16,12,6], es:[20,42,26,8,3,1], en:[40,24,8,10,11,7], ga:[0,0,1,14,42,43], ja:[24,60,16,0,0,0], ko:[34,54,12,0,0,0]};
const HAARFARBE = {dunkel:['#17130f','#241a13','#2f2119'], braun:['#3a2617','#523720','#6d4a2a'], hell:['#8f6534','#b98d4c','#d8b56c','#a8502a']};
const KOPFFORM = ['M31 42Q31 20 50 20Q69 20 69 42V50Q69 71 50 73Q31 71 31 50Z','M31 42Q31 20 50 20Q69 20 69 42V54Q68 66 59 73H41Q32 66 31 54Z','M31 42Q31 20 50 20Q69 20 69 42V50Q67 65 56 74Q50 77 44 74Q33 65 31 50Z'];
const FRISUR = { // hinten = Haar hinter dem Kopf, vorn = davor, seiten = kurz geschorene Seiten, d = Deckkraft
 kurz:{vorn:'M30 43Q27 15 50 14Q73 15 70 43L67 41Q67 33 62 30Q50 26 38 30Q33 33 33 41Z'},
 scheitel:{vorn:'M30 43Q26 14 52 13Q75 15 70 43L67 41Q67 33 64 31Q48 33 40 25Q34 31 33 41Z'},
 buerste:{vorn:'M30 41L30 22L35 12L40 15L45 10L50 14L55 10L60 15L65 12L70 22V41L67 35Q50 27 33 35Z'},
 undercut:{seiten:'M30 43Q29 28 34 23L36 34L33 42ZM70 43Q71 28 66 23L64 34L67 42Z', vorn:'M32 29Q30 11 52 10Q73 11 68 29Q58 24 48 27Q38 28 32 29Z'},
 locken:{vorn:'M31 42A6 6 0 0 1 28 32A7 7 0 0 1 31 21A8 8 0 0 1 42 13A9 9 0 0 1 58 13A8 8 0 0 1 69 21A7 7 0 0 1 72 32A6 6 0 0 1 69 42L66 36A5 5 0 0 1 58 32A6 6 0 0 1 48 31A6 6 0 0 1 38 32A5 5 0 0 1 34 37Z'},
 afro:{hinten:'M24 38A15 15 0 0 1 32 15A21 21 0 0 1 68 15A15 15 0 0 1 76 38A9 9 0 0 1 69 48H31A9 9 0 0 1 24 38Z', vorn:'M31 41Q30 24 50 23Q70 24 69 41Q66 32 50 31Q34 32 31 41Z'},
 stoppel:{vorn:'M31 42Q28 17 50 17Q72 17 69 42L67 38Q66 31 60 29H40Q34 31 33 38Z', d:.6},
 zopf:{hinten:'M44 13A7 7 0 1 1 56 13L58 20H42Z', vorn:'M30 43Q28 17 50 16Q72 17 70 43L67 38Q63 29 50 27Q37 29 33 38Z'},
 vokuhila:{hinten:'M28 38Q26 60 30 80Q36 84 40 78H60Q64 84 70 80Q74 60 72 38Z', vorn:'M29 44Q26 15 50 13Q74 15 71 44L66 42Q67 32 60 30L55 33L50 29L45 33L40 30Q33 32 34 42Z'},
 lang:{hinten:'M28 38Q24 62 31 76H69Q76 62 72 38Z', vorn:'M29 50Q25 15 50 14Q75 15 71 50Q68 36 52 24Q33 36 29 50Z'},
 ecken:{vorn:'M30 44Q26 20 41 17Q50 14 59 17Q74 20 70 44L67 39Q67 28 60 24Q55 29 50 29Q45 29 40 24Q33 28 33 39Z'},
 kranz:{vorn:'M30 47Q27 34 33 30L34 41L33 47ZM70 47Q73 34 67 30L66 41L67 47Z'},
 glatze:{}};
const MUND = { // je Moral: Pfad, gefüllt = lachender Mund
 '-3':['M42 64Q50 58 58 64'],'-2':['M43 63Q50 59 57 63'],'-1':['M43 62Q50 60.5 57 62'],0:['M43 61.5H57'],1:['M42 60.5Q50 65 58 60.5'],2:['M40.5 59.5Q50 68 59.5 59.5'],3:['M40 59Q50 62 60 59Q58 69 50 69Q42 69 40 59Z',1]};
// Fester Zufall aus einem Text: liefert bei jedem Aufruf die nächste Zahl zwischen 0 und 1
function festerZufall(text){
  let h = 2166136261; for(const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h>>>15), 2246822507) + 0x6D2B79F5 | 0; let x = h ^ (h>>>13); x = Math.imul(x, 3266489909); return ((x ^ (x>>>16))>>>0)/4294967296; };
}
const ausWahl = (r, paare) => { let x = r()*paare.reduce((a,p)=>a+p[1],0); for(const p of paare){ x -= p[1]; if(x<0) return p[0]; } return paare[0][0]; };
function aussehen(p){
  const r = festerZufall(`${p.id}|${p.vorname}|${p.name}`), pool = (NATIONEN[p.nat]||NATIONEN.GER)[3];
  const ton = ausWahl(r, (HAUT_POOL[pool]||HAUT_POOL.de).map((g,i)=>[i,g])), nord = ['de','nl','da','pl','en'].includes(pool);
  const farbe = ton>=3 || pool==='ja' || pool==='ko' ? 'dunkel' : ausWahl(r, nord ? [['dunkel',22],['braun',45],['hell',33]] : [['dunkel',55],['braun',40],['hell',5]]);
  const kraus = ton>=4, alt = p.alter;
  const frisur = ausWahl(r, kraus ? [['stoppel',34],['afro',14],['undercut',16],['glatze',12],['locken',18],['zopf',6]]
    : [['kurz',24],['scheitel',22],['buerste',13],['undercut',14],['locken',ton===3?20:9],['stoppel',7],['zopf',4],['vokuhila',4],['lang',4],['glatze',2]]);
  const schwund = r(), bart = ausWahl(r, alt<20 ? [['',88],['stoppeln',12]] : [['',40],['stoppeln',27],['voll',17],['schnauzer',6],['kinn',10]]);
  const farben = HAARFARBE[farbe], ergraut = r();
  return {haut:HAUT[ton], haar: alt>=33 && ergraut<0.2+(alt-33)*0.12 ? '#8d8a84' : farben[Math.floor(r()*farben.length)],
    // Ab 29 weicht bei manchen der Haaransatz
    frisur: ['afro','stoppel','glatze'].includes(frisur) || alt<29 || schwund>0.18+(alt-29)*0.05 ? frisur : schwund<(alt-31)*0.02 ? 'kranz' : 'ecken',
    bart, kopf:Math.floor(r()*3), brauen:r(), nase:Math.floor(r()*3), abstand:9+r()*1.8, auge:['#3b2a1c','#3b2a1c','#4c6b7c','#56704a'][farbe==='dunkel' ? 0 : Math.floor(r()*4)], band:r()<0.05, sommer:ton<2 && r()<0.13, ohr:r()};
}
function portraet(p, klasse){
  const a = aussehen(p), [haut, schatten] = a.haut, v = vereinVon(S, p.verein), [rumpf, aermel] = v ? vereinsfarben(v).t : ['#888','#666'], f = FRISUR[a.frisur];
  const moral = begrenzt(Math.round(p.moral||0), -3, 3), [mund, lacht] = MUND[moral], li = 50-a.abstand, re = 50+a.abstand, dunkel = HAUT.findIndex(h=>h[0]===haut)>=4;
  const brDick = 1.8+a.brauen*1.5, neig = moral<=-2 ? 2.4 : moral===-1 ? 1 : moral>=2 ? -1.4 : -0.3; // zornig nach innen, froh nach außen
  const muede = p.frische<50, verletzt = p.verl>0, gesperrt = p.sperre>0, linie = dunkel ? '#2a1509' : '#7d3a2a', haar = a.haar;
  const auge = x => `<ellipse cx="${x}" cy="46" rx="4.1" ry="${moral===3?2.2:muede?2.1:2.9}" fill="#fff"/><circle cx="${x}" cy="46.2" r="2.1" fill="${a.auge}"/><path d="M${x-4.6} ${muede?45.2:44.6}Q${x} ${muede?43.2:41.6} ${x+4.6} ${muede?45.2:44.6}" fill="none" stroke="#1d120c" stroke-width="1.3"/>${muede?`<path d="M${x-3.6} 51Q${x} 53 ${x+3.6} 51" fill="none" stroke="${schatten}" stroke-width="1.4"/>`:''}`;
  const bart = {'':'', stoppeln:`<path d="M31.5 52Q34 70 50 73Q66 70 68.5 52Q66 56 59 56Q50 53 41 56Q34 56 31.5 52Z" fill="${haar}" opacity=".26"/>`,
    voll:`<path d="M31 47Q31 73 50 77Q69 73 69 47Q67 56 60 56.5Q50 53.5 40 56.5Q33 56 31 47Z" fill="${haar}"/>`,
    schnauzer:`<path d="M39 59.5Q42 54.5 50 55.5Q58 54.5 61 59.5Q55 58 50 58.4Q45 58 39 59.5Z" fill="${haar}"/>`,
    kinn:`<path d="M42 66Q50 64 58 66Q58 75 50 76Q42 75 42 66Z" fill="${haar}"/>`}[a.bart];
  return `<svg class="portraet ${klasse||''}" viewBox="0 0 100 100" aria-hidden="true">${f.hinten?`<path d="${f.hinten}" fill="${haar}"/>`:''}
    <path d="M41 64H59V84H41Z" fill="${schatten}"/><path d="M6 102Q8 84 32 80L41 76Q50 88 59 76L68 80Q92 84 94 102Z" fill="${rumpf}"/><path d="M6 102Q8 84 26 81L22 102ZM94 102Q92 84 74 81L78 102Z" fill="${aermel}"/><path d="M40 75.5Q50 90 60 75.5" fill="none" stroke="${aermel}" stroke-width="3.4"/>
    <ellipse cx="30.5" cy="48" rx="${3.2+a.ohr}" ry="5.4" fill="${schatten}"/><ellipse cx="69.5" cy="48" rx="${3.2+a.ohr}" ry="5.4" fill="${schatten}"/>
    <path d="${KOPFFORM[a.kopf]}" fill="${haut}"/>${bart}${a.sommer?`<g fill="${schatten}"><circle cx="38" cy="53" r=".9"/><circle cx="41.5" cy="54.5" r=".9"/><circle cx="58.5" cy="54.5" r=".9"/><circle cx="62" cy="53" r=".9"/><circle cx="60" cy="51.8" r=".8"/><circle cx="40" cy="51.8" r=".8"/></g>`:''}
    ${f.seiten?`<path d="${f.seiten}" fill="${haar}" opacity=".5"/>`:''}${f.vorn?`<path d="${f.vorn}" fill="${haar}" ${f.d?`opacity="${f.d}"`:''}/>`:''}${a.frisur==='glatze'||a.frisur==='kranz'?'<path d="M40 27Q46 23 53 24" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.6" stroke-linecap="round"/>':''}
    ${auge(li)}${auge(re)}<path d="M${li-5} ${39.5-neig}L${li+5} ${39.5+neig}M${re+5} ${39.5-neig}L${re-5} ${39.5+neig}" stroke="${a.frisur==='glatze'&&dunkel?'#17130f':haar}" stroke-width="${brDick.toFixed(1)}" stroke-linecap="round"/>
    <path d="${['M50 45Q47 53 47.5 54Q50 56 52.5 54','M51 45L47 54H52.5','M46 53.5Q50 57 54 53.5'][a.nase]}" fill="none" stroke="${schatten}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${mund}" fill="${lacht?'#fff':'none'}" stroke="${linie}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${p.alter>=31?`<path d="M42 35Q50 33.5 58 35M36 57Q37.5 60 37 62M64 57Q62.5 60 63 62" fill="none" stroke="${schatten}" stroke-width="1.2"/>`:''}
    ${a.band && !verletzt?`<path d="M30.5 36Q50 27 69.5 36L69 31Q50 22 31 31Z" fill="${aermel}" stroke="#0003"/>`:''}
    ${verletzt?'<path d="M30 37Q50 25 70 33V24Q50 14 31 27Z" fill="#fbfbf7" stroke="#c9cfca" stroke-width=".8"/><path d="M58 21H62V24H65V28H62V31H58V28H55V24H58Z" fill="#d0322a"/>':''}
    ${gesperrt?'<rect x="76" y="6" width="15" height="21" rx="2" fill="#d62f22" stroke="#fff" stroke-width="1.5" transform="rotate(12 83 16)"/>':''}</svg>`;
}

// ----- Stadion: Bauweise nach Plätzen, Farben nach Verein, gefüllte Sitze nach Auslastung, im Winter mit Schnee -----
function stadionbild(v, auslastung, monat){
  const [f1, f2] = vereinsfarben(v).f, nacht = istDunkel(), gr = v.plaetze>=65000 ? 3 : v.plaetze>=40000 ? 2 : v.plaetze>=25000 ? 1 : 0, r = festerZufall(v.kurz||v.name);
  const id = 'rang'+[...String(v.kurz||v.name)].map(c=>c.codePointAt(0)).join('-')+'-'+Math.round(auslastung*20), schnee = monat===11 || monat<=1;
  // Ein Muster mit 40 Sitzen wird über die Ränge gekachelt, so bleibt das Bild auch bei 80.000 Plätzen klein
  const sitze = Array.from({length:40},(_,i)=>[i,r()]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]), voll = Math.round(40*auslastung), kopf = ['#f0cda8','#8a5a3a','#e3b48c'];
  const muster = `<pattern id="${id}" width="40" height="20" patternUnits="userSpaceOnUse" patternTransform="scale(.8)"><rect width="40" height="20" fill="${nacht?'#2c3731':'#6b7a72'}"/>${sitze.map((s,i)=>{ const x = s%10*4, y = Math.floor(s/10)*5;
    return i<voll ? `<rect x="${x+.5}" y="${y+2}" width="3" height="3" fill="${i%7===3?'#2f3a46':i%4===1?f2:f1}"/><circle cx="${x+2}" cy="${y+1.4}" r="1.1" fill="${kopf[i%3]}"/>` : `<rect x="${x+.7}" y="${y+2.4}" width="2.6" height="2" fill="${nacht?'#435049':'#87958d'}"/>`; }).join('')}</pattern>`;
  // Innerhalb einer Bauweise wächst die Tribüne mit jedem Ausbau ein Stück in die Höhe
  const [ab, bis] = [[12000,25000],[25000,40000],[40000,65000],[65000,90000]][gr], hoch = [86,70,48,34][gr] - Math.round([10,12,8,3][gr]*begrenzt((v.plaetze-ab)/(bis-ab),0,1)), dach = nacht?'#1b2a22':'#4c5d54', licht = nacht?'#fff3c0':'#e9f1ec', b = `url(#${id})`;
  const rang = gr>=2 ? `<path d="M52 ${hoch}H348L338 ${hoch+24}H62Z" fill="${b}"/><path d="M60 ${hoch+24}H340V${hoch+30}H60Z" fill="${f1}"/><path d="M62 ${hoch+30}H338L322 112H78Z" fill="${b}"/>` : `<path d="M${gr?56:92} ${hoch}H${gr?344:308}L${gr?324:300} 112H${gr?76:100}Z" fill="${b}"/>`;
  // Das Bild reicht links und rechts über den Ausschnitt hinaus und füllt so auch breite Bildschirme
  const beide = d => `<path d="${d}" /><path d="${d}" transform="matrix(-1 0 0 1 400 0)"/>`, wiese = nacht?'#1d4a30':'#4f8f5f', wand = nacht?'#121d17':'#35443c';
  const seiten = gr ? `<path d="M44 ${hoch-2}H356L330 113H70Z" fill="${wand}"/><g fill="${b}">${beide(`M46 ${hoch+2}L0 ${hoch-12}L-240 ${hoch-34}V150H-65L72 112Z`)}</g>` : `<g fill="${wiese}">${beide('M-240 92Q-120 100 0 97T100 106V113H72L-65 150H-240Z')}</g>`;
  const dachform = gr ? `<g fill="${dach}">${beide(`M201 ${hoch-13}H52L0 ${hoch-30}L-240 ${hoch-54}V${hoch-37}L0 ${hoch-17}L54 ${hoch-1}H201Z`)}</g>${schnee?`<g fill="#fff">${beide(`M201 ${hoch-17}H52L0 ${hoch-34}L-240 ${hoch-58}V${hoch-52}L0 ${hoch-28}L52 ${hoch-11}Q80 ${hoch-8} 110 ${hoch-11}T170 ${hoch-11}H201Z`)}</g>`:''}` : `<path d="M88 ${hoch-9}H312V${hoch-3}H88Z" fill="${dach}"/><path d="M104 ${hoch-3}V112M296 ${hoch-3}V112" stroke="${dach}" stroke-width="2"/>${schnee?`<path d="M88 ${hoch-12}H312V${hoch-8}H88Z" fill="#fff"/>`:''}`;
  const mast = (x,y) => `<path d="M${x} ${y}V${gr?hoch-14:112}" stroke="${dach}" stroke-width="2.5"/><rect x="${x-9}" y="${y-7}" width="18" height="10" rx="1.5" fill="${dach}"/><path d="M${x-6} ${y-4}H${x+6}M${x-6} ${y}H${x+6}" stroke="${licht}" stroke-width="2.4" stroke-dasharray="2.5 1.7"/>`;
  const masten = gr===3 ? '' : gr===2 ? mast(60,14)+mast(340,14) : mast(gr?64:76,22)+mast(gr?336:324,22);
  const bogen = gr===3 ? `<path d="M40 20Q200 -22 360 20" fill="none" stroke="${f1}" stroke-width="4"/><path d="M80 11V20M130 3V20M200 -1V20M270 3V20M320 11V20" stroke="${dach}" stroke-width="1.5"/>` : '';
  // Kleine Plätze: Baum neben der Tribüne, darin jemand, der sich das Eintrittsgeld spart
  const baum = gr===0 ? `<path d="M40 104V74" stroke="#5d4127" stroke-width="5"/><circle cx="40" cy="62" r="19" fill="${nacht?'#1f5a36':'#3f8a50'}"/><circle cx="27" cy="70" r="11" fill="${nacht?'#1f5a36':'#3f8a50'}"/><circle cx="55" cy="66" r="5" fill="#f0cda8"/><path d="M50 71H60V82H50Z" fill="${f1}"/><path d="M50 65Q55 57 60 65Z" fill="${f2}" stroke="#0003" stroke-width=".6"/><path d="M56 66H63" stroke="#222" stroke-width="2.4"/>` : '';
  // Ausbau: Fensterband der Logen, Lichterkette am Dach, Kran über der Baustelle
  const st = v.stadion, logen = st && st.stufe.logen ? `<path d="M${gr>=2?64:gr?74:100} ${hoch+(gr>=2?27:5)}H${gr>=2?336:gr?326:300}" stroke="#101c24" stroke-width="6"/><path d="M${gr>=2?66:gr?76:102} ${hoch+(gr>=2?27:5)}H${gr>=2?334:gr?324:298}" stroke="#ffe39a" stroke-width="3.6" stroke-dasharray="${[0,5,8,11][st.stufe.logen]} 4"/>` : '';
  const lichter = st && st.stufe.dach ? `<path d="M${gr?54:90} ${hoch-(gr?1:3)}H${gr?346:310}" stroke="${licht}" stroke-width="${1+st.stufe.dach*.5}" stroke-dasharray="3 5"/>` : '';
  const kran = st && st.bau.length ? `<g stroke="#e0a21c" fill="none"><path d="M284 112V6" stroke-width="4"/><path d="M212 8H318M284 -4L226 8M284 -4L314 8M284 6V-4" stroke-width="2"/><path d="M232 8V${hoch-20}" stroke="#444" stroke-width="1"/></g><rect x="306" y="8" width="12" height="8" fill="#6b7a72"/><rect x="224" y="${hoch-20}" width="16" height="6" fill="#b9b4a8"/><rect x="278" y="10" width="12" height="9" fill="#e0a21c"/>` : '';
  const maulwurf = r()<0.5 ? 118+r()*40 : 240+r()*50;
  return `<svg class="stadion" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Stadion von ${esc(v.name)}, ${v.plaetze.toLocaleString('de-DE')} Plätze"><defs>${muster}</defs>
    <rect x="-240" y="-60" width="880" height="210" fill="${nacht?'#0d2230':schnee?'#c3d3da':'#a9d3e6'}"/>${nacht?'<g fill="#fff" opacity=".7"><circle cx="118" cy="9" r="1"/><circle cx="180" cy="17" r="1"/><circle cx="246" cy="7" r="1"/><circle cx="290" cy="18" r="1"/></g>':'<g fill="#fff" opacity=".75"><ellipse cx="120" cy="14" rx="22" ry="5"/><ellipse cx="134" cy="10" rx="14" ry="6"/><ellipse cx="270" cy="19" rx="20" ry="4.5"/></g>'}
    ${bogen}${masten}${seiten}${rang}${dachform}${logen}${lichter}${kran}${baum}
    <path d="M78 112H322L465 150H-65Z" fill="#23884f"/><path d="M127 112H175L150 150H70ZM224 112H273L330 150H250Z" fill="#1d7f49"/><path d="M78 109H322V113H78Z" fill="${f2}"/><path d="M78 109H322V113H78Z" fill="none" stroke="#0003" stroke-width=".6"/>
    <path d="M60 124H340M200 116V150M172 124Q172 141 200 141Q228 141 228 124" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/>${schnee?'<path d="M-40 143Q20 129 58 144L64 150H-65ZM440 143Q380 129 342 144L336 150H465Z" fill="#fff"/>':''}
    <path d="M${maulwurf-9} 143Q${maulwurf} 131 ${maulwurf+9} 143Z" fill="#5a3c22"/><path d="M${maulwurf-3.6} 136Q${maulwurf} 127 ${maulwurf+3.6} 136Z" fill="#2b2523"/><circle cx="${maulwurf}" cy="131.6" r="1.1" fill="#f0a0a0"/>
    ${auslastung<0.5?`<g stroke="#5b6660" stroke-width="1.2" fill="none"><path d="M196 104L204 95"/></g><circle cx="193" cy="97" r="2.4" fill="#f0cda8"/><path d="M190 100H196V108H190Z" fill="#e8903a"/>`:''}</svg>`;
}
// Ein Satz zur Kulisse, gleiches Spiel gibt immer den gleichen Satz
function kulisseText(sp){
  const v = vereinVon(S, sp.h), a = sp.z/platzBeim(sp, v), k = a>=0.99 ? 0 : a>=0.8 ? 1 : a>=0.55 ? 2 : 3;
  return KULISSE[k][(sp.t*7+v.plaetze/1000|0)%KULISSE[k].length];
}

// ----- Kurze Szenen bei Toren und Karten: Einblendung am unteren Rand, läuft einmal ab und verschwindet -----
let szenenAn = (()=>{ try{ return localStorage.getItem('fm_szenen')!=='aus'; }catch(e){ return true; } })(), szenenUhr = null;
function szenenSetzen(an){ szenenAn = an; try{ localStorage.setItem('fm_szenen', an ? 'an' : 'aus'); }catch(e){} if(!an) szeneWeg(); }
function szeneWeg(){ clearTimeout(szenenUhr); const e = $('szene'); if(e) e.remove(); document.body.classList.remove('mitszene'); }
function trainerBild(v, art){
  const [f1, f2] = vereinsfarben(v).f, hand = (x, s) => `<path d="M${x-7*s} 104L${x-1*s} 60" stroke="#22303a" stroke-width="13" stroke-linecap="round"/><path d="M${x-2*s} 66L${x-1*s} 60" stroke="#fff" stroke-width="12"/><path d="M${x-7} 56V44Q${x-7} 41 ${x-5} 41T${x-3} 44V38Q${x-3} 35 ${x-1} 35T${x+1} 38V37Q${x+1} 34 ${x+3} 34T${x+5} 38V43Q${x+8} 41 ${x+8} 45V55Q${x+5} 62 ${x} 62Q${x-6} 62 ${x-7} 56Z" fill="#eabf9b" stroke="#b98863" stroke-width="1"/>`;
  const froh = art==='jubel';
  return `<svg viewBox="0 0 120 100" aria-hidden="true"><g class="${froh?'s-huepf':'s-sack'}">
    ${froh?`<g class="s-arm-l"><path d="M40 84L20 46" stroke="#22303a" stroke-width="13" stroke-linecap="round"/><circle cx="16" cy="36" r="8" fill="#eabf9b"/></g><g class="s-arm-r"><path d="M80 84L100 46" stroke="#22303a" stroke-width="13" stroke-linecap="round"/><circle cx="104" cy="36" r="8" fill="#eabf9b"/></g>`:''}
    <path d="M22 116Q24 80 46 76H74Q96 80 98 116Z" fill="#22303a"/><path d="M52 74L60 96L68 74Z" fill="#fff"/><path d="M52 62H68V78Q60 84 52 78Z" fill="#cd9a75"/>
    <path d="M44 74Q60 90 76 74L79 81Q60 98 41 81Z" fill="${f1}"/><path d="M50 80L55 85L52 91L46 86ZM65 85L70 80L74 86L68 91Z" fill="${f2}"/><path d="M66 86L76 84L78 108H68Z" fill="${f1}"/><path d="M67 94L77 93V99L68 100Z" fill="${f2}"/>
    <ellipse cx="41" cy="48" rx="4" ry="6" fill="#cd9a75"/><ellipse cx="79" cy="48" rx="4" ry="6" fill="#cd9a75"/><path d="M41 42Q41 22 60 22Q79 22 79 42V52Q77 70 60 73Q43 70 41 52Z" fill="#eabf9b"/>
    <path d="M40 46Q36 22 52 19Q70 14 79 27Q83 35 80 46L77 38Q72 30 62 31Q48 32 43 38Z" fill="#8d8a84"/><path d="M48 60Q54 55 60 56.5Q66 55 72 60Q66 59 60 60Q54 59 48 60Z" fill="#8d8a84"/>
    <ellipse cx="52" cy="47" rx="4" ry="${froh?2:3.4}" fill="#fff"/><ellipse cx="68" cy="47" rx="4" ry="${froh?2:3.4}" fill="#fff"/><circle cx="52" cy="47" r="2" fill="#33251a"/><circle cx="68" cy="47" r="2" fill="#33251a"/>
    <path d="${froh?'M47 40Q52 36 57 40M63 40Q68 36 73 40':'M47 38L57 41M73 38L63 41'}" stroke="#6f6c66" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="${froh?'M51 62Q60 65 69 62Q67 71 60 71Q53 71 51 62Z':'M54 67Q60 63 66 67'}" fill="${froh?'#fff':'none'}" stroke="#7d3a2a" stroke-width="1.8" stroke-linecap="round"/>
    ${froh?'':`<g class="s-hand-l">${hand(50,1)}</g><g class="s-hand-r">${hand(70,-1)}</g>`}</g></svg>`;
}
function schiriBild(art){
  const farbe = art==='gelb' ? '#f2c21a' : '#d62f22';
  return `<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M20 116Q22 80 44 76H72Q94 80 96 116Z" fill="#1c1f22"/><path d="M48 75L58 88L68 75L64 71H52Z" fill="#fff"/><path d="M68 92H84V106H68Z" fill="#1c1f22" stroke="#4a5157" stroke-width="1.4"/><path d="M50 62H66V76Q58 82 50 76Z" fill="#b07c53"/>
    <ellipse cx="39" cy="48" rx="4" ry="6" fill="#b07c53"/><ellipse cx="77" cy="48" rx="4" ry="6" fill="#b07c53"/><path d="M39 42Q39 22 58 22Q77 22 77 42V54Q74 68 65 73H51Q42 68 39 54Z" fill="#d19c70"/><path d="M38 44Q36 18 58 17Q80 18 78 44L75 36Q58 26 41 36Z" fill="#17130f"/>
    <ellipse cx="50" cy="47" rx="4" ry="2.4" fill="#fff"/><ellipse cx="66" cy="47" rx="4" ry="2.4" fill="#fff"/><circle class="s-blick" cx="51" cy="47" r="1.9" fill="#1d120c"/><circle class="s-blick" cx="67" cy="47" r="1.9" fill="#1d120c"/>
    <path d="M45 41H55" stroke="#17130f" stroke-width="2.8" stroke-linecap="round"/><path class="s-braue" d="M61 41L71 40" stroke="#17130f" stroke-width="2.8" stroke-linecap="round"/><path d="M57 50L54.5 56H59" stroke="#b07c53" stroke-width="2" fill="none"/><path d="M50 63Q59 66 66 61" stroke="#7d3a2a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g class="s-karte ${art==='gelb'?'':'s-rot'}"><path d="M100 112L98 48" stroke="#1c1f22" stroke-width="14" stroke-linecap="round"/><path d="M98 50V42" stroke="#fff" stroke-width="13"/>${art==='gelbrot'?'<rect x="80" y="4" width="17" height="25" rx="2" fill="#f2c21a" stroke="#0003" transform="rotate(-14 88 16)"/>':''}<rect x="90" y="2" width="17" height="25" rx="2" fill="${farbe}" stroke="#0003"/><circle cx="98" cy="33" r="8.5" fill="#d19c70"/></g></svg>`;
}
// Neue Meldungen der Minute ab Tickerplatz „vor“: höchstens eine Szene, Tore gehen vor Karten
function szeneZeigen(vor){
  if(!szenenAn || !S.live) return;
  const neu = S.live.L.ticker.slice(vor), sp = liveSpiel(S), rang = e => e[1]==='tor' || e[1]==='elfer' ? 3 : e[1]==='aberkannt' ? 2 : e[1]==='karte' ? (e[4]==='g' ? 0.5 : 2.5) : 0;
  const e = neu.filter(rang).sort((a,b)=>rang(b)-rang(a))[0]; if(!e) return;
  const v = vereinVon(S, e[2] ? sp.g : sp.h), wir = v.id===S.eigen, ich = vereinVon(S, S.eigen), p = spielerMap(S)[e[3]], drin = e[1]==='tor' || (e[1]==='elfer' && e[4]);
  let bild, art, titel;
  if(e[1]==='karte'){ art = e[4]==='g' ? 'gelb' : 'rot'; bild = schiriBild(e[4]==='gr' ? 'gelbrot' : art); titel = `${{g:'Gelb',gr:'Gelb-Rot'}[e[4]]||'Rot'} für ${pname(p)}`; }
  else { art = drin ? (wir?'jubel':'entsetzen') : e[1]==='elfer' ? (wir?'elferweg':'elferhalten') : wir ? 'aberkannt' : 'glueck';
    bild = trainerBild(ich, ['jubel','elferhalten','glueck'].includes(art) ? 'jubel' : 'entsetzen');
    titel = drin ? `Tor für ${esc(kurzname(v, S.vereine))}, ${e[5]}:${e[6]}` : e[1]==='elfer' ? 'Elfmeter verschossen' : 'Das Tor zählt nicht'; }
  const texte = SZENENTEXT[art], text = esc(texte[Math.floor(Math.random()*texte.length)]).replace('{P}', pname(p));
  szeneWeg();
  const d = document.createElement('div'); d.id = 'szene'; d.className = art==='gelb' || art==='rot' ? art : wir===(art!=='elferweg' && art!=='aberkannt') ? 'gut' : 'schlecht';
  d.innerHTML = `<div class="s-bild">${bild}</div><div><b>${titel}</b><span>${text}</span></div>${p && e[1]!=='aberkannt' ? portraet(p) : ''}`;
  document.body.appendChild(d); document.body.classList.add('mitszene');
  szenenUhr = setTimeout(szeneWeg, 3800);
}
