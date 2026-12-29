// ================= Eigener Datensatz und zweiter Spielstand: Auswahl auf der Startseite, Karten in den Optionen =================
// Gespielt wird immer der Stand unter KEY. Ein zweiter kann beiseiteliegen (ABLAGE), beide tauschen nur die Plätze, umgerechnet wird dabei nichts.
const ABLAGE = KEY + '_ablage', ABLAGE_NAME = KEY + '_ablage_name';
let dsWahl = false, dsKopf = null; // dsWahl: Das nächste neue Spiel beginnt mit dem Datensatz. dsKopf: Name und Umfang der gespeicherten Datei
const lagerLesen = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
function dsInfo(){ if(dsKopf) return dsKopf; const D = dsLesen(); if(!D) return null; const v = dsVereine(D); return dsKopf = {name:D.name, vereine:v.length, spieler:v.reduce((a,x)=>a+x[4].length,0)}; }
const neueWelt = () => dsWahl && dsLesen() || undefined; // Datensatz für ein neues Spiel, sonst die erfundene Welt

// Datei auf dem Gerät ablegen, sie ersetzt die vorige. false: kein Platz, dann bleibt alles wie vorher
function dsAblegen(D){
  const {wappen:bilder, ...rest} = D; // Bilder liegen getrennt, sonst fehlt der Platz den Spielständen
  try{ localStorage.setItem(DS_KEY, JSON.stringify(rest)); }catch(e){ melde('Dafür reicht der Speicher auf diesem Gerät nicht. Es hat sich nichts geändert.'); return false; }
  dsSpeicher = dsKopf = null; dsWahl = true; renderHalten();
  dsBilderSichern(D.id, bilder).then(ok=>{ renderHalten(); if(!ok) melde('Datensatz geladen. Für die Wappen reicht der Speicher auf diesem Gerät nicht, nach dem nächsten Start fehlen sie wieder.'); });
  return true;
}
function dsSpeichern(D){
  const fehler = dsFehler(D); if(fehler){ melde(fehler); return; }
  if(S && S.ds && D.id!==S.ds.id){ dsNeu = D; dsWeicht = null; if(ansicht!=='optionen') ansichtSetzen('optionen'); render(); $('dsNeuKarte').scrollIntoView({block:'center'}); return; } // andere Saison: geht nur mit einem neuen Spiel
  const bilder = !!D.wappen; if(!dsAblegen(D)) return;
  melde(S && S.ds ? bilder ? 'Datensatz und Wappen geladen. Dein Spielstand läuft damit weiter.' : 'Datensatz geladen. Dein Spielstand läuft damit weiter.' : S ? 'Datensatz geladen. Dein Spielstand bleibt, wie er ist. Unter „Optionen“ kannst du ein zweites Spiel damit anfangen.' : 'Datensatz geladen. Such dir unten einen Verein aus.');
}
// ----- Eine Datei mit anderer Kennung, während ein Spiel mit Datensatz läuft: Von hier geht es direkt in ein neues Spiel -----
let dsNeu = null, dsWeicht = null; // dsNeu: die gewählte, noch nicht abgelegte Datei. dsWeicht: welcher Spielstand Platz macht, 'hier' oder 'dort'
function dsNeuKarte(){
  const n = ablageName(), hier = esc(standName(S)), dort = esc(n), neu = esc(dsNeu.name), ab = '<button class="knopf" data-akt="dsNeuAb">Abbrechen</button>', kopf = `<div class="karte warn" id="dsNeuKarte"><h3>Datensatz „${neu}“</h3>`;
  const folge = x => `<p class="leise">Auf dem Gerät liegt immer nur ein Datensatz. ${x} läuft weiter, zeigt danach aber gezeichnete Wappen, und neu auftauchende Vereine bekommen erfundene Spieler.</p>`;
  const dortDs = n && /"ds":\{"id":/.test(lagerLesen(ABLAGE)||'');
  if(!n) return `${kopf}<p>Dein Spiel läuft mit „${esc(S.ds.name)}“. Die neue Datei gilt für ein neues Spiel. <b>${hier}</b> legen wir dafür beiseite, du kannst jederzeit zurück.</p>${folge('Dein jetziges Spiel')}<div class="reihe"><button class="knopf voll" data-akt="dsNeuLos">Neues Spiel beginnen</button>${ab}</div></div>`;
  if(!dsWeicht) return `${kopf}<p>Dein Spiel läuft mit „${esc(S.ds.name)}“. Die neue Datei gilt für ein neues Spiel, und Platz ist nur für zwei Spielstände. Welcher soll weichen?</p><div class="reihe"><button class="knopf" data-akt="dsNeuHier">${hier} (läuft gerade)</button><button class="knopf" data-akt="dsNeuDort">${dort} (liegt beiseite)</button>${ab}</div></div>`;
  return `${kopf}${dsWeicht==='hier' ? `<p><b>${hier}</b> wird überschrieben, sobald du einen neuen Verein auswählst. <b>${dort}</b> bleibt erhalten.</p>${dortDs ? folge(dort) : ''}` : `<p><b>${dort}</b> wird jetzt gelöscht. <b>${hier}</b> bleibt erhalten und liegt danach beiseite.</p>${folge(hier)}`}
    <p class="leise">${dsWeicht==='hier' ? 'Willst du ihn aufheben, tipp vorher unten auf „Als Datei speichern“.' : 'Willst du ihn aufheben, wechsle erst dorthin und speichere ihn als Datei.'}</p><div class="reihe"><button class="knopf voll" data-akt="dsNeuLos">${dsWeicht==='hier' ? 'Weiter zur Vereinswahl' : 'Löschen und neu beginnen'}</button>${ab}</div></div>`;
}
function dsNeuStart(){
  if(fremdOffen || fremdGespeichert()){ fremdZeigen(); return; }
  const D = dsNeu, alt = lagerLesen(DS_KEY), bilderAlt = dsBilder, dort = lagerLesen(ABLAGE), name = lagerLesen(ABLAGE_NAME); if(!dsAblegen(D)) return;
  if(dsWeicht==='hier') speichern(); // bleibt liegen, bis das neue Spiel ihn überschreibt
  else{ try{ localStorage.removeItem(ABLAGE); }catch(e){}
    if(!ablageTauschen()){ try{ if(dort!==null){ localStorage.setItem(ABLAGE, dort); localStorage.setItem(ABLAGE_NAME, name||''); } if(alt===null) localStorage.removeItem(DS_KEY); else localStorage.setItem(DS_KEY, alt); }catch(e){} dsSpeicher = dsKopf = null; dsBilderSichern(bilderAlt.id, bilderAlt.id && bilderAlt.b); return; } }
  dsNeu = dsWeicht = null; uhrStop(); S = null; vh = null; ansicht = 'buero'; neuListe = []; render(); window.scrollTo(0,0); melde(`„${D.name}“ ist geladen. Such dir unten einen Verein aus.`);
}
// Startseite: mit welchen Vereinen das neue Spiel beginnt
function weltKarte(){
  const i = dsInfo(), an = !!(i && dsWahl);
  return `<div class="karte" id="weltKarte"><h3 style="margin-top:0">Vereine und Spieler</h3>
    ${i ? `<div class="reihe"><button class="knopf ${an?'':'voll'}" data-akt="dsAus" aria-pressed="${!an}">Erfundene</button><button class="knopf ${an?'voll':''}" data-akt="dsAn" aria-pressed="${an}">Datensatz: ${esc(i.name)}</button></div>
    <p class="leise">Im Datensatz stehen ${i.vereine.toLocaleString('de-DE')} Vereine und ${i.spieler.toLocaleString('de-DE')} Spieler. Er liegt nur auf diesem Gerät.</p><details><summary>Datensatz ersetzen oder entfernen</summary>${dsDatei()}<div class="reihe" style="margin-top:8px"><button class="knopf" data-akt="dsWeg">Datensatz entfernen</button></div></details>`
    : `<p>Das Spiel bringt erfundene Vereine und Spieler mit. Hast du eine Datensatz-Datei, wähl sie hier aus. Sie bleibt auf diesem Gerät.</p>${dsDatei()}`}</div>`;
}
const dsDatei = () => '<input type="file" id="dsDatei" accept=".json,application/json" aria-label="Datensatz-Datei wählen" style="min-height:44px;font-size:16px">';
// Optionen: Datei erneuern, oder der laufende Stand braucht einen Datensatz, der auf diesem Gerät fehlt
function dsFehltKarte(){
  if(!S.ds) return ''; if(dsNeu) return dsNeuKarte();
  if((dsLesen()||{}).id===S.ds.id) return `<div class="karte" id="dsKarte"><h3>Datensatz</h3><p>Du spielst mit „${esc(S.ds.name)}“, ${dsBilder.id===S.ds.id ? 'samt Vereinswappen' : 'die Wappen sind gezeichnet'}. Hast du eine neuere Datei davon, etwa mit Wappen, wähl sie hier aus. Dein Spielstand bleibt, wie er ist.</p>${dsDatei()}</div>`;
  return `<div class="karte warn"><h3>Datensatz fehlt</h3><p>Dieser Spielstand gehört zum Datensatz „${esc(S.ds.name)}“. Auf diesem Gerät liegt er nicht. Du kannst weiterspielen, neue Gegner aus anderen Ligen bekommen dann aber erfundene Spieler.</p>${dsDatei()}</div>`;
}

// ----- Zweiter Spielstand -----
const standName = x => `${vereinVon(x, x.eigen).name}, Saison ${saisonText(x.saison)}`;
const ablageName = () => lagerLesen(ABLAGE)===null ? '' : lagerLesen(ABLAGE_NAME)||'zweiter Spielstand';
const ablageStart = () => ablageName() ? `<button class="gross" data-akt="ablageHer">Zurück zu: ${esc(ablageName())}</button>` : '';
function standKarte(){
  const n = ablageName(), geht = !probe;
  return `<div class="karte" id="standKarte"><h3>${n ? 'Zwei Spielstände' : 'Neues Spiel'}</h3>
  ${n ? `<p>Du spielst gerade <b>${esc(standName(S))}</b>. Beiseite liegt <b>${esc(n)}</b>.</p><div class="reihe"><button class="knopf voll" data-akt="ablageTausch" ${geht?'':'disabled'}>Dorthin wechseln</button><button class="knopf" data-akt="neuFrage">Aktuellen Spielstand ersetzen</button></div>`
    : `<p>Dein Spielstand bleibt erhalten und wartet, bis du zurückwechselst. Auch ein Spiel mit eigenem Datensatz fängst du hier an.</p><button class="knopf voll" data-akt="ablageNeu" ${geht?'':'disabled'}>Zweites Spiel beginnen</button>
    <p class="leise" style="margin-top:14px">Oder den aktuellen Spielstand aufgeben und ersetzen:</p><button class="knopf" data-akt="neuFrage">Aktuellen Spielstand ersetzen</button>`}<div id="neuBest"></div></div>`;
}
// Den laufenden Stand beiseitelegen oder mit dem anderen tauschen. Klappt ein Schritt nicht, steht danach alles wie vorher
// Auf der Startseite (S leer) kann unter KEY noch ein Stand liegen, auch der wird dann getauscht und nicht überschrieben
function ablageTauschen(){
  if(fremdOffen || fremdGespeichert()){ fremdZeigen(); return false; }
  const alt = lagerLesen(KEY), hier = S ? JSON.stringify(S) : alt, dort = lagerLesen(ABLAGE), nameAlt = lagerLesen(ABLAGE_NAME);
  const setzen = (k, x) => { if(x===null) localStorage.removeItem(k); else localStorage.setItem(k, x); };
  try{ setzen(KEY, dort); setzen(ABLAGE, hier); setzen(ABLAGE_NAME, S ? standName(S) : alt===null ? null : standName(JSON.parse(alt))); }
  catch(e){ try{ setzen(ABLAGE, null); setzen(KEY, alt); setzen(ABLAGE, dort); setzen(ABLAGE_NAME, nameAlt); }catch(x){} melde('Dafür reicht der Speicher auf diesem Gerät nicht. Es hat sich nichts geändert.'); return false; }
  fensterZeichnen(); return true;
}
function dsKlick(akt){
  if(akt==='dsAn' || akt==='dsAus'){ dsWahl = akt==='dsAn'; neuListe = []; renderHalten(); return true; }
  if(akt==='dsWeg'){ try{ localStorage.removeItem(DS_KEY); }catch(e){} dsBilderSichern(null).then(renderHalten); dsSpeicher = dsKopf = null; dsWahl = false; neuListe = []; renderHalten(); melde('Datensatz entfernt.'); return true; }
  if(akt.startsWith('dsNeu')){ if(!dsNeu) return true;
    if(akt==='dsNeuLos'){ if(probe) melde('Erst den Probelauf beenden.'); else dsNeuStart(); return true; }
    if(akt==='dsNeuAb') dsNeu = dsWeicht = null; else dsWeicht = akt==='dsNeuHier' ? 'hier' : 'dort';
    renderHalten(); return true; }
  if(!['ablageNeu','ablageTausch','ablageHer'].includes(akt)) return false;
  if(probe){ melde('Erst den Probelauf beenden.'); return true; }
  if(!ablageTauschen()) return true; dsNeu = dsWeicht = null;
  uhrStop(); S = akt==='ablageNeu' ? null : lokalLaden(); vh = null; ansicht = 'buero'; if(S) ansichtSetzen(S.live ? 'live' : startOrt());
  render(); window.scrollTo(0,0);
  if(S){ feierMelden(); melde(`Du spielst jetzt ${standName(S)}.`); } else melde('Dein Spielstand liegt sicher beiseite. Such dir einen Verein aus.');
  return true;
}
document.addEventListener('change', e=>{
  const f = e.target.id==='dsDatei' && e.target.files[0]; if(!f) return; const r = new FileReader();
  r.onload = ()=>{ let D = null; try{ D = JSON.parse(r.result); }catch(err){} dsSpeichern(D); }; r.onerror = ()=>melde('Die Datei ließ sich nicht lesen.'); r.readAsText(f);
  e.target.value = ''; // sonst meldet der Browser dieselbe, inzwischen ausgebesserte Datei kein zweites Mal
});
