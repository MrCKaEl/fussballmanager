// ================= Ablösefreie Wechsel zum Vertragsende, ohne Oberfläche =================
// Mit dem Winterfenster, also nach dem 16. Spieltag, darf jeder mit Spielern von Computervereinen verhandeln, deren Vertrag im Sommer endet. Wer unterschreibt,
// trägt p.frei = {nach: Verein, gehalt, bis: Vertragsende, hand} und wechselt in neueSaison. Bis dahin spielt er weiter für seinen Verein.
// Die Gespräche gehören dem Manager (S.freigespraeche, je Spieler-ID), p.frei hängt am Spieler und gilt für alle.
// Computervereine verlängern oder werben ab: vor der letzten Vertragssaison (freieVorab), gehäuft zu Beginn des Winterfensters (freieWelle) und danach jede Woche (freieWoche).
// Wie sehr sie sich bemühen, richtet sich nach dem Wert des Spielers (halteEifer). Einige Spieler wollen trotzdem weg (willWeg).
const freiZeit = S => S.spieltag>=BALANCE.frei.ab;
const vertragEndet = (S, p) => p.vertragBis<=S.saison && !p.ende;
// Ist der nächste mögliche Wechsel erst im Sommer, ergibt eine Ablöse keinen Sinn mehr
const nurAbloesefrei = (S, p) => !!p.frei || (freiZeit(S) && vertragEndet(S, p) && (!fensterOffen(S) || S.spieltag>SPIELTAGE));
const zwischen = ([a,c], x) => a+(c-a)*x;
// Stärke, mit der Vereine planen: Bei jungen Spielern zählt schon mit, was aus ihnen werden kann
const planStaerke = p => p.staerke + (p.alter<=BALANCE.frei.perspektiveAlter ? Math.max(0, p.potenzial-p.staerke)*BALANCE.frei.perspektive : 0);
const planWert = p => marktwert({...p, staerke:planStaerke(p)});
// 0 = entbehrlich, 1 = so wertvoll wie die besten Elf des Vereins im Schnitt oder wertvoller
function halteEifer(p, kader){
  if(p.umfeld && istAusland(p.verein)) return begrenzt(planWert(p)/p.umfeld[0], 0, 1); // js/ausland.js
  const l = kader.map(planWert).sort((a,c)=>c-a).slice(0, 11);
  return l.length ? begrenzt(planWert(p)/(l.reduce((a,x)=>a+x,0)/l.length), 0, 1) : 0;
}
// Will er seinen Verein verlassen? Die Neigung steht je Vertrag fest, damit er nicht bei jeder Nachfrage etwas anderes sagt
function willWeg(S, p){
  const b = BALANCE.frei.wegwill, l = spielerVon(S, p.verein).map(q=>q.staerke).sort((x,y)=>y-x).slice(0, 11), schnitt = p.umfeld && istAusland(p.verein) ? p.umfeld[1] : l.reduce((a,x)=>a+x,0)/l.length;
  return klZufall(p, 53+p.vertragBis) < (b.grund + Math.max(0, p.staerke-schnitt-b.ab)*b.jePunkt + (b.charakter[p.charakter]||0))*(p.alter<=b.jung[0] ? b.jung[1] : 1);
}
const halteChance = (S, p, kader, spanne) => zwischen(spanne, halteEifer(p, kader))*(willWeg(S, p) ? BALANCE.frei.wegwill.faktor : 1);
const freiZugaenge = (S, vid) => S.spieler.filter(p=>p.frei && p.frei.nach===vid);
const freiZuHaben = (S, p) => freiZeit(S) && vertragEndet(S, p) && !p.frei && !p.leihe && !istMensch(S, p.verein);
// Übliches Handgeld: Anteil am Marktwert, der mit der Stärke steigt
// laune: Aufschlag des Beraters, auch mit ihm bleibt es bei höchstens handgeldMax
const freiHandgeld = (p, laune=1) => { const b = BALANCE.frei; return Math.max(20000, Math.round(marktwert(p)*begrenzt((b.handgeld + (p.staerke-60)*b.handgeldJeStaerke)*laune, b.handgeldMin, b.handgeldMax)/10000)*10000); };
// Das Handgeld verteilt sich auf die Vertragsjahre: erste Rate bei der Unterschrift, die weiteren zu Beginn jeder folgenden Vertragssaison.
// S.handraten = [{name, rate, rest, ab: Saison der nächsten Rate}] gehört dem Manager und läuft weiter, auch wenn der Spieler geht
const handRate = (hand, jahre) => Math.min(hand, Math.ceil(hand/jahre/10000)*10000);
const handOffen = S => (S.handraten||[]).reduce((a,x)=>a+x.rest,0); // auch Raten von Ablösen, dort steht in an der Verein, der sie bekommt
function handratenZahlen(S){
  const ich = vereinVon(S, S.eigen);
  (S.handraten||[]).filter(x=>x.ab<=S.saison).forEach(x=>{ const r = Math.min(x.rate, x.rest); x.rest -= r; x.ab++; ich.konto -= r; if(x.an) vereinVon(S, x.an).konto += r;
    S.buchungen.push({t:S.spieltag, text:`${x.an?'Ablöse':'Handgeld'} ${x.name}, ${x.rest?'nächste':'letzte'} Rate`, betrag:-r, k:'Transfers'}); });
  if(S.handraten) S.handraten = S.handraten.filter(x=>x.rest>0);
}
const freiGespraech = (S, pid) => (S.freigespraeche||{})[pid];
// Kader der neuen Saison ohne alle, die im Sommer sicher oder voraussichtlich gehen
const kaderImSommer = S => S.spieler.filter(p=>(p.leihe ? p.leihe.von : p.verein)===S.eigen && !vertragEndet(S, p) && !p.ende && !p.frei).length + (S.vorvertraege||[]).length + freiZugaenge(S, S.eigen).length;

// Warum gerade keine Verhandlung möglich ist, sonst leer
function freiHindernis(S, p){
  if(!p.frei && vorstandSperre(S)) return vorstandSperre(S);
  const b = BALANCE.frei, g = freiGespraech(S, p.id);
  if(p.frei) return p.frei.nach===S.eigen ? `Er hat bei dir unterschrieben und kommt zur neuen Saison ablösefrei.` : `Er hat bei ${vereinVon(S,p.frei.nach).name} unterschrieben und wechselt im Sommer ablösefrei.`;
  if(istMensch(S, p.verein)) return 'Transfers zwischen Mitspielern gibt es nicht.';
  if(p.ende) return 'Er beendet nach der Saison seine Karriere.';
  if(!vertragEndet(S, p)) return 'Sein Vertrag läuft weiter.';
  if(alleVorvertraege(S).some(x=>x.pid===p.id)) return 'Er hat schon bei einem anderen Verein unterschrieben.';
  if(p.leihe) return 'Er ist gerade ausgeliehen. Über seine Zukunft spricht er erst nach der Leihe.';
  if(!freiZeit(S)) return `Sein Vertrag endet im Sommer. Sobald das Winterfenster öffnet (nach dem ${b.ab-1}. Spieltag), kannst du mit ihm über einen ablösefreien Wechsel verhandeln, falls er bis dahin nicht verlängert.`;
  if(g && g.phase==='aus') return 'Sein Berater will in dieser Saison nicht mehr mit dir reden.';
  if(kaderImSommer(S)>=BALANCE.kaderMax) return `Dein Kader für die neue Saison ist schon voll (${BALANCE.kaderMax} Spieler).`;
  if(interesse(S, p)<b.interesseMin) return `Er will sich deinem Verein nicht anschließen (Wechselwille ${Math.round(interesse(S,p)*100)} %).`;
  return '';
}
function freiBeginnen(S, pid){
  const p = S.spieler.find(x=>x.id===pid), b = BALANCE.frei; if(!p || amSpieltag(S)) return 'Das geht gerade nicht.';
  const nein = freiHindernis(S, p); if(nein) return nein;
  const G = S.freigespraeche || (S.freigespraeche = {}); if(G[pid]) return '';
  const i = interesse(S, p), konk = Math.random() < begrenzt(b.konkurrenz + (planStaerke(p)-65)*b.konkurrenzJeStaerke, 0.1, 0.8);
  const g = G[pid] = {phase:'offen', konk, geduld:b.geduld+(i>0.6?1:0),
    gehalt:Math.round(gehaltFuer(p.staerke)*(b.gehalt+0.45*(1-i))*zufall(0.95,1.1)/5000)*5000, hand:freiHandgeld(p, zufall(0.85,1.2)), log:[]};
  g.log.push(['b', `„Ablöse fällt keine an, das wissen Sie zu schätzen. Mein Mandant will ${tsdT(g.gehalt)} im Jahr, ${tsdT(g.hand)} Handgeld und einen Vertrag über ${jahreText(laufzeitWunsch(p))}. ${klWunschText(p)}${konk?' Sie sind übrigens nicht der einzige Interessent.':''}“`]);
  return '';
}
function freiBieten(S, pid, gehalt, jahre, hand, kl){
  const p = S.spieler.find(x=>x.id===pid), g = freiGespraech(S, pid), ich = vereinVon(S, S.eigen), b = BALANCE.frei;
  if(!p || !g || amSpieltag(S)) return 'Das geht gerade nicht.';
  const nein = freiHindernis(S, p); if(nein) return nein;
  const rate = handRate(hand, jahre);
  if(rate>freiesGeld(S)) return 'Schon die erste Rate des Handgelds übersteigt dein freies Geld.';
  g.log.push(['i', `Du bietest ${tsdT(gehalt)} im Jahr, ${jahreText(jahre)} und ${hand?`${tsdT(hand)} Handgeld`:'kein Handgeld'}${klLeer(kl)?'':`, dazu ${klListe(p, kl).join(', ')}`}.`]);
  const abzug = laufzeitAbzug(p, jahre, laufzeitWunsch(p)), wert = gehalt/g.gehalt + (hand-g.hand)/g.gehalt*b.handgeldZaehlt - abzug + klSumme(S, p, kl, g.gehalt, jahre);
  if(wert >= 1 - zufall(0,0.03)){
    const halt = altvereinLegtNach(S, p, g, wert); if(halt) return halt;
    if(hand){ const name = `${p.vorname} ${p.name}`; ich.konto -= rate; S.buchungen.push({t:S.spieltag, text:`Handgeld ${name}${hand>rate?', erste Rate':''}`, betrag:-rate, k:'Transfers'});
      if(hand>rate) (S.handraten = S.handraten||[]).push({name, rate, rest:hand-rate, ab:S.saison+2}); } // S.saison+1 ist das erste Vertragsjahr, das deckt die erste Rate
    delete S.freigespraeche[pid];
    freiUnterschreiben(S, p, ich.id, gehalt, jahre, hand, kl); coachTun(S, 'verh', BALANCE.coach.tun.kauf);
    S.nachrichten.push({t:S.spieltag-1, text:`Ablösefrei: ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt zur neuen Saison von ${vereinVon(S,p.verein).name}.`, typ:'markt'});
    return `Einigung! ${p.vorname} ${p.name} kommt zur neuen Saison ablösefrei und unterschreibt bis ${vertragJahr(p.frei.bis)}.${g.alt?` ${vereinVon(S,p.verein).name} hat vergeblich um ihn gekämpft.`:''}`;
  }
  g.geduld -= wert<0.85 ? 2 : 1;
  if(g.konk && Math.random()<b.konkurrenzSchnell){ const ziel = freiZiel(S, p);
    if(ziel){ freiUnterschreiben(S, p, ziel.id); g.phase = 'aus'; g.log.push(['x', `Zu spät: ${p.name} unterschreibt bei ${ziel.name}.`]); return `${ziel.name} war schneller.`; } }
  if(g.geduld<=0 && g.alt){ g.phase = 'aus'; g.log.push(['b', '„Dann bleibt er, wo er ist. Sein Verein hat sich wenigstens bewegt.“']); const bei = vereinVon(S,p.verein).name; freiVerlaengern(S, p, g.alt); return `Er nimmt das Angebot von ${bei} an und verlängert.`; }
  if(g.geduld<=0){ g.phase = 'aus'; g.log.push(['b', '„Das führt zu nichts. Wir sprechen mit anderen Vereinen.“']); return 'Der Berater bricht ab.'; }
  g.gehalt = Math.round((g.gehalt - Math.max(0, g.gehalt-gehalt)*zufall(0.15,0.35))/5000)*5000;
  g.hand = Math.round((g.hand - Math.max(0, g.hand-hand)*zufall(0.15,0.35))/10000)*10000;
  const tipp = abzug ? ` Und bei der Laufzeit denkt er an ${jahreText(laufzeitWunsch(p))}.` : '';
  g.log.push(['b', `„${wert<0.85?'Da liegen wir weit auseinander.':'Wir nähern uns.'} ${tsdT(g.gehalt)} im Jahr und ${tsdT(g.hand)} Handgeld.${tipp}${g.geduld===1?' Letzte Chance.':''}“`]);
  return 'Der Berater fordert nach.';
}
// Unterschrift, bei wem auch immer. Ab jetzt ist der Spieler für alle anderen vom Markt
function freiUnterschreiben(S, p, nach, gehalt, jahre, hand, kl){
  const ziel = vereinVon(S, nach);
  freiMelden(S, p, `${p.vorname} ${p.name} wechselt im Sommer ablösefrei zu ${ziel.name}.`, nach);
  p.frei = {nach, gehalt:gehalt||gehaltFuer(p.staerke), bis:S.saison+(jahre||computerJahre(p)), hand:hand||0, ...(klLeer(kl) ? {} : {kl})}; p.vk = null;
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
  const zu = {}; S.spieler.forEach(q=>{ const v = q.frei ? q.frei.nach : q.verein; if(!q.ende) zu[v] = (zu[v]||0)+1; }); // Kader im Sommer
  const l = S.vereine.filter(v=>v.id!==p.verein && !istMensch(S, v.id) && (zu[v.id]||0)<BALANCE.kaderMax).map(v=>[Math.abs((v.niveau||65)-p.staerke)+zufall(0,8), v]).sort((x,y)=>x[0]-y[0]);
  return l.length ? l[0][1] : null;
}
function freiVerlaengern(S, p, x){ // x: Angebot des alten Vereins, mit dem er dich ausgestochen hat
  freiMelden(S, p, `${p.vorname} ${p.name} verlängert bei ${vereinVon(S,p.verein).name}.`);
  p.vertragBis = vertragEnde(S, x ? x.jahre : computerJahre(p)); p.gehalt = x ? x.gehalt : gehaltFuer(p.staerke);
}
// Zu Saisonbeginn: Kluge Vereine lassen es mit wertvollen Spielern gar nicht erst auf die letzte Vertragssaison ankommen
function freieVorab(S){
  const kader = kaderListen(S), vv = new Set(alleVorvertraege(S).map(x=>x.pid));
  S.spieler.filter(p=>vertragEndet(S, p) && !p.frei && !p.leihe && !istMensch(S, p.verein) && !vv.has(p.id))
    .forEach(p=>{ if(Math.random()<halteChance(S, p, kader[p.verein], BALANCE.frei.vorab)) freiVerlaengern(S, p); });
}
// Einmal je Saison, wenn das Winterfenster öffnet: Viele Vereine binden ihre Spieler noch schnell
function freieWelle(S){
  if(!freiZeit(S) || S.freiWelle===S.saison) return;
  S.freiWelle = S.saison;
  const kader = kaderListen(S), vv = new Set(alleVorvertraege(S).map(x=>x.pid));
  S.spieler.filter(p=>freiZuHaben(S, p) && !vv.has(p.id)).forEach(p=>{ if(Math.random()<halteChance(S, p, kader[p.verein], BALANCE.frei.winter)) freiVerlaengern(S, p);
    else S.manager.forEach(m=>{ if((feldVon(S, m.verein, 'merkliste')||[]).includes(p.id)) nachrichtAn(S, m.verein, `Von deiner Merkliste: ${p.vorname} ${p.name} hat bei ${vereinVon(S,p.verein).name} nicht verlängert. Du kannst jetzt über einen ablösefreien Wechsel im Sommer verhandeln.`, 'markt'); }); });
  const n = S.spieler.filter(p=>freiZuHaben(S, p)).length;
  if(n) S.manager.forEach(m=> nachrichtAn(S, m.verein, `Die Verträge von ${n} Spielern anderer Vereine enden im Sommer. Ab sofort darfst du mit ihnen über einen ablösefreien Wechsel verhandeln.`, 'markt'));
}
// Nach jedem Spieltag ab dem Winterfenster, vor marktAuffrischen
function freieWoche(S){
  if(!freiZeit(S)) return;
  if(S.freiWelle!==S.saison){ freieWelle(S); return; }
  const b = BALANCE.frei, kader = kaderListen(S), vv = new Set(alleVorvertraege(S).map(x=>x.pid));
  S.spieler.filter(p=>freiZuHaben(S, p) && !vv.has(p.id)).forEach(p=>{
    const umworben = S.manager.some(m=>{ const g = (feldVon(S, m.verein, 'freigespraeche')||{})[p.id]; return g && g.phase==='offen' && g.konk; }), r = Math.random();
    const alt = S.manager.map(m=>(feldVon(S, m.verein, 'freigespraeche')||{})[p.id]).find(g=>g && g.phase==='offen' && g.alt), bleibt = halteChance(S, p, kader[p.verein], b.woche)+(alt ? BALANCE.klausel.halten.woche : 0);
    if(r<bleibt) freiVerlaengern(S, p, alt && alt.alt);
    else if(r<bleibt+(umworben ? b.abwerbenKonkurrenz : zwischen(b.abwerben, halteEifer(p, kader[p.verein])))){ const ziel = freiZiel(S, p); if(ziel) freiUnterschreiben(S, p, ziel.id); }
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
    delete p.wv; delete p.nz; klAnlegen(p, f.kl, neu.id, S.saison);
    if(zugang[neu.id]){ zugang[neu.id].push(`${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt ablösefrei von ${alt.name}, Vertrag bis ${vertragJahr(p.vertragBis)}.`); mitManager(S, managerIdx(S, neu.id), ()=>fansZugang(S, neu, p)); }
  });
  // Erst wenn alle gewechselt sind, steht fest, wo jemand fehlt
  verloren.forEach(([v, pos])=>{ const k = spielerVon(S, v.id), soll = Object.values(BALANCE.kaderPlan).reduce((a,x)=>a+x,0);
    if(k.filter(p=>p.pos===pos).length<BALANCE.kaderPlan[pos] || k.length<soll){ const n = neuerSpieler(S, pos, v.niveau-5, ganz(18,20), v.id); n.vertragBis = S.saison+3; S.spieler.push(n); } });
  jederManager(S, ()=>{ delete S.freigespraeche; });
  return zugang;
}

// ----- Zeitpunkt des Wechsels: sofort oder zum nächsten Transferfenster. Gewählt wird vor dem ersten Gespräch -----
// S.wechselwahl = {Spieler-ID: {k:'sofort'|'spaeter', ab}} gehört dem Manager. ab ist das Fenster, das bei der Wahl das nächste war
// (Saison*100+Spieltag, 35 = Sommerpause). Öffnet es, gilt die Wahl nicht mehr. Gelesen wird sie nur über wechselZeit.
const naechstesFenster = S => { const n = BALANCE.transferFenster.find(([a])=>a>S.spieltag);
  return S.spieltag>SPIELTAGE ? (S.saison+1)*100+BALANCE.transferFenster[1][0] : S.saison*100+(n ? n[0] : SPIELTAGE+1); };
const fensterText = (S, ab) => { const t = ab%100, neu = Math.floor(ab/100)>S.saison; return t>SPIELTAGE ? `nach dem ${SPIELTAGE}. Spieltag in der Sommerpause` : `nach dem ${t-1}. Spieltag${neu?' der neuen Saison':''}`; };
const fensterName = ab => ab%100>SPIELTAGE ? 'im Sommer' : 'im Winter';
// Letzte Vertragssaison, wenn der Vertrag erst mit diesem Fenster beginnt
const vertragEndeAb = (ab, jahre) => Math.floor(ab/100)+jahre; // wie vertragEnde: nach dem ersten Fenster zählt die laufende Saison nicht mit
// Was bei diesem Spieler gerade möglich ist: [{k, frei}], frei heißt ohne Ablöse
function wechselOptionen(S, p){
  if(p.frei || p.leihe || p.ende || istMensch(S, p.verein) || alleVorvertraege(S).some(x=>x.pid===p.id)) return [];
  if(nurAbloesefrei(S, p)) return [{k:'spaeter', frei:true}];
  return [...(fensterOffen(S) ? [{k:'sofort', frei:false}] : []), {k:'spaeter', frei:freiZuHaben(S, p)}];
}
// 'sofort', 'spaeter' oder null, solange noch zu wählen ist
function wechselZeit(S, p){
  const o = wechselOptionen(S, p), w = (S.wechselwahl||{})[p.id]; if(o.length<2) return o.length ? o[0].k : null;
  if(w) return w.ab===naechstesFenster(S) ? w.k : null;
  if((freiGespraech(S, p.id)||{}).phase==='offen') return 'spaeter'; // Gespräche, die vor dem Update begonnen haben
  const e = (S.markt||[]).find(x=>x.id===p.id); return e && e.vh ? 'sofort' : null;
}
const wechselFrei = (S, p) => { const k = wechselZeit(S, p), o = wechselOptionen(S, p).find(x=>x.k===k); return !!(o && o.frei); };
function wechselWaehlen(S, pid, k){
  const p = S.spieler.find(x=>x.id===pid); if(!p || !wechselOptionen(S, p).some(o=>o.k===k)) return false;
  const W = S.wechselwahl || (S.wechselwahl = {}), ab = naechstesFenster(S); for(const id in W) if(W[id].ab!==ab) delete W[id];
  W[pid] = {k, ab}; return true;
}
