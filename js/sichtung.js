// ================= Talente finden: Jugendtag und Talentsichter (ohne Oberfläche) =================
// Alles liegt in v.jugend und entsteht bei Bedarf, ohne neue Formatnummer:
// jtag: geplanter Jugendtag {t, tag, g: Größe, kosten}. jtagWar: Halbserien, in denen es schon einen gab (jugendHalb).
// reise: Der Sichter ist unterwegs {r: Region, d: Dauer, rest: Spieltage}.
// reisen: [Saison, Zahl der Reisen in ihr].
// probe: Jungs, über die noch zu entscheiden ist [{art:'tag'|'reise', r, frist, max, ps}]. Sie gehören noch nicht zur U19.
// Zusätzliche Felder eines Bewerbers, die bei der Aufnahme verschwinden: vage (Faktor auf die Unschärfe der Prognose),
// schein (Fehlgriff: So viel besser wirkt er, als er ist), abl (Ausbildungsentschädigung), eindruck (Satz ohne Auswirkung).
const JUGENDTAG = {
  klein:{name:'Auf dem Nebenplatz', wo:'auf dem Nebenplatz', text:'Hütchen, Leibchen und Frau Behrens am Anmeldetisch.'},
  gross:{name:'Im Stadion', wo:'im Stadion', text:'Mit Bratwurst und Durchsagen. Die Familien mögen das, und es kommen etwas bessere Kicker.'}};
// nat: Gewichte der Nationen, alter: So alt sind die Jungs. Ohne EU-Pass darf erst mit 18 gewechselt werden, innerhalb der EU mit 16
const REGION = {
  umland:{name:'Das Umland', wo:'im Umland', alter:[15,15,16], nat:[['GER',88],['TUR',6],['POL',3],['CRO',3]], text:'Dorfplätze und Kreisauswahl. Solide Jungs, selten ein Fehlgriff.'},
  nachbarn:{name:'Die Nachbarländer', wo:'in den Nachbarländern', alter:[16,16,17], nat:[['NED',30],['DEN',20],['AUT',25],['POL',25]], text:'Gute Schulen, etwas mehr Auswahl. Die Jungs sind 16 oder 17.'},
  sued:{name:'Süd- und Westeuropa', wo:'in Süd- und Westeuropa', alter:[16,17,17], nat:[['FRA',30],['ESP',27],['POR',23],['CRO',20]], text:'Viel Talent, viel Konkurrenz. Hier wird auch viel erzählt.'},
  uebersee:{name:'Südamerika und Westafrika', wo:'in Übersee', alter:[18], nat:[['BRA',30],['ARG',22],['SEN',16],['CIV',16],['GHA',16]], text:'Die größten Talente und die größten Irrtümer. Wechseln dürfen sie erst mit 18, sie brauchen also bis zum Sommer einen Profivertrag.'}};
const SICHTER = 'Heino Tamm';
const REISEDAUER = ['Kurz','Mittel','Lang'];
const EINDRUCK = {
  tag:['Trägt die Schuhe seines großen Bruders und zwei Paar Socken.','Hat beim Aufwärmen schon das Tor kaputt geschossen.','Seine Oma hat ihn angemeldet und steht am Zaun.','Fragt nach jeder Übung, ob das schon gezählt hat.','Spielt eigentlich Handball, sagt er. Man sieht es nicht.','Hat drei Mitspieler mitgebracht, die alle besser sein wollen als er.','Sagt nichts, spielt aber jeden Pass zum richtigen Mann.','Kam mit dem Fahrrad, 24 Kilometer, Gegenwind.','Der Vater coacht mit. Laut.','Hat sich das Trikot falsch herum angezogen und trotzdem getroffen.','Räumt hinterher ungefragt die Hütchen weg.','Grätscht auch beim Torwandschießen.'],
  reise:['„Den müsst ihr sehen“, schreibt Tamm. Das schreibt er oft.','Tamm hat ihn dreimal gesehen, einmal davon bei Licht.','Auf dem Video ist hauptsächlich Tamms Daumen zu sehen, dahinter ein guter Antritt.','Der Berater hat Tamm zum Essen eingeladen. Tamm hat selbst bezahlt, sagt er.','Tamms Notiz lautet: „Linker Fuß, rechter Fuß, Kopf. Alles dran.“','Tamm wollte schon heimfahren, da kam er aufs Feld.','Zwei andere Sichter saßen auch da und haben auffällig weggeschaut.','Tamm hat den Namen auf eine Serviette geschrieben. Sie liegt der Akte bei.']};
const ruhigerTag = e => e==='frei' || e==='pokal' || e==='jugendtag'; // An diesen Tagen trainiert die Mannschaft nicht

const jugendHalb = (S, t) => S.saison*2 + (t>SPIELTAGE/2 ? 1 : 0);
const jugendtagWar = (S, v, t) => (jugendVon(S,v).jtagWar||[]).includes(jugendHalb(S,t));
// An welchem Wochentag (0 Montag bis 4 Freitag) ist vor Spieltag t Jugendtag? −1: gar nicht. Kommt der Pokal dazwischen, rückt er auf Donnerstag
function jugendtagAm(S, t){
  const j = vereinVon(S,S.eigen).jugend, x = j && j.jtag;
  return !x || x.t!==t ? -1 : x.tag===2 && pokalSpielAm(S, S.eigen, t) ? 3 : x.tag;
}
// Mögliche Tage dieser und der nächsten Woche: [{t, tag}]
function jugendtagTage(S, v){
  if(amSpieltag(S) || S.spieltag>SPIELTAGE) return [];
  const l = [], vorbei = wocheFertig(S) ? 5 : wocheDa(S) ? S.woche.tage.length : 0;
  for(const t of [S.spieltag, S.spieltag+1]) for(let tag = t===S.spieltag ? vorbei : 0; tag<5 && t<=SPIELTAGE; tag++)
    if(!jugendtagWar(S,v,t) && !(tag===2 && pokalSpielAm(S,S.eigen,t))) l.push({t, tag});
  return l;
}
function jugendBuchen(S, v, text, betrag){ v.konto += betrag; S.buchungen.push({t:S.spieltag, text, betrag, k:'Jugend'}); }
function jugendtagPlanen(S, v, g, t, tag){
  const j = jugendVon(S,v), b = BALANCE.jugend.jugendtag[g];
  if(j.jtag) return 'Ein Jugendtag ist schon geplant.';
  if(!jugendtagTage(S,v).some(d=>d.t===t && d.tag===tag)) return 'Dieser Tag geht nicht mehr.';
  if(vorstandSperre(S)) return vorstandSperre(S);
  if(b.kosten>freiesGeld(S)) return 'Dafür fehlt das Geld.';
  jugendBuchen(S, v, 'Jugendtag', -b.kosten);
  j.jtag = {t, tag, g, kosten:b.kosten};
  return '';
}
function jugendtagAbsagen(S, v){
  const j = jugendVon(S,v), x = j.jtag; if(!x || amSpieltag(S)) return 'Das geht gerade nicht.';
  jugendBuchen(S, v, 'Jugendtag abgesagt', x.kosten); delete j.jtag;
  return 'Abgesagt, das Geld ist zurück. Pahl räumt die Hütchen wieder ein.';
}
// Ein Junge zur Probe. plus: Zuschlag auf die Endstärke, fehl: Chance auf einen Fehlgriff
function bewerber(S, v, art, {alter, nat, plus, fehl, vage}){
  const b = BALANCE.jugend, irrt = Math.random()<(fehl||0), p = jugendspieler(S, v, alter, 0, {plus:plus-(irrt ? b.fehlgriff/2 : 0), nat});
  p.vage = vage; if(irrt) p.schein = b.fehlgriff;
  return p;
}
function eindruecke(ps, art){ const l = mischen(EINDRUCK[art]); ps.forEach((p,i)=>{ p.eindruck = l[i%l.length]; }); return ps; }
// Der Tag selbst, aus wochenTag. Liefert den Text für den Tagesablauf
function jugendtagLaufen(S, v){
  const j = jugendVon(S,v), g = j.jtag.g, b = BALANCE.jugend.jugendtag[g];
  const ps = Array.from({length:b.jungs}, ()=>bewerber(S, v, 'tag', {alter:wahl([15,15,16,16,17]), plus:b.plus, vage:BALANCE.jugend.vageTag}));
  (j.jtagWar = (j.jtagWar||[]).filter(x=>x>=S.saison*2)).push(jugendHalb(S, j.jtag.t)); delete j.jtag;
  (j.probe = j.probe||[]).push({art:'tag', frist:BALANCE.jugend.probeFrist, max:BALANCE.jugend.jugendtagMax, ps:eindruecke(ps, 'tag')});
  fanGefuehl(fansVon(S,v), b.fans);
  return `${ganz(...b.andrang)} Jungs sind zum Jugendtag gekommen, ${b.jungs} davon sind aufgefallen. Höchstens ${BALANCE.jugend.jugendtagMax} kannst du aufnehmen.`;
}

// ----- Talentsichter -----
const reiseKosten = (r, d) => BALANCE.jugend.region[r].kosten*BALANCE.jugend.reise.dauer[d];
const reisenRest = (S, v) => { const r = jugendVon(S,v).reisen; return BALANCE.jugend.reise.jeSaison - (r && r[0]===S.saison ? r[1] : 0); };
function sichterSchicken(S, v, r, d){
  const j = jugendVon(S,v);
  if(j.reise) return `${SICHTER} ist schon unterwegs.`;
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(vorstandSperre(S)) return vorstandSperre(S);
  if(reisenRest(S,v)<=0) return `${SICHTER} war in dieser Saison schon ${BALANCE.jugend.reise.jeSaison}-mal unterwegs.`;
  if(reiseKosten(r,d)>freiesGeld(S)) return 'Dafür fehlt das Geld.';
  jugendBuchen(S, v, `Talentsichter ${REGION[r].wo}`, -reiseKosten(r,d));
  j.reisen = [S.saison, BALANCE.jugend.reise.jeSaison-reisenRest(S,v)+1];
  j.reise = {r, d, rest:BALANCE.jugend.reise.dauer[d]};
  return `${SICHTER} ist unterwegs und meldet sich nach ${BALANCE.jugend.reise.dauer[d]} Spieltagen.`;
}
function sichterZurueck(S, v){
  const j = v.jugend, {r, d} = j.reise, b = BALANCE.jugend, R = b.region[r]; delete j.reise;
  const ps = Array.from({length:ganz(...b.reise.namen[d])}, ()=>{
    const p = bewerber(S, v, 'reise', {alter:wahl(REGION[r].alter), nat:gewichtet(REGION[r].nat), plus:R.plus+b.reise.plus[d], fehl:R.fehl*b.reise.fehl[d], vage:b.vageReise});
    p.abl = entschaedigung(S, v, p); return p; });
  (j.probe = j.probe||[]).push({art:'reise', r, frist:b.probeFrist, max:ps.length, ps:eindruecke(ps, 'reise')});
  nachrichtAn(S, v.id, `${SICHTER} ist zurück und hat ${ps.length===1 ? 'einen Namen' : `${ps.length} Namen`} mitgebracht: ${ps.map(p=>`${jname(p)} (${p.alter}, ${p.pos})`).join(', ')}.`, 'jugend');
}
// Der bisherige Verein will Geld. Es richtet sich nach dem, was alle in dem Jungen sehen, und verrät einen Fehlgriff deshalb nicht
function entschaedigung(S, v, p){
  const b = BALANCE.jugend.entschaedigung;
  return Math.max(b.min, Math.round(Math.pow(Math.max(0, prognose(S,v,p).mitte-b.ab)/10, 2)*b.faktor/5000)*5000);
}

// ----- Entscheiden -----
const probeVon = (S, v, pid) => (jugendVon(S,v).probe||[]).find(x=>x.ps.some(p=>p.id===pid));
const probeOffen = j => (j.probe||[]).reduce((a,x)=>a+x.ps.length, 0);
function probeAufnehmen(S, v, pid){
  const j = jugendVon(S,v), x = probeVon(S,v,pid), p = x && x.ps.find(q=>q.id===pid), b = BALANCE.jugend;
  if(!p) return 'Er hat inzwischen woanders zugesagt.';
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(j.spieler.length>=b.platz) return `Die U19 ist voll (${b.platz} Spieler). Verabschiede zuerst jemanden.`;
  if(p.abl){ if(vorstandSperre(S)) return vorstandSperre(S);
    if(p.abl>freiesGeld(S)) return 'Für die Ausbildungsentschädigung fehlt das Geld.';
    jugendBuchen(S, v, `Ausbildungsentschädigung für ${jname(p)}`, -p.abl); }
  const irrt = p.schein; ['vage','schein','abl','eindruck'].forEach(k=>delete p[k]);
  j.spieler.push(p); x.ps = x.ps.filter(q=>q!==p); x.max--;
  if(x.max<=0 || !x.ps.length) j.probe = j.probe.filter(y=>y!==x);
  if(irrt) nachrichtAn(S, v.id, `${jname(p)} hat zum ersten Mal in der U19 trainiert. ${wahl(['Das Video war offenbar gut geschnitten.','Der Antritt vom Video gehörte wohl jemand anderem.',`${SICHTER} schaut seitdem viel auf den Boden.`])} Die Prognose ist deutlich gesunken.`, 'jugend');
  return `${jname(p)} gehört jetzt zur U19.`;
}
function probeAbsagen(S, v, i){ const j = jugendVon(S,v); if(!(j.probe||[])[i]) return ''; j.probe.splice(i,1); return 'Alle haben eine freundliche Absage bekommen.'; }
function jugendVerabschieden(S, v, pid){
  const j = jugendVon(S,v), p = j.spieler.find(q=>q.id===pid); if(!p) return '';
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  j.spieler = j.spieler.filter(q=>q!==p); if(j.angebot && j.angebot.pid===pid) j.angebot = null;
  return `${jname(p)} verlässt die U19.`;
}
// Je Spieltag, aus jugendSpieltag. Erst die Fristen, dann die Rückkehr, sonst verliert ein neuer Name gleich einen Spieltag
function sichtungSpieltag(S, v, t){
  const j = jugendVon(S,v);
  (j.probe||[]).forEach(x=>x.frist--);
  if((j.probe||[]).some(x=>x.frist<=0)){ j.probe = j.probe.filter(x=>x.frist>0); nachrichtAn(S, v.id, 'Die Jungs, die auf eine Antwort gewartet haben, sind jetzt bei anderen Vereinen.', 'jugend'); }
  if(j.reise && --j.reise.rest<=0) sichterZurueck(S, v);
  if(j.jtag && j.jtag.t<=t) delete j.jtag; // kann nur bei Spielständen mitten in einer alten Woche vorkommen
}
