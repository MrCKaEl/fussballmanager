// ================= Eigener Datensatz: Vereine und Spieler aus einer Datei statt der erfundenen Welt (ohne Oberfläche) =================
// Die Datei bleibt auf dem Gerät (localStorage DS_KEY) und gehört nie ins Repository. Aufbau im README, Abschnitt „Datensätze“.
// S.ds ist der Kern des Datensatzes im Spielstand: Nationen, Vereine ohne Spieler, Farben. Damit läuft der Stand auch auf einem Gerät ohne die Datei.
// S.ds.weg: Kürzel der Vereine, deren echter Kader schon im Spiel ist. Die Kader aller anderen kommen erst aus der Datei, wenn der Verein auftaucht (dsKader), fehlt sie, werden sie erfunden.
// p.ds und die zwölfte Stelle einer schlanken Zeile: Nebenpositionen|Fuß|Fähigkeiten|Aussehen|Talent. Stellschrauben: BALANCE.datensatz
// Die Tabellen der erfundenen Welt (VEREINE, LAND, ZWEITE, EUROPA …) tauscht dsWelt an Ort und Stelle aus und wieder zurück.
const DS_KEY = 'fm_datensatz', DS_LIGEN = ['GER','GE2','GE3','ENG','EN2','ESP','ES2','ITA','IT2','FRA','FR2'];
const DS_FEHLT = {GER:18, GE2:18, GE3:20, ENG:20, ESP:20, ITA:20, FRA:18}; // so viele Vereine braucht jede Liga mindestens
const kopie = x => JSON.parse(JSON.stringify(x));
const DS_ALT = {vereine:kopie(VEREINE), land:Object.fromEntries(DS_LIGEN.map(k=>[k, kopie({vereine:LAND[k].vereine, stark:LAND[k].stark})])), zweite:kopie(ZWEITE), europa:kopie(EUROPA), nationen:kopie(NATIONEN), sprachen:kopie(SPRACHE), derbys:kopie(DERBYS)};
let dsAktiv = null, dsId = null, dsFarben = {}; // dsId: Kennung des Datensatzes.
// Kennung der Welt, die gerade in den Tabellen steht, und ihre Vereinsfarben je Kürzel

// Wappen als Bild: Base64 einer PNG- oder WebP-Datei, höchstens 30 KB Text
const dsBildArt = x => typeof x==='string' && x.length<=30000 && /^[A-Za-z0-9+/]+={0,2}$/.test(x) ? x.startsWith('iVBOR') ? 'png' : x.startsWith('UklGR') ? 'webp' : '' : '';
const dsText = x => typeof x==='string' && !!x && !/[<>"]/.test(x);
// ----- Datei prüfen: liefert einen Fehlertext oder '' -----
function dsFehler(D){
  if(!D || D.art!=='fm-datensatz') return 'Das ist kein Datensatz für dieses Spiel.';
  if(D.format!==1) return 'Dieser Datensatz braucht eine neuere Version des Spiels.';
  if(!/^[\w-]{1,30}$/.test(D.id||'') || typeof D.name!=='string' || !(D.saison>=1900 && D.saison<=2200) || !D.ligen || !D.nationen || !D.europa) return 'Im Datensatz fehlen Angaben am Anfang der Datei.';
  for(const k in D.nationen) if(!/^[A-Z]{3}$/.test(k) || !Array.isArray(D.nationen[k]) || D.nationen[k].length<3 || !NAMEN[D.nationen[k][2]]) return `Nation ${k}: Die Angaben passen nicht.`;
  for(const k in DS_FEHLT) if(!Array.isArray(D.ligen[k]) || D.ligen[k].length<DS_FEHLT[k]) return `In der Liga ${k} stehen weniger als ${DS_FEHLT[k]} Vereine.`;
  for(const k in D.ligen) if(!DS_LIGEN.includes(k)) return `Die Liga ${k} kennt das Spiel nicht.`;
  for(const k in D.europa) if(!/^[A-Z]{3}$/.test(k) || LAND[k] || !(D.nationen[k]||NATIONEN[k]) || !Array.isArray(D.europa[k]) || !Array.isArray(D.europa[k][2]) || !D.europa[k][2].length) return `Land ${k}: Die Angaben passen nicht.`;
  if(D.wappen!==undefined && (!D.wappen || typeof D.wappen!=='object' || Object.values(D.wappen).some(x=>!dsBildArt(x)))) return 'Die Wappen in der Datei passen nicht.';
  const kurz = new Set(), pos = Object.keys(GRUPPE).filter(x=>x!=='LA' && x!=='RA');
  for(const v of dsVereine(D)){
    if(!Array.isArray(v) || !dsText(v[0])) return 'Ein Verein hat keinen oder einen ungültigen Namen.';
    if(!/^[A-Z0-9ÄÖÜÀ-Þ/]{2,4}$/.test(v[1]) || kurz.has(v[1])) return `${v[0]}: Das Kürzel fehlt oder ist doppelt.`; kurz.add(v[1]);
    if(!(v[2]>0) || !/^([0-9a-f]{6} [0-9a-f]{6}( [a-z]+)?)?$/.test(v[3]||'') || !Array.isArray(v[4])) return `${v[0]}: Stadion, Farben oder Kader passen nicht.`;
    if(v[4].length<11 || !v[4].some(p=>p[3]==='TW')) return `${v[0]}: Der Kader ist zu klein oder hat keinen Torwart.`;
    for(const p of v[4]) if(!dsText(p[0]) || !dsText(p[1]) || !(D.nationen[p[2]]||NATIONEN[p[2]]) || !pos.includes(p[3]) || !(p[4]>=14 && p[4]<=50) || !(p[5]>=0 && p[5]<=15) || !(p[6]>=0 && p[6]<=15)) return `${v[0]}: Die Angaben zu ${p[1]||'einem Spieler'} passen nicht.`;
  }
  return '';
}
const dsVereine = D => [...Object.values(D.ligen).flat(), ...Object.values(D.europa).flatMap(e=>e[2])];
let dsSpeicher = null; // zuletzt gelesene Datei
function dsLesen(){ if(dsSpeicher) return dsSpeicher; try{ const t = localStorage.getItem(DS_KEY); return dsSpeicher = t ? JSON.parse(t) : null; }catch(e){ return null; } }

// ----- Stärken: Der Datensatz rechnet von 1 bis 12, das Spiel intern mit etwa 30 bis 95 -----
const dsMittel = v => besteVierzehn(v[4].map(p=>p[5]));
const dsSchnitt = D => D.schnitt || (D.schnitt = mittel(D.ligen.GER.slice(0,18).map(dsMittel)));
const dsIntern = (x, schnitt) => begrenzt(Math.round(BALANCE.datensatz.schnitt + (x-schnitt)*BALANCE.datensatz.spreizung*BALANCE.skalaSchritt), 30, 95);

// Kern für den Spielstand. d: Abstand der besten Vierzehn zum Schnitt der ersten Liga
function dsKern(D){
  const s = dsSchnitt(D), eng = v => [v[0], v[1], v[2], v[3]||'', Math.round((mittel(besteListe(v[4].map(p=>dsIntern(p[5], s)))) - BALANCE.datensatz.schnitt)*10)/10];
  return {id:D.id, name:D.name, saison:D.saison, schnitt:s, nationen:D.nationen, sprachen:D.sprachen||{}, derbys:D.derbys||[], ligen:Object.fromEntries(Object.entries(D.ligen).map(([k,l])=>[k, l.map(eng)])), europa:Object.fromEntries(Object.entries(D.europa).map(([k,e])=>[k, [e[0], e[1], e[2].map(eng)]])), weg:[]};
}
const besteListe = l => l.sort((a,b)=>b-a).slice(0,14);

// ----- Welt umschalten. ds: Kern oder nichts für die erfundene Welt. Muss vor allem anderen laufen, was mit einem Spielstand rechnet -----
function dsWelt(ds){
  const id = ds ? ds.id+JSON.stringify([ds.ligen, ds.europa]) : null; if(id===dsAktiv) return; // Inhalt statt nur Kennung: Eine ausgebesserte Datei darf dieselbe Kennung tragen
  dsAktiv = id; dsId = ds ? ds.id : null; dsFarben = {}; if(typeof dsBilderHolen==='function') dsBilderHolen();
  const ersetzen = (ziel, neu) => { for(const k in ziel) delete ziel[k]; Object.assign(ziel, neu); }, liste = (ziel, neu) => ziel.splice(0, ziel.length, ...neu);
  liste(VEREINE, kopie(DS_ALT.vereine)); DS_LIGEN.forEach(k=>Object.assign(LAND[k], kopie(DS_ALT.land[k]))); ersetzen(ZWEITE, kopie(DS_ALT.zweite)); ersetzen(EUROPA, kopie(DS_ALT.europa));
  Object.getOwnPropertyNames(NATIONEN).forEach(k=>delete NATIONEN[k]); ersetzen(NATIONEN, kopie(DS_ALT.nationen)); // auch die verborgenen aus ntNation
  ersetzen(SPRACHE, kopie(DS_ALT.sprachen)); liste(DERBYS, DS_ALT.derbys);
  if(typeof document!=='undefined') document.querySelectorAll('symbol[id^="wappen-"]').forEach(x=>x.remove()); // gleiche Kürzel, andere Wappen
  if(!ds) return;
  Object.entries(ds.nationen).forEach(([k,[name,sprache,pool]])=>{ if(!NATIONEN[k]) NATIONEN[k] = [name, sprache, 0, pool]; }); Object.entries(ds.sprachen).forEach(([k,x])=>{ if(!SPRACHE[k]) SPRACHE[k] = x; });
  liste(DERBYS, ds.derbys);
  const tupel = ([name,kurz,plaetze,,d]) => [name, kurz, plaetze, d], L = ds.ligen;
  liste(VEREINE, L.GER.slice(0,18).map(([name,kurz,plaetze,,d])=>[name, kurz, Math.round(BALANCE.datensatz.schnitt+d-3.2), plaetze]));
  DS_LIGEN.forEach(k=>{ if(!L[k]) return; const d = L[k].slice(0, GROESSE[k]).map(v=>v[4]), m = mittel(d), h = (Math.max(...d)-Math.min(...d))/2; LAND[k].stark = [m+h, m-h]; });
  ['GE2','GE3'].forEach(k=>{ LAND[k].vereine = L[k].map(tupel); });
  LAENDER.forEach(k=>{ const zwei = L[pyramide(k)[1]]||[]; LAND[k].vereine = [...L[k], ...zwei.slice(0,6)].map(tupel); ZWEITE[k] = zwei.map(tupel); }); // die Besten der zweiten Liga warten auf den Aufstieg
  ersetzen(EUROPA, Object.fromEntries(Object.entries(ds.europa).map(([k,[name,aus,l]])=>[k, {name, aus, stark:[0,0], nat:60, mix:[[k,1]], vereine:l.map(tupel)}])));
  [...Object.values(L).flat(), ...Object.values(ds.europa).flatMap(e=>e[2])].forEach(v=>{ if(v[3]) dsFarben[v[1]] = v[3].split(' '); });
}

// ----- Spieler -----
const DS_SF = {k:'kopfball', z:'zweikampf', t:'tempo', f:'freistoss', p:'passspiel', r:'reflexe'};
const dsWerte = (p, schnitt) => { const talent = begrenzt(Math.round(p[6])-7, 1, 5), st = dsIntern(p[5], schnitt); // Endstärke 12 ist ein Megatalent, 8 der Durchschnitt
  return {st, pot:Math.max(st, Math.min(dsIntern(p[6], schnitt), Math.round(st + Math.max(0, 27-p[4])*talent*0.6 + 2))), zusatz:[p[7]||'', p[8]||1, p[9]||'', p[10]||0, talent].join('|')}; };
// Nebenpositionen, Fuß, Fähigkeiten und Talent aus p.ds
function dsProfil(p){
  const [np, fuss, sf, , talent] = p.ds.split('|'); p.np = np ? np.split(',').filter(x=>GRUPPE[x] && x!==p.pos).slice(0,2) : []; p.fuss = ['rechts','links','beidfüßig'][fuss-1]||'rechts'; p.talent = +talent; p.sf = {};
  for(const c of sf){ const k = DS_SF[c]; if(k && SF[k][1].includes(GRUPPE[p.pos])) p.sf[k] = p.staerke>=BALANCE.datensatz.stufeZwei ? 2 : 1; }
  return p;
}
// Voller Spieler für die eigene Liga
function dsSpieler(S, z, verein){
  const w = dsWerte(z, S.ds.schnitt), p = {id:'p'+(S.naechsteId++), alter:z[4], pos:z[3], staerke:w.st, verein, gehalt:gehaltFuer(w.st), vertragBis:S.saison, vorname:z[0], name:z[1], nat:z[2], potenzial:w.pot, ds:w.zusatz};
  p.vertragBis += ganz(0, laufzeitStufe(p).computer[1]-1);
  return profilErgaenzen(dsProfil(p));
}
// Startkader der eigenen Liga: die Stärksten, davon mindestens zwei Torhüter, sofern der Verein sie hat
function dsStartKader(l){
  const s = [...l].sort((a,b)=>b[5]-a[5]), tw = s.filter(p=>p[3]==='TW').slice(0,3), rest = s.filter(p=>!tw.includes(p)).slice(0, BALANCE.kaderMax-tw.length); return [...tw, ...rest];
}
// Kader eines Vereins aus der Datei als schlanke Zeilen in L.sp. gast: nur für ein Europapokalspiel, der Verein bleibt draußen. false: Es gibt keinen, dann wird erfunden
function dsKader(S, L, v, niv, zahl, gast){
  if(!S.ds || (!gast && S.ds.weg.includes(v.kurz))) return false;
  const b = BALANCE.datensatz, jahre = S.saison-S.ds.saison; if(jahre>b.jahre) return false;
  const D = dsLesen(), c = D && D.id===S.ds.id && dsVereine(D).find(x=>x[1]===v.kurz); if(!c) return false;
  if(!gast) S.ds.weg.push(v.kurz);
  const l = c[4].map(p=>{ const w = dsWerte(p, S.ds.schnitt); let st = w.st, a = p[4]; // was seit der Saison des Datensatzes passiert ist
    for(let j=0;j<jahre;j++){ a++; st += a<=21 ? 2.5 : a<=24 ? 1.5 : a<=29 ? 0.3 : a<=32 ? -1 : -2.5; if(a<30) st = Math.min(st, Math.max(w.pot, w.st)); }
    return {p, a, st:Math.round(begrenzt(st, 30, 95)), w}; }).filter(x=>x.a<=(x.p[3]==='TW' ? 38 : 35) || !jahre).sort((x,y)=>y.st-x.st);
  const tw = l.filter(x=>x.p[3]==='TW').slice(0,3), feld = l.filter(x=>x.p[3]!=='TW').slice(0, BALANCE.ausland.kader+2-tw.length), nr = +v.id.slice(1);
  [...tw, ...feld].forEach(({p,a,st,w})=>L.sp.push([S.naechsteId++, p[0], p[1], p[2], p[3], a, st, Math.max(st, w.pot), S.saison+ganz(0, laufzeitStufe({alter:a, pos:p[3]}).computer[1]-1), nr, 0, w.zusatz]));
  for(let i=tw.length;i<2;i++) auslandNeu(S, L, v, 'TW', niv-4, ganz(18,30), zahl);
  for(let i=feld.length;i<16;i++) auslandNeu(S, L, v, wahl(['IV','DM','LM','RM','ST']), niv-4, ganz(18,30), zahl);
  return true;
}
// Kurzer Name für schmale Bildschirme: ohne FC, SV, 1. und Jahreszahlen
function dsKurzname(name){
  const w = name.replace(/^\d\.\s*/,'').split(' ').filter(x=>!/^[\d/]+$/.test(x) && !/^[A-Z]\d+$/.test(x) && !(x.length<=4 && x.length>1 && /^[A-Za-z-]+$/.test(x) && (x.match(/[A-Z]/g)||[]).length>1 && !/^I+$/.test(x)));
  return w.length ? w.join(' ') : name;
}
