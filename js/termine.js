// ================= Gesprächstermine: höchstens ein Gespräch am Tag, ohne Oberfläche =================
// S.termine = [{pid, t: Spieltag, tag, art, an, ok}], je Manager. tag: −1 Sonntag nach dem letzten Spiel (die Woche hat noch nicht begonnen),
// 0 Montag bis 4 Freitag. an: Es ist schon etwas gesagt worden. ok: geführt, belegt seinen Tag aber weiter, r: was dabei herauskam. Ohne art: Einzelgespräch (ältere Spielstände).
// Fällig ist ein Termin, sobald sein Tag gelaufen ist, dann wartet die Woche. Verhandelt wird nur am Termin (terminFuehren).
const TERMINART = {
  einzel:{name:'Einzelgespräch', mit:'mit'},
  vertrag:{name:'Vertragsgespräch', mit:'mit'},
  verein:{name:'Gespräch mit dem Verein', mit:'über'},
  berater:{name:'Gespräch mit dem Berater', mit:'von'},
  frei:{name:'Gespräch mit dem Berater', mit:'von'},
  leihe:{name:'Leihgespräch', mit:'über'},
  gebot:{name:'Gespräch über das Gebot', mit:'für'}};
const terminArt = x => x.art||'einzel';
const terminName = (S, x) => { const p = S.spieler.find(q=>q.id===x.pid), a = TERMINART[terminArt(x)]; return `${a.name} ${a.mit} ${p ? `${p.vorname} ${p.name}` : 'einem Spieler'}`; };
const fensterAmTag = t => t>SPIELTAGE || BALANCE.transferFenster.some(([a,c])=>t>=a && t<=c);
// Hat der Termin noch einen Sinn? Spieler wechseln, Angebote verfallen, andere sind schneller
function terminGilt(S, x, p){
  const art = terminArt(x), e = art==='verein' || art==='berater' ? (S.markt||[]).find(y=>y.id===x.pid) : null;
  if(!p) return false;
  if(art==='einzel') return p.verein===S.eigen;
  if(art==='vertrag') return p.verein===S.eigen && !p.leihe && !p.ende && !p.frei;
  if(art==='gebot') return p.verein===S.eigen && (S.angebote||[]).some(a=>a.pid===p.id && !a.nach);
  if(istMensch(S, p.verein)) return false;
  if(art==='verein') return !!e && (!e.vh || e.vh.phase==='verein');
  if(art==='berater') return !!e && !!e.vh && e.vh.phase==='spieler';
  if(art==='frei'){ const g = freiGespraech(S, p.id); return freiZuHaben(S, p) && !(g && g.phase==='aus'); }
  if(art==='leihe') return fensterAmTag(x.t) && (S.leihmarkt||[]).some(y=>y.id===p.id) && leihbar(S, p) && leihGeduld(S, p.id)>0;
  return false;
}
// Geführte und noch gültige Termine
function termineVon(S){ const T = S.termine||[]; if(!T.length) return T; const m = spielerMap(S); return T.filter(x=>x.ok || terminGilt(S, x, m[x.pid])); }
const termineOffen = S => termineVon(S).filter(x=>!x.ok && x.t>=S.spieltag).sort((a,b)=>a.t-b.t || a.tag-b.tag);
const terminVon = (S, pid, art) => termineOffen(S).find(x=>x.pid===pid && (!art || terminArt(x)===art));
const tageGelaufen = S => wocheDa(S) && S.woche.tage ? S.woche.tage.length : 0;
const terminFaellig = S => termineOffen(S).find(x=>x.t===S.spieltag && x.tag<tageGelaufen(S));
// Der nächste Termin, der noch vor dem nächsten Spiel liegt
const terminNaechster = S => termineOffen(S).find(x=>x.t===S.spieltag && x.tag>=tageGelaufen(S) && !(pokalDran(S) && x.tag>=2));
// Welcher Tag ist heute? Vor dem ersten Training der Woche ist Sonntag
const heuteTag = S => !wocheDa(S) || S.spieltag>SPIELTAGE ? -1 : S.woche.tage ? S.woche.tage.length-1 : 4;
// Sommer- und Winterpause: Gespräche finden sofort statt, nur ihre Zahl ist begrenzt. x.wp: Termin aus der Winterpause oder der Vorbereitung, belegt keinen Tag der Woche danach
// Gleiches gilt vor dem ersten Spieltag, bis die Vorbereitung gelaufen ist (Teil 2 der Sommerpause)
const pauseVorSpieltag = S => winterOffen(S) || planungOffen(S);
const pauseJetzt = S => S.spieltag>SPIELTAGE || pauseVorSpieltag(S);
const pausenName = S => S.spieltag>SPIELTAGE || S.spieltag===1 ? 'Sommerpause' : 'Winterpause';
const pausenTage = S => S.spieltag>SPIELTAGE ? BALANCE.gespraeche.sommer - termineVon(S).filter(x=>x.t===S.spieltag).length : BALANCE.gespraeche[S.spieltag===1 ? 'juli' : 'winter'] - termineVon(S).filter(x=>x.wp).length;
// Alle Tage dieser und der nächsten Woche, an denen Gespräche möglich sind: [{t, tag, heute, x: Termin, der den Tag belegt}]
// In den Pausen gibt es keine Wochen: Dort findet jedes Gespräch sofort statt und kostet einen der Ferientage
function terminTage(S){
  if(amSpieltag(S)) return [];
  if(pauseJetzt(S)) return pausenTage(S)>0 ? [{t:S.spieltag, tag:-1, heute:true}] : [];
  const h = heuteTag(S), T = termineVon(S), l = [];
  for(const t of [S.spieltag, S.spieltag+1]) for(let tag = t===S.spieltag ? h : -1; tag<=4 && t<=SPIELTAGE; tag++)
    if(!(tag===2 && pokalSpielAm(S, S.eigen, t))) l.push({t, tag, heute:t===S.spieltag && tag===h, x:T.find(x=>x.t===t && x.tag===tag && !x.wp)});
  return l;
}
const terminHeuteFrei = S => terminTage(S).some(d=>d.heute && !d.x);
// Leihen gehen nur bei offenem Fenster, ein Gebot muss am Termin noch gelten
const terminPasst = (S, pid, art, d) => art==='leihe' ? fensterAmTag(d.t) : art==='gebot' ? d.t===S.spieltag || fensterAmTag(d.t) && (S.angebote||[]).some(a=>a.pid===pid && d.t-1-a.t<2) : true;
function terminVereinbaren(S, pid, art, t, tag){
  const d = terminTage(S).find(x=>x.t===t && x.tag===tag), p = S.spieler.find(x=>x.id===pid), x = {pid, t, tag, art, ...(pauseVorSpieltag(S) ? {wp:1} : {})};
  if(!d || !terminPasst(S, pid, art, d) || !terminGilt(S, x, p)) return 'Dieser Termin geht nicht mehr.';
  if(d.x && !(d.x.pid===pid && terminArt(d.x)===art && !d.x.ok)) return 'An diesem Tag hast du schon ein Gespräch.';
  terminAbsagen(S, pid, art);
  S.termine.push(x);
  return null;
}
// Absagen gibt den Tag wieder frei, außer es ist schon gesprochen worden
function terminAbsagen(S, pid, art){
  const f = terminFaellig(S);
  if(f && f.pid===pid && terminArt(f)===art){ if(f.an){ f.vertagt = 1; terminAbschliessen(S, f, 'Vertagt.'); return; } terminEreignis(S, f, 'abgesagt.'); }
  S.termine = termineVon(S).filter(x=>x.ok || x.pid!==pid || terminArt(x)!==art);
}
// Schreibt in den Tagesablauf, was aus dem Termin geworden ist. Am Sonntag und in der Sommerpause gibt es keinen Tagesablauf
function terminEreignis(S, x, text){
  const W = wocheDa(S) && S.woche.tage && S.woche.tage[x.tag], e = W && W.ev.find(y=>y.typ==='termin' && y.pid===x.pid && (y.art||'einzel')===terminArt(x));
  if(e) e.text = `${terminName(S, x)}: ${text}`;
}
function terminAbschliessen(S, x, text){ terminEreignis(S, x, text); x.ok = 1; x.r = text; }
// Vor dem Gespräch: Der Gegenüber nennt seine Forderung. Liefert, was dagegen spricht, sonst leer
function terminEroeffnen(S, x){
  const art = terminArt(x), e = (S.markt||[]).find(y=>y.id===x.pid);
  if(art==='verein' && !e.vh) verhandlungVon(S, e);
  if(art==='frei') return freiGespraech(S, x.pid) ? freiHindernis(S, S.spieler.find(p=>p.id===x.pid)) : freiBeginnen(S, x.pid);
  return '';
}
// Alles, was am Verhandlungstisch passiert, läuft hier durch: f führt eine Runde und liefert den Text dazu
function terminFuehren(S, pid, arten, f){
  const x = terminFaellig(S);
  if(!x || x.pid!==pid || !arten.includes(terminArt(x)) || amSpieltag(S)) return 'Dafür brauchst du erst einen Termin.';
  const e = (S.markt||[]).find(y=>y.id===pid), stand = ()=> JSON.stringify([e && e.vh && e.vh.log.length, (freiGespraech(S, pid)||{log:[]}).log.length, (S.leihversuche||{})[pid]]), vor = stand(), r = f();
  if(stand()!==vor) x.an = 1;
  if(!x.ok && !terminGilt(S, x, S.spieler.find(p=>p.id===pid))) terminAbschliessen(S, x, r);
  return r;
}
// Termine, die sich erledigt haben, streichen und Bescheid sagen. Läuft je Manager, vor jedem Trainingstag und nach jedem Spieltag
function termineAufraeumen(S){
  if(!(S.termine||[]).length) return;
  const gut = new Set(termineVon(S));
  S.termine.filter(x=>!gut.has(x) && x.t>=S.spieltag).forEach(x=> S.nachrichten.push({t:S.spieltag-1, text:`Termin geplatzt: ${terminName(S, x)} hat sich erledigt.`, typ:['einzel','vertrag'].includes(terminArt(x)) ? 'gespraech' : 'markt'}));
  S.termine = S.termine.filter(x=>gut.has(x) && x.t>=S.spieltag);
}
const hatTermin = (S, pid) => S.manager.some(m=>(feldVon(S, m.verein, 'termine')||[]).some(x=>x.pid===pid && !x.ok));

// ----- Gespräche mit eigenen Spielern -----
// Lob, Kritik und Versprechen nutzen sich ab: das wievielte Einzelgespräch der Woche, und wie lange das letzte mit ihm her ist
function gespraechWirkung(S, p){
  const b = BALANCE.gespraeche, n = termineVon(S).filter(x=>x.ok && x.moral && x.t===S.spieltag && !x.wp===!pauseVorSpieltag(S)).length;
  return nteWirkung(b.wirkung, n) * (p.gz!==undefined && zeitNr(S)-p.gz<b.abstand ? b.wiederholt : 1);
}
// Führt das Gespräch am fälligen Termin. Lehnt der Spieler einen Vertrag ab, braucht der nächste Versuch einen neuen Termin
function gespraech(S, pid, art, jahre, gehalt, kl){
  const p = S.spieler.find(x=>x.id===pid), x = terminFaellig(S), da = x && x.pid===pid ? x : null;
  if(!p || p.verein!==S.eigen) return 'Spieler nicht gefunden.';
  if(S.live) return 'Während des Spiels geht das nicht.';
  if(art==='vertrag'){ const nm = `${p.vorname} ${p.name}`;
    if(p.ende) return `${nm} hört nach dieser Saison auf und braucht keinen neuen Vertrag.`;
    if(p.frei) return `${nm} hat schon bei ${vereinVon(S,p.frei.nach).name} unterschrieben.`;
    if(p.leihe) return `${nm} ist nur geliehen, über seinen Vertrag entscheidet ${vereinVon(S,p.leihe.von).name}.`; }
  const r = gespraechFuehren(S, p, art, jahre, gehalt, kl);
  if(art!=='vertrag'){ coachTun(S, 'mot', BALANCE.coach.tun.gespraech); p.gz = zeitNr(S); if(da) da.moral = 1; }
  if(da){ S.nachrichten.push({t:S.spieltag, text:r, typ:'gespraech', ...(da.tag>=0 ? {tag:da.tag} : {})}); terminAbschliessen(S, da, r); }
  return r;
}
