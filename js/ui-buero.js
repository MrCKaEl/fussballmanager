// ================= Büro: Aufgaben, nächstes Spiel, Meldungen, Überblick =================
// Feste Plätze: Entscheidungen in aufgaben(), Ereignisse als Meldung (nachrichtAn), neue Seiten als Reiter in BEREICHE (js/ui-aufbau.js).
// Art der Meldung → Symbol und Seite beim Antippen
const MELDUNG = {verletzt:['verletzt','medizin'], medizin:['verletzt','medizin'], krank:['verletzt','elf'], gesperrt:['wechsel','elf'], elf:['elf','elf'], markt:['markt','markt'], ausland:['markt','ausland'], gebot:['markt','verkaufen'],
  fans:['fans','fans'], shop:['fans','shop'], shopidee:['fans','shop'], post:['post','fans'], gespraech:['leute','gespraeche'], kabine:['leute','kabine'], plus:['bericht','kader'], minus:['training','kader'], stab:['stab','training'],
  jugend:['jugend','jugend'], jugendgebot:['jugend','jugend'], abschied:['vertrag','kader'], pokal:['pokal','pokal'], stadion:['stadion','stadion'], planung:['plan','planung'], winter:['plan','winter'], vorstand:['vorstand','vorstand'], presse:['zeitung','presse'], vorfall:['blitz','presse'], notiz:['tasse'], titel:['schale','tabelle'], liga:['plan','tabelle'], job:['vorstand','vorstand'], trainer:['leute','statistik'], privat:['sofa','privat'], coach:['leute','trainerprofil'], national:['pokal','national'], amt:['trainer','nationaltrainer']};
const MELDUNG_AUFGABE = ['post','gebot','jugendgebot','presseruf','shopidee']; // stehen im Büro schon als Aufgabe

function meldungZeile(n, alt){
  if(losVerdeckt(n)) return losZeile(n);
  const [sym, ziel] = MELDUNG[n.typ] || ['bericht'], text = `${symbol(sym)}<span>${n.tag!==undefined?`<b>${WTAGE[n.tag]}</b> `:''}${n.typ==='notiz'?'<em class="rand">Am Rande:</em> ':''}${esc(n.text)}</span>`;
  return ziel ? `<button class="mzeile ${alt?'alt':''}" ${ziel==='shop'?'data-fanakt':'data-nav'}="${ziel}">${text}<i class="pfeil"></i></button>` : `<div class="mzeile ${alt?'alt':''}">${text}</div>`;
}
// Alle Meldungen eines Spieltags, für den Spielbericht
function nachrichtenKarte(t, pokal){ // pokal: nur die Meldungen zum Pokalspiel in der Woche vor diesem Spieltag
  const ns = S.nachrichten.filter(n=>n.t===t && !n.pk===!pokal);
  return ns.length ? `<div class="karte"><h3>Nachrichten ${pokal ? 'zum Spiel unter der Woche' : `vom ${t}. Spieltag`}</h3>${ns.map(n=>meldungZeile(n)).join('')}</div>` : '';
}
function meldungenKarte(){
  const alle = S.nachrichten.filter(n=>!MELDUNG_AUFGABE.includes(n.typ)).reverse(), neu = alle.filter(n=>meldungNeu(S,n)).sort((a,b)=>(a.typ==='notiz')-(b.typ==='notiz')), alt = alle.filter(n=>!meldungNeu(S,n));
  const tage = [...new Set(alt.map(n=>n.t))].sort((a,b)=>b-a);
  const kurz = neu.length>10 ? 8 : 10; buroNeu = neu;
  return `<div class="b-post">${neu.length ? `<div class="karte mneu"><div class="mkopf"><h3>${neu.length===1?'Neue Meldung':'Neue Meldungen'} <span class="mzahl">${neu.length}</span></h3><button class="knopf" data-akt="gelesen">Gelesen</button></div>
    ${neu.slice(0,kurz).map(n=>meldungZeile(n)).join('')}${neu.length>kurz ? `<details class="post-alt"><summary>${neu.length-kurz} weitere neue Meldungen</summary>${neu.slice(kurz).map(n=>meldungZeile(n)).join('')}</details>` : ''}</div>` : ''}
    ${neu.length && !alt.length ? '' : `<div class="karte malt">${neu.length ? '' : '<p class="leise">Keine neuen Meldungen.</p>'}${alt.length ? `<details class="post-alt"><summary>Ältere Meldungen (${alt.length})</summary>${tage.map(t=>`<h4>${t>SPIELTAGE?'Nach dem letzten Spieltag':t>0?`${t}. Spieltag`:'Vor der Saison'}</h4>${alt.filter(n=>n.t===t).map(n=>meldungZeile(n,true)).join('')}`).join('')}</details>` : ''}</div>`}</div>`;
}
// Was im Büro wirklich auf dem Bildschirm war, gilt als gesehen (n.da) und darf mit der nächsten Woche alt werden. Alles andere bleibt neu
let buroNeu = [], buroBlick = null;
function meldungenSehen(){
  if(buroBlick){ buroBlick.disconnect(); buroBlick = null; }
  const zeilen = document.querySelectorAll('.mneu .mzeile'), liste = buroNeu;
  if(!zeilen.length || !window.IntersectionObserver) return;
  const nr = new Map([...zeilen].map((z,i)=>[z, liste[i]]));
  buroBlick = new IntersectionObserver(l=>l.forEach(x=>{ if(x.isIntersecting && nr.get(x.target)) nr.get(x.target).da = 1; }), {threshold:0.6, rootMargin:'0px 0px -70px 0px'}); // unten liegt die Leiste
  zeilen.forEach(z=>buroBlick.observe(z));
}
// Frist einer Aufgabe: 0 = bis zur nächsten Trainingswoche, sonst so viele Ligaspiele
const fristSatz = n => S.spieltag>SPIELTAGE ? 'Nur noch bis zur neuen Saison' : n<=0 ? 'Nur noch bis zur nächsten Trainingswoche' : n===1 ? 'Nur noch bis zum nächsten Ligaspiel' : `Noch ${n} Spieltage Zeit`;
const aufgabeZeile = ([,s,t,ziel,frist]) => `<button ${ziel}>${symbol(s)}<span>${t}${frist===undefined ? '' : `<small class="frist ${frist<=1?'knapp':''}">${fristSatz(frist)}</small>`}</span><i class="pfeil"></i></button>`;
// Letzter Hinweis über dem Anpfiff: Was mit diesem Ligaspiel verfällt
function letzteChance(){
  const l = pokalDran(S) ? [] : aufgaben().filter(x=>x[4]<=1);
  return l.length ? `<div class="pult"><h3>Vor dem Anpfiff noch offen</h3>${l.map(aufgabeZeile).join('')}</div>` : '';
}
// Mit dieser Zahl an Spieltagen verfällt ein Gebot: nach zwei Spieltagen oder wenn das Fenster schließt
const gebotFrist = a => fensterAmTag(S.spieltag+1) ? Math.max(1, a.t+2-S.spieltag) : 1;
// Der Spieler, der in dieser Woche um ein Gespräch gebeten hat, solange er unzufrieden ist und keins bekommen hat
function redeWunsch(){
  const w = S.woche, p = w && w.will && w.t>=S.spieltag-1 && spielerMap(S)[w.will];
  return p && p.verein===S.eigen && p.moral<=-2 && !amSpieltag(S) && !(S.termine||[]).some(x=>x.pid===p.id && terminArt(x)==='einzel') ? p : null;
}

// Offene Entscheidungen: [zeigen, Symbol, Text, Ziel, Frist]. Was von selbst verfällt, braucht eine Frist (siehe fristSatz), die knappsten stehen oben
function aufgaben(){
  const v = vereinVon(S,S.eigen), m = spielerMap(S), b = S.bericht, saison = S.spieltag<=SPIELTAGE || pokalDran(S), pr = elfPruefen(S,S.eigen);
  const vertr = spielerVon(S,S.eigen).filter(p=>laeuftAus(S,p)).length, gebote = (S.angebote||[]).length;
  const fp = fansVon(S,v).post, ideen = amSpieltag(S) ? 0 : ideenFrist(S,v), will = redeWunsch(), start = S.spieltag===1 ? 1 : undefined;
  const fehlen = v.elf.map(id=>m[id]).filter(p=>p && fehltHeute(S,p));
  const termin = terminFaellig(S), jug = jugendHier(), lockt = jug.angebot && jug.spieler.find(p=>p.id===jug.angebot.pid), alt18 = jugendAbschluss(S,v).filter(p=>jugendUrteil(S,v,p)[0]>0).length;
  return [...vorstandAufgaben(), ...presseAufgaben(), ...nmAufgaben(),
    [saison && !pr.ok, 'elf', `Aufstellung unvollständig (${pr.anzahl} von 11${pr.torwart?'':', kein Torwart'}). Sonst spielt die beste Elf.`, 'data-nav="elf"'],
    [saison && fehlen.length, 'verletzt', `In deiner Elf ${fehlen.length===1?'fehlt':'fehlen'} ${fehlen.map(p=>`${pname(p)} (${sperreHeute(S,p) ? 'gesperrt':'verletzt'})`).join(', ')}. Sonst rückt der beste Ersatz nach.`, 'data-nav="elf"'],
    [saison && !amSpieltag(S) && medOffen(S).length, 'verletzt', `Reha festlegen: ${medOffen(S).map(pname).join(', ')}`, 'data-nav="medizin"'],
    [namenOffen(S), 'leute', 'Viele Spieler heißen gleich: Namen auffrischen?', 'data-nav="optionen"'],
    [termin, 'leute', termin && `Steht an: ${esc(terminName(S, termin))}`, 'data-nav="woche"'],
    [b && b.neu, 'bericht', b && esc(b.titel), 'data-nav="bericht"'],
    [planungOffen(S), 'plan', S.vorb && S.vorb.schritt ? 'Saisonplanung fortsetzen' : `Saison ${saisonText(S.saison)} planen: Preise, Sponsor, Trainingslager`, 'data-nav="planung"'],
    [sommerOffen(S), 'plan', S.sommer && S.sommer.saison===S.saison && S.sommer.schritt ? 'Sommerpause weiter planen' : 'Sommerpause planen: Abschlussfahrt, Urlaub, Kader', 'data-nav="sommer"'],
    [winterOffen(S), 'plan', S.winter && S.winter.schritt ? 'Winterpause weiter planen' : 'Winterpause planen: Urlaub, Trainingslager, Testspiele', 'data-nav="winter"'],
    [!planungOffen(S) && !S.sponsor && S.sponsorWahl, 'vertrag', 'Hauptsponsor wählen', 'data-nav="geld"', start],
    [!planungOffen(S) && dauerkartenOffen(S,v), 'fans', 'Preis der Dauerkarten festlegen', 'data-nav="fans"', start],
    [!jug.gewaehlt, 'jugend', 'Jugendetat festlegen', 'data-nav="jugend"'],
    wgAufgabe(),
    [lockt, 'jugend', lockt && `${esc(vereinVon(S,jug.angebot.vid).name)} lockt ${pname(lockt)} aus deiner Jugend`, 'data-nav="jugend"', lockt && jug.angebot.frist],
    [probeOffen(jug), 'jugend', `${probeOffen(jug)===1?'Ein Talent wartet':probeOffen(jug)+' Talente warten'} auf deine Entscheidung`, 'data-nav="jugend"', probeOffen(jug) ? Math.min(...jug.probe.map(x=>x.frist)) : undefined],
    [alt18, 'jugend', `${alt18===1?'Ein Jugendspieler wird':alt18+' Jugendspieler werden'} zu alt: Profivertrag oder Abschied`, 'data-nav="jugend"'],
    [heimFall(), 'sofa', heimFall() && `Zu Hause: ${HEIMFALL[S.privat.fall.k].titel}`, 'data-nav="privat"', 1],
    [fanpostKarte(), 'post', 'Fanpost beantworten', 'data-fanpostauf="1"', fp && fp.t+2-fanZeit(S)],
    [ideen, 'fans', 'Neue Ideen für den Fanshop: eine entwickeln lassen?', 'data-fanakt="shop"', ideen],
    [will, 'leute', will && `${pname(will)} möchte mit dir reden`, 'data-nav="gespraeche"'],
    [gebote, 'markt', `${gebote===1?'Ein Gebot':gebote+' Gebote'} für deine Spieler`, 'data-nav="verkaufen"', gebote ? Math.min(...S.angebote.map(gebotFrist)) : undefined],
    ...leihAufgaben(),
    [S.spieltag>=WINTER && vertr, 'vertrag', `${vertr===1?'Ein Vertrag läuft':vertr+' Verträge laufen'} zum Saisonende aus`, 'data-akt="vertraege"']].filter(x=>x[0]).map((x,i)=>[x,i]).sort(([a,i],[b,j])=>fristRang(a)-fristRang(b) || i-j).map(x=>x[0]);
}
const fristRang = x => x[4]===undefined ? 2 : x[4]<=1 ? 0 : 1;
const titelZeile = tab => { const x = titelLage(S, S.eigen, S.spieltag, tab); return x && x.k>=BALANCE.titel.zeigen ? `<p class="titelzeile ${x.reicht || x.sicher ? 'gold' : ''}">${symbol('schale')}<span>${esc(titelSatz(S, x))}</span></p>` : ''; };
function spielTafel(tab, platz){
  if(S.spieltag>SPIELTAGE && !pokalDran(S)) return `<div class="tafel b-spiel"><h2>Saison beendet</h2><p class="zahl">Platz ${platz}</p><p>${tab[platz-1].pkt} Punkte. ${meisterVon(S.liga)}: ${vname(tab[0].id)}.${folgeText(platz)}</p>
    ${sommerKnoepfe()}</div>`;
  const sp = naechstesSpiel(), heim = sp.h===S.eigen, H = vereinVon(S,sp.h), G = vereinVon(S,sp.g), pr = elfPruefen(S,S.eigen), schiri = schiriVon(S,sp), ort = spielort(S,sp), geg = heim ? G : H;
  const gt = tab.findIndex(r=>r.id===(heim?sp.g:sp.h))+1;
  return `<div class="tafel b-spiel">${stadionbild(ort, istPokal(sp) && (sp.neutral || H.liga) ? 1 : Math.min(1, zuschauerSchaetzung(H)/H.plaetze*(istPokal(sp) ? 1 : titelAndrang(S, sp, tab))), monatVon(S.spieltag), sp)}<p class="leise mitte">${anlass()} · ${ortText(sp)}${geg.liga?` · Gegner ${esc(gegnerAus(geg))}`:S.spieltag>1?` · Gegner auf Platz ${gt}`:''}${istDerby(H,G)?' · <b class="U">Derby</b>':''}</p>${istPokal(sp) ? '' : titelZeile(tab)}
    <div class="paar"><div>${wp(sp.h,'gross-w')}<b>${vname(sp.h)}</b>${mensch(sp.h)}</div><div class="zahl vs">gegen</div><div>${wp(sp.g,'gross-w')}<b>${vname(sp.g)}</b>${mensch(sp.g)}</div></div>
    <p class="leise mitte b-elf">${pr.formation}, ${AUSRICHTUNG[taktikVon(vereinVon(S,S.eigen)).ausrichtung]} · Schiedsrichter ${esc(schiri.name)}, ${STRENGE[schiri.strenge]}</p>
    <div class="gs-vor"><div class="gs-drei"><button class="knopf" data-nav="gegner">${stabVon(S).scout?'Scoutbericht':'Gegner'}</button><button class="knopf" data-nav="elf">Aufstellung</button><button class="knopf" data-nav="taktik">Taktik</button></div>${vorverkaufZeile()}<div class="gs-zwei">${epZeile()}${praemieZeile()}</div></div>
    <div class="gs-los">${spielKnoepfe()}</div></div>`;
}
// Vier Werte auf einen Blick, Einzelheiten stehen auf der Seite dahinter
function lageTeil(v){
  const elf = teamWerte(S,S.eigen).elf, fr = elf.length ? Math.round(elf.reduce((a,p)=>a+p.frische,0)/elf.length) : 0, laune = fanStimmung(fansVon(S,v));
  const sp = S.letzterSpieltag && S.spiele.find(s=>s.t===S.letzterSpieltag && (s.h===S.eigen || s.g===S.eigen));
  const wert = (ziel, titel, zahl, farbe) => `<button data-nav="${ziel}"><span class="leise">${titel}</span><span class="zahl ${farbe||''}">${zahl}</span></button>`;
  return `<div class="lage b-lage">
    ${sp ? wert('spieltag', `Zuletzt ${sp.h===S.eigen?'gegen':'bei'} ${esc(vereinVon(S, sp.h===S.eigen?sp.g:sp.h).kurz)}`, sp.h===S.eigen ? `${sp.th}:${sp.tg}` : `${sp.tg}:${sp.th}`, ausgang(sp)) : wert('tabelle', 'Kaderstärke', `Rang ${kaderRang(S)}`)}
    ${wert('geld', 'Kontostand', mio(v.konto), v.konto<0?'minus':'')}
    ${wert('elf', 'Frische der Elf', fr, fr<65?'N':fr<80?'U':'S')}
    ${wert('fans', 'Stimmung der Fans', FANLAUNE(laune), launeFarbe(laune))}</div>`;
}
function buero(){
  const tab = tabelle(S), platz = tab.findIndex(r=>r.id===S.eigen)+1, me = tab[platz-1], v = vereinVon(S,S.eigen), b = S.bericht, pult = aufgaben(), karte = meldungenKarte(), n = buroNeu.length;
  const post = `${n ? `<button class="mhin b-pult" data-akt="zuMeldungen"><b class="mzahl">${n}</b><span>${n===1?'neue Meldung':'neue Meldungen'} weiter unten</span><i class="pfeil"></i></button>` : ''}${karte}`; // mhin nur auf dem Handy, dort liegt das Spiel dazwischen
  return `<div class="band kopf">${wappen(v)}<div><h1>${esc(v.name)}</h1><p>${mehrere(S)?esc(managerName(S,S.aktiv))+' · ':''}Saison ${saisonText(S.saison)}${S.spieltag>SPIELTAGE && !pokalDran(S)?' · beendet':''}</p></div>${me.sp?`<div class="rang"><b>${platz}.</b>${me.pkt} Punkte</div>`:''}</div>
  ${feierBand()}${S.hinweis?`<div class="karte warn"><p style="margin-top:0">${esc(S.hinweis)}</p><div class="reihe"><button class="knopf voll" data-akt="hinweisElf">Zur Aufstellung</button><button class="knopf" data-akt="hinweisWeg">Verstanden</button></div></div>`:''}
  <div class="buero"><div>${spielTafel(tab, platz)}</div>
  <div>${pult.length?`<div class="pult b-pult"><h3>Zu erledigen</h3>${pult.map(aufgabeZeile).join('')}</div>`:''}${post}</div>${lageTeil(v)}</div>
  ${mitspielerKarte(tab)}
  ${S.historie.length?`<details class="karte" style="padding:4px 16px"><summary>Frühere Saisons</summary>${S.historie.map(h=>`<p>${saisonText(h.saison)}: ${h.liga ? LAND[h.liga].name+', ' : ''}Platz ${h.platz}, ${h.punkte} Punkte. ${h.platz===1 ? `<b class="U">Meister!</b> <button class="knopf" data-feier="${h.saison}|${h.meister}">Feier ansehen</button>` : `Meister ${vname(h.meister)}`}${h.pokal?`. Pokal: ${h.pokal}`:''}</p>`).join('')}</details>`:''}
  <div class="reihe">${b&&!b.neu?`<button class="knopf" data-nav="bericht">${esc(b.titel)}</button>`:''}</div>`;
}
