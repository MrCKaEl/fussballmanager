// ================= Als App: installieren, neue Versionen, ein Fenster zur Zeit =================
// Das Holen und Prüfen neuer Versionen macht sw.js, hier steht nur, wann gefragt und wann neu geladen wird.
// eigenerStand erst beim Aufruf lesen: Beim Laden dieser Datei stehen die folgenden Skripte noch nicht in der Seite.
// Im Claude-Artefakt und beim Öffnen als Datei fehlt das Manifest oder der Server, dort bleibt alles davon aus.
const appGeht = !!('serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol) && document.querySelector('link[rel=manifest]'));
const inHuelle = !!window.FmApp; // die Android-App aus dem Ordner android/, mit eigenem Speicher unabhängig vom Browser
const alsApp = () => inHuelle || matchMedia('(display-mode: standalone)').matches;
const APK = 'app/fussballmanager.apk';
// Die Android-App sichert über die Dateiauswahl von Android und meldet sich danach hier
window.fmGesichert = gut => melde(gut ? 'Datei gespeichert.' : 'Die Datei ließ sich nicht speichern. Wähle bitte einen anderen Ordner.');
const eigenerStand = () => [...document.querySelectorAll('link[rel=stylesheet],script[src]')].map(e => ((e.getAttribute('href')||e.getAttribute('src')).match(/\?v=\w+/)||[''])[0]).join('');
const APP_WARTEN = {pruefung:10*60e3, lange:30*60e3}; // so oft beim Zurückkehren fragen, ab wann eine Rückkehr wie ein Neustart gilt
let installFrage = null, neuerStand = null, appOffline = false, appGeprueft = 0, appWegSeit = 0, beruehrt = false;

function neuLaden(){ if(uhr) uhrStop(); speichern(); if(!fremdOffen) location.reload(); }
// Solange noch nichts angetippt wurde, wird still neu geladen, sonst erscheint das Band. Je Version nur einmal, damit nie eine Schleife entsteht.
function neuMelden(){
  let schon = null; try{ schon = sessionStorage.getItem('fm_app_neu'); }catch(e){ schon = neuerStand; }
  if(!beruehrt && schon!==neuerStand && !fremdOffen){ try{ sessionStorage.setItem('fm_app_neu', neuerStand); }catch(e){ return neuBand(); } neuLaden(); return; }
  neuBand();
}
function neuBand(){ const b = $('neuband'); if(!b) return; const an = !!neuerStand && !(S && S.live); if(b.hidden===!an) return; b.hidden = !an;
  b.innerHTML = an ? '<span><b>Eine neue Version ist da.</b> Dein Spielstand bleibt.</span><button class="knopf voll" data-akt="appNeu">Jetzt laden</button>' : ''; }

async function appPruefen(){
  if(!appGeht) return 'fehler';
  try{
    appGeprueft = Date.now();
    const reg = await navigator.serviceWorker.ready;
    const x = await new Promise((ja, nein) => { const k = new MessageChannel(); k.port1.onmessage = e => ja(e.data); setTimeout(nein, 60000); reg.active.postMessage({was:'pruefen'}, [k.port2]); });
    if(x.fehler) return 'fehler';
    appOffline = true;
    if(x.stand===eigenerStand()){ neuerStand = null; neuBand(); return 'aktuell'; }
    neuerStand = x.stand; return 'neu';
  }catch(e){ return 'fehler'; }
}
const appFragen = () => appPruefen().then(x => { if(x==='neu') neuMelden(); });

// ----- Nur ein Fenster schreibt: App und Browser teilen sich den Spielstand, ein vergessenes Fenster darf ihn nicht mit einem alten überschreiben -----
const FENSTER = KEY + '_fenster';
const fensterLesen = () => { try{ return localStorage.getItem(FENSTER); }catch(e){ return null; } };
let fensterMarke = fensterLesen(), fremdOffen = false;
function fensterZeichnen(){ fensterMarke = Date.now() + '-' + Math.random().toString(36).slice(2,8); try{ localStorage.setItem(FENSTER, fensterMarke); }catch(e){ fensterMarke = fensterLesen(); } }
const fremdGespeichert = () => fensterLesen()!==fensterMarke;
function fremdZeigen(){
  if(fremdOffen) return; fremdOffen = true; if(uhr) uhrStop(); wochenUhrStop(); pausenUhrStop();
  const d = document.createElement('div'); d.id = 'fremd';
  d.innerHTML = '<div class="karte"><h2>In einem anderen Fenster ging es weiter</h2><p>Das Spiel ist zweimal offen, etwa als App und im Browser. Dort wurde zuletzt gespeichert. Damit nichts verloren geht, hält dieses Fenster an.</p><button class="gross" id="fremdWeiter">Mit dem neuesten Stand hier weiterspielen</button></div>';
  document.body.appendChild(d); $('fremdWeiter').onclick = () => location.reload();
}
window.addEventListener('storage', e => { if((e.key===KEY || e.key===FENSTER) && !document.hidden) fremdZeigen(); });

// ----- Kommen und Gehen -----
document.addEventListener('visibilitychange', () => {
  if(document.hidden){ appWegSeit = Date.now(); return; }
  if(fremdGespeichert()){ location.reload(); return; }
  if(appWegSeit && Date.now()-appWegSeit>APP_WARTEN.lange) beruehrt = false;
  if(appGeht && Date.now()-appGeprueft>APP_WARTEN.pruefung) appFragen(); else if(neuerStand) neuMelden();
});
['pointerdown','keydown'].forEach(x => document.addEventListener(x, () => { beruehrt = true; }, true));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installFrage = e; if(ansicht==='optionen' && S) renderHalten(); });
window.addEventListener('appinstalled', () => { installFrage = null; dauerhaft(); if(ansicht==='optionen' && S) renderHalten(); });
function dauerhaft(){ try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }catch(e){} } // Android soll den Spielstand bei Platzmangel nicht wegräumen
function appStart(){
  if(!appGeht) return;
  if(alsApp()) dauerhaft();
  try{ if(sessionStorage.getItem('fm_app_neu')===eigenerStand()){ sessionStorage.removeItem('fm_app_neu'); melde('Neue Version geladen.'); } }catch(e){}
  const los = () => navigator.serviceWorker.register('sw.js').then(appFragen, () => {});
  if(document.readyState==='complete') los(); else window.addEventListener('load', los);
}

// ----- Karte in den Optionen, Hinweis auf der Startseite -----
const istSamsung = /SamsungBrowser/.test(navigator.userAgent);
const browserName = istSamsung ? 'Samsung-Browser' : 'Browser';
function versionText(){ const d = new Date(document.lastModified); return isNaN(d) ? '' : `Deine Version ist vom ${d.toLocaleDateString('de-DE',{day:'numeric',month:'long'})}, ${d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} Uhr.`; }
// Auch ohne Hintergrundprogramm anbieten: Gerade private Fenster und strenge Browser haben keines
const apkTeil = () => alsApp() || !/Android/.test(navigator.userAgent) || !/^https?:$/.test(location.protocol) || !document.querySelector('link[rel=manifest]') ? '' : `<h3>Als Android-App mit eigenem Speicher</h3><p>Für alle, deren Browser Websitedaten sperrt oder beim Schließen löscht. Die App braucht nur die Berechtigung für das Internet. Android fragt beim Installieren, ob du dieser Quelle vertraust. Einen vorhandenen Spielstand nimmst du als Datei mit.</p><div class="reihe"><a class="knopf" href="${APK}" download>App herunterladen</a></div>`;
function appKarte(){
  if(!appGeht) return apkTeil() && `<div class="karte">${apkTeil()}</div>`;
  const weg = istSamsung ? 'Im Menü des Samsung-Browsers „Seite hinzufügen zu“ und dann „Startbildschirm“ wählen. Heißt es dort anders, steht der Punkt nahe bei „Lesezeichen“.' : 'Im Menü des Browsers (drei Punkte) „Zum Startbildschirm hinzufügen“ und dann „Installieren“ wählen.';
  return `<div class="karte" id="appKarte"><h3>Als App</h3>${alsApp() ? `<p>Das Spiel läuft als App.${inHuelle ? ' Der Spielstand liegt im eigenen Speicher der App, kein Browser kann ihn löschen. Mit der App verschwindet auch er, also vorher als Datei sichern.' : ''}</p>`
    : `<p>Mit eigenem Symbol auf dem Startbildschirm und ohne Adressleiste. Der Spielstand kommt mit, solange du in dem Browser installierst, in dem du jetzt spielst.</p>${installFrage ? '' : `<p>${weg}</p>`}`}
  <p class="leise">${versionText()} Neue Versionen holt sich das Spiel beim Start selbst.${appOffline ? ' Es läuft auch ohne Internet.' : ''}</p>
  <div class="reihe">${installFrage && !alsApp() ? '<button class="knopf voll" data-akt="appInstall">Als App installieren</button>' : ''}<button class="knopf" data-akt="appSuchen">Nach neuer Version suchen</button></div>${apkTeil()}</div>`;
}
const appStartHinweis = () => !alsApp() ? (apkTeil() && `<div class="karte">${apkTeil()}</div>`) : !appGeht ? '' : inHuelle ? `<div class="karte"><h3 style="margin-top:0">Du hast schon einen Spielstand?</h3><p>Die App hat ihren eigenen Speicher. Sichere den Stand im Browser unter „Optionen“ als Datei und wähle sie hier ganz unten bei „Spielstand importieren“ aus.</p></div>` : `<div class="karte"><h3 style="margin-top:0">Du hast schon einen Spielstand?</h3><p>Jeder Browser hat seinen eigenen Speicher, und die App nutzt den, aus dem sie installiert wurde. Hast du bisher in einem anderen gespielt, sichere den Stand dort unter „Optionen“ als Datei und wähle sie hier ganz unten bei „Spielstand importieren“ aus.</p></div>`;
async function appKlick(akt){
  if(akt==='appNeu'){ neuLaden(); return; }
  if(akt==='appInstall'){ const f = installFrage; installFrage = null; if(!f) return; try{ await f.prompt(); await f.userChoice; }catch(e){} if(ansicht==='optionen') renderHalten(); return; }
  melde('Ich sehe nach …'); const x = await appPruefen();
  if(x==='neu') neuBand();
  melde(x==='neu' ? 'Eine neue Version ist da. Oben auf der Seite lädst du sie.' : x==='aktuell' ? 'Du hast die neueste Version.' : 'Gerade nicht möglich. Ohne Internet spielst du mit deiner Version weiter.');
}
