// ================= Klauseln und Prämien ohne Oberfläche: Ablösegespräche, Spielerverträge, Gegenangebot des alten Vereins =================
// p.kl = Klauseln im Vertrag eines Spielers mit dem Verein kl.v (nur Vereine mit menschlichem Manager, gelesen wird immer über klVon):
//   tor: € je Tor, beim Torwart je Spiel ohne Gegentor · einsatz: € je Pflichtspiel · auto: ab so vielen Pflichtspielen ein Jahr länger · stamm: Stammplatzgarantie
//   aus: feste Ablöse, zu der er gehen darf · erfolg: € für Platz 1 bis 3 · steig: Gehaltserhöhung je Saison (0.05 = 5 %)
//   dazu der Stand: ab (erste Saison), e0 (Einsätze zu Saisonbeginn), sg [mögliche, bestrittene Spiele], br (gebrochene Garantien), raus (darf im Sommer gehen)
// p.nz = {v: Käufer, an: Verkäufer, e0, einsatz, erfolg, rueck:{preis, bis}}: was nach einem Kauf noch fällig werden kann
// p.wv = {v: wer beim nächsten Verkauf zahlt, von: wer etwas bekommt, pct}: Weiterverkaufsbeteiligung
// Raten der Ablöse stehen neben den Handgeldern in S.handraten, dort mit an: Verein, der das Geld bekommt.
// Ein Eintrag gilt nur, solange der Spieler beim Verein v ist, deshalb muss ein Wechsel nichts aufräumen.
const KLAUSEL = ['tor','einsatz','erfolg','steig','auto','stamm','aus'];
const klVon = p => p.kl && p.kl.v===p.verein && !p.leihe ? p.kl : null;
const nzVon = p => p.nz && p.nz.v===(p.leihe ? p.leihe.von : p.verein) ? p.nz : null;
const klLeer = kl => !kl || !KLAUSEL.some(k=>kl[k]);
// Fester Zufall je Spieler, damit Vorlieben beim Nachfragen gleich bleiben. salz trennt die Fragen
function klZufall(p, salz){
  let h = Math.imul(+p.id.slice(1)+salz, 2654435761); h = Math.imul(h ^ (h>>>15), 2246822519); h ^= h>>>13;
  return (h>>>0)/4294967296;
}
const anteilText = x => `${(x*100).toLocaleString('de-DE',{maximumFractionDigits:0})} %`;

// ----- Spielervertrag: was eine Klausel dem Spieler wert ist, als Anteil an seinem Gehaltswunsch -----
const klRolle = (S, p) => leihRolle(S, p, vereinVon(S,S.eigen)) || 'Ergänzung';
const klSpiele = (S, p) => BALANCE.klausel.spiele[klRolle(S, p)]; // so viele Einsätze je Saison erwartet er
// Erwartete Tore je Saison, beim Torwart Spiele ohne Gegentor
function klTore(S, p){
  const n = klSpiele(S, p), b = BALANCE.klausel; if(p.pos==='TW') return n*b.zuNull;
  const ueblich = BALANCE.torGewicht[p.pos]*b.toreJeGewicht, sn = p.sn||[0,0,0];
  return n*(sn[0]>=8 ? (ueblich+sn[1]/sn[0])/2 : ueblich);
}
// Eine Klausel zählt für ihn deutlich mehr als für andere. Der Berater nennt sie zur Begrüßung
function klWunsch(p){
  const r = klZufall(p, 11);
  if(p.alter>=30) return r<0.6 ? 'auto' : 'stamm';
  if(p.charakter==='Ehrgeizig') return r<0.6 ? 'aus' : 'stamm';
  if(p.charakter==='Egoist' && (p.pos==='TW' || BALANCE.torGewicht[p.pos]>=2)) return r<0.7 ? 'tor' : 'stamm';
  return r<0.4 ? 'stamm' : r<0.6 ? 'einsatz' : r<0.8 ? 'steig' : 'aus';
}
const KLWUNSCH = {auto:'Wichtig wäre ihm eine automatische Verlängerung. Er hat gerade gebaut.', stamm:'Und er will spielen, am liebsten schriftlich.', aus:'Eine Ausstiegsklausel würde ihm die Unterschrift erleichtern. Nur für alle Fälle.',
  tor:'Über eine Torprämie redet er gern. Er redet überhaupt gern über seine Tore.', einsatz:'Mit einer Einsatzprämie kämen wir schneller zusammen.', steig:'Ein Gehalt, das jedes Jahr steigt, würde ihm gefallen.'};
const klWunschText = p => { const k = klWunsch(p); return k==='tor' && p.pos==='TW' ? 'Über eine Prämie für Spiele ohne Gegentor redet er gern.' : KLWUNSCH[k]; };
// Liefert [[Klausel, Wert]], G ist der Gehaltswunsch
function klWerte(S, p, kl, G, jahre){
  if(klLeer(kl)) return [];
  const b = BALANCE.klausel, w = b.wert, ich = vereinVon(S,S.eigen), l = {};
  if(kl.tor) l.tor = kl.tor*klTore(S, p)/G*w.praemie;
  if(kl.einsatz) l.einsatz = kl.einsatz*klSpiele(S, p)/G*w.praemie;
  if(kl.erfolg) l.erfolg = kl.erfolg*klErfolg(S, ich)/G*w.praemie;
  if(kl.steig) l.steig = kl.steig*(jahre-1)/2*w.steig;
  if(kl.auto) l.auto = (p.alter>=29 ? w.auto[0] : p.alter>=24 ? w.auto[1] : w.auto[2])*(kl.auto<=15 ? 1.3 : kl.auto<=20 ? 1 : 0.6);
  if(kl.stamm) l.stamm = (['Ehrgeizig','Egoist'].includes(p.charakter) ? w.stamm[0] : p.charakter==='Ruhig' ? w.stamm[2] : w.stamm[1]) + (klRolle(S, p)==='Stamm' ? 0 : w.stammBank);
  if(kl.aus){ const q = kl.aus/marktwert(p); l.aus = (q<=1.3 ? w.aus[0] : q<=1.6 ? w.aus[1] : w.aus[2])*(p.charakter==='Ehrgeizig' ? 1.3 : 1)*(p.alter>=30 ? 0.4 : 1); }
  const wunsch = klWunsch(p); if(l[wunsch]>0) l[wunsch] *= b.wunsch;
  return Object.entries(l);
}
const klSumme = (S, p, kl, G, jahre) => klWerte(S, p, kl, G, jahre).reduce((a,x)=>a+x[1], 0);
// Chance, dass der Verein die Saison unter den ersten drei beendet, wie andere sie einschätzen
const klErfolg = (S, v) => { const r = kaderRang(S, v.id); return BALANCE.klausel.erfolgChance[r<=3 ? 0 : r<=6 ? 1 : 2]; };
// Was die Prämien im Schnitt je Saison zusätzlich kosten
const klKosten = (S, p, kl) => klLeer(kl) ? 0 : (kl.tor||0)*klTore(S, p) + (kl.einsatz||0)*klSpiele(S, p) + (kl.erfolg||0)*klErfolg(S, vereinVon(S,S.eigen));
// Lesbar für Vertragsseite und Protokoll
function klListe(p, kl){
  const l = []; if(klLeer(kl)) return l;
  if(kl.tor) l.push(`${tsdT(kl.tor)} je ${p.pos==='TW' ? 'Spiel ohne Gegentor' : 'Tor'}`);
  if(kl.einsatz) l.push(`${tsdT(kl.einsatz)} je Einsatz`);
  if(kl.erfolg) l.push(`${tsdT(kl.erfolg)} für Platz 1 bis 3`);
  if(kl.steig) l.push(`Gehalt steigt jede Saison um ${anteilText(kl.steig)}`);
  if(kl.auto) l.push(`ein Jahr länger ab ${kl.auto} Einsätzen`);
  if(kl.stamm) l.push('Stammplatzgarantie');
  if(kl.aus) l.push(`Ausstiegsklausel ${mioT(kl.aus)}`);
  return l;
}
// Neuer Vertrag beim Verein vid, ab: erste Saison. Ohne Klauseln verschwinden die alten
function klAnlegen(p, kl, vid, ab, e0){
  delete p.kl; if(klLeer(kl)) return;
  p.kl = {v:vid, ab, e0:e0===undefined ? p.einsaetze : e0, sg:[0,0], br:0}; KLAUSEL.forEach(k=>{ if(kl[k]) p.kl[k] = kl[k]; });
}
const klSaison = S => S.saison+(S.spieltag>SPIELTAGE ? 1 : 0); // Saison, in der ein heute beginnender Vertrag zuerst zählt

// ----- Siegprämie, vor jedem Spiel wählbar. In der Liga für den Sieg, im Pokal fürs Weiterkommen (Hin- und Rückspiel gemeinsam), in der Ligaphase in Europa eine für alle Spiele bis zur nächsten Runde -----
// .pr = {Verein: Stufe 1 bis 3} und .pb = {Verein: zugesagter Betrag} liegen am Spiel, am Hinspiel oder für die Ligaphase am Wettbewerb. S.praemien = {g: gewohnte Stufe, saison} gehört dem Manager
const PRAEMIENSTUFE = ['keine','klein','ordentlich','üppig'];
const praemieGewohnt = (S, vid) => { const x = feldVon(S, vid, 'praemien'); return x && x.saison===S.saison ? x.g : 0; };
const praemieArt = sp => !istPokal(sp) ? 'sieg' : sp.liga ? 'liga' : sp.bein ? 'bein' : 'runde';
const praemieOrt = (S, sp) => { const a = praemieArt(sp); if(a==='liga') return bewerbVon(S, sp); return sp.bein===2 ? bewerbVon(S, sp).spiele.find(x=>x.pk===sp.pk-1 && x.h===sp.g && x.g===sp.h) || sp : sp; };
const praemieStufe = (S, sp, vid) => { const o = praemieOrt(S, sp); return o.pb && o.pb[vid] ? o.pr[vid] : 0; };
// Spiele, für die die Zusage gilt: [noch offen, schon gespielt]
function praemieSpiele(S, sp, vid){
  const a = praemieArt(sp); if(a==='bein') return sp.bein===2 ? [1,1] : [2,0]; if(a!=='liga') return [1,0];
  const C = bewerbVon(S, sp), n = planVon(C).filter(R=>R.liga).length, da = C.spiele.filter(x=>x.liga && x.th!==null && spieltMit(x, vid)).length; return [n-da, da];
}
// Was die Stufe jetzt kostet. Wer unterwegs erhöht, zahlt den Aufschlag nur für die restlichen Spiele
function praemieBetrag(S, sp, vid, stufe){
  const b = BALANCE.siegpraemie, [offen, da] = praemieSpiele(S, sp, vid), o = praemieOrt(S, sp), alt = praemieStufe(S, sp, vid), fest = (o.pb||{})[vid]||0;
  if(stufe && stufe===alt) return fest;
  const x = st => gehaltKader(S, vid)/SPIELTAGE*b.anteil[st]*(b.je[praemieArt(sp)]||1)*offen; return Math.round((da ? fest+x(stufe)-x(alt) : x(stufe))/1000)*1000;
}
function praemieSetzen(S, sp, vid, stufe){
  if(praemieSpiele(S, sp, vid)[1] && stufe<praemieStufe(S, sp, vid)) return; // versprochen ist versprochen
  const o = praemieOrt(S, sp), betrag = praemieBetrag(S, sp, vid, stufe); (o.pr = o.pr||{}); (o.pb = o.pb||{});
  if(stufe){ o.pr[vid] = stufe; o.pb[vid] = betrag; } else { delete o.pr[vid]; delete o.pb[vid]; }
}
const praemieWirkung = (S, vid, stufe) => { const b = BALANCE.siegpraemie; return Math.max(0, b.schub[stufe] - b.gewohnt*praemieGewohnt(S, vid)); };
const praemienSchub = (S, sp, vid) => istMensch(S, vid) ? 1 + praemieWirkung(S, vid, praemieStufe(S, sp, vid)) : 1;
function praemieZahlen(S, vid, o, dabei, wofuer, k){
  const stufe = (o.pr||{})[vid], betrag = (o.pb||{})[vid]; if(!stufe || !betrag) return; let n = 0;
  vereinVon(S, vid).konto -= betrag; feldVon(S, vid, 'buchungen').push({t:S.spieltag, text:`Siegprämie an die Mannschaft, ${wofuer}`, betrag:-betrag, k});
  spielerVon(S, vid).forEach(p=>{ if(dabei(p) && p.moral<3 && Math.random()<BALANCE.siegpraemie.moral[stufe]){ p.moral++; n++; } });
  const text = `Die Siegprämie von ${tsdT(betrag)} ist verdient und ausgezahlt (${wofuer}).${n ? ` Bei ${n===1?'einem Spieler':n+' Spielern'} steigt die Moral.` : ''}`;
  k==='Gehälter' ? nachrichtAn(S, vid, text, 'plus') : pokalNachricht(S, vid, text);
}
// Nach jedem Spiel. Die Ligaphase rechnet euroNach ab (js/europa.js)
function praemieSpiel(S, sp, vid, gespielt){
  if(!istMensch(S, vid)) return;
  const b = BALANCE.siegpraemie, a = praemieArt(sp), g = praemieGewohnt(S, vid)*(1-b.merkt) + praemieStufe(S, sp, vid)*b.merkt, da = new Set(gespielt), d = heimDiff(sp);
  const verdient = a==='sieg' ? (sp.h===vid ? d : -d)>0 : a!=='liga' && sp.bein!==1 && pokalSieger(sp)===vid;
  if(verdient) praemieZahlen(S, vid, praemieOrt(S, sp), p=>da.has(p.id), a==='sieg' ? `Sieg am ${sp.t}. Spieltag` : `${rundeKurz(rundeVon(S, sp))} ${rundeVon(S, sp).s===4 ? 'gewonnen' : 'überstanden'}`, a==='sieg' ? 'Gehälter' : istEuro(sp.w) ? 'Europa' : 'Pokal');
  mitManager(S, managerIdx(S, vid), ()=>{ S.praemien = {g:Math.round(g*100)/100, saison:S.saison}; });
}

// ----- Nach jedem Pflichtspiel: Prämien, Verlängerung, Stammplatz, Nachzahlungen. Läuft in spielEnde, auch für nicht aktive Manager -----
function klauselSpiel(S, sp, vid, gespielt){
  if(!istMensch(S, vid)) return;
  const v = vereinVon(S, vid), dabei = new Set(gespielt), buch = feldVon(S, vid, 'buchungen'), b = BALANCE.klausel, zuNull = (sp.h===vid ? sp.tg : sp.th)===0;
  const zahlen = (text, betrag, k) => { v.konto -= betrag; buch.push({t:S.spieltag, text, betrag:-betrag, k}); };
  let praemie = 0; const wofuer = [];
  spielerVon(S, vid).forEach(p=>{
    const nm = `${p.vorname} ${p.name}`, spielt = dabei.has(p.id), nz = nzVon(p), kl = klVon(p);
    if(nz && nz.einsatz && p.einsaetze-nz.e0>=b.nachSpiele){ const an = vereinVon(S, nz.an); zahlen(`Nachzahlung ${nm} an ${an.kurz}, ${b.nachSpiele} Einsätze`, nz.einsatz, 'Transfers'); an.konto += nz.einsatz;
      nachrichtAn(S, vid, `${nm} hat ${b.nachSpiele} Pflichtspiele für dich bestritten. ${an.name} bekommt die vereinbarten ${tsdT(nz.einsatz)}.`, 'markt'); delete nz.einsatz; }
    if(!kl) return;
    if(spielt){ const tore = p.pos==='TW' ? +zuNull : sp.tore.filter(x=>x[1]===p.id).length;
      praemie += (kl.einsatz||0) + (kl.tor||0)*tore; if(kl.tor && tore) wofuer.push(p.pos==='TW' ? `${p.name} zu null` : `${p.name} ${tore} ${tore===1?'Tor':'Tore'}`); }
    if(kl.auto && !kl.raus && p.einsaetze-kl.e0>=kl.auto && p.vertragBis===S.saison && !p.ende && !p.frei){ p.vertragBis++;
      nachrichtAn(S, vid, `${nm} kommt auf ${kl.auto} Einsätze. Sein Vertrag verlängert sich damit automatisch bis ${vertragJahr(p.vertragBis)}.`, 'gespraech'); }
    if(kl.stamm && !istPokal(sp) && (spielt || einsatzbereit(S, p))){ kl.sg[0]++; if(spielt) kl.sg[1]++; if(kl.sg[0]>=b.stammSpiele) stammPruefen(S, p, kl, nm); }
  });
  if(praemie) zahlen(`Spielerprämien${wofuer.length ? ` (${wofuer.join(', ')})` : ''}`, praemie, 'Gehälter');
}
// Alle fünf Ligaspiele, in denen er spielen konnte: Saß er zu oft draußen, ist die Garantie gebrochen
function stammPruefen(S, p, kl, nm){
  const b = BALANCE.klausel, n = kl.sg[1]; kl.sg = [0,0]; if(n>=b.stammMindest) return;
  kl.br++; p.moral = Math.max(-3, p.moral-b.stammMoral);
  if(kl.br<b.stammBrueche){ nachrichtAn(S, p.verein, `${nm} pocht auf seine Stammplatzgarantie: nur ${n} von ${b.stammSpiele} möglichen Spielen. Passiert das noch einmal, darf er im Sommer gehen (Moral ${MORAL[p.moral]}).`, 'gespraech'); return; }
  delete kl.stamm; if(p.vertragBis>S.saison){ kl.raus = 1; p.vertragBis = S.saison; }
  nachrichtAn(S, p.verein, `${nm} hat genug: Die Stammplatzgarantie ist zum zweiten Mal gebrochen. Sein Vertrag endet jetzt schon in diesem Sommer. Halten kannst du ihn nur mit einem neuen.`, 'gespraech');
}
// Nach dem letzten Spieltag, für den aktiven Manager
function klauselSaisonende(S, t){
  if(t!==SPIELTAGE || platzVon(tabelle(S), S.eigen)>3) return;
  const v = vereinVon(S,S.eigen); let summe = 0;
  spielerVon(S,S.eigen).forEach(p=>{ const kl = klVon(p), nz = nzVon(p); if(kl && kl.erfolg) summe += kl.erfolg;
    if(nz && nz.erfolg){ const an = vereinVon(S, nz.an); v.konto -= nz.erfolg; an.konto += nz.erfolg; S.buchungen.push({t, text:`Nachzahlung ${p.vorname} ${p.name} an ${an.kurz}, Platz 1 bis 3`, betrag:-nz.erfolg, k:'Transfers'}); delete nz.erfolg; } });
  if(summe){ v.konto -= summe; S.buchungen.push({t, text:'Erfolgsprämien der Spieler', betrag:-summe, k:'Gehälter'}); }
}
// In neueSaison, die Saison ist schon hochgezählt: neue Zählung, Gehaltserhöhungen
function klauselJahr(S){
  S.spieler.forEach(p=>{ const kl = p.kl; if(!kl) return; if(kl.v!==p.verein && !(p.leihe && p.leihe.von===kl.v)){ delete p.kl; return; }
    kl.e0 = p.einsaetze; kl.sg = [0,0]; kl.br = 0; if(kl.steig && S.saison>kl.ab && p.vertragBis>=S.saison) p.gehalt = Math.round(p.gehalt*(1+kl.steig)/5000)*5000; });
}

// ----- Abgänge, die ein Vertrag erlaubt -----
// Verkauf an einen Computerverein samt Beteiligung des früheren Vereins, für den aktiven Manager
function klAbgeben(S, p, ziel, preis, wort){
  const ich = vereinVon(S,S.eigen), nm = `${p.vorname} ${p.name}`, echo = fansAbgang(S, ich, p, ziel, wort==='Tausch' ? 1 : BALANCE.kabine.abgang.fremd);
  ich.konto += preis; ziel.konto -= preis; S.buchungen.push({t:S.spieltag, text:`${wort} ${nm} an ${ziel.kurz}`, betrag:preis, k:'Transfers'});
  weiterverkauf(S, p, ich.id, preis);
  ich.elf = ich.elf.filter(id=>id!==p.id); S.angebote = (S.angebote||[]).filter(a=>a.pid!==p.id);
  Object.assign(p, {verein:ziel.id, vk:null, versprechen:null, gehalt:gehaltFuer(p.staerke), vertragBis:Math.max(p.vertragBis, vertragEnde(S, computerJahre(p))), stamm:0, bank:0}); delete p.kl; delete p.nz;
  return echo;
}
// Ausstiegsklauseln: nach jedem Spieltag bei offenem Fenster
function ausstiegPruefen(S){
  if(!fensterOffen(S)) return; const b = BALANCE.klausel, ich = vereinVon(S,S.eigen);
  spielerVon(S,S.eigen).forEach(p=>{ const kl = klVon(p); if(!kl || !kl.aus || p.ende || p.frei || p.verl>4 || spielerVon(S,S.eigen).length<=BALANCE.kaderMin) return;
    const q = Math.min(1.5, marktwert(p)/kl.aus); if(Math.random() > b.ausChance*q*q*q*(p.moral>=2 ? 0.4 : p.moral<0 ? 1.6 : 1)) return;
    const l = S.vereine.filter(v=>!istMensch(S,v.id) && v.konto>=kl.aus && v.ansehen>=ich.ansehen-15 && spielerVon(S,v.id).length<26); if(!l.length) return;
    const ziel = wahl(l), preis = kl.aus, echo = klAbgeben(S, p, ziel, preis, 'Ausstiegsklausel');
    S.nachrichten.push({t:S.spieltag-1, text:`${ziel.name} zieht die Ausstiegsklausel: ${p.vorname} ${p.name} ist für ${mioT(preis)} weg. Verhandeln war nicht vorgesehen.${echo}`, typ:'markt'}); });
}
// Rückkaufrecht des früheren Vereins, im Sommer. Liefert die Zeilen für den Bericht
function rueckkaeufe(S){
  const text = [];
  spielerVon(S,S.eigen).forEach(p=>{ const nz = nzVon(p), r = nz && nz.rueck; if(!r || p.ende || p.leihe) return;
    const an = vereinVon(S, nz.an), preis = r.preis;
    if(r.bis<S.saison){ delete nz.rueck; return; }
    if(istMensch(S, an.id) || marktwert(p)<preis*1.2 || an.konto<preis*0.5 || Math.random()>BALANCE.klausel.rueckZieht) return;
    const echo = klAbgeben(S, p, an, preis, 'Rückkauf'); text.push(`${an.name} nutzt das Rückkaufrecht und holt ${p.vorname} ${p.name} für ${mioT(preis)} zurück.${echo}`); });
  return text;
}
// p wird von vid für erloes verkauft: Wer beteiligt ist, bekommt seinen Teil. Liefert den Betrag
const beteiligung = (p, vid) => p.wv && p.wv.v===vid ? p.wv : null;
function weiterverkauf(S, p, vid, erloes){
  const w = beteiligung(p, vid); delete p.wv; if(!w || !erloes) return 0;
  const betrag = Math.round(erloes*w.pct/10000)*10000, zahlt = vereinVon(S, vid), an = vereinVon(S, w.von), nm = `${p.vorname} ${p.name}`; if(!an || !betrag) return 0;
  zahlt.konto -= betrag; an.konto += betrag;
  const b1 = feldVon(S, vid, 'buchungen'), b2 = feldVon(S, an.id, 'buchungen');
  if(b1) b1.push({t:S.spieltag, text:`Beteiligung am Verkauf von ${nm} an ${an.kurz}`, betrag:-betrag, k:'Transfers'});
  if(b2){ b2.push({t:S.spieltag, text:`Beteiligung am Weiterverkauf von ${nm}`, betrag, k:'Transfers'}); nachrichtAn(S, an.id, `${zahlt.name} verkauft ${nm} für ${mioT(erloes)} weiter. Du bekommst ${anteilText(w.pct)}, also ${mioT(betrag)}. So macht Loslassen Spaß.`, 'markt'); }
  return betrag;
}
// Computervereine verkaufen untereinander weiter, wo ein Manager beteiligt ist: zu Beginn beider Fenster
function weiterMarkt(S){
  S.spieler.forEach(p=>{ const w = p.wv; if(!w || w.v!==p.verein || istMensch(S, p.verein) || !istMensch(S, w.von) || p.leihe || p.ende || p.frei || Math.random()>BALANCE.klausel.weiterMarkt) return;
    const alt = vereinVon(S, p.verein), ziel = freiZiel(S, p), preis = Math.round(marktwert(p)*zufall(0.9,1.25)/50000)*50000; if(!ziel || ziel.konto<preis*0.5) return;
    ziel.konto -= preis; alt.konto += preis; weiterverkauf(S, p, alt.id, preis); alt.elf = alt.elf.filter(id=>id!==p.id);
    const ersatz = neuerSpieler(S, p.pos, alt.niveau-5, ganz(18,20), alt.id); ersatz.vertragBis = S.saison+3; S.spieler.push(ersatz);
    S.markt = (S.markt||[]).filter(e=>e.id!==p.id); S.leihmarkt = (S.leihmarkt||[]).filter(e=>e.id!==p.id);
    Object.assign(p, {verein:ziel.id, vertragBis:Math.max(p.vertragBis, vertragEnde(S, computerJahre(p))), stamm:0, bank:0, vk:null}); });
}

// ----- Ablösegespräch: Gebot d = {abl, raten: 1 bis 3, weiter: Anteil, einsatz: €, erfolg: €, rueck: 0 oder 1, tausch: Spieler-ID} -----
// Jeder Verein denkt anders, der erste Satz im Gespräch verrät es
const VEREINSART = {bar:'Uns hilft vor allem Geld, das sofort da ist.', zukunft:'Wir glauben an den Jungen. An dem, was noch kommt, wären wir gern beteiligt.', erfolg:'Wir wissen, was er kann. Wenn er bei Ihnen einschlägt, wollen wir etwas davon haben.'};
function vereinsArt(S, p){
  const v = vereinVon(S, p.verein), r = klZufall(p, 23);
  return v.konto<1000000 ? 'bar' : p.alter<=24 && p.potenzial-p.staerke>=4 ? (r<0.65 ? 'zukunft' : r<0.85 ? 'bar' : 'erfolg') : r<0.45 ? 'erfolg' : 'bar';
}
const ersteRate = (abl, raten) => raten>1 ? Math.min(abl, Math.ceil(abl/raten/10000)*10000) : abl;
const ratenOffen = S => (S.handraten||[]).reduce((a,x)=>a+(x.an ? x.rest : 0), 0);
// Je mehr Raten schon offen sind, desto weniger traut man dir weitere zu
const ratenZins = (S, art) => BALANCE.klausel.zins[art==='bar' ? 1 : 0] + BALANCE.klausel.zinsSchulden*Math.min(1, ratenOffen(S)/Math.max(1, kreditRahmen(S)));
const rueckPreis = (p, abl) => Math.round(Math.max(abl, marktwert(p))*BALANCE.klausel.rueckPreis/50000)*50000;
// Eigene Spieler, die der Verkäufer nehmen würde und die auch hingehen: [{q, wert}]
function tauschbar(S, p){
  const alt = vereinVon(S, p.verein), ich = vereinVon(S,S.eigen); if(alt.ansehen<ich.ansehen-25) return [];
  return spielerVon(S,S.eigen).filter(q=>!q.leihe && !q.ende && !q.frei && !(q.verl>3) && q.vertragBis>S.saison-(S.spieltag<=BALANCE.transferFenster[0][1] ? 1 : 0))
    .map(q=>({q, rolle:leihRolle(S, q, alt)})).filter(x=>x.rolle==='Stamm' || x.rolle==='Rotation').map(({q,rolle})=>({q, wert:Math.round(marktwert(q)*BALANCE.klausel.tausch[rolle]/50000)*50000})).sort((a,b)=>b.wert-a.wert);
}
// Was das Gebot dem Verein heute wert ist: [[Teil, €]]
function vereinsWerte(S, p, d, art){
  const b = BALANCE.klausel, l = [['abl', d.abl]], altersStufe = p.alter<=21 ? 0 : p.alter<=24 ? 1 : p.alter<=27 ? 2 : p.alter<=30 ? 3 : 4;
  if(d.raten>1) l.push(['raten', -d.abl*ratenZins(S, art)*(d.raten-1)/2]);
  if(d.weiter) l.push(['weiter', marktwert(p)*d.weiter*b.weiterWert[altersStufe]*({zukunft:1.5, bar:0.6}[art]||1)]);
  if(d.einsatz) l.push(['einsatz', d.einsatz*b.nachChance[klRolle(S, p)]*({erfolg:1.2, bar:0.7}[art]||1)]);
  if(d.erfolg) l.push(['erfolg', d.erfolg*klErfolg(S, vereinVon(S,S.eigen))*({erfolg:1.2, bar:0.7}[art]||1)]);
  if(d.rueck) l.push(['rueck', d.abl*b.rueckWert[altersStufe]*(art==='zukunft' ? 1.5 : 1)]);
  if(d.tausch){ const t = tauschbar(S, p).find(x=>x.q.id===d.tausch); if(t) l.push(['tausch', t.wert]); }
  return l;
}
const vereinsWert = (S, p, d, art) => vereinsWerte(S, p, d, art).reduce((a,x)=>a+x[1], 0);
function gebotText(S, p, d){
  const l = [d.abl ? mioT(d.abl) : 'keine Ablöse'], q = d.tausch && S.spieler.find(x=>x.id===d.tausch);
  if(d.raten>1 && d.abl) l[0] += ` in ${d.raten} Jahresraten`;
  if(q) l.push(`dazu ${q.vorname} ${q.name}`); if(d.weiter) l.push(`${anteilText(d.weiter)} vom nächsten Verkauf`);
  if(d.einsatz) l.push(`${tsdT(d.einsatz)} nach ${BALANCE.klausel.nachSpiele} Einsätzen`); if(d.erfolg) l.push(`${tsdT(d.erfolg)} bei Platz 1 bis 3`); if(d.rueck) l.push(`Rückkaufrecht für ${mioT(rueckPreis(p, d.abl))}`);
  return l.join(', ');
}
// Womit das Gebot doch noch reicht. Leer, wenn keine einzelne Zugabe genügt
function vereinsTipp(S, p, d, v){
  const probe = [[{weiter:Math.min(0.3, (d.weiter||0)+0.1)}, x=>`${anteilText(x.weiter)} vom nächsten Verkauf`], [{einsatz:Math.max(d.einsatz||0, Math.round(v.ask*0.1/10000)*10000)}, x=>`${tsdT(x.einsatz)}, sobald er ${BALANCE.klausel.nachSpiele} Spiele gemacht hat,`], [{raten:1}, ()=>'die ganze Summe auf einmal']];
  if(v.art==='bar') probe.reverse();
  const t = probe.find(([x])=> Object.keys(x).some(k=>x[k]!==(d[k]||(k==='raten'?1:0))) && vereinsWert(S, p, {...d, ...x}, v.art)>=v.ask);
  return t ? ` Oder Sie geben uns ${t[1](t[0])} dazu, dann passt es auch so.`.replace('die ganze Summe auf einmal dazu', 'die ganze Summe auf einmal') : '';
}
// Kauf vollzogen: Raten, Nachzahlungen, Beteiligung und Tausch festhalten. Die erste Rate ist schon gezahlt
function dealAnlegen(S, p, alt, abl, d){
  delete p.nz; if(!d) return; const nm = `${p.vorname} ${p.name}`, erste = ersteRate(abl, d.raten);
  if(abl>erste) (S.handraten = S.handraten||[]).push({name:nm, rate:erste, rest:abl-erste, ab:klSaison(S)+1, an:alt.id});
  if(d.weiter) p.wv = {v:S.eigen, von:alt.id, pct:d.weiter};
  if(d.einsatz || d.erfolg || d.rueck){ p.nz = {v:S.eigen, an:alt.id, e0:p.einsaetze}; ['einsatz','erfolg'].forEach(k=>{ if(d[k]) p.nz[k] = d[k]; }); if(d.rueck) p.nz.rueck = {preis:rueckPreis(p, abl), bis:klSaison(S)+2}; }
  const q = d.tausch && S.spieler.find(x=>x.id===d.tausch);
  if(q && q.verein===S.eigen){ const echo = klAbgeben(S, q, alt, 0, 'Tausch'); S.buchungen.pop(); S.nachrichten.push({t:S.spieltag-1, text:`${q.vorname} ${q.name} geht im Tausch zu ${alt.name}.${echo}`, typ:'markt'}); }
}
const tauschGilt = (S, p, d) => !d || !d.tausch || tauschbar(S, p).some(x=>x.q.id===d.tausch);

// ----- Ausstiegsklauseln bei Computervereinen: Manche Spieler sind zu einer festen Summe zu haben, der Verein wird dann nicht gefragt -----
const fremdeKlausel = (S, p) => istMensch(S, p.verein) || p.leihe || p.ende || p.frei || klZufall(p, 37)>=BALANCE.klausel.fremd ? 0 : Math.round(marktwert(p)*(1.25+klZufall(p, 41)*0.6)/50000)*50000;
function klauselZiehen(S, pid){
  const p = S.spieler.find(x=>x.id===pid), preis = p && fremdeKlausel(S, p); if(!preis || amSpieltag(S)) return 'Das geht gerade nicht.';
  if(vorstandSperre(S)) return vorstandSperre(S);
  if(!wechselZeit(S, p)) return 'Wähle zuerst, wann er kommen soll.';
  if(nurAbloesefrei(S, p) || wechselFrei(S, p)) return 'Im Sommer kostet er keine Ablöse. Verhandle direkt mit seinem Berater.';
  if(spielerVon(S,S.eigen).length+(S.vorvertraege||[]).length>=BALANCE.kaderMax) return `Der Kader ist voll (${BALANCE.kaderMax} Spieler, vereinbarte Zugänge mitgezählt).`;
  if(preis>freiesGeld(S)) return `Die Klausel kostet ${mioT(preis)} auf einen Schlag, so viel freies Geld hast du nicht.`;
  let e = (S.markt||[]).find(x=>x.id===pid);
  if(!e){ const r = anfragen(S, pid); if(!r.ok) return r.text; e = S.markt.find(x=>x.id===pid); delete e.vh; }
  if(e.vh && e.vh.phase!=='verein') return e.vh.phase==='aus' ? 'Die Verhandlung über ihn ist gescheitert.' : '';
  const kurz = vereinVon(S,p.verein).kurz; if(!e.vh) e.vh = {phase:'verein', ask:e.preis, geduld:BALANCE.verhandlungen, konk:false, log:[]};
  e.vh.phase = 'spieler'; e.vh.abl = preis; delete e.vh.deal; e.vh.log.push(['i', `Du ziehst die Ausstiegsklausel über ${mioT(preis)}.`], ['v', `${kurz}: „Das steht leider so im Vertrag. Wer das unterschrieben hat, arbeitet nicht mehr hier.“`]);
  beraterStart(S, e, p); termineAufraeumen(S);
  return `Klausel gezogen. Jetzt fehlt die Einigung mit dem Berater, erst dann fließt das Geld.`;
}

// ----- Ablösefreie Wechsel: Der alte Verein legt nach, sobald ihr euch einig seid -----
// g.alt = {gehalt, hand, jahre}: sein Angebot. Liefert einen Text, wenn der Spieler jetzt mehr sehen will, sonst leer
function altvereinLegtNach(S, p, g, wert){
  const b = BALANCE.klausel.halten, alt = vereinVon(S, p.verein), eifer = halteEifer(p, spielerVon(S, p.verein)), weg = willWeg(S, p), runde = g.altRunden||0;
  if(runde>1 || Math.random()>=zwischen(b.chance, eifer)*(runde ? b.nochmal*eifer : 1)) return '';
  g.altRunden = runde+1;
  // Wert des Gegenangebots auf derselben Skala wie deins, dazu, wie sehr er an seinem Verein hängt
  const treue = begrenzt((0.5-interesse(S,p))*0.2 + p.moral*0.015 + (p.charakter==='Teamplayer' ? 0.03 : p.charakter==='Egoist' ? -0.03 : 0), -0.08, 0.1), soll = zufall(zwischen(b.von, eifer), zwischen(b.bis, eifer)) + treue - (weg ? zwischen(b.wegwill, eifer) : 0);
  const hand = Math.round(g.hand*zufall(0.75,1)/10000)*10000, gehalt = Math.max(p.gehalt, Math.round(g.gehalt*(soll-treue-(hand-g.hand)/g.gehalt*BALANCE.frei.handgeldZaehlt)/5000)*5000);
  g.alt = {gehalt, hand, jahre:laufzeitWunsch(p)};
  const bietet = `${tsdT(gehalt)} im Jahr, ${tsdT(hand)} Treueprämie und ${jahreText(g.alt.jahre)}`;
  g.log.push(['v', `${alt.kurz}: „Moment. So einfach geht das nicht. Wir bieten ihm ${bietet}.“`]);
  if(wert>=soll){ g.log.push(['b', '„Mein Mandant hat sich das angehört, höflich genickt und bleibt bei Ihrem Angebot.“']); return ''; }
  g.gehalt = Math.round(g.gehalt*Math.max(1.02, soll+0.02)/5000)*5000; g.geduld = Math.max(g.geduld, 2);
  g.log.push(['b', `„Sie hören es selbst. Er würde trotzdem lieber zu Ihnen, aber dafür brauche ich ${tsdT(g.gehalt)} im Jahr und ${tsdT(g.hand)} Handgeld. Oder Sie lassen sich bei den Klauseln etwas einfallen.“`]);
  return `${alt.name} will ihn halten und legt nach. Jetzt musst du überbieten.`;
}
