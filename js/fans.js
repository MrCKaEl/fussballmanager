// ================= Fanarbeit: Stimmung, Aktionen, Fanpost, Dauerkarten, Fanshop (ohne Oberfläche, in Node ladbar) =================
// Alle Fandaten hängen am Verein (v.fans). Stellschrauben stehen in BALANCE.fans.
const FANGRUPPE = {kurve:'Die Kurve', stamm:'Stammpublikum', familie:'Familien'};
const FANGRUPPE_INFO = {kurve:'macht den Heimvorteil lauter', stamm:'füllt das Stadion und kauft Dauerkarten', familie:'bringt Umsatz im Fanshop'};
const FANAKTION = {
  autogramm: {name:'Autogrammstunde', text:'Kinder und Sammler freuen sich, der Fanshop verkauft diese Woche mehr.'},
  stammtisch:{name:'Fanstammtisch', text:'Du stellst dich den Fragen. Hilft am meisten bei der Gruppe, die am unzufriedensten ist.'},
  training:  {name:'Öffentliches Training', text:'Kostet kein Geld, aber die Mannschaft verliert etwas Frische.'},
  choreo:    {name:'Choreo unterstützen', ort:'heim', text:'Die Kurve bekommt Geld für Stoff und Farbe. Mehr Heimvorteil in diesem Spiel.'},
  familientag:{name:'Familientag', ort:'heim', text:'Hüpfburg und halbe Preise für Kinder. Mehr Zuschauer in diesem Spiel, vor allem wenn er schon zu Wochenbeginn feststeht.'},
  sonderzug: {name:'Sonderzug zum Auswärtsspiel', ort:'aus', text:'Du bezuschusst die Fahrt. Der Heimvorteil des Gegners schrumpft.'}};
const ARTIKEL = {trikot:'Trikot', schal:'Schal', muetze:'Mütze', becher:'Fanbecher', pluesch:'Plüschmaskottchen'};
const BESTELLMENGEN = [100,250,500,1000,2500,5000,10000];
const DERBYS = ['HAM-HAF','BRE-HAM','BRE-HAF','BRE-WOB','DOR-MGL','DOR-KÖL','DOR-LEV','KÖL-MGL','KÖL-LEV','MÜN-AUG','STU-FRE','STU-SIN','STU-HDH','AUG-HDH','FRA-MAI','LEI-BER',
  'NOR-MÜN','LSH-BLB','LSH-WOB','GWG-DOR','GWG-BWB','RUD-KÖL','FKA-STU','ZES-BHD','ZES-GWG','ETD-LEI','HKM-MKH','KRO-HAM','LWB-PRM',
  'NGM-MSL','RDL-CPL','RDL-RFR','CPL-RFR','STW-AVL','LOM-CDM','GSE-SDM','RIB-BSS','NMI-BMI','SCR-TRO','GFI-PSI','VPM-LPA','COL-TSE','BLI-MIL'];

// Zugriffe auf den Manager eines Vereins, gebündelt an einer Stelle
const hatManager = (S, v) => istMensch(S, v.id);
const fanNachricht = (S, v, text) => nachrichtAn(S, v.id, text, 'fans');
const eintrittVon = (S, v) => feldVon(S, v.id, 'ticketpreis')||fairerPreis(v);
const istDerby = (a, b) => DERBYS.includes(a.kurz+'-'+b.kurz) || DERBYS.includes(b.kurz+'-'+a.kurz);
const fanZeit = S => S.saison*100 + S.spieltag;
const spielAm = (S, v, t) => S.spiele.find(s=>s.t===t && (s.h===v.id || s.g===v.id));

function fansVon(S, v){
  return v.fans || (v.fans = {kurve:55, stamm:55, familie:55, mitglieder:Math.round(v.plaetze*(0.25+v.ansehen/250)/10)*10,
    liebling:null, aktion:null, letzte:{}, post:null, dk:{saison:0, n:0, preis:0, rest:0}});
}
const fanStimmung = f => Math.round(f.kurve*0.4 + f.stamm*0.35 + f.familie*0.25);
const FANLAUNE = x => x<20 ? 'auf den Barrikaden' : x<35 ? 'verärgert' : x<48 ? 'skeptisch' : x<62 ? 'zufrieden' : x<78 ? 'begeistert' : 'euphorisch';
// Stimmung ändern: Je näher am Rand, desto weniger bewirkt dieselbe Maßnahme
function fanGefuehl(f, wirkung){
  for(const g in FANGRUPPE){ const d = wirkung[g] || 0; if(!d) continue;
    f[g] = begrenzt(Math.round((f[g] + d*Math.min(1.3, (d>0 ? 100-f[g] : f[g])/50))*10)/10, 0, 100); }
}
const alleGruppen = x => ({kurve:x, stamm:x, familie:x});

// ----- Wirkung auf das Spiel -----
const fairerPreis = v => Math.round(BALANCE.fans.fairBasis + v.ansehen*BALANCE.fans.fairJeAnsehen);
const aktionHeute = (S, v, id) => { const a = v.fans && v.fans.aktion; return !!a && a.id===id && a.t===fanZeit(S); };
// Faktor auf den Heimvorteil: Laune der Kurve, Choreo des Heimvereins, Sonderzug der Gäste
function fanHeimFaktor(S, sp){
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g), b = BALANCE.fans;
  return 1 + b.heimKurve*(fansVon(S,vH).kurve-50)/50 + (istPokal(sp) ? 0 : (aktionHeute(S,vH,'choreo') ? b.choreo : 0) - (aktionHeute(S,vG,'sonderzug') ? b.sonderzug : 0)) + (istPokal(sp) ? 0 : preisLaut(S,vH,vG,vvPreis(sp))) + stadionLaut(vH); // Aktionen gelten dem Ligaspiel der Woche
}
function fanAndrang(S, sp){
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g), b = BALANCE.fans, d = (fansVon(S,vH).stamm-50)/50;
  return (1 + d*(d>0 ? b.andrangPlus : b.andrangMinus)) * (istDerby(vH,vG) ? b.derbyAndrang : 1) * (!istPokal(sp) && (sp.t===undefined || sp.t===S.spieltag) && aktionHeute(S,vH,'familientag') ? b.familientagAndrang : 1);
}
// Stimmung im Stadion während des Spiels, 0 bis 100 aus Sicht der Heimfans. Reine Anzeige, das Spiel rechnet weiter mit fanHeimFaktor
const STADIONLAUNE = x => x<16 ? 'eisig' : x<30 ? 'gereizt' : x<43 ? 'unruhig' : x<56 ? 'abwartend' : x<69 ? 'gut' : x<83 ? 'ausgelassen' : 'am Kochen';
function stadionLaune(S, sp, L){
  const vH = vereinVon(S,sp.h), vG = vereinVon(S,sp.g), b = BALANCE.fans.imStadion, f = fansVon(S,vH), zeit = Math.min(1, L.min/90), diff = heimDiff(sp);
  let x = 50 + (f.kurve*0.6+f.stamm*0.4-50)*b.grund + (Math.min(1, besuchLive(S,sp,L)/platzAngebot(vH))-0.75)*b.voll + (istDerby(vH,vG) ? b.derby : 0) + (!istPokal(sp) && aktionHeute(S,vH,'choreo') ? b.choreo : 0);
  x += begrenzt(diff,-3,3)*(b.tor + b.torSpaet*zeit); // ein Vorsprung zählt mehr, je näher der Abpfiff rückt
  x -= (1/(1+Math.exp(-(vH.niveau-vG.niveau+3)/6))-0.5)*2*b.erwartung*zeit*(diff>0 ? 0 : 1); // ein Favorit, der nicht führt, macht die Leute nervös
  sp.tore.forEach(t=>{ const her = L.min-t[0]; if(her>=0 && her<b.nachhall) x += (t[2] ? -1 : 1)*b.jubel*(1-her/b.nachhall); });
  return Math.round(begrenzt(x + titelLaune(S, sp, L), 0, 100));
}
const dauerkartenVon = (S, v) => v.fans && v.fans.dk.saison===S.saison ? v.fans.dk.n : 0;

// ----- Nach dem Spiel: Ergebnis gegen Erwartung, Eintrittspreis, Publikumsliebling -----
function fansNachSpiel(S, sp, L){
  const vs = [vereinVon(S,sp.h), vereinVon(S,sp.g)], b = BALANCE.fans, derby = istDerby(vs[0],vs[1]);
  vs.forEach((v,s)=>{
    const f = fansVon(S,v), diff = (s ? -1 : 1)*heimDiff(sp), vorher = fanStimmung(f), eigen = hatManager(S,v);
    const msg = text => fanNachricht(S, v, text);
    const erwartet = 1/(1+Math.exp(-(v.niveau-vs[1-s].niveau+(s?-3:3))/6));
    let d = ((diff>0 ? 1 : diff<0 ? 0 : 0.5) - erwartet)*b.ergebnis*(derby ? b.derbyFaktor : 1);
    if(diff>=3) d += 1.5; else if(diff<=-4) d -= 2;
    for(const g in FANGRUPPE) f[g] += (50-f[g])*b.beruhigung;
    fanGefuehl(f, {kurve:d*1.2, stamm:d, familie:d*0.6});
    if(!eigen) return;
    if(derby && diff) msg(diff>0 ? `Derbysieg! Vor dem Stadion singen die Fans noch eine Stunde nach dem Abpfiff.` : `Derby verloren. Die Kurve ist bedient.`);
    if(!s && !sp.neutral){ // Eintrittspreis beim Heimspiel
      const fair = vvFair(S, v, sp), zu = (vvPreis(sp) || vvEintritt(S, v, sp))/fair - 1;
      fanGefuehl(f, zu>0 ? {kurve:-zu*b.preisAerger, stamm:-zu*b.preisAerger*1.2, familie:-zu*b.preisAerger*1.3} : {kurve:-zu*3, stamm:-zu*3, familie:-zu*4});
      if(zu>0.25 && Math.random()<0.4) msg(`In der Kurve hängt ein Spruchband: „Fußball muss bezahlbar sein“. Gegen ${vs[1].name} fänden die Fans etwa ${Math.round(fair)} € fair.`);
    }
    const m = spielerMap(S), alt = m[f.liebling];
    if(alt && alt.verein===v.id && !L.gespielt[s].includes(alt.id) && alt.bank>=2 && einsatzbereit(S, alt)){ fanGefuehl(f, {kurve:-1.5, stamm:-1.5, familie:-2}); msg(`Die Fans rufen nach ${alt.vorname} ${alt.name}. Ihr Liebling sitzt seit ${alt.bank} Spielen draußen.`); }
    lieblingBestimmen(S, v);
    const jetzt = fanStimmung(f), z0 = FANLAUNE(vorher), z1 = FANLAUNE(jetzt);
    if(z0!==z1) msg(jetzt>vorher ? `Die Stimmung unter den Fans steigt, sie sind jetzt ${z1}.` : `Die Stimmung unter den Fans kippt, sie sind jetzt ${z1}.`);
    f.mitglieder = Math.max(100, Math.round(f.mitglieder*(1 + b.mitgliederWachstum*(jetzt-50)/50)));
  });
}
function lieblingWert(p){
  const s = p.sn||[0,0,0]; if(s[0]<5) return -99;
  return s[1]*(GRUPPE[p.pos]==='ST' ? 0.9 : 1.3) + s[0]*0.15 + (3.5-s[2]/2/s[0])*4 + p.talent*0.3 + (p.charakter==='Führungsspieler' ? 1.5 : p.charakter==='Egoist' ? -1 : 0) + (p.eigen ? 1.5 : 0); // Eigengewächse haben es leichter
}
function lieblingBestimmen(S, v){
  const f = fansVon(S,v), kader = spielerVon(S,v.id), alt = kader.find(p=>p.id===f.liebling);
  if(f.liebling && !alt) f.liebling = null;
  const best = kader.map(p=>[p, lieblingWert(p)]).sort((a,c)=>c[1]-a[1])[0];
  if(!best || best[1]<0 || (alt && best[1] < lieblingWert(alt)+1.5)) return;
  if(best[0]===alt) return;
  f.liebling = best[0].id;
  fanNachricht(S, v, `${best[0].vorname} ${best[0].name} ist der neue Publikumsliebling. Sein Trikot verkauft sich besonders gut.`);
}

// ----- Transfers aus Sicht der Fans -----
const kaderPlatz = (S, v, p) => spielerVon(S,v.id).filter(q=>q.staerke>p.staerke).length + 1;
function fansZugang(S, v, p){ // Aufruf, wenn p schon zum Kader gehört
  kabineZugang(S, v, p);
  if(kaderPlatz(S,v,p)>3) return;
  fanGefuehl(fansVon(S,v), {kurve:3, stamm:4, familie:5});
  S.nachrichten.push({t:S.spieltag-1, text:`Der Transfer von ${p.vorname} ${p.name} elektrisiert die Fans.`, typ:'fans'});
}
function fansAbgang(S, v, p, ziel, schuld){ return fansTrauer(S, v, p, ziel) + kabineAbgang(S, v, p, schuld) + presseWortbruch(S, v, p); } // Aufruf, bevor p den Kader verlässt; gibt Sätze für die Meldung zurück. schuld: siehe abgangWirkung
function fansTrauer(S, v, p, ziel){
  const f = fansVon(S,v), k = ziel && istDerby(v,ziel) ? 1.5 : 1;
  if(f.liebling===p.id){ f.liebling = null; fanGefuehl(f, {kurve:-12*k, stamm:-10*k, familie:-9*k}); return ` Die Fans sind entsetzt, dass ihr Liebling geht${k>1?', und dann auch noch zum Rivalen':''}.`; }
  if(kaderPlatz(S,v,p)<=3){ fanGefuehl(f, alleGruppen(-4*k)); return ` Die Fans murren über den Abgang${k>1?' zum Rivalen':''}.`; }
  if(k>1){ fanGefuehl(f, {kurve:-3}); return ' Dass er zum Rivalen geht, gefällt der Kurve nicht.'; }
  return '';
}

// ----- Dauerkarten: vor dem ersten Spieltag, bezahlt in zwei Raten (Saisonstart und Winterpause) -----
const dauerkartenOffen = (S, v) => S.spieltag===1 && !amSpieltag(S) && fansVon(S,v).dk.saison!==S.saison;
function dauerkartenAngebot(S, v, art){
  const b = BALANCE.fans, f = fansVon(S,v), faktor = b.dauerkarte[art], einzel = preisMittel(S,v);
  const preis = Math.round(einzel*HINRUNDE*faktor/5)*5;
  const anteil = b.dauerkartenAnteil*(0.6+v.ansehen/150)*(0.5+f.stamm/100)*Math.pow(fairerPreis(v)*HINRUNDE*b.dauerkarte.fair/preis, b.dauerkartenElastizitaet);
  const n = Math.round(Math.min(nachfrageBasis(v), platzAngebot(v))*begrenzt(anteil,0.05,b.dauerkartenMax)/10)*10;
  return {art, preis, n, summe:n*preis};
}
function dauerkartenVerkaufen(S, v, art){
  if(!dauerkartenOffen(S,v)) return 'Die Dauerkarten für diese Saison sind schon verkauft.';
  const a = dauerkartenAngebot(S,v,art), f = fansVon(S,v), jetzt = Math.round(a.summe/2);
  f.dk = {saison:S.saison, n:a.n, preis:a.preis, rest:a.summe-jetzt};
  v.konto += jetzt; S.buchungen.push({t:S.spieltag, text:`Dauerkarten, erste Rate (${a.n.toLocaleString('de-DE')} zu ${a.preis} €)`, betrag:jetzt, k:'Dauerkarten'});
  if(art==='guenstig') fanGefuehl(f, {kurve:5, stamm:7, familie:5}); else if(art==='teuer') fanGefuehl(f, {kurve:-4, stamm:-6, familie:-4});
  return `${a.n.toLocaleString('de-DE')} Dauerkarten verkauft, ${mioT(jetzt)} sofort und ${mioT(f.dk.rest)} zur Winterpause.`;
}

// ----- Fanaktion der Woche: eine je Spieltag, Wiederholungen nutzen sich ab -----
function aktionSperre(S, v, id){
  const f = fansVon(S,v), A = FANAKTION[id], sp = spielAm(S, v, S.spieltag);
  if(!sp || amSpieltag(S)) return 'Gerade nicht möglich.';
  if(f.aktion && f.aktion.t===fanZeit(S)) return `Diese Woche läuft schon: ${FANAKTION[f.aktion.id].name}.`;
  if(A.ort==='heim' && sp.h!==v.id) return 'Nur vor einem Heimspiel.';
  if(A.ort==='aus' && sp.g!==v.id) return 'Nur vor einem Auswärtsspiel.';
  if(v.konto < BALANCE.fans.aktion[id].kosten) return 'Dafür fehlt das Geld.';
  return '';
}
const aktionMuede = (S, v, id) => { const t = fansVon(S,v).letzte[id]; return t!==undefined && fanZeit(S)-t < BALANCE.fans.abnutzung; };
function fanAktion(S, v, id){
  const sperre = aktionSperre(S,v,id); if(sperre) return sperre;
  const f = fansVon(S,v), B = BALANCE.fans.aktion[id], k = aktionMuede(S,v,id) ? 0.5 : 1, w = {...B.wirkung};
  if(id==='stammtisch'){ const tief = Object.keys(FANGRUPPE).sort((a,c)=>f[a]-f[c])[0]; w[tief] += f[tief]<40 ? 5 : 2; }
  for(const g in w) w[g] *= k;
  fanGefuehl(f, w);
  if(B.kosten){ v.konto -= B.kosten; S.buchungen.push({t:S.spieltag, text:FANAKTION[id].name, betrag:-B.kosten, k:'Fanarbeit'}); }
  if(id==='training') spielerVon(S,v.id).forEach(p=>{ p.frische = Math.max(0, p.frische-BALANCE.fans.trainingFrische); });
  f.aktion = {id, t:fanZeit(S)}; f.letzte[id] = fanZeit(S);
  return `${FANAKTION[id].name}: Die Fans sind ${FANLAUNE(fanStimmung(f))}${k<1 ? '. Schon wieder dasselbe, die Wirkung ist nur halb so groß' : ''}.`;
}

// ----- Fanpost: Anliegen mit zwei oder drei Antworten -----
// w: Wirkung auf die Stimmung, geld: Kosten (Betrag), tu: Zusatzwirkung, a: was danach gemeldet wird
const FANPOST = {
  banner:{titel:'Stoff für ein neues Banner', text:()=>'Die Kurve will ein Banner über die ganze Tribüne malen und fragt nach einem Zuschuss.',
    opt:[{n:'15.000 € geben', geld:15000, w:{kurve:6}, a:'Das Banner hängt. Die Kurve bedankt sich mit einem Lied auf dich.'}, {n:'Ablehnen', w:{kurve:-3}, a:'Die Kurve sammelt jetzt selbst und erzählt jedem, warum.'}]},
  pyro:{titel:'Bengalos im Block', text:()=>'Im letzten Spiel brannten Bengalos. Der Verband prüft eine Strafe, die Presse will deine Meinung hören.',
    opt:[{n:'Scharf verurteilen', w:{kurve:-7, stamm:2, familie:5}, a:'Familien atmen auf, die Kurve schweigt im nächsten Spiel zehn Minuten.'}, {n:'Hinter die Kurve stellen', geld:30000, w:{kurve:6, familie:-6, stamm:-2}, a:'Der Verband verhängt 30.000 € Strafe. Die Kurve feiert dich.'}, {n:'Zum Gespräch einladen', w:{kurve:1, stamm:1, familie:-1}, a:'Kein großer Wurf, aber man redet miteinander.'}]},
  preise:{titel:'Beschwerde über die Preise', wenn:(S,v)=>(S.ticketpreis||BALANCE.ticketpreis)>fairerPreis(v)+1, text:(S,v)=>`Mehrere Fanklubs schreiben gemeinsam: ${S.ticketpreis} € Eintritt sind zu viel. Fair wären etwa ${fairerPreis(v)} €.`,
    opt:[{n:'Preis auf das faire Maß senken', w:{kurve:5, stamm:7, familie:7}, tu:(S,v)=>{ S.ticketpreis = fairerPreis(v); }, a:'Der neue Preis gilt ab sofort. Die Fanklubs bedanken sich.'}, {n:'Preis verteidigen', w:{kurve:-3, stamm:-5, familie:-5}, a:'Deine Begründung überzeugt kaum jemanden.'}]},
  bus:{titel:'Fanbus liegen geblieben', text:()=>'Der Bus eines Fanklubs ist nach dem letzten Spiel auf der Autobahn liegen geblieben. Fünfzig Leute kamen erst am Morgen nach Hause.',
    opt:[{n:'Abschleppen und Taxi zahlen (8.000 €)', geld:8000, w:{kurve:4, stamm:3}, a:'Das spricht sich herum. So etwas vergessen Fans nicht.'}, {n:'Bedauern ausdrücken', w:{kurve:-2, stamm:-1}, a:'Der Fanklub hätte sich mehr erhofft.'}]},
  schule:{titel:'Schulklasse möchte ins Stadion', text:()=>'Eine fünfte Klasse fragt nach einer Stadionführung mit Blick in die Kabine.',
    opt:[{n:'Führung mit Geschenken (3.000 €)', geld:3000, w:{familie:5}, a:'Dreißig Kinder tragen jetzt deine Farben.'}, {n:'Nur die Führung', w:{familie:2}, a:'Die Klasse hatte einen schönen Vormittag.'}, {n:'Keine Zeit', w:{familie:-3}, a:'Die Lehrkraft ist enttäuscht und schreibt das auch.'}]},
  fest:{titel:'Einladung zum Fanklubfest', wenn:(S,v)=>!!lieblingVon(S,v), text:(S,v)=>`Ein Fanklub feiert Geburtstag und wünscht sich ${lieblingName(S,v)} als Gast.`,
    opt:[{n:'Den Publikumsliebling schicken', w:{stamm:5, familie:4, kurve:2}, tu:(S,v)=>{ const p = lieblingVon(S,v); if(p) p.frische = Math.max(0, p.frische-8); }, a:'Ein langer Abend mit vielen Fotos. Etwas Frische hat es gekostet.'}, {n:'Einen Präsentkorb schicken (2.000 €)', geld:2000, w:{stamm:1}, a:'Nett gemeint, aber kein Ersatz.'}, {n:'Absagen', w:{stamm:-3}, a:'Der Fanklub feiert ohne euch.'}]},
  block:{titel:'Streit um die Plätze', text:()=>'Familien wünschen sich einen größeren Familienblock. Dafür müsste die Kurve eine Reihe abgeben.',
    opt:[{n:'Familienblock vergrößern', w:{familie:8, kurve:-6}, a:'Die Familien freuen sich, die Kurve rückt widerwillig zusammen.'}, {n:'Kurve bleibt, wie sie ist', w:{familie:-4, kurve:4}, a:'Die Kurve weiß, dass sie sich auf dich verlassen kann.'}]},
  brief:{titel:'Brief von einem Kind', wenn:(S,v)=>!!lieblingVon(S,v), text:(S,v)=>`Ein achtjähriges Kind hat ${lieblingName(S,v)} gemalt und fragt, ob das Bild in der Kabine hängen darf.`,
    opt:[{n:'Aufhängen und Foto zurückschicken', w:{familie:4, stamm:1}, tu:(S,v)=>{ const p = lieblingVon(S,v); if(p) p.moral = Math.min(3, p.moral+1); }, a:'Das Bild hängt neben der Taktiktafel. Der Gemalte ist sichtlich gerührt.'}, {n:'Autogrammkarte schicken', w:{familie:1}, a:'Post kommt an, das Bild landet im Ordner.'}]},
  retro:{titel:'Idee für ein Retrotrikot', wenn:(S)=>S.spieltag<26, text:()=>'Ein Fan hat ein Trikot im Stil der Siebziger entworfen. Die Idee macht im Netz die Runde.',
    opt:[{n:'Auflage von 600 Stück drucken (15.000 €)', geld:15000, w:{stamm:4, kurve:3}, tu:(S,v)=>{ shopVon(S,v).lager.trikot += 600; }, a:'600 zusätzliche Trikots liegen im Fanshop.'}, {n:'Danke, aber nein', w:{stamm:-1}, a:'Der Entwurf bleibt ein Entwurf.'}]},
  krise:{titel:'Die Kurve verlangt ein Krisentreffen', wenn:(S,v)=>fansVon(S,v).kurve<30, dringend:true, text:()=>'Vor der Geschäftsstelle stehen zweihundert Fans. Sie wollen wissen, wie es weitergeht.',
    opt:[{n:'Rausgehen und Fehler zugeben', w:{kurve:9, stamm:4}, a:'Es wird laut, dann sachlich. Am Ende gibt es Applaus.'}, {n:'Freibier und Bratwurst (20.000 €)', geld:20000, w:{kurve:12, stamm:2, familie:-1}, a:'Der Ärger ist nicht weg, aber er schmeckt besser.'}, {n:'Durch den Hinterausgang', w:{kurve:-6, stamm:-3}, tu:(S,v)=>{ spielerVon(S,v.id).forEach(p=>{ if(Math.random()<0.25) p.moral = Math.max(-3, p.moral-1); }); }, a:'Das Foto davon steht am nächsten Tag in der Zeitung. Auch in der Kabine wird getuschelt.'}]}
};
const lieblingVon = (S, v) => { const id = fansVon(S,v).liebling; return id ? S.spieler.find(p=>p.id===id && p.verein===v.id) || null : null; };
const lieblingName = (S, v) => { const p = lieblingVon(S,v); return p ? `${p.vorname} ${p.name}` : 'ein Spieler'; };
function fanpostWuerfeln(S, v){
  const f = fansVon(S,v);
  if(f.post) return;
  const geht = Object.keys(FANPOST).filter(k=>f.letztePost!==k && (!FANPOST[k].wenn || FANPOST[k].wenn(S,v)));
  const dringend = geht.find(k=>FANPOST[k].dringend);
  const id = dringend && Math.random()<0.6 ? dringend : Math.random()<BALANCE.fans.postChance ? wahl(geht.filter(k=>!FANPOST[k].dringend)) : null;
  if(!id) return;
  f.post = {id, t:fanZeit(S)};
  S.nachrichten.push({t:S.spieltag, text:`Fanpost: ${FANPOST[id].titel}. Deine Antwort wird im Büro erwartet.`, typ:'post'});
}
function fanpostAntwort(S, v, i){
  const f = fansVon(S,v), P = f.post && FANPOST[f.post.id], o = P && P.opt[i];
  if(!o) return 'Das Anliegen hat sich erledigt.';
  if(amSpieltag(S)) return 'Während des Spiels geht das nicht.';
  if(o.geld && v.konto<o.geld) return 'Dafür fehlt das Geld.';
  if(o.geld){ v.konto -= o.geld; S.buchungen.push({t:S.spieltag, text:`Fanpost: ${P.titel}`, betrag:-o.geld, k:'Fanarbeit'}); }
  if(o.tu) o.tu(S, v);
  fanGefuehl(f, o.w);
  f.letztePost = f.post.id; f.post = null;
  return o.a;
}

// ----- Fanshop: Einkauf auf Lager, Verkauf je Spieltag nach Andrang, Stimmung, Jahreszeit und Preis -----
function shopVon(S, v){
  const f = fansVon(S,v);
  if(!f.shop){ // Grundausstattung für etwa zwei Heimspiele
    const s = f.shop = {lager:{}, preis:{}, letzter:null, auto:false}, A = BALANCE.fans.artikel;
    for(const k in A){ s.preis[k] = A[k].preis; s.lager[k] = Math.round(A[k].rate*v.plaetze*1.8/50)*50; }
  }
  return f.shop;
}
const shopStufe = S => stabVon(S).fanartikel || 0;
function saisonFaktor(k, t){
  if(!ARTIKEL[k]) return neuSaisonFaktor(k, t);
  t = kalTag(t); const winter = t>=11 && t<=22, weihnachten = t>=14 && t<=17;
  if(k==='trikot') return t<=4 ? 1.9 : weihnachten ? 1.6 : t>=30 ? 0.5 : 0.9;
  if(k==='schal') return winter ? 1.5 : 0.6;
  if(k==='muetze') return winter ? 1.8 : 0.35;
  if(k==='pluesch') return weihnachten ? 2.2 : 0.85;
  return t<=5 || t>=29 ? 1.3 : 0.9; // Becher: warme Tage
}
// Kaufinteresse nach Preis: Zufriedene Fans zahlen mehr, 1 beim üblichen Preis und mittlerer Stimmung
const preisWirkung = (k, preis, laune) => begrenzt(2.4 - 1.4*preis/(artWert(k).preis*(0.8+0.4*laune/100)), 0, 2.2);
function shopNachfrage(S, v, k, o){ // o: {t, zuschauer, preis, ohneSaison, plan, naechste, vorOrt}. vorOrt: nur die Käufe im Stadion
  const f = fansVon(S,v), A = artWert(k), laune = fanStimmung(f);
  let n = A.rate*(o.zuschauer + (o.vorOrt ? 0 : BALANCE.fans.onlineAnteil*f.mitglieder)) * (o.ohneSaison ? 1 : saisonFaktor(k,o.t)) * preisWirkung(k, o.preis, laune) * (0.6 + 0.8*f.familie/100);
  if(!ARTIKEL[k]) n *= neuFaktor(S, v, k, o.t+(o.naechste ? SPIELTAGE : 0), o.plan);
  if(k==='trikot' && f.liebling) n *= 1.2;
  if(aktionHeute(S,v,'autogramm') && o.t===S.spieltag) n *= 1.3;
  return n*(1 + BALANCE.fans.assistentVerkauf*shopStufe(S) + hausWirkung(v,'shop'));
}
const zuschauerSchaetzung = v => Math.min(platzAngebot(v), nachfrageBasis(v)*begrenzt(grundAndrang(v, 60), 0.3, 1.5));
const mengenRabatt = n => BALANCE.fans.rabatt.reduce((r,[ab,x])=> n>=ab ? x : r, 0);
const einkaufspreis = (S, k, n) => artWert(k).einkauf*(1-mengenRabatt(n))*(shopStufe(S)>=3 ? 1-BALANCE.fans.assistentEinkauf : 1);
function shopBestellen(S, v, k, n, still){
  const s = shopVon(S,v), kosten = Math.round(n*einkaufspreis(S,k,n));
  if(amSpieltag(S)) return 'Während des Spiels geht das nicht.';
  if(!(n>0) || !sortiment(s).includes(k)) return 'Keine Menge gewählt.';
  if(kosten>v.konto) return `Dafür fehlt das Geld (${tsdT(kosten)}).`;
  v.konto -= kosten; s.lager[k] += n;
  if(!still) S.buchungen.push({t:S.spieltag, text:`Einkauf ${n.toLocaleString('de-DE')} × ${artName(k)}`, betrag:-kosten, k:'Fanartikel'});
  return still ? kosten : `${n.toLocaleString('de-DE')} × ${artName(k)} für ${euroT(kosten)} bestellt.`;
}
const euroT = x => Math.round(x).toLocaleString('de-DE')+' €';
// Vorschlag des Fanartikel-Assistenten: Stufe 1 schreibt den aktuellen Bedarf fort, ab Stufe 2 mit Jahreszeit und Preisen
function shopVorschlag(S, v){
  const st = Math.max(1, shopStufe(S)), s = shopVon(S,v), f = fansVon(S,v), laune = fanStimmung(f), liste = [], hinweise = [], nach = S.spieltag>SPIELTAGE;
  const t0 = nach ? 1 : S.spieltag, bis = nach ? 4 : Math.min(SPIELTAGE, t0+BALANCE.fans.vorrat-1);
  const pokal = nach ? [] : heimspieleOffen(S,v).filter(sp=>istPokal(sp) && sp.t<=bis); // schon ausgeloste Heimspiele in Pokal und Europa
  for(const k of sortiment(s)){
    const A = artWert(k), neu = !ARTIKEL[k] && s.neu[k]; let preis = s.preis[k];
    if(st>=2){ let best = -1; for(const q of preisStufen(k)){ if(q>A.preis*1.2) continue; const g = (q-A.einkauf)*preisWirkung(k,q,laune); if(g>best){ best = g; preis = q; } } }
    let bedarf = 0;
    for(let t=t0; t<=bis; t++){ const sp = nach ? null : spielAm(S,v,t), heim = sp ? sp.h===v.id : t%2===1;
      bedarf += shopNachfrage(S, v, k, {t, zuschauer:heim ? zuschauerSchaetzung(v) : 0, preis, ohneSaison:st<2, plan:true, naechste:nach}); }
    pokal.forEach(sp=>{ bedarf += shopNachfrage(S, v, k, {t:sp.t, zuschauer:zuschauerSchaetzung(v), preis, ohneSaison:st<2, plan:true, vorOrt:true}); });
    const n = bedarf*(bis>=SPIELTAGE && k==='trikot' ? 0.9 : 1.1) - s.lager[k], menge = n>=bedarf*0.25 && !(neu && laeuftAusArtikel(S,k,neu)) ? Math.ceil(n/50)*50 : 0;
    liste.push({k, menge, preis, kosten:Math.round(menge*einkaufspreis(S,k,menge))});
  }
  if(st>=2){
    if(t0>=7 && t0<=12) hinweise.push('Der Winter kommt, Schals und Mützen ziehen jetzt an.');
    if(t0>=11 && t0<=15) hinweise.push('Vor Weihnachten gehen Trikots und Plüschtiere besonders gut.');
    if(t0>=19 && t0<=23) hinweise.push('Das Winterfenster schließt sich, bei Schals und Mützen halte ich mich zurück.');
    if(t0>=28 && !nach) hinweise.push('Nach Saisonende gibt es neue Trikots. Die alten sollten bis dahin raus sein.');
  }
  return {liste, kosten:liste.reduce((a,x)=>a+x.kosten,0), hinweise};
}
const preisStufen = k => { const p = artWert(k).preis; return [0.7,0.8,0.9,1,1.1,1.2,1.35,1.5].map(x=>Math.round(p*x)); };
// Vorschlag ausführen; bei knapper Kasse in der Reihenfolge der Artikel, solange das Geld reicht
function shopVorschlagAnnehmen(S, v){
  const s = shopVon(S,v), x = shopVorschlag(S,v); let summe = 0, stueck = 0;
  x.liste.forEach(({k,menge,preis})=>{ s.preis[k] = preis; if(!menge) return; const r = shopBestellen(S,v,k,menge,true); if(typeof r==='number'){ summe += r; stueck += menge; } });
  if(summe) S.buchungen.push({t:S.spieltag, text:`Einkauf Fanshop (${stueck.toLocaleString('de-DE')} Artikel)`, betrag:-summe, k:'Fanartikel'});
  return {summe, stueck};
}
// Ein Spieltag der Liga bringt Käufe im Stadion und im Netz, ein Heimspiel in Pokal, Relegation oder Europa zusätzlich die im Stadion
function shopVerkauf(S, v, sp){
  const s = shopVon(S,v), f = fansVon(S,v), heim = sp.h===v.id, pk = istPokal(sp), zeilen = {}; let umsatz = 0, leer = [];
  for(const k of sortiment(s)){
    let gefragt = Math.round(shopNachfrage(S, v, k, {t:sp.t, zuschauer:heim ? sp.z : 0, preis:s.preis[k], vorOrt:pk})*zufall(0.85,1.15)), n = Math.min(gefragt, s.lager[k]);
    if(!ARTIKEL[k] && laeuftAusArtikel(S,k,s.neu[k],sp.t)) gefragt = n; // Auslaufmodelle vermisst niemand
    if(k==='trikot' && sp.t>SPIELTAGE) gefragt = n; // Nach dem letzten Spieltag sind die alten Trikots schon weg
    s.lager[k] -= n; umsatz += n*s.preis[k]; zeilen[k] = [n, gefragt];
    if(gefragt>20 && n<gefragt*0.7) leer.push(artName(k));
    if(s.preis[k] > artWert(k).preis*1.25) fanGefuehl(f, {stamm:-0.3, familie:-0.6});
  }
  if(leer.length){ S.nachrichten.push({t:sp.t, text:`Fanshop: Ausverkauft, obwohl noch Leute anstanden (${leer.join(', ')}).`, typ:'fans'}); fanGefuehl(f, {familie:-0.4*leer.length}); }
  s.letzter = {t:sp.t, zeilen, umsatz:Math.round(umsatz), ...(pk ? {wo:rundeText(S, sp)} : {})};
  return Math.round(umsatz);
}

// Heimspiel in Pokal, Relegation oder Europa: nur der Verkauf. Lagerkosten und neue Artikel laufen je Ligaspieltag. Liefert den Umsatz
function shopPokal(S, v, sp){
  return mitManager(S, managerIdx(S, v.id), ()=>{ const umsatz = shopVerkauf(S, v, sp);
    if(umsatz){ v.konto += umsatz; S.buchungen.push({t:S.spieltag, text:`${rundeText(S, sp)}: Verkauf Fanshop`, betrag:umsatz, k:'Fanartikel'}); }
    return umsatz; });
}

// ----- Einhängepunkte im Spielablauf -----
function fansWochenstart(S, v){ // montags in der Trainingswoche; neue Fanpost kommt im Lauf der Woche
  const f = fansVon(S,v);
  if(f.post && f.post.t < fanZeit(S)-1){ fanGefuehl(f, alleGruppen(-2)); S.nachrichten.push({t:S.spieltag, text:`Deine Antwort auf die Fanpost „${FANPOST[f.post.id].titel}“ blieb aus. Das kommt nicht gut an.`, typ:'fans'}); f.letztePost = f.post.id; f.post = null; }
  const st = shopStufe(S), s = shopVon(S,v);
  if(st && s.auto){ const r = shopVorschlagAnnehmen(S, v); if(r.summe) S.nachrichten.push({t:S.spieltag, text:`${STAB.fanartikel.namen[st-1]} hat für den Fanshop ${r.stueck.toLocaleString('de-DE')} Artikel nachbestellt (${euroT(r.summe)}).`, typ:'fans'}); }
}
function fansAbrechnung(S, v, sp, buch){ // nach dem Spieltag
  const f = fansVon(S,v), umsatz = shopVerkauf(S, v, sp), s = f.shop, A = BALANCE.fans.artikel;
  if(umsatz) buch('Verkauf Fanshop', umsatz, 'Fanartikel');
  const wert = sortiment(s).reduce((a,k)=>a+s.lager[k]*artWert(k).einkauf,0), miete = Math.round(wert*BALANCE.fans.lagerkosten);
  if(miete) buch('Lagerkosten Fanshop', -miete, 'Fanartikel');
  if(sp.t===HINRUNDE && f.dk.saison===S.saison && f.dk.rest){ buch('Dauerkarten, zweite Rate', f.dk.rest, 'Dauerkarten'); f.dk.rest = 0; }
  if(sp.t===SPIELTAGE && s.lager.trikot){ buch(`Restposten ${s.lager.trikot.toLocaleString('de-DE')} alte Trikots`, Math.round(s.lager.trikot*A.trikot.einkauf*BALANCE.fans.restposten), 'Fanartikel'); s.lager.trikot = 0; }
  artikelSpieltag(S, v, sp.t);
}
function fansSaisonende(S, tab){ // vor dem Hochzählen der Saison
  const rang = S.vereine.slice().sort((a,b)=>b.niveau-a.niveau).map(v=>v.id);
  S.vereine.forEach(v=>{ const platz = tab.findIndex(r=>r.id===v.id), f = fansVon(S,v);
    fanGefuehl(f, alleGruppen(begrenzt((rang.indexOf(v.id)-platz)*1.2, -10, 10) + (platz===0 ? 10 : 0))); f.aktion = null; });
}
