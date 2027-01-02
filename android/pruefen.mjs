// Prüft die App auf einem Android-Gerät oder Emulator gegen den Stand in diesem Ordner. Läuft am Pull Request (android.yml), Aufruf: node pruefen.mjs erste.apk neuere.apk
// Beide APKs mit TEST=true SEITE=http://localhost:8080/fussballmanager/ gebaut, die zweite mit höherer VERSION.
import {execFileSync, spawn} from 'node:child_process';
import {writeFileSync, mkdirSync, readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const PAKET = 'io.github.mrckael.fussballmanager', [erste, neuere] = process.argv.slice(2);
const adb = (...a) => execFileSync('adb', a, {maxBuffer:1e8}).toString(), sh = b => adb('shell', b);
const warte = ms => new Promise(r => setTimeout(r, ms));
mkdirSync('bilder', {recursive:true});
const bild = n => writeFileSync(`bilder/${n}.png`, execFileSync('adb', ['exec-out','screencap','-p'], {maxBuffer:1e8}));
async function bis(was, f, ms=90000){ const ende = Date.now()+ms; let letzter; while(Date.now()<ende){ try{ const x = await f(); if(x) return x; }catch(e){ letzter = e; } await warte(700); } throw new Error(`Zeit abgelaufen: ${was} ${letzter||''}`); }

async function js(code, geste=false){
  const pid = sh(`pidof ${PAKET}`).trim(); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const seiten = await (await fetch('http://localhost:9333/json')).json(), s = seiten.find(x => x.type==='page');
  const ws = new WebSocket(s.webSocketDebuggerUrl); await new Promise((j,n) => { ws.onopen = j; ws.onerror = n; });
  const antwort = new Promise((j,n) => { ws.onmessage = e => j(JSON.parse(e.data)); setTimeout(() => n(new Error('keine Antwort: '+code.slice(0,80))), 12000); }); antwort.catch(() => {});
  ws.send(JSON.stringify({id:1, method:'Runtime.evaluate', params:{expression:code, awaitPromise:true, returnByValue:true, userGesture:geste}}));
  const a = await antwort; ws.close();
  if(a.result.exceptionDetails) throw new Error(JSON.stringify(a.result.exceptionDetails).slice(0,400));
  return a.result.result.value;
}
const start = async () => { sh(`am start -n ${PAKET}/.Spiel`); await bis('Spiel geladen', () => js('!!window.fmBereit')); };
const ende = () => sh(`am force-stop ${PAKET}`);
const oberflaeche = () => { sh('uiautomator dump /sdcard/o.xml'); return sh('cat /sdcard/o.xml'); };
async function tippe(muster){ // Knopf in einem Fenster von Android
  const k = await bis(`Knopf ${muster}`, () => [...oberflaeche().matchAll(/<node [^>]*>/g)].map(m => m[0]).find(n => muster.test(n)));
  const [,a,b,c,d] = k.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).map(Number); sh(`input tap ${(a+c)>>1} ${(b+d)>>1}`);
}
async function tippeSeite(wahl){ // echter Fingertipp, damit Verlauf und Dateiauswahl sich verhalten wie von Hand
  const [x,y] = await js(`(()=>{ const e = document.querySelector(${JSON.stringify(wahl)}); e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(), o = devicePixelRatio; return [(r.left+Math.min(r.width/2,60))*o, (r.top+r.height/2)*o]; })()`);
  const oben = +(sh('dumpsys window').match(/statusBars[^\n]*frame=\[0,0\]\[\d+,(\d+)\]/)||[0,0])[1]; sh(`input tap ${Math.round(x)} ${Math.round(y+oben)}`);
}
const vorn = () => sh('dumpsys activity activities').split('\n').find(z => /(top|m)ResumedActivity/.test(z)).includes(PAKET);
const ok = t => console.log(`::notice::${t}`);
// Warum Android die App beendet hat und was davor geschah
const protokoll = () => console.log(sh(`dumpsys activity exit-info ${PAKET}`).split('\n').slice(0,60).join('\n') + '\n' + adb('logcat','-d').split('\n').filter(z => /fussballmanager|lowmemorykiller: Kill|FATAL|Killing|has died|Force stopping|chromium/.test(z)).slice(-70).join('\n'));
let fehler = 0; // ein Schritt darf scheitern, ohne die folgenden zu verdecken
async function schritt(name, f){ try{ await f(); ok(name); }catch(e){ fehler++; bild('fehler-'+fehler); protokoll(); } }

const server = spawn('python3', ['-m','http.server','8080','-d','..'], {stdio:'ignore', cwd:process.env.SEITENORDNER});
process.on('exit', () => server.kill());
adb('reverse', 'tcp:8080', 'tcp:8080'); adb('install', erste);

await start(); bild('1-start');
assert.equal(await js('alsApp() && inHuelle'), true);
await js(`document.querySelector('[data-neu]').click()`);
await bis('neues Spiel gespeichert', () => js(`!!localStorage.getItem(KEY)`));
await js(`S.probe = 'bleibt'; speichern(); ansichtSetzen('buero'); render()`); bild('2-buero');
ok('Start und neues Spiel');

const berechtigungen = sh(`dumpsys package ${PAKET}`).match(/requested permissions:([\s\S]*?)install permissions/)[1].trim();
assert.equal(berechtigungen, 'android.permission.INTERNET'); ok(`Berechtigungen: ${berechtigungen}`);
assert.equal(await js(`fetch('https://www.google.com/',{mode:'no-cors'}).then(r=>r.status||'leer',()=>'zu')`)!==200, true);

await schritt('Sichern als Datei', async () => {
await js(`ansichtSetzen('optionen'); render()`); assert.equal(await js(`!document.querySelector('[data-akt=kopieren]')`), true); await warte(800); bild('3-optionen');
await js(`document.querySelector('[data-akt=export]').click()`, true);
await tippe(/text="(SAVE|Save|SPEICHERN|Speichern)"/);
const datei = await bis('Sicherungsdatei', () => sh('find /sdcard/Download /sdcard/Documents /sdcard -maxdepth 1 -name "fussballmanager-*" 2>/dev/null || true').trim().split('\n')[0]);
await warte(1500); const gesichert = JSON.parse(sh(`cat '${datei}'`)); assert.equal(gesichert.probe, 'bleibt'); assert.equal(await js('JSON.stringify(S).length'), JSON.stringify(gesichert).length);
});

await schritt('Zurück-Taste führt eine Seite zurück', async () => {
await js(`ansichtSetzen('buero'); render()`); await warte(500);
await js(`ansichtSetzen('tabelle'); render()`, true); await warte(1200); sh('input keyevent 4');
await bis('zurück im Büro', () => js(`ansicht==='buero'`), 10000);
});
await schritt('Zurück am Anfang legt die App weg, beendet sie nicht', async () => {
for(let i=0;i<12 && vorn();i++){ sh('input keyevent 4'); await warte(900); }
assert.equal(vorn(), false); assert.ok(sh(`pidof ${PAKET}`).trim());
});

// Offline nach komplettem Beenden
await start(); await bis('offline bereit', () => js(`appPruefen().then(x=>x==='aktuell')`)); await warte(6000);
ende(); server.kill(); adb('reverse','--remove-all'); await warte(1000);
await start(); assert.equal(await js('S.probe'), 'bleibt'); bild('4-offline'); ok('Spielstand nach Beenden da, Start ohne Netz');

await schritt('Spielstand übersteht das Aktualisieren der App', async () => {
ende(); adb('install','-r',neuere); await start();
assert.equal(await js('S.probe'), 'bleibt'); assert.match(await js('navigator.userAgent'), /FussballmanagerApp\/100/); await warte(6000); assert.ok(await js('!!S'));
});

await schritt('Drehen lädt nicht neu', async () => {
await js('window.nichtneu = 1'); sh('settings put system accelerometer_rotation 0'); const pid = sh(`pidof ${PAKET}`);
for(const lage of [1,0,1,0,3,0]){ sh(`settings put system user_rotation ${lage}`); await warte(2500); if(lage===1) bild('5-quer'); }
assert.equal(sh(`pidof ${PAKET} || true`), pid); assert.equal(await js('window.nichtneu'), 1);
});

// Leere App ohne Netz zeigt den Hinweis, danach Spielstand aus der Datei laden
let server2; process.on('exit', () => server2 && server2.kill());
await schritt('Erster Start ohne Netz zeigt den Hinweis, danach lädt das Spiel', async () => {
ende(); sh(`pm clear ${PAKET}`); await warte(1000); sh(`am start -n ${PAKET}/.Spiel`); await warte(4000);
await bis('Hinweis ohne Netz', () => js(`document.body.innerText.includes('Gerade nicht erreichbar')`), 40000); bild('6-ohne-netz');
server2 = spawn('python3', ['-m','http.server','8080','-d','..'], {stdio:'ignore', cwd:process.env.SEITENORDNER});
adb('reverse','tcp:8080','tcp:8080'); await warte(1500);
await js('setTimeout(() => FmApp.neuVersuchen(), 300); 1'); await warte(3000); await bis('Spiel nach neuem Versuch', () => js('!!window.fmBereit'), 40000);
});
await schritt('Spielstand aus Datei geladen', async () => {
await warte(6000); await tippeSeite('#importDatei'); await warte(3000); bild('7-auswahl');
await tippe(/text="fussballmanager-[^"]*"/);
await bis('Spielstand geladen', () => js(`!!S && S.probe==='bleibt'`), 20000); await warte(800); bild('8-geladen');
});
// Erfundener Datensatz in der Größe des echten (rund 4 MB)
const kader = n => Array.from({length:14}, (_,i) => ['Test', `Spieler${n}x${i}`, 'GER', i ? 'ST' : 'TW', 25, 7, 7]);
let nr = 0; const vereine = n => Array.from({length:n}, () => { const k = (1295+nr++).toString(36).toUpperCase(); return [`Testverein ${k}`, k, 20000, '', kader(k)]; });
const testSatz = {art:'fm-datensatz', format:1, id:'test-1', name:'Testsatz', saison:2026, nationen:{}, ligen:Object.fromEntries(Object.entries({GER:18,GE2:18,GE3:20,ENG:20,ESP:20,ITA:20,FRA:18}).map(([k,n]) => [k, vereine(n)])), europa:{}, derbys:[], sprachen:{}, wappen:{}};
for(let i=0;i<125;i++) testSatz.wappen['W'+i] = 'iVBOR' + 'A'.repeat(29995);
writeFileSync('/tmp/testsatz.json', JSON.stringify(testSatz));
adb('push', '/tmp/testsatz.json', '/sdcard/Download/testsatz.json'); sh('content call --uri content://media --method scan_volume --arg external_primary || true');
const geladen = () => bis('Datensatz geladen', () => js(`(dsLesen()||{}).id==='test-1'`), 30000);
const datensatzWeg = () => js(`dsKlick('dsWeg'); 1`);
const ordner = async () => { sh('input keyevent 3'); await warte(800); sh('am force-stop com.android.documentsui'); sh('am start -a android.intent.action.VIEW_DOWNLOADS'); await warte(3000); };
const neuLeer = async () => { ende(); sh(`pm clear ${PAKET}`); await start(); await warte(5000); };

await schritt('Datensatz aus „Downloads“ über die Dateiauswahl', async () => {
await neuLeer(); await tippeSeite('#dsDatei'); await warte(3000); bild('a1-auswahl'); await tippe(/text="testsatz\.json"/); await geladen(); bild('a2-geladen'); await datensatzWeg();
});
await schritt('Datensatz mit „Öffnen mit“, App läuft schon', async () => {
await ordner(); bild('b1-dateien'); await tippe(/text="testsatz\.json"/); await warte(2500); bild('b2-wahl');
if(!vorn()) await tippe(/text="Fußballmanager"/); await geladen(); bild('b3-geladen'); await datensatzWeg();
});
await schritt('Datensatz mit „Öffnen mit“, App war beendet', async () => {
ende(); await ordner(); await tippe(/text="testsatz\.json"/); await warte(2500); if(!vorn()) await tippe(/text="Fußballmanager"/); await geladen(); assert.equal(vorn(), true); await datensatzWeg();
});
await schritt('Datensatz mit „Teilen“', async () => {
await ordner(); const k = await bis('Datei', () => [...oberflaeche().matchAll(/<node [^>]*>/g)].map(m => m[0]).find(n => /text="testsatz\.json"/.test(n)));
const [,x,y] = k.match(/bounds="\[(\d+),(\d+)\]/).map(Number); sh(`input swipe ${x+20} ${y+20} ${x+20} ${y+20} 1200`); await warte(1200);
await tippe(/(content-desc|text)="Share"/); await warte(2500); bild('c1-teilen'); await tippe(/text="Fußballmanager"/); await geladen(); bild('c2-geladen');
});
await schritt('Spielstand mit „Öffnen mit“ fragt vor dem Überschreiben', async () => {
await js(`document.querySelector('[data-neu]').click()`); await bis('gespeichert', () => js('!!localStorage.getItem(KEY)'));
await ordner(); await tippe(/text="fussballmanager-[^"]*"/); await warte(2500); if(!vorn()) await tippe(/text="Fußballmanager"/);
await bis('Frage', () => js(`!!document.querySelector('#dateiFrage')`), 20000); assert.notEqual(await js('S.probe'), 'bleibt'); bild('d1-frage');
await js(`document.querySelector('#dateiJa').click()`); await bis('geladen', () => js(`S.probe==='bleibt'`), 10000);
});

// Die ausgelieferte, signierte Datei mit dem Spiel aus dem Netz. Sie lässt sich nicht fernsteuern, deshalb nur der Blick auf den Bildschirm
await schritt('Ausgelieferte App startet mit dem Spiel aus dem Netz', async () => {
adb('uninstall', PAKET); adb('install', '../app/fussballmanager.apk');
assert.match(sh(`dumpsys package ${PAKET}`), new RegExp(`versionCode=${readFileSync('VERSION','utf8').trim()} `));
sh(`am start -n ${PAKET}/.Spiel`); await bis('Startseite', () => /Neues Spiel/.test(oberflaeche()), 60000); bild('9-ausgeliefert');
});
process.exit(fehler ? 1 : 0);
