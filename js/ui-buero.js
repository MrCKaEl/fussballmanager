// ================= Büro: Aufgaben, nächstes Spiel, Meldungen, Überblick =================
// Feste Plätze: Entscheidungen in aufgaben(), Ereignisse als Meldung (nachrichtAn), neue Seiten als Reiter in BEREICHE (js/ui-aufbau.js).
// Art der Meldung → Symbol und Seite beim Antippen
const MELDUNG = {verletzt:['verletzt','medizin'], medizin:['verletzt','medizin'], krank:['verletzt','elf'], gesperrt:['wechsel','elf'], elf:['elf','elf'], markt:['markt','markt'], ausland:['markt','ausland'], gebot:['markt','verkaufen'],
  fans:['fans','fans'], shop:['fans','shop'], post:['post','fans'], gespraech:['leute','gespraeche'], kabine:['leute','kabine'], plus:['bericht','kader'], minus:['training','kader'], stab:['stab','training'],
  jugend:['jugend','jugend'], jugendgebot:['jugend','jugend'], abschied:['vertrag','kader'], pokal:['pokal','pokal'], stadion:['stadion','stadion'], planung:['plan','planung'], winter:['plan','winter'], vorstand:['vorstand','vorstand'], presse:['zeitung','presse'], vorfall:['blitz','presse'], notiz:['tasse'], titel:['schale','tabelle'], liga:['plan','tabelle'], job:['vorstand','vorstand'], trainer:['leute','statistik'], privat:['sofa','privat'], coach:['leute','trainerprofil'], national:['pokal','national'], amt:['trainer','nationaltrainer']};
const MELDUNG_AUFGABE = ['post','gebot','jugendgebot','presseruf']; // stehen im Büro schon als Aufgabe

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
  const alle = S.nachrichten.filter(n=>!MELDUNG_AUFGABE.includes(n.typ)).reverse(), neu = alle.filter(n=>meldungNeu(S,n)), alt = alle.filter(n=>!meldungNeu(S,n));
  const tage = [...new Set(alt.map(n=>n.t))].sort((a,b)=>b-a);
  return `<div class="karte b-post"><div class="mkopf"><h3>Neue Meldungen${neu.length?` <span class="mzahl">${neu.length}</span>`:''}</h3>${neu.length?'<button class="knopf" data-akt="gelesen">Gelesen</button>':''}</div>
    ${neu.length ? neu.map(n=>meldungZeile(n)).join('') : '<p class="leise">Nichts Neues.</p>'}
    ${alt.length ? `<details class="post-alt"><summary>Ältere Meldungen (${alt.length})</summary>${tage.map(t=>`<h4>${t>SPIELTAGE?'Nach dem letzten Spieltag':t>0?`${t}. Spieltag`:'Vor der Saison'}</h4>${alt.filter(n=>n.t===t).map(n=>meldungZeile(n,true)).join('')}`).join('')}</details>` : ''}</div>`;
}

// Offene Entscheidungen: [zeigen, Symbol, Text, Ziel]
function aufgaben(){
  const v = vereinVon(S,S.eigen), m = spielerMap(S), b = S.bericht, saison = S.spieltag<=SPIELTAGE || pokalDran(S), pr = elfPruefen(S,S.eigen);
  const vertr = spielerVon(S,S.eigen).filter(p=>laeuftAus(S,p)).length, gebote = (S.angebote||[]).length;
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
    [!planungOffen(S) && !S.sponsor && S.sponsorWahl, 'vertrag', 'Hauptsponsor wählen', 'data-nav="geld"'],
    [!planungOffen(S) && dauerkartenOffen(S,v), 'fans', 'Preis der Dauerkarten festlegen', 'data-nav="fans"'],
    [!jug.gewaehlt, 'jugend', 'Jugendetat festlegen', 'data-nav="jugend"'],
    wgAufgabe(),
    [lockt, 'jugend', lockt && `${esc(vereinVon(S,jug.angebot.vid).name)} lockt ${pname(lockt)} aus deiner Jugend`, 'data-nav="jugend"'],
    [probeOffen(jug), 'jugend', `${probeOffen(jug)===1?'Ein Talent wartet':probeOffen(jug)+' Talente warten'} auf deine Entscheidung`, 'data-nav="jugend"'],
    [alt18, 'jugend', `${alt18===1?'Ein Jugendspieler wird':alt18+' Jugendspieler werden'} zu alt: Profivertrag oder Abschied`, 'data-nav="jugend"'],
    [heimFall(), 'sofa', heimFall() && `Zu Hause: ${HEIMFALL[S.privat.fall.k].titel}`, 'data-nav="privat"'],
    [fanpostKarte(), 'post', 'Fanpost beantworten', 'data-fanpostauf="1"'],
    [gebote, 'markt', `${gebote===1?'Ein Gebot':gebote+' Gebote'} für deine Spieler`, 'data-nav="verkaufen"'],
    ...leihAufgaben(),
    [S.spieltag>=WINTER && vertr, 'vertrag', `${vertr===1?'Ein Vertrag läuft':vertr+' Verträge laufen'} zum Saisonende aus`, 'data-akt="vertraege"']].filter(x=>x[0]);
}
const titelZeile = tab => { const x = titelLage(S, S.eigen, S.spieltag, tab); return x && x.k>=BALANCE.titel.zeigen ? `<p class="titelzeile ${x.reicht || x.sicher ? 'gold' : ''}">${symbol('schale')}<span>${esc(titelSatz(S, x))}</span></p>` : ''; };
function spielTafel(tab, platz){
  if(S.spieltag>SPIELTAGE && !pokalDran(S)) return `<div class="tafel b-spiel"><h2>Saison beendet</h2><p class="zahl">Platz ${platz}</p><p>${tab[platz-1].pkt} Punkte. ${meisterVon(S.liga)}: ${vname(tab[0].id)}.${folgeText(platz)}</p>
    ${sommerKnoepfe()}</div>`;
  const sp = naechstesSpiel(), heim = sp.h===S.eigen, H = vereinVon(S,sp.h), G = vereinVon(S,sp.g), pr = elfPruefen(S,S.eigen), schiri = schiriVon(S,sp), ort = spielort(S,sp), geg = heim ? G : H;
  const gt = tab.findIndex(r=>r.id===(heim?sp.g:sp.h))+1;
  return `<div class="tafel b-spiel">${stadionbild(ort, istPokal(sp) && (sp.neutral || H.liga) ? 1 : Math.min(1, zuschauerSchaetzung(H)/H.plaetze*(istPokal(sp) ? 1 : titelAndrang(S, sp, tab))), monatVon(S.spieltag), sp)}<p class="leise mitte">${anlass()} · ${ortText(sp)}${geg.liga?` · Gegner ${esc(gegnerAus(geg))}`:S.spieltag>1?` · Gegner auf Platz ${gt}`:''}${istDerby(H,G)?' · <b class="U">Derby</b>':''}</p>${istPokal(sp) ? '' : titelZeile(tab)}
    <div class="paar"><div>${wp(sp.h,'gross-w')}<b>${vname(sp.h)}</b>${mensch(sp.h)}</div><div class="zahl vs">gegen</div><div>${wp(sp.g,'gross-w')}<b>${vname(sp.g)}</b>${mensch(sp.g)}</div></div>
    <p class="leise mitte">${pr.formation}, ${AUSRICHTUNG[taktikVon(vereinVon(S,S.eigen)).ausrichtung]} · Schiedsrichter ${esc(schiri.name)}, ${STRENGE[schiri.strenge]}</p>
    <div class="reihe" style="justify-content:center"><button class="knopf" data-nav="gegner">${stabVon(S).scout?'Scoutbericht':'Gegner'}</button><button class="knopf" data-nav="elf">Aufstellung</button><button class="knopf" data-nav="taktik">Taktik</button></div>${vorverkaufZeile()}${epZeile()}${praemieZeile()}
    ${spielKnoepfe()}</div>`;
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
  const tab = tabelle(S), platz = tab.findIndex(r=>r.id===S.eigen)+1, me = tab[platz-1], v = vereinVon(S,S.eigen), b = S.bericht, pult = aufgaben();
  return `<div class="band kopf">${wappen(v)}<div><h1>${esc(v.name)}</h1><p>${mehrere(S)?esc(managerName(S,S.aktiv))+' · ':''}Saison ${saisonText(S.saison)}${S.spieltag>SPIELTAGE && !pokalDran(S)?' · beendet':''}</p></div>${me.sp?`<div class="rang"><b>${platz}.</b>${me.pkt} Punkte</div>`:''}</div>
  ${feierBand()}${S.hinweis?`<div class="karte warn"><p style="margin-top:0">${esc(S.hinweis)}</p><div class="reihe"><button class="knopf voll" data-akt="hinweisElf">Zur Aufstellung</button><button class="knopf" data-akt="hinweisWeg">Verstanden</button></div></div>`:''}
  <div class="buero"><div>${spielTafel(tab, platz)}</div>
  <div>${pult.length?`<div class="pult b-pult"><h3>Zu erledigen</h3>${pult.map(([,s,t,ziel])=>`<button ${ziel}>${symbol(s)}<span>${t}</span><i class="pfeil"></i></button>`).join('')}</div>`:''}
    ${meldungenKarte()}${lageTeil(v)}</div></div>
  ${mitspielerKarte(tab)}
  ${S.historie.length?`<details class="karte" style="padding:4px 16px"><summary>Frühere Saisons</summary>${S.historie.map(h=>`<p>${saisonText(h.saison)}: ${h.liga ? LAND[h.liga].name+', ' : ''}Platz ${h.platz}, ${h.punkte} Punkte. ${h.platz===1 ? `<b class="U">Meister!</b> <button class="knopf" data-feier="${h.saison}|${h.meister}">Feier ansehen</button>` : `Meister ${vname(h.meister)}`}${h.pokal?`. Pokal: ${h.pokal}`:''}</p>`).join('')}</details>`:''}
  <div class="reihe">${b&&!b.neu?`<button class="knopf" data-nav="bericht">${esc(b.titel)}</button>`:''}</div>`;
}
