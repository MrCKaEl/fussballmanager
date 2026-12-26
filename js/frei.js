// ================= Ablösefreie Wechsel zum Vertragsende, ohne Oberfläche =================
// Nach dem 17. Spieltag darf jeder mit Spielern von Computervereinen verhandeln, deren Vertrag im Sommer endet. Wer unterschreibt,
// trägt p.frei = {nach: Verein, gehalt, bis: Vertragsende, hand} und wechselt in neueSaison. Bis dahin spielt er weiter für seinen Verein.
// Die Gespräche gehören dem Manager (S.freigespraeche, je Spieler-ID), p.frei hängt am Spieler und gilt für alle.
// Computervereine verlängern oder werben ab, einmal gehäuft zur Winterpause (freieWelle) und danach jede Woche (freieWoche).
const freiZeit = S => S.spieltag>=BALANCE.frei.ab;
const vertragEndet = (S, p) => p.vertragBis<=S.saison && !p.ende;
// Ist der nächste mögliche Wechsel erst im Sommer, ergibt eine Ablöse keinen Sinn mehr
const nurAbloesefrei = (S, p) => !!p.frei || (freiZeit(S) && vertragEndet(S, p) && (!fensterOffen(S) || S.spieltag>SPIELTAGE));
const freiZugaenge = (S, vid) => S.spieler.filter(p=>p.frei && p.frei.nach===vid);
const freiZuHaben = (S, p) => freiZeit(S) && vertragEndet(S, p) && !p.frei && !p.leihe && !istMensch(S, p.verein);
// Übliches Handgeld: Anteil am Marktwert, der mit der Stärke steigt
const freiHandgeld = p => { const b = BALANCE.frei; return Math.max(20000, Math.round(marktwert(p)*begrenzt(b.handgeld + (p.staerke-60)*b.handgeldJeStaerke, b.handgeldMin, b.handgeldMax)/10000)*10000); };
const freiGespraech = (S, pid) => (S.freigespraeche||{})[pid];
// Kader der neuen Saison ohne alle, die im Sommer sicher oder voraussichtlich gehen
const kaderImSommer = S => S.spieler.filter(p=>(p.leihe ? p.leihe.von : p.verein)===S.eigen && !vertragEndet(S, p) && !p.ende && !p.frei).length + (S.vorvertraege||[]).length + freiZugaenge(S, S.eigen).length;

// Warum gerade keine Verhandlung möglich ist, sonst leer
function freiHindernis(S, p){
  const b = BALANCE.frei, g = freiGespraech(S, p.id);
  if(p.frei) return p.frei.nach===S.eigen ? `Er hat bei dir unterschrieben und kommt zur neuen Saison ablösefrei.` : `Er hat bei ${vereinVon(S,p.frei.nach).name} unterschrieben und wechselt im Sommer ablösefrei.`;
  if(istMensch(S, p.verein)) return 'Transfers zwischen Mitspielern gibt es nicht.';
  if(!vertragEndet(S, p)) return 'Sein Vertrag läuft weiter.';
  if(alleVorvertraege(S).some(x=>x.pid===p.id)) return 'Er hat schon bei einem anderen Verein unterschrieben.';
  if(p.leihe) return 'Er ist gerade ausgeliehen. Über seine Zukunft spricht er erst nach der Leihe.';
  if(!freiZeit(S)) return `Sein Vertrag endet im Sommer. Ab der Winterpause kannst du mit ihm über einen ablösefreien Wechsel verhandeln, falls er bis dahin nicht verlängert.`;
  if(g && g.phase==='aus') return 'Sein Berater will in dieser Saison nicht mehr mit dir reden.';
  if(freiZugaenge(S, S.eigen).length>=b.maxZugaenge) return `Du hast schon ${b.maxZugaenge} ablösefreie Zugänge für den Sommer. Mehr gibt es je Saison nicht.`;
  if(kaderImSommer(S)>=BALANCE.kaderMax) return `Dein Kader für die neue Saison ist schon voll (${BALANCE.kaderMax} Spieler).`;
  if(interesse(S, p)<b.interesseMin) return `Er will sich deinem Verein nicht anschließen (Wechselwille ${Math.round(interesse(S,p)*100)} %).`;
  return '';
}
function freiBeginnen(S, pid){
  const p = S.spieler.find(x=>x.id===pid), b = BALANCE.frei; if(!p || amSpieltag(S)) return 'Das geht gerade nicht.';
  const nein = freiHindernis(S, p); if(nein) return nein;
  const G = S.freigespraeche || (S.freigespraeche = {}); if(G[pid]) return '';
  const i = interesse(S, p), konk = Math.random() < begrenzt(b.konkurrenz + (p.staerke-65)*b.konkurrenzJeStaerke, 0.1, 0.8);
  const g = G[pid] = {phase:'offen', konk, geduld:b.geduld+(i>0.6?1:0), jahre:p.alter>=30 ? 3 : p.alter<=22 ? 2 : 3,
    gehalt:Math.round(gehaltFuer(p.staerke)*(b.gehalt+0.45*(1-i))*zufall(0.95,1.1)/5000)*5000, hand:Math.max(20000, Math.round(freiHandgeld(p)*zufall(0.85,1.2)/10000)*10000), log:[]};
  g.log.push(['b', `„Ablöse fällt keine an, das wissen Sie zu schätzen. Mein Mandant will ${tsdT(g.gehalt)} im Jahr, ${tsdT(g.hand)} Handgeld und ${g.jahre} Jahre Vertrag.${konk?' Sie sind übrigens nicht der einzige Interessent.':''}“`]);
  return '';
}
function freiBieten(S, pid, gehalt, jahre, hand){
  const p = S.spieler.find(x=>x.id===pid), g = freiGespraech(S, pid), ich = vereinVon(S, S.eigen), b = BALANCE.frei;
  if(!p || !g || amSpieltag(S)) return 'Das geht gerade nicht.';
  const nein = freiHindernis(S, p); if(nein) return nein;
  if(hand>freiesGeld(S)) return 'Das Handgeld übersteigt dein freies Geld.';
  g.log.push(['i', `Du bietest ${tsdT(gehalt)} im Jahr, ${jahre} ${jahre===1?'Jahr':'Jahre'} und ${hand?`${tsdT(hand)} Handgeld`:'kein Handgeld'}.`]);
  const lz = -Math.abs(jahre-g.jahre)*0.04, wert = gehalt/g.gehalt + (hand-g.hand)/g.gehalt*b.handgeldZaehlt + lz;
  if(wert >= 1 - zufall(0,0.03)){
    if(hand){ ich.konto -= hand; S.buchungen.push({t:S.spieltag, text:`Handgeld ${p.vorname} ${p.name}`, betrag:-hand, k:'Transfers'}); }
    delete S.freigespraeche[pid];
    freiUnterschreiben(S, p, ich.id, gehalt, jahre, hand);
    S.nachrichten.push({t:S.spieltag-1, text:`Ablösefrei: ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt zur neuen Saison von ${vereinVon(S,p.verein).name}.`, typ:'markt'});
    return `Einigung! ${p.vorname} ${p.name} kommt zur neuen Saison ablösefrei und unterschreibt bis ${p.frei.bis}.`;
  }
  g.geduld -= wert<0.85 ? 2 : 1;
  if(g.konk && Math.random()<b.konkurrenzSchnell){ const ziel = freiZiel(S, p);
    if(ziel){ freiUnterschreiben(S, p, ziel.id); g.phase = 'aus'; g.log.push(['x', `Zu spät: ${p.name} unterschreibt bei ${ziel.name}.`]); return `${ziel.name} war schneller.`; } }
  if(g.geduld<=0){ g.phase = 'aus'; g.log.push(['b', '„Das führt zu nichts. Wir sprechen mit anderen Vereinen.“']); return 'Der Berater bricht ab.'; }
  g.gehalt = Math.round((g.gehalt - Math.max(0, g.gehalt-gehalt)*zufall(0.15,0.35))/5000)*5000;
  g.hand = Math.round((g.hand - Math.max(0, g.hand-hand)*zufall(0.15,0.35))/10000)*10000;
  const tipp = Math.abs(jahre-g.jahre)>=2 ? ` Und bei der Laufzeit denkt er an ${g.jahre} Jahre.` : '';
  g.log.push(['b', `„${wert<0.85?'Da liegen wir weit auseinander.':'Wir nähern uns.'} ${tsdT(g.gehalt)} im Jahr und ${tsdT(g.hand)} Handgeld.${tipp}${g.geduld===1?' Letzte Chance.':''}“`]);
  return 'Der Berater fordert nach.';
}
// Unterschrift, bei wem auch immer. Ab jetzt ist der Spieler für alle anderen vom Markt
function freiUnterschreiben(S, p, nach, gehalt, jahre, hand){
  const ziel = vereinVon(S, nach);
  freiMelden(S, p, `${p.vorname} ${p.name} wechselt im Sommer ablösefrei zu ${ziel.name}.`, nach);
  p.frei = {nach, gehalt:gehalt||gehaltFuer(p.staerke), bis:S.saison+1+(jahre||ganz(1,3)), hand:hand||0}; p.vk = null;
  S.markt = (S.markt||[]).filter(e=>e.id!==p.id); S.leihmarkt = (S.leihmarkt||[]).filter(e=>e.id!==p.id);
}
// Nachricht an alle, die mit ihm verhandeln oder ihn auf der Merkliste haben
function freiMelden(S, p, text, ausser){
  S.manager.forEach((m,i)=>{ if(m.verein===ausser) return;
    const g = (feldVon(S, m.verein, 'freigespraeche')||{})[p.id], e = i===S.aktiv ? (S.markt||[]).find(x=>x.id===p.id) : null, vh = i===S.aktiv ? e && e.vh : m.daten.vhs[p.id];
    const redet = (g && g.phase==='offen') || (vh && vh.phase!=='aus' && (S.markt||[]).some(x=>x.id===p.id)), gemerkt_ = (feldVon(S, m.verein, 'merkliste')||[]).includes(p.id);
    if(redet) nachrichtAn(S, m.verein, `${text} Deine Verhandlung ist beendet.`, 'markt'); else if(gemerkt_) nachrichtAn(S, m.verein, `Von deiner Merkliste: ${text}`, 'markt'); });
}
// Welcher Computerverein nimmt ihn? Einer, zu dem seine Stärke passt und der noch Platz hat
function freiZiel(S, p){
  const b = BALANCE.frei, zu = {}; S.spieler.forEach(q=>{ if(q.frei) zu[q.frei.nach] = (zu[q.frei.nach]||0)+1; });
  const l = S.vereine.filter(v=>v.id!==p.verein && !istMensch(S, v.id) && (zu[v.id]||0)<b.maxZugaenge).map(v=>[Math.abs((v.niveau||65)-p.staerke)+zufall(0,8), v]).sort((x,y)=>x[0]-y[0]);
  return l.length ? l[0][1] : null;
}
function freiVerlaengern(S, p){
  freiMelden(S, p, `${p.vorname} ${p.name} verlängert bei ${vereinVon(S,p.verein).name}.`);
  p.vertragBis = S.saison+ganz(1,3); p.gehalt = gehaltFuer(p.staerke);
}
// Einmal je Saison zur Winterpause: Viele Vereine binden ihre Spieler noch schnell. still: ohne Meldungen, für ältere Spielstände
function freieWelle(S, still){
  if(!freiZeit(S) || S.freiWelle===S.saison) return;
  S.freiWelle = S.saison;
  const kader = kaderListen(S), vv = new Set(alleVorvertraege(S).map(x=>x.pid));
  S.spieler.filter(p=>freiZuHaben(S, p) && !vv.has(p.id)).forEach(p=>{ if(Math.random()<BALANCE.frei.winter[anfrageRolle(p, kader[p.verein])]) freiVerlaengern(S, p);
    else S.manager.forEach(m=>{ if((feldVon(S, m.verein, 'merkliste')||[]).includes(p.id)) nachrichtAn(S, m.verein, `Von deiner Merkliste: ${p.vorname} ${p.name} hat bei ${vereinVon(S,p.verein).name} nicht verlängert. Du kannst jetzt über einen ablösefreien Wechsel im Sommer verhandeln.`, 'markt'); }); });
  const n = S.spieler.filter(p=>freiZuHaben(S, p)).length;
  if(!still && n) S.manager.forEach(m=> nachrichtAn(S, m.verein, `Die Verträge von ${n} Spielern anderer Vereine enden im Sommer. Ab sofort darfst du mit ihnen über einen ablösefreien Wechsel verhandeln.`, 'markt'));
}
// Nach jedem Spieltag ab der Winterpause, vor marktAuffrischen
function freieWoche(S){
  if(!freiZeit(S)) return;
  if(S.freiWelle!==S.saison){ freieWelle(S); return; }
  const b = BALANCE.frei, kader = kaderListen(S), vv = new Set(alleVorvertraege(S).map(x=>x.pid));
  S.spieler.filter(p=>freiZuHaben(S, p) && !vv.has(p.id)).forEach(p=>{
    const umworben = S.manager.some(m=>{ const g = (feldVon(S, m.verein, 'freigespraeche')||{})[p.id]; return g && g.phase==='offen' && g.konk; }), r = Math.random(), bleibt = b.woche[anfrageRolle(p, kader[p.verein])];
    if(r<bleibt) freiVerlaengern(S, p);
    else if(r<bleibt+(umworben ? b.abwerbenKonkurrenz : b.abwerben)){ const ziel = freiZiel(S, p); if(ziel) freiUnterschreiben(S, p, ziel.id); }
  });
}
// Saisonwechsel, direkt nach dem Hochzählen der Saison: Alle Unterschriften werden vollzogen. Liefert je Manager-Verein die Zugänge als Text
function freieVollziehen(S){
  const zugang = {}, verloren = []; S.manager.forEach(m=> zugang[m.verein] = []);
  S.spieler.filter(p=>p.frei).forEach(p=>{
    const f = p.frei, alt = vereinVon(S, p.verein), neu = vereinVon(S, f.nach); delete p.frei;
    if(alt.id===neu.id){ p.vertragBis = f.bis; p.gehalt = f.gehalt; return; }
    alt.elf = alt.elf.filter(id=>id!==p.id); if(!istMensch(S, alt.id)) verloren.push([alt, p.pos]);
    Object.assign(p, {verein:neu.id, gehalt:f.gehalt, vertragBis:f.bis, stamm:0, bank:0, vk:null, versprechen:null, moral:Math.min(3, p.moral+1)});
    if(zugang[neu.id]){ zugang[neu.id].push(`${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt ablösefrei von ${alt.name}, Vertrag bis ${p.vertragBis}.`); mitManager(S, managerIdx(S, neu.id), ()=>fansZugang(S, neu, p)); }
  });
  // Erst wenn alle gewechselt sind, steht fest, wo jemand fehlt
  verloren.forEach(([v, pos])=>{ const k = spielerVon(S, v.id), soll = Object.values(BALANCE.kaderPlan).reduce((a,x)=>a+x,0);
    if(k.filter(p=>p.pos===pos).length<BALANCE.kaderPlan[pos] || k.length<soll){ const n = neuerSpieler(S, pos, v.niveau-5, ganz(18,20), v.id); n.vertragBis = S.saison+3; S.spieler.push(n); } });
  jederManager(S, ()=>{ delete S.freigespraeche; });
  return zugang;
}
