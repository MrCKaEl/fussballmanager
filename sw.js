// ================= Hintergrundprogramm der App: spielt ohne Internet und holt neue Versionen =================
// Läuft nicht in der Seite, sondern daneben, und steht deshalb nicht in der Skriptliste von index.html.
// Grundsatz: Eine Version gilt erst, wenn index.html und alle darin genannten Dateien vollständig da sind. Jede Datei wird an ihrer Kennung (?v=…) geprüft.
// Bis dahin läuft die alte Version weiter, gemischt wird nie. Welche Dateien dazugehören, steht allein in index.html, hier ist bei neuen Skripten nichts einzutragen.
const LAGER = 'fm-dateien', SEITE = self.registration.scope, VORHER = SEITE + '?vorher';

const kennungen = html => (html.match(/\?v=\w+/g) || []).join('');
const dateienIn = html => [...html.matchAll(/(?:src|href)="((?!data:|https?:|#)[^"]+)"/g)].map(m => new URL(m[1], SEITE).href);

async function stimmt(antwort, url){
  if(!antwort.ok) return false;
  const soll = new URL(url).searchParams.get('v'); if(!soll) return true;
  const summe = new Uint8Array(await crypto.subtle.digest('SHA-256', await antwort.clone().arrayBuffer()));
  return [...summe].map(b => b.toString(16).padStart(2,'0')).join('').startsWith(soll);
}
// Erst der Zwischenspeicher des Browsers, dann frisch vom Server, zuletzt an dessen Zwischenspeicher vorbei
async function holen(url){
  const umweg = url + (url.includes('?') ? '&' : '?') + 'frisch=' + Date.now();
  for(const [u, cache] of [[url,'default'], [url,'reload'], [umweg,'reload']]){
    const r = await fetch(u, {cache}); if(await stimmt(r, url)) return r;
  }
  throw new Error('Datei passt nicht zur Version: ' + url);
}
async function alleHolen(lager, urls){
  const da = new Set((await lager.keys()).map(r => r.url)), offen = [...new Set(urls)].filter(u => !da.has(u));
  await Promise.all(Array.from({length:6}, async () => { while(offen.length){ const u = offen.pop(); await lager.put(u, await holen(u)); } }));
}
async function schriftenIn(lager, urls){
  const css = urls.filter(u => /\.css(\?|$)/.test(u)), funde = [];
  for(const u of css) for(const m of (await (await lager.match(u)).text()).matchAll(/url\((\.\.?\/[^)]+)\)/g)) funde.push(new URL(m[1], u).href);
  return funde;
}
async function versionHolen(){
  const lager = await caches.open(LAGER), antwort = await fetch(SEITE, {cache:'no-store'}), html = await antwort.clone().text();
  if(!antwort.ok || !html.includes('<!-- /SKRIPTE -->')) throw new Error('Keine Spielseite'); // etwa die Anmeldeseite eines WLANs
  const altSeite = await lager.match(SEITE), altHtml = altSeite ? await altSeite.clone().text() : '';
  const urls = dateienIn(html); await alleHolen(lager, urls);
  const schriften = await schriftenIn(lager, urls); await alleHolen(lager, schriften);
  if(html!==altHtml){
    if(altSeite) await lager.put(VORHER, altSeite);
    await lager.put(SEITE, antwort); // ab hier gilt die neue Version
    // Aufräumen, die Dateien der vorigen Version bleiben für noch offene Fenster
    const behalten = new Set([SEITE, VORHER, ...urls, ...schriften, ...dateienIn(altHtml)]);
    for(const r of await lager.keys()) if(!behalten.has(r.url)) await lager.delete(r);
  }
  return kennungen(html);
}
let laeuft = null; // nie zwei Prüfungen gleichzeitig
const pruefen = () => laeuft || (laeuft = versionHolen().finally(() => { laeuft = null; }));

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(pruefen()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  if(!e.data || e.data.was!=='pruefen' || !e.ports[0]) return;
  e.waitUntil(pruefen().then(stand => e.ports[0].postMessage({stand}), err => e.ports[0].postMessage({fehler:String(err && err.message || err)})));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  // „reload“ und „no-store“ meinen ausdrücklich das Netz, so kommt das Notprogramm in index.html an allem vorbei
  if(r.method!=='GET' || !r.url.startsWith(SEITE) || r.cache==='reload' || r.cache==='no-store') return;
  const seite = r.mode==='navigate';
  if(seite && url.origin+url.pathname!==SEITE && url.origin+url.pathname!==SEITE+'index.html') return;
  e.respondWith(caches.open(LAGER).then(l => l.match(seite ? SEITE : r.url)).catch(() => null).then(x => x || fetch(r)));
});
