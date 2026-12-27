// ================= Ansehen und Niveau der Vereine ohne Oberfläche =================
// v.ansehen: Ruf des Vereins. Danach richten sich Sponsoren, Zuschauer, Kredit und die Lust neuer Spieler. Ändert sich nach jeder Saison mit dem Tabellenplatz.
// v.niveau: Klasse von Unterbau und Nachwuchs. Danach richten sich Talente, Ersatzspieler der Computervereine und was die Fans erwarten. Folgt dem Ansehen langsam.
// Bei Bedarf angelegt, ohne neue Formatnummer: v.herkunft (Ansehen beim ersten Anpfiff), v.ruf (Verlauf [[Saison, Ansehen, Niveau]]), S.niveauStufen
const ansehenRang = (S, vid) => { const v = vereinVon(S, vid); return 1 + S.vereine.filter(x=>x.ansehen>v.ansehen).length; };
function ansehenAnlegen(S){
  if(S.niveauStufen) return;
  S.vereine.forEach(v=>{ v.niveau = v.niveau||65; });
  S.niveauStufen = S.vereine.map(v=>v.niveau).sort((a,b)=>b-a); // so verteilt sich das Niveau in der Liga, für immer: Einer steigt nur, wenn andere fallen
  const [oben, unten] = [S.niveauStufen[0], S.niveauStufen.at(-1)], spanne = BALANCE.ansehen.oben-BALANCE.ansehen.unten;
  S.vereine.forEach(v=>{ v.herkunft = Math.round(BALANCE.ansehen.unten + (oben>unten ? (v.niveau-unten)/(oben-unten) : 0.5)*spanne); });
}
// Wohin das Ansehen nach einer Saison auf diesem Platz geht. Ein Teil des Ziels ist die Herkunft: Große Vereine zehren lange vom alten Glanz, kleine müssen sich ihren Ruf jedes Jahr neu verdienen
function ansehenNach(S, v, platz){
  ansehenAnlegen(S);
  const b = BALANCE.ansehen, ziel = (b.oben - (b.oben-b.unten)*(platz-1)/(S.vereine.length-1))*(1-b.herkunft) + v.herkunft*b.herkunft;
  return Math.round(begrenzt(v.ansehen + begrenzt((ziel-v.ansehen)*b.tempo, -b.sprung, b.sprung) + (platz===1 ? b.meister : 0), b.min, b.max));
}
// Nach der Saison, für alle Vereine. Liefert je Verein {alt, neu, platz, nalt, nneu}
function ansehenSaison(S, tab){
  ansehenAnlegen(S);
  const wandel = {};
  S.vereine.forEach(v=>{ const platz = platzVon(tab, v.id); wandel[v.id] = {alt:v.ansehen, neu:ansehenNach(S, v, platz), platz, nalt:v.niveau}; });
  S.vereine.forEach(v=>{ v.ansehen = wandel[v.id].neu; });
  niveauSaison(S);
  S.vereine.forEach(v=>{ wandel[v.id].nneu = v.niveau; v.ruf = [...(v.ruf||[[S.saison-1, wandel[v.id].alt, wandel[v.id].nalt]]), [S.saison, v.ansehen, v.niveau]].slice(-BALANCE.ansehen.verlauf); });
  return wandel;
}
// Das Niveau nähert sich der Stufe, die zum Rang im Ansehen gehört. Die Summe der Liga bleibt gleich
function niveauSaison(S){
  const b = BALANCE.ansehen, summe = () => S.vereine.reduce((a,v)=>a+v.niveau,0), soll = S.niveauStufen.reduce((a,x)=>a+x,0);
  S.vereine.slice().sort((x,y)=>y.ansehen-x.ansehen || y.niveau-x.niveau).map((v,i)=>[v, S.niveauStufen[i]===undefined ? v.niveau : S.niveauStufen[i]])
    .forEach(([v,ziel])=>{ v.niveau += begrenzt((ziel-v.niveau)*b.niveauTempo, -b.niveauSprung, b.niveauSprung); });
  const rest = (soll-summe())/S.vereine.length;
  S.vereine.forEach(v=>{ v.niveau = Math.round((v.niveau+rest)*100)/100; });
}
// Zeilen für den Bericht zum Saisonwechsel
function ansehenBericht(S, vid, wandel){
  const {alt, neu, platz, nalt, nneu} = wandel[vid], name = id => vereinVon(S,id).name, zeilen = [neu===alt ? `Platz ${platz} bestätigt euren Ruf, das Ansehen bleibt bei ${neu}.`
    : neu>alt ? `Platz ${platz} spricht sich herum: Das Ansehen steigt von ${alt} auf ${neu}. Sponsoren, Fans und neue Spieler merken das.`
    : `Platz ${platz} kratzt am Ruf: Das Ansehen sinkt von ${alt} auf ${neu}. Sponsoren bieten etwas weniger.`];
  if(nneu-nalt>=0.3) zeilen.push('Auch die Eltern der Talente lesen Zeitung: Im neuen Jahrgang stehen bessere Jungs auf dem Platz.');
  else if(nneu-nalt<=-0.3) zeilen.push('Beim Nachwuchs merkt man es auch: Die besten Jungs aus der Gegend spielen jetzt eher woanders vor.');
  const andere = S.vereine.filter(v=>v.id!==vid).map(v=>[v.id, wandel[v.id].neu-wandel[v.id].alt]).sort((a,b)=>b[1]-a[1]), [auf, ab] = [andere[0], andere.at(-1)];
  if(auf[1]>=3) zeilen.push(`Im Kommen: ${name(auf[0])} (Ansehen ${wandel[auf[0]].alt} auf ${wandel[auf[0]].neu}).`);
  if(ab[1]<=-3) zeilen.push(`Auf dem absteigenden Ast: ${name(ab[0])} (Ansehen ${wandel[ab[0]].alt} auf ${wandel[ab[0]].neu}).`);
  return zeilen;
}
