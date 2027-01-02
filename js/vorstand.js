// ================= Vorstand: Saisonziele, Vertrauen, Folgen bei Schulden, Entlassung (ohne Oberfläche, in Node ladbar) =================
// S.vorstand gehört dem Manager und wird bei Bedarf angelegt, ohne neue Formatnummer:
// {vertrauen: 0 bis 100, seit: Spieltage im Amt unter Beobachtung, log: [[Spieltag, Änderung, Grund]], minus: Spieltage im Minus am Stück,
//  saison, basis: Index des Vorschlags in zielPlaetze, wunsch, mut: gewählte Haltung oder null, ziel: {platz, pokal, wunsch, tore}, ab: Spieltag der Wahl, neu: schon nachverhandelt,
//  bitte: Saison des letzten Zuschusses, ult: {art, bis, punkte, hat}, pause: Spieltage bis zum nächsten Ultimatum, sperre: Transfersperre bis Spieltag, notverkauf: {pids},
//  urteil: Wertung der letzten Saison, entlassen: {grund, vids}, sicher: Entlassung abgeschaltet}
// Punktabzug steht für alle Vereine in S.abzug = {saison, v:{Verein-ID: Punkte}} und wird in tabelle verrechnet. Stellschrauben: BALANCE.vorstand.
const VORSTAND = {praesident:'Präsident Wilfried Oltmanns', kasse:'Schatzmeisterin Gudrun Kassebaum', beirat:'Beirat Kuno Stelljes'};
// Tabellenplätze, die als Ziel taugen: unten hängt es davon ab, wie viele absteigen
const zielPlaetze = S => { const k = ligaKey(S), n = S.vereine.length; return [1,3,6,9,12,...(n>20 ? [15] : []), sicherBis(k), n-1]; };
const ZIELNAME = {1:'Meister werden', 3:'Unter die ersten drei kommen', 6:'Unter die ersten sechs kommen', 9:'In der oberen Tabellenhälfte landen'};
const HALTUNG = {
  vor:   {name:'Tiefstapeln', schritt:1, text:'Du redest von einem Übergangsjahr. Der Präsident hört das seit 1998 jedes Jahr.'},
  normal:{name:'Vorschlag des Vorstands', schritt:0, text:'Realistisch, sagt der Präsident. Der Beirat hat genickt, wohl aus Müdigkeit.'},
  kampf: {name:'Kampfansage', schritt:-1, text:'Der Präsident steht auf und klatscht. Die Schatzmeisterin schreibt mit.'}};
// Zusatzwunsch je Saison: Text und erfüllt(S, v, z)
const WUNSCH = {
  derby: {text:()=>'Ein Derby gewinnen, der Nachbar des Präsidenten ist für die anderen', da:(S,v)=>S.vereine.some(g=>istDerby(v,g)), ok:(S,v)=>S.spiele.some(s=>gespielt(S,s) && (s.h===v.id || s.g===v.id) && istDerby(vereinVon(S,s.h),vereinVon(S,s.g)) && heimAus(s,v.id)>0)},
  fans:  {text:()=>`Zufriedene Fans am Saisonende (Stimmung mindestens ${BALANCE.vorstand.fansZiel})`, da:()=>true, ok:(S,v)=>fanStimmung(fansVon(S,v))>=BALANCE.vorstand.fansZiel, stand:(S,v)=>`derzeit ${fanStimmung(fansVon(S,v))}`},
  jung:  {text:()=>`Ein Spieler bis 21 Jahre mit mindestens ${BALANCE.vorstand.jungSpiele} Einsätzen`, da:()=>true, ok:(S,v)=>jungBest(S,v)>=BALANCE.vorstand.jungSpiele, stand:(S,v)=>`bisher höchstens ${jungBest(S,v)}`},
  tore:  {text:z=>`Mindestens ${z.tore} Tore schießen, der Beirat schläft sonst ein`, da:()=>true, ok:(S,v,z)=>tabelle(S).find(r=>r.id===v.id).tp>=z.tore, stand:(S,v)=>`bisher ${tabelle(S).find(r=>r.id===v.id).tp}`}};
const gespielt = (S, s) => s.th!==null && !(amSpieltag(S) && s.t===S.spieltag);
const heimAus = (s, vid) => (s.th-s.tg)*(s.h===vid ? 1 : -1); // Tordifferenz aus Sicht des Vereins
const jungBest = (S, v) => Math.max(0, ...spielerVon(S,v.id).filter(p=>p.alter<=21 && p.sn).map(p=>p.sn[0]));
// Wie weit es im Pokal ging, als Stufe: 0 frühe Runden, 1 Achtelfinale bis 4 Finale, 5 gewonnen, -1 nicht dabei
const pokalRundeVon = (S, vid) => { const P = S.pokal; if(!P) return -1; if(P.sieger===vid) return 5; return Math.max(-1, ...P.spiele.filter(s=>s.h===vid || s.g===vid).map(s=>planVon(P)[s.pk].s)); };
const pokalDabei = (S, vid) => { const P = S.pokal; return !!P && !P.sieger && ((P.spaeter||{})[vid]>=P.runde || P.spiele.some(s=>s.pk===P.runde && (s.h===vid || s.g===vid))); };

// ----- Ziele -----
// Womit der Vorstand rechnet: Kaderstärke, Ansehen, bei laufender Saison zunehmend die Tabelle, dazu die Schwierigkeit
function vorstandErwartung(S){
  const B = BALANCE.vorstand, v = vereinVon(S,S.eigen), ruf = S.vereine.filter(g=>g.ansehen>v.ansehen).length+1;
  let e = kaderRang(S)*B.kader + ruf*(1-B.kader);
  const n = Math.min(S.spieltag, SPIELTAGE)-1; if(n>=5){ const w = Math.min(0.8, n/SPIELTAGE*1.2); e = e*(1-w) + platzVon(tabelle(S), v.id)*w; }
  return Math.max(1, e + (B.stufe[S.stufe]||0));
}
function vorstandVon(S){
  const x = S.vorstand || (S.vorstand = {vertrauen:BALANCE.vorstand.start, seit:0, log:[], minus:0}), v = vereinVon(S,S.eigen);
  if(x.saison!==S.saison){
    const e = vorstandErwartung(S), Z = zielPlaetze(S), i = Z.findIndex(p=>p>=e-0.5);
    Object.assign(x, {saison:S.saison, basis:i<0 ? Z.length-2 : Math.min(i, Z.length-2), mut:null, ziel:null, neu:false, log:[],
      wunsch:wahl(Object.keys(WUNSCH).filter(k=>WUNSCH[k].da(S,v) && (S.spieltag===1 || !WUNSCH[k].ok(S,v,{tore:99}))))});
  }
  return x;
}
function zielBei(S, mut){
  const x = vorstandVon(S), B = BALANCE.vorstand, roh = x.basis + HALTUNG[mut].schritt, Z = zielPlaetze(S), i = begrenzt(roh, 0, Z.length-1), platz = Z[i];
  let pokal = roh<0 ? 4 : B.pokal[platz]||0; const war = pokalRundeVon(S, S.eigen);
  if(!pokalDabei(S, S.eigen)) pokal = 0; else if(war>=pokal && S.spieltag>1) pokal = Math.min(4, war+1); // schon Erreichtes ist kein Ziel mehr
  return {platz, pokal, wunsch:x.wunsch, tore:platz<=6 ? B.tore[0] : B.tore[1]};
}
const zielRest = S => (SPIELTAGE+1-Math.min(S.spieltag, SPIELTAGE))/SPIELTAGE;
const vorstandGeld = (S, summe) => Math.round(summe*vereinVon(S,S.eigen).ansehen/65/50000)*50000;
const zuschussKampf = S => Math.round(vorstandGeld(S, BALANCE.vorstand.zuschuss)*zielRest(S)/50000)*50000;
const zielPraemie = (S, mut) => vorstandGeld(S, BALANCE.vorstand.praemie[mut]);
const zielOffen = S => S.spieltag<=SPIELTAGE && !vorstandVon(S).mut;
function vorstandBuchen(S, text, betrag){ if(!betrag) return; vereinVon(S,S.eigen).konto += betrag; S.buchungen.push({t:S.spieltag, text, betrag, k:'Vorstand'}); }
function zielWaehlen(S, mut){
  if(!HALTUNG[mut] || !zielOffen(S) || amSpieltag(S)) return 'Das geht gerade nicht.';
  const x = vorstandVon(S); x.ziel = zielBei(S, mut); x.mut = mut; x.ab = S.spieltag;
  if(mut==='kampf') vorstandBuchen(S, 'Zuschuss für die Kampfansage', zuschussKampf(S));
  return mut==='kampf' ? 'Abgemacht. Der Präsident hat es schon der Zeitung erzählt.' : mut==='vor' ? 'Abgemacht. Der Präsident hätte gern mehr gehört.' : 'Abgemacht, per Handschlag.';
}
// Einmal in der Winterpause: Ziel eine Stufe höher oder tiefer
const zielAenderbar = S => { const x = vorstandVon(S); return S.spieltag===WINTER+1 && !amSpieltag(S) && !!x.ziel && x.ab<=WINTER && !x.neu; };
const zielStufe = (S, d) => { const Z = zielPlaetze(S), i = Z.indexOf(vorstandVon(S).ziel.platz); return i<0 ? undefined : Z[i+d]; };
function zielAendern(S, d){
  const x = vorstandVon(S), platz = zielAenderbar(S) && zielStufe(S, d); if(!platz) return 'Das geht gerade nicht.';
  x.ziel.platz = platz; x.neu = true; x.mut = d>0 ? (x.mut==='kampf' ? 'normal' : 'vor') : x.mut==='vor' ? 'normal' : 'kampf'; // Prämie und Gewicht folgen dem neuen Ziel
  vertrauenAendern(S, d>0 ? -BALANCE.vorstand.zielRunter : BALANCE.vorstand.zielRauf, d>0 ? 'Saisonziel gesenkt' : 'Saisonziel erhöht');
  return d>0 ? 'Der Vorstand schluckt und stimmt zu.' : 'Der Vorstand ist entzückt.';
}
// Stand aller Ziele: [Text, Stand, erfüllt, Kennung]. Am Saisonende ist das die Abrechnung
function zielStand(S, z){
  const v = vereinVon(S,S.eigen), W = WUNSCH[z.wunsch], platz = platzVon(tabelle(S), v.id), war = pokalRundeVon(S,v.id), los = S.spieltag>1;
  const l = [[zielName(S, z.platz), los ? `derzeit Platz ${platz}` : '', los && platz<=z.platz, 'platz']];
  if(z.pokal) l.push([`Im Pokal das ${POKALSTUFE[z.pokal]} erreichen`, war>=z.pokal ? 'geschafft' : pokalDabei(S,v.id) ? 'noch im Rennen' : 'ausgeschieden', war>=z.pokal, 'pokal']);
  l.push(['Am Saisonende kein Minus auf dem Konto', `derzeit ${mioT(v.konto)}`, v.konto>=0, 'kasse']);
  if(W) l.push([W.text(z), W.stand ? W.stand(S,v) : W.ok(S,v,z) ? 'geschafft' : 'noch offen', W.ok(S,v,z), 'wunsch']);
  return l;
}

// ----- Vertrauen -----
const VERTRAUEN = [[80,'Der Präsident grüßt dich zuerst.','S'], [60,'Der Vorstand steht hinter dir.','S'], [40,'Der Vorstand wartet ab.','U'], [20,'Der Vorstand wird nervös.','U'], [0,'Dein Stuhl wackelt.','N']];
const vertrauenLage = w => VERTRAUEN.find(x=>w>=x[0]) || VERTRAUEN[4];
function vertrauenAendern(S, d, grund, t){
  const x = vorstandVon(S), alt = x.vertrauen; x.vertrauen = Math.round(begrenzt(alt+d, 0, 100)*10)/10;
  x.log.push([t===undefined ? S.spieltag : t, Math.round((x.vertrauen-alt)*10)/10, grund]); x.log = x.log.slice(-8);
}
// Die Bank fragt beim Vorstand nach: Faktor auf den Kreditrahmen
const vertrauenKredit = S => S.vorstand ? 1 + (S.vorstand.vertrauen-BALANCE.vorstand.start)*BALANCE.vorstand.kredit : 1;
const zuschussHoehe = S => vorstandGeld(S, BALANCE.vorstand.bitte);
function zuschussSperre(S){
  const x = vorstandVon(S), B = BALANCE.vorstand;
  return x.bitte===S.saison ? 'In dieser Saison hat der Vorstand schon einmal in die Schatulle gegriffen.' : x.vertrauen<B.bitteAb ? `Dafür braucht es ein Vertrauen von mindestens ${B.bitteAb}.` : amSpieltag(S) ? 'Während des Spieltags geht das nicht.' : '';
}
function zuschussBitten(S){
  const nein = zuschussSperre(S); if(nein) return nein;
  vorstandVon(S).bitte = S.saison; const g = zuschussHoehe(S); vorstandBuchen(S, 'Zuschuss des Vorstands', g); vertrauenAendern(S, -BALANCE.vorstand.bitteKostet, 'Um Geld gebeten');
  return `${mioT(g)} vom Vorstand. Frau Kassebaum hat den Betrag zweimal nachgezählt.`;
}

// ----- Schulden: 0 im Plus, 1 Dispo, 2 Ausgabensperre, 3 Vorstand verlangt Verkäufe -----
function schuldenStufe(S){
  const k = vereinVon(S,S.eigen).konto, n = (S.vorstand||{}).minus||0, B = BALANCE.vorstand;
  return k>=0 ? 0 : n>=B.stufe3[0] || k<-B.stufe3[1] ? 3 : n>=B.stufe2[0] || k<-B.stufe2[1] ? 2 : 1;
}
// Leerer Text oder der Grund, warum der Vorstand gerade keine neuen Verpflichtungen erlaubt
const vorstandSperre = S => schuldenStufe(S)>=2 ? 'Ausgabensperre: Solange das Konto im Minus ist, genehmigt der Vorstand keine Verpflichtungen.'
  : S.vorstand && S.vorstand.saison===S.saison && S.vorstand.sperre>S.spieltag ? `Der Vorstand hat Verpflichtungen bis zum ${S.vorstand.sperre}. Spieltag gesperrt.` : '';
const notKandidaten = S => spielerVon(S,S.eigen).filter(p=>!p.leihe && !p.ende && !p.frei).sort((a,b)=>marktwert(b)-marktwert(a)).slice(0,3);
const notPreis = p => Math.round(marktwert(p)*BALANCE.vorstand.notPreis/50000)*50000;
function notverkaufPruefen(S){
  const x = vorstandVon(S);
  if(schuldenStufe(S)<3 || !fensterOffen(S) || spielerVon(S,S.eigen).length<=BALANCE.kaderMin){ delete x.notverkauf; return; }
  const pids = notKandidaten(S).map(p=>p.id); if(!pids.length){ delete x.notverkauf; return; }
  if(!x.notverkauf) S.nachrichten.push({t:S.spieltag, text:`${VORSTAND.kasse}: „Einer muss gehen, die Bank ruft inzwischen privat bei mir an.“ Wähle, wen ihr verkauft, sonst entscheidet der Vorstand.`, typ:'vorstand'});
  x.notverkauf = {pids};
}
function notVerkaufen(S, pid){
  const x = vorstandVon(S), p = S.spieler.find(q=>q.id===pid), ich = vereinVon(S,S.eigen);
  if(!x.notverkauf || !x.notverkauf.pids.includes(pid) || !p || p.verein!==ich.id || amSpieltag(S)) return 'Das geht gerade nicht.';
  const preis = notPreis(p), ziel = S.vereine.filter(v=>!istMensch(S,v.id)).sort((a,b)=>b.konto-a.konto)[0], echo = fansAbgang(S, ich, p, ziel, BALANCE.kabine.abgang.fremd);
  ich.konto += preis; ziel.konto -= preis; S.buchungen.push({t:S.spieltag, text:`Notverkauf ${p.vorname} ${p.name} an ${ziel.kurz}`, betrag:preis, k:'Transfers'}); weiterverkauf(S, p, ich.id, preis);
  ich.elf = ich.elf.filter(id=>id!==pid); S.angebote = (S.angebote||[]).filter(a=>a.pid!==pid);
  Object.assign(p, {verein:ziel.id, vk:null, versprechen:null, gehalt:gehaltFuer(p.staerke), vertragBis:vertragEnde(S, computerJahre(p)), stamm:0, bank:0});
  delete x.notverkauf; termineAufraeumen(S);
  return `${p.vorname} ${p.name} wechselt für ${mioT(preis)} zu ${ziel.name}.${echo}`;
}
function notverkaufErzwingen(S){ // wer nicht wählt, bekommt die Entscheidung abgenommen
  const x = S.vorstand; if(!x || !x.notverkauf) return;
  if(schuldenStufe(S)<3 || !fensterOffen(S)){ delete x.notverkauf; return; }
  const pid = x.notverkauf.pids.find(id=>S.spieler.some(p=>p.id===id && p.verein===S.eigen)); if(!pid){ delete x.notverkauf; return; }
  S.nachrichten.push({t:S.spieltag, text:`Der Vorstand hat selbst verkauft. ${notVerkaufen(S, pid)}`, typ:'vorstand'});
}

// ----- Nach dem Ligaspiel des aktiven Managers, am Ende der Abrechnung -----
function vorstandTag(S, sp, buch){
  const x = vorstandVon(S), B = BALANCE.vorstand, v = vereinVon(S,S.eigen), t = sp.t, z = x.ziel || zielBei(S, 'normal'), sagen = text => S.nachrichten.push({t, text, typ:'vorstand'});
  if(x.entlassen) return;
  x.seit++; if(x.pause>0) x.pause--;
  const vorher = schuldenStufe(S);
  if(v.konto<-10000) buch('Überziehungszinsen', Math.round(v.konto*B.zins/100)*100, 'Kredit');
  x.minus = v.konto<0 ? x.minus+1 : 0;
  // Ergebnis gegen die Erwartung, dann zieht der Tabellenplatz das Vertrauen langsam dorthin, wo es hingehört
  const heim = sp.h===v.id, g = vereinVon(S, heim ? sp.g : sp.h), d = heimAus(sp, v.id), kraft = id => { const k = spielerVon(S,id).map(p=>p.staerke).sort((a,b)=>b-a).slice(0,14); return k.reduce((a,b)=>a+b,0)/Math.max(1,k.length); };
  const e = begrenzt(0.5 + (kraft(v.id)-kraft(g.id))*B.jeStaerke + (heim ? B.heim : -B.heim), 0.15, 0.85), derby = istDerby(v,g);
  const spiel = ((d>0 ? 1 : d<0 ? 0 : 0.4) - e)*B.spiel*(derby ? 1.5 : 1), platz = platzVon(tabelle(S), v.id), vor = z.platz-platz;
  // Wer sein Ziel erfüllt, verliert durch den Platz kein Vertrauen, auch nicht oberhalb des Sollwerts. Nach unten ziehen dann nur Schulden
  const stufe = schuldenStufe(S), roh = vor>=0 ? Math.max(B.zielGut + vor*3, x.vertrauen) : B.zielSchlecht + vor*4, soll = begrenzt(roh, 5, stufe ? B.schuldenDeckel[stufe] : Math.max(B.schuldenDeckel[0], x.vertrauen)), zug = t>=B.zugAb || stufe>1 ? (soll-x.vertrauen)*B.zug : 0, geld = -B.schulden[stufe];
  const alt = vertrauenLage(x.vertrauen), grund = Math.abs(geld)>Math.max(Math.abs(spiel),Math.abs(zug)) ? 'Minus auf dem Konto' : Math.abs(zug)>Math.abs(spiel) ? (stufe>1 ? 'Schulden' : vor>=0 && zug<0 ? 'Minus auf dem Konto' : zug>0 ? `Platz ${platz} passt zum Saisonziel` : `Platz ${platz}, Ziel ist Platz ${z.platz}`)
    : `${derby?'Derby: ':''}${d>0?'Sieg':d<0?'Niederlage':'Remis'} ${heim?'gegen':'bei'} ${g.kurz}`;
  vertrauenAendern(S, spiel+zug+geld, grund, t);
  const lage = vertrauenLage(x.vertrauen);
  if(lage!==alt && !x.ult && x.seit>1) sagen(lage[0]>alt[0]
    ? {80:'Der Präsident hat dir vor dem Stadion die Autotür aufgehalten. Es war das falsche Auto, aber die Geste zählt.', 60:'Der Vorstand steht hinter dir. Im Protokoll wurde das Fragezeichen gestrichen.', 40:'Der Vorstand hat deinen Tagesordnungspunkt von „Trainerfrage“ in „Sonstiges“ verschoben.', 20:'Der Präsident grüßt wieder. Knapp, aber er grüßt.'}[lage[0]]
    : {60:'Der Präsident grüßt nur noch, wenn du zuerst grüßt.', 40:'Im Vorstand heißt es, man sei „weiterhin im Austausch“. So hat er auch über den alten Busfahrer gesprochen.', 20:'Der Präsident spricht dir öffentlich das volle Vertrauen aus. Erfahrene Trainer wissen, was das heißt.', 0:'Im Vorstandszimmer brennt noch Licht. Dein Stuhl wackelt.'}[lage[0]]);
  if(stufe>vorher || stufe===1 && x.minus===1) sagen(['',
    `Das Konto ist im Minus. ${VORSTAND.kasse} hat den Heizungsregler in der Geschäftsstelle an sich genommen. Je Spieltag fallen Zinsen an.`,
    `Ausgabensperre: Der Vorstand genehmigt keine Verpflichtungen und keine Neubauten mehr, bis das Konto im Plus ist. Auch die Kekse sind gestrichen.`,
    `Die Schulden sind zu hoch. Sobald das Transferfenster offen ist, verlangt der Vorstand einen Verkauf.`][stufe]);
  if(t===WINTER && x.ziel) sagen(vor>=0 ? `Halbzeitgespräch mit dem Vorstand: Platz ${platz}, das Ziel ist auf Kurs. Es gab Schnittchen.` : `Halbzeitgespräch mit dem Vorstand: Platz ${platz} statt Platz ${z.platz}. Es gab Leitungswasser. Das Ziel lässt sich jetzt noch einmal verhandeln.`);
  ultimatumPruefen(S, t, d, sagen);
}
function ultimatumPruefen(S, t, d, sagen){
  const x = S.vorstand, B = BALANCE.vorstand, u = x.ult;
  if(u){
    if(u.art==='punkte') u.hat += d>0 ? 3 : d<0 ? 0 : 1;
    const ok = u.art==='geld' ? vereinVon(S,S.eigen).konto>=0 : u.hat>=u.punkte, aus = !ok && (t>=u.bis || u.art==='punkte' && u.hat+3*(u.bis-t)<u.punkte);
    if(ok){ delete x.ult; x.pause = B.ultPause; vertrauenAendern(S, B.ultDanach-x.vertrauen, 'Ultimatum erfüllt', t); sagen('Ultimatum erfüllt. Der Präsident sagt, er habe nie gezweifelt. Beirat Stelljes hustet.'); }
    else if(aus){ delete x.ult; entlassen(S, u.art==='geld' ? 'Das Konto ist nicht ins Plus gekommen.' : `Aus dem Ultimatum wurden nur ${u.hat} von ${u.punkte} Punkten.`, sagen); }
    return;
  }
  if(x.vertrauen>=B.ultUnter || x.pause>0 || x.seit<B.schonzeit || t>SPIELTAGE-B.ultSpiele) return;
  const geld = schuldenStufe(S)>=3, fenster = BALANCE.transferFenster.find(([,ende])=>ende>t);
  if(geld && !fenster) return; // ohne Transferfenster käme niemand aus den Schulden, dann zählt die Wertung am Saisonende
  x.ult = geld ? {art:'geld', bis:Math.max(t+B.ultGeld, fenster[0]+2)} : {art:'punkte', bis:t+B.ultSpiele, punkte:B.ultPunkte, hat:0};
  sagen(geld ? `Ultimatum: Bis zum ${x.ult.bis}. Spieltag muss das Konto im Plus sein, sonst trennt sich der Verein von dir.` : `Ultimatum: ${B.ultPunkte} Punkte aus den nächsten ${B.ultSpiele} Spielen, sonst trennt sich der Verein von dir. Der Präsident nennt es „ein offenes Gespräch“.`);
}
function vorstandPokal(S, sp, raus){ // nach jeder Pokalrunde für den aktiven Manager
  const B = BALANCE.vorstand, v = vereinVon(S,S.eigen), g = vereinVon(S, sp.h===v.id ? sp.g : sp.h);
  if(vorstandVon(S).entlassen) return;
  const R = planVon(S.pokal)[sp.pk]; if(!raus) vertrauenAendern(S, R.s===4 ? B.pokalsieg : B.pokalWeiter, R.s===4 ? 'Pokalsieg' : `Pokal: ${rundeKurz(R)} überstanden`);
  else if(klein(g)) vertrauenAendern(S, -B.blamage, `Pokal-Aus gegen ${g.kurz}`);
}

// ----- Entlassung und neuer Verein -----
function entlassen(S, grund, sagen){
  const x = S.vorstand, B = BALANCE.vorstand;
  if(x.sicher){ x.vertrauen = B.ultDanach; x.pause = B.ultPause; x.sperre = S.spieltag+B.sperreSpiele;
    sagen(`${grund} Der Vorstand findet niemanden, der den Job will, und behält dich. Verpflichtungen sind bis auf Weiteres gesperrt.`); return; }
  coachPlus(S, S.eigen, -BALANCE.coach.raus, 'Entlassung');
  const ich = vereinVon(S,S.eigen), frei = S.vereine.filter(v=>!istMensch(S,v.id)).sort((a,b)=>Math.abs(a.ansehen-ich.ansehen+B.abstieg)-Math.abs(b.ansehen-ich.ansehen+B.abstieg));
  x.entlassen = {grund, vids:jobWeit(S) ? jobKandidaten(S, ich.ansehen-B.abstieg, 3) : mischen(frei.slice(0,5)).slice(0,3).map(v=>v.id)};
  sagen(`${grund} Der Verein trennt sich von dir. Drei andere Klubs haben schon angerufen.`);
}
function vereinWechseln(S, vid){
  const x = S.vorstand;
  if(!x || !x.entlassen || amSpieltag(S) || S.nachspiel) return 'Das geht gerade nicht.';
  if(!x.entlassen.vids.includes(vid) || istMensch(S,vid)) return 'Dieser Verein hat keinen Platz mehr für dich.';
  return vereinAntreten(S, vid); // js/ligen.js
}
// Der aktive Manager gibt seinen Verein ab und führt den neuen, beide in der ausführlichen Liga. Kam er aus einer anderen, ist der alte schon schlank
function vereinUebernehmen(S, vid){
  const neu = vereinVon(S,vid), alt = vereinVon(S,S.eigen);
  spielerVon(S,alt.id).forEach(p=>{ p.vk = null; p.versprechen = null; });
  delete alt.jugend; alt.konto = Math.max(alt.konto, BALANCE.startkapitalMin); // der Computer beginnt mit geordneten Finanzen
  const bleibt = {historie:S.historie, notizen:S.notizen, privat:S.privat, akte:S.akte, nt:S.nt, coach:coachVon(S)}, daten = managerDaten(S, vid, S.stufe); delete daten.vhs;
  (S.markt||[]).forEach(e=>{ delete e.vh; });
  MANAGER_FELDER.forEach(k=>{ delete S[k]; }); Object.assign(S, daten);
  S.historie = bleibt.historie; if(bleibt.notizen) S.notizen = bleibt.notizen; if(bleibt.privat) S.privat = bleibt.privat; if(bleibt.akte) S.akte = bleibt.akte; if(bleibt.nt) S.nt = bleibt.nt; S.coach = bleibt.coach; trainerWeg(S, neu);
  S.manager[S.aktiv].verein = vid; neu.konto = Math.max(neu.konto, BALANCE.startkapitalMin); delete neu.jugend;
  aufstellen(S, neu, neu.stil.formation, true);
  S.manager.forEach((m,i)=>{ if(i!==S.aktiv && m.daten.angebote) m.daten.angebote = m.daten.angebote.filter(a=>a.vid!==vid); });
  sponsorAngebote(S); marktAuffrischen(S); kaderNachholen(S);
  S.vorstand = {vertrauen:BALANCE.vorstand.start, seit:0, log:[], minus:0};
  S.nachrichten.push({t:S.spieltag, text:`Willkommen bei ${neu.name}. Der Präsident heißt hier zufällig auch Oltmanns, ein Vetter.`, typ:'vorstand'});
  return `Du trainierst jetzt ${neu.name}.`;
}

// ----- Saisonende: Wertung vor dem Hochzählen der Saison, Folgen danach -----
// Rechnet nur, ändert nichts. Gilt nach dem letzten Spieltag
function vorstandUrteil(S){
  const x = vorstandVon(S), B = BALANCE.vorstand, z = x.ziel || zielBei(S,'normal'), mut = x.mut || 'normal', platz = platzVon(tabelle(S), S.eigen), f = B.gewicht[mut];
  const punkte = zielStand(S, z).map(([text,,ok,k])=>[text, ok, k==='platz' ? (ok ? B.ende.platz[0] : -Math.min(B.ende.max, B.ende.platz[1]+B.ende.jePlatz*(platz-z.platz))) : B.ende[k][ok ? 0 : 1]]);
  const summe = punkte.reduce((a,p)=>a+p[2],0)*f, erfuellt = punkte[0][1];
  return {saison:S.saison, platz, mut, punkte, summe:Math.round(summe), erfuellt, praemie:erfuellt ? zielPraemie(S, mut) : 0, abzug:vereinVon(S,S.eigen).konto<-B.abzugAb ? B.abzug : 0};
}
const urteilText = u => u.erfuellt ? (u.platz===1 ? 'Meister! Der Präsident weint, die Schatzmeisterin rechnet, beide sind glücklich.' : `Platz ${u.platz}, Ziel erreicht. Der Präsident sagt, er habe es von Anfang an gewusst.`)
  : `Platz ${u.platz}, Ziel verfehlt. Der Präsident hat seine Rede gekürzt, vor allem um den Dank.`;
function vorstandSaisonende(S){ // vor S.saison++
  notverkaufErzwingen(S);
  const x = vorstandVon(S), u = x.urteil = vorstandUrteil(S), roh = begrenzt(x.vertrauen+u.summe, 0, 100), B = BALANCE.vorstand;
  x.vertrauen = Math.round((B.start + (roh-B.start)*B.gedaechtnis)*10)/10; // über den Sommer verblasst manches
  delete x.ult; delete x.notverkauf; delete x.sperre; x.pause = 0;
  if(roh<B.endeUnter && x.seit>=B.schonzeit && !x.entlassen) x.raus = true;
  if(u.abzug){ if(!S.abzug || S.abzug.saison!==S.saison+1) S.abzug = {saison:S.saison+1, v:{}}; S.abzug.v[S.eigen] = u.abzug; }
}
function vorstandSaisonstart(S){ // in der neuen Saison, Buchungen sind schon geleert. Liefert die Sätze für den Bericht
  const x = S.vorstand, u = x && x.urteil; if(!u || u.saison!==S.saison-1) return [];
  const l = [urteilText(u), ...u.punkte.map(([text,ok])=>`${ok?'Geschafft':'Verfehlt'}: ${text}.`)];
  if(u.praemie){ vorstandBuchen(S, 'Prämie des Vorstands für das Saisonziel', u.praemie); l.push(`Prämie für die neue Saison: ${mioT(u.praemie)}.`); }
  if(u.abzug) l.push(`Wegen der Schulden zieht der Verband euch ${u.abzug} Punkte ab, ihr startet mit −${u.abzug}.`);
  if(x.raus){ delete x.raus; entlassen(S, 'Nach dieser Saison ist das Vertrauen aufgebraucht.', text=>{ l.push(text); }); }
  return l;
}
const abzugVon = (S, vid) => S.abzug && S.abzug.saison===S.saison && S.abzug.v[vid] || 0;
// Zum Wochenbeginn: Wer sich nicht äußert, bekommt den Vorschlag, und offene Notverkäufe erledigt der Vorstand
function vorstandWoche(S){
  notverkaufErzwingen(S);
  if(!zielOffen(S)) return;
  zielWaehlen(S, 'normal');
  S.nachrichten.push({t:S.spieltag, text:`Der Vorstand hat dein Schweigen als Zustimmung gewertet. Saisonziel: ${zielName(S, S.vorstand.ziel.platz)}.`, typ:'vorstand'});
}
