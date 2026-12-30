// ================= Vorverkauf und Heimspielbilanz (ohne Oberfläche, in Node ladbar) =================
// Nur für Vereine mit menschlichem Manager. Jeder Trainingstag verkauft einen Teil der Karten für die nächsten Heimspiele, zum Preis und zur Nachfrage dieses Tages.
// Was bis zum Anpfiff übrig ist, geht an die Tageskasse. Ändert sich unterwegs nichts, kommen genauso viele Zuschauer wie ohne Vorverkauf.
// sp.vv = {k: Anteil der Nachfrage, der schon da war, n: verkaufte Karten, w: gewünschte Karten, p: Summe der Kartenpreise, r: Zufall dieses Spiels, v: [[Tage bis zum Spiel, verkauft]], voll: Tage bis zum Spiel beim Ausverkauf}, alles ohne Dauerkarten.
// sp.hb = Bilanz nach dem Spiel, ersetzt sp.vv. Alles wird bei Bedarf angelegt, ohne neue Formatnummer. Stellschrauben: BALANCE.vorverkauf.
const spielDatum = sp => sp.t*6 + (istPokal(sp) ? 2 : 5); // laufender Tag, eine Woche hat sechs: Montag 0 bis Samstag 5
const heimArt = (S, v, sp) => gegnerArt(S, v, vereinVon(S, sp.h===v.id ? sp.g : sp.h));
const vvDauerkarten = (S, v, sp) => istPokal(sp) ? 0 : dauerkartenVon(S, v);
// Pokal, Relegation und Europa: sp.preis ist der Preis nur für dieses Spiel, sonst gilt der Zuschlag des Wettbewerbs (S.zuschlag.pokal, .cl, .el, .ec)
const wbWerte = sp => BALANCE.preise.wettbewerb[sp.w||'pokal'];
const wbUeblich = (S, v, sp) => preisArt(eintrittVon(S, v), feldVon(S, v.id, 'zuschlag'), sp.w||'pokal');
const vvEintritt = (S, v, sp) => istPokal(sp) ? sp.preis || wbUeblich(S, v, sp) : preisGegen(S, v, vereinVon(S, sp.g));
const vvFair = (S, v, sp) => istPokal(sp) ? fairerPreis(v)*(wbWerte(sp).duldung + wbWerte(sp).runde*rundeVon(S, sp).s) : fairGegen(S, v, vereinVon(S, sp.g));
// Faktor auf die Auslastung durch den Preis p
const wbAndrang = (S, v, sp, p) => Math.pow(fairerPreis(v)/p, wbWerte(sp).elastizitaet)*Math.min(1, Math.pow(vvFair(S, v, sp)/p, BALANCE.preise.wucher));
const vvAnteilVerein = sp => istPokal(sp) && !sp.w ? 0.5 : 1; // nur im nationalen Pokal bekommt der Gegner die Hälfte
// Mittlerer Preis der verkauften Karten, 0 ohne Verkauf
const vvPreis = sp => sp.vv && sp.vv.n+(sp.vv.a||0)>0 ? sp.vv.p/(sp.vv.n+(sp.vv.a||0)) : 0;
// Anteil der freien Nachfrage, der d Tage vor dem Spiel schon gekauft hat. Für Derbys und Spitzenspiele greifen die Leute früher zu
function vvAnteil(S, v, sp, d){
  const b = BALANCE.vorverkauf, [anteil, kurve] = b.verlauf[heimArt(S,v,sp)];
  return d>b.tage ? 0 : anteil*Math.pow(1-d/(b.tage+1), kurve);
}
// Alle, die kommen wollen, mit Dauerkarten und ohne Rücksicht auf die Plätze
const vvNachfrage = (S, v, sp, r) => stadionWille(v, istPokal(sp) ? pokalAuslastung(S, sp, r) : ligaAuslastung(S, sp, r), sp.t);
function heimspieleOffen(S, v){
  const jetzt = S.spieltag, offen = sp => sp.h===v.id && !sp.neutral && sp.th===null && sp.t>=jetzt;
  return bewerbe(S).flatMap(C=>C.spiele.filter(offen)).concat(S.spiele.filter(offen)).sort((a,b)=>spielDatum(a)-spielDatum(b));
}
const vvWartet = (S, v) => dauerkartenOffen(S, v); // Erst die Dauerkarten, dann die Einzelkarten
// Wird während des Verkaufs gebaut, gibt es weniger Plätze: überzählige Karten gehen zurück
function vvKuerzen(W, platz){ if(W.n>platz){ const f = Math.max(0,platz)/W.n; W.p *= f; W.n = Math.max(0,platz); } }
// Nach einem Trainingstag. tag: 0 Montag bis 4 Freitag, versäumte Tage werden nachgeholt. Liefert Spiele, die gerade ausverkauft sind
function vorverkaufTag(S, v, tag){
  const voll = []; if(!istMensch(S, v.id) || vvWartet(S, v)) return voll;
  heimspieleOffen(S, v).forEach(sp=>{
    const d = spielDatum(sp) - (S.spieltag*6+tag); if(d<1 || d>BALANCE.vorverkauf.tage) return;
    const W = sp.vv || (sp.vv = {k:0, n:0, w:0, p:0, r:Math.round(zufall(-0.05,0.05)*1000)/1000, v:[]}), dk = vvDauerkarten(S,v,sp), platz = platzAngebot(v)-dk;
    const k = Math.max(W.k, vvAnteil(S,v,sp,d)), will = Math.max(0, vvNachfrage(S,v,sp,W.r)-dk)*(k-W.k);
    vvKuerzen(W, platz);
    const x = begrenzt(Math.round(will), 0, Math.max(0, platz-W.n));
    W.k = k; W.w += will; W.n += x; W.p += x*vvEintritt(S,v,sp);
    if(!W.v.length || W.v[W.v.length-1][0]!==d) W.v.push([d, W.n]);
    if(W.n>=platz && !W.voll){ W.voll = d; voll.push(sp); }
  });
  return voll;
}
// Beim Abpfiff: der Rest kauft an der Tageskasse. Liefert [Zuschauer, Leute, die kommen wollten]
function vorverkaufEnde(S, v, sp, will, kap){
  const W = sp.vv, dk = vvDauerkarten(S,v,sp), platz = Math.max(0, kap-dk), rest = Math.max(0, will-dk)*(1-W.k);
  vvKuerzen(W, platz); W.w += rest;
  let z = Math.min(kap, dk+W.n+rest); if(z<kap) z = Math.max(dk+W.n, Math.round(z/10)*10); z = Math.max(z, dk);
  W.a = Math.max(0, z-dk-W.n); W.p += W.a*vvEintritt(S,v,sp);
  return [z, dk+W.w];
}
// Stand und Hochrechnung für die Anzeige, null solange nichts verkauft wird
function vorverkaufStand(S, v, sp){
  const W = sp.vv || (istPokal(sp) ? {k:0, n:0, w:0, p:0, r:0, v:[]} : null); if(!W || sp.th!==null) return null; // Pokalspiele zeigen die Erwartung schon vor dem Verkaufsstart, so lässt sich der Preis abwägen
  const dk = vvDauerkarten(S,v,sp), kap = platzAngebot(v), frei = Math.max(0, vvNachfrage(S,v,sp,W.r)-dk), wollen = dk+W.w+frei*(1-W.k), ziel = Math.round(Math.max(dk, Math.min(kap, dk+W.n+frei*(1-W.k)))/100)*100;
  const n = W.v.length, preis = vvEintritt(S,v,sp), fair = vvFair(S,v,sp), art = heimArt(S,v,sp), quote = ziel/kap, x = {dk, n:W.n, kap, ziel:Math.min(kap,ziel), wollen, quote, preis, fair, art, zuletzt:n ? W.v[n-1][1]-(n>1 ? W.v[n-2][1] : 0) : 0, voll:W.n>=kap-dk, rat:[]};
  const f = fansVon(S,v), grenze = Math.floor(fair*1.04);
  if(!x.voll){
    if(wollen>kap*1.03 && preis<grenze) x.rat.push(['preis', `Die Nachfrage ist größer als das Stadion. Bis ${grenze} € würden die Fans den Preis noch fair finden.`]);
    if(preis>fair*1.04) x.rat.push(['preis', `${preis} € sind den Fans zu viel, fair wären etwa ${Math.round(fair)} €. Das bremst den Verkauf und kostet Stimmung.`]);
    if(quote<0.9 && !istPokal(sp) && sp.t===S.spieltag && !aktionSperre(S,v,'familientag')) x.rat.push(['fans', 'Ein Familientag würde den Verkauf ankurbeln, je früher in der Woche, desto besser.']);
    if(quote<0.95 && f.stamm<40) x.rat.push(['fans', 'Das Stammpublikum ist schlecht gelaunt und bleibt lieber zu Hause.']);
    if(quote<0.8 && art==='keller' && preis>=fairerPreis(v)*0.9) x.rat.push(['preis', 'Gegen einen Abstiegskandidaten zieht vor allem ein niedriger Preis.']);
  }
  return x;
}

// ----- Bilanz nach dem Spiel -----
// Was nur wegen dieses Heimspiels in die Kasse kam. Schlüssel ist der Text der Buchung
const HEIMPOSTEN = {'Vermietung der Logen':'Logen', 'Gastronomie im Stadion':'Gastronomie', 'Fernsehzuschlag, Werbung und Vorplatz':'Werbung und Vorplatz', 'Verkauf Fanshop':'Fanshop'};
// buchungen: die Buchungen dieses Spiels, karten: Einnahmen aus Einzelkarten für den Verein
function heimBilanz(S, v, sp, buchungen, karten){
  const W = sp.vv, dk = vvDauerkarten(S,v,sp), kap = platzBeim(sp, v), posten = [['Einzelkarten', Math.round(karten)]];
  buchungen.forEach(b=>{ if(b.betrag>0 && HEIMPOSTEN[b.text]) posten.push([HEIMPOSTEN[b.text], b.betrag]); });
  posten.sort((a,c)=>c[1]-a[1]);
  const einzel = Math.max(0, sp.z-dk), h = {dk, vvk:W ? W.n : 0, kasse:W ? W.a||0 : einzel, kap, will:Math.round(W ? dk+W.w : sp.z), preis:Math.round((vvPreis(sp) || vvEintritt(S,v,sp))*10)/10, posten, kosten:Math.round(sp.z*spielKosten(v, sp))};
  if(W && W.voll) h.voll = W.voll;
  h.tipps = heimTipps(S, v, sp, h);
  sp.hb = h; delete sp.vv;
}
const heimUmsatz = h => h.posten.reduce((a,x)=>a+x[1],0);
// Vorschläge aus den Zahlen dieses Spiels: {k: wohin der Knopf führt, text, geld: geschätzter Unterschied je Heimspiel}. Die wichtigsten zuerst
function heimTipps(S, v, sp, h){
  const b = BALANCE.vorverkauf, pk = istPokal(sp), l = [], art = heimArt(S,v,sp), zahl = x => (Math.round(x/100)*100).toLocaleString('de-DE'), wer = pk ? sp.w==='rel' ? 'in der Relegation' : sp.w ? EURO[sp.w].im : 'im Pokal' : {derby:'in Derbys', top:'gegen Spitzenteams', normal:'gegen solche Gegner', keller:'gegen Abstiegskandidaten'}[art];
  const jeKopf = BALANCE.stadion.gastro[einrichtung(v,'gastro')] - spielKosten(v, sp), anteil = vvAnteilVerein(sp), ek = eintrittFaktor(v), zug = p => pk ? wbAndrang(S, v, sp, p) : preisAndrang(S, v, vereinVon(S, sp.g), p);
  const bei = p => Math.max(h.dk, Math.min(h.kap, h.will*zug(p)/zug(h.preis))), geld = p => (bei(p)-h.dk)*p*ek*anteil + bei(p)*jeKopf;
  // Eintritt: höchstens so viel, wie die Fans noch fair finden
  const fair = vvFair(S,v,sp), grenze = Math.floor(fair*1.04); let best = Math.round(h.preis);
  if(h.preis>fair*1.04+0.5){ const p = Math.round(fair), mehr = bei(p)-sp.z, d = geld(p)-geld(h.preis);
    l.push({k:'preis', geld:d, rang:(h.preis/fair-1)*b.preisRang, text:`${euroT(h.preis)} Eintritt waren den Fans zu viel. Bei ${p} € ${mehr>=100 ? `wären etwa ${zahl(mehr)} Leute mehr gekommen` : 'wäre die Stimmung besser'}${d<0 ? `, die Einnahmen wären aber um ${tsdT(Math.round(-d/1000)*1000)} niedriger` : ''}.`}); }
  else { for(let p=best+1; p<=grenze; p++) if(geld(p)>geld(best)) best = p;
    const d = geld(best)-geld(h.preis), weg = sp.z-bei(best);
    if(best>h.preis+0.5 && d>=b.tippAb) l.push({k:'preis', geld:d, text:`Bei ${best} € Eintritt ${wer} wäre ${weg<100 ? 'das Stadion genauso voll gewesen' : `mehr hereingekommen, obwohl etwa ${zahl(weg)} Leute weniger kämen`}. Die Fans finden das noch fair.`}); }
  const ohne = h.will-h.kap;
  if(ohne>h.kap*0.03){
    const zu = gesperrtePlaetze(v);
    if(zu) l.push({k:'', geld:0, rang:1, text:`Etwa ${zahl(ohne)} Leute bekamen keine Karte. Solange die Tribüne umgebaut wird, fehlen ${zahl(zu)} Plätze.`});
    else if(!pk && geplantePlaetze(v)+2000<=einzugsgebiet(v)) l.push({k:'ausbau', geld:Math.min(ohne,2000)*(h.preis*ek+jeKopf), text:`Etwa ${zahl(ohne)} Leute bekamen keine Karte. Mehr Plätze würden sich füllen.`});
  }
  // Fanshop: was fehlte, obwohl jemand danach gefragt hat
  const shop = v.fans && v.fans.shop && v.fans.shop.letzter;
  if(shop && shop.t===sp.t){ let fehlt = 0; const leer = [];
    for(const k in shop.zeilen){ if(!v.fans.shop.preis[k]) continue; const [n, gefragt] = shop.zeilen[k], x = gefragt-n; if(x>20){ fehlt += x*(v.fans.shop.preis[k]-artWert(k).einkauf); leer.push([x, artName(k)]); } }
    if(fehlt>=b.tippAb/2) l.push({k:'shop', geld:fehlt, text:`Im Fanshop war zu wenig Ware da: ${leer.sort((a,c)=>c[0]-a[0]).slice(0,3).map(([x,n])=>`${x.toLocaleString('de-DE')} × ${n}`).join(', ')} hätten noch Käufer gefunden.`}); }
  if(pk) return tippsWaehlen(l);
  const leerstand = h.kap-sp.z, F = BALANCE.fans, f = fansVon(S,v);
  if(leerstand>h.kap*0.05){
    if(f.stamm<45){ const mehr = Math.min(leerstand, h.will*(1/(1-(50-f.stamm)/50*F.andrangMinus)-1)); if(mehr>=100) l.push({k:'fans', geld:mehr*(h.preis*ek+jeKopf), text:`Das Stammpublikum ist schlecht gelaunt, deshalb blieben etwa ${zahl(mehr)} Plätze leer.`}); }
    if(!aktionHeute(S,v,'familientag')){ const mehr = Math.min(leerstand, h.will*b.familientag), d = mehr*(h.preis*ek+jeKopf)-F.aktion.familientag.kosten; if(d>=b.tippAb/2) l.push({k:'fans', a:'familientag', geld:d, text:`Ein Familientag zu Wochenbeginn hätte etwa ${zahl(mehr)} Zuschauer mehr gebracht, die Kosten sind schon abgezogen.`}); }
  }
  // Ausbau: nur, was sich in absehbarer Zeit rechnet
  if(!stadionVon(v).bau.some(x=>x.was)){ const o = ['gastro','logen','tafel'].map(was=>{ const a = einrichtungsAngebot(S,v,was); if(!a || a.umbau) return null; const e = bauVorschau(S,v,a).ertrag/(SPIELTAGE/2); return {a, e, n:a.kosten/e}; }).filter(x=>x && x.e>0 && x.n<=b.tippSpiele).sort((x,y)=>x.n-y.n)[0];
    if(o) l.push({k:'ausbau', a:o.a.was, geld:o.e, text:`${EINRICHTUNG[o.a.was].name} ausbauen (${EINRICHTUNG[o.a.was].stufen[o.a.stufe-1]}): kostet ${mioT(o.a.kosten)} und ist nach etwa ${Math.ceil(o.n)} Heimspielen bezahlt.`}); }
  // Dauerbrenner nicht nach jedem Spiel wiederholen
  const neulich = heimBilanzen(S, v).slice(0, b.tippPause).flatMap(x=>x.hb.tipps.map(t=>t.a));
  return tippsWaehlen(l.filter(x=>!x.a || !neulich.includes(x.a)));
}
const tippsWaehlen = l => l.sort((a,c)=>(c.rang||0)-(a.rang||0) || c.geld-a.geld).slice(0, BALANCE.vorverkauf.tipps).map(x=>({k:x.k, ...(x.a ? {a:x.a} : {}), text:x.text, geld:Math.round(x.geld/1000)*1000}));
// Heimspiele der Saison mit Bilanz, neueste zuerst
const heimBilanzen = (S, v) => bewerbe(S).flatMap(C=>C.spiele).concat(S.spiele).filter(sp=>sp.h===v.id && sp.hb).sort((a,b)=>spielDatum(b)-spielDatum(a));
