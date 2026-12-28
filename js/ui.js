// ================= Speichern: Gerät plus Cloud-Kopie im Artefakt =================
let S = null, ansicht = 'buero', offen = null, wechselRaus = null, cloudRef = null, cloudLaeuft = false, cloudWartet = false;
async function cloudHolen(){
  try{
    if(!(window.claude && window.claude.use)) return null;
    const db = await window.claude.use('db'), user = await window.claude.use('user');
    if(!db || !user) return null;
    const id = await user.id(); if(!id) return null;
    return db.doc('data/users/'+id+'/spielstand');
  }catch(e){ return null; }
}
// gzip über die eingebaute CompressionStream-API, als Base64-Text: macht die Konto-Kopie etwa zehnmal kleiner
async function packen(str){
  if(!window.CompressionStream) return null;
  const buf = new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let bin = ''; for(let i=0;i<buf.length;i+=0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i+0x8000));
  return btoa(bin);
}
async function entpacken(b64){
  const bin = atob(b64), buf = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) buf[i] = bin.charCodeAt(i);
  return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
async function cloudSchreiben(){
  if(!cloudRef) return;
  if(cloudLaeuft){ cloudWartet = true; return; }
  cloudLaeuft = true;
  try{ const z = await packen(JSON.stringify(S)); await cloudRef.set(z ? {z, stand:S.gespeichert||0} : {spiel:JSON.parse(JSON.stringify(S)), stand:S.gespeichert||0}); }catch(e){}
  cloudLaeuft = false;
  if(cloudWartet){ cloudWartet = false; cloudSchreiben(); }
}
function speichern(){
  if(!S || probe) return; // Im Probelauf bleibt der echte Spielstand unberührt
  S.gespeichert = Date.now();
  try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
  cloudSchreiben();
}
function gueltig(x){ return x && x.format>=1 && x.format<=FORMAT && Array.isArray(x.vereine) && Array.isArray(x.spieler) && Array.isArray(x.spiele); }
function lokalLaden(){ try{ const j = localStorage.getItem(KEY); const x = j ? JSON.parse(j) : null; if(!gueltig(x)) return null;
  if(x.format>=FORMAT) return migrieren(x);
  try{ localStorage.setItem(KEY+'_sicherung', j); }catch(e){} // Stand vor der Umwandlung aufheben
  migrieren(x); try{ localStorage.setItem(KEY, JSON.stringify(x)); }catch(e){} return x; }catch(e){ return null; } }

// ================= Oberfläche =================
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const euro = x => (x<0?'−':'') + Math.abs(Math.round(x)).toLocaleString('de-DE') + ' €';
const mio = x => (x<0?'−':'') + (Math.abs(x)/1e6).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' Mio. €';
const vname = (vid, kurzWeg) => { const v = vereinVon(S,vid); return kurzWeg ? `<span class="lang">${esc(v.name)}</span><span class="kurz">${esc(kurzname(v, S.vereine))}</span>` : esc(v.name); };
const wp = (vid, klasse) => wappen(vereinVon(S,vid), klasse);
const posTafel = pos => `<span class="pos ${GRUPPE[pos]||''}">${pos}</span>`;
const bildPos = p => `<span class="bildpos">${portraet(p)}${posTafel(p.pos)}</span>`; // Porträt mit der Position darunter
const spielerName = p => `<span class="name">${esc(p.vorname)} ${esc(p.name)}</span>`;
// Form, Frische und Moral eines Spielers auf einen Blick
const werteZeile = p => { const fr = Math.round(p.frische), ton = x => x>0 ? 'plus' : x<0 ? 'minus' : '';
  return `<span class="werte"><span>Form <b class="${ton(p.form)}">${vz(p.form)}</b></span><span>Frische <b>${fr}</b><span class="mini ${fr<50?'N':fr<70?'U':''}"><i style="width:${fr}%"></i></span></span><span>Moral <b class="${ton(p.moral)}">${MORAL[p.moral]}</b></span></span>`; };
function vz(x){ return x>0 ? '+'+x : String(x); }
const noteText = n => n.toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1});
const statText = p => { const s = p.sn||[0,0,0]; return s[0] ? `${s[0]} Sp · ${s[1]} Tore · Ø ${noteText(s[2]/2/s[0])}` : 'noch kein Einsatz'; };
const posText = p => `${POSITION[p.pos]}${(p.np||[]).length ? `, auch ${p.np.join(' und ')}` : ''}`;
const auchText = p => (p.np||[]).length ? `auch ${p.np.join(', ')} · ` : '';
const gruppenText = gs => gs.map(g=>GRUPPENNAME[g]).join(', ');
// Talentsterne zeigen die erreichbare Endstärke, passend zu „Talent erlaubt bis etwa …“. p.talent ist nur das Entwicklungstempo und bleibt verborgen.
const endstaerke = p => Math.max(p.staerke, p.potenzial);
const sterne = p => { const n = 1 + BALANCE.sterneAb.filter(x=>sk(endstaerke(p))>=x).length; return '★'.repeat(n)+'☆'.repeat(5-n); };
const MORAL = {'-3':'sauer','-2':'unzufrieden','-1':'gedämpft','0':'normal','1':'gut','2':'sehr gut','3':'euphorisch'};
const saisonText = s => `${s}/${String(s+1).slice(2)}`;
const pname = p => p ? `${esc(p.vorname[0])}. ${esc(p.name)}` : '?';
let kTab = 'woche', kMonat = 0, kWoche = 0, kTag = null, gWahl = null, meldTimer, stufeStart = 'leicht', feldWahl = null, marktFilter = '', marktSort = 'staerke', marktMax = '', marktAlter = '', vh = null, platzTauschAn = false;
function melde(t){ const m=$('meldung'); m.textContent=t; m.style.display='block'; clearTimeout(meldTimer); meldTimer=setTimeout(()=>m.style.display='none',3200); }

// ----- Spielerprofil per langem Druck, überall: legt sich über die Seite, Zurück führt an dieselbe Stelle -----
const PID_ATTR = ['sid','anwspieler','mdeck','deck','bank','bankraus','profil','elf','tausch','feld','sspieler','markt','gwahl','raus','rein','elfer','pid','freiauf'];
let profilAuf = null, profilUhr = false, profilListe = [];
// Reihenfolge für „Nächster Spieler“: ab der gedrückten Zeile durch dieselbe Liste und am Ende wieder von vorn, auf dem Spielfeld nur die eigene Mannschaft des Spielers
function profilReihe(el, attr, pid){
  const feld = el.closest('.feld'), pidIn = n => PID_ATTR.map(a=>n.dataset[a]).find(w=>/^p\d+$/.test(w||''));
  let els;
  if(feld){ const alle = spielerMap(S), verein = id => (alle[id]||{}).verein; els = [...feld.querySelectorAll('*')].filter(n=>pidIn(n) && verein(pidIn(n))===verein(pid)); }
  else els = [...document.querySelectorAll(`#inhalt [data-${attr}]`)].filter(n=>pidIn(n) && !n.closest('.feld'));
  const i = Math.max(0, els.indexOf(el));
  return [...new Set([...els.slice(i), ...els.slice(0,i)].map(pidIn))];
}
const kaderReihe = verein => spielerVon(S,verein).sort((a,b)=>ORD[a.pos]-ORD[b.pos] || b.staerke-a.staerke).map(p=>p.id);
function profilNaechster(){
  const y = $('profil').scrollTop, da = profilListe.filter(id=>S.spieler.some(x=>x.id===id));
  if(da.length<2) return;
  profilZeigen(da[(da.indexOf(profilAuf)+1) % da.length], da); $('profil').scrollTop = y;
}
// Aufgeklapptes Profil in Kader und Markt: die nächste Zeile öffnet sich an derselben Stelle, der Knopf bleibt unter dem Finger
const naechsterKnopf = '<div style="grid-column:1/-1"><button class="knopf" data-akt="zeileWeiter">Nächster Spieler ›</button></div>';
function zeileWeiter(){
  const auf = () => document.querySelector('#inhalt .zeile[aria-expanded="true"]'), alt = auf(); if(!alt) return;
  const knopfY = () => document.querySelector('[data-akt="zeileWeiter"]').getBoundingClientRect().top;
  const attr = ['profil','markt','sspieler','lholen','lgeben'].find(a=>alt.dataset[a]), els = [...document.querySelectorAll(`#inhalt .zeile[data-${attr}][aria-expanded]`)], y = knopfY();
  const id = els[(els.indexOf(alt)+1) % els.length].dataset[attr]; vh = null;
  if(attr[0]==='l') leihAufklappen(id); else offen = id;
  renderHalten();
  window.scrollBy(0, knopfY() - y);
}
function profilZeigen(pid, reihe){
  const p = S && spielerMap(S)[pid]; if(!p) return;
  profilListe = reihe && reihe.length>1 ? reihe : kaderReihe(p.verein);
  if(wochenUhr) wochenPause();
  if(pausenUhr) pausenHalt();
  if(uhr){ profilUhr = true; uhrStop(); speichern(); }
  const v = vereinVon(S,p.verein), eigen = p.verein===S.eigen;
  $('profil').innerHTML = `<div class="pkarte" role="dialog" aria-modal="true" aria-label="Profil ${esc(p.vorname)} ${esc(p.name)}">
    <div class="pleiste"><button class="knopf" data-akt="profilZu">‹ Zurück</button>${profilListe.length>1?'<button class="knopf voll" data-akt="profilWeiter">Nächster Spieler ›</button>':''}</div>
    <div class="pkopf tafel">${portraet(p, 'gross-p')}<div><h2 style="margin:0">${esc(p.vorname)} ${esc(p.name)}</h2><span class="leise">${wappen(v)} ${esc(v.name)}<br>${posText(p)}<br>${p.alter} Jahre · ${sterne(p)}${p.verein!==S.eigen?` · Marktwert ${mio(marktwert(p))}`:''}</span></div><span class="zahl">${sk(p.staerke)}</span></div>
    ${profilDetail(p, false)}
    ${fremdTeil(p)}
    ${p.leihe&&p.leihe.von===S.eigen?'<p class="leise">Er ist verliehen und kommt nach dem Ende der Leihe zurück.</p>':eigen?'<p class="leise">Verkaufen und Verträge regelst du im Kader.</p>':''}</div>`;
  $('profil').hidden = false; document.body.classList.add('gesperrt');
  profilAuf = pid; wegAngleichen();
}
function profilSchliessen(){
  if(!profilAuf) return;
  ausProfil = {pid:profilAuf, reihe:profilListe}; setTimeout(()=>{ ausProfil = null; }, 0); // führt der Knopf im Profil woandershin, kommt man per Zurück wieder ins Profil
  profilAuf = null; $('profil').hidden = true; $('profil').innerHTML = ''; document.body.classList.toggle('gesperrt', !!rueckAuf);
  wegAngleichen();
  if(profilUhr){ profilUhr = false; uhrStart(); }
}
document.addEventListener('click', e=>{ if(profilAuf && e.target.id==='profil') profilSchliessen(); });
document.addEventListener('keydown', e=>{ if(profilAuf && e.key==='Escape') profilSchliessen(); });
(()=>{ let tm = null, x0 = 0, y0 = 0, unterdruecken = false;
  const pidVon = el => { for(let n = el; n && n!==document.body; n = n.parentElement){ if(!n.dataset) continue; for(const a of PID_ATTR){ const w = n.dataset[a]; if(w && /^p\d+$/.test(w)) return {el:n, attr:a, pid:w}; } } return null; };
  document.addEventListener('pointerdown', e=>{ const z = pidVon(e.target); if(!z || profilAuf || e.target.closest('[data-zieh]')) return; // verschiebbare Spieler: js/ui-raum.js
    x0 = e.clientX; y0 = e.clientY;
    tm = setTimeout(()=>{ tm = null; unterdruecken = true; if(navigator.vibrate) navigator.vibrate(15); profilZeigen(z.pid, z.el.isConnected ? profilReihe(z.el, z.attr, z.pid) : null); }, 500); });
  const ab = ()=>{ if(tm){ clearTimeout(tm); tm = null; } };
  document.addEventListener('pointermove', e=>{ if(tm && Math.hypot(e.clientX-x0, e.clientY-y0)>10) ab(); });
  document.addEventListener('pointerup', ab); document.addEventListener('pointercancel', ab);
  document.addEventListener('click', e=>{ if(unterdruecken){ unterdruecken = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e=>{ if(pidVon(e.target)) e.preventDefault(); });
})();
// ----- Darstellung hell, dunkel oder wie das Gerät -----
const THEMEN = {auto:'wie das Gerät', hell:'hell', dunkel:'dunkel'};
let thema = (()=>{ try{ return localStorage.getItem('fm_thema') || 'auto'; }catch(e){ return 'auto'; } })();
function themaSetzen(x){ thema = x; try{ localStorage.setItem('fm_thema', x); }catch(e){}
  if(x==='auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = x==='dunkel' ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if(m) m.content = x==='dunkel' ? '#0a2a1a' : '#0c3d24'; }
themaSetzen(thema);
const istDunkel = () => thema==='dunkel' || (thema==='auto' && matchMedia('(prefers-color-scheme: dark)').matches);
function ansichtSetzen(a){ szeneWeg(); rueckSchliessen(); wochenUhrStop(); pausenUhrStop(); if(uhr){ uhrStop(); speichern(); } ansicht = a; offen = heimAuf = null; spieleTag = bilanzTag = null; wechselRaus = null; feldWahl = null; platzTauschAn = false; deckWahl = null; bankWahl = null; anwWahl = null; anwModus = false; }
function zeige(a){ ansichtSetzen(a); render(); window.scrollTo(0,0); }
function renderHalten(){ const y = window.scrollY; render(); window.scrollTo(0,y); }
// Spieler wechseln, ohne die Stelle zu verlieren: Die Auswahl rückt ins Bild, danach steht alles wieder dort, wo man vorher war.
// Gemerkt wird, wo ein Bezugspunkt (Feld, Liste, Zeile) auf dem Bildschirm stand, denn darüber wächst die Seite, etwa der Ticker.
const eigenesFeld = () => { const z = document.querySelector('#inhalt .feld [data-zieh]'); return z ? z.closest('.feld') : document.querySelector('#inhalt .feld'); }; // nicht das eingeklappte Feld des Gegners
const ankerSetzen = finde => { const e = finde(); return e ? {finde, top:e.getBoundingClientRect().top} : null; };
function renderAnker(a){ renderHalten(); const e = a && a.finde(); if(e) window.scrollBy(0, e.getBoundingClientRect().top - a.top); }
let wechselOrt = null; // die Stelle vor der Auswahl
const wechselOrtMerken = el => { wechselOrt = ankerSetzen(el && el.closest('#rausListe') ? () => $('rausListe') : eigenesFeld); };
function wechselFertig(){ const a = wechselOrt; wechselOrt = null; renderAnker(a); }
function wechselZeigen(){ renderHalten(); const e = $('reinListe'); if(!e) return;
  const y = e.getBoundingClientRect().top, soll = innerHeight-Math.min(380, innerHeight*0.5); if(y>soll || y<190) window.scrollBy(0, y-soll); } // unten bleibt Platz für drei bis vier Vorschläge, 190 ist die Höhe der festen Leiste oben

function render(){ ortMerken(); seiteBauen(); raumBinden(); document.querySelectorAll('.vlog').forEach(l=>{ l.scrollTop = l.scrollHeight; }); szBilder(); }
function seiteBauen(){
  const main = $('inhalt'); document.body.classList.remove('mitnav'); document.body.classList.toggle('plant', ansicht==='planung' || ansicht==='winter' || ansicht==='sommer');
  if(!S){ $('nav').hidden = true; main.innerHTML = startSeite(); return; }
  // Während eines laufenden Spiels, bei der Übergabe und beim Spielbericht im Mehrspieler gibt es keine Navigation
  const gefuehrt = S.uebergabe ? uebergabeSeite : S.nachspiel ? (berichtNach()==='pokalspiel' ? pokalspielSeite : spieltagSeite) : S.live ? liveSeite : null;
  if(gefuehrt===liveSeite) ansicht = 'live'; // auch nach dem Laden eines Stands mitten im Spiel
  if(S.uebergabe) $('meldung').style.display = 'none'; // Meldungen gehören dem Vorgänger
  if(gefuehrt){ $('nav').hidden = true; main.innerHTML = probeBand() + gefuehrt(); return; }
  if(vorstandVorrang()) ansicht = 'vorstand';
  $('nav').hidden = false; document.body.classList.add('mitnav');
  $('nav').innerHTML = leisteTeil();
  const seiten = {buero, gespraeche:gespraecheSeite, medizin:medizinSeite, vertraege:vertraegeSeite, verkaufen:marktSeite, leihen:marktSeite, suche:sucheTeil, spiele:spieleSeite, elf:elfSeite, taktik:taktikSeite, deckung:deckungSeite, anweisung:anweisungSeite, kader:kaderSeite, tabelle:tabellenSeite, geld:geldSeite, spieltag:spieltagSeite,
    optionen:optionenSeite, bericht:berichtSeite, gegner:gegnerSeite, live:liveSeite, markt:marktSeite, training:trainingSeite, einzeln:einzelnSeite, plan:kalenderSeite, stab:stabSeite, fans:fansSeite, jugend:jugendSeite, stadion:stadionSeite, woche:wochenSeite, pokal:pokalSeite, statistik:statistikSeite, planung:planungSeite, winter:winterSeite, sommer:sommerSeite, heimspiele:heimspieleSeite, pokalspiel:pokalspielSeite, vorstand:vorstandSeite, presse:presseSeite, privat:privatSeite};
  main.innerHTML = probeBand() + reiterTeil() + planungsRueckweg() + winterRueckweg() + sommerRueckweg() + wochenRueckweg() + zurueckTipp() + (seiten[ansicht]||buero)();
}

function startSeite(){
  const lokal = lokalLaden();
  const rolle = n => n>=72 ? 'Spitzenklub' : n>=66 ? 'Mittelfeld' : 'Außenseiter';
  return `<div class="band titel">${titelBild()}<h1>Fußballmanager</h1><p>Such dir einen von achtzehn fiktiven Klubs aus, stell deine Elf auf und coach sie durch 34 Spieltage.</p></div>
  ${lokal?`<button class="gross" data-akt="fortsetzen">Fortsetzen: ${esc(vereinVon(lokal,lokal.eigen).name)}, Saison ${saisonText(lokal.saison)}</button>`:''}
  <h2 style="margin-top:18px">Neues Spiel</h2>
  ${mehrModus ? mehrTeil() : `<button class="knopf" data-akt="mehrAn" style="width:100%;margin-bottom:10px">${symbol('leute')}Zu mehreren an einem Gerät spielen</button>
  <div class="reihe" style="margin-bottom:8px"><select id="stufeStart" aria-label="Schwierigkeit">${Object.keys(STUFE).map(k=>`<option value="${k}" ${k===stufeStart?'selected':''}>Schwierigkeit: ${STUFE[k]}</option>`).join('')}</select></div>
  <p class="leise">Leicht gibt deiner Mannschaft 7 % mehr Stärke, Schwer nimmt ihr 7 %. Lässt sich später unter Optionen ändern.</p>`}
  ${mehrModus?'':'<h3>Welchen Verein übernimmst du?</h3>'}
  ${['Spitzenklub','Mittelfeld','Außenseiter'].map(g=>`<p class="leise" style="margin:14px 0 6px;font-weight:600">${{Spitzenklub:'Spitzenklubs',Mittelfeld:'Mittelfeld',Außenseiter:'Außenseiter'}[g]}</p><div class="wahl">${VEREINE.map(([n,k,niv,pl],i)=>rolle(niv)!==g?'':`<button data-neu="${i}" ${mehrModus && (neuListe.some(x=>x.idx===i) || neuListe.length>=BALANCE.managerMax)?'disabled':''}>${wappen({name:n,kurz:k},'mittel')}<span><b>${esc(n)}</b><span class="leise">${pl.toLocaleString('de-DE')} Plätze</span></span></button>`).join('')}</div>`).join('')}
  <h3>Spielstand importieren</h3>
  <div class="karte">${importTeil()}</div>`;
}
function importTeil(){
  return `<p class="leise">Datei wählen oder den kopierten Text einfügen.</p>
  <input type="file" id="importDatei" accept=".json,application/json" style="min-height:44px;font-size:16px">
  <textarea id="importText" placeholder="Spielstand hier einfügen"></textarea>
  <div class="reihe" style="margin-top:8px"><button class="knopf voll" data-akt="importText">Text laden</button></div>`;
}

// ----- Mehrere Manager an einem Gerät -----
let mehrModus = false, neuListe = [], neuName = '', neuStufe = 'leicht';
const stufenWahl = (id, wert) => `<select id="${id}" aria-label="Schwierigkeit" style="flex:1 1 180px">${Object.keys(STUFE).map(k=>`<option value="${k}" ${k===wert?'selected':''}>Schwierigkeit: ${STUFE[k]}</option>`).join('')}</select>`;
const mensch = vid => mehrere(S) && istMensch(S,vid) ? ` <span class="mname">${esc(managerName(S, managerIdx(S,vid)))}</span>` : '';
const werSpielt = sp => managerImSpiel(S, sp).map(i=>esc(managerName(S,i))).join(' und ');
function mehrTeil(){
  const voll = neuListe.length>=BALANCE.managerMax;
  return `<div class="karte"><h3 style="margin-top:0">Mehrere Manager an einem Gerät</h3>
    <p class="leise">Jeder führt einen eigenen Verein in derselben Liga, ihr reicht das Gerät weiter. Name und Schwierigkeit eingeben, dann unten den Verein antippen. Bis zu ${BALANCE.managerMax} Manager. Die Schwierigkeit gilt je Manager, so könnt ihr Unterschiede ausgleichen.</p>
    ${neuListe.map((x,i)=>`<div class="reihe" style="justify-content:space-between;margin-bottom:6px"><span>${wappen({name:VEREINE[x.idx][0],kurz:VEREINE[x.idx][1]})} <b>${esc(x.name)}</b> · ${esc(VEREINE[x.idx][0])} · ${STUFE[x.stufe]}</span><button class="knopf" data-mraus="${i}">Entfernen</button></div>`).join('')}
    ${voll?'':`<div class="reihe"><input type="text" id="neuName" maxlength="20" placeholder="Name von Manager ${neuListe.length+1}" aria-label="Name" value="${esc(neuName)}" style="flex:1 1 180px">${stufenWahl('neuStufe', neuStufe)}</div>`}
    ${neuListe.length>=2?`<button class="gross" data-akt="mehrStart">Spiel mit ${neuListe.length} Managern starten</button>`:''}
    <button class="knopf" data-akt="mehrAus" style="margin-top:8px">Doch allein spielen</button></div>`;
}
function uebergabeSeite(){
  const sp = liveSpiel(S), duell = duellLive(S), name = esc(managerName(S,S.aktiv)), v = vereinVon(S,S.eigen);
  const was = duell ? `${anlass()}, direktes Duell: ${vname(sp.h)} gegen ${vname(sp.g)}. Setzt euch zusammen, ihr coacht beide an diesem Gerät.`
    : sp ? `Dein Spiel, ${anlass()}: ${vname(sp.h)} gegen ${vname(sp.g)}.`
    : pokalDran(S) ? `Dein Büro vor dem Pokalspiel (${POKALRUNDE[S.pokal.runde]}).` : S.spieltag>SPIELTAGE ? 'Die Saison ist beendet. Zeit für Urlaub, Verträge und Transfers in der Sommerpause.' : winterOffen(S) ? 'Winterpause: Urlaub, Trainingslager und Testspiele planen.' : `Dein Büro vor dem ${S.spieltag}. Spieltag.`;
  return `<div class="uebergabe tafel">${duell ? wp(sp.h)+wp(sp.g) : wappen(v)}<p class="leise">Gerät weitergeben an</p><h1>${duell ? werSpielt(sp) : name}</h1>${duell?'':`<p><b>${esc(v.name)}</b></p>`}<p>${was}</p>
    <button class="gross" data-akt="uebernehmen">${duell ? 'Wir sind bereit' : `Ich bin ${name}`}</button></div>`;
}
// Knöpfe am Ende der eigenen Woche: weiter zum nächsten Büro oder Anpfiff
function zugKnoepfe(){
  const j = naechsterImBuero(S);
  const da = wocheBereit(S), fertig = j!==undefined ? `Fertig, weiter an ${esc(managerName(S,j))}` : 'Fertig, Anpfiff';
  return `${da ? `<button class="gross" data-akt="zugFertig">${fertig}</button>` : wochenStartKnopf()}
    <button class="knopf" data-akt="zugOhne" style="width:100%">Fertig, mein Spiel ohne Liveticker rechnen</button>`;
}
function mitspielerKarte(tab){
  if(!mehrere(S)) return '';
  return `<div class="karte"><h3 style="margin-top:0">Mitspieler</h3><table>${tab.map((r,i)=>istMensch(S,r.id)?`<tr class="${r.id===S.eigen?'eigen':''}"><td class="r">${i+1}.</td><td><b>${esc(managerName(S,managerIdx(S,r.id)))}</b><br><span class="leise">${wp(r.id)}${vname(r.id)}</span></td><td class="r"><b>${r.pkt}</b> Pkt</td></tr>`:'').join('')}</table></div>`;
}
function mitspielerOptionen(){
  const frei = S.vereine.filter(v=>!istMensch(S,v.id)).sort((a,b)=>a.name.localeCompare(b.name,'de')), geht = !amSpieltag(S);
  return `<div class="karte"><h3>Mitspieler</h3>
    <p class="leise">Mehrere Manager an einem Gerät: Jeder führt einen eigenen Verein, ihr reicht das Gerät weiter. Wer einsteigt, übernimmt einen Verein vom Computer.</p>
    <div class="reihe" style="margin-bottom:8px"><input type="text" id="ichName" maxlength="20" placeholder="Dein Name" aria-label="Dein Name" value="${esc(S.manager[S.aktiv].name)}" style="flex:1 1 180px"></div>
    ${S.manager.map((m,i)=>i===S.aktiv?'':`<div class="reihe" style="justify-content:space-between;margin-bottom:6px"><span><b>${esc(managerName(S,i))}</b> · ${vname(m.verein)}</span><button class="knopf" data-mweg="${i}" ${geht?'':'disabled'}>Steigt aus</button></div><div id="mwegBest${i}"></div>`).join('')}
    ${!geht?'<p class="leise">Ein- und Aussteigen geht nach dem Spiel wieder.</p>':S.manager.length<BALANCE.managerMax?`<div class="reihe"><input type="text" id="mName" maxlength="20" placeholder="Name des Mitspielers" aria-label="Name des Mitspielers" style="flex:1 1 180px">
      <select id="mVerein" aria-label="Verein" style="flex:1 1 200px">${frei.map(v=>`<option value="${v.id}">${esc(v.name)}</option>`).join('')}</select>${stufenWahl('mStufe','leicht')}
      <button class="knopf voll" data-akt="mHinzu">Einsteigen lassen</button></div>`:''}</div>`;
}

const naechstesSpiel = () => spielVon(S, S.eigen);
const monatVon = t => datumVon(S, Math.max(1,t)).getUTCMonth();
const ausgang = sp => { const e = sp.h===S.eigen ? heimDiff(sp) : -heimDiff(sp); return e>0?'S':e<0?'N':'U'; };
const prozent = x => Math.round(x*100)+' %';

// Wer in der Elf fehlt, dazu die Wege zu Aufstellung und Gegner
function ausfallTeil(){
  const v = vereinVon(S,S.eigen), m = spielerMap(S), fehlen = v.elf.map(id=>m[id]).filter(p=>p && fehltHeute(p));
  return `${fehlen.length ? `<p class="minus" style="font-weight:600">In deiner Elf fehlen: ${fehlen.map(p=>`${esc(p.vorname)} ${esc(p.name)} (${p.sperre>0?'gesperrt':'verletzt'})`).join(', ')}. Stellst du nicht um, rückt beim Anpfiff der beste Ersatz auf seiner Position nach.</p>` : ''}
    <div class="reihe"><button class="knopf ${fehlen.length?'voll':''}" data-nav="elf">Aufstellung anpassen</button><button class="knopf" data-nav="gegner">${stabVon(S).scout?'Scoutbericht':'Gegner ansehen'}</button></div>`;
}
// Woche starten, Spiel anpfeifen oder das Gerät weitergeben, je nachdem, was als Nächstes dran ist
function spielKnoepfe(){
  if(winterOffen(S)) return winterKnoepfe();
  if(mehrere(S)) return zugKnoepfe();
  return wocheBereit(S) ? `<button class="gross" data-akt="anpfiff">Anpfiff</button>
      <button class="knopf" data-akt="sofort" style="width:100%">Ohne Liveticker sofort spielen</button>` : `${wochenStartKnopf()}
      <button class="knopf" data-akt="sofort" style="width:100%">Woche und Spiel ohne Halt durchspielen</button>`;
}
function vglZeile(titel, a, b, max){
  const w = x => Math.round(begrenzt(x/max,0,1)*100);
  const f1 = x => x.toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1});
  return `<div class="vgl"><small>${titel}</small><span><b>${f1(a)}</b></span><span class="l"><i style="width:${w(a)}%"></i></span><span class="rr"><i style="width:${w(b)}%"></i></span><span><b>${f1(b)}</b></span></div>`;
}
function scoutKarte(r){
  const st = stabVon(S).scout;
  if(!st) return `<div class="karte"><p class="leise">Ein Scout zeigt dir die voraussichtliche Aufstellung des Gegners und empfiehlt eine Taktik. Er bemerkt auch oft, wenn der Gegner von seiner üblichen Spielweise abweichen will.</p><button class="knopf" data-nav="stab">Personal</button></div>`;
  const reihen = {AB:'Abwehr', MF:'Mittelfeld', ST:'Angriff'}, schnitt = pos => { const ps = r.G.elf.filter(p=>GRUPPE[r.G.rolle[p.id]]===pos); return ps.length ? ps.reduce((a,p)=>a+heute(p)*eignung(p,r.G.rolle[p.id]),0)/ps.length : 99; };
  const schwach = Object.keys(reihen).sort((a,c)=>schnitt(a)-schnitt(c))[0];
  const e = scoutEmpfehlung(S), T = e && e.tk;
  const empf = e ? `<p><b>Empfehlung:</b> ${TAKTIK.sw[T.sw]}, ${+T.pr===0?'normales Pressing':TAKTIK.pr[T.pr]}, Ausrichtung ${AUSRICHTUNG[T.ausrichtung]}${st>=3?`, Abseitsfalle ${TAKTIK.af[T.af]}, Einsatz ${TAKTIK.ei[T.ei]}${T.md?`, Manndeckung gegen ${pname(spielerMap(S)[T.md])}`:''}`:''}.</p>
    ${e.prog[0]-e.progJetzt[0]<0.005 && e.progJetzt[2]-e.prog[2]<0.005 ? '<p class="plus">Deine aktuelle Taktik entspricht schon der Empfehlung.</p>' : `<p class="leise">Sieg damit ${prozent(e.prog[0])} statt ${prozent(e.progJetzt[0])}, Niederlage ${prozent(e.prog[2])} statt ${prozent(e.progJetzt[2])}.</p>
    <button class="knopf voll" data-akt="tkUebernehmen">Empfehlung übernehmen</button>`}` : `<p class="leise">Ab dem Chefscout gibt es auch eine Taktikempfehlung.</p>`;
  return `<div class="karte"><h3 style="margin-top:0">Scoutbericht von ${STAB.scout.namen[st-1]}</h3>
    ${r.mensch?'':`<p class="leise">Eine Vermutung, keine Gewissheit: ${STAB.scout.namen[st-1]} liegt in etwa ${scoutQuote(st)} von 100 Spielen richtig. Ob der Gegner wirklich so antritt, siehst du beim Anpfiff.</p>`}
    <p class="leise" style="text-align:center">Voraussichtliche Aufstellung ${esc(r.g.kurz)}, ${r.formation}. Langes Drücken zeigt das Profil.</p>
    ${feldAufstellung(r.G.elf, r.G.rolle, p=>`data-sid="${p.id}"`, null)}
    <p>Schwächster Mannschaftsteil: <b>${reihen[schwach]}</b> (im Schnitt ${sk1(schnitt(schwach))}).</p>${empf}</div>`;
}
function gegnerTipps(r){
  const tipps = [], ab = +r.formation[0];
  if(r.tk.sw==='kurzpass') tipps.push('Gegen ihr Kurzpassspiel hilft hohes Pressing.');
  if(r.tk.sw==='konter') tipps.push('Sie lauern auf Konter: kein hohes Pressing, eine eingespielte Abwehr mit Abseitsfalle hilft.');
  if(r.tk.pr==1) tipps.push('Sie pressen hoch, Konter treffen sie, Kurzpassspiel leidet.');
  if(r.tk.pr==-1) tipps.push('Sie stehen tief, Flügelspiel kann helfen.');
  if(ab<=3) tipps.push('Mit Dreierkette sind sie über die Flügel verwundbar.'); else if(ab>=5) tipps.push('Gegen ihre Fünferkette bringt Flügelspiel wenig.');
  const dA = r.W.sf.aussen/Math.max(1,r.G.sf.hinten), dZ = r.W.sf.zentrum/Math.max(1,r.G.sf.zentrum);
  if(dA>1.05) tipps.push('Deine Außen sind ihren Gegenspielern überlegen, das spricht für Flügelspiel.');
  if(dZ>1.05) tipps.push('Im Zentrum bist du stärker, das spricht für Kurzpassspiel.'); else if(dZ<0.95) tipps.push('Im Zentrum sind sie stärker, Kurzpassspiel fällt dort schwer.');
  if(r.ausG>0) tipps.push('Sie spielen offensiv, das öffnet Räume für Konter, solange du nicht selbst aufrückst.');
  if(r.G.sf.kraftA>r.W.sf.kraftD*1.05) tipps.push('Ihr Angriff ist stärker als deine Abwehr: Offensive Ausrichtung und hohes Pressing öffnen ihnen hinten Räume.');
  const star = r.G.elf.filter(p=>p.pos!=='TW').sort((a,c)=>((c.sn||[0,0])[1]-(a.sn||[0,0])[1]) || heute(c)-heute(a))[0];
  if(star) tipps.push(`Kandidat für Manndeckung: ${esc(star.vorname)} ${esc(star.name)} (${star.pos}, ${(star.sn||[0,0])[1]} Tore).`);
  return tipps;
}
function gegnerSeite(){
  const r = gegnerBericht(S); if(!r) return '<p>Kein Spiel angesetzt.</p>';
  const tab = tabelle(S), gp = tab.findIndex(x=>x.id===r.gid)+1, gt = tab[gp-1], klein = r.g.liga; // Unterklassige stehen in keiner Tabelle
  const hinweis = [];
  if(r.W.A > r.G.D*1.05) hinweis.push('Unser Angriff ist ihrer Abwehr überlegen.'); else if(r.W.A < r.G.D*0.95) hinweis.push('Ihre Abwehr ist stärker als unser Angriff.');
  if(r.G.A > r.W.D*1.05) hinweis.push('Ihr Angriff ist gefährlicher als unsere Abwehr stabil ist. Eine defensivere Ausrichtung kann helfen.');
  else if(r.G.A < r.W.D*0.95) hinweis.push('Unsere Abwehr sollte ihren Angriff im Griff haben.');
  const teil = t => ({abwehr:'Abwehr', mittelfeld:'Mittelfeld', angriff:'Angriff'})[t];
  const tipps = gegnerTipps(r);
  return `<div class="band kopf">${wappen(r.g)}<div><p>${anlass()} · ${ortText(r.sp)}</p><h1>${esc(r.g.name)}</h1></div><div class="rang">${klein ? `<b>${esc(klein)}</b>` : `<b>${gp}.</b>${gt.pkt} Punkte`}</div></div>
  ${r.mensch?`<div class="karte warn">Direktes Duell mit ${esc(managerName(S,managerIdx(S,r.gid)))}. Die Taktik kennt hier niemand: Der Bericht zeigt die beste Elf in der zuletzt gewählten Formation und rechnet mit neutraler Taktik.</div>`:''}
  <div class="raster">
    <div class="karte">${klein ? `<p class="leise">${ortText(r.sp)} · ${esc(klein)}</p><p>${r.g.plaetze.toLocaleString('de-DE')} Plätze, und heute ist jeder besetzt. Für sie ist es das Spiel des Jahres.</p>` : `<p class="leise">${ortText(r.sp)} · Platz ${gp} · Kaderstärke Rang ${kaderRang(S,r.gid)}</p><p>${gt.pkt} Punkte, ${gt.tp}:${gt.tm} Tore</p>`}
      <p style="margin-top:8px">${r.letzte.length?r.letzte.map(x=>`<span class="marke ${x.e}" title="${x.erg}">${x.e}</span>`).join(''):'<span class="leise">Noch keine Spiele</span>'}</p>
      ${r.letzte.length?`<p class="leise">${r.letzte.map(x=>`${x.erg} gegen ${esc(vereinVon(S,x.geg).kurz)}`).join(' · ')}</p>`:''}</div>
    <div class="karte"><p class="leise">${r.mensch?'Voraussichtliche Spielweise':stabVon(S).scout?'Vermutete Spielweise laut Scout':'So spielen sie meistens'}</p><p class="zahl" style="font-size:30px">${r.formation}</p><p>Grundausrichtung ${AUSRICHTUNG[r.ausG]}, ${TAKTIK.sw[r.tk.sw]}. Pressing: ${TAKTIK.pr[r.tk.pr]}, Abseitsfalle: ${TAKTIK.af[r.tk.af]}, Einsatz: ${TAKTIK.ei[r.tk.ei]}.</p>
      ${r.mensch?'':'<p class="leise">Liegt der Gegner hinten, stellt er ab der 60. Minute offensiver und presst ab der 75. Minute.</p>'}${tipps.length?`<p><b>Tipps:</b> ${tipps.join(' ')}</p>`:''}</div>
    <div class="karte"><p class="leise">Prognose mit deiner aktuellen Elf und Taktik</p>
      <div class="dreier"><i style="flex:${r.prognose[0]};background:var(--gruen)"></i><i style="flex:${r.prognose[1]};background:var(--linie)"></i><i style="flex:${r.prognose[2]};background:var(--rot)"></i></div>
      <div class="reihe" style="justify-content:space-between;margin-top:6px"><span><b class="zahl" style="font-size:30px">${prozent(r.prognose[0])}</b><br>Sieg</span><span><b class="zahl" style="font-size:30px">${prozent(r.prognose[1])}</b><br>${istPokal(r.sp)?'Verlängerung':'Remis'}</span><span><b class="zahl" style="font-size:30px">${prozent(r.prognose[2])}</b><br>Niederlage</span></div>
      <p class="leise">Erwartete Tore ${r.xIch.toFixed(1)} zu ${r.xGeg.toFixed(1)}</p></div>
  </div>
  ${scoutKarte(r)}
  <div class="karte"><div class="reihe" style="justify-content:space-between"><b>${wp(S.eigen)} Wir</b><b>${esc(kurzname(r.g, S.vereine))} ${wappen(r.g)}</b></div>
    ${vglZeile('Teamstärke (Summe der Elf)', teamSumme(r.W.elf), teamSumme(r.G.elf), 150)}${vglZeile('Angriff', skW(r.W.A), skW(r.G.A), 15)}${vglZeile('Abwehr', skW(r.W.D), skW(r.G.D), 15)}
    ${vglZeile('Unsere Außen gegen ihre Außenverteidiger', skW(r.W.sf.aussen), skW(r.G.sf.hinten), 15)}${vglZeile('Unsere Außenverteidiger gegen ihre Außen', skW(r.W.sf.hinten), skW(r.G.sf.aussen), 15)}${vglZeile('Zentrum (DM und OM)', skW(r.W.sf.zentrum), skW(r.G.sf.zentrum), 15)}
    ${['abwehr','mittelfeld','angriff'].map(t=>vglZeile('Eingespielt '+teil(t), r.W.eing[t].wert, r.G.eing[t].wert, 100)).join('')}
    ${vglZeile('Frische der Elf', r.W.elf.reduce((a,p)=>a+p.frische,0)/Math.max(1,r.W.elf.length), r.G.elf.reduce((a,p)=>a+p.frische,0)/Math.max(1,r.G.elf.length), 100)}
    ${hinweis.length?`<p>${hinweis.join(' ')}</p>`:''}
  </div>
  <div class="karte"><p class="leise">Schiedsrichter</p><p>${schiriText(schiriVon(S, r.sp))}</p><p class="leise">Ein strenger Schiedsrichter verteilt mehr Karten, hoher Einsatz und hohes Pressing erhöhen das Risiko zusätzlich. Ein unsicherer Schiedsrichter nimmt eher Tore zurück oder gibt strittige Elfmeter.</p></div>
  ${(a=>a.length?`<div class="karte"><p class="leise">Beim Gegner fehlen</p><p>${a.map(p=>`${esc(p.vorname)} ${esc(p.name)} (${p.pos}, ${sk(p.staerke)}, ${p.sperre>0?'gesperrt':'verletzt'})`).join(', ')}</p></div>`:'')(spielerVon(S,r.gid).filter(fehltHeute))}
  <h3>Schlüsselspieler</h3><div class="karte liste">${r.schluessel.map(p=>`<div class="zeile" data-sid="${p.id}" style="grid-template-columns:40px minmax(0,1fr) auto">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · ${esc(p.charakter)} · Form ${vz(p.form)}</span><br><span class="info">${statText(p)}</span></span><span class="st">${sk(heute(p))}<small>heute</small></span></div>`).join('')}</div>
  <div class="reihe">${klein?'':`<button class="knopf" data-sverein="${r.gid}">Statistik des Gegners</button>`}</div>`;
}

function berichtSeite(){
  const b = S.bericht; if(!b) return '<p>Kein Bericht vorhanden.</p>';
  if(b.neu && !b.liste.length){ b.neu = false; speichern(); }
  const m = spielerMap(S), liste = b.liste.filter(([id])=>m[id]);
  if(b.gezeigt===undefined) b.gezeigt = liste.length;
  const n = Math.min(b.gezeigt, liste.length), fertig = n>=liste.length;
  const aktuell = n>0 ? liste[n-1] : null;
  const zeileT = ([id,a,neu]) => { const p=m[id]; return `<tr><td>${p.pos}</td><td>${esc(p.vorname)} ${esc(p.name)}</td><td class="r">${p.alter}</td><td class="r">${sk1(a)}</td><td class="r ${neu>a?'plus':neu<a?'minus':''}"><b>${sk1(neu)}${neu!==a?` (${neu>a?'+':'−'}${(Math.abs(skW(neu)-skW(a))).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})})`:''}</b></td></tr>`; };
  let karte = '';
  if(aktuell){
    const [id,a,neu,schichten] = aktuell, p = m[id], d = neu-a;
    karte = `<div class="karte aufdeck ${d>0?'auf':d<0?'ab':''}"><p class="leise">${n} von ${liste.length}</p><p><span class="pos ${GRUPPE[p.pos]}" style="display:inline-block;width:40px">${p.pos}</span> <b>${esc(p.vorname)} ${esc(p.name)}</b>, ${p.alter} Jahre, Talent ${sterne(p)}</p>
      <p class="zahl ${d>0?'plus':d<0?'minus':''}">${sk1(a)} → ${sk1(neu)}</p><p><b>${d>0?`Aufwertung +${(skW(neu)-skW(a)).toLocaleString('de-DE',{maximumFractionDigits:1})}`:d<0?`Abwertung −${(skW(a)-skW(neu)).toLocaleString('de-DE',{maximumFractionDigits:1})}`:'Keine Veränderung'}</b></p>${schichten?`<p class="leise">Mit ${schichten} ${schichten===1?'Extraschicht':'Extraschichten'} im Individualtraining</p>`:''}</div>`;
  } else if(liste.length) karte = `<div class="karte aufdeck"><p>${liste.length} Spieler warten auf ihre Bewertung.</p></div>`;
  return `<h2>${esc(b.titel)}</h2>
  ${b.teile?b.teile.map(([t,xs])=>`<div class="karte"><h3>${esc(t)}</h3>${xs.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`).join(''):''}
  ${b.jugend?'<button class="knopf" data-nav="jugend" style="width:100%">Zur Jugend</button>':''}
  ${b.texte?b.texte.map(t=>`<div class="karte">${esc(t)}</div>`).join(''):''}
  ${karte}
  ${liste.length && !fertig?`<button class="gross" data-akt="aufdecken">${n?'Nächster Spieler':'Ersten Spieler aufdecken'}</button><button class="knopf" data-akt="alleAufdecken" style="width:100%">Alle aufdecken</button>`:''}
  ${liste.length && (n>1||fertig)?`<div class="karte" style="padding:6px 10px;margin-top:12px"><table><thead><tr><th>Pos</th><th>Name</th><th class="r">Alter</th><th class="r">vorher</th><th class="r">jetzt</th></tr></thead><tbody>${liste.slice(0,n).reverse().map(zeileT).join('')}</tbody></table></div>`:''}
  ${b.jugend?'':`<p class="leise">Junge Spieler mit Talent und Spielpraxis legen zu, ab etwa 30 Jahren geht es bergab. Ehrgeizige Spieler entwickeln sich schneller. Die Sterne zeigen, wie stark ein Spieler werden kann.</p>`}
  ${fertig||!liste.length?`<button class="gross" data-nav="buero">Zurück ins Büro</button>`:''}`;
}

const teamSumme = elf => Math.round(elf.reduce((a,p)=>a+skW(heute(p)),0));
const sfText = p => Object.entries(p.sf||{}).map(([k,v])=>`${SF[k][0]} ${'★'.repeat(v)}`).join(', ');
const punkte = n => '●'.repeat(n)+'○'.repeat(5-n);
const STRENGE = ['','lässt viel laufen','großzügig','normal','streng','sehr kleinlich'], KOMPETENZ = ['','unsicher, oft Fehlentscheidungen','wackelig','solide','souverän','Spitzenklasse'];
const schiriText = r => `<b>${esc(r.name)}</b>: Strenge ${punkte(r.strenge)} (${STRENGE[r.strenge]}), Kompetenz ${punkte(r.kompetenz)} (${KOMPETENZ[r.kompetenz]})`;
const statusText = p => p.sperre>0 ? ` · <span class="minus">gesperrt (${p.sperre} Sp.)</span>` : p.verl>0 ? ` · <span class="minus">verletzt (${p.verl} Sp.)</span>` : p.rf ? ` · <span class="${p.rf.r>=0.15?'minus':'U'}">Rückfallgefahr</span>` : (p.gelb||0)%BALANCE.gelbSperre===BALANCE.gelbSperre-1 ? ` · <span class="U">${p.gelb} Gelbe</span>` : '';
function tickerText(e, sp, m){
  const [min, typ, s] = e, kurz = esc(vereinVon(S, s ? sp.g : sp.h).kurz);
  const fuell = (t, p) => esc(t).replace(/\{P\}/g, pname(m[p])).replace('{Q}', pname(m[e[7]])).replace('{T}', kurz).replace('{S}', `${e[5]}:${e[6]}`);
  if(typ==='tor') return `<b>${fuell(stdText(e) || TEXTE.tor[e[4]||0], e[3])}</b> <span class="leise">(${kurz})</span>`;
  if(typ==='chance') return `${fuell(stdText(e) || TEXTE.chance[e[4]||0], e[3])} <span class="leise">(${kurz})</span>`;
  if(typ==='szene') return `<span class="leise">${fuell(stdText(e) || [...TEXTE.szene, ...TEXTE.trocken][e[4]||0], e[3])}</span>`;
  if(typ==='taktik') return `${kurz} stellt um auf ${AUSRICHTUNG[e[3]]}.`;
  if(typ==='formation') return `${kurz} stellt die Formation um: ${esc(e[3])}.`;
  if(typ==='tk') return `${kurz} ${esc(e[3])}.`;
  if(typ==='karte') return e[4]==='g' ? `<span class="U">Gelb</span> für ${pname(m[e[3]])} nach einem harten Einsteigen. <span class="leise">(${kurz})</span>`
    : e[4]==='gr' ? `<b class="N">Gelb-Rot</b> für ${pname(m[e[3]])}! ${kurz} muss mit einem Mann weniger weitermachen.`
    : `<b class="N">Glatt Rot</b> für ${pname(m[e[3]])}! Eine Notbremse, der Schiedsrichter zögert keine Sekunde.`;
  if(typ==='verl') return `${pname(m[e[3]])} ${e[5]?'greift sich an die alte Verletzung':'bleibt verletzt liegen'} und muss raus. <span class="leise">(${kurz}, fällt ${e[4]===1?'ein Spiel':e[4]+' Spiele'} aus)</span>`;
  if(typ==='aberkannt') return `${pname(m[e[3]])} trifft, doch der Schiedsrichter nimmt das Tor zurück. Eine fragwürdige Entscheidung! <span class="leise">(${kurz})</span>`;
  if(typ==='elfer' && e[7]==='foul') return e[4] ? `<b>Foul im Strafraum, Elfmeter! ${pname(m[e[3]])} verwandelt zum ${e[5]}:${e[6]}.</b> <span class="leise">(${kurz})</span>` : `Elfmeter für ${kurz} nach einem klaren Foul, doch ${pname(m[e[3]])} scheitert!`;
  if(typ==='elfer') return e[4] ? `<b>Elfmeter nach einem Fall im Strafraum, sehr umstritten. ${pname(m[e[3]])} verwandelt zum ${e[5]}:${e[6]}.</b> <span class="leise">(${kurz})</span>` : `Umstrittener Elfmeter für ${kurz}, doch ${pname(m[e[3]])} scheitert vom Punkt!`;
  if(typ==='elfmeter') return e[4] ? `<b>${pname(m[e[3]])} trifft, ${e[5]}:${e[6]}.</b> <span class="leise">(${kurz})</span>` : `${pname(m[e[3]])} verschießt! Es bleibt beim ${e[5]}:${e[6]}. <span class="leise">(${kurz})</span>`;
  if(typ==='wechsel') return `Wechsel ${kurz}: ${pname(m[e[4]])} kommt für ${pname(m[e[3]])}.`;
  return `<b>${esc(e[2])}</b>`;
}

function taktikWahl(T){
  const sel = (key, werte) => `<select data-tk="${key}" aria-label="${TAKTIK_NAME[key]}" style="flex:1 1 220px">${Object.keys(werte).map(w=>`<option value="${w}" ${String(T[key])===w?'selected':''}>${TAKTIK_NAME[key]}: ${werte[w]}</option>`).join('')}</select>`;
  return `<div class="reihe">${sel('sw',TAKTIK.sw)}${sel('pr',TAKTIK.pr)}${sel('af',TAKTIK.af)}${sel('ei',TAKTIK.ei)}<button class="knopf" style="flex:1 1 220px" ${S.live ? 'data-livesicht="deckung"' : 'data-nav="deckung"'}>${deckAnzahl(T)} ›</button>${anwKnopf(T)}</div>`;
}
const TAKTIK_HILFE = `<p><b>Taktik:</b> Konter lohnt gegen offensive und hoch pressende Gegner, aber nur, wenn du selbst nicht aufrückst: Offensive Ausrichtung und hohes Pressing nehmen dir den Raum dafür. Beides öffnet außerdem hinten Räume, je stärker der gegnerische Angriff deiner Abwehr überlegen ist. Auf Augenhöhe kostet es nichts extra. Kurzpassspiel ist stark, leidet aber unter Pressing. Flügelspiel hilft gegen Dreierketten und tief stehende Teams, gegen eine Fünferkette kaum. Es lebt davon, dass deine Außen (LM, RM, LA, RA) stärker sind als die gegnerischen Außenverteidiger. Kurzpassspiel braucht ein starkes Zentrum (DM, OM). Hohes Pressing stört Kurzpassspiel, wird aber ausgekontert und kostet Frische. Die Abseitsfalle braucht eine eingespielte Abwehr (ab 70), dann ist sie stark gegen Konter, sonst ein Risiko. Hoher Einsatz bringt in Angriff und Abwehr etwas mehr, die Spieler ermüden aber schneller. Raum- und Manndeckung stellst du unter „Deckung“ je Spieler ein, Laufwege, Einsatz und Spiel am Ball unter „Anweisungen“.</p>`;

const MALUS_HILFE = `Eine Nebenposition kostet ${Math.round(BALANCE.malusNeben*100)} % Stärke, eine verwandte Position ${Math.round(BALANCE.malusNah*100)} %, eine entfernt verwandte ${Math.round(BALANCE.malusMittel*100)} %, eine fremde ${Math.round(BALANCE.malusFremd*100)} %. Linkes und rechtes Mittelfeld spielen Linksaußen und Rechtsaußen ohne Verlust.`;
const xgText = x => x.toLocaleString('de-DE',{minimumFractionDigits:2, maximumFractionDigits:2});
function feldSVG(strecken){
  const bahn = [0,1,2,3,4].map(i=>`<rect y="${i*18}" width="68" height="9" fill="#2d9155"/>`).join('')+[0,1,2,3].map(i=>`<rect x="${i*17}" width="8.5" height="90" fill="#fff" opacity=".035"/>`).join('');
  return `<svg viewBox="0 0 68 90" ${strecken?'preserveAspectRatio="none"':''} aria-hidden="true"><rect width="68" height="90" fill="#1d7f49"/>${bahn}<defs><radialGradient id="feldlicht" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="#f2ffe0" stop-opacity=".2"/><stop offset=".5" stop-color="#f2ffe0" stop-opacity="0"/><stop offset="1" stop-color="#001a0c" stop-opacity=".5"/></radialGradient></defs><rect width="68" height="90" fill="url(#feldlicht)"/><g fill="none" stroke="#ffffffb0" stroke-width="0.45">
    <rect x="2" y="2" width="64" height="86"/><line x1="2" y1="45" x2="66" y2="45"/><circle cx="34" cy="45" r="8"/><path d="M28 16A8 8 0 0 0 40 16M28 74A8 8 0 0 1 40 74M2 4A2 2 0 0 0 4 2M64 2A2 2 0 0 0 66 4M2 86A2 2 0 0 1 4 88M64 88A2 2 0 0 1 66 86"/>
    <rect x="15" y="2" width="38" height="14"/><rect x="25" y="2" width="18" height="5"/><rect x="15" y="74" width="38" height="14"/><rect x="25" y="83" width="18" height="5"/></g><g fill="#ffffffb0"><circle cx="34" cy="45" r=".7"/><circle cx="34" cy="12" r=".6"/><circle cx="34" cy="78" r=".6"/></g></svg>`;
}
// Elf als Spielfeld: Torwart unten, Sturm oben; attr(p) liefert das Tipp-Attribut, der Balken zeigt die Frische, das Schild den Platz
// gewaehlt: ID oder Liste von IDs, die gelb markiert werden
// k: eigene Ordnung (js/raum.js), dann lassen sich die Spieler verschieben. ort: verschobene Spieler einer fremden Elf, nur zur Anzeige
function feldAufstellung(elf, rolle, attr, gewaehlt, frei, k, ort){
  ort = k ? k.ort : ort || {};
  const orte = {...grundOrte([...elf.map(p=>[p.id, stammplatz(rolle, ort, p)]), ...(frei||[]).map((r,i)=>['platz:'+i, r])])}; elf.forEach(p=>{ if(ort[p.id]) orte[p.id] = ort[p.id]; });
  const leer = (frei||[]).map((r,i)=>`<button class="mk leer ${gewaehlt==='platz:'+r?'an':''}" ${ortStil(orte['platz:'+i])} data-platz="${r}" aria-label="Freier Platz: ${POSITION[r]}"><b>+</b><span class="schild"><i>${r}</i></span></button>`).join('');
  const mk = elf.map(p=>{ const mix = mischungVon(p, rolle, ort), r = platzName(mix), e = eignungFeld(p, rolle, ort), fr = fehltHeute(p) ? 'l' : p.frische>=70 ? '' : p.frische>=50 ? 'm' : 'l';
    return `<button class="mk ${[].concat(gewaehlt).includes(p.id)?'an':''}" ${ortStil(orte[p.id])} ${attr(p)} ${k && !imTor(k,p.id) ? `data-zieh="${p.id}"` : ''} aria-label="${esc(p.vorname)} ${esc(p.name)}, ${mix[0][0]===r ? POSITION[r] : r}${e<1?`, gelernt ${POSITION[p.pos]}`:''}">${trikot(vereinVon(S,p.verein), fehltHeute(p)?'–':sk(heute(p)*e))}<span class="schild"><i class="${e<1-BALANCE.malusNeben-0.001?'fremd':''}">${r}</i><span>${esc(p.name)}</span></span><span class="fr ${fr}"><i style="width:${fehltHeute(p)?100:Math.round(p.frische)}%"></i></span>${k ? anwMarke(k, p) : ''}</button>`; }).join('');
  return `<div class="feld">${feldSVG()}${k && raumZeigen ? raumBild(k) : ''}${leer}${mk}</div>`;
}
const malusText = (p, r) => { const e = eignung(p,r); return e===1 ? '' : `<span class="${e<1-BALANCE.malusNeben-0.001?'U':''}">als ${r} −${Math.round((1-e)*100)} %</span> · `; };
// Heatmap: Anteil der Aktionen je Zone, eigene Angriffsrichtung jeweils nach oben
function heatFeld(hm, titel){
  const summe = hm.reduce((a,b)=>a+b,0)||1, max = Math.max(...hm)/summe, min = Math.min(...hm)/summe, spanne = Math.max(0.01, max-min);
  const zellen = hm.map((v,i)=>{ const dr = Math.floor(i/3), ln = i%3, a = v/summe, y = 2 + (2-dr)*86/3, x = 2 + ln*64/3;
    return `<rect x="${x}" y="${y}" width="${64/3}" height="${86/3}" fill="#ff5a28" fill-opacity="${(0.08+0.75*(a-min)/spanne).toFixed(2)}"/><text x="${x+32/3}" y="${y+86/6+2}" text-anchor="middle" font-size="6" fill="#fff" font-weight="700">${Math.round(a*100)}</text>`; }).join('');
  return `<div><p class="leise" style="text-align:center;margin:0 0 4px">${titel}</p><div class="feld"><svg viewBox="0 0 68 90" aria-hidden="true"><rect width="68" height="90" rx="3" fill="#1d7f49"/>${zellen}<g fill="none" stroke="#ffffff88" stroke-width="0.5"><rect x="2" y="2" width="64" height="86"/><line x1="2" y1="45" x2="66" y2="45"/><rect x="15" y="2" width="38" height="14"/><rect x="15" y="74" width="38" height="14"/></g></svg></div></div>`;
}
function heatKarte(hm, kurzWir, kurzSie, text){
  if(!hm) return '';
  return `<div class="karte"><h3 style="margin-top:0">Heatmap ${text}</h3><div class="heat">${heatFeld(hm[0], kurzWir)}${heatFeld(hm[1], kurzSie)}</div>
  <p class="leise">Anteil der Aktionen je Zone in Prozent, Angriffsrichtung jeweils nach oben. Viel Rot im oberen Drittel heißt Druck aufs gegnerische Tor.</p></div>`;
}

// Heimspiele: Besuch und Stimmung direkt unter dem Ergebnis, im laufenden Spiel und im Spielbericht
function rangZeile(sp, z, kap, laune){
  const voll = z>=kap ? 'ausverkauft' : `${Math.min(99, Math.round(z/kap*100))} % ausgelastet`;
  return `<p class="raenge"><span>${z.toLocaleString('de-DE')} Zuschauer</span><span>${voll}</span>${laune===undefined ? '' : `<span>Stimmung <b class="${launeFarbe(laune)}">${STADIONLAUNE(laune)}</b></span>`}</p>`;
}
const mitRaengen = sp => istMensch(S, sp.h) && !sp.neutral;
function liveKopf(){
  const sp = liveSpiel(S), L = S.live.L, min = L.min;
  const stand = min===0 ? 'vor dem Anpfiff' : L.es ? 'Elfmeterschießen' : min===45 && !uhr ? 'Halbzeit' : L.nv && min===90 && !uhr ? 'Vor der Verlängerung' : '';
  const tor = min>0 && sp.tore.some(x=>x[0]===min), bb = L.st && min>0 ? Math.round(L.st.bb[0]/min*100) : 0;
  return `<div class="paar ${uhr&&tor?'jubel':''}"><div>${wp(sp.h,'gross-w')}<b>${vname(sp.h,1)}</b></div><div class="zahl">${sp.th}:${sp.tg}</div><div>${wp(sp.g,'gross-w')}<b>${vname(sp.g,1)}</b></div></div>
    <p class="minute">${stand || min+"'"}${L.es ? ` ${L.es.stand[0]}:${L.es.stand[1]}` : ''}</p>${L.es ? elferPunkte(L) : ''}${mitRaengen(sp) ? rangZeile(sp, besuchLive(S,sp,L), platzAngebot(vereinVon(S,sp.h)), stadionLaune(S,sp,L)) : ''}
    <div class="balken"><i style="width:${Math.round(min/spielLaenge(L)*100)}%"></i></div>
    ${L.st && min>0 ? `<p class="leise mitte" style="margin:6px 0 0">Schüsse ${L.st.sch[0]}:${L.st.sch[1]} · ${L.st.eck ? `Ecken ${L.st.eck[0]}:${L.st.eck[1]} · ` : ''}Ballbesitz ${bb}:${100-bb} % · xG ${xgText((L.st.xg||[0,0])[0])}:${xgText((L.st.xg||[0,0])[1])}</p>` : ''}`;
}
// Tore hervorheben: eigene grün, gegnerische neutral
const torZeile = (e, sp) => e[1]==='tor' || (e[1]==='elfer' && e[4]) ? 'tor'+((e[2] ? sp.g : sp.h)===S.eigen ? '' : ' gegner') : '';
let tippListe = [];
function liveTicker(verdeckt){
  const sp = liveSpiel(S), m = spielerMap(S), t = S.live.L.ticker.slice().reverse();
  tippListe = [];
  const html = t.map((e,i)=>{ const x = tickerText(e, sp, m);
    if(i<(verdeckt||0)){ tippListe.unshift([x, e[1]]); return `<tr class="${torZeile(e, sp)}"><td>${e[1]==='info'?'':tickerZeichen(e)+e[0]+"'"}</td><td class="tippt"></td></tr>`; }
    return `<tr class="${torZeile(e, sp)}"><td>${e[1]==='info'?'':tickerZeichen(e)+e[0]+"'"}</td><td>${x}</td></tr>`; }).join('');
  return `<table class="ticker">${html}</table>`;
}
// Neue Meldungen Buchstabe für Buchstabe aufbauen, danach kurz Zeit zum Lesen; erst dann läuft die Uhr weiter
function tippen(fertig){
  const zellen = [...document.querySelectorAll('#liveTicker td.tippt')].reverse(), liste = tippListe.slice();
  let j = 0;
  const naechste = () => {
    if(!uhr) return;
    if(j>=liste.length || !zellen[j]){ fertig(); return; }
    const [html, typ] = liste[j], zelle = zellen[j], tmp = document.createElement('div');
    tmp.innerHTML = html; const text = tmp.textContent; let k = 0;
    tippT = setInterval(()=>{
      if(!uhr){ clearInterval(tippT); return; }
      k += 2;
      if(k>=text.length){ clearInterval(tippT); tippT = null; zelle.innerHTML = html; zelle.className = ''; j++;
        uhrT = setTimeout(naechste, tempo*(typ==='tor'?3:typ==='info'?1:1.5)); }
      else zelle.textContent = text.slice(0,k);
    }, Math.max(8, tempo/25));
  };
  naechste();
}

// Beim Anpfiff: Hat der Gegner das vor, womit wir gerechnet haben? Später eingeklappt zum Nachschlagen
function vermutungKarte(){
  const r = vermutungPruefen(S); if(!r) return '';
  const m = spielerMap(S), st = stabVon(S).scout, wer = st ? STAB.scout.namen[st-1] : '', L = S.live.L;
  const titel = {formation:'Formation', sw:'Spielweise', pr:'Pressing', aus:'Ausrichtung'}, wort = {formation:x=>x, sw:x=>TAKTIK.sw[x], pr:x=>TAKTIK.pr[x], aus:x=>AUSRICHTUNG[x]};
  const namen = ids => ids.map(id=>pname(m[id])).join(', '), T0 = taktikVon(vereinVon(S,S.eigen)), verpasst = [T0.md, ...Object.values(T0.mann||{})].filter(id=>m[id] && m[id].verein===r.v.id && !r.w.elf.includes(id));
  const urteil = r.falsch ? (st ? `${wer} lag daneben: ${esc(r.v.kurz)} tritt anders an als erwartet.` : `${esc(r.v.kurz)} tritt anders an als sonst.`)
    : r.neu.length ? `Der Plan stimmt, aber die Elf ist eine andere als erwartet.` : st ? `${wer} hatte recht: ${esc(r.v.kurz)} spielt wie erwartet.` : `${esc(r.v.kurz)} spielt wie üblich.`;
  const inhalt = `<p class="${r.falsch||r.neu.length?'minus':'plus'}" style="font-weight:600">${urteil}</p>
    <table><tr><th></th><th>${st?'Vermutet':'Üblich'}</th><th>Beim Anpfiff</th></tr>${r.punkte.map(x=>`<tr><td>${titel[x.k]}</td><td>${wort[x.k](x.erwartet)}</td><td class="${x.ok?'plus':'minus'}"><b>${x.ok?'✓':'✗'} ${wort[x.k](x.echt)}</b></td></tr>`).join('')}</table>
    ${r.neu.length?`<p>Überraschend in der Elf: ${namen(r.neu)}. Nicht dabei: ${namen(r.fehlt)}.</p>`:''}
    ${verpasst.map(id=>`<p class="minus">${pname(m[id])} spielt nicht von Beginn an, deine Manndeckung gegen ihn entfällt.</p>`).join('')}
    ${L.min===0 && (r.falsch||r.neu.length) ? '<p>Die Uhr steht noch. Unten kannst du Taktik und Formation umstellen, bevor es losgeht.</p>' : ''}
    <details><summary>Aufstellung ${esc(r.v.kurz)} zeigen</summary>${feldAufstellung(r.w.elf.map(id=>m[id]), r.w.rolle, p=>`data-sid="${p.id}"`, null, null, null, r.w.ort)}</details>`;
  return L.min===0 ? `<div class="karte ${r.falsch?'warn':''}"><h3 style="margin-top:0">So tritt der Gegner an</h3>${inhalt}</div>`
    : `<details class="karte"><summary>So ist der Gegner angetreten</summary>${inhalt}</details>`;
}
const schwachText = x => `<b>${pname(x.p)}</b> (${x.r}) ${x.grund}: ${x.gewonnen} von ${x.von} Zweikämpfen gewonnen.`;
function liveSeite(){
  if(!S.live) return spieltagSeite();
  const sp = liveSpiel(S), L = S.live.L, m = spielerMap(S), s = sp.h===S.eigen ? 0 : 1;
  const naechster = Math.min(spielLaenge(L), (Math.floor(L.min/15)+1)*15);
  const rol = p => L.rolle[s][p.id] || p.pos;
  const k = eigeneOrdnung(S), elf = k.elf.slice().sort((a,b)=>ORD[rol(a)]-ORD[rol(b)]), wert0 = p => heute(p)*eignungFeld(p, L.rolle[s], k.ort);
  const bank = spielerVon(S,S.eigen).filter(p=>!L.elf[s].includes(p.id) && !L.gespielt[s].includes(p.id) && einsatzbereit(S,p));
  const W = werteVonIds(S, L.elf[s], m, L.rolle[s], null, {ort:k.ort}), form = formationVon(elf, L.rolle[s]);
  const diff = s ? sp.tg-sp.th : sp.th-sp.tg, gegen = s ? sp.th : sp.tg;
  const liveNote = p => L.min>=15 ? ` · Note ${noteText(noteVon(p, L.tf&&L.tf[p.id], sp.tore.filter(x=>x[1]===p.id).length, diff, gegen))}` : '';
  const T = L.tk ? L.tk[s] : tkVon(taktikVon(vereinVon(S,S.eigen)));
  const zkText = p => { const z = L.zk && L.zk[p.id]; return z && L.min>=15 ? ` · Zweikämpfe ${z[0]} von ${z[1]}` : ''; };
  let coaching = '';
  if(!uhr && L.es) coaching = elferWahl(L, s, m);
  else if(!uhr){
    let wechselTeil;
    if(wechselRaus===null){
      wechselTeil = `<p class="leise">Wechsel ${L.wechsel[s]}/${wechselMax(L)}. Antippen, wer raus soll.</p><div class="karte liste" id="rausListe">${elf.map(p=>{ const r = rol(p);
        return `<button class="zeile" data-raus="${p.id}">${posTafel(r)}<span>${spielerName(p)}${eignung(p,r)<1||liveNote(p)?` <span class="info">${eignung(p,r)<1?`gelernt ${p.pos}`:''}${liveNote(p)}${zkText(p)}</span>`:''}${werteZeile(p)}</span><span class="st">${sk(wert0(p))}<small>heute</small></span><span>⇄</span></button>`; }).join('')}</div>`;
    } else {
      const raus = m[wechselRaus], rr = rol(raus), mix = mischungVon(raus, L.rolle[s], k.ort), wert = p => heute(p)*mischWert(mix, r=>eignung(p,r));
      wechselTeil = `<div class="karte">${ordnungKnoepfe(k, raus.id, `<button class="knopf" data-akt="wechselAbbruch">Fertig</button>`)}</div>
      <p>Auswechseln (${L.wechsel[s]}/${wechselMax(L)}): Für <b>${esc(raus.vorname)} ${esc(raus.name)}</b> kommt</p>
      <div class="karte liste" id="reinListe">${bank.sort((a,b)=>wert(b)-wert(a)).map(p=>
        `<button class="zeile" data-rein="${p.id}">${posTafel(p.pos)}<span>${spielerName(p)} <span class="info">${malusText(p,rr).replace(/ · $/,'')}</span>${werteZeile(p)}</span><span class="st">${sk(wert(p))}<small>als ${rr}</small></span><span>↑</span></button>`).join('')}</div>`;
    }
    const duell = duellLive(S) ? `<div class="reihe" style="margin-top:10px">${managerImSpiel(S,sp).map(i=>`<button class="knopf ${i===S.aktiv?'voll':''}" data-coach="${i}" style="flex:1 1 130px">${esc(managerName(S,i))} coacht</button>`).join('')}</div>` : '';
    const sw = schwachstelle(S, L, s);
    coaching = `${duell}${vermutungKarte()}${sw?`<div class="karte warn">${schwachText(sw)}<div class="reihe" style="margin-top:8px"><button class="knopf" data-anwzu="${sw.p.id}">Anweisung geben</button></div></div>`:''}<div class="teil"><h3>Eingreifen</h3><span class="leise">${form} · eingespielt ${W.eing.abwehr.wert} / ${W.eing.mittelfeld.wert} / ${W.eing.angriff.wert}</span></div>
    <div class="reiter">${[['elf','Aufstellung'],['deckung','Deckung'],['anweisung','Anweisungen']].map(([x,n])=>{ const an = x===(anwModus ? 'anweisung' : deckModus ? 'deckung' : 'elf'); return `<button class="knopf ${an?'voll':''}" data-livesicht="${x}" aria-pressed="${an}">${n}</button>`; }).join('')}</div>
    <div class="reihe" style="margin-bottom:12px"><select id="liveAusr" aria-label="Ausrichtung" style="flex:1 1 160px">${Object.keys(AUSRICHTUNG).sort((x,y)=>x-y).map(a=>`<option value="${a}" ${+a===L.aus[s]?'selected':''}>Ausrichtung: ${AUSRICHTUNG[a]}</option>`).join('')}</select>
    <select id="liveForm" aria-label="Formation" style="flex:1 1 160px"><option value="">Umstellen auf …</option>${Object.keys(FORMATIONEN).filter(f=>f!==form).map(f=>`<option value="${f}">Umstellen auf ${f}</option>`).join('')}</select></div>
    ${anwModus ? `<div class="karte">${anwTeil(k)}</div>` : deckModus ? deckTeil(k) : `${feldAufstellung(k.elf, L.rolle[s], p=>`data-raus="${p.id}"`, wechselRaus, null, k)}${wechselRaus===null ? ordnungHilfe(k) : wechselTeil}`}
    ${wechselRaus===null ? bankTeil(k) : ''}
    ${taktikWahl(T)}<div style="height:12px"></div>${standardKarte(k)}
    <p class="leise">Noten erscheinen ab der 15. Minute und verraten, wer einen guten oder schlechten Tag hat. Beim Umstellen schlägt das Spiel eine Verteilung vor, danach kannst du jeden verschieben oder tauschen. Der Balken unter dem Trikot zeigt die Frische, gelb unter 70, rot unter 50. Ein oranges Kürzel heißt fremde Position. ${MALUS_HILFE}</p>
    ${deckModus || anwModus || wechselRaus!==null ? '' : wechselTeil}
    ${L.st && L.st.hm && L.min>=15 ? heatKarte(s ? [L.st.hm[1],L.st.hm[0]] : L.st.hm, 'Wir', esc(vereinVon(S, s ? sp.h : sp.g).kurz), `bis zur ${L.min}. Minute`) : ''}
    ${deckModus ? DECK_HILFE() : anwModus ? ANW_HILFE() : ''}<div class="karte leise">${TAKTIK_HILFE}</div>`;
  }
  return `<div class="leiste"><div class="tafel"><div id="liveKopf">${liveKopf()}</div>
    <div class="reihe" style="margin-top:8px">
      <button class="knopf voll" data-akt="${uhr?'uhrPause':'uhrStart'}" style="flex:1 1 90px">${uhr?'Pause':L.min===0?'Anpfiff':'Weiter'}</button>
      ${uhr||L.es?'':`<button class="knopf" data-akt="naechster" style="flex:1 1 90px">Bis ${naechster}. Min.</button>`}
      ${uhr&&!L.es?`<select id="feldSicht" aria-label="Ansicht des Spielfelds">${Object.keys(SICHTEN).map(k=>`<option value="${k}" ${k===feldSicht?'selected':''}>${SICHTEN[k]}</option>`).join('')}</select>`:''}
      <select id="tempoWahl" aria-label="Tempo">${[['1000','Tempo 1'],['500','Tempo 2'],['200','Tempo 3']].map(([v,t])=>`<option value="${v}" ${+v===tempo?'selected':''}>${t}</option>`).join('')}</select>
    </div></div></div>
  ${!uhr&&L.es?coaching:''}
  <div class="${uhr&&vogelAn&&!L.es?'mitvogel':''}">${uhr&&!L.es?`<div>${vogelAn?vogelHtml():''}${bankTeil(k, true)}</div>`:''}<div class="karte" style="padding:6px 12px" id="liveTicker">${liveTicker()}</div></div>
  ${L.es?'':uhr?'<p class="leise" style="text-align:center">Pause drücken, um zu wechseln oder umzustellen. Zur Halbzeit hält die Uhr von selbst an.</p>':coaching}
  ${uhr?'':`<button class="knopf" data-akt="bisEnde" style="width:100%;margin-top:8px">${L.es?'Elfmeterschießen sofort zu Ende rechnen':'Ohne Eingriffe bis zum Abpfiff'}</button>`}`;
}

// Uhr: pro Minute nur Kopf und Ticker neu zeichnen, gespeichert wird bei Pause und Abpfiff
let uhr = null, uhrT = null, tippT = null, tempo = 500;
try{ tempo = +localStorage.getItem('fm_tempo') || 500; }catch(e){}
function uhrStop(){ uhr = null; clearTimeout(uhrT); clearInterval(tippT); uhrT = tippT = null; }
function uhrTick(){
  if(!uhr || !S.live) return;
  const vor = S.live.L.ticker.length, ende = liveMinute(S);
  if(ende){ uhrStop(); speichern(); zeige(berichtNach()); rueckMelden(); return; }
  const warten = vogelSzene(S.live.L.ticker.slice(vor)); // Spielfeld: erst die Szene, dann Anzeigetafel und Ticker
  if(warten) uhrT = setTimeout(()=>uhrZeigen(vor), warten); else uhrZeigen(vor);
}
function uhrZeigen(vor){
  if(!uhr || !S.live) return;
  const L = S.live.L, k = $('liveKopf'), t = $('liveTicker');
  if(k) k.innerHTML = liveKopf();
  if(t) t.innerHTML = liveTicker(L.ticker.length - vor);
  szeneZeigen(vor);
  tippen(()=>{
    if(L.min===45){ uhrStop(); speichern(); render(); window.scrollTo(0,0); melde('Halbzeit. Zeit für Wechsel oder eine neue Ansprache an die Taktik.'); L.halt = null; return; }
    const pause = L.es ? (L.es.n===0 ? 'Elfmeterschießen. Leg die Reihenfolge deiner Schützen fest.' : '') : L.nv && L.min===90 ? 'Verlängerung. Ein zusätzlicher Wechsel ist erlaubt.' : '';
    if(pause){ uhrStop(); speichern(); render(); window.scrollTo(0,0); melde(pause); L.halt = null; return; }
    if(L.halt){ const h = L.halt; L.halt = null; if(duellLive(S)) aktivieren(S, managerIdx(S, L.haltSeite ? liveSpiel(S).g : liveSpiel(S).h)); uhrStop(); speichern(); render(); window.scrollTo(0,0); melde(h+' Die Uhr ist angehalten.'); return; }
    if(uhr) uhrT = setTimeout(uhrTick, tempo);
  });
}
function uhrStart(){ if(uhr || !S.live) return; wechselRaus = bankWahl = null; uhr = true; render(); vogelStart(); window.scrollTo(0,0); uhrT = setTimeout(uhrTick, tempo); }

function spieltagSeite(pokal){
  const zwischen = amSpieltag(S) && !S.live, t = zwischen || pokal ? S.spieltag : S.letzterSpieltag; // zwischen: andere Manager spielen noch
  const offenes = sp => zwischen && S.schlange.some(x=>spielZu(S,x)===sp);
  if(!t) return '<p>Noch kein Spieltag gespielt.</p>';
  const m = spielerMap(S), runde = pokal ? pokalSpiele(S, zwischen ? S.pokal.runde : S.pokal.zuletzt) : S.spiele.filter(s=>s.t===t);
  const meins = runde.find(s=>s.h===S.eigen||s.g===S.eigen);
  if(!meins) return pokalSeite();
  const ort = spielort(S, meins);
  let zeilen;
  if(meins.ticker){
    zeilen = meins.ticker.filter(e=>e[1]!=='chance'&&e[1]!=='info').map(e=>`<tr class="${torZeile(e, meins)}"><td>${tickerZeichen(e)}${e[0]}'</td><td>${tickerText(e, meins, m)}</td></tr>`).join('');
  } else {
    let h=0,g=0;
    zeilen = meins.tore.map(([min,pid,seite])=>{ seite?g++:h++; return `<tr class="tor ${(seite?meins.g:meins.h)===S.eigen?'':'gegner'}"><td>${symbol('ball')}${min}'</td><td>${pname(m[pid])} (${esc(vereinVon(S,seite?meins.g:meins.h).kurz)}) ${h}:${g}</td></tr>`; }).join('');
  }
  const b = S.bericht;
  return `<h2>${pokal ? `Pokal, ${POKALRUNDE[meins.pk]}` : `${t}. Spieltag`}</h2>
  <div class="tafel ${{S:'sieg',U:'remis',N:'nied'}[ausgang(meins)]}">${stadionbild(ort, Math.min(1, meins.z/platzBeim(meins, ort)), monatVon(t), meins)}<div class="paar"><div>${wp(meins.h,'gross-w')}<b>${vname(meins.h)}</b>${mensch(meins.h)}</div><div class="zahl">${meins.th}:${meins.tg}</div><div>${wp(meins.g,'gross-w')}<b>${vname(meins.g)}</b>${mensch(meins.g)}</div></div>
  ${meins.nv ? `<p class="mitte"><b>${meins.elf ? `${meins.elf[0]}:${meins.elf[1]} im Elfmeterschießen` : 'nach Verlängerung'}</b></p>` : ''}${mitRaengen(meins) ? rangZeile(meins, meins.z, platzBeim(meins, ort), meins.laune) : ''}<p class="leise" style="text-align:center">Schiedsrichter ${esc(schiriVon(S,meins).name)}${mitRaengen(meins) ? '' : ` · ${meins.z.toLocaleString('de-DE')} Zuschauer`}${meins.stat?` · Ballbesitz ${meins.stat[0]} : ${100-meins.stat[0]} % · Torschüsse ${meins.stat[1]} : ${meins.stat[2]}${meins.stat[3]!==undefined?` · xG ${xgText(meins.stat[3]/100)} : ${xgText(meins.stat[4]/100)}`:''}`:''}<br>${kulisseText(meins)}</p>
  </div>${rueckZu(t, pokal) && !zwischen ? `<button class="knopf" data-rueck="${pokal?'pokal':'liga'}" style="width:100%;margin-bottom:12px">${symbol('elf')}${rueckZu(t, pokal).elf.length ? `${pokal?'Elf der Pokalrunde':'Elf des Spieltags'} und Besonderheiten` : 'Besonderheiten der Runde'}</button>` : ''}<div class="karte" style="padding:6px 12px">${zeilen?`<table class="ticker">${zeilen}</table>`:'<p class="mitte">Keine Tore, keine Wechsel.</p>'}</div>
  ${meins.h===S.eigen && meins.hb ? `<h3 id="heimbilanz">Rund ums Heimspiel</h3>${heimKarte(meins)}` : ''}
  ${meins.hm ? heatKarte(meins.h===S.eigen ? meins.hm : [meins.hm[1],meins.hm[0]], 'Wir', esc(vereinVon(S, meins.h===S.eigen ? meins.g : meins.h).kurz), 'des Spiels') : ''}
  ${meins.noten?`<h3>Noten</h3><div class="karte" style="padding:6px 12px"><table>${meins.noten.filter(x=>x[2]===undefined || x[2]===(meins.h===S.eigen?0:1)).sort((a,c)=>a[1]-c[1]).map(([pid,n])=>`<tr><td>${m[pid]?m[pid].pos:''}</td><td>${pname(m[pid])}</td><td class="r"><b>${noteText(n)}</b></td></tr>`).join('')}</table></div>`:''}
  ${b&&b.neu&&!S.nachspiel?`<button class="gross dunkel" data-nav="bericht">${esc(b.titel)}</button>`:''}
  ${nachrichtenKarte(t, pokal)}
  <h3>Alle Ergebnisse</h3><div class="karte" style="padding:6px 8px"><table class="erg">${runde.map(s=>`<tr class="${s===meins?'eigen':''}"><td>${vname(s.h,1)}${mensch(s.h)}${wp(s.h)}</td><td>${offenes(s)?'folgt':`${s.th}:${s.tg}`}${s.nv && !offenes(s)?`<small>${s.elf?`${s.elf[0]}:${s.elf[1]} i. E.`:'n. V.'}</small>`:''}</td><td>${wp(s.g)}${vname(s.g,1)}${mensch(s.g)}</td></tr>`).join('')}</table></div>
  ${S.nachspiel ? `<button class="gross" data-akt="weitergeben">${zwischen ? `Weiter zum Spiel von ${werSpielt(spielZu(S,S.schlange[0]))}` : ersterImBuero(S)===S.aktiv ? 'Weiter ins Büro' : `Weiter an ${esc(managerName(S,ersterImBuero(S)))}`}</button>` : pokal ? '<button class="gross" data-nav="buero">Zurück ins Büro</button><button class="knopf" data-nav="pokal" style="width:100%">Zum Pokal</button>' : '<button class="gross" data-nav="tabelle">Zur Tabelle</button>'}`;
}

function spielerZeile(p, an, attr, platz){ // platz: Position, für die der Spieler gezeigt wird
  return `<button class="zeile ${an?'an':''}" ${attr} aria-pressed="${an}">${posTafel(p.pos)}
  <span>${spielerName(p)}${werteZeile(p)}${(x=>x?`<span class="info">${x}</span>`:'')([(platz && eignung(p,platz)<1 ? malusText(p,platz) : auchText(p)).replace(/ · $/,''), p.bank>=3?`${p.bank} Sp. Bank`:'', statusText(p).replace(/^ · /,''), sfText(p)].filter(Boolean).join(' · '))}</span>
  <span class="st">${platz ? `${sk(heute(p)*eignung(p,platz))}<small>als ${platz}</small>` : `${sk(p.staerke)}<small>heute ${sk(heute(p))}</small>`}</span><span class="haken">${an?'✓':''}</span></button>`;
}

function elfSeite(){
  const v = vereinVon(S,S.eigen), pr = elfPruefen(S,S.eigen), w = teamWerte(S,S.eigen), a = taktikVon(v).ausrichtung;
  const [fA,fD] = BALANCE.ausrichtung[a], kader = spielerVon(S,S.eigen).slice();
  const gruppe = (pos, titel, teil) => {
    const ps = kader.filter(p=>GRUPPE[p.pos]===pos).sort((x,y)=>ORD[x.pos]-ORD[y.pos] || heute(y)-heute(x));
    const e = teil ? w.eing[teil] : null;
    return `<div class="teil"><h3>${titel} <span class="leise">${pr.z[pos]} aufgestellt</span></h3>${e?`<span class="leise">eingespielt <b>${e.wert}</b> · Verständigung ${Math.round(e.sprache*100)} %</span>`:''}</div>
    <div class="karte liste">${ps.map(p=>spielerZeile(p, v.elf.includes(p.id), `data-elf="${p.id}"`, pr.rolle[p.id])).join('')}</div>`;
  };
  return `<div class="leiste"><div class="karte">
    <div class="reihe" style="justify-content:space-between"><b class="zahl" style="font-size:26px">${pr.anzahl}/11 · ${pr.anzahl===11 && Object.keys(v.ort||{}).length ? pr.form : pr.formation}</b>
    <span>Teamstärke <b>${teamSumme(w.elf)}</b> · Angriff <b>${sk1(w.A*fA)}</b> · Abwehr <b>${sk1(w.D*fD)}</b></span></div>
    ${pr.ok?'':`<p class="leise" style="margin:2px 0">${pr.torwart?'':'Im Tor fehlt ein gelernter Torwart. '}${pr.anzahl!==11?'Freie Plätze auf dem Feld antippen und besetzen.':''}</p>`}
    <div class="reihe" style="margin-top:6px">
      ${formationWahl(pr.formation)}
      <select id="besteWahl" aria-label="Beste Elf"><option value="">Beste Elf aufstellen …</option>${Object.keys(FORMATIONEN).map(f=>`<option value="${f}">Beste Elf im ${f}</option>`).join('')}</select>
    </div></div></div>
  ${(()=>{ const k = eigeneOrdnung(S), m = k.m, elf = k.elf, wahl = v.elf.includes(feldWahl) ? m[feldWahl] : null, frei = freiePlaetze(S,v);
    const platz = wahl ? pr.rolle[wahl.id] : feldWahl && feldWahl.startsWith('platz:') && frei.includes(feldWahl.slice(6)) ? feldWahl.slice(6) : null;
    let panel = '';
    if(platz){ const wert = p => heute(p)*eignung(p,platz), kand = kader.filter(p=>!v.elf.includes(p.id)).sort((a,b)=>(fehltHeute(a)?1:0)-(fehltHeute(b)?1:0) || wert(b)-wert(a)).slice(0,8);
      panel = `${wahl ? ordnungKnoepfe(k, wahl.id, `<button class="knopf" data-elf="${wahl.id}">Herausnehmen</button>`) : ''}<p style="margin-top:12px">${wahl ? `Für <b>${esc(wahl.vorname)} ${esc(wahl.name)}</b> als ${POSITION[platz]} (gelernt ${wahl.pos}${(wahl.np||[]).length?`, auch ${wahl.np.join(', ')}`:''}, heute ${sk(wert(wahl))}) spielt:` : `<b>${POSITION[platz]}</b> besetzen mit:`}</p>
      
      <div class="karte liste" id="reinListe">${kand.map(p=>spielerZeile(p,false,`data-tausch="${p.id}"`,platz)).join('')}</div>`; }
    return `<div class="karte">${feldAufstellung(elf, v.rolle, p=>`data-feld="${p.id}"`, feldWahl, frei, k)}${panel ? '' : ordnungHilfe(k)}${panel ? '' : `<p class="leise mitte">Die Zahl ist die Stärke heute auf diesem Platz, der Balken darunter die Frische. Ein oranges Kürzel heißt fremde Position, ein Strich auf dem Trikot heißt verletzt oder gesperrt.</p>`}
    ${pr.fremd.length?`<div class="reihe" style="justify-content:center;margin-top:8px"><button class="knopf" data-akt="ordnen">Elf auf die besten Plätze ordnen</button></div>`:''}${panel}</div>`; })()}
  ${gruppe('TW','Torwart',null)}${gruppe('AB','Abwehr','abwehr')}${gruppe('MF','Mittelfeld','mittelfeld')}${gruppe('ST','Sturm','angriff')}
  <div class="karte leise"><p><b>So wirkt es:</b> Die große Zahl ist die Grundstärke, darunter die Stärke heute nach Form, Moral und Frische. Wer spielt, verliert im Spiel Frische und erholt sich pro Woche nur teilweise, also rotieren. Eingespieltheit wächst mit gemeinsamen Einsätzen im selben Mannschaftsteil und sinkt bei Wechseln. Führungsspieler und Teamplayer heben sie, Egoisten senken sie, ebenso fehlende gemeinsame Sprache. Der Torwart zählt zur Abwehr. Gute Spieler werden nach drei Spielen auf der Bank unzufrieden. „Beste Elf“ schaut nur auf die Stärke heute, nicht auf die Eingespieltheit.</p>
  <p><b>Positionen:</b> ${MALUS_HILFE} Beidfüßige wechseln die Seite wie auf einer Nebenposition. „Formation“ behält deine Elf und verteilt sie neu, „Beste Elf“ wählt auch die Spieler neu aus.</p></div>`;
}

const entwText = p => { const r = p.potenzial-p.staerke; return p.alter>=30 ? 'hat den Zenit überschritten' : r>=10 ? 'kann sich noch deutlich steigern' : r>=4 ? 'hat noch Luft nach oben' : 'ist weitgehend ausgereizt'; };
function profilDetail(p, eigen){ const entw = entwText;
  return `<div class="detail">${eigen?naechsterKnopf:''}${terminTeil(p)}${belProfil(p)}${itProfil(p)}
        <div><b>Position</b>${posText(p)}</div><div><b>Nationalität</b>${esc(NATIONEN[p.nat][0])}</div><div><b>Sprachen</b>${spricht(p).map(s=>SPRACHE[s]).join(', ')}</div>
        <div><b>Charakter</b>${esc(p.charakter)}: ${esc(CHARAKTER[p.charakter][2])}</div><div><b>Starker Fuß</b>${p.fuss}</div>
        <div><b>Stärke</b>${sk1(p.staerke)} genau, heute ${sk1(heute(p))}. Talent erlaubt bis etwa ${sk(Math.max(p.staerke,p.potenzial))}.</div>
        <div><b>Talent</b>${sterne(p)}, ${entw(p)}</div>
        <div><b>Fähigkeiten</b>${sfText(p)||'keine'}${Object.entries(p.sfp||{}).filter(([k,v])=>v>0).map(([k,v])=>` · ${SF[k][0]} im Training ${Math.round(v/(BALANCE.spezial.schwelle*(sfStufe(p,k)+1))*100)} %`).join('')}</div><div><b>Form, Moral, Frische</b>${vz(p.form)}, ${MORAL[p.moral]}, ${Math.round(p.frische)}</div>
        ${p.verl>0?`<div><b>Verletzung</b><span class="minus">${esc(diagnose(p))}</span>, fehlt noch ${spieleText(p.verl)}${p.verein===S.eigen&&p.vl&&p.vl.r?`. Reha: ${REHA[p.vl.r]}`:''}</div>`:p.rf?`<div><b>Gerade zurück</b>nach ${esc(p.rf.a)}, Rückfallrisiko ${medProzent(p.rf.r)} je Spiel</div>`:''}
        <div><b>Marktwert</b>${mio(marktwert(p))}${p.vk?`, auf der Transferliste für ${mio(p.vk)}`:''}</div>
        ${leihProfil(p)}
        ${eigen&&!p.leihe?`<div><b>Verkaufen</b><span class="reihe" style="margin-top:4px">${p.vk?`<button class="knopf" data-liste="${p.id}|0">Von der Liste nehmen</button>`:`<button class="knopf" data-liste="${p.id}|1">Anbieten zum Marktwert</button><button class="knopf" data-liste="${p.id}|1.3">Für 130 %</button>`}</span></div>`:''}
        <div><b>Einsätze</b>${p.einsaetze} gesamt, ${p.einsaetzeHalb} in dieser Halbserie${p.bank?`, zuletzt ${p.bank} Spiele auf der Bank`:''}</div><div><b>Vertrag</b>bis ${vertragJahr(p.vertragBis)}, ${euro(p.gehalt)} pro Jahr${p.ende?'. <span class="minus">Hört nach dieser Saison auf</span>':p.frei?`. <span class="minus">Wechselt im Sommer ablösefrei zu ${esc(vereinVon(S,p.frei.nach).name)}</span>`:''}</div>${klProfil(p)}${p.eigen?'<div><b>Herkunft</b>aus der eigenen Jugend</div>':''}${p.verein===S.eigen && anwText(anwVon(taktikVon(vereinVon(S,S.eigen)), p.id)) ? `<div><b>Anweisung</b>${anwText(anwVon(taktikVon(vereinVon(S,S.eigen)), p.id))}</div>` : ''}${laufbahnTeil(p)}
      </div>`;
}
function kaderSeite(){
  const kader = spielerVon(S,S.eigen), v = vereinVon(S,S.eigen);
  kader.sort((a,b)=>ORD[a.pos]-ORD[b.pos] || b.staerke-a.staerke);
  const summe = gehaltKader(S,S.eigen)+gehaltVerliehen(S,S.eigen), schnitt = kader.reduce((a,p)=>a+p.staerke,0)/kader.length;
  const entw = p => { const r = p.potenzial-p.staerke; return p.alter>=30 ? 'hat den Zenit überschritten' : r>=10 ? 'kann sich noch deutlich steigern' : r>=4 ? 'hat noch Luft nach oben' : 'ist weitgehend ausgereizt'; };
  return `<div class="raster wert"><div class="karte"><p class="leise">Durchschnittsstärke</p><p class="zahl">${sk1(schnitt)}</p><p class="leise">Rang ${kaderRang(S)} der Liga</p></div>
  <div class="karte"><p class="leise">Gehälter pro Saison</p><p class="zahl">${mio(summe)}</p></div></div>
  <p class="leise">Je Position: ${Object.keys(BEDARF).map(k=>{ const n = kader.filter(p=>p.pos===k).length; return `<span class="${n<BEDARF[k]?'minus':''}">${k} ${n}</span>`; }).join(' · ')}</p>
  <p class="leise">Antippen zeigt das Profil eines Spielers. Langes Drücken auf einen Spieler öffnet sein Profil überall im Spiel.</p>
  <div class="karte liste">${kader.map(p=>{
    const auf = offen===p.id;
    return `<button class="zeile mitbild ${auf?'an':''}" data-profil="${p.id}" aria-expanded="${auf}">${bildPos(p)}
      <span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}${p.vk?' <span class="leise">(Liste)</span>':''}${leihKurz(p)}<br><span class="info">${auchText(p)}${p.alter} J · ${p.nat} · ${esc(p.charakter)} · ${sterne(p)}${sfText(p)?` · ${sfText(p)}`:''}</span><br><span class="info">${statText(p)}${statusText(p)}</span></span>
      <span class="st">${sk(p.staerke)}<small>heute ${sk(heute(p))}</small></span><span>${auf?'▴':'▾'}</span></button>
      ${auf?profilDetail(p, true):''}`; }).join('')}</div>
  ${verliehenListe()}
  <p class="leise">Spieler kaufen, leihen und verleihen sowie Gebote für deine Spieler findest du im Markt.</p>`;
}

// Das Gespräch selbst, auf der Trainingsseite und am Tag des Termins
function gespraechKarte(p, nurVertrag){
  return `<div class="karte"><div class="reihe" style="flex-wrap:nowrap;gap:14px;margin-bottom:10px">${portraet(p, 'mittel-p')}<span><b>${esc(p.vorname)} ${esc(p.name)}</b> (${p.pos}, ${sk(p.staerke)}, Moral ${MORAL[p.moral]}, Vertrag bis ${vertragJahr(p.vertragBis)}, ${euro(p.gehalt)} im Jahr)</span></div>
  ${nurVertrag ? vertragTeil(p) : `<div class="reihe"><button class="knopf" data-gpid="${p.id}" data-gespr="loben">Loben</button><button class="knopf" data-gpid="${p.id}" data-gespr="kritik">Kritisieren</button>${S.spieltag>SPIELTAGE || fehltHeute(p)?'':`<button class="knopf" data-gpid="${p.id}" data-gespr="einsatz">Einsatz versprechen</button>`}</div>
  <p class="leise">Lob hilft bei gedrückter Stimmung, Kritik weckt Ehrgeizige, kann andere aber kränken. Ein versprochener Einsatz hebt die Moral, am stärksten bei Spielern von der Bank. Bleibt er aus, folgt Ärger.</p>
  ${gespraechWirkung(S,p)<1 ? '<p class="gelb">Er hört heute nur mit halbem Ohr zu: Je mehr Einzelgespräche du in einer Woche führst und je öfter mit demselben Spieler, desto weniger wirken sie.</p>' : ''}`}</div>`;
}
function trainingSeite(){
  const T = trainingVon(S), plan = planJetzt(S), vorbei = wocheLaeuft(S) ? S.woche.tage.length : 0, b = BALANCE.training, kader = spielerVon(S,S.eigen);
  const tage = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag'], z = {}; plan.forEach(e=>z[e]=(z[e]||0)+1);
  const fr = Object.entries(z).reduce((a,[e,n])=>a+wirkungBis(b.frische[e],n),0); // Frischeänderung der Woche
  const mit = belElfAnteil(S), wirkung = [`Frische ${fr>=0?'+':''}${fr} pro Woche zusätzlich, wenn jemand alles voll mitmacht`]; // mit: so viel vom Training macht die Elf mit
  if(z.spielform) wirkung.push(`nächstes Spiel +${(spielformBonus(z.spielform*mit)*100).toLocaleString('de-DE',{maximumFractionDigits:1})} % Angriff und Abwehr, die Elf spielt sich ein`);
  if(z.athletik) wirkung.push(`${Math.round(b.kondition*z.athletik*mit*100)} % weniger Frischeverbrauch im Spiel, Entwicklungsschub zur Auf- und Abwertung, kleines Verletzungsrisiko`);
  if(z.spezial) wirkung.push(`${SF[T.sf][0]} für ${gruppenText(SF[T.sf][1])}`);
  if(z.frei) wirkung.push(z.frei>1 ? 'bessere Moral, vor allem durch den ersten freien Tag' : 'bessere Moral, vor allem bei schlecht gelaunten Spielern');
  const stT = stabVon(S).training, vs = stT ? planVorschlag(S) : null;
  const assi = stT ? `<div class="karte"><h3 style="margin-top:0">Vorschlag von ${STAB.training.namen[stT-1]}</h3><p>${vs.tage.map((e,i)=>`${WTAGE[i]} ${EINHEIT[e]}`).join(' · ')}${vs.plan.includes('spezial')?`, Spezial ${SF[vs.sf][0]}`:''}</p><p class="leise">${vs.gruende.join(' ')}</p>
    <div class="reihe"><button class="knopf voll" data-akt="planUebernehmen">Vorschlag übernehmen</button><button class="knopf ${S.stab.auto?'voll':''}" data-akt="planAuto">${S.stab.auto?'✓ Plant jede Woche selbst':'Jede Woche selbst planen lassen'}</button></div></div>`
    : `<p class="leise">Ein Trainingsassistent schlägt dir jede Woche einen Plan vor. <button class="knopf" data-nav="stab">Personal</button></p>`;
  return `${assi}
  <div class="karte"><p class="leise">${vorbei ? `Die Woche vor dem ${S.spieltag}. Spieltag läuft, ${tage[vorbei-1]} ist vorbei. Die übrigen Tage kannst du noch umstellen.` : wocheFertig(S) ? `Die Woche vor dem ${S.spieltag}. Spieltag ist schon gelaufen. Dieser Plan gilt für die Woche vor dem ${S.spieltag+1}. Spieltag.` : `Plan bis zum ${S.spieltag}. Spieltag`}</p>
    ${tage.map((d,i)=>`<div class="reihe" style="align-items:center;margin-bottom:6px"><span style="width:90px">${d}</span><select data-tag="${i}" ${i<vorbei || plan[i]==='jugendtag'?'disabled':''} style="flex:1">${plan[i]==='jugendtag'?'<option selected>Jugendtag</option>':''}${Object.entries(EINHEIT).map(([k,n])=>`<option value="${k}" ${plan[i]===k?'selected':''}>${n}</option>`).join('')}</select></div>`).join('')}
    <div class="reihe" style="align-items:center"><span style="width:90px">Spezial</span><select id="sfWahl" style="flex:1">${Object.entries(SF).map(([k,[n,pos]])=>`<option value="${k}" ${T.sf===k?'selected':''}>${n} (${gruppenText(pos)})</option>`).join('')}</select></div>
    <p style="margin-top:8px"><b>Wirkung:</b> ${wirkung.join('; ')}.</p>
    <p class="leise">Jede Einheit wirkt an ihrem Tag. Verletzte machen nur Erholung. Die gleiche Einheit bringt bei Erholung, Spielform und freien Tagen jedes weitere Mal in der Woche weniger.</p></div>
  ${belastungKarte()}
  <div class="karte"><h3 style="margin-top:0">Fähigkeiten im Kader</h3>${Object.entries(SF).map(([k,[n]])=>{ const ps = kader.filter(p=>sfStufe(p,k)).sort((a,c)=>sfStufe(c,k)-sfStufe(a,k));
    return `<p style="margin:4px 0"><b>${n}:</b> ${ps.length ? ps.map(p=>`${pname(p)} ${'★'.repeat(sfStufe(p,k))}`).join(', ') : '<span class="leise">niemand</span>'}</p>`; }).join('')}
    <p class="leise">Jede Stufe macht den Spieler in seinem Bereich 2 % stärker. Tempo stärkt Konter, Passspiel Kurzpassspiel, Kopfball Flügelspiel, Zweikampf das Pressing. Der Freistoßschütze bringt 3 % Torgefahr je Stufe, wer schießt, legst du in der Taktik fest, Reflexe helfen dem Torwart auch beim Elfmeter.</p></div>`;
}

function stabSeite(){
  const s = stabVon(S), kosten = r => BALANCE.stab[r];
  const was = {training:['schlägt einen Wochenplan nach Frische vor', 'achtet zusätzlich auf Eingespieltheit und wählt das passende Spezialtraining', 'denkt auch an die Stimmung im Kader'],
    scout:['zeigt die voraussichtliche Aufstellung des Gegners und gibt Transfertipps', 'empfiehlt dazu Spielweise, Pressing und Ausrichtung gegen den nächsten Gegner', 'prüft auch Abseitsfalle, Einsatz und Manndeckung und erkennt Talente'],
    fanartikel:['schlägt Bestellungen für den Fanshop vor und bestellt auf Wunsch jede Woche selbst', 'plant mit Jahreszeit und Spielplan und schlägt Preise vor', `kauft ${Math.round(BALANCE.fans.assistentEinkauf*100)} % günstiger ein`],
    jugend:['betreut die U19 und schätzt ein, wie weit es ein Talent bringt', 'liegt mit seinen Prognosen seltener daneben', 'macht aus Talenten Profis'],
    medizin:['beugt vor und betreut einen Spieler einzeln', 'beugt vor und betreut zwei Spieler einzeln', 'beugt vor und betreut vier Spieler einzeln']};
  const wirkung = {training: st => `${BALANCE.einzeln.plaetze[st]} Plätze im Individualtraining. Trainingsfortschritt +${Math.round(BALANCE.stab.trainerBonus*st*100)} %, Verletzungsrisiko im Athletiktraining −${Math.round(BALANCE.stab.trainerSchutz*st*100)} %.`, scout: st => `Vermutet den Matchplan des Gegners in etwa ${scoutQuote(st)} % der Spiele richtig. ${st+1} Transfertipps.`, jugend: st => `Jugendspieler wachsen ${Math.round(BALANCE.jugend.trainerWachstum*st*100)} % schneller, Prognosen auf etwa ± ${(BALANCE.jugend.unschaerfe[st]/BALANCE.skalaSchritt).toLocaleString('de-DE',{maximumFractionDigits:1})} Stärkestufen genau.`, medizin: st => `Verletzungen −${Math.round(BALANCE.medizin.schutz*st*100)} %, Rückfälle −${Math.round(BALANCE.medizin.rueckfallSchutz*st*100)} %.`, fanartikel: st => `Verkäufe +${Math.round(BALANCE.fans.assistentVerkauf*st*100)} %.`};
  const karte = r => { const st = s[r];
    return `<div class="karte"><h3 style="margin-top:0">${STAB[r].titel}</h3>
    <p>${st ? `<b>${STAB[r].namen[st-1]}</b>, ${STAB[r].stufen[st-1]}, ${euro(kosten(r)[st])} je Spieltag.` : '<span class="leise">Niemand verpflichtet.</span>'}</p>
    <div class="liste">${[1,2,3].map(i=>`<button class="zeile ${st===i?'an':''}" data-stab="${r}|${i}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${STAB[r].namen[i-1]}</b> · ${STAB[r].stufen[i-1]}<br><span class="info">${was[r].slice(r==='medizin' ? i-1 : 0,i).join(', ')}. ${wirkung[r](i)}</span></span><span class="st">${mio(kosten(r)[i]*SPIELTAGE)}<small>je Saison</small></span></button>`).join('')}</div>
    ${st?`<div class="reihe" style="margin-top:8px"><button class="knopf" data-stab="${r}|0">Entlassen</button></div>`:''}</div>`; };
  return `<p class="leise">Assistenten nehmen dir Arbeit ab und geben Empfehlungen. Entscheiden musst du weiterhin selbst. Das Gehalt wird jeden Spieltag fällig, Wechsel und Entlassung sind jederzeit möglich.</p>
  ${karte('training')}${karte('medizin')}${karte('scout')}${karte('jugend')}${karte('fanartikel')}
  <div class="reihe"><button class="knopf" data-fanakt="shop">Zum Fanshop</button><button class="knopf" data-stadtab="team">Greenkeeper und Stadionteam</button></div>`;
}
function marktSeite(){
  const v = vereinVon(S,S.eigen), m = spielerMap(S), offen_ = fensterOffen(S), kader = spielerVon(S,S.eigen);
  const fenster = BALANCE.transferFenster.map(([a,c])=>`vor dem ${a}. bis ${c}. Spieltag`).join(' und ');
  const kopf = `<div class="raster wert"><div class="karte"><p class="leise">Kontostand</p><p class="zahl ${v.konto<0?'minus':''}">${mio(v.konto)}</p></div>
  <div class="karte"><p class="leise">Kader</p><p class="zahl">${kader.length}</p><p class="leise">erlaubt ${BALANCE.kaderMin} bis ${BALANCE.kaderMax}, ${kader.filter(p=>p.vk).length} auf der Verkaufsliste</p></div>
  <div class="karte breit"><p class="leise">Transferfenster</p><p class="zahl" style="font-size:26px">${offen_?'offen':'zu'}</p>${offen_?'':`<p><b>Öffnet wieder ${fensterWieder(S)}.</b> Verhandeln geht trotzdem, der Wechsel folgt dann.</p>`}<p class="leise">${fenster} sowie in der Sommerpause</p></div></div>`;
  return kopf + (ansicht==='leihen' ? leihTeil(kader) : ansicht==='verkaufen' ? verkaufTeil(v, m, kader) : kaufTeil(v, m, kader, offen_));
}
function vorvertragKarte(){
  const vv = (S.vorvertraege||[]); if(!vv.length) return '';
  return `<div class="karte"><h3 style="margin-top:0">Vereinbarte Zugänge</h3><table>${vv.map(x=>{ const p = S.spieler.find(q=>q.id===x.pid); return p ? `<tr><td>${esc(p.vorname)} ${esc(p.name)} (${p.pos}, ${sk(p.staerke)})<br><span class="leise">von ${esc(vereinVon(S,p.verein).kurz)}, ${euro(x.gehalt)} im Jahr, ${x.jahre} ${x.jahre===1?'Jahr':'Jahre'}${x.kl?`<br>${esc(klListe(p, x.kl).join(', '))}`:''}${x.deal?`<br>Ablöse: ${esc(gebotText(S, p, {...x.deal, abl:x.abl}))}`:''}<br>kommt ${x.ab ? fensterText(S,x.ab) : fensterWieder(S)}</span></td><td class="r minus">${mio(x.abl)}</td></tr>` : ''; }).join('')}</table>
    <p>Beim Wechsel fällig: <b>${mio(gebunden(S))}</b>. Freies Geld: <b class="${freiesGeld(S)<0?'minus':''}">${mio(freiesGeld(S))}</b>.</p>${freiesGeld(S)<0?'<p class="minus">Das Konto deckt die Ablösen nicht. Ohne Einnahmen, Kredit oder Verkäufe platzen Transfers.</p>':''}</div>`;
}
// Verlauf einer Verhandlung und die Verhandlung selbst, am Tag des Termins (js/ui-termine.js)
const kaufLog = v => v ? `<div class="vlog">${v.log.map(([w,tx])=>`<p class="${w}"><b>${{v:'Verein', b:'Berater', i:'Du', x:''}[w]}</b>${esc(tx)}</p>`).join('')}</div>` : '';
function kaufTisch(e, p){
  const zeit = wechselZeit(S,p), v = e.vh;
  const log = kaufLog(v);
  const ctrl = !v || v.phase==='verein' ? vereinTisch(e, p) : v.phase==='spieler' ? beraterTisch(e, p) : '';
  return zeit ? log+ctrl : '';
}
function kaufTeil(v_, m, kader, offen_){ const v = v_;
  const sortier = {staerke:(a,b)=>b.p.staerke-a.p.staerke, preis:(a,b)=>a.e.preis-b.e.preis, alter:(a,b)=>a.p.alter-b.p.alter, talent:(a,b)=>endstaerke(b.p)-endstaerke(a.p) || b.p.staerke-a.p.staerke};
  const maxP = marktMax==='konto' ? v.konto : +marktMax || Infinity, maxA = +marktAlter || 99;
  const liste = (S.markt||[]).map(e=>({e, p:m[e.id]})).filter(x=>x.p && !istMensch(S,x.p.verein) && (!marktFilter || x.p.pos===marktFilter || GRUPPE[x.p.pos]===marktFilter || (POSITION[marktFilter] && marktFilter!=='ST' && (x.p.np||[]).includes(marktFilter))) && x.e.preis<=maxP && x.p.alter<=maxA).sort(sortier[marktSort]||sortier.staerke);
  const vergleich = p => { const ps = kader.filter(q=>q.pos===p.pos || (q.np||[]).includes(p.pos)); const rang = ps.filter(q=>q.staerke*eignung(q,p.pos)>p.staerke).length+1; return `wäre bei uns Nr. ${rang} von ${ps.length+1} auf ${p.pos}`; };
  const sel = (id, opts, wert) => `<select id="${id}" style="flex:1 1 140px">${opts.map(([w,tx])=>`<option value="${w}" ${String(w)===String(wert)?'selected':''}>${tx}</option>`).join('')}</select>`;
  const fg = GRUPPE[marktFilter]||'', knopf = (k,tx,an) => `<button class="knopf ${an?'voll':''}" data-filter="${k||'alle'}">${tx}</button>`;
  const filter = `<div class="reihe" style="margin-bottom:8px">${[['','Alle'],['TW','Tor'],['AB','Abwehr'],['MF','Mittelfeld'],['ST','Sturm']].map(([k,tx])=>knopf(k,tx,fg===k)).join('')}</div>
  ${fg && IN_GRUPPE[fg].length>1 ? `<div class="reihe" style="margin-bottom:8px">${knopf(fg,'alle',marktFilter===fg)}${IN_GRUPPE[fg].map(k=>knopf(k,k,marktFilter===k)).join('')}</div>` : ''}
  <div class="reihe" style="margin-bottom:8px">${sel('mSort',[['staerke','Sortieren: Stärke'],['preis','Sortieren: Preis'],['alter','Sortieren: Alter'],['talent','Sortieren: Potenzial']],marktSort)}
    ${sel('mMax',[['','Preis: alle'],['500000','bis 0,5 Mio. €'],['1000000','bis 1 Mio. €'],['2000000','bis 2 Mio. €'],['4000000','bis 4 Mio. €'],['konto','bezahlbar']],marktMax)}
    ${sel('mAlter',[['','Alter: alle'],['21','bis 21'],['24','bis 24'],['28','bis 28'],['31','bis 31']],marktAlter)}</div>`;
  const detail = (e, p) => {
    const zeit = wechselZeit(S,p), umsonst = wechselFrei(S,p), frei = freiesGeld(S), v = e.vh, aus = v && v.phase==='aus';
    const weiter = aus ? '<p class="leise">Die Verhandlung ist beendet.</p>' : v && v.phase==='spieler' ? `<p>Ablöse vereinbart: <span class="plus" style="font-weight:700">${esc(gebotText(S, p, {...v.deal, abl:v.abl}))}</span>. Jetzt fehlt die Einigung mit dem Berater.</p>${terminWahl(p, 'berater')}`
      : `<p>Der Verein will ${mio(v ? v.ask : e.preis)}.</p>${kader.length+(S.vorvertraege||[]).length>=BALANCE.kaderMax ? `<p class="minus">Dein Kader ist voll (${BALANCE.kaderMax} Spieler, vereinbarte Zugänge mitgezählt). Vor dem Gespräch muss ein Platz frei werden.</p>` : ersteRate((v ? v.ask : e.preis)*0.6, 3)>frei ? `<p class="minus">Dein freies Geld (${mio(frei)}) reicht selbst für ein niedriges Gebot in Raten nicht.</p>` : ''}${klauselKnopf(p)}${terminWahl(p, 'verein')}`;
    return `<div class="detail">${naechsterKnopf}
      <div><b>Profil</b>${posText(p)}. ${esc(NATIONEN[p.nat][0])}, ${esc(p.charakter)}, Fuß ${p.fuss}, Talent ${sterne(p)}, Talent erlaubt bis etwa ${sk(Math.max(p.staerke,p.potenzial))}${sfText(p)?`, ${sfText(p)}`:''}</div>
      <div><b>Saison</b>${statText(p)}${statusText(p)}</div>
      <div><b>Einordnung</b>${vergleich(p)}</div>
      <div><b>Spieler</b>bisher ${euro(p.gehalt)} im Jahr, Vertrag bis ${vertragJahr(p.vertragBis)}. Wechselwille ${prozent(interesse(S,p))}.</div>
      <div style="grid-column:1/-1"><div class="fremd">${aus && !umsonst && !freiZuHaben(S,p) ? '' : zeitWahl(p)}${umsonst ? freiTeil(p) : zeit || aus ? kaufLog(v)+weiter : ''}</div></div>
    </div>`;
  };
  const tipps = transferTipps(S);
  const tippTeil = stabVon(S).scout ? `<div class="karte"><h3 style="margin-top:0">Tipps von ${STAB.scout.namen[S.stab.scout-1]}</h3>${tipps.length ? `<div class="liste">${tipps.map(({e,p})=>`<button class="zeile" data-markt="${p.id}" style="grid-template-columns:40px minmax(0,1fr) auto">${posTafel(p.pos)}<span>${spielerName(p)}<br><span class="info">${p.alter} J · ${vergleich(p)} · ${mio(e.preis)}</span></span><span class="st">${sk(p.staerke)}</span></button>`).join('')}</div>` : '<p class="leise">Gerade nichts Passendes im Rahmen deines freien Geldes.</p>'}</div>` : '';
  return `${freiKarte()}${vorvertragKarte()}${tippTeil}${filter}
  <p class="leise">${liste.length} Spieler. Antippen für Details und Termine. Erst einigst du dich mit dem Verein auf die Ablöse, dann an einem anderen Tag mit dem Berater auf Gehalt, Laufzeit, Handgeld und Klauseln. Beide verlieren die Geduld, wenn du zu lange feilschst.</p>
  <div class="karte liste">${liste.map(({e,p})=>{ const auf = offen===p.id;
    return `<button class="zeile ${auf?'an':''}" data-markt="${p.id}" aria-expanded="${auf}">${posTafel(p.pos)}
      <span>${spielerName(p)}${e.vh&&e.vh.phase!=='aus'?` <span class="leise">(${(x=>x?`Termin ${terminText(x)}`:'in Verhandlung')(terminVon(S,p.id))})</span>`:e.vh?' <span class="leise">(gescheitert)</span>':''}<br><span class="info">${auchText(p)}${p.alter} J · ${esc(kurzname(vereinVon(S,p.verein), S.vereine))} · ${sterne(p)} · ${mio(e.preis)}</span></span>
      <span class="st">${sk(p.staerke)}<small>MW ${mio(marktwert(p))}</small></span><span>${auf?'▴':'▾'}</span></button>${auf?detail(e,p):''}`; }).join('') || '<p class="leise" style="padding:10px">Niemand passt zu diesen Filtern.</p>'}</div>
  <p class="leise">Die Liste ändert sich nach jedem Spieltag.</p>`;
}
// tisch: am Tag des Termins darf nachverhandelt werden, sonst nur annehmen oder ablehnen
function gebotKarte(i, tisch){
  const a = S.angebote[i], p = spielerMap(S)[a.pid];
  return `<p><b>${esc(vereinVon(S,a.vid).name)}</b> bietet <b>${mio(a.betrag)}</b> für ${esc(p.vorname)} ${esc(p.name)} (${p.pos}, ${sk(p.staerke)}, Marktwert ${mio(marktwert(p))}, ${p.vk ? `dein Preis ${mio(p.vk)}` : 'nicht auf deiner Liste'}).${a.wv?` Dazu bekommst du ${anteilText(a.wv)} vom nächsten Verkauf.`:''}</p>
    ${(w=>w?`<p class="leise">${esc(vereinVon(S,w.von).kurz)} bekommt davon ${anteilText(w.pct)}, das sind ${mio(Math.round(a.betrag*w.pct/10000)*10000)}.</p>`:'')(beteiligung(p, S.eigen))}
    ${fansVon(S,vereinVon(S,S.eigen)).liebling===p.id?'<p class="minus">Publikumsliebling: Ein Verkauf würde die Fans entsetzen.</p>':''}
    <div class="reihe"><button class="knopf voll" data-annehmen="${i}">Annehmen</button>${tisch && !a.nach?`<button class="knopf" data-nachverh="${i}">Mehr Geld fordern</button>${[0.1,0.2].map(x=>`<button class="knopf" data-beteilig="${i}|${x}">${anteilText(x)} vom Weiterverkauf fordern</button>`).join('')}`:''}<button class="knopf" data-ablehnen="${i}">Ablehnen</button></div>${tisch || a.nach ? '' : terminWahl(p, 'gebot')}`;
}
function verkaufTeil(v, m, kader){
  const angebote = (S.angebote||[]).map((a,i)=> m[a.pid] ? `<div class="karte">${gebotKarte(i)}</div>` : '').join('');
  return `${angebote?`<h3>Gebote</h3>${angebote}<p class="leise">Annehmen und ablehnen geht sofort, zum Nachverhandeln braucht ihr einen Termin: Der Verein legt manchmal 6 bis 15 % drauf, manchmal zieht er zurück. Oder du forderst eine Beteiligung am nächsten Verkauf.</p>`:''}
  <h3>Verkaufsliste</h3><p class="leise">Für jeden Spieler einen Preis wählen. Gebote kommen nach den Spieltagen, solange das Fenster offen ist. Je näher am Marktwert, desto öfter.</p>
  <div class="karte liste">${kader.filter(p=>!p.leihe).sort((a,b)=>ORD[a.pos]-ORD[b.pos] || b.staerke-a.staerke).map(p=>{ const mw = marktwert(p);
    const opts = [['0','nicht verkaufen']]; [0.8,0.9,1,1.15,1.3,1.5].forEach(f=>opts.push([String(Math.round(mw*f/50000)*50000), `${mio(Math.round(mw*f/50000)*50000)} (${Math.round(f*100)} %)`]));
    if(p.vk && !opts.some(o=>+o[0]===p.vk)) opts.push([String(p.vk), mio(p.vk)]);
    return `<div class="zeile ${p.vk?'an':''}" style="grid-template-columns:40px minmax(0,1fr) minmax(130px,auto)">${posTafel(p.pos)}
      <span>${spielerName(p)}${v.elf.includes(p.id)?' <span class="leise">(Elf)</span>':''}<br><span class="info">${p.alter} J · ${sk(p.staerke)} · MW ${mio(mw)} · ${euro(p.gehalt)}/J.${statusText(p)}</span></span>
      <select data-vk="${p.id}" aria-label="Preis für ${esc(p.name)}">${opts.map(([w,tx])=>`<option value="${w}" ${(+w||0)===(p.vk||0)?'selected':''}>${tx}</option>`).join('')}</select></div>`; }).join('')}</div>`;
}

function tabellenSeite(){
  const tab = tabelle(S);
  return `<div class="karte" style="padding:6px 8px"><table class="liga"><thead><tr><th class="r">Pl.</th><th>Verein</th><th class="r">Sp</th><th class="r weg">S</th><th class="r weg">U</th><th class="r weg">N</th><th class="r weg">Tore</th><th class="r">Diff</th><th class="r">Pkt</th></tr></thead><tbody>
  ${tab.map((r,i)=>`<tr class="${r.id===S.eigen?'eigen':''}"><td class="r platz">${i+1}</td><td>${vereinKnopf(r.id)}${mensch(r.id)}</td><td class="r">${r.sp}</td><td class="r weg">${r.s}</td><td class="r weg">${r.u}</td><td class="r weg">${r.n}</td><td class="r weg">${r.tp}:${r.tm}</td><td class="r">${vz(r.tp-r.tm)}</td><td class="r"><b>${r.pkt}</b></td></tr>`).join('')}
  </tbody></table></div>
  <p class="leise">Verein antippen für das ganze Profil.${S.vereine.filter(v=>abzugVon(S,v.id)).map(v=>` ${esc(v.name)}: ${abzugVon(S,v.id)} Punkte Abzug.`).join('')}</p>
  <button class="knopf" data-besten="tore">Torjäger und beste Noten</button>`;
}

// ----- Kalender: Samstage als Spieltage, Hinrunde ab Mitte August, Rückrunde ab Mitte Januar -----
const tagKey = d => d.toISOString().slice(0,10), plusTage = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate()+n); return x; };
const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'], WTAGE = ['Mo','Di','Mi','Do','Fr','Sa','So'];
// Alle Termine der Saison als Tabelle Tag → Liste
function termine(){
  const T = {}, add = (d, typ, text, extra) => (T[tagKey(d)] = T[tagKey(d)]||[]).push({typ, text, ...extra});
  const plan = (S.training||{}).plan || [];
  for(let t=1; t<=SPIELTAGE; t++){
    const d = datumVon(S,t), sp = S.spiele.find(s=>s.t===t && (s.h===S.eigen||s.g===S.eigen));
    const heim = sp.h===S.eigen, geg = vereinVon(S, heim ? sp.g : sp.h), gesp = sp.th!==null && !(S.live && t===S.spieltag);
    add(d, 'spiel', `${t}. Spieltag: ${heim?'gegen':'bei'} ${geg.name}${gesp?`, ${heim?sp.th+':'+sp.tg:sp.tg+':'+sp.th}`:''}`, {erg: gesp ? ausgang(sp) : '', t, heim});
    const pk = pokalSpielAm(S, S.eigen, t);
    const jt = jugendtagAm(S, t); if(jt>=0) add(plusTage(d, jt-5), 'termin', 'Jugendtag, kein Training');
    if(t>=S.spieltag) plan.forEach((e,i)=> pk && i===2 || i===jt ? 0 : add(plusTage(d, i-5), 'training', `Training: ${EINHEIT[e]}${e==='spezial'?` (${SF[S.training.sf][0]})`:''}`));
  }
  pokalTage().forEach(x=> add(...x));
  BALANCE.transferFenster.forEach(([a,c])=>{ add(plusTage(datumVon(S,a),-6), 'fenster', 'Transferfenster öffnet'); add(datumVon(S,c), 'fenster', 'Transferfenster schließt nach diesem Spieltag'); });
  (S.vorvertraege||[]).forEach(x=>{ const p = S.spieler.find(q=>q.id===x.pid), n = BALANCE.transferFenster.find(([a])=>a>S.spieltag), z = n ? n[0]-1 : SPIELTAGE;
    if(p && (!x.ab || Math.floor(x.ab/100)===S.saison)) add(plusTage(datumVon(S,x.ab ? x.ab%100-1 : z),1), 'termin', `Wechsel ${p.vorname} ${p.name}, Ablöse ${mio(ersteRate(x.abl, x.deal && x.deal.raten))} fällig`); });
  [...geliehenVon(S,S.eigen), ...verliehenVon(S,S.eigen)].filter(p=>p.leihe.bis.saison===S.saison).forEach(p=> add(plusTage(datumVon(S,p.leihe.bis.t),1), 'termin', `Leihe von ${p.vorname} ${p.name} endet`));
  const reise = (vereinVon(S,S.eigen).jugend||{}).reise; if(reise && S.spieltag+reise.rest-1<=SPIELTAGE) add(plusTage(datumVon(S,S.spieltag+reise.rest-1),1), 'termin', `${SICHTER} kommt von seiner Reise zurück`);
  winterTermine().forEach(x=> add(...x)); sommerTermine().forEach(x=> add(...x));
  add(plusTage(datumVon(S,BALANCE.frei.ab),-6), 'termin', 'Ab jetzt sind ablösefreie Wechsel für den Sommer verhandelbar');
  termineOffen(S).filter(x=>x.t<=SPIELTAGE).forEach(x=> add(plusTage(datumVon(S,x.t), x.tag-5), 'termin', terminName(S, x)));
  freiZugaenge(S,S.eigen).forEach(p=> add(new Date(Date.UTC(S.saison+1,6,1)), 'termin', `${p.vorname} ${p.name} kommt ablösefrei`));
  add(plusTage(datumVon(S,34),1), 'termin', 'Auf- und Abwertungen zum Saisonende, Sommerpause und Transferfenster');
  add(new Date(Date.UTC(S.saison+1,5,30)), 'termin', `Verträge bis ${vertragJahr(S.saison)} laufen aus. 18-Jährige aus der Jugend brauchen einen Profivertrag, danach kommt der neue Jahrgang`);
  return T;
}
const fensterAm = d => { const k = tagKey(d); return BALANCE.transferFenster.some(([a,c])=> k>=tagKey(plusTage(datumVon(S,a),-6)) && k<=tagKey(datumVon(S,c))) || k<tagKey(plusTage(datumVon(S,1),-6)) || k>tagKey(datumVon(S,SPIELTAGE)); };
function kalenderSeite(){
  const T = termine(), heuteD = winterOffen(S) ? plusTage(datumVon(S,17), 7) : sommerOffen(S) ? plusTage(datumVon(S,SPIELTAGE), 7) : planungOffen(S) ? plusTage(datumVon(S,1), -35) : datumVon(S, Math.min(S.spieltag, SPIELTAGE));
  const tabs = `<div class="reiter">${[['woche','Woche'],['monat','Monat'],['liste','Spielplan']].map(([k,tx])=>`<button class="knopf ${kTab===k?'voll':''}" data-ktab="${k}" style="flex:1">${tx}</button>`).join('')}</div>`;
  const zeileTag = (d, kurz) => { const ts = T[tagKey(d)]||[];
    return ts.map(x=>`<div class="ktermin ${x.typ} ${x.erg||''}">${esc(x.text)}</div>`).join('') || (kurz?'':'<div class="leise">frei</div>'); };
  if(kTab==='liste') return `<h2>Kalender ${saisonText(S.saison)}</h2>${tabs}${planSeite()}`;
  if(kTab==='woche'){
    const mo = plusTage(heuteD, -5 + kWoche*7);
    const tage = [0,1,2,3,4,5,6].map(i=>plusTage(mo,i));
    return `<h2>Kalender ${saisonText(S.saison)}</h2>${tabs}
    <div class="reihe" style="justify-content:space-between;align-items:center;margin-bottom:8px"><button class="knopf" data-kw="-1">‹ Woche</button><b>${tage[0].getUTCDate()}. ${MONATE[tage[0].getUTCMonth()]} bis ${tage[6].getUTCDate()}. ${MONATE[tage[6].getUTCMonth()]}</b><button class="knopf" data-kw="1">Woche ›</button></div>
    <div class="karte liste">${tage.map((d,i)=>`<div class="kwoche ${fensterAm(d)?'fen':''} ${tagKey(d)===tagKey(heuteD)?'heute':''}"><div class="kdat"><b>${WTAGE[i]}</b><span>${d.getUTCDate()}.${d.getUTCMonth()+1}.</span></div><div>${zeileTag(d)}</div></div>`).join('')}</div>
    <div class="reihe"><button class="knopf" data-nav="training">Training planen</button><button class="knopf" data-kw="0">Zur aktuellen Woche</button></div>
    <p class="leise">Grün hinterlegt: Transferfenster offen.</p>`;
  }
  // Monatsansicht
  const m0 = new Date(Date.UTC(heuteD.getUTCFullYear(), heuteD.getUTCMonth()+kMonat, 1)), jahr = m0.getUTCFullYear(), mon = m0.getUTCMonth();
  const erster = (m0.getUTCDay()+6)%7, tageImMonat = new Date(Date.UTC(jahr, mon+1, 0)).getUTCDate();
  const zellen = []; for(let i=0;i<erster;i++) zellen.push('<div class="ktag leer"></div>');
  for(let n=1;n<=tageImMonat;n++){ const d = new Date(Date.UTC(jahr,mon,n)), ts = T[tagKey(d)]||[], sp = ts.find(x=>x.typ==='spiel');
    const marken = (sp?`<i class="kball ${sp.erg||''}">${sp.heim?'H':'A'}</i>`:'') + (ts.some(x=>x.typ==='training')?'<i class="kpunkt"></i>':'') + (ts.some(x=>x.typ==='termin'||x.typ==='fenster')?'<i class="kstern">★</i>':'');
    zellen.push(`<button class="ktag ${fensterAm(d)?'fen':''} ${tagKey(d)===tagKey(heuteD)?'heute':''} ${kTag===tagKey(d)?'an':''}" data-ktag="${tagKey(d)}"><span>${n}</span>${marken}</button>`); }
  const gew = kTag && T[kTag] ? `<div class="karte"><b>${(d=>`${WTAGE[(d.getUTCDay()+6)%7]}, ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`)(new Date(kTag+'T00:00:00Z'))}</b>${T[kTag].map(x=>`<div class="ktermin ${x.typ} ${x.erg||''}">${esc(x.text)}</div>`).join('')}</div>` : '';
  return `<h2>Kalender ${saisonText(S.saison)}</h2>${tabs}
  <div class="reihe" style="justify-content:space-between;align-items:center;margin-bottom:8px"><button class="knopf" data-km="-1">‹</button><b style="font-size:20px">${MONATE[mon]} ${jahr}</b><button class="knopf" data-km="1">›</button></div>
  <div class="kmonat">${WTAGE.map(w=>`<div class="kkopf">${w}</div>`).join('')}${zellen.join('')}</div>
  <p class="leise">H/A: Heim- oder Auswärtsspiel, nach dem Spiel grün, gelb oder rot. Punkt: Training. Stern: Termin. Grün hinterlegt: Transferfenster. Tag antippen für Details.</p>
  ${gew}`;
}

function planSeite(){
  const meine = S.spiele.filter(s=>s.h===S.eigen||s.g===S.eigen);
  return `<div class="karte" style="padding:6px 8px"><table><thead><tr><th class="r">ST</th><th></th><th>Gegner</th><th class="r">Ergebnis</th></tr></thead><tbody>
  ${meine.map(s=>{ const heim=s.h===S.eigen, geg=heim?s.g:s.h, gesp=s.th!==null && !(S.live && s.t===S.spieltag);
    const erg = gesp ? (heim?`${s.th}:${s.tg}`:`${s.tg}:${s.th}`) : '';
    return `<tr class="${s.t===S.spieltag?'eigen':''}"><td class="r">${s.t}.</td><td>${heim?'H':'A'}</td><td>${wp(geg)}${vname(geg,1)}</td><td class="r ${gesp?ausgang(s):''}">${erg}</td></tr>`; }).join('')}
  </tbody></table></div><p class="leise">Ergebnisse aus eigener Sicht. H heißt Heimspiel, A Auswärtsspiel.</p>`;
}

function geldSeite(){
  const v = vereinVon(S,S.eigen), b = S.buchungen;
  const ein = b.filter(x=>x.betrag>0).reduce((a,x)=>a+x.betrag,0), aus = b.filter(x=>x.betrag<0).reduce((a,x)=>a+x.betrag,0);
  const heim = S.spiele.filter(s=>s.h===S.eigen && s.z && s.th!==null && !(S.live && s.t===S.spieltag)).slice(-1)[0];
  const rahmen = kreditRahmen(S), offenK = kreditOffen(S), frei = rahmen - offenK, rate = (S.kredite||[]).filter(k=>!k.bau).reduce((a,k)=>a+Math.min(k.rate,k.rest),0);
  const kreditTeil = `<div class="karte"><h3 style="margin-top:0">Kredit</h3><p>${offenK?`Offen: <b>${mio(offenK)}</b>, Rate <b>${euro(rate)}</b> je Spieltag. `:''}Kreditrahmen ${mio(rahmen)}, frei ${mio(frei)}. Zinsen ${Math.round(BALANCE.kreditZins*100)} %, getilgt über ${SPIELTAGE} Spieltage.</p>
    <div class="reihe">${[500000,1000000,2000000].map(x=>`<button class="knopf" data-kredit="${x}" ${x>frei?'disabled':''}>${mio(x)} leihen</button>`).join('')}</div>
    <p class="leise">Mehr Ansehen, größerer Rahmen. Die Raten belasten jeden Spieltag, auch in der nächsten Saison.${bauKreditOffen(S)?` Dazu läuft ein Baukredit, offen sind noch ${mio(bauKreditOffen(S))}.`:''}</p></div>`;
  return `<div class="raster wert"><div class="karte breit"><p class="leise">Kontostand</p><p class="zahl ${v.konto<0?'minus':''}">${mio(v.konto)}</p></div>
  <div class="karte"><p class="leise">Einnahmen diese Saison</p><p class="zahl plus">${mio(ein)}</p></div>
  <div class="karte"><p class="leise">Ausgaben diese Saison</p><p class="zahl minus">${mio(aus)}</p></div></div>
  ${bilanzTeil()}
  ${vorvertragKarte()}
  ${handratenKarte()}
  ${klauselKarte()}
  ${ansehenKarte(v)}
  ${planVergleich()}
  ${sponsorKarte()}
  <div class="karte">${heim ? stadionbild(v, Math.min(1, heim.z/platzBeim(heim, v)), monatVon(heim.t)) : ''}<h3 id="eintritt" style="margin-top:0">Eintrittspreise</h3>${preisTeil(v)}
    ${heim?`<p class="leise">Letztes Heimspiel: ${heim.z.toLocaleString('de-DE')} von ${platzBeim(heim, v).toLocaleString('de-DE')} Plätzen.</p>`:''}<div class="reihe"><button class="knopf" data-nav="heimspiele">Vorverkauf und Heimspiele</button><button class="knopf" data-nav="stadion">Stadion ausbauen</button></div></div>
  ${kreditTeil}`;
}

function ansehenKarte(v){
  const n = S.vereine.length, platz = platzVon(tabelle(S), v.id), los = S.spieltag>1, gleich = ansehenNach(S, v, platz), d = gleich-v.ansehen, h = v.ruf||[];
  const zeile = (t, x) => `<p style="display:flex;justify-content:space-between;gap:12px;margin:4px 0"><span>${t}</span><b style="white-space:nowrap">${x}</b></p>`;
  return `<div class="karte"><h3 style="margin-top:0">Fernsehgeld und Ansehen</h3>
    <p>${los?`Platz ${platz} bringt <b>${euro(tvGeldFuer(S, platz))}</b> Fernsehgeld je Spieltag. `:''}Der Erste bekommt ${euro(tvGeldFuer(S, 1))}, der Letzte ${euro(tvGeldFuer(S, n))}.</p>
    <p>Ansehen: <b>${v.ansehen}</b> von ${BALANCE.ansehen.max}, Rang ${ansehenRang(S, v.id)} der Liga</p><div class="balken" style="margin:0 0 8px"><i style="width:${v.ansehen/BALANCE.ansehen.max*100}%"></i></div>
    ${los?`<p>${S.spieltag>SPIELTAGE?`Nach Platz ${platz}`:`Bliebe es bei Platz ${platz}, dann`} ${d?`${d>0?'steigt':'sinkt'} es im Sommer auf <b class="${d>0?'plus':'minus'}">${gleich}</b>`:'bleibt es im Sommer gleich'}.</p>`:''}
    ${zeile('Talente im neuen Jahrgang, im Schnitt', `bis Stärke ${sk1(jugendNiveau(v)+(v.jugend ? v.jugend.etat : 0)*BALANCE.jugend.potenzialJeStufe)}`)}${zeile('Sponsoren bieten je Spieltag etwa', euro(Math.round(sponsorBasisVon(v)/1000)*1000))}${zeile('Einzugsgebiet des Stadions', `${einzugsgebiet(v).toLocaleString('de-DE')} Zuschauer`)}
    ${h.length>1?`<details><summary>Verlauf</summary>${h.slice().reverse().map(([s,a])=>zeile(`Nach der Saison ${saisonText(s)}`, a)).join('')}</details>`:''}
    <p class="leise">Nach jeder Saison verändert sich das Ansehen aller Vereine mit dem Tabellenplatz, ein Titel zählt extra. Es bestimmt auch, ob gute Spieler zu dir wollen. Die Talente ziehen langsamer nach. Mit dem Ruf wachsen die Ansprüche von Fans und Vorstand.</p></div>`;
}

function namenKarte(){
  const n = namenDoppelt(S).length; if(n<NAMEN_GRENZE) return '';
  return `<div class="karte"><h3>Spielernamen</h3><p>${n} Spieler anderer Vereine tragen einen Nachnamen, den es schon gibt. Sie können neue Namen bekommen, danach gibt es fast jeden nur noch einmal.</p>
  <p class="leise">Es ändert sich nur der Name, Gesicht und Werte bleiben. Deine eigenen Spieler, deine Jugend, deine Merkliste, laufende Verhandlungen und alle, die in Meldungen vorkommen, behalten ihren Namen. Zurücknehmen lässt es sich nicht.</p>
  <div class="reihe"><button class="knopf voll" data-akt="namenNeu">Namen auffrischen</button>${S.namen ? '' : '<button class="knopf" data-akt="namenAlt">Alles so lassen</button>'}</div></div>`;
}
function optionenSeite(){
  return `<h2>Optionen</h2>
  ${namenKarte()}
  <div class="karte"><h3>Sichern</h3><p class="leise">Das Spiel speichert automatisch auf diesem Gerät${cloudRef?' und in deinem Claude-Konto':''}. Für eine Sicherung oder den Umzug auf ein anderes Gerät den Spielstand exportieren.</p>
  <div class="reihe"><button class="knopf voll" data-akt="export">Als Datei speichern</button><button class="knopf" data-akt="kopieren">Text kopieren</button></div></div>
  <div class="karte"><h3>Darstellung</h3><select id="themaWahl" aria-label="Darstellung">${Object.keys(THEMEN).map(k=>`<option value="${k}" ${k===thema?'selected':''}>Farben: ${THEMEN[k]}</option>`).join('')}</select>
  <p class="leise">Dunkel schont den Akku und die Augen am Abend. Diese Wahl gilt für dieses Gerät.</p>
  <button class="knopf ${szenenAn?'voll':''}" data-akt="szenen">${szenenAn?'✓ Szenen bei Toren und Karten':'Szenen bei Toren und Karten einschalten'}</button></div>
  <div class="karte"><h3>Bedienung</h3><p><b>Zurück:</b> eine freie Stelle der Seite kurz gedrückt halten. Die Zurück-Geste des Geräts macht dasselbe.</p><p><b>Spielerprofil:</b> einen Spieler gedrückt halten.</p></div>
  <div class="karte"><h3>Schwierigkeit</h3><select id="stufeWahl" aria-label="Schwierigkeit">${Object.keys(STUFE).map(k=>`<option value="${k}" ${k===(S.stufe||'mittel')?'selected':''}>${STUFE[k]}</option>`).join('')}</select>
  <p class="leise">${mehrere(S)?`Gilt nur für ${esc(managerName(S,S.aktiv))}. `:''}Leicht: eigene Mannschaft 7 % stärker. Mittel: alle gleich. Schwer: 7 % schwächer.</p></div>
  ${probeKarte()}
  ${mitspielerOptionen()}
  <div class="karte"><h3>Importieren</h3>${importTeil()}</div>
  <div class="karte"><h3>Neues Spiel</h3><p class="leise">Beendet den aktuellen Spielstand. Vorher exportieren, falls du ihn behalten willst.</p><button class="knopf" data-akt="neuFrage">Neues Spiel beginnen</button><div id="neuBest"></div></div>`;
}

function laden(x, quelle){
  if(probe){ melde('Erst den Probelauf beenden.'); return; }
  if(!gueltig(x)){ melde('Das ist kein gültiger Spielstand.'); return; }
  S = migrieren(x); ansicht = 'buero'; speichern(); render(); melde(`Spielstand geladen (${quelle}).`);
}

document.addEventListener('click', async e=>{
  const b = e.target.closest('button'); if(!b) return;
  const d = b.dataset;
  if(probeSperre(d)) return;
  if(d.nav){ zeige(d.nav); return; }
  if(rueckKlick(d) || pausenKlick(d) || saisonKlick(d) || winterKlick(d) || sommerKlick(d) || vorstandKlick(d) || presseKlick(d) || privatKlick(d)) return;
  if(klauselKlick(d, b) || raumKlick(d) || anwKlick(d) || bankKlick(d) || freiKlick(d, b) || statKlick(d) || aufbauKlick(d) || bilanzKlick(d) || heimKlick(d) || medizinKlick(d) || belKlick(d) || einzelnKlick(d)) return;
  if(d.fanpostauf){ fanTab = 'fans'; zeige('fans'); return; }
  if(d.neu!==undefined && mehrModus){ neuListe.push({name:neuName.trim() || `Manager ${neuListe.length+1}`, idx:+d.neu, stufe:neuStufe}); neuName = ''; render(); window.scrollTo(0,0); return; }
  if(d.mraus!==undefined){ neuListe.splice(+d.mraus,1); renderHalten(); return; }
  if(d.elfer){ const r = S.live.L.es.reihe[liveSeite_(S)], i = r.indexOf(d.elfer); if(i>0){ [r[i-1], r[i]] = [r[i], r[i-1]]; speichern(); renderHalten(); } return; }
  if(d.coach!==undefined){ aktivieren(S, +d.coach); wechselRaus = null; platzTauschAn = false; speichern(); renderHalten(); return; }
  if(d.mweg!==undefined){ $('mwegBest'+d.mweg).innerHTML = `<p><b>Wirklich? Der Computer übernimmt den Verein.</b></p><div class="reihe" style="margin-bottom:8px"><button class="knopf voll" data-mwegja="${d.mweg}">Ja, steigt aus</button><button class="knopf" data-nav="optionen">Abbrechen</button></div>`; return; }
  if(d.mwegja!==undefined){ const n = managerName(S,+d.mwegja), r = managerWeg(S, +d.mwegja); speichern(); renderHalten(); melde(r || `${n} ist ausgestiegen.`); return; }
  if(d.neu!==undefined){ S = neuesSpiel(+d.neu); S.stufe = stufeStart; ansicht='planung'; speichern(); render(); window.scrollTo(0,0); melde('Neues Spiel gestartet. Viel Erfolg!'); return; }
  if(d.profil){ offen = offen===d.profil ? null : d.profil; renderHalten(); return; }
  if(d.elf){
    const v = vereinVon(S,S.eigen), i = v.elf.indexOf(d.elf);
    if(i>=0) v.elf.splice(i,1);
    else if(v.elf.length>=11){ melde('Schon elf Spieler aufgestellt. Erst jemanden herausnehmen.'); return; }
    else v.elf.push(d.elf);
    speichern();
    if(feldWahl===d.elf){ feldWahl = null; platzTauschAn = false; wechselFertig(); } else renderAnker(ankerSetzen(()=>document.querySelector(`#inhalt .zeile[data-elf="${d.elf}"]`)));
    return;
  }
  if(d.raus && platzTauschAn && wechselRaus && d.raus!==wechselRaus){ plaetzeTauschenUndSagen(wechselRaus, d.raus); return; }
  if(d.raus){ if(wechselRaus===null && bankWahl===null) wechselOrtMerken(b); platzTauschAn = false; bankWahl = null; wechselRaus = wechselRaus===d.raus ? null : d.raus; if(wechselRaus) wechselZeigen(); else wechselFertig(); return; }
  if(d.filter){ marktFilter = d.filter==='alle' ? '' : d.filter; offen = null; renderHalten(); return; }
  if(d.markt){ offen = offen===d.markt ? null : d.markt; vh = null; renderHalten(); return; }
  if(terminKlick(d)) return;
  if(d.gespr){ const x = terminFaellig(S), r = x && x.pid===d.gpid && terminArt(x)==='einzel' ? gespraech(S, d.gpid, d.gespr) : 'Dafür brauchst du erst einen Termin.'; speichern(); renderHalten(); melde(r); return; }
  if(d.ktab){ kTab = d.ktab; kTag = null; renderHalten(); return; }
  if(d.km){ kMonat += +d.km; kTag = null; renderHalten(); return; }
  if(d.kw!==undefined){ kWoche = +d.kw===0 ? 0 : kWoche + +d.kw; renderHalten(); return; }
  if(d.ktag){ kTag = kTag===d.ktag ? null : d.ktag; renderHalten(); return; }
  if(d.akt==='vertraege'){ gWahl = null; zeige('vertraege'); return; }
  if(d.wgespr){ gWahl = d.wgespr; zeige('gespraeche'); return; }
  if(d.gwahl){ gWahl = d.gwahl; renderHalten(); const z = $('gespraeche'); if(z) z.scrollIntoView(); return; }
  if(leihKlick(d)) return;
  if(d.nachverh!==undefined){ const r = terminFuehren(S, (S.angebote[+d.nachverh]||{}).pid, ['gebot'], ()=>nachverhandeln(S, +d.nachverh)); speichern(); renderHalten(); melde(r); return; }
  if(d.akt==='bieten'){ const pid = d.pid, e = S.markt.find(x=>x.id===pid), a = $('vAbl'), g = $('vGeh'), j = $('vJahre');
    const r = angebotMachen(S, pid, a ? +a.value : (e&&e.vereinOk), +g.value, +j.value); speichern(); if(r.ok){ offen = null; vh = null; } renderHalten(); melde(r.text); return; }
  if(d.annehmen!==undefined){ const r = angebotAnnehmen(S, +d.annehmen); speichern(); renderHalten(); melde(r); return; }
  if(d.ablehnen!==undefined){ S.angebote.splice(+d.ablehnen,1); speichern(); renderHalten(); melde('Gebot abgelehnt.'); return; }
  if(d.liste){ const [pid, f] = d.liste.split('|'), p = S.spieler.find(x=>x.id===pid); p.vk = +f ? Math.round(marktwert(p)*f/50000)*50000 : null; speichern(); renderHalten(); melde(p.vk ? `${p.name} steht für ${mio(p.vk)} auf der Liste. Gebote kommen nach den Spieltagen, solange das Fenster offen ist.` : `${p.name} ist nicht mehr auf der Liste.`); return; }
  if(d.stab){ const [r, st] = d.stab.split('|'); if(+st>stabVon(S)[r] && vorstandSperre(S)){ melde(vorstandSperre(S)); return; } stabVon(S)[r] = +st; if(r==='training' && !+st) S.stab.auto = false; speichern(); renderHalten(); melde(+st ? `${STAB[r].namen[st-1]} ist verpflichtet.` : `${STAB[r].titel} entlassen.`); return; }
  if(d.akt==='planUebernehmen'){ const v = planVorschlag(S); S.training.plan = v.plan; S.training.sf = v.sf; itBesetzen(S, true); speichern(); renderHalten(); melde('Plan übernommen.'); return; }
  if(d.akt==='planAuto'){ S.stab.auto = !S.stab.auto; if(S.stab.auto){ const v = planVorschlag(S); S.training.plan = v.plan; S.training.sf = v.sf; itBesetzen(S, true); } speichern(); renderHalten(); melde(S.stab.auto ? 'Der Assistent plant ab jetzt jede Woche.' : 'Du planst wieder selbst.'); return; }
  if(d.akt==='tkUebernehmen'){ const e = scoutEmpfehlung(S); if(e){ Object.assign(taktikVon(vereinVon(S,S.eigen)), e.tk); mdAufloesen(eigeneOrdnung(S)); speichern(); renderHalten(); melde('Taktik übernommen. Ändern kannst du sie im Bereich Taktik.'); } return; }
  if(d.akt==='tippWeg'){ hinweisGelernt(); return; }
  if(d.akt==='profilZu'){ profilSchliessen(); return; }
  if(d.akt==='profilWeiter'){ profilNaechster(); return; }
  if(d.akt==='zeileWeiter'){ zeileWeiter(); return; }
  if(d.akt==='szenen'){ szenenSetzen(!szenenAn); renderHalten(); return; }
  if(d.akt==='thema'){ themaSetzen(istDunkel() ? 'hell' : 'dunkel'); renderHalten(); return; }
  if(d.kredit){ const r = kreditAufnehmen(S, +d.kredit); speichern(); renderHalten(); melde(r); return; }
  if(d.feld && platzTauschAn && feldWahl && d.feld!==feldWahl){ plaetzeTauschenUndSagen(feldWahl, d.feld); return; }
  if(d.feld || d.platz){ const neu = d.feld || 'platz:'+d.platz; if(feldWahl===null) wechselOrtMerken(); platzTauschAn = false; feldWahl = feldWahl===neu ? null : neu; if(feldWahl) wechselZeigen(); else wechselFertig(); return; }
  if(d.tausch){ const v = vereinVon(S,S.eigen), i = v.elf.indexOf(feldWahl), rolle = rollenVon(S,v);
    if(i>=0){ v.elf[i] = d.tausch; rolle[d.tausch] = rolle[feldWahl]; ordnungErben(v.ort, taktikVon(v), feldWahl, d.tausch); } else if(feldWahl && feldWahl.startsWith('platz:') && v.elf.length<11){ v.elf.push(d.tausch); rolle[d.tausch] = feldWahl.slice(6); }
    feldWahl = null; platzTauschAn = false; speichern(); wechselFertig(); return; }
  if(d.rein){
    if(liveWechsel(S, wechselRaus, d.rein)){ const m = spielerMap(S), raus = wechselRaus; wechselRaus = null; speichern(); wechselFertig(); melde(`${m[d.rein].name} kommt für ${m[raus].name}.`); }
    else melde(`Keine Wechsel mehr möglich (höchstens ${wechselMax(S.live.L)}).`);
    return;
  }
  const akt = d.akt;
  if(akt==='platzTausch'){ platzTauschAn = !platzTauschAn; renderHalten(); const f = eigenesFeld(); if(platzTauschAn && f) window.scrollTo(0, f.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 90); return; }
  if(akt==='ordnen'){ const v = vereinVon(S,S.eigen); elfOrdnen(S, v, v.formation); feldWahl = null; speichern(); renderHalten(); melde('Alle stehen auf ihrem besten Platz.'); return; }
  if(akt==='gelesen'){ meldungenAblegen(S); speichern(); renderHalten(); return; }
  if(akt==='hinweisWeg' || akt==='hinweisElf'){ delete S.hinweis; speichern(); if(akt==='hinweisElf') zeige('elf'); else renderHalten(); return; }
  if(akt==='wechselAbbruch'){ platzTauschAn = false; wechselRaus = null; wechselFertig(); return; }
  if(akt==='fortsetzen'){ S = lokalLaden(); ansicht='buero'; render(); return; }
  if(akt==='mehrAn' || akt==='mehrAus'){ mehrModus = akt==='mehrAn'; neuListe = []; render(); return; }
  if(akt==='mehrStart'){ S = neuesSpiel(neuListe); S.uebergabe = true; mehrModus = false; neuListe = []; ansicht = 'buero'; speichern(); render(); window.scrollTo(0,0); return; }
  if(akt==='mHinzu'){ const name = $('mName').value.trim(); if(!S.manager[S.aktiv].name || !name){ melde('Bitte erst beide Namen eintragen.'); return; }
    const r = managerHinzu(S, $('mVerein').value, name, $('mStufe').value); speichern(); renderHalten(); melde(r || `${name} ist dabei und kommt dran, sobald du im Büro fertig bist.`); return; }
  if(akt==='uebernehmen'){ S.uebergabe = false; gWahl = null; vh = null; speichern(); zeige(S.live ? 'live' : startOrt()); rueckMelden(); return; }
  if(akt==='zugFertig' || akt==='zugOhne'){ if(terminHalt()) return; zugBeenden(S, akt==='zugOhne'); speichern(); zeige(S.live ? 'live' : startOrt()); rueckMelden(); return; }
  if(akt==='weitergeben'){ weitergeben(S); speichern(); zeige(S.live ? 'live' : startOrt()); rueckMelden(); return; }
  if(akt==='woche' && winterOffen(S)){ zeige('winter'); return; }
  if(akt==='woche'){ zeige('woche'); wochenUhrStart(); return; }
  if(akt==='wochePause'){ wochenPause(); window.scrollTo(0,0); return; }
  if(akt==='wocheRest'){ wochenUhrStop(); wocheSpielen(S, true); speichern(); render(); window.scrollTo(0,0); return; }
  if(akt==='anpfiff'){ const r = spieltagStarten(S); speichern(); zeige('live'); if(r&&r.aufgefuellt) melde('Aufstellung war unvollständig, die beste Elf in deiner Formation spielt.'); return; }
  if(akt==='sofort'){ if(terminHalt()) return; const r = spieltagSpielen(S); speichern(); zeige(berichtNach()); rueckMelden(); if(r&&r.aufgefuellt) melde('Aufstellung war unvollständig, die beste Elf in deiner Formation hat gespielt.'); return; }
  if(akt==='uhrStart'){ uhrStart(); return; }
  if(akt==='uhrPause'){ uhrStop(); speichern(); render(); window.scrollTo(0,0); return; }
  if(akt==='naechster' || akt==='bisEnde'){
    if(!S.live){ zeige(berichtNach()); rueckMelden(); return; }
    uhrStop(); wechselRaus = null;
    liveBis(S, akt==='bisEnde' ? Infinity : Math.min(spielLaenge(S.live.L),(Math.floor(S.live.L.min/15)+1)*15));
    speichern();
    if(!S.live){ zeige(berichtNach()); rueckMelden(); } else { render(); window.scrollTo(0,0); }
    return;
  }
  if(akt==='aufdecken'){ S.bericht.gezeigt = (S.bericht.gezeigt||0)+1; if(S.bericht.gezeigt>=S.bericht.liste.length) S.bericht.neu = false; speichern(); render(); window.scrollTo(0,0); return; }
  if(akt==='alleAufdecken'){ S.bericht.gezeigt = S.bericht.liste.length; S.bericht.neu = false; speichern(); render(); window.scrollTo(0,0); return; }
  if(akt==='export'){
    const name = `fussballmanager-${S.saison}-st${S.spieltag}.json`, data = JSON.stringify(S);
    try{
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if(dl){ await dl.save({filename:name, data}); melde('Datei gespeichert.'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data],{type:'application/json'})); a.download = name; a.click();
      melde('Download gestartet.');
    }catch(err){ melde('Speichern nicht möglich. Nimm „Text kopieren“.'); }
    return;
  }
  if(akt==='kopieren'){ try{ await navigator.clipboard.writeText(JSON.stringify(S)); melde('Spielstand kopiert. In eine Notiz einfügen und aufheben.'); }catch(err){ melde('Kopieren nicht möglich.'); } return; }
  if(akt==='importText'){ try{ laden(JSON.parse($('importText').value), 'Text'); }catch(err){ melde('Der Text ist kein gültiger Spielstand.'); } return; }
  if(akt==='namenNeu'){ const n = namenAuffrischen(S); speichern(); render(); melde(`${n} Spieler haben neue Namen. Die Trikots werden gerade neu beflockt.`); return; }
  if(akt==='namenAlt'){ S.namen = 1; speichern(); render(); melde('Die Namen bleiben. Unter „Optionen“ kannst du es dir anders überlegen.'); return; }
  if(akt==='neuFrage'){ $('neuBest').innerHTML = '<p><b>Wirklich? Der aktuelle Spielstand wird überschrieben.</b></p><div class="reihe"><button class="knopf voll" data-akt="neuJa">Ja, neues Spiel</button><button class="knopf" data-akt="neuNein">Abbrechen</button></div>'; return; }
  if(akt==='neuNein'){ $('neuBest').innerHTML=''; return; }
  if(akt==='neuJa'){ S = null; try{ localStorage.removeItem(KEY); }catch(err){} if(cloudRef){ try{ await cloudRef.delete(); }catch(err){} } render(); return; }
});
document.addEventListener('change', e=>{
  const t = e.target;
  if(t.dataset && t.dataset.std){ standardSetzen(t.dataset.std, t.value); return; }
  if(t.dataset && t.dataset.tk){
    const key = t.dataset.tk, wert = key==='sw' ? t.value : +t.value;
    if(S.live && ansicht==='live') liveTk(S, key, wert); else taktikVon(vereinVon(S,S.eigen))[key] = wert;
    speichern(); renderHalten(); return;
  }
  if(t.dataset && t.dataset.vh){ const pid = offen; vh = vh && vh.pid===pid ? vh : {pid, abl:$('vAbl')?$('vAbl').value:0, geh:$('vGeh').value, jahre:$('vJahre').value}; vh[t.dataset.vh] = t.value; renderHalten(); return; }
  if(t.dataset && t.dataset.mannwahl){ ordnungSichern(mannSetzen(eigeneOrdnung(S), t.dataset.mannwahl, t.value)); return; }
  if(t.dataset && (leihAuswahl(t) || statAuswahl(t) || belWahl(t) || einzelnWahl(t))) return;
  if(t.dataset && t.dataset.vk){ const p = S.spieler.find(x=>x.id===t.dataset.vk); p.vk = +t.value || null; speichern(); renderHalten(); melde(p.vk ? `${p.name} steht für ${mio(p.vk)} auf der Liste.` : `${p.name} ist nicht mehr auf der Liste.`); return; }
  if(t.dataset && t.dataset.tag!==undefined){ S.training.plan[+t.dataset.tag] = t.value; itBesetzen(S, true); speichern(); renderHalten(); return; }
  if(t.id==='neuStufe'){ neuStufe = t.value; return; }
  if(t.id==='neuName'){ neuName = t.value; return; }
  if(t.id==='ichName'){ S.manager[S.aktiv].name = t.value.trim(); speichern(); return; }
  if(t.id==='sfWahl'){ S.training.sf = t.value; itBesetzen(S, true); speichern(); renderHalten(); return; }
  if(t.id==='gWahl'){ gWahl = t.value || null; renderHalten(); return; }
  if(t.id==='mSort'){ marktSort = t.value; renderHalten(); return; }
  if(t.id==='mMax'){ marktMax = t.value; renderHalten(); return; }
  if(t.id==='mAlter'){ marktAlter = t.value; renderHalten(); return; }
  if(t.dataset && t.dataset.zuschlag){ S.zuschlag = {...S.zuschlag, [t.dataset.zuschlag]:+t.value}; speichern(); renderHalten(); return; }
  if(t.dataset && t.dataset.test){ planungVon(S).tests[+t.dataset.test] = t.value; speichern(); renderHalten(); return; }
  if(t.dataset && t.dataset.wtest){ winterVon(S).tests[+t.dataset.wtest] = t.value; speichern(); renderHalten(); return; }
  if(t.id==='preisWahl'){ S.ticketpreis = +t.value; speichern(); renderHalten(); melde(`Eintritt jetzt ${t.value} €.`); return; }
  if(t.id==='stufeStart'){ stufeStart = t.value; return; }
  if(t.id==='stufeWahl'){ S.stufe = t.value; speichern(); melde(`Schwierigkeit: ${STUFE[t.value]}.`); return; }
  if(t.id==='ausrWahl'){ taktikVon(vereinVon(S,S.eigen)).ausrichtung = +t.value; speichern(); renderHalten(); return; }
  if(t.id==='liveAusr'){ liveTaktik(S, +t.value); speichern(); renderHalten(); return; }
  if(t.id==='liveForm' && t.value){ const f = t.value; liveFormation(S, f); deckModus = anwModus = false; wechselRaus = null; speichern(); renderHalten(); melde(`${f} steht. Die Verteilung ist ein Vorschlag, zieh die Spieler dorthin, wo du sie haben willst.`); const x = eigenesFeld(); if(x) x.scrollIntoView({block:'center'}); return; }
  if(t.id==='themaWahl'){ themaSetzen(t.value); renderHalten(); return; }
  if(t.id==='wTempoWahl'){ wTempo = t.value; try{ localStorage.setItem('fm_wochentempo', wTempo); }catch(err){} return; }
  if(t.id==='feldSicht'){ sichtSetzen(t.value); uhrStop(); uhrStart(); return; }
  if(t.id==='tempoWahl'){ tempo = +t.value; try{ localStorage.setItem('fm_tempo', String(tempo)); }catch(err){} if(uhr){ uhrStop(); uhrStart(); } return; }
  if(t.id==='formWahl'){ elfOrdnen(S, vereinVon(S,S.eigen), t.value); feldWahl = null; speichern(); renderHalten(); melde(`Deine Elf steht jetzt im ${t.value}.`); return; }
  if(t.id==='besteWahl' && t.value){ aufstellen(S, vereinVon(S,S.eigen), t.value); feldWahl = null; speichern(); renderHalten(); melde(`Beste Elf im ${t.value} aufgestellt.`); return; }
  if(t.id!=='importDatei') return;
  const f = t.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ try{ laden(JSON.parse(r.result), 'Datei'); }catch(err){ melde('Die Datei ist kein gültiger Spielstand.'); } };
  r.readAsText(f);
});

// Start: lokalen Stand zeigen, Cloud-Kopie nachladen, wenn sie neuer ist
S = lokalLaden();
if(S && S.live) ansicht = 'live';
render();
window.fmBereit = true; // das Notprogramm in index.html greift nur, wenn es bis hierher nicht kommt
cloudHolen().then(async ref=>{
  cloudRef = ref; if(!ref) return;
  try{
    const snap = await ref.get();
    if(snap.exists){
      const dat = snap.data(), c = dat.z ? JSON.parse(await entpacken(dat.z)) : dat.spiel ? JSON.parse(JSON.stringify(dat.spiel)) : JSON.parse(dat.json);
      if(gueltig(c) && (!S || (c.gespeichert||0) > (S.gespeichert||0))){ S = migrieren(c); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} render(); melde('Spielstand aus deinem Konto geladen.'); }
    } else if(S) cloudSchreiben();
  }catch(e){}
});
