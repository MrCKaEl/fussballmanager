// ================= Presse: Schlagzeilen, Pressekonferenzen, Interviews, eigene Ansagen (ohne Oberfläche, in Node ladbar) =================
// S.presse gehört dem Manager und wird bei Bedarf angelegt, ohne neue Formatnummer:
// {ton: {b,g,r} wie gewogen dir die drei Medien sind (0 bis 100), blatt: [{t, m: Medium, h: Schlagzeile, u: Unterzeile, pid}], anfrage, prot: [{q, n, a, f}] letzte Antworten, protT,
//  seit: Zeit der letzten Anfrage, ruf: Zeit der letzten eigenen Ansage, letzte: {Frage: Zeit}, ansage: {t, vid} angekündigter Sieg, wort: {Spieler-ID: Saison} für unverkäuflich erklärt, schwein: Euro im Phrasenschwein}
// anfrage = {art: 'pk' oder 'iv', m, t, fragen: [{k, d}], i}. pk: Pressekonferenz vor dem Spiel, iv: Interview danach. Sie verfällt mit dem nächsten Anpfiff eines Ligaspiels.
// Neue Frage: ein Eintrag in FRAGE. Neue Schlagzeile: eine Zeile in BLATT. Stellschrauben: BALANCE.presse.
const MEDIUM = {
  b:{name:'Tagesbote', wer:'Regina Tappe', art:'Lokalzeitung', info:'Fragt sachlich, vergisst nichts'},
  g:{name:'Die Grätsche', wer:'Ronny Zündorf', art:'Boulevard', info:'Mag Ansagen. Ist er sauer, verdreht er Sätze'},
  r:{name:'Radio Eckfahne', wer:'Piet Lampe', art:'Lokalradio', info:'Freundlich, nur das Mikrofon hält er zu nah'}};
const presseVon = S => S.presse || (S.presse = {ton:{b:55, g:45, r:60}, blatt:[], letzte:{}, wort:{}, schwein:0});
const tonText = x => x<25 ? 'eisig' : x<42 ? 'kritisch' : x<60 ? 'neutral' : x<78 ? 'wohlwollend' : 'schwärmt von dir';
const tonAendern = (S, m, d) => { const T = presseVon(S).ton; T[m] = begrenzt(Math.round((T[m]+d)*10)/10, 0, 100); };
function presseMelden(S, m, h, u, pid, t){
  const P = presseVon(S); P.blatt.push({t:t===undefined ? S.spieltag : t, m, h, ...(u ? {u} : {}), ...(pid ? {pid} : {})}); P.blatt = P.blatt.slice(-BALANCE.presse.archiv);
}

// ----- Was gerade los ist. sp: Spiel, um das es geht (vor dem Anpfiff das nächste, danach das letzte) -----
function presseLage(S, sp){
  const v = vereinVon(S,S.eigen), tab = tabelle(S), g = sp && vereinVon(S, sp.h===v.id ? sp.g : sp.h), kader = spielerVon(S,v.id), z = S.vorstand && S.vorstand.ziel;
  const letzte = S.spiele.filter(s=>s.th!==null && s.t<=(S.letzterSpieltag||0) && (s.h===v.id || s.g===v.id)).sort((a,b)=>b.t-a.t), aus = letzte.map(s=>Math.sign(heimAus(s,v.id)));
  const reihe = f => { let n = 0; while(n<aus.length && f(aus[n])) n++; return n; };
  return {S, v, sp, g, t:S.spieltag, kader, schnitt:kader.reduce((a,p)=>a+p.staerke,0)/Math.max(1,kader.length), derby:!!g && istDerby(v,g), heim:!!sp && sp.h===v.id, platz:platzVon(tab,v.id), gPlatz:g ? platzVon(tab,g.id) : 0,
    siege:reihe(x=>x>0), sieglos:reihe(x=>x<=0), letzte, tore3:letzte.slice(0,3).reduce((a,s)=>a+(s.h===v.id ? s.th : s.tg),0), ziel:z ? z.platz : 0, fans:fansVon(S,v)};
}
const presseName = p => `${p.vorname} ${p.name}`;
const einerVon = (x, f) => { const l = x.kader.filter(p=>!p.leihe && !p.ende && !p.frei && f(p)); return l.length ? {pid:wahl(l).id} : null; };
const ansageMoeglich = S => S.spieltag<=SPIELTAGE && !presseVon(S).ansage;
function ansagen(S){ const sp = spielAm(S, vereinVon(S,S.eigen), S.spieltag); if(sp) presseVon(S).ansage = {t:S.spieltag, vid:sp.h===S.eigen ? sp.g : sp.h}; }

// ----- Fragen -----
// wann: 'vor' (Pressekonferenz) oder 'nach' (Interview). prio: 3 zwingt sich auf, 2 ist ein guter Anlass, 1 ein kleiner, 0 füllt nur auf. such(x): Einzelheiten oder null, dann passt die Frage gerade nicht.
// Antwort: n Knopf, i was daran hängt, w Wirkung {kurve, stamm, familie, moral (Anteil der Spieler), vorstand}, p Laune des Mediums, a Reaktion, h Schlagzeile, tu Zusatzwirkung, nur Bedingung, schwein Euro
const FRAGE = {
  // vor dem Spiel
  derby:{wann:'vor', prio:3, m:'g', such:x=>x.derby ? {g:x.g.name} : null, text:d=>`Derby gegen ${d.g}. Meine Leser wollen einen Satz, den sie sich aufs Brot schmieren können.`, opt:[
    {n:'„Wir gewinnen. Schreiben Sie das ruhig so.“', i:'Sieg angekündigt: hebt die Moral, bei einer Pleite wird es peinlich', w:{moral:0.18, kurve:2}, p:6, nur:ansageMoeglich, tu:ansagen, a:'Zündorf küsst seinen Notizblock.', h:'Derby-Ansage: „Wir gewinnen“'},
    {n:'„Dieses Spiel gehört unseren Fans.“', i:'Gut für Kurve und Stammpublikum', w:{kurve:3, stamm:2}, p:1, a:'Zündorf schreibt mit und malt ein Herz daneben, ein kleines, etwas schiefes.', h:'Trainer verneigt sich vor der Kurve'},
    {n:'„Auch hier gibt es nur drei Punkte.“', i:'Nimmt Druck, die Kurve hört es nicht gern', w:{kurve:-2, moral:0.08, vorstand:1}, p:-4, schwein:5, a:'Zündorf klappt den Block zu. Aus der letzten Reihe klimpert das Phrasenschwein.', h:'Derby? Für den Trainer ein Spiel wie jedes andere'}]},
  krise:{wann:'vor', prio:3, m:'b', such:x=>x.sieglos>=4 ? {n:x.sieglos} : null, text:d=>`${d.n} Spiele ohne Sieg. Ich habe die Aufzeichnungen dabei. Woran liegt es?`, opt:[
    {n:'„An mir. Ich stelle auf, ich verantworte das.“', i:'Entlastet die Mannschaft, der Vorstand horcht auf', w:{moral:0.25, stamm:3, vorstand:-3}, p:5, a:'Regina Tappe streicht zwei vorbereitete Fragen. Das hat hier lange niemand mehr gesagt.', h:'„Es liegt an mir“'},
    {n:'„Einigen fehlt der Biss.“', i:'Weckt die Ehrgeizigen, kränkt andere', w:{kurve:3, moral:-0.15, vorstand:1}, p:1, tu:S=>spielerVon(S,S.eigen).forEach(p=>{ if(['Ehrgeizig','Führungsspieler'].includes(p.charakter) && p.form<3 && Math.random()<0.6) p.form++; }), a:'In der Kabine wird der Satz abends laut vorgelesen. Zwei Spieler nicken, drei schauen auf ihre Schuhe.', h:'Trainer vermisst Biss, Kabine sucht mit'},
    {n:'„Am Pech. Und am Platz. Und am Wind.“', i:'Ändert wenig, wirkt aber nicht souverän', w:{stamm:-2, vorstand:-1}, p:-4, a:'Sie notiert „Wind“ und unterstreicht es zweimal.', h:'Jetzt ist der Wind schuld'}]},
  ultimatum:{wann:'vor', prio:3, m:'g', such:x=>x.S.vorstand && x.S.vorstand.ult ? {} : null, text:()=>'Man hört, Ihr Parkplatz sei schon ausgeschrieben. Sitzen Sie nächste Woche noch hier?', opt:[
    {n:'„Ich sitze hier noch, wenn Sie in Rente gehen.“', i:'Die Fans lieben es, der Vorstand weniger', w:{kurve:5, stamm:2, vorstand:-2, moral:0.1}, p:4, a:'Zündorf ist 58. Er rechnet kurz.', h:'Trainer bleibt. Sagt der Trainer'},
    {n:'„Fragen Sie den Präsidenten, der hat Zeit.“', i:'Kostet Vertrauen, die Mannschaft lacht', w:{moral:0.2, vorstand:-5}, p:3, a:'Der Präsident hatte Zeit. Er hat zugeschaut.', h:'Kleine Spitze gegen den großen Chef'},
    {n:'„Ich habe das volle Vertrauen des Vorstands.“', i:'Der Vorstand hört es gern', w:{vorstand:3, kurve:-1}, p:-2, schwein:5, a:'Beirat Stelljes verschluckt sich im Nebenraum hörbar an einem Keks.', h:'„Volles Vertrauen“, also höchste Gefahr'}]},
  geruecht:{wann:'vor', prio:2, m:'g', such:x=>{ if(!fensterOffen(x.S)) return null; const gut = x.kader.slice().sort((a,b)=>b.staerke-a.staerke).slice(0,6).map(p=>p.id), l = x.S.vereine.filter(v=>!istMensch(x.S,v.id) && v.ansehen>=x.v.ansehen-8 && v.konto>3e6); const d = einerVon(x, p=>gut.includes(p.id) && !p.vk && !presseVon(x.S).wort[p.id]); return d && l.length ? {...d, vid:wahl(l).id} : null; },
    text:(d,S,p)=>`${presseName(p)} wurde an einer Autobahnraststätte gesehen, zusammen mit einem Herrn im Mantel von ${vereinVon(S,d.vid).name}. Wechselt er?`, opt:[
    {n:'„Unverkäuflich. Punkt.“', i:'Die Fans jubeln. Verkaufst du ihn in dieser Saison doch, nehmen sie es dir übel', w:{kurve:3, stamm:3, familie:3}, p:1, tu:(S,d,p)=>{ presseVon(S).wort[p.id] = S.saison; if(p.charakter==='Ehrgeizig') launeAendern([p],-1); else launeAendern([p],0.7); }, a:'Zündorf schreibt „unverkäuflich“ und dahinter das heutige Datum. Er hebt so etwas auf.', h:'„Unverkäuflich!“ Trainer schiebt Wechsel den Riegel vor'},
    {n:'„Jeder hat seinen Preis.“', i:'Lockt wahrscheinlich ein Gebot an, die Fans murren', w:{kurve:-2, stamm:-2, familie:-2}, p:5, tu:(S,d,p)=>{ if(Math.random()<BALANCE.presse.gebot) presseGebot(S, p, d.vid); }, a:'Am Nachmittag klingelt in der Geschäftsstelle auffällig oft das Telefon.', h:'Alles muss raus? Trainer nennt Star verkäuflich'},
    {n:'„An dieser Raststätte gibt es gute Schnitzel.“', i:'Sagt nichts, stört niemanden', w:{}, p:-1, a:'Die Raststätte meldet am Wochenende Rekordumsatz.', h:'Nur wegen des Schnitzels? Wirbel um Rasthof-Treffen'}]},
  bank:{wann:'vor', prio:2, m:'r', such:x=>einerVon(x, p=>p.bank>=3 && p.staerke>=x.schnitt && !p.versprechen && !fehltHeute(x.S,p)), text:(d,S,p)=>`Unsere Hörer fragen nach ${presseName(p)}. Er sitzt seit ${p.bank} Spielen draußen. Ist er krank, Herr Trainer?`, opt:[
    {n:'„Am nächsten Spieltag spielt er.“', i:'Hebt seine Moral deutlich, du musst Wort halten', w:{familie:1}, p:3, nur:S=>S.spieltag<=SPIELTAGE, tu:(S,d,p)=>{ p.versprechen = S.spieltag; p.moral = Math.min(3, p.moral+2); }, a:'Er hört es im Auto und fährt vor Freude an der Ausfahrt vorbei.', h:'Bankdrücker bekommt seine Chance'},
    {n:'„Er arbeitet hart. Seine Zeit kommt.“', i:'Tröstet ihn vielleicht', w:{}, p:0, schwein:5, tu:(S,d,p)=>launeAendern([p],0.5), a:'Fünf Euro ins Phrasenschwein. Piet Lampe entschuldigt sich dafür.', h:'Trainer: „Seine Zeit kommt“'},
    {n:'„Hier spielt, wer im Training überzeugt.“', i:'Er ist gekränkt, die anderen strengen sich an', w:{vorstand:1}, p:0, tu:(S,d,p)=>{ launeAendern([p],-1); spielerVon(S,S.eigen).forEach(q=>{ if(q!==p) q.stamm = Math.min(10, q.stamm+0.3); }); }, a:'Am nächsten Morgen sind drei Spieler vor dem Zeugwart da.', h:'Leistungsprinzip: Trainer bleibt hart'}]},
  ziel:{wann:'vor', prio:2, m:'b', such:x=>x.t>=12 && x.ziel && x.platz>x.ziel+2 ? {z:x.ziel, p:x.platz} : null, text:d=>`Im Sommer war von Platz ${d.z} die Rede. Heute ist es Platz ${d.p}. Gilt das Ziel noch?`, opt:[
    {n:'„Es gilt. Abgerechnet wird im Mai.“', i:'Der Vorstand ist zufrieden', w:{vorstand:3, moral:-0.05}, p:0, schwein:5, a:'Regina Tappe trägt sich für Mai eine Erinnerung ein.', h:'Trainer hält am Saisonziel fest'},
    {n:'„Das Ziel war zu hoch gegriffen.“', i:'Nimmt Druck, der Vorstand fühlt sich gemeint', w:{moral:0.2, stamm:1, vorstand:-4}, p:4, a:'Ehrlich, findet Regina Tappe. Zu ehrlich, findet Präsident Oltmanns.', h:'Trainer rückt vom Saisonziel ab'},
    {n:'„Zählen Sie doch mal von unten.“', i:'Lockert die Stimmung, sonst nichts', w:{moral:0.08, vorstand:-1, stamm:-1}, p:-2, a:'Sie zählt. Es wird dadurch nicht besser.', h:'Tabelle steht für Trainer kopf'}]},
  schulden:{wann:'vor', prio:2, m:'b', such:x=>schuldenStufe(x.S)>0 ? {} : null, text:()=>'Aus dem Verein heißt es, die Heizung in der Geschäftsstelle laufe nur noch bei Frost. Wie schlimm steht es um die Kasse?', opt:[
    {n:'„Wir sparen, und zwar alle.“', i:'Der Vorstand schätzt Offenheit', w:{vorstand:3, stamm:-1}, p:4, a:'Frau Behrens nickt im Hintergrund. In Handschuhen.', h:'Der Verein zieht sich warm an'},
    {n:'„Unsere Fans können helfen: Kommt ins Stadion!“', i:'Rührt Stammpublikum und Familien', w:{stamm:4, familie:3, vorstand:-1}, p:1, a:'Am Abend liegen 14 Euro und ein Knopf im Briefkasten.', h:'Hilferuf an die Fans'},
    {n:'„Dazu fragen Sie Frau Kassebaum.“', i:'Die Schatzmeisterin wollte nicht gefragt werden', w:{vorstand:-2}, p:-2, a:'Frau Kassebaum ist den Rest der Woche telefonisch nicht zu erreichen.', h:'Klamme Kasse: Trainer verweist auf Schatzmeisterin'}]},
  spitze:{wann:'vor', prio:2, m:'g', such:x=>x.t>5 && x.platz===1 ? {} : null, text:()=>'Tabellenführer! Darf ich das Wort Meister schon drucken, oder müssen wir es noch einmal waschen?', opt:[
    {n:'„Drucken Sie. Wir wollen die Schale.“', i:'Begeistert die Fans, der Vorstand erwartet es dann auch', w:{kurve:4, stamm:3, familie:3, moral:0.1, vorstand:-2}, p:6, a:'Präsident Oltmanns lässt im Trophäenschrank schon einmal Platz schaffen.', h:'„Wir wollen die Schale!“'},
    {n:'„Wir denken von Spiel zu Spiel.“', i:'Hält die Mannschaft am Boden', w:{moral:0.08, vorstand:1}, p:-3, schwein:5, a:'Das Phrasenschwein ist nach diesem Satz spürbar schwerer.', h:'Spitzenreiter denkt weiter von Spiel zu Spiel'},
    {n:'„Fragen Sie am letzten Spieltag.“', i:'Freundlich, folgenlos', w:{}, p:1, a:'Zündorf trägt es ein. Mit Kugelschreiber.', h:'Meister? Trainer vertagt die Antwort'}]},
  serie:{wann:'vor', prio:2, m:'r', such:x=>x.siege>=3 && x.platz>1 ? {n:x.siege} : null, text:d=>`${d.n} Siege am Stück! Mein Friseur sagt, das wird jetzt immer so weitergehen. Hat er recht?`, opt:[
    {n:'„Am Samstag kommt der nächste.“', i:'Sieg angekündigt: hebt die Moral, bei einer Pleite wird es peinlich', w:{moral:0.15, kurve:2}, p:4, nur:ansageMoeglich, tu:ansagen, a:'Der Friseur bietet seitdem einen Haarschnitt „Siegesserie“ an.', h:'Trainer verspricht nächsten Sieg'},
    {n:'„Das ist der Lohn für harte Arbeit.“', i:'Die Mannschaft freut sich', w:{moral:0.12}, p:0, schwein:5, a:'Fünf Euro. Piet Lampe hält das Schwein inzwischen gleich neben das Mikrofon.', h:'Trainer lobt die harte Arbeit'},
    {n:'„Ihr Friseur sollte nicht wetten.“', i:'Dämpft die Erwartungen, beruhigt den Vorstand', w:{stamm:-1, vorstand:2}, p:2, a:'Der Friseur ruft in der Sendung an. Es wird ein langes Gespräch.', h:'Trainer bremst Euphorie und Friseur'}]},
  keller:{wann:'vor', prio:2, m:'b', such:x=>x.t>8 && x.platz>sicherBis(ligaKey(x.S)) ? {p:x.platz} : null, text:d=>`Platz ${d.p}. Was sagen Sie den Leuten, die nachts die Tabelle auswendig lernen?`, opt:[
    {n:'„Wir brauchen euch jetzt. Alle.“', i:'Holt die Kurve ins Boot', w:{kurve:5, stamm:2}, p:3, a:'Am nächsten Tag stehen achtzig Leute beim Training. Einer hat Suppe dabei.', h:'Trainer ruft zum Schulterschluss'},
    {n:'„Die Mannschaft ist besser, als sie steht.“', i:'Stärkt das Team', w:{moral:0.18, stamm:-1}, p:-1, a:'Die Mannschaft hört es gern. Die Tabelle äußert sich nicht.', h:'„Besser, als wir stehen“'},
    {n:'„Der Vorstand muss im Winter etwas tun.“', i:'Die Fans stimmen zu, der Vorstand hört mit', w:{stamm:3, kurve:2, vorstand:-5}, p:4, a:'Frau Kassebaum legt die Zeitung weg und den Taschenrechner daneben.', h:'Trainer fordert Verstärkung'}]},
  torflaute:{wann:'vor', prio:1, m:'g', such:x=>x.letzte.length>=3 && x.tore3<=1 ? {n:x.tore3} : null, text:d=>`${d.n ? 'Ein Tor' : 'Kein Tor'} in drei Spielen. Soll ich Ihnen erklären, wo das andere Tor steht?`, opt:[
    {n:'„Wir trainieren das ab morgen. Mit Karte.“', i:'Selbstironie kommt an', w:{stamm:2, familie:1, moral:0.05}, p:4, a:'Zeugwart Pahl hängt eine Skizze in die Kabine. Sie ist maßstabsgetreu.', h:'Trainer verteilt Lagepläne zum Tor'},
    {n:'„Vorne hilft der liebe Gott.“', i:'Die Stürmer fühlen sich nicht gemeint', w:{}, p:0, schwein:5, a:'Der Stadionpfarrer lässt ausrichten, er sei für die Defensive zuständig.', h:'Sturm hofft auf Hilfe von oben'},
    {n:'„Unsere Stürmer müssen liefern.“', i:'Macht den Angreifern Beine oder schlechte Laune', w:{kurve:2}, p:2, tu:S=>spielerVon(S,S.eigen).filter(p=>GRUPPE[p.pos]==='ST').forEach(p=>{ if(Math.random()<0.5) p.form = Math.min(3,p.form+1); else p.moral = Math.max(-3,p.moral-1); }), a:'Beim Torschusstraining geht es danach auffällig ruhig zu.', h:'Klartext an den Sturm: „Müssen liefern“'}]},
  aussen:{wann:'vor', prio:1, m:'r', such:x=>x.g && x.t>4 && x.gPlatz<=3 && x.platz-x.gPlatz>=6 ? {g:x.g.name} : null, text:d=>`Es geht gegen ${d.g}. Mein Kollege von der Musikredaktion hat Ihnen Trauermärsche herausgesucht. Voreilig?`, opt:[
    {n:'„Wir gewinnen. Er soll Samba suchen.“', i:'Sieg angekündigt: hebt die Moral, eine Pleite schadet', w:{moral:0.18, kurve:2}, p:5, nur:ansageMoeglich, tu:ansagen, a:'Der Kollege sucht Samba. Er findet eine Blaskapelle.', h:'Außenseiter kündigt Sieg an'},
    {n:'„Wir haben nichts zu verlieren.“', i:'Nimmt der Mannschaft Druck', w:{moral:0.12}, p:0, schwein:5, a:'Die Tordifferenz sieht das anders, das Phrasenschwein freut sich.', h:'„Nichts zu verlieren“'},
    {n:'„Realistisch wäre ein ordentliches Spiel.“', i:'Der Vorstand schätzt das, die Kurve gähnt', w:{vorstand:2, kurve:-2}, p:1, a:'Piet Lampe fragt, ob er „ordentlich“ zitieren darf.', h:'Trainer dämpft die Erwartungen'}]},
  talent:{wann:'vor', prio:1, m:'r', such:x=>einerVon(x, p=>p.alter<=21 && p.sn && p.sn[0]>=4), text:(d,S,p)=>`${presseName(p)} ist ${p.alter} und wird schon auf der Straße erkannt. Wie groß wird der Junge?`, opt:[
    {n:'„Das wird ein ganz Großer.“', i:'Beflügelt ihn oder steigt ihm zu Kopf', w:{familie:3}, p:3, tu:(S,d,p)=>{ if(Math.random()<0.6) p.form = Math.min(3,p.form+1); else p.form = Math.max(-3,p.form-1); }, a:'Er hat sich eine Sonnenbrille gekauft. Es ist nicht sicher, wozu.', h:'„Das wird ein ganz Großer“'},
    {n:'„Lasst ihn in Ruhe wachsen.“', i:'Tut ihm gut', w:{}, p:0, tu:(S,d,p)=>launeAendern([p],0.7), a:'Seine Mutter schickt der Geschäftsstelle Kuchen.', h:'Trainer schützt sein Talent'},
    {n:'„Einsfünfundachtzig, sagt der Arzt.“', i:'Ein Lacher, mehr nicht', w:{stamm:1}, p:1, a:'Piet Lampe lacht so sehr, dass die Verkehrsnachrichten später kommen.', h:'Trainer verrät Körpergröße'}]},
  liebling:{wann:'vor', prio:1, m:'r', such:x=>x.fans.liebling && x.kader.some(p=>p.id===x.fans.liebling && !p.leihe) ? {pid:x.fans.liebling} : null, text:(d,S,p)=>`Eine Hörerin hat ihren Kater nach ${presseName(p)} benannt. Verstehen Sie die Begeisterung?`, opt:[
    {n:'„Ich verstehe den Kater.“', i:'Freut Fans und Spieler', w:{familie:3, stamm:1}, p:3, tu:(S,d,p)=>launeAendern([p],0.6), a:'Der Kater hat jetzt eine eigene Autogrammkarte.', h:'Kater trägt Namen des Publikumslieblings'},
    {n:'„Wir haben 20 gute Spieler.“', i:'Der Rest der Mannschaft hört es gern', w:{moral:0.1, familie:-1}, p:-1, a:'Zwanzig Spieler rechnen nach, wer nicht mitgezählt wurde.', h:'Trainer lobt alle, also fast alle'}]},
  preise:{wann:'vor', prio:1, m:'b', such:x=>(x.S.ticketpreis||BALANCE.ticketpreis)>fairerPreis(x.v)*1.12 ? {e:x.S.ticketpreis} : null, text:d=>`${d.e} Euro Eintritt. Eine vierköpfige Familie hat uns ihre Quittung geschickt, gerahmt. Was sagen Sie ihr?`, opt:[
    {n:'„Wir laden sie ein.“', i:'Kostet wenig, wirkt bei Familien', w:{familie:4, stamm:1}, p:3, a:'Am nächsten Tag gehen elf weitere gerahmte Quittungen ein.', h:'Verein lädt Familie ein'},
    {n:'„Guter Fußball kostet Geld.“', i:'Der Vorstand nickt, die Fans nicht', w:{vorstand:2, kurve:-3, stamm:-3, familie:-3}, p:-3, a:'Regina Tappe fragt, wann der gute Fußball geliefert wird.', h:'„Guter Fußball kostet“'}]},
  stichelei:{wann:'vor', prio:1, m:'g', such:x=>x.g && !istMensch(x.S,x.g.id) ? {g:x.g.name} : null, text:d=>`Der Trainer von ${d.g} nennt Ihren Fußball „solide Hausmannskost“. Kontern Sie?`, opt:[
    {n:'„Dann wird er am Samstag satt.“', i:'Sieg angekündigt: die Kurve feiert, eine Pleite schadet', w:{kurve:3, moral:0.12}, p:5, nur:ansageMoeglich, tu:ansagen, a:'Der Satz steht am Abend auf dem ersten Bettlaken.', h:'„Dann wird er satt“: Verbaler Volltreffer'},
    {n:'„Ein sehr geschätzter Kollege.“', i:'Höflich und langweilig', w:{vorstand:1}, p:-4, a:'Zündorf sieht aus, als hätte ihm jemand das Pausenbrot weggenommen.', h:'Keine Kochshow: Trainer bleibt höflich'},
    {n:'„Hausmannskost ist unterschätzt.“', i:'Das Stammpublikum fühlt sich verstanden', w:{stamm:3}, p:2, a:'Der Stadionwirt setzt Frikadellen auf die Tageskarte, „Trainer Art“.', h:'Lob der Frikadelle'}]},
  // Lückenfüller für die zweite und dritte Frage
  taktik:{wann:'vor', prio:0, m:'b', such:()=>({}), text:()=>'Verraten Sie uns etwas über Ihre Aufstellung?', opt:[
    {n:'„Elf Spieler, einer davon mit Handschuhen.“', i:'Freundlich, folgenlos', w:{familie:1}, p:0, a:'Sie überlegt, ob das ein Zitat ist. Es wird eines.', h:'Trainer setzt auf elf Spieler'},
    {n:'Den Matchplan geduldig erklären', i:'Der Tagesbote dankt es dir', w:{}, p:6, a:'Nach neun Minuten ist nur noch Regina Tappe wach. Sie ist begeistert.', h:'Die Tafel und der Trainer: ein Lehrstück'},
    {n:'„Das erfährt die Mannschaft zuerst.“', i:'Die Mannschaft fühlt sich ernst genommen', w:{moral:0.08}, p:-3, a:'Die Mannschaft erfährt es zuerst, und zwar aus dem Radio.', h:'Trainer schweigt zur Aufstellung'}]},
  jacke:{wann:'vor', prio:0, m:'g', such:()=>({}), text:()=>'Sie tragen seit Wochen dieselbe Jacke. Aberglaube oder Waschmaschine kaputt?', opt:[
    {n:'„Aberglaube. Und die Waschmaschine.“', i:'Macht dich nahbar', w:{stamm:1, familie:1}, p:3, a:'Ein Haushaltswarengeschäft bietet dem Verein eine Partnerschaft an.', h:'Trainer lüftet Geheimnis, die Jacke nicht'},
    {n:'„Nächste Frage.“', i:'Zündorf mag das nicht', w:{}, p:-5, a:'Die nächste Frage handelt von den Schuhen.', h:'Jacken-Frage lässt Trainer kalt'}]},
  bratwurst:{wann:'vor', prio:0, m:'r', such:()=>({}), text:()=>'Die wichtigste Frage zum Schluss: Bratwurst mit Senf oder Ketchup?', opt:[
    {n:'„Senf.“', i:'Klare Haltung', w:{kurve:2, familie:-1}, p:1, a:'In der Kurve wird genickt. Der Familienblock ist gespalten.', h:'Trainer bekennt sich zum Senf'},
    {n:'„Ketchup.“', i:'Klare Haltung', w:{familie:2, kurve:-1}, p:1, a:'Die Kurve nimmt es hin, aber nicht leicht.', h:'Senf-Schock: Trainer nimmt Ketchup'},
    {n:'„Beides.“', i:'Diplomatie', w:{stamm:1}, p:-1, a:'Es wird kurz still im Raum.', h:'Beides! Trainer spaltet niemanden, irritiert alle'}]},
  zeit:{wann:'vor', prio:0, m:'b', such:x=>x.t<=30 ? {} : null, text:()=>'Was tun Sie eigentlich, wenn Sie eine Stunde nichts mit Fußball zu tun haben?', opt:[
    {n:'„Das kam noch nicht vor.“', i:'Der Vorstand hört es gern', w:{vorstand:1}, p:1, a:'Präsident Oltmanns ruft an und fragt, ob du kurz eine Stunde hast.', h:'Ein Trainer ohne Feierabend'},
    {n:'„Dann überlege ich, was ich vergessen habe.“', i:'Sympathisch, folgenlos', w:{stamm:1}, p:3, a:'Es war der Termin mit Radio Eckfahne.', h:'Trainer grübelt auch in der Freizeit'}]},
  // nach dem Spiel
  derbysieg:{wann:'nach', prio:3, m:'r', such:x=>x.derby && x.d>0 ? {g:x.g.name} : null, text:d=>`Derbysieg gegen ${d.g}! Ich verstehe Sie kaum, hinter mir wird gesungen. Wem widmen Sie das?`, opt:[
    {n:'„Denen, die da singen.“', i:'Die Kurve vergisst dir das nicht', w:{kurve:5, stamm:2}, p:3, a:'Der Gesang wird lauter. Es ist jetzt ein Lied über dich, die zweite Strophe fehlt noch.', h:'Derbysieg für die Kurve'},
    {n:'„Der Mannschaft. Die war überragend.“', i:'Hebt die Moral', w:{moral:0.25}, p:1, a:'In der Kabine läuft das Interview auf voller Lautstärke, dreimal.', h:'„Überragende Mannschaft“'},
    {n:'„Dem Präsidenten und seinem Nachbarn.“', i:'Der Vorstand strahlt', w:{vorstand:4}, p:2, a:'Präsident Oltmanns hat seinem Nachbarn die Zeitung schon in den Briefkasten gesteckt. Aufgeschlagen.', h:'Präsident darf wieder zum Gartenzaun'}]},
  derbypleite:{wann:'nach', prio:3, m:'g', such:x=>x.derby && x.d<0 ? {g:x.g.name} : null, text:d=>`Derby verloren gegen ${d.g}. Meine Überschrift steht, mir fehlt nur noch Ihr Beitrag dazu.`, opt:[
    {n:'„Ich entschuldige mich bei den Fans.“', i:'Besänftigt die Fans, die Mannschaft fühlt sich vorgeführt', w:{kurve:5, stamm:3, moral:-0.1}, p:3, a:'Zündorf ändert die Überschrift. Sie ist jetzt eine Stufe kleiner.', h:'Entschuldigung nach der Derbypleite'},
    {n:'„Das Rückspiel kommt.“', i:'Hebt die Moral ein wenig', w:{moral:0.12, kurve:1}, p:0, schwein:5, a:'Es kommt. Ob es besser wird, steht nicht im Spielplan.', h:'Trainer sinnt auf Revanche'},
    {n:'„Der Schiedsrichter hat das Derby entschieden.“', i:()=>`Die Kurve tobt mit, der Verband verlangt ${tsdT(BALANCE.presse.strafe)}`, w:{kurve:6, vorstand:-2}, p:6, tu:S=>presseBuchen(S, 'Strafe wegen Schiedsrichterschelte', -BALANCE.presse.strafe), a:'Der Verband liest auch die Grätsche. Er abonniert sie sogar.', h:'„Der Schiri war’s!“'}]},
  klatsche:{wann:'nach', prio:3, m:'g', such:x=>x.d<=-4 ? {e:x.e} : null, text:d=>`${d.e}. Unsere Grafik hatte nicht genug Platz für alle Pfeile. Was war das?`, opt:[
    {n:'„Peinlich. Montag wird gelaufen.“', i:'Strafrunden: kostet Frische, die Fans sind besänftigt', w:{kurve:4, stamm:3, moral:-0.1, vorstand:1}, p:3, tu:S=>spielerVon(S,S.eigen).forEach(p=>{ p.frische = Math.max(0, p.frische-4); }), a:'Montag, 6 Uhr, Nieselregen. Gelaufen wurde. Gesprochen nicht.', h:'„Peinlich“: Trainer bittet zum Laufen'},
    {n:'„Die Mannschaft hat meinen vollen Rückhalt.“', i:'Hebt die Moral, die Fans verstehen es nicht', w:{moral:0.25, kurve:-3, stamm:-1}, p:-1, a:'Die Abwehr bedankt sich persönlich. Sie kommt fast vollzählig.', h:'Trainer stellt sich vor sein Team'},
    {n:'„Bis zur ersten Minute war es ordentlich.“', i:'Galgenhumor, Geschmackssache', w:{stamm:1, vorstand:-2, moral:0.08}, p:4, a:'Selbst Zündorf muss lachen. Der Präsident nicht.', h:'Bis zur ersten Minute lief es gut'}]},
  gala:{wann:'nach', prio:2, m:'r', such:x=>x.d>=4 ? {e:x.e} : null, text:d=>`${d.e}! Mir sind die Superlative ausgegangen. Haben Sie welche?`, opt:[
    {n:'„Weltklasse, alle elf.“', i:'Hebt die Moral', w:{moral:0.25}, p:2, a:'Der Ersatztorwart fragt, ob er mitgemeint ist.', h:'„Weltklasse, alle elf“'},
    {n:'„Wir haben noch Luft nach oben.“', i:'Beeindruckt den Vorstand', w:{vorstand:2, moral:-0.05}, p:0, schwein:5, a:'Die Mannschaft schaut nach oben. Da ist das Flutlicht.', h:'Nach Gala: Trainer sieht Luft nach oben'},
    {n:'„Die Fans haben zwei davon geschossen.“', i:'Die Fans fühlen sich gemeint', w:{kurve:3, stamm:3, familie:2}, p:2, a:'Zwei Fans melden sich und möchten in die Torjägerliste.', h:'Trainer verteilt Tore an die Tribüne'}]},
  rot:{wann:'nach', prio:2, m:'b', such:x=>{ const s = x.heim ? 0 : 1, k = (x.sp.ticker||[]).find(e=>e[1]==='karte' && e[4]!=='g' && e[2]===s), p = k && x.kader.find(p=>p.id===k[3]); return p ? {pid:p.id} : null; }, text:(d,S,p)=>`Der Platzverweis für ${presseName(p)}: Zu Recht?`, opt:[
    {n:'„Zu Recht. Er weiß das.“', i:'Fair, er nimmt es dir vielleicht übel', w:{vorstand:1, familie:2}, p:4, tu:(S,d,p)=>launeAendern([p],-0.5), a:'Er weiß es. Er hätte es trotzdem lieber nicht gelesen.', h:'Trainer nennt Platzverweis berechtigt'},
    {n:'„Ein Witz.“', i:()=>`Spieler und Kurve jubeln, der Verband verlangt ${tsdT(BALANCE.presse.strafe)}`, w:{kurve:4}, p:-1, tu:(S,d,p)=>{ launeAendern([p],1); presseBuchen(S, 'Strafe wegen Schiedsrichterschelte', -BALANCE.presse.strafe); }, a:'Der Verband fand ihn nicht komisch.', h:'„Ein Witz“: Trainer wütet gegen Platzverweis'},
    {n:'„Ich habe mir gerade die Schuhe gebunden.“', i:'Klassiker, folgenlos', w:{}, p:-2, schwein:5, a:'Du trägst Slipper.', h:'Trainer hat nichts gesehen'}]},
  held:{wann:'nach', prio:2, m:'r', such:x=>{ const je = {}; x.sp.tore.forEach(t=>{ je[t[1]] = (je[t[1]]||0)+1; }); const p = x.kader.find(p=>je[p.id]>=3); return p ? {pid:p.id, n:je[p.id]} : null; }, text:(d,S,p)=>`${presseName(p)} trifft ${d.n===3 ? 'dreimal' : `${d.n} Mal`}! Was haben Sie dem ins Müsli getan?`, opt:[
    {n:'„Er ist im Moment nicht zu halten.“', i:'Er schwebt', w:{familie:2}, p:2, tu:(S,d,p)=>{ launeAendern([p],1); if(Math.random()<0.6) p.form = Math.min(3,p.form+1); }, a:'Er hat den Ball mit nach Hause genommen. Er liegt auf seinem Kopfkissen.', h:'Dreifacher Held ist nicht zu halten'},
    {n:'„Drei Tore schießt man nie allein.“', i:'Der Rest der Mannschaft freut sich', w:{moral:0.15}, p:1, a:'Die Vorlagengeber haben den Artikel ausgeschnitten.', h:'Trainer lobt die Männer hinter dem Helden'}]},
  blamage:{wann:'nach', prio:3, m:'g', such:x=>x.blamage ? {g:x.g.name, l:x.g.liga} : null, text:d=>`Pokal-Aus gegen ${d.g}, ${d.l}. Deren Linksverteidiger ist im Hauptberuf Dachdecker. Ihr Kommentar?`, opt:[
    {n:'„Respekt, die waren besser.“', i:'Anstand kommt bei den Familien an', w:{familie:4, stamm:1, vorstand:-1}, p:1, a:'Der Dachdecker bedankt sich und bietet einen Rabatt an.', h:'Trainer gratuliert dem Dachdecker'},
    {n:'„Das war unwürdig.“', i:'Die Kurve sieht es genauso, die Mannschaft schluckt', w:{kurve:4, moral:-0.2, vorstand:2}, p:4, a:'In der Kabine hört man die Dusche tropfen.', h:'„Unwürdig!“ Trainer rechnet ab'},
    {n:'„Jetzt können wir uns auf die Liga konzentrieren.“', i:'Der älteste Trost der Welt', w:{moral:0.1, stamm:-1}, p:-1, schwein:5, a:'Fünf Euro. Das Schwein wird langsam eng.', h:'Pokal-Aus: Trainer entdeckt die Liga'}]},
  saison:{wann:'nach', prio:3, m:'b', such:x=>x.sp.t===SPIELTAGE ? {p:x.platz} : null, text:d=>`Platz ${d.p}, die Saison ist vorbei. Welche Schulnote geben Sie sich?`, opt:[
    {n:'„Der Mannschaft eine Eins, mir eine Drei.“', i:'Die Mannschaft nimmt das mit in den Urlaub', w:{moral:0.3, stamm:2}, p:4, a:'Regina Tappe trägt die Noten ein. Versetzt wird, wer im Juli wiederkommt.', h:'Der Trainer gibt sich eine Drei'},
    {n:'„Eine Zwei. Mit Sternchen.“', i:'Der Vorstand mag Selbstvertrauen', w:{vorstand:2}, p:-1, a:'Auf die Frage nach dem Sternchen verweist du auf das nächste Jahr.', h:'Trainer benotet sich selbst mit Zwei'},
    {n:'„Noten verteilen wir bei uns im August.“', i:'Freundlich, folgenlos', w:{}, p:0, a:'Sie wünscht einen schönen Sommer und meint es so.', h:'Saisonfazit ohne Note'}]}};
const presseFrageDa = (S, f) => !!FRAGE[f.k] && (!f.d.pid || S.spieler.some(p=>p.id===f.d.pid && p.verein===S.eigen));
const presseBuchen = (S, text, betrag) => { vereinVon(S,S.eigen).konto += betrag; S.buchungen.push({t:S.spieltag, text, betrag, k:'Presse'}); };
// Ein Verein meldet sich nach einem Interview: üblicher Preis, wie jedes andere Gebot unter „Verkaufen“
function presseGebot(S, p, vid){
  const betrag = Math.round(marktwert(p)*zufall(...BALANCE.presse.gebotHoehe)/50000)*50000, v = vereinVon(S,vid);
  if(!fensterOffen(S) || istMensch(S,vid) || v.konto<betrag || p.leihe || p.ende || p.frei || (S.angebote||[]).some(a=>a.pid===p.id)) return false;
  (S.angebote = S.angebote||[]).push({pid:p.id, vid, betrag, t:S.spieltag});
  S.nachrichten.push({t:S.spieltag, text:`${v.name} hat Zeitung gelesen und bietet ${mioT(betrag)} für ${presseName(p)}.`, typ:'gebot'}); return true;
}

// ----- Einladungen -----
const presseAnfrage = S => { const P = S.presse, a = P && P.anfrage; if(!a) return null; while(a.i<a.fragen.length && !presseFrageDa(S, a.fragen[a.i])) a.i++; if(a.i>=a.fragen.length){ P.anfrage = null; return null; } return a; };
// Passende Fragen, die wichtigsten zuerst. Bei gleichem Gewicht die, die am längsten nicht dran war
function presseFragen(S, wann, x){
  const P = presseVon(S), jetzt = zeitNr(S);
  return mischen(Object.keys(FRAGE).filter(k=>FRAGE[k].wann===wann && (P.letzte[k]===undefined || jetzt-P.letzte[k]>=BALANCE.presse.ruhe)))
    .map(k=>({k, d:FRAGE[k].such(x)})).filter(f=>f.d).sort((a,b)=>FRAGE[b.k].prio-FRAGE[a.k].prio || (P.letzte[a.k]||0)-(P.letzte[b.k]||0));
}
function presseEinladen(S, wann, x){
  const P = presseVon(S), b = BALANCE.presse, l = presseFragen(S, wann, x), prio = l.length ? FRAGE[l[0].k].prio : 0, her = P.seit===undefined ? 99 : zeitNr(S)-P.seit;
  if(presseAnfrage(S) || !prio || her<b.abstand[prio] || Math.random()>=b.chance[prio]) return null;
  const n = wann==='nach' ? 1 : prio===3 ? 3 : 2, fragen = [l[0]];
  if(n>1) fragen.push(...l.slice(1).filter(f=>FRAGE[f.k].prio<=1 && !(f.k==='stichelei' && ['derby','aussen','serie'].includes(l[0].k))).sort((a,c)=>FRAGE[a.k].prio-FRAGE[c.k].prio+Math.random()*1.5-0.75).slice(0,n-1));
  fragen.forEach(f=>{ P.letzte[f.k] = zeitNr(S); });
  P.seit = zeitNr(S); P.anfrage = {art:wann==='vor' ? 'pk' : 'iv', m:FRAGE[l[0].k].m, t:S.spieltag, fragen, i:0}; delete P.prot;
  return P.anfrage;
}
const presseTitel = a => a.art==='pk' ? 'Pressekonferenz' : `Interview mit ${MEDIUM[a.m].wer}`;
// Montag in der Trainingswoche. Liefert den Text der Einladung oder null
function presseWoche(S){
  const v = vereinVon(S,S.eigen), sp = spielAm(S, v, S.spieltag), T = presseVon(S).ton;
  for(const m in T) T[m] = Math.round((T[m] + (50-T[m])*BALANCE.presse.vergessen)*10)/10;
  const a = sp && presseEinladen(S, 'vor', presseLage(S, sp));
  return a ? `Pressekonferenz vor dem Spiel gegen ${vereinVon(S, sp.h===v.id ? sp.g : sp.h).name}. ${MEDIUM[a.m].wer} sitzt schon in der ersten Reihe.` : null;
}

// ----- Antworten -----
const antworten = (S, f) => FRAGE[f.k].opt.filter(o=>!o.nur || o.nur(S)).map(o=>({...o, i:typeof o.i==='function' ? o.i() : o.i}));
const fragenText = (S, f) => FRAGE[f.k].text(f.d, S, f.d.pid && S.spieler.find(p=>p.id===f.d.pid));
// Wendet eine Wirkung an und liefert, was sich wirklich geändert hat: [[Text, Vorzeichen]]
function presseWirken(S, w, m, dTon, tu){
  const v = vereinVon(S,S.eigen), f = fansVon(S,v), P = presseVon(S), kader = spielerVon(S,v.id), k = 0.8+P.ton[m]/250, folgen = [];
  const vor = {f:{...f}, moral:new Map(kader.map(p=>[p.id,p.moral])), form:new Map(kader.map(p=>[p.id,p.form])), v:vorstandVon(S).vertrauen, geld:v.konto};
  const fans = {}; for(const g in FANGRUPPE) if(w[g]) fans[g] = w[g]*k; fanGefuehl(f, fans);
  if(w.moral) launeAendern(kader, w.moral);
  if(w.vorstand) vertrauenAendern(S, w.vorstand, 'Auftritt in der Presse');
  if(tu) tu();
  if(dTon) tonAendern(S, m, dTon);
  const plus = (text, d) => { if(Math.abs(d)>=0.5) folgen.push([`${text} ${d>0 ? '+' : '−'}${Math.abs(Math.round(d))}`, Math.sign(d)]); };
  for(const g in FANGRUPPE) plus(FANGRUPPE[g].replace('Die ', ''), f[g]-vor.f[g]);
  const zaehlen = (alt, feld, name) => { const auf = kader.filter(p=>p[feld]>alt.get(p.id)).length, ab = kader.filter(p=>p[feld]<alt.get(p.id)).length, n = x => x===1 ? 'einem Spieler' : x+' Spielern';
    if(auf) folgen.push([`${name} steigt bei ${n(auf)}`, 1]); if(ab) folgen.push([`${name} sinkt bei ${n(ab)}`, -1]); };
  zaehlen(vor.moral, 'moral', 'Moral'); zaehlen(vor.form, 'form', 'Form');
  plus('Vorstand', S.vorstand.vertrauen-vor.v); plus(MEDIUM[m].name, dTon||0);
  if(v.konto!==vor.geld) folgen.push([`${v.konto<vor.geld ? '−' : '+'}${tsdT(Math.abs(v.konto-vor.geld))}`, Math.sign(v.konto-vor.geld)]);
  return folgen;
}
const VERDREHT = ['Trainer verliert die Nerven', 'Wirbel um Trainer-Auftritt', 'Was wollte er uns damit sagen?', 'Trainer redet sich um Kopf und Kragen', 'Ratlos am Mikrofon'];
function presseAntwort(S, i){
  const a = presseAnfrage(S), P = S.presse; if(!a || amSpieltag(S)) return 'Die Reporter sind schon weg.';
  const f = a.fragen[a.i], F = FRAGE[f.k], o = antworten(S, f)[i], p = f.d.pid && S.spieler.find(q=>q.id===f.d.pid); if(!o) return '';
  const q = fragenText(S, f); let text = o.a, h = o.h, w = o.w;
  // Ist die Grätsche sauer, dreht sie den Satz um
  const dreht = F.m==='g' && P.ton.g<BALANCE.presse.verdrehtAb && Math.random()<BALANCE.presse.verdreht;
  if(dreht){ w = {...w, stamm:(w.stamm||0)-2}; h = wahl(VERDREHT); text += ' Gedruckt wird etwas anderes, als du gesagt hast.'; }
  if(o.schwein) P.schwein += o.schwein;
  const folgen = presseWirken(S, w, F.m, o.p, o.tu && (()=>o.tu(S, f.d, p)));
  (P.prot = P.prot||[]).push({m:F.m, q, n:o.n, a:text, f:folgen}); P.protT = S.spieltag;
  if(a.i===0 || dreht) presseMelden(S, F.m, h, dreht ? 'So hast du das nie gesagt. Steht jetzt aber da.' : text, p && p.id);
  a.i++; presseAnfrage(S);
  return '';
}
// Niemand geht hin: absagen oder den Anpfiff erreichen
const VERTRETUNG = ['Zeugwart Pahl ist eingesprungen und hat alle Fragen mit „Tja“ beantwortet.', 'Dein Co-Trainer hat übernommen und nach vier Minuten versehentlich die Aufstellung vom letzten Jahr vorgelesen.', 'Frau Behrens hat eine Erklärung verlesen. Es war die Hausordnung, aber niemand hat gefragt.', 'Busfahrer Lüdemann hat sich vor die Mikrofone gesetzt. Er hatte überraschend viel zu sagen, vor allem über die A 7.'];
function presseAbsagen(S){
  const a = presseAnfrage(S); if(!a) return '';
  S.presse.anfrage = null; tonAendern(S, a.m, -BALANCE.presse.absage);
  return a.art==='pk' ? wahl(VERTRETUNG) : `${MEDIUM[a.m].wer} hat gewartet. Lange.`;
}
// Vor dem Anpfiff eines Ligaspiels verfällt, was offen ist
function presseAnpfiff(S){ if(!presseAnfrage(S)) return; const text = presseAbsagen(S); S.nachrichten.push({t:S.spieltag, text:`Presse: ${text}`, typ:'presse'}); }

// ----- Selbst zum Hörer greifen, alle paar Spieltage -----
const RUF = {
  team:{n:'Die Mannschaft loben', i:'Hebt die Moral', m:'r', w:{moral:0.15}, a:'Radio Eckfahne sendet das Lob zwischen Wetter und Staumeldung. In der Kabine wird es trotzdem gehört.', h:'Trainer lobt seine Mannschaft, einfach so'},
  fans:{n:'Die Fans aufrufen', i:'Hilft bei Kurve und Stammpublikum', m:'b', w:{kurve:3, stamm:3}, a:'Der Tagesbote druckt den Aufruf neben die Traueranzeigen. Alle lesen ihn.', h:'„Wir brauchen euch am Samstag“'},
  ansage:{n:'Den nächsten Sieg ankündigen', i:'Hebt die Moral. Klappt es, feiern dich alle, sonst wird es peinlich', m:'g', w:{moral:0.15, kurve:2}, p:4, da:S=>ansageMoeglich(S) && !!spielAm(S, vereinVon(S,S.eigen), S.spieltag), tu:ansagen, a:'Zündorf ist nach zwei Minuten da. Er war zufällig auf dem Parkplatz.', h:'„Den nächsten Sieg holen wir“'},
  geld:{n:'Verstärkung fordern', i:'Einmal je Saison. Kostet Vertrauen, dafür rückt der Vorstand vielleicht Geld heraus', m:'b', w:{stamm:3, kurve:2}, p:2, da:S=>fensterOffen(S) && S.spieltag<=SPIELTAGE && presseVon(S).geld!==S.saison && !vorstandSperre(S), tu:S=>{ presseVon(S).geld = S.saison; const gibt = Math.random()<(vorstandVon(S).vertrauen-20)/100; vertrauenAendern(S, -BALANCE.presse.fordern, 'Verstärkung über die Zeitung gefordert'); if(gibt) vorstandBuchen(S, 'Zuschuss nach Zeitungsbericht', vorstandGeld(S, BALANCE.presse.zuschuss)); }, a:'Der Präsident liest es beim Frühstück. Das Ei wird kalt.', h:'Trainer verlangt neue Spieler'},
  fenster:{n:'Einen Verkaufskandidaten anpreisen', i:'Wahrscheinlich meldet sich ein Verein mit einem Gebot', m:'g', w:{}, p:3, da:S=>fensterOffen(S) && presseSchaufenster(S).length>0, tu:S=>{ const p = wahl(presseSchaufenster(S)), l = S.vereine.filter(v=>!istMensch(S,v.id) && v.konto>marktwert(p) && spielerVon(S,v.id).length<26); if(l.length && Math.random()<BALANCE.presse.gebot) presseGebot(S, p, wahl(l).id); }, a:'Zündorf schreibt einen Artikel, nach dem du ihn fast selbst behalten würdest.', h:'Ein Schnäppchen? Trainer schwärmt vom Verkaufskandidaten'}};
const presseSchaufenster = S => spielerVon(S,S.eigen).filter(p=>p.vk && !p.leihe && !p.ende && !p.frei && !(S.angebote||[]).some(a=>a.pid===p.id));
const rufWarten = S => { const r = presseVon(S).ruf; return r===undefined ? 0 : Math.max(0, BALANCE.presse.rufAbstand-(zeitNr(S)-r)); };
function presseRufen(S, k){
  const R = RUF[k], P = presseVon(S); if(!R || rufWarten(S) || amSpieltag(S) || S.spieltag>SPIELTAGE || R.da && !R.da(S)) return 'Das geht gerade nicht.';
  P.ruf = zeitNr(S); const folgen = presseWirken(S, R.w, R.m, R.p===undefined ? 2 : R.p, R.tu && (()=>R.tu(S)));
  P.prot = [{m:R.m, n:R.n, a:R.a, f:folgen}]; P.protT = S.spieltag; presseMelden(S, R.m, R.h, R.a); return '';
}

// ----- Schlagzeile nach jedem Ligaspiel -----
// {V} eigener Verein, {G} Gegner, {E} Ergebnis mit den Toren des Siegers zuerst, {N} Platz, {P} eigener Torschütze, {S} Länge der Serie. Je Medium eine Liste, fehlt es, schreibt ein anderes
const BLATT = {
  wort:{g:['Er hat es gesagt, er hat es getan!', 'Prophet auf der Trainerbank'], b:['Angekündigt und eingelöst: {E} gegen {G}'], r:['Der Trainer sagt Siege voraus. Hörer fragen nach Lottozahlen']},
  maul:{g:['Große Klappe, nichts dahinter', 'Vom Sieg geredet, von {G} belehrt'], b:['Ankündigung und Ergebnis lagen auseinander'], r:['Der versprochene Sieg kommt später. Wie die Bahn']},
  derbyplus:{g:['Die Stadt gehört uns!', 'Derbysieger! {G} braucht heute keine Zeitung'], b:['Verdienter Derbysieg gegen {G}'], r:['Derbysieg! Unser Reporter ist heiser und glücklich']},
  derbyminus:{g:['Derby verloren, Montag fällt aus', '{G} lacht. Und wir?'], b:['Das Derby geht verloren, der Kaffee im Pressezentrum war gut'], r:['Derbypleite: Wir spielen heute nur leise Musik']},
  gala:{g:['{E}! {G} sucht noch den Ball', 'Abrissbirne {V}'], b:['Eine Lehrstunde: {E} gegen {G}', 'So schön kann Samstag sein'], r:['{E}! Die Anzeigetafel musste gekühlt werden']},
  klatsche:{g:['Aua!', 'Das Debakel in Bildern (Seiten 2 bis 9)', '{G} bedankt sich für das Schützenfest'], b:['Ein Nachmittag zum Vergessen: {E} für {G}', 'Defensive sucht noch nach Worten'], r:['{E} für {G}. Wir kommen nun zum Wetter']},
  spitze:{g:['Platz 1! Bitte nicht wecken', 'Ganz oben! Sauerstoff wird knapp'], b:['{V} führt die Tabelle an', 'Tabellenführer, und zwar mit Recht'], r:['Tabellenführung! Der Rathausplatz fragt nach Terminen im Mai']},
  serie:{g:['Sieg Nummer {S} am Stück! Wer stoppt das?', 'Sie können es einfach nicht lassen'], b:['{V} gewinnt zum {S}. Mal in Folge'], r:['Schon wieder gewonnen. Uns gehen die Jubellieder aus']},
  krise:{g:['Wann platzt hier der Knoten? Oder jemand?', '{S} Spiele ohne Sieg: Tick, tack, Trainer', 'Zitterwochen'], b:['{V} wartet weiter auf einen Sieg', '{S} Spiele sieglos: Ein Verein übt Geduld'], r:['Wieder kein Sieg. Eine Hörerin hat Kuchen gebacken, zum Trost']},
  keller:{g:['Kellerkinder! Hat jemand Licht?', 'Platz {N}: Tiefer geht es kaum'], b:['Platz {N}, und der Blick geht nach unten'], r:['Platz {N}. Wir bleiben trotzdem auf Sendung']},
  siegheld:{g:['{P} macht’s!', 'Danke, {P}!'], b:['{P} trifft, {V} gewinnt {E}'], r:['{P} trifft, der Kommentator trifft das Mikrofon']},
  sieg:{g:['Drei Punkte, fertig, Feierabend'], b:['{V} schlägt {G} mit {E}', 'Arbeitssieg gegen {G}'], r:['Gewonnen! Und das Mikrofon hat auch funktioniert']},
  remis:{g:['Unentschieden. Wie der Gesichtsausdruck des Trainers', 'Ein Punkt! Kann man essen, macht nicht satt'], b:['{V} und {G} trennen sich {E}', '{E}: Beide Seiten hätten gern mehr gehabt'], r:['{E}. Es war Fußball, und es ist vorbei']},
  nied:{g:['Nix zu holen gegen {G}', 'Null Punkte, viele Ausreden'], b:['{V} verliert gegen {G}', '{G} war an diesem Tag besser'], r:['Verloren. Aber die Bratwurst war hervorragend']}};
function presseBlatt(S, x, wort){
  const P = presseVon(S), d = x.d, k = wort || (x.derby && d ? (d>0 ? 'derbyplus' : 'derbyminus') : d>=4 ? 'gala' : d<=-4 ? 'klatsche' : d>0 && x.platz===1 && x.t>4 && Math.random()<0.5 ? 'spitze' : x.siege>=3 ? 'serie' : x.sieglos>=4 ? 'krise' : d<0 && x.platz>sicherBis(ligaKey(x.S)) && x.t>6 ? 'keller' : d>0 ? (Math.random()<0.6 ? 'siegheld' : 'sieg') : d<0 ? 'nied' : 'remis');
  const eigene = x.sp.tore.filter(t=>x.kader.some(p=>p.id===t[1])), held = eigene.length ? x.kader.find(p=>p.id===eigene[eigene.length-1][1]) : null, art = k==='siegheld' && !held ? 'sieg' : k;
  const schon = new Set(P.blatt.map(b=>b.h)), werte = {V:x.v.name, G:x.g.name, E:x.e, N:x.platz, S:d>0 ? x.siege : x.sieglos, P:held ? held.name : ''}, voll = h => h.replace(/\{(\w)\}/g, (_, y)=>werte[y]);
  const alle = Object.entries(BLATT[art]).flatMap(([m,l])=>l.map(h=>[m, voll(h)])), neu = alle.filter(y=>!schon.has(y[1])), [m, h] = wahl(neu.length ? neu : alle), ton = P.ton[m];
  // Die Unterzeile verrät, wie das Medium zu dir steht
  const u = d>0 ? (ton>=60 ? ['Der Trainer hat daran erheblichen Anteil, findet unsere Redaktion.', 'Kluge Einstellung, kluge Aufstellung, kluger Mann.'] : ton<42 ? ['Trotz des Trainers, sagen Kritiker. Also wir.', 'Glück gehört dazu, hier sogar mehr als üblich.'] : ['Die Mannschaft war wach, der Gegner nicht durchgehend.', 'Die Bratwurst war rechtzeitig fertig, das Spiel auch.'])
    : d<0 ? (ton>=60 ? ['Am Trainer lag es nicht, da ist sich unsere Redaktion einig.', 'Der Matchplan war gut. Es hatte ihn nur niemand dabei.'] : ton<42 ? ['Unsere Leser stellen die Trainerfrage. Wir haben sie darum gebeten.', 'Der Trainer schaute zu. Mehr war nicht zu erkennen.'] : ['Phasenweise ordentlich. Die Phasen waren kurz.', 'Der Gegner nahm die Einladung dankend an.'])
    : ton>=60 ? ['Ein Punkt der Moral, und die hat der Trainer.'] : ton<42 ? ['Mutlos, sagt unser Reporter. Er war bis zur Pause da.'] : ['Leistungsgerecht, das Wort haben wir lange nicht benutzt.'];
  presseMelden(S, m, h, wahl(u), art==='siegheld' ? held.id : null, x.sp.t);
}
// Nach dem Ligaspiel des aktiven Managers, am Ende der Abrechnung
function presseSpieltag(S, sp){
  const P = presseVon(S), b = BALANCE.presse, v = vereinVon(S,S.eigen), x = presseLage({...S, letzterSpieltag:sp.t}, sp), A = P.ansage; x.S = S;
  x.d = heimAus(sp, v.id); x.e = `${Math.max(sp.th,sp.tg)}:${Math.min(sp.th,sp.tg)}`; let wort = null;
  if(A){ delete P.ansage;
    if(A.t===sp.t && x.d!==0){ const e = 1/(1+Math.exp(-(v.niveau-x.g.niveau+(x.heim ? 3 : -3))/6)), lohn = 2*(1-e); // gegen einen Außenseiter ist die Ansage billig
      const f = x.d>0 ? presseWirken(S, {kurve:b.ansage*lohn, stamm:b.ansage*lohn, vorstand:b.ansage*0.6*lohn}, 'g', 3) : presseWirken(S, {kurve:-b.pleite, stamm:-b.pleite, vorstand:-b.pleite*0.7}, 'g', -2);
      wort = x.d>0 ? 'wort' : 'maul';
      S.nachrichten.push({t:sp.t, text:`${x.d>0 ? 'Angekündigt und gewonnen. Man sieht dich in der Stadt mit anderen Augen' : 'Du hattest den Sieg angekündigt. Man erinnert dich daran, auch an der Tankstelle'} (${f.map(y=>y[0]).join(', ')}).`, typ:'presse'}); } }
  presseBlatt(S, x, wort);
  const stimmung = ((P.ton.b+P.ton.g+P.ton.r)/3-50)/50*b.stimmung; fanGefuehl(fansVon(S,v), alleGruppen(stimmung));
  if(!(S.vorstand && S.vorstand.entlassen) && presseEinladen(S, 'nach', x)) S.nachrichten.push({t:sp.t, text:`${MEDIUM[P.anfrage.m].wer} bittet um ein Interview.`, typ:'presseruf'});
}
// Nach einem Pokal-Aus gegen einen unterklassigen Verein
function pressePokal(S, sp, raus){
  const v = vereinVon(S,S.eigen), g = vereinVon(S, sp.h===v.id ? sp.g : sp.h); if(!raus || !klein(g) || S.vorstand && S.vorstand.entlassen) return;
  const x = presseLage(S, sp); x.blamage = true; x.d = -1; x.e = `${Math.max(sp.th,sp.tg)}:${Math.min(sp.th,sp.tg)}`;
  presseMelden(S, 'g', `Pokal-Blamage ${x.heim ? 'gegen' : 'bei'} ${g.name}`, `Der Gegner spielt ${g.liga} und hat Montag Frühschicht.`);
  if(presseEinladen(S, 'nach', x)) S.nachrichten.push({t:S.spieltag, text:`${MEDIUM[S.presse.anfrage.m].wer} bittet um ein Interview.`, typ:'presseruf', pk:1});
}
// Beim Verkauf: Hattest du ihn für unverkäuflich erklärt? Liefert einen Satz für die Meldung
function presseWortbruch(S, v, p){
  const P = feldVon(S, v.id, 'presse'); if(!P || !P.wort || P.wort[p.id]!==S.saison) return '';
  delete P.wort[p.id]; const w = BALANCE.presse.wortbruch; fanGefuehl(fansVon(S,v), alleGruppen(-w)); for(const m in P.ton) P.ton[m] = Math.max(0, P.ton[m]-w);
  P.blatt.push({t:S.spieltag, m:'g', h:`„Unverkäuflich“: ${p.name} ist weg`, u:'Wir haben das Zitat aufgehoben. Mit Datum.', pid:p.id});
  return ' Du hattest ihn öffentlich für unverkäuflich erklärt. Zündorf hat das Zitat noch.';
}
function presseSaison(S){ // Saisonwechsel
  const P = S.presse; if(!P) return;
  if(P.schwein) S.nachrichten.push({t:0, text:`Das Phrasenschwein ist geschlachtet, ${P.schwein} € aus deinen Pressekonferenzen. Frau Behrens hat davon Kuchen gekauft. ${P.schwein>=40 ? 'Er reicht bis Mittwoch.' : 'Ein kleiner Kuchen. Für nächstes Jahr ist mehr drin.'}`, typ:'presse'});
  P.anfrage = null; P.schwein = 0; P.wort = {}; P.blatt = []; delete P.ansage; delete P.prot;
}
