// ================= Optik: Vereinswappen, Trikots und Symbole als SVG =================
// Farben je Verein (Kürzel): f = Wappenfarben, form = Umriss, m = Muster, z = Zeichen [Name, Farbe], t = Trikot [Rumpf, Ärmel, Zahl]
const VEREINSFARBEN = {
 MÜN:{f:['#c8202f','#fff'], form:'rund', m:'schraeg', t:['#c8202f','#fff','#fff']},
 DOR:{f:['#f7d117','#17181a'], form:'schild', m:'quer', t:['#f7d117','#17181a','#17181a']},
 LEV:{f:['#d4202c','#17181a'], form:'schild', m:'halb', t:['#17181a','#d4202c','#fff']},
 LEI:{f:['#fff','#d3203b'], form:'sechs', m:'winkel', t:['#fff','#d3203b','#b3182f']},
 FRA:{f:['#1b1c1f','#fff'], form:'rund', m:'glatt', z:['schwinge','#fff'], t:['#1b1c1f','#c9ced1','#fff']},
 STU:{f:['#fff','#d4242b'], form:'schild', m:'viertel', t:['#fff','#d4242b','#b01c22']},
 FRE:{f:['#a51d25','#fff'], form:'schild', m:'fuss', z:['tanne','#fff'], t:['#a51d25','#17181a','#fff']},
 BRE:{f:['#1d9053','#fff'], form:'schild', m:'laengs', t:['#fff','#1d9053','#12693b']},
 WOB:{f:['#78b83a','#163a63'], form:'sechs', m:'halb', t:['#78b83a','#163a63','#10294a']},
 MGL:{f:['#17181a','#fff'], form:'rund', m:'laengs', t:['#fff','#17181a','#17181a']},
 HAM:{f:['#1c5aa6','#fff'], form:'schild', m:'glatt', z:['welle','#fff'], t:['#1c5aa6','#fff','#fff']},
 SIN:{f:['#2b6fc2','#fff'], form:'rund', m:'winkel', t:['#2b6fc2','#fff','#fff']},
 MAI:{f:['#d11f36','#fff'], form:'sechs', m:'schraeg', t:['#d11f36','#fff','#fff']},
 KÖL:{f:['#fff','#d8232a'], form:'schild', m:'fuss', z:['tuerme','#d8232a'], t:['#fff','#d8232a','#b01c22']},
 BER:{f:['#c4161c','#f5c92c'], form:'rund', m:'glatt', z:['welle','#f5c92c'], t:['#c4161c','#f5c92c','#fff']},
 AUG:{f:['#fff','#2f7d4f'], form:'sechs', m:'quer', t:['#fff','#ba3733','#2a6b45']},
 HAF:{f:['#5a3a26','#fff'], form:'rund', m:'glatt', z:['anker','#fff'], t:['#5a3a26','#fff','#fff']},
 HDH:{f:['#1d3f77','#d9232e'], form:'schild', m:'viertel', t:['#1d3f77','#d9232e','#fff']}};
const WAPPENFORM = {schild:'M4 4H44V25C44 35 34 41 24 46C14 41 4 35 4 25Z', rund:'M24 3A21 21 0 1 1 24 45A21 21 0 1 1 24 3Z', sechs:'M24 2L43 12V36L24 46L5 36V12Z'};
const WAPPENMUSTER = {glatt:'', halb:'M24 0H48V48H24Z', laengs:'M10 0H17V48H10ZM24 0H31V48H24ZM38 0H45V48H38Z', quer:'M0 10H48V18H0ZM0 26H48V34H0Z',
 schraeg:'M0 32L32 0H48V4L4 48H0Z', winkel:'M0 34L24 14L48 34V46L24 26L0 46Z', viertel:'M24 0H48V24H24ZM0 24H24V48H0Z', fuss:'M0 37H48V48H0Z'};
const WAPPENZEICHEN = {
 schwinge:'M24 34L6 15Q16 17 24 25Q32 17 42 15Z', tanne:'M24 7L33 19H29L36 30H12L19 19H15Z',
 welle:'M4 18Q9 12 14 18T24 18T34 18T44 18V23Q39 29 34 23T24 23T14 23T4 23ZM4 30Q9 24 14 30T24 30T34 30T44 30V34Q39 40 34 34T24 34T14 34T4 34Z',
 tuerme:'M12 34V20L17 8L22 20V25H26V20L31 8L36 20V34Z',
 anker:'M22 15A4.5 4.5 0 1 1 26 15V18H32V22H26V35Q32 34 34 28L31 29L36 22L40 30L37 29Q35 40 24 41Q13 40 11 29L8 30L12 22L17 29L14 28Q16 34 22 35V22H16V18H22Z'};
// Vereine aus einem Datensatz bringen ihre Farben mit (dsFarben), alle ohne Eintrag bekommen feste Farben aus ihrem Kürzel
function vereinsfarben(v){
  if(v.nat){ const [a,b] = (NMFARBE[v.nat]||'1c5aa6 ffffff').split(' ').map(x=>'#'+x); return {f:[a,b], form:'schild', m:'quer', t:[a,b,parseInt(a.slice(1,3),16)>200 && parseInt(a.slice(3,5),16)>170 ? '#17181a' : '#fff']}; } // Nationalmannschaft
  if(VEREINSFARBEN[v.kurz] && !dsAktiv) return VEREINSFARBEN[v.kurz];
  const h = [...String(v.kurz||v.name)].reduce((a,c)=>(a*31+c.codePointAt(0))%9973, 7);
  const e = dsFarben[v.kurz]; if(e){ const [a,b] = ['#'+e[0], '#'+e[1]], hell = [1,3,5].reduce((x,i)=>x+parseInt(a.slice(i,i+2),16)*[.3,.59,.11][(i-1)/2],0)>150;
    return {f:[a,b], form:['schild','rund','sechs'][h%3], m:WAPPENMUSTER[e[2]]!==undefined ? e[2] : ['fuss','halb','quer','schraeg','winkel','viertel'][(h>>3)%6], t:[a, b, hell ? '#17181a' : '#fff']}; }
  const f = [['#c8202f','#fff'],['#1c5aa6','#fff'],['#17181a','#fff'],['#f7d117','#17181a'],['#1d9053','#fff'],['#163a63','#f5c92c'],['#7a1f3d','#fff'],['#2b6fc2','#17181a']][h%8];
  return {f, form:['schild','rund','sechs'][h%3], m:['halb','laengs','quer','schraeg','winkel','viertel'][(h>>3)%6], t:[f[0],f[1],f[1]]};
}
// Jedes Wappen liegt einmal im Dokument und wird überall nur verwiesen, das hält lange Tabellen leicht
// Im selben Lager liegen die Verläufe für Licht und Schatten auf Wappen, Trikots und Porträts (gl-…)
let wappenLager = null;
const verlaufDef = (id, lage, stufen) => `<linearGradient id="${id}" ${lage}>${stufen.map(([o,f,a])=>`<stop offset="${o}" stop-color="${f}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
function lagerAnlegen(){
  if(!wappenLager){ wappenLager = document.createElementNS('http://www.w3.org/2000/svg','svg');
    wappenLager.setAttribute('style','position:absolute;width:0;height:0;overflow:hidden'); wappenLager.setAttribute('aria-hidden','true');
    wappenLager.innerHTML = Object.keys(WAPPENFORM).map(k=>`<clipPath id="wform-${k}"><path d="${WAPPENFORM[k]}"/></clipPath>`).join('')
      + verlaufDef('gl-wappen','x1="0" y1="0" x2=".7" y2="1"',[[0,'#fff',.42],[.42,'#fff',.06],[.5,'#000',0],[1,'#000',.34]])
      + verlaufDef('gl-stoff','x1="0" y1="0" x2="1" y2=".25"',[[0,'#fff',.2],[.4,'#fff',0],[.62,'#000',.03],[1,'#000',.3]])
      + verlaufDef('gl-haut','x1="0" y1="0" x2="1" y2=".3"',[[0,'#fff',.2],[.4,'#fff',0],[.6,'#3a1206',0],[1,'#3a1206',.34]])
      + verlaufDef('gl-haar','x1=".2" y1="0" x2=".7" y2="1"',[[0,'#fff',.34],[.35,'#fff',.05],[1,'#000',.38]])
      + verlaufDef('gl-grund','x1="0" y1="0" x2="0" y2="1"',[[0,'#0a2418',.52],[.55,'#0a2418',.2],[1,'#0a2418',.72]]);
    document.body.appendChild(wappenLager); }
}
function wappen(v, klasse){
  lagerAnlegen();
  const id = (v.nat ? 'wappen-nat-' : 'wappen-')+[...String(v.kurz||v.name)].map(c=>c.codePointAt(0)).join('-');
  if(!document.getElementById(id)){ const s = document.createElementNS('http://www.w3.org/2000/svg','symbol');
    s.setAttribute('id', id); s.setAttribute('viewBox','0 0 48 48');
    s.dataset.kurz = v.kurz||v.name; s.innerHTML = wappenInhalt(v); wappenLager.appendChild(s); }
  return `<svg class="wappen ${klasse||''}" viewBox="0 0 48 48" aria-hidden="true"><use href="#${id}"/></svg>`;
}
// Das Bild aus dem Datensatz, wenn es eines gibt, sonst das gezeichnete Wappen
function wappenInhalt(v){
  const bild = dsBild(v.kurz); if(bild) return `<image href="${bild}" width="48" height="48"/>`;
  const w = vereinsfarben(v);
  return `<g clip-path="url(#wform-${w.form})"><rect width="48" height="48" fill="${w.f[0]}"/><path d="${WAPPENMUSTER[w.m]}" fill="${w.f[1]}"/>${w.z?`<path d="${WAPPENZEICHEN[w.z[0]]}" fill="${w.z[1]}"/>`:''}<rect width="48" height="48" fill="url(#gl-wappen)"/></g>
      <path d="${WAPPENFORM[w.form]}" fill="none" stroke="#fff" stroke-width="4"/><path d="${WAPPENFORM[w.form]}" fill="none" stroke="#1a2a21" stroke-width="1.6"/>`;
}
function trikot(v, zahl){
  const [r,a,z] = vereinsfarben(v).t; lagerAnlegen();
  return `<svg class="trikot" viewBox="-1 0 42 37" aria-hidden="true"><path d="M13 2L3 7L0 16L8 18V35H32V18L40 16L37 7L27 2Q20 7 13 2Z" fill="${r}"/><path d="M13 2L3 7L0 16L8 18V11ZM27 2L37 7L40 16L32 18V11Z" fill="${a}"/><path d="M13 2L3 7L0 16L8 18V35H32V18L40 16L37 7L27 2Q20 7 13 2Z" fill="url(#gl-stoff)"/><path d="M13 2Q20 9.6 27 2" fill="none" stroke="${a}" stroke-width="2.6"/><path d="M8 18L9.6 12.5M32 18L30.4 12.5M11 34Q13.5 30 12 25M29 34Q26.5 31 28 27" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"/><path d="M13 2L3 7L0 16L8 18V35H32V18L40 16L37 7L27 2Q20 7 13 2Z" fill="none" stroke="#0b2417" stroke-width="1.2" stroke-linejoin="round"/><text x="20" y="26.5" text-anchor="middle" fill="${z}">${zahl}</text></svg>`;
}
const SYMBOL = {
 buero:'M4 11L12 4L20 11V20H14V14H10V20H4Z', elf:'M4 3H20V21H4ZM4 12H20M9 3V6H15V3M9 21V18H15V21M14.5 12A2.5 2.5 0 1 1 9.5 12A2.5 2.5 0 1 1 14.5 12',
 training:'M10 2H14M12 2V6M20 13.5A8 8 0 1 1 4 13.5A8 8 0 1 1 20 13.5M12 13.5L15 10', kader:'M8 4L3 7L4.5 11.5L7 11V20H17V11L19.5 11.5L21 7L16 4Q12 7.5 8 4Z',
 markt:'M4 8H19M15 4L19 8L15 12M20 16H5M9 12L5 16L9 20', tabelle:'M4 20V13H9V20M9 20V5H15V20M15 20V10H20V20M3 20H21',
 geld:'M3 6H21V18H3ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M6 9V9.01M18 15V15.01', plan:'M4 5H20V20H4ZM4 10H20M8 3V7M16 3V7M8 14H8.01M12 14H12.01M16 14H16.01',
 jugend:'M12 21V10M12 13Q12 5 4 5Q4 13 12 13M12 16Q12 9 20 9Q20 16 12 16M7 21H17', stab:'M9 4H15V7H9ZM9 5H5V21H19V5H15M9 12H15M9 16H13', fans:'M4 10V14H7L15 19V5L7 10ZM18 9Q20 12 18 15M8 14L9.5 20H12L11 16.5',
 stadion:'M3 10Q12 4 21 10V18Q12 22 3 18ZM3 10Q12 15 21 10M8 12.5V20M16 12.5V20M7 7.5V3L10 4.2L7 5.4',
 post:'M3 6H21V18H3ZM3 7L12 13L21 7', vertrag:'M6 3H15L19 7V21H6ZM9 9H15M9 13H15M9 17H12', bericht:'M4 20V14M10 20V9M16 20V12M3 7L9 3L14 7L21 3',
 zahnrad:'M10.2 5.2L10.5 2.3L13.5 2.3L13.8 5.2L15.5 5.9L17.8 4.1L19.9 6.2L18.1 8.5L18.8 10.2L21.7 10.5L21.7 13.5L18.8 13.8L18.1 15.5L19.9 17.8L17.8 19.9L15.5 18.1L13.8 18.8L13.5 21.7L10.5 21.7L10.2 18.8L8.5 18.1L6.2 19.9L4.1 17.8L5.9 15.5L5.2 13.8L2.3 13.5L2.3 10.5L5.2 10.2L5.9 8.5L4.1 6.2L6.2 4.1L8.5 5.9ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
 optionen:'M4 7H13M17 7H20M15 5V9M4 17H7M11 17H20M9 15V19', mond:'M20 14A8.5 8.5 0 1 1 10 4A7 7 0 0 0 20 14Z', sonne:'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M5 19L6.5 17.5M17.5 6.5L19 5',
 zeitung:'M3 5H17V19H5A2 2 0 0 1 3 17ZM17 9H21V17A2 2 0 0 1 19 19H17M6 8.5H14M6 12H9.5V15.5H6ZM12 12H14M12 15.5H14', blitz:'M13 2L5 13.5H11L10 22L19 9.5H13Z',
 vorstand:'M3 8H21V20H3ZM9 8V5H15V8M3 13H21M12 12V15', sofa:'M5 11V8A2 2 0 0 1 7 6H17A2 2 0 0 1 19 8V11M3 12.5A2 2 0 0 1 7 12.5V14H17V12.5A2 2 0 0 1 21 12.5V18H3ZM6 18V20M18 18V20', tasse:'M5 9H16V15A4 4 0 0 1 12 19H9A4 4 0 0 1 5 15ZM16 10H17.5A2.5 2.5 0 0 1 17.5 15H16M8.5 6V3M12.5 6V3',
 radio:'M4 9H20V20H4ZM7 9L17 4M16 14.5A2.5 2.5 0 1 1 11 14.5A2.5 2.5 0 1 1 16 14.5M7 13V16',
 schale:'M12 3L14.7 8.8L21 9.5L16.3 13.8L17.6 20L12 16.8L6.4 20L7.7 13.8L3 9.5L9.3 8.8Z',
 pokal:'M8 4H16V10A4 4 0 0 1 8 10ZM8 5H4Q4 10 8 10M16 5H20Q20 10 16 10M12 14V18M8 20H16M9 18H15',
 statistik:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21M7 12V10M10 12V7M13 12V9',
 trainer:'M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8M4 20Q4 14 12 14T20 20', leute:'M12 8A3 3 0 1 1 6 8A3 3 0 1 1 12 8M3 19Q3 13 9 13T15 19M15 5.5A3 3 0 0 1 15 10.5M17 13.5Q21 14.5 21 19', ball:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 8L15.8 10.8L14.3 15.2H9.7L8.2 10.8ZM12 8V3M15.8 10.8L20.5 9.3M14.3 15.2L17.2 19M9.7 15.2L6.8 19M8.2 10.8L3.5 9.3',
 uhr:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L15.5 14', wechsel:'M7 20V5M3 9L7 5L11 9M17 4V19M13 15L17 19L21 15', verletzt:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z', taktik:'M4 4L9 9M9 4L4 9M18.5 17.5A2.5 2.5 0 1 1 13.5 17.5A2.5 2.5 0 1 1 18.5 17.5M8 13Q8 18 12 17.5M12 6H19M16 3L19 6L16 9'};
const symbol = k => `<svg class="sym" viewBox="0 0 24 24" aria-hidden="true"><path d="${SYMBOL[k]}"/></svg>`;
// Zeichen vor einer Tickermeldung
function tickerZeichen(e){
  const t = e[1];
  if(t==='tor' || ((t==='elfer' || t==='elfmeter') && e[4])) return symbol('ball');
  if(t==='karte') return `<i class="tkarte ${e[4]==='g'?'g':e[4]==='gr'?'gr':'r'}"></i>`;
  if(t==='wechsel') return symbol('wechsel');
  if(t==='verl') return symbol('verletzt');
  if(t==='radio') return symbol('radio');
  if(t==='taktik' || t==='formation' || t==='tk') return symbol('taktik');
  return '';
}
// Ortsname für schmale Bildschirme; teilen sich zwei Vereine die Stadt, bleibt der Zusatz stehen
function kurzname(v, alle){
  if(S.ds) return dsKurzname(v.name);
  if(v.land){ const L = ligaVon(S, v.id), w = v.name.split(' '), n = /^(La|Las|Le|San)$/.test(w.at(-2)) ? -2 : -1, ort = w.slice(n).join(' '); // im Ausland steht der Ort hinten, teilen ihn sich zwei Vereine, der ganze Name
    return L && L.klubs.concat(L.warte).some(x=>x.id!==v.id && x.name.endsWith(' '+ort)) ? v.name : ort; }
  const w = v.name.split(' '), letzt = w[w.length-1];
  if(letzt.length<4 || /\d/.test(letzt)) return v.name;
  return alle.some(x=>x!==v && x.name.split(' ').pop()===letzt) ? w.slice(-2).join(' ') : letzt;
}
