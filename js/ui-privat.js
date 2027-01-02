// ================= Zuhause, im Büro hinter dem Kopf neben dem Zahnrad: das Wohnzimmer des Trainers, seine Abende und Entscheidungen =================
// Das Zimmer (zimmerBild) füllt sich mit dem, was in js/privat.js passiert. Jedes Ding trägt data-ding, Antippen erzählt seine Geschichte.
let zimmerDing = null;
const heimFall = () => S && S.privat && S.privat.fall && HEIMFALL[S.privat.fall.k] || null;
const ABENDWAHL = {ruhe:['Ruhe','Sofa, Eisenbahn, Topfpflanze'], leute:['Gesellschaft','Schach, Kochen, Kneipe'], kopf:['Kopf frei','Töpfern, Ukulele, frische Luft']};

function zimmerBild(){
  const x = privatVon(S), t = k => x.teil[k]||0, da = k => x.ding[k], [f1, f2] = vereinsfarben(vereinVon(S,S.eigen)).f, monat = monatVon(S.spieltag), winter = monat===11 || monat<2, teile = [];
  // wo: Mitte und Größe der unsichtbaren Tippfläche, damit auch kleine Dinge zu treffen sind
  const ding = (k, name, wo, svg) => teile.push(`<g data-ding="${k}" role="button" tabindex="0" aria-label="${esc(name)}"><rect x="${wo[0]}" y="${wo[1]}" width="${wo[2]}" height="${wo[3]}" fill="#0000"/>${svg}</g>`);
  const kater = (px, py, s) => `<g transform="translate(${px} ${py}) scale(${s})"><path d="M-13 0Q-16 -15 -5 -17L-4 -25L0 -21H5L9 -25L10 -16Q16 -8 13 0Z" fill="#33343a"/><path d="M-12 -2Q-24 -3 -21 -13" fill="none" stroke="#33343a" stroke-width="4" stroke-linecap="round"/><path d="M-1 -16V-14M6 -16V-14" stroke="#f0c048" stroke-width="2" stroke-linecap="round"/></g>`;
  const liegt = (px, py) => `<g transform="translate(${px} ${py})"><path d="M-22 0Q-24 -13 -6 -13H8L9 -21L13 -17H18L22 -21V-10Q24 0 16 0Z" fill="#33343a"/><path d="M-20 -2Q-31 1 -26 7" fill="none" stroke="#33343a" stroke-width="4" stroke-linecap="round"/><path d="M12 -11H14M18 -11H20" stroke="#f0c048" stroke-width="1.6" stroke-linecap="round"/></g>`;
  if(x.kater===1) ding('kater', 'Kater', [84,80,40,40], kater(104,112,.8));
  // Wand
  if(da('wimpel')) ding('wimpel', ANDENKEN.wimpel, [138,20,34,50], '<path d="M144 26H168L156 62Z" fill="#a33b32"/><path d="M142 26H170" stroke="#5d3b22" stroke-width="3" stroke-linecap="round"/><path d="M152 36H160" stroke="#fff" stroke-width="3"/>');
  if(t('ukulele')) ding('ukulele', 'Ukulele', [180,18,44,84], `<g transform="rotate(14 200 60)"><path d="M198 22H203V62H198Z" fill="#5d3b22"/><path d="M195 18H206V26H195Z" fill="#432a18"/><circle cx="200.5" cy="66" r="9.5" fill="#c98a45"/><circle cx="200.5" cy="82" r="13" fill="#c98a45"/><circle cx="200.5" cy="73" r="4" fill="#432a18"/><path d="M194 87H207" stroke="#432a18" stroke-width="2"/></g>${t('ukulele')>=6 ? '<path d="M226 78L237 96H215Z" fill="none" stroke="#d8dde2" stroke-width="2.4" stroke-linejoin="round"/>' : ''}`);
  if(da('zeitung')) ding('zeitung', ANDENKEN.zeitung, [234,30,32,42], '<path d="M236 32H264V70H236Z" fill="#5d3b22"/><path d="M239 35H261V67H239Z" fill="#efeadb"/><path d="M242 39H258" stroke="#333" stroke-width="3"/><path d="M242 45H249V54H242ZM252 46H258M252 50H258M242 58H258M242 62H255" stroke="#777" stroke-width="1.4" fill="#aaa"/>');
  // Regal, oben Töpferei und Pokale, unten Küche und Andenken
  const tp = t('toepfern');
  if(tp) ding('toepfern', 'Selbst Getöpfertes', [278,24,56,42], `<path d="M282 62Q279 51 286 52Q292 48 297 54Q303 56 299 62Z" fill="#b5694a"/>${tp>=3 ? '<g transform="rotate(-9 311 62)"><path d="M304 46H319L317 62H306Z" fill="#c98260"/><path d="M319 49Q327 53 318 58" fill="none" stroke="#c98260" stroke-width="3"/></g>' : ''}`);
  if(tp>=6) ding('toepfern', 'Pokal aus Ton', [330,24,26,42], '<path d="M333 34H349Q349 50 343 52V57H347V62H335V57H339V52Q333 50 333 34Z" fill="#b5694a"/><path d="M349 36Q356 38 348 44M349 42Q356 45 346 49" fill="none" stroke="#b5694a" stroke-width="2.4"/>');
  if(da('quiz')) ding('quiz', ANDENKEN.quiz, [358,28,24,38], '<path d="M362 36H378Q378 50 370 51Q362 50 362 36ZM368 51H372V57H376V62H364V57H368Z" fill="#b9c2c9"/><path d="M368 41Q372 39 372 42T368 47H373" fill="none" stroke="#4a545c" stroke-width="1.6"/>');
  if(t('kochen')) ding('kochen', 'Kochbücher und Topf', [278,74,60,40], `<path d="M282 82H289V110H282Z" fill="#a33b32"/>${t('kochen')>=2 ? '<path d="M290 86H296V110H290Z" fill="#e0a21c"/>' : ''}${t('kochen')>=3 ? '<path d="M302 92H328V106Q328 110 324 110H306Q302 110 302 106Z" fill="#59636b"/><path d="M300 92H330M298 98H302M328 98H332" stroke="#39424a" stroke-width="3" stroke-linecap="round"/><circle cx="315" cy="88" r="2.4" fill="#39424a"/>' : ''}`);
  if(da('mikro')) ding('mikro', ANDENKEN.mikro, [336,82,20,30], '<path d="M344 95H349L348 110H345Z" fill="#33383d"/><circle cx="346.5" cy="91" r="5" fill="#9aa4ac"/>');
  if(da('medaille')) ding('medaille', ANDENKEN.medaille, [358,78,26,40], '<path d="M366 78L371 98L376 78" fill="none" stroke="#c0392b" stroke-width="3"/><circle cx="371" cy="101" r="7" fill="#d9a521"/><circle cx="371" cy="101" r="4" fill="none" stroke="#8f6200"/>');
  // Tisch mit Schachbrett
  if(t('schach')){ const n = t('schach'), brett = Array.from({length:8},(_,i)=>`<path d="M${304+i*8} 151H${308+i*8}V155H${304+i*8}Z" fill="#432a18"/>`).join('');
    ding('schach', 'Schachbrett', [296,122,82,38], `<path d="M302 150H370V156H302Z" fill="#efe3c4"/>${brett}${[308,316,324].slice(0, n>=2 ? 2 : 3).map(a=>`<path d="M${a-3} 150L${a-1.5} 142H${a+1.5}L${a+3} 150Z" fill="#fff"/><circle cx="${a}" cy="140" r="2.6" fill="#fff"/>`).join('')}${[346,354,362].map(a=>`<path d="M${a-3} 150L${a-1.5} 142H${a+1.5}L${a+3} 150Z" fill="#2b2320"/><circle cx="${a}" cy="140" r="2.6" fill="#2b2320"/>`).join('')}${n>=6 ? '<path d="M331 150L336 148L346 147" stroke="#2b2320" stroke-width="4" stroke-linecap="round"/>' : ''}`); }
  // Pflanze wächst mit jedem Teil, am Ende blüht sie
  const pf = t('pflanze');
  if(pf){ const hoch = 12+pf*8, blatt = Array.from({length:pf+1},(_,i)=>{ const y = 196-6-(i+1)*hoch/(pf+1), r = i%2 ? 1 : -1; return `<path d="M34 ${y+5}Q${34+r*8} ${y-9} ${34+r*20} ${y-4}Q${34+r*12} ${y+7} 34 ${y+5}Z" fill="${i%2 ? '#3f9a5c' : '#2f7f49'}"/>`; }).join('');
    ding('pflanze', 'Pflanze', [8,130,52,92], `<path d="M34 198V${196-hoch}" stroke="#2f7f49" stroke-width="3"/>${blatt}${pf>=6 ? `<g transform="translate(34 ${192-hoch})" fill="#e58bb0"><circle r="6"/><circle cx="-6" cy="4" r="5"/><circle cx="6" cy="4" r="5"/><circle cy="3" r="3" fill="#f0c048"/></g>` : ''}<path d="M${pf>=5 ? '19 196H49L45 220H23Z' : '23 198H45L42 218H26Z'}" fill="#a9583a"/>`); }
  if(da('pakete')) ding('pakete', ANDENKEN.pakete, [336,178,52,44], '<path d="M340 198H372V220H340Z" fill="#b98a55"/><path d="M346 182H366V198H346Z" fill="#cda06a"/><path d="M356 182V198M356 198V220" stroke="#e7d3ae" stroke-width="3"/>');
  if(da('kiste')) ding('kiste', ANDENKEN.kiste, [54,176,40,38], '<g transform="translate(-8 0)"><path d="M66 186H100V210H66Z" fill="#a97a48"/><path d="M66 186L62 179M100 186L104 179" stroke="#a97a48" stroke-width="4"/><path d="M77 202Q83 190 89 202" fill="none" stroke="#5d3b22" stroke-width="2"/></g>');
  const sofa = `<path d="M136 126Q136 116 146 116H250Q260 116 260 126V160H136Z" fill="#33604a"/><path d="M126 142Q126 134 134 134T142 142V158H254V142Q254 134 262 134T270 142V180H126Z" fill="#3f7559"/><path d="M142 158H254V167H142Z" fill="#4d8a6a"/><path d="M198 120V158M198 158V167" stroke="#2b5340" stroke-width="2"/><path d="M134 180V187M262 180V187" stroke="#432a18" stroke-width="6"/><g transform="rotate(-10 232 146)"><path d="M218 132H246V158H218Z" fill="${f1}"/><path d="M218 141H246V149H218Z" fill="${f2}"/></g>`;
  let katz = ''; const vorher = teile.splice(0);
  if(x.kater===2) ding('kater', 'Kater', [90,82,44,40], kater(108,118,.95));
  if(x.kater===3) ding('kater', 'Kater Nachspielzeit', [140,88,46,34], liegt(164,116));
  if(x.kater>=4) ding('kater', 'Kater Nachspielzeit', [148,130,58,34], liegt(180,158));
  katz = teile.splice(0).join('');
  // Eisenbahn auf dem Boden vor dem Sofa
  const b = t('bahn'), kreis = 'M106 212A98 15 0 1 1 302 212A98 15 0 1 1 106 212', gerade = 'M106 212H250';
  if(b){ const weg = b>=3 ? kreis : gerade, zug = '<path d="M-12 -9H2V-4H12V3H-12Z" fill="#c0392b"/><path d="M5 -10H9V-4H5Z" fill="#33383d"/><circle cx="-7" cy="3.5" r="2.8" fill="#33383d"/><circle cx="6" cy="3.5" r="2.8" fill="#33383d"/>', ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    ding('bahn', 'Modelleisenbahn', [104,194,202,38], `<path d="${weg}" fill="none" stroke="#5d3b22" stroke-width="7" stroke-dasharray="2.5 5"/><path d="${weg}" fill="none" stroke="#b9c2c9" stroke-width="2"/><g ${b<2 || ruhig ? 'transform="translate(150 209)"' : ''}>${zug}${b>=2 && !ruhig ? `<animateMotion dur="${b>=3 ? 14 : 9}s" repeatCount="indefinite" path="${b>=3 ? 'M106 209A98 15 0 1 1 302 209A98 15 0 1 1 106 209' : 'M116 209H240H116'}"/>` : ''}</g>${b>=5 ? '<path d="M186 206V194Q204 182 222 194V206H215V200Q204 192 193 200V206Z" fill="#cda06a"/>' : ''}`); }
  const boden = teile.splice(0).join('');
  return `<svg class="zimmer" viewBox="0 0 400 236" role="group" aria-label="Dein Wohnzimmer am Abend"><defs><radialGradient id="zlicht" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a1" stop-opacity=".55"/><stop offset="1" stop-color="#ffe3a1" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="180" fill="#c9b08c"/><path d="M0 0H400V180H0Z" fill="#7a5b3c" opacity=".18"/><rect y="180" width="400" height="56" fill="#8a5f3b"/><path d="M0 180H400M0 197H400M0 216H400M70 180V197M230 180V197M330 197V216M150 197V216M260 216V236M60 216V236" stroke="#704a2c" stroke-width="1.5"/><rect y="175" width="400" height="6" fill="#efe3cd"/>
    <g><rect x="22" y="22" width="106" height="96" rx="2" fill="#efe3cd"/><rect x="28" y="28" width="94" height="84" fill="#1c2c4a"/><circle cx="108" cy="42" r="6" fill="#f3ecd0"/><path d="M28 98Q54 82 92 90L122 96V112H28Z" fill="#14203a"/><path d="M40 90V62M76 86V60" stroke="#40547c" stroke-width="2"/><path d="M34 58H46V63H34ZM70 56H82V61H70Z" fill="#fff6cf"/><circle cx="40" cy="61" r="15" fill="url(#zlicht)"/><circle cx="76" cy="59" r="15" fill="url(#zlicht)"/>${winter ? `<path d="M28 106Q74 98 122 105V112H28Z" fill="#e9eef5"/><g fill="#fff">${[[36,40],[52,74],[60,44],[88,70],[96,54],[114,78],[68,96],[46,88],[84,38]].map(([a,c])=>`<circle cx="${a}" cy="${c}" r="1.5"/>`).join('')}</g>` : ''}</g>
    ${x.kater===1 ? vorher.shift() : ''}<path d="M75 28V112M28 68H122" stroke="#efe3cd" stroke-width="3.5"/><rect x="18" y="114" width="114" height="6" fill="#f6ecd9"/>
    <path d="M276 62H388V67H276ZM276 110H388V115H276Z" fill="#6d4526"/><path d="M284 67V73M380 67V73M284 115V121M380 115V121" stroke="#432a18" stroke-width="3"/>
    <circle cx="284" cy="130" r="74" fill="url(#zlicht)"/><path d="M284 140V184" stroke="#33383d" stroke-width="3"/><path d="M272 184H296" stroke="#33383d" stroke-width="4" stroke-linecap="round"/><path d="M277 121H291L298 143H270Z" fill="#f5dfa6"/>
    <path d="M298 156H376V161H298ZM304 161H309V190H304ZM365 161H370V190H365Z" fill="#6d4526"/>
    ${sofa}${katz}${vorher.join('')}${boden}</svg>`;
}
const zimmerText = k => { const x = privatVon(S);
  if(k==='kater') return x.kater ? ['Der Kater', KATER[x.kater-1]] : null;
  if(VORHABEN[k]) return x.teil[k] ? [VORHABEN[k].name, VORHABEN[k].teile[x.teil[k]-1]] : null;
  if(!x.ding[k]) return null; const F = Object.values(HEIMFALL).find(f=>f.wahl.some(w=>w[4]===k));
  return [ANDENKEN[k], F.wahl.find(w=>w[4]===k)[3]]; };

function privatSeite(){
  const x = privatVon(S), F = heimFall(), z = zimmerDing && zimmerText(zimmerDing), leer = !Object.keys(x.teil).length && !Object.keys(x.ding).length && !x.kater, f = privatFaktor(S), g = privatLage(S);
  const laune = f>1.03 ? 'Du bist ausgeglichen. Das merken auch deine Spieler, wenn du mit ihnen redest.' : f<0.97 ? 'Du bist dünnhäutig. Das merken auch deine Spieler, wenn du mit ihnen redest.' : 'Es geht dir ganz gut. Gespräche mit Spielern laufen wie immer.';
  return `<div class="karte zkarte">${zimmerBild()}<div aria-live="polite">${z ? `<p><b>${esc(z[0])}.</b> ${esc(z[1])}</p>` : `<p class="leise">${leer ? 'Dein Wohnzimmer. Viel steht noch nicht darin, du bist ja nie da.' : 'Tipp an, was im Zimmer steht.'}</p>`}</div></div>
  ${F ? `<div class="karte warn pfall"><h3>${esc(F.titel)}</h3><p>${esc(F.text)}</p>${F.wahl.map((w,i)=>`<button class="knopf pwahl" data-pheim="${i}"><b>${esc(w[0])}</b><small>${esc(w[1])}</small></button>`).join('')}<p class="leise">Ohne Antwort entscheidest du dich nach dem Spieltag aus dem Bauch heraus.</p></div>` : ''}
  <div class="karte"><h3>Wie es dir geht</h3><p>${laune}</p><div class="pbalken">${Object.keys(BEDARF_PRIVAT).map(k=>{ const w = Math.round(x[k]); return `<div><span>${BEDARF_PRIVAT[k]}</span><b>${w}</b><span class="balken ${w<25?'N':w<45?'U':''}"><i style="width:${w}%"></i></span></div>`; }).join('')}</div></div>
  <div class="karte"><h3>Dein freier Donnerstagabend</h3><div class="liste">${[[null,'Wie es kommt','Du machst, was dir gerade am meisten fehlt'],...Object.entries(ABENDWAHL).map(([k,[a,b]])=>[k,a,b])].map(([k,a,b])=>`<button class="knopf pwahl ${x.wahl===k?'voll':''}" data-pabend="${k||''}" aria-pressed="${x.wahl===k}"><b>${a}</b><small>${b}</small></button>`).join('')}</div><p class="leise">Das gilt, bis du es änderst. Kümmern musst du dich um nichts.</p></div>
  ${x.log.length ? `<details class="karte" style="padding:4px 16px"><summary>Was bisher geschah</summary>${x.log.slice().reverse().map(l=>`<p><span class="leise">${saisonText(l.s)}, ${l.t}. Spieltag</span><br>${esc(l.text)}</p>`).join('')}</details>` : ''}`;
}
function privatKlick(d){
  if(!S) return false;
  if(d.pabend!==undefined){ privatVon(S).wahl = d.pabend || null; speichern(); renderHalten(); return true; }
  if(d.pheim!==undefined){ const r = heimEntscheiden(S, +d.pheim); speichern(); renderHalten(); if(r) melde(r); return true; }
  return false;
}
// Die Dinge im Zimmer sind keine Knöpfe, deshalb eigene Behandlung für Finger und Tastatur
function zimmerTipp(e){ const g = e.target.closest && e.target.closest('[data-ding]'); if(!g || !S) return; zimmerDing = zimmerDing===g.dataset.ding ? null : g.dataset.ding; renderHalten(); }
document.addEventListener('click', zimmerTipp);
document.addEventListener('keydown', e=>{ if(e.key==='Enter' || e.key===' '){ const g = e.target.closest && e.target.closest('[data-ding]'); if(g){ e.preventDefault(); zimmerTipp(e); } } });
