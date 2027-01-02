// ================= Oberfläche der Fanarbeit: Seite „Fans“ und Fanshop =================
let fanTab = 'fans', shopMenge = {};
const stk = x => x.toLocaleString('de-DE');
const launeFarbe = x => x<35 ? 'N' : x<48 ? 'U' : 'S';
const wirkungText = (w, k) => Object.entries(w).filter(([,x])=>x).map(([g,x])=>`${FANGRUPPE[g].replace('Die ','')} ${x*k>0?'+':'−'}${Math.abs(x*k).toLocaleString('de-DE',{maximumFractionDigits:1})}`).join(', ');

function fanpostKarte(){
  const v = vereinVon(S,S.eigen), f = fansVon(S,v), P = f.post && FANPOST[f.post.id];
  if(!P || amSpieltag(S)) return '';
  return `<div class="karte post"><p class="leise">Fanpost</p><h3 style="margin-top:0">${esc(P.titel)}</h3><p>${esc(P.text(S,v))}</p>
    <div class="liste">${P.opt.map((o,i)=>`<button class="knopf" data-fanpost="${i}" ${o.geld>v.konto?'disabled':''}>${esc(o.n)}</button>`).join('')}</div></div>`;
}
function dauerkartenKarte(){
  const v = vereinVon(S,S.eigen), f = fansVon(S,v);
  if(dauerkartenOffen(S,v)){
    const n = {guenstig:'Günstig', fair:'Üblich', teuer:'Teuer'}, rabatt = k => Math.round((1-BALANCE.fans.dauerkarte[k])*100), info = {guenstig:`${rabatt('guenstig')} % Nachlass, die Fans freuen sich`, fair:`${rabatt('fair')} % Nachlass`, teuer:`nur ${rabatt('teuer')} % Nachlass, die Fans murren`};
    return `<div class="karte"><h3 style="margin-top:0">Dauerkarten für die Saison ${saisonText(S.saison)}</h3><p>Lege den Preis vor dem ersten Spieltag fest. Die eine Hälfte des Geldes kommt sofort, die andere ${zumWinter()}. Dafür zahlen diese Zuschauer bei den Heimspielen keinen Eintritt mehr.</p>
      <div class="liste">${Object.keys(n).map(k=>{ const a = dauerkartenAngebot(S,v,k); return `<button class="zeile" data-dauerkarte="${k}" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${n[k]}: ${a.preis} €</b><br><span class="info">${info[k]}. Etwa ${stk(a.n)} Käufer</span></span><span class="st">${mio(a.summe)}<small>für die Saison</small></span></button>`; }).join('')}</div>
      <p class="leise">Ohne deine Entscheidung gilt beim ersten Anpfiff der übliche Preis. Grundlage ist dein durchschnittlicher Eintrittspreis von ${Math.round(preisMittel(S,v))} €.</p></div>`;
  }
  return `<div class="karte"><h3 style="margin-top:0">Eintritt und Dauerkarten</h3>
    <p>${f.dk.saison===S.saison ? `${stk(f.dk.n)} Dauerkarten zu ${f.dk.preis} € verkauft.${f.dk.rest?` Die zweite Rate von ${mio(f.dk.rest)} kommt nach dem ${WINTER}. Spieltag.`:''}` : 'Dauerkarten gibt es wieder vor der nächsten Saison.'}</p>
    <p>Einzelkarte: <b>${S.ticketpreis} €</b>, je nach Gegner mit Auf- oder Abschlag. Fair fänden die Fans etwa <b>${fairerPreis(v)} €</b>.${S.ticketpreis>fairerPreis(v)+1?' <span class="minus">Das kostet bei jedem Heimspiel Stimmung.</span>':''}</p>
    <button class="knopf" data-nav="geld">Eintrittspreise ändern</button></div>`;
}
function aktionenKarte(){
  const v = vereinVon(S,S.eigen), f = fansVon(S,v);
  if(S.spieltag>SPIELTAGE) return '';
  const lauf = f.aktion && f.aktion.t===fanZeit(S) ? f.aktion.id : null, sp = spielAm(S,v,S.spieltag);
  if(lauf) return `<div class="karte"><h3 style="margin-top:0">Aktion der Woche</h3><p><b>${FANAKTION[lauf].name}</b> läuft. ${FANAKTION[lauf].text}</p><p class="leise">Die nächste Aktion kannst du nach dem Spieltag planen.</p></div>`;
  const ids = Object.keys(FANAKTION).filter(id=>{ const o = FANAKTION[id].ort; return !o || (o==='heim')===(sp.h===v.id); });
  return `<div class="karte"><h3 style="margin-top:0">Aktion der Woche</h3><p class="leise">Eine Aktion je Spieltag, jetzt vor dem ${sp.h===v.id?'Heimspiel':'Auswärtsspiel'}. Wer dieselbe Aktion kurz darauf wiederholt, erreicht nur die Hälfte.</p>
    <div class="liste">${ids.map(id=>{ const B = BALANCE.fans.aktion[id], k = aktionMuede(S,v,id) ? 0.5 : 1, sperre = aktionSperre(S,v,id);
      return `<button class="zeile" data-fanaktion="${id}" ${sperre?'disabled':''} style="grid-template-columns:minmax(0,1fr) auto"><span><b>${FANAKTION[id].name}</b><br><span class="info">${FANAKTION[id].text}<br>${wirkungText(B.wirkung,k)}${k<1?' <span class="U">(halbe Wirkung)</span>':''}</span></span><span class="st" style="font-size:20px">${B.kosten?tsdT(B.kosten):'0 €'}</span></button>`; }).join('')}</div></div>`;
}
function stimmungKarte(){
  const v = vereinVon(S,S.eigen), f = fansVon(S,v), x = fanStimmung(f), lieb = lieblingVon(S,v);
  const zeile = g => `<p style="margin:8px 0 0">${FANGRUPPE[g]} <span class="leise">${FANGRUPPE_INFO[g]}</span><b style="float:right">${Math.round(f[g])}</b></p><div class="balken ${launeFarbe(f[g])}"><i style="width:${f[g]}%"></i></div>`;
  return `<div class="karte"><p class="leise">Stimmung der Fans</p><p class="zahl ${launeFarbe(x)}">${FANLAUNE(x)}</p>${Object.keys(FANGRUPPE).map(zeile).join('')}
    <p style="margin-top:12px">${stk(f.mitglieder)} Mitglieder · Heimvorteil durch die Kurve ${(h=>(h>=0?'+':'−')+Math.abs(h).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}))(BALANCE.fans.heimKurve*(f.kurve-50)*2)} %</p>
    ${lieb ? `<button class="zeile" data-sid="${lieb.id}" data-fanliebling="${lieb.id}" style="grid-template-columns:40px minmax(0,1fr) auto">${posTafel(lieb.pos)}<span><b>${esc(lieb.vorname)} ${esc(lieb.name)}</b><br><span class="info">Publikumsliebling · ${statText(lieb)}</span></span><span class="st">${sk(lieb.staerke)}</span></button><p class="leise">Ein Verkauf oder eine lange Zeit auf der Bank würde die Fans hart treffen.</p>`
      : '<p class="leise">Noch kein Publikumsliebling. Nach fünf Einsätzen mit guten Noten und Toren kann einer daraus werden.</p>'}</div>`;
}
function shopTeil(){
  const v = vereinVon(S,S.eigen), s = shopVon(S,v), st = shopStufe(S), l = s.letzter, bilanz = S.buchungen.filter(b=>b.k==='Fanartikel').reduce((a,b)=>a+b.betrag,0);
  let assi;
  if(st){
    const x = shopVorschlag(S,v), was = x.liste.filter(y=>y.menge || y.preis!==s.preis[y.k]);
    assi = `<div class="karte"><h3 style="margin-top:0">Vorschlag von ${STAB.fanartikel.namen[st-1]}</h3>
      ${was.length ? `<table>${was.map(y=>`<tr><td><b>${artName(y.k)}</b>${y.preis!==s.preis[y.k]?`<br><span class="leise">Preis von ${s.preis[y.k]} auf ${y.preis} €</span>`:''}</td><td class="r">${y.menge?`${stk(y.menge)} Stück<br><span class="leise">${euro(y.kosten)}</span>`:'<span class="leise">nichts bestellen</span>'}</td></tr>`).join('')}</table>` : '<p>Lager und Preise passen, im Moment ist nichts zu tun.</p>'}
      ${x.hinweise.length?`<p class="leise">${x.hinweise.join(' ')}</p>`:''}
      ${x.kosten>v.konto?'<p class="minus">Das Geld reicht nicht für alles. Bestellt wird der Reihe nach, was bezahlbar ist.</p>':''}
      <div class="reihe" style="margin-top:8px">${was.length?`<button class="knopf voll" data-fanakt="vorschlag" ${amSpieltag(S)?'disabled':''}>Übernehmen${x.kosten?` (${euro(x.kosten)})`:''}</button>`:''}<button class="knopf ${s.auto?'voll':''}" data-fanakt="auto">${s.auto?'✓ Kümmert sich jede Woche selbst':'Jede Woche selbst machen lassen'}</button></div></div>`;
  } else assi = `<div class="karte"><p style="margin-top:0">Ein Fanartikel-Assistent schlägt dir Bestellungen und Preise vor oder übernimmt den Fanshop ganz.</p><button class="knopf voll" data-nav="stab">Assistent einstellen</button></div>`;
  const karte = k => {
    const z = l && l.zeilen[k], reicht = z && z[1] ? Math.floor(s.lager[k]/z[1]) : null, m = shopMenge[k] || 250, r = mengenRabatt(m), stufen = [...new Set([...preisStufen(k), s.preis[k]])].sort((a,b)=>a-b);
    return `<div class="karte artikel"><div class="reihe" style="justify-content:space-between"><h3 style="margin:0">${artName(k)}</h3><span><b class="${s.lager[k]===0?'minus':''}">${stk(s.lager[k])}</b> <span class="leise">auf Lager</span></span></div>${neuheitStand(v,k)}
      <p class="leise" style="margin:4px 0 8px">${z ? `${l.wo || `${l.t}. Spieltag`}: ${stk(z[0])} verkauft${z[1]>z[0]?`, <span class="minus">${stk(z[1]-z[0])} gingen leer aus</span>`:''}.${reicht!==null&&s.lager[k]?` ${reicht<1?'Der Rest reicht nicht mehr für einen Spieltag wie diesen.':`Reicht bei gleicher Nachfrage noch für ${reicht===1?'einen Spieltag':reicht+' Spieltage'}.`}`:''}` : 'Noch keine Verkäufe.'} Einkauf ${artWert(k).einkauf.toLocaleString('de-DE')} €, üblicher Preis ${artWert(k).preis} €.</p>
      <div class="reihe"><select data-shoppreis="${k}" aria-label="Preis ${artName(k)}">${stufen.map(p=>`<option value="${p}" ${p===s.preis[k]?'selected':''}>Preis ${p} €</option>`).join('')}</select>
      <select data-shopmenge="${k}" aria-label="Menge ${artName(k)}">${BESTELLMENGEN.map(n=>`<option value="${n}" ${n===m?'selected':''}>${stk(n)} Stück</option>`).join('')}</select>
      <button class="knopf voll" data-shopkauf="${k}" ${amSpieltag(S) || m*einkaufspreis(S,k,m)>v.konto?'disabled':''}>Bestellen, ${euro(m*einkaufspreis(S,k,m))}</button></div>${r?`<p class="leise" style="margin:6px 0 0">Mengenrabatt ${Math.round(r*100)} %</p>`:''}${neuheitWeg(v,k)}</div>`; };
  return `<div class="raster"><div class="karte"><p class="leise">${l&&l.wo ? `Umsatz beim letzten Heimspiel, ${l.wo}` : 'Umsatz am letzten Spieltag'}</p><p class="zahl">${l?euro(l.umsatz):'–'}</p></div>
    <div class="karte"><p class="leise">Gewinn mit Fanartikeln in dieser Saison</p><p class="zahl ${bilanz<0?'minus':'plus'}">${mio(bilanz)}</p></div></div>
    ${!amSpieltag(S) && ideenFrist(S,v) ? entwicklungKarte(v,st)+assi : assi+entwicklungKarte(v,st)}<div class="raster">${[...Object.keys(artikelNeu(S,v)), ...Object.keys(ARTIKEL)].map(karte).join('')}</div>
    <p class="leise">Verkauft wird im Stadion bei allen Heimspielen, auch in Pokal und Europa, und das ganze Jahr im Netz. Familien kaufen am meisten, zufriedene Fans zahlen auch höhere Preise. Schals und Mützen laufen im Winter, Trikots zum Saisonstart und vor Weihnachten. Nach dem letzten Spieltag kommt das neue Trikot, alte gehen dann als Restposten weg. Entwickelte Artikel ziehen am Anfang am besten, nach einer guten halben Saison sind sie Auslaufmodelle. Das Lager kostet je Spieltag ${(BALANCE.fans.lagerkosten*100).toLocaleString('de-DE')} % des Warenwerts.</p>`;
}
function fansSeite(){
  const tabs = {fans:'Stimmung', shop:'Fanshop'}, zahl = x => x ? ' <b class="mzahl">1</b>' : '';
  return `<div class="reiter">${Object.keys(tabs).map(k=>`<button class="knopf ${fanTab===k?'voll':''}" data-fantab="${k}" style="flex:1 1 0">${tabs[k]}${k==='shop' ? zahl(!amSpieltag(S) && ideenFrist(S,vereinVon(S,S.eigen))) : zahl(fanpostKarte())}</button>`).join('')}</div>
  ${fanTab==='shop' ? shopTeil() : `${fanpostKarte()}${stimmungKarte()}${aktionenKarte()}${dauerkartenKarte()}`}`;
}
// Eigene Bedienung, damit ui.js schlank bleibt
document.addEventListener('click', e=>{
  const b = e.target.closest('button'); if(!b || !S) return;
  const d = b.dataset, v = vereinVon(S,S.eigen), fertig = r => { speichern(); renderHalten(); melde(r); };
  if(d.fantab){ fanTab = d.fantab; render(); return; }
  if(d.fanpost!==undefined){ fertig(fanpostAntwort(S, v, +d.fanpost)); return; }
  if(d.fanaktion){ fertig(fanAktion(S, v, d.fanaktion)); return; }
  if(d.dauerkarte){ fertig(dauerkartenVerkaufen(S, v, d.dauerkarte)); return; }
  if(d.fanliebling){ profilZeigen(d.fanliebling); return; }
  if(d.shopkauf){ fertig(shopBestellen(S, v, d.shopkauf, shopMenge[d.shopkauf]||250)); return; }
  if(d.fanakt==='shop'){ fanTab = 'shop'; zeige('fans'); return; }
  if(d.fanakt==='vorschlag'){ const r = shopVorschlagAnnehmen(S, v); fertig(r.summe ? `${stk(r.stueck)} Artikel für ${euro(r.summe)} bestellt.` : 'Preise übernommen.'); return; }
  if(d.fanakt==='auto'){ const s = shopVon(S,v); s.auto = !s.auto; fertig(s.auto ? 'Der Assistent bestellt ab der nächsten Trainingswoche selbst.' : 'Du führst den Fanshop wieder selbst.'); return; }
});
document.addEventListener('change', e=>{
  const d = e.target.dataset; if(!d || !S) return;
  if(d.shoppreis){ shopVon(S,vereinVon(S,S.eigen)).preis[d.shoppreis] = +e.target.value; speichern(); renderHalten(); return; }
  if(d.shopmenge){ shopMenge[d.shopmenge] = +e.target.value; renderHalten(); }
});
