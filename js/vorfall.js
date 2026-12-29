// ================= Vorfälle: größere Zufallsereignisse mit Entscheidung und Folgen (ohne Oberfläche, in Node ladbar) =================
// Einige Male je Saison passiert in der Trainingswoche etwas, das die Woche anhält, bis entschieden ist. Kleinigkeiten gehören nach wochenTag oder in js/randnotiz.js.
// S.vorfall gehört dem Manager und wird bei Bedarf angelegt, ohne neue Formatnummer:
// {offen: {k, d, t} wartet auf eine Entscheidung, spaet: [{k, d, t}] Folgen, die nach dem Ligaspiel des Spieltags t kommen, letzte: {k: Zeit}, zuletzt: Zeit, akten: [{t, titel, wahl, text}] dieser Saison}
// Ein Vorfall: titel, da(K) Einzelheiten oder null, start(K,d) passiert sofort, text(K,d), wahl(K,d): [[Knopf, was daran hängt, Wirkung(K,d) => Text, gesperrt]], egal: das nimmt das Team, wenn niemand entscheidet,
// spaet(K,d): Folge nach einigen Spieltagen, angemeldet mit K.spaeter(Spieltage, d). Stellschrauben: BALANCE.vorfall. Beträge laufen über vorstandGeld, wachsen also mit dem Ansehen des Vereins.
const vorfallVon = S => S.vorfall || (S.vorfall = {offen:null, spaet:[], letzte:{}, akten:[]});
const vorfallOffen = S => { const o = S.vorfall && S.vorfall.offen; return o && VORFALL[o.k] ? o : null; };
function vorfallKontext(S, k){
  const v = vereinVon(S,S.eigen), nm = p => `${p.vorname} ${p.name}`;
  const K = {S, v, nm, f:fansVon(S,v), kader:spielerVon(S,v.id), p:id=>K.kader.find(p=>p.id===id), name:id=>{ const p = K.p(id) || S.spieler.find(p=>p.id===id); return p ? nm(p) : 'ein früherer Spieler'; },
    fit:()=>K.kader.filter(p=>!fehltHeute(S,p)), geld:x=>Math.max(25000, vorstandGeld(S, x)), arm:x=>v.konto<x,
    buch:(text, betrag)=>{ if(!betrag) return; v.konto += betrag; S.buchungen.push({t:S.spieltag, text, betrag, k:'Vorfälle'}); },
    fans:w=>fanGefuehl(K.f, w), laune:(ps, c)=>launeText(launeAendern(ps, c), c>0), vorstand:(d, grund)=>vertrauenAendern(S, d, grund),
    frische:(ps, n)=>ps.forEach(p=>{ p.frische = begrenzt(p.frische+n, 0, 100); }), stamm:(ps, n)=>ps.forEach(p=>{ p.stamm = begrenzt(p.stamm+n, 0, 10); }),
    spaeter:(n, d)=>vorfallVon(S).spaet.push({k, d:d||{}, t:S.spieltag+n}), presse:(m, h, u)=>presseMelden(S, m, h, u)};
  return K;
}
const minusPunkte = (S, vid, n) => { if(!S.abzug || S.abzug.saison!==S.saison) S.abzug = {saison:S.saison, v:{}}; S.abzug.v[vid] = (S.abzug.v[vid]||0)+n; };
// Neue Sponsorenangebote mitten in der Saison: f sagt, wie viel vom üblichen Angebot übrig ist
function sponsorWeg(S, f){ sponsorAngebote(S); S.sponsorWahl.forEach(o=>{ o.fix = tsdRund(o.fix*f); o.sieg = tsdRund(o.sieg*f); if(o.bonus) o.bonus = Math.round(o.bonus*f/10000)*10000; }); }

const VORFALL = {
  wildschweine:{titel:'Wildschweine im Strafraum', egal:1, da:K=>stadionVon(K.v) && K.v.stadion.rasen>=45 ? {} : null, start:K=>rasenAbnutzen(K.v, BALANCE.vorfall.wildschwein),
    text:K=>`Heute Nacht hat eine Rotte Wildschweine den Stadionrasen umgegraben. ${stabVon(K.S).greenkeeper ? STAB.greenkeeper.namen[stabVon(K.S).greenkeeper-1] : 'Der Platzwart'} steht im Mittelkreis und spricht nicht. Der Rasen ist ${RASENTEXT(K.v.stadion.rasen)}.`,
    wahl:K=>{ const neu = K.geld(180000), flick = K.geld(50000); return [
      [`Neuer Rollrasen, ${tsdT(neu)}`, 'Der Platz ist besser als vorher', K=>{ K.buch('Rollrasen nach Wildschweinbesuch', -neu); K.v.stadion.rasen = 95; return 'Der neue Rasen liegt, dazu ein Zaun. Der Zaun ist aus dem Baumarkt, die Wildschweine sind es nicht.'; }, K.arm(neu)],
      [`Flicken, ${tsdT(flick)}`, 'Der Platz wird brauchbar', K=>{ K.buch('Rasenausbesserung', -flick); K.v.stadion.rasen = Math.min(95, K.v.stadion.rasen+20); return 'Aus der Luft sieht der Platz jetzt aus wie ein Schachbrett. Es wird aber niemand fliegen.'; }],
      ['So lassen', 'Kostet nichts. Kurzpässe verspringen, Verletzungen drohen, die Kurve hat ein neues Motiv', K=>{ K.fans({kurve:4, familie:2}); return 'Die Kurve druckt T-Shirts: „Hier wühlt der Verein noch selbst“.'; }]]; }},
  sturm:{titel:'Der Sturm hat das Dach mitgenommen', egal:1, ab:10, da:K=>stadionVon(K.v) && !K.v.stadion.sperre && !K.v.stadion.bau.some(b=>b.trib) ? {} : null,
    text:K=>`Ein Teil des Tribünendachs liegt auf dem Parkplatz. Darunter: das Auto von Beirat Stelljes. Etwa ${tsd1(K.v.plaetze*BALANCE.vorfall.sturmPlaetze)} Plätze sind nicht mehr sicher.`,
    wahl:K=>{ const n = Math.round(K.v.plaetze*BALANCE.vorfall.sturmPlaetze/100)*100, sofort = K.geld(260000), helfer = K.geld(40000), zu = t => { K.v.stadion.sperre = {n, t}; }; return [
      [`Sofort reparieren, ${tsdT(sofort)}`, 'Alle Plätze bleiben offen', K=>{ K.buch('Reparatur des Tribünendachs', -sofort); return 'Die Dachdecker arbeiten auch nachts. Die Anwohner wissen das inzwischen.'; }, K.arm(sofort)],
      ['Auf die Versicherung warten', `${tsd1(n)} Plätze bleiben für vier Spieltage gesperrt`, K=>{ zu(4); return 'Die Versicherung schickt einen Gutachter. Er stellt fest, dass das Dach fehlt.'; }],
      [`Fans packen mit an, ${tsdT(helfer)}`, 'Meistens gelingt es, und die Kurve erzählt noch lange davon. Sonst bleiben die Plätze drei Spieltage zu', K=>{ K.buch('Material für das Tribünendach', -helfer);
        if(Math.random()<0.7){ K.fans({kurve:7, stamm:5}); K.presse('b', 'Fans retten das Dach', 'Zweihundert Helfer, vier Leitern, ein Topf Suppe.'); return 'Zweihundert Leute kommen, sechs davon können es. Nach zwei Tagen ist das Dach dicht.'; }
        K.fans({kurve:4, stamm:2}); zu(3); return 'Das Dach hält bis zum Mittag. Schön war es trotzdem, sagt die Kurve. Die Plätze bleiben drei Spieltage gesperrt.'; }, K.arm(helfer)]]; }},
  magen:{titel:'Magen-Darm in der Kabine', egal:2, da:K=>{ const l = K.fit(); return l.length>=18 ? {pids:mischen(l).slice(0,5).map(p=>p.id)} : null; },
    text:(K,d)=>`Fünf Mann hat es erwischt: ${d.pids.map(K.name).join(', ')}. Vor der Toilette liegt eine Warteliste aus. Verdächtigt wird der Kartoffelsalat.`,
    wahl:(K,d)=>{ const l = d.pids.map(K.p).filter(Boolean), raus = ps => ps.forEach(p=>{ if(!(p.verl>0)){ verletzen(K.S, p, 1); p.vl.a = 'Magen-Darm-Infekt'; } }); return [
      ['Alle fünf nach Hause schicken', 'Sie fehlen im nächsten Spiel, dafür steckt sich niemand an', ()=>{ raus(l); return 'Zeugwart Pahl desinfiziert die Kabine. Und die Türklinken. Und den Co-Trainer.'; }],
      ['Alle bleiben, Zähne zusammenbeißen', 'Alle können spielen, sind aber schlapp. Der Rest kann sich anstecken', K=>{ K.frische(l, -20); if(Math.random()>=0.5) return 'Sie trinken Kamillentee und sehen auch so aus. Angesteckt hat sich niemand.';
        const neu = mischen(K.fit().filter(p=>!l.includes(p))).slice(0,4); K.frische(neu, -20); return `Es hat die Runde gemacht. Jetzt sind auch ${neu.map(K.nm).join(', ')} blass.`; }],
      ['Nur die zwei schlimmsten Fälle fehlen', 'Der Mittelweg: zwei fehlen, drei sind etwas müde', K=>{ raus(l.slice(0,2)); K.frische(l.slice(2), -12); return `${l.slice(0,2).map(K.nm).join(' und ')} liegen im Bett, die anderen auf der Massagebank.`; }]]; }},
  maezen:{titel:'Der Wurstkönig', egal:2, da:()=>({}), text:()=>'Fleischwarenfabrikant Hubertus Knack sitzt in deinem Büro. Er möchte dem Verein Geld schenken. Er möchte dafür fast nichts. Er sagt sehr oft „fast“.',
    wahl:K=>{ const viel = K.geld(900000), wenig = K.geld(450000); return [
      [`Annehmen, ${tsdT(viel)}`, 'Viel Geld sofort. Die Kurve kocht, und Knack wird sich wieder melden', K=>{ K.buch('Zuwendung von Hubertus Knack', viel); K.fans({kurve:-10, stamm:-5}); K.vorstand(4, 'Geldgeber gewonnen'); K.spaeter(ganz(3,5)); K.presse('g', 'Jetzt geht es um die Wurst', 'Fabrikant Knack steigt ein. Die Kurve wird vegetarisch.'); return 'Das Geld ist da. Am nächsten Tag kommt ein Gemälde für den Kabinengang. Es zeigt ihn.'; }],
      ['Nur ohne Bedingungen', `Kann ${tsdT(wenig)} bringen. Kann ihn auch vertreiben`, K=>{ if(Math.random()<0.5){ K.buch('Spende von Hubertus Knack', wenig); K.vorstand(3, 'Spende ohne Bedingungen'); return 'Er lacht, er schluckt, er unterschreibt. Zum Abschied lässt er eine Mettwurst da.'; } K.vorstand(-3, 'Geldgeber vergrault'); return 'Er steht auf und fährt zur Konkurrenz. Die hängt jetzt sein Gemälde auf.'; }],
      ['Danke, nein', 'Die Fans sind stolz, der Vorstand rechnet nach', K=>{ K.fans({kurve:6, stamm:4}); K.vorstand(-4, 'Geldgeber abgelehnt'); return 'Schatzmeisterin Kassebaum hat sich hingelegt. Die Kurve singt dafür ein Lied, in dem sich „Wurst“ auf „Durst“ reimt.'; }]]; },
    spaet:K=>{ if(Math.random()<0.5){ K.fans({kurve:-3}); return `Hubertus Knack möchte, dass sein Neffe mittrainiert. Der Neffe ist 41. ${K.laune(K.kader, -0.15)}`; } K.fans({stamm:4, familie:3}); return 'Hubertus Knack hat beim Heimspiel an jeden im Stadion eine Bockwurst verteilt. Selbst die Kurve hat zugegriffen, aus Protest mit viel Senf.'; }},
  formfehler:{titel:'Frau Behrens findet ein Formular', egal:0, da:K=>{ const l = K.fit().filter(p=>!p.leihe && p.bank===0 && p.sn && p.sn[0]>=3); return l.length ? {pid:wahl(l).id} : null; },
    text:(K,d)=>`Es liegt seit August hinter der Kaffeemaschine: die Spielerlaubnis für ${K.name(d.pid)}. Nicht abgeschickt. Er hat seitdem ${K.p(d.pid) ? K.p(d.pid).sn[0] : 'mehrere'} Mal gespielt.`,
    wahl:(K,d)=>{ const strafe = K.geld(90000), anwalt = K.geld(45000), p = K.p(d.pid), sperren = () => { if(p) sperreDazu(p, sperrJetzt(K.S, p.verein), 1); }; return [
      [`Selbst anzeigen, etwa ${tsdT(strafe)}`, 'Strafe zahlen, er fehlt ein Spiel, danach ist Ruhe', K=>{ K.buch('Verbandsstrafe wegen Formfehler', -strafe); sperren(); K.vorstand(2, 'Formfehler offengelegt'); return 'Der Verband lobt die Ehrlichkeit und schickt die Rechnung.'; }],
      ['Zurück hinter die Kaffeemaschine', `Vielleicht merkt es niemand. Sonst gibt es ${BALANCE.vorfall.abzug} Punkte Abzug`, K=>{ K.spaeter(ganz(3,5), {pid:d.pid}); return 'Frau Behrens hat nichts gesehen. Sie sagt es dreimal, jedes Mal etwas lauter.'; }],
      [`Einen Anwalt fragen, ${tsdT(anwalt)}`, 'Er findet oft eine Lücke. Wenn nicht, kommt die Strafe obendrauf', K=>{ K.buch('Anwalt für Sportrecht', -anwalt); if(Math.random()<0.6) return 'Der Anwalt findet eine Frist, die der Verband selbst versäumt hat. Beide Seiten einigen sich auf Schweigen.'; K.buch('Verbandsstrafe wegen Formfehler', -strafe); sperren(); return 'Der Anwalt sagt, es sei ein sehr interessanter Fall. Leider auch ein klarer. Strafe und ein Spiel Sperre.'; }]]; },
    spaet:(K,d)=>{ if(Math.random()>=BALANCE.vorfall.entdeckt) return 'Die Frist für das verlegte Formular ist abgelaufen. Frau Behrens hat es feierlich geschreddert.'; minusPunkte(K.S, K.v.id, BALANCE.vorfall.abzug); K.vorstand(-8, 'Formfehler verschwiegen'); K.presse('g', 'Formular-Skandal!', `Ausgerechnet die Kaffeemaschine war Zeuge. ${BALANCE.vorfall.abzug} Punkte weg.`);
      return `Der Verband hat nachgezählt: ${K.name(d.pid)} hatte keine Spielerlaubnis. ${BALANCE.vorfall.abzug} Punkte Abzug. Die Kaffeemaschine war ein schlechtes Versteck.`; }},
  steuer:{titel:'Post vom Finanzamt', egal:2, da:()=>({}), text:K=>`Das Finanzamt hält die Trainingslager der letzten Jahre für Urlaub. Es hat Fotos. Gefordert werden ${tsdT(K.geld(270000))}.`,
    wahl:K=>{ const x = K.geld(270000), klein = K.geld(70000), gross = K.geld(380000), rate = K.geld(100000); return [
      [`Zahlen, ${tsdT(x)}`, 'Ärgerlich, aber erledigt', K=>{ K.buch('Steuernachzahlung', -x); return 'Das Finanzamt bedankt sich und fragt nach dem Trainingslager vom nächsten Jahr.'; }, K.arm(x)],
      ['Einspruch einlegen', `Danach sind es ${tsdT(klein)} oder ${tsdT(gross)}`, K=>{ K.spaeter(5, {art:'einspruch', klein, gross}); return 'Frau Kassebaum schreibt elf Seiten. Auf Seite vier wird sie persönlich.'; }],
      ['In drei Raten zahlen', `Je ${tsdT(rate)} in den nächsten Wochen, insgesamt etwas mehr`, K=>{ [1,3,5].forEach(n=>K.spaeter(n, {art:'rate', rate})); return 'Das Amt ist einverstanden. Der Sachbearbeiter ist Fan, allerdings vom falschen Verein.'; }]]; },
    spaet:(K,d)=>{ if(d.art==='rate'){ K.buch('Steuernachzahlung, Rate', -d.rate); return ''; } const gut = Math.random()<0.55, x = gut ? d.klein : d.gross; K.buch('Steuernachzahlung nach Einspruch', -x);
      return gut ? `Der Einspruch hat gewirkt: nur ${tsdT(x)} Nachzahlung. Entscheidend war ein Foto, auf dem wirklich jemand trainiert.` : `Einspruch abgelehnt, dazu Zinsen: ${tsdT(x)}. Seite vier kam nicht gut an.`; }},
  sponsor:{titel:'Der Sponsor ist klamm', egal:0, bis:26, da:K=>K.S.sponsor && K.S.sponsor.fix ? {name:K.S.sponsor.name} : null, text:(K,d)=>`Der Geschäftsführer von ${d.name} ruft an, vom Parkplatz aus, das Büro sei schon gekündigt. Ob ihr ihm bei den nächsten Zahlungen entgegenkommt.`,
    wahl:(K,d)=>[
      ['Fünf Spieltage halber Betrag', 'Erholt er sich, zahlt er mit Aufschlag nach. Geht er pleite, brauchst du einen neuen', K=>{ const s = K.S.sponsor, weg = s.fix-tsdRund(s.fix/2); s.fix -= weg; K.spaeter(5, {name:d.name, weg}); return 'Er bedankt sich mit einem Präsentkorb. Der Korb ist halb leer.'; }],
      ['Auf den Vertrag pochen', 'Er zahlt wie vereinbart oder er steigt aus', K=>{ if(Math.random()<0.55) return 'Er zahlt. Woher das Geld kommt, sagt er nicht. Du fragst auch nicht.'; sponsorWeg(K.S, 0.85); return `${d.name} kündigt. Neue Angebote liegen in den Finanzen, die Interessenten wissen allerdings, dass du es eilig hast.`; }],
      ['Trennen und neu suchen', 'Sofort neue Angebote, etwas schlechter als im Sommer', K=>{ sponsorWeg(K.S, 0.92); K.fans({stamm:1}); return 'Die Trennung verläuft freundlich. Neue Angebote liegen in den Finanzen, die Werbebande wird überklebt.'; }]],
    spaet:(K,d)=>{ const s = K.S.sponsor; if(!s || s.name!==d.name) return ''; if(Math.random()<0.75){ s.fix += d.weg; const x = tsdRund(d.weg*5*1.35); K.buch(`Nachzahlung ${d.name}`, x); return `${d.name} ist wieder flüssig und zahlt ${tsdT(x)} nach, mit Aufschlag. Das Vertrauen hat sich gelohnt.`; }
      sponsorWeg(K.S, 0.85); return `${d.name} ist pleite. Neue Angebote liegen in den Finanzen. Der Präsentkorb bleibt.`; }},
  zoff:{titel:'Es kracht im Training', egal:1, da:K=>{ const a = K.fit().filter(p=>['Launisch','Egoist'].includes(p.charakter)), p = a.length && wahl(a), q = p && wahl(K.fit().filter(x=>x!==p)); return q && K.fit().length>=16 ? {a:p.id, b:q.id} : null; },
    text:(K,d)=>`${K.name(d.a)} und ${K.name(d.b)} sind aneinandergeraten. Es begann mit einem Einwurf und endete im Wasserkasten. Die Mannschaft schaut dich an.`,
    wahl:(K,d)=>{ const l = [d.a,d.b].map(K.p).filter(Boolean), rest = K.kader.filter(p=>!l.includes(p)); return [
      ['Beide für ein Spiel suspendieren', 'Sie fehlen im nächsten Spiel, die Mannschaft rückt zusammen', K=>{ l.forEach(p=>{ sperreDazu(p, sperrJetzt(K.S, p.verein), 1); }); K.stamm(rest, 0.6); K.vorstand(2, 'Hart durchgegriffen'); return `Beide schauen am Spieltag von der Tribüne zu, mit einem freien Platz dazwischen. ${K.laune(rest, 0.1)}`; }],
      ['Geldstrafe und Handschlag', 'Beide spielen, beide schmollen', K=>{ K.buch('Geldstrafen', 2*BALANCE.pause.strafe); launeAendern(l, -1); return 'Sie geben sich die Hand. Es dauert, weil keiner zuerst loslassen will.'; }],
      ['Nichts gesehen', 'Vielleicht verläuft es im Sand. Vielleicht steht es in der Zeitung', K=>{ if(Math.random()<0.5) return 'Am Abend sitzen beide zusammen an der Spielkonsole. Es ging offenbar wirklich nur um den Einwurf.'; K.vorstand(-3, 'Zoff in der Kabine'); K.presse('g', 'Faustkampf um einen Einwurf', 'Der Trainer sah weg. Unser Fotograf nicht.'); return `Ein Handyvideo landet bei der Grätsche, mit Zeitlupe. ${K.laune(K.kader, -0.15)}`; }]]; }},
  erbe:{titel:'Ein Platz bleibt frei', egal:1, da:()=>({}), text:K=>`Ein treuer Fan hat dem Verein ${tsdT(K.geld(350000))} vererbt. Einzige Bedingung: Sein Platz, Reihe 4, Sitz 17, bleibt bei jedem Heimspiel leer. Wofür nehmt ihr das Geld?`,
    wahl:K=>{ const x = K.geld(350000); return [
      ['Für die Jugend', 'Die U19 macht einen Sprung nach vorn', K=>{ jugendVon(K.S,K.v).spieler.forEach(p=>{ p.staerke = Math.round(Math.min(Math.max(p.staerke, p.potenzial), p.staerke+BALANCE.vorfall.erbeJugend)*10)/10; }); K.fans({familie:4}); return 'Es gibt neue Tore, einen zweiten Trainer und ein Schild mit seinem Namen. Die U19 grüßt es vor jedem Training.'; }],
      [`Für die Kasse, ${tsdT(x)}`, 'Das Geld steht frei zur Verfügung', K=>{ K.buch('Erbschaft eines Fans', x); K.vorstand(1, 'Erbschaft'); return 'Frau Kassebaum bucht das Geld ein und schweigt einen Moment. Dann stellt sie Blumen auf Sitz 17.'; }],
      ['Für die Fans', 'Freifahrten, Fahnen, Freigetränke: Die Kurve vergisst es nicht', K=>{ K.fans({kurve:9, stamm:7, familie:3}); return 'Beim nächsten Heimspiel hebt das ganze Stadion in der 17. Minute die Gläser.'; }]]; }},
  reise:{titel:'Einladung aus der Ferne', egal:2, bis:28, da:K=>pokalSpielAm(K.S, K.v.id, K.S.spieltag) ? null : {}, text:()=>'Ein Konzern, ein Reiseveranstalter oder eine Fluggesellschaft, das Fax ist schlecht lesbar, möchte ein Freundschaftsspiel unter der Woche. Elf Flugstunden, ein Spiel, elf Flugstunden.',
    wahl:K=>{ const x = K.geld(480000), y = K.geld(180000), elf = new Set(K.v.elf), ab = BALANCE.vorfall.reise; return [
      [`Mit allen Mann, ${tsdT(x)}`, `Alle verlieren ${ab} Frische`, K=>{ K.buch('Freundschaftsspiel in der Ferne', x); K.frische(K.kader, -ab); K.fans({kurve:-3}); return 'Es endet 7:1, wahrscheinlich für euch. Alle sprechen seitdem sehr langsam.'; }],
      [`Nur die Reservisten, ${tsdT(y)}`, `Wer nicht in deiner Elf steht, verliert ${ab} Frische`, K=>{ K.buch('Freundschaftsspiel mit der Reserve', y); const r = K.kader.filter(p=>!elf.has(p.id)); K.frische(r, -ab); return `Der Veranstalter fragt nach den Stars. Busfahrer Lüdemann gibt Autogramme. ${K.laune(r, 0.15)}`; }],
      ['Absagen', 'Eine normale Trainingswoche, die Elf spielt sich ein', K=>{ K.stamm(K.kader.filter(p=>elf.has(p.id)), 0.5); return 'Frau Behrens antwortet per Fax. Sie hat dafür das Gerät aus dem Vereinsmuseum geholt.'; }]]; }},
  abwerbung:{titel:'Jemand bekommt ein Angebot', egal:1, da:K=>{ const st = stabVon(K.S), l = ['training','scout','jugend','medizin'].filter(r=>st[r]>0); return l.length ? {r:wahl(l)} : null; },
    text:(K,d)=>{ const n = Math.max(1, stabVon(K.S)[d.r]); return `${STAB[d.r].namen[n-1]} (${STAB[d.r].titel}) legt dir einen Brief hin. Die Konkurrenz zahlt mehr und hat, so steht es da, eine Kaffeemaschine, die funktioniert.`; },
    wahl:(K,d)=>{ const st = stabVon(K.S), n = Math.max(1, st[d.r]), x = tsdRund(Math.max(40000, BALANCE.stab[d.r][n]*BALANCE.vorfall.bleibt)), wer = STAB[d.r].namen[n-1], weg = () => { st[d.r] = n-1; if(d.r==='training' && !st.training) st.auto = false; return n>1 ? `${STAB[d.r].namen[n-2]} übernimmt, eine Stufe darunter.` : 'Der Posten ist jetzt unbesetzt.'; }; return [
      [`Bleibeprämie, ${tsdT(x)}`, 'Alles bleibt, wie es ist', K=>{ K.buch(`Bleibeprämie ${wer}`, -x); return `${wer} bleibt. Eine neue Kaffeemaschine kommt trotzdem.`; }, K.arm(x)],
      ['An den Zusammenhalt appellieren', 'Klappt etwa jedes zweite Mal, sonst ist die Stelle eine Stufe schwächer besetzt', K=>{ if(Math.random()<0.5) return `${wer} zerreißt den Brief. Es war eine Kopie, aber die Geste zählt.`; return `${wer} hört zu, nickt und räumt den Schreibtisch. ${weg()}`; }],
      ['Alles Gute wünschen', 'Die Stelle ist eine Stufe schwächer besetzt, das spart Gehalt', K=>`${wer} geht mit Handschlag und dem guten Locher. ${weg()}`]]; }},
  praemie:{titel:'Der Mannschaftsrat klopft an', egal:2, bis:30, da:K=>K.fit().length ? {} : null, text:()=>'Drei Spieler in Hemden, das sieht man selten. Sie hätten da mal gerechnet und kommen auf eine Siegprämie für die nächsten drei Spiele. Der Taschenrechner liegt bei.',
    wahl:K=>{ const x = K.geld(BALANCE.vorfall.praemie); return [
      [`Zusagen, ${tsdT(x)} je Sieg`, 'Hebt die Moral deutlich, bezahlt wird nur bei Siegen', K=>{ K.spaeter(2, {x, von:K.S.spieltag}); return `Der Taschenrechner wird gerahmt. ${K.laune(K.kader, 0.4)}`; }],
      ['Ablehnen', 'Der Vorstand ist zufrieden, die Kabine nicht', K=>{ K.vorstand(2, 'Prämie abgelehnt'); return `Sie nehmen den Taschenrechner wieder mit. ${K.laune(K.kader, -0.2)}`; }],
      ['Grillabend statt Prämie', 'Kommt bei manchen an', K=>{ K.buch('Grillabend', -4000); return `Zeugwart Pahl steht am Grill. Das Fleisch ist durch, das Thema auch. ${K.laune(K.kader, 0.1)}`; }]]; },
    spaet:(K,d)=>{ const n = K.S.spiele.filter(s=>s.t>=d.von && s.t<=d.von+2 && s.th!==null && (s.h===K.v.id || s.g===K.v.id) && heimAus(s,K.v.id)>0).length; if(!n) return 'Drei Spiele, kein Sieg, keine Prämie. Der Taschenrechner hängt jetzt etwas schief.'; K.buch('Siegprämie für die Mannschaft', -n*d.x); return `${n===1 ? 'Ein Sieg' : `${n===2 ? 'Zwei' : 'Drei'} Siege`} aus drei Spielen, die Mannschaft bekommt ${tsdT(n*d.x)}.`; }},
  film:{titel:'Ein Filmteam will in die Kabine', egal:1, da:()=>({}), text:()=>'Eine Produktionsfirma dreht eine Serie über „den ganz normalen Wahnsinn im Fußball“. Man habe lange gesucht und sei sehr schnell auf euch gekommen.',
    wahl:K=>{ const x = K.geld(420000), y = K.geld(150000); return [
      [`Zugang überall, ${tsdT(x)}`, 'Viel Geld. Was die Kamera sieht, sehen später alle', K=>{ K.buch('Filmrechte', x); K.stamm(K.kader, -0.4); K.spaeter(ganz(3,5)); return 'In der Kabine wird jetzt auffällig deutlich gesprochen. Drei Spieler waren vorher beim Friseur.'; }],
      [`Nur vor der Kabinentür, ${tsdT(y)}`, 'Weniger Geld, kein Risiko', K=>{ K.buch('Filmrechte', y); K.fans({familie:2}); return 'Folge eins handelt vom Zeugwart. Folge zwei auch.'; }],
      ['Keine Kameras', 'Die Mannschaft ist dir dankbar', K=>`Das Team bleibt unter sich. ${K.laune(K.kader, 0.15)}`]]; },
    spaet:K=>{ if(Math.random()<0.5){ K.fans({familie:7, stamm:4}); K.presse('r', 'Serie über den Verein ein Hit', 'Heimlicher Star ist der Wasserkasten.'); return 'Die Serie läuft, und alle schauen zu. Zeugwart Pahl wird beim Bäcker nach Selfies gefragt.'; } K.vorstand(-3, 'Peinliche Filmaufnahmen'); K.presse('g', 'So reden sie wirklich!', 'Folge drei zeigt die Halbzeitansprache. Ungekürzt.'); return `Folge drei zeigt, was die Spieler übereinander sagen. ${K.laune(K.kader, -0.25)}`; }}};
const tsd1 = x => (Math.round(x/100)*100).toLocaleString('de-DE');

// Montag: An welchem Tag kann diese Woche etwas passieren? undefined heißt: diese Woche nicht
function vorfallTag(S){
  const b = BALANCE.vorfall, F = vorfallVon(S), t = S.spieltag;
  if(t<b.ab || t>b.bis || F.offen || F.zuletzt!==undefined && zeitNr(S)-F.zuletzt<b.abstand || Math.random()>=b.chance) return undefined;
  return ganz(0,4);
}
function vorfallEintritt(S){
  const F = vorfallVon(S), jetzt = zeitNr(S), t = S.spieltag; if(F.offen) return null;
  const l = mischen(Object.keys(VORFALL)).filter(k=>t>=(VORFALL[k].ab||0) && t<=(VORFALL[k].bis||99) && !F.spaet.some(x=>x.k===k) && (F.letzte[k]===undefined || jetzt-F.letzte[k]>=BALANCE.vorfall.ruhe)).sort((a,b)=>(F.letzte[a]||0)-(F.letzte[b]||0));
  for(const k of l){ const K = vorfallKontext(S, k), d = VORFALL[k].da(K); if(!d) continue;
    if(VORFALL[k].start) VORFALL[k].start(K, d);
    F.offen = {k, d, t}; F.letzte[k] = F.zuletzt = jetzt; return VORFALL[k]; }
  return null;
}
// Zum Anzeigen: {titel, text, wahl: [[Knopf, Folge, , gesperrt]]}
function vorfallZeigen(S){ const o = vorfallOffen(S); if(!o) return null; const K = vorfallKontext(S, o.k), V = VORFALL[o.k]; return {titel:V.titel, text:V.text(K, o.d), wahl:V.wahl(K, o.d)}; }
// i: gewählte Möglichkeit, ohne i entscheidet das Team. Liefert den Text dazu
function vorfallEntscheiden(S, i){
  const o = vorfallOffen(S), F = S.vorfall; if(!o) return '';
  const K = vorfallKontext(S, o.k), V = VORFALL[o.k], alle = V.wahl(K, o.d), team = i===undefined, w = alle[team ? V.egal : i];
  if(!w || w[3] && !team) return 'Dafür fehlt das Geld.';
  F.offen = null; const text = w[2](K, o.d);
  F.akten.push({t:S.spieltag, titel:V.titel, wahl:w[0], text, ...(team ? {team:1} : {})});
  if(team) S.nachrichten.push({t:S.spieltag, text:`${V.titel}. Das Team hat entschieden: ${w[0]}. ${text}`, typ:'vorfall'});
  return text;
}
// Späte Folgen, nach dem Ligaspiel t des aktiven Managers
function vorfallSpieltag(S, t){
  const F = S.vorfall; if(!F || !F.spaet.length) return;
  const dran = F.spaet.filter(x=>x.t<=t); F.spaet = F.spaet.filter(x=>x.t>t);
  dran.forEach(x=>{ const V = VORFALL[x.k], text = V && V.spaet && V.spaet(vorfallKontext(S, x.k), x.d); if(!text) return;
    S.nachrichten.push({t, text, typ:'vorfall'}); F.akten.push({t, titel:V.titel, text, spaet:1}); });
}
function vorfallSaison(S){ if(S.vorfall) Object.assign(S.vorfall, {offen:null, spaet:[], akten:[]}); }
