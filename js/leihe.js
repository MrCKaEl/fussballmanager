// ================= Leihen ohne Oberfläche =================
// Ein Leihspieler trägt p.leihe = {von: Stammverein, bis: {saison, t}, anteil: Gehaltsanteil des Leihvereins, gebuehr, kauf: Preis der
// Kaufoption oder 0, start: Werte bei Beginn}. p.verein ist immer der Verein, bei dem er gerade spielt, deshalb rechnen Aufstellung,
// Training und Spiel ohne Sonderfall. Zurück geht es in tagAbschliessen nach dem 17. oder 34. Spieltag (steht das Pokalfinale noch aus, erst danach), also immer vor neueSaison.
const verliehenVon = (S, vid) => S.spieler.filter(p=>p.leihe && p.leihe.von===vid);
const geliehenVon = (S, vid) => S.spieler.filter(p=>p.leihe && p.verein===vid);
const laeuftAus = (S, p) => p.vertragBis<=S.saison && !p.leihe && !p.ende && !p.frei; // Verträge von Leihspielern sind Sache des Stammvereins
const anteilHier = p => p.leihe ? p.leihe.anteil : 1;
// Gehälter pro Jahr, die ein Verein trägt: der eigene Kader und der Rest für Verliehene
const gehaltKader = (S, vid) => spielerVon(S,vid).reduce((a,p)=>a+p.gehalt*anteilHier(p), 0);
const gehaltVerliehen = (S, vid) => verliehenVon(S,vid).reduce((a,p)=>a+p.gehalt*(1-p.leihe.anteil), 0);
const rund = (x, r) => Math.round(x/r)*r;

// Mögliche Laufzeiten einer Leihe, die heute beginnt
function leihEnden(S){
  const sommer = S.spieltag>SPIELTAGE, saison = S.saison+(sommer?1:0), ab = sommer ? 1 : S.spieltag;
  const e = (k, t, text) => ({k, bis:{saison, t}, spiele:t-ab+1, text});
  return [...(ab<WINTER ? [e('winter', WINTER, `bis ${zumWinter()}`)] : []), e('saison', SPIELTAGE, 'bis zum Saisonende')];
}
const leihEnde = (S, k) => { const l = leihEnden(S); return l.find(x=>x.k===k) || l[l.length-1]; };
const leihbar = (S, p) => /* p.ende: hört nach der Saison auf */ !p.leihe && !p.ende && !p.frei && p.alter<=BALANCE.leihe.alterMax && p.vertragBis>=leihEnde(S,'saison').bis.saison;
const leihGebuehr = (p, ende, f) => Math.max(10000, rund(marktwert(p)*BALANCE.leihe.gebuehr*ende.spiele/SPIELTAGE*f, 10000));
const gehaltFuerZeit = (p, ende) => p.gehalt*ende.spiele/SPIELTAGE;

// ----- Leihmarkt: Ergänzungsspieler der Computervereine, für alle Manager derselbe -----
function leihmarktAuffrischen(S){
  const m = spielerMap(S), b = BALANCE.leihe, tabu = new Set([...(S.markt||[]).map(e=>e.id), ...alleVorvertraege(S).map(x=>x.pid)]);
  const elf = new Set(S.vereine.flatMap(v=>v.elf)), jeVerein = {}, groesse = {};
  S.spieler.forEach(p=>{ groesse[p.verein] = (groesse[p.verein]||0)+1; });
  const geht = p => p && !istMensch(S,p.verein) && !tabu.has(p.id) && leihbar(S,p) && groesse[p.verein]>BALANCE.kaderMin;
  S.leihmarkt = (S.leihmarkt||[]).filter(e=>geht(m[e.id]) && (hatTermin(S, e.id) || Math.random()<0.85));
  S.leihmarkt.forEach(e=>{ tabu.add(e.id); jeVerein[m[e.id].verein] = (jeVerein[m[e.id].verein]||0)+1; });
  const gespielt = Math.min(S.spieltag,SPIELTAGE+1)-1, pool = S.spieler.filter(p=>geht(p) && !elf.has(p.id) && !p.verl && (p.sn||[0])[0]<=gespielt*0.5);
  while(S.leihmarkt.length<b.marktGroesse && pool.length){
    const i = [0,1,2].map(()=>Math.floor(Math.random()*pool.length)).sort((a,b)=>pool[b].staerke-pool[a].staerke)[0]; // der Beste aus drei, sonst ist kaum jemand interessant
    const p = pool.splice(i,1)[0];
    if((jeVerein[p.verein]||0)>=2 || leihRolle(S,p,vereinVon(S,p.verein))==='Stamm') continue; // Stammspieler gibt niemand her
    jeVerein[p.verein] = (jeVerein[p.verein]||0)+1;
    S.leihmarkt.push({id:p.id, f:Math.round(zufall(0.8,1.3)*100)/100});
  }
  // Die Geduld der Vereine erholt sich, sobald ein Spieler neu auf die Liste kommt
  const da = new Set(S.leihmarkt.map(e=>e.id));
  jederManager(S, ()=>{ if(S.leihversuche) Object.keys(S.leihversuche).forEach(id=>{ if(!da.has(id)) delete S.leihversuche[id]; }); });
}
// Einsatzchance eines Spielers in einem Verein: Stamm, Rotation, Ergänzung oder null
function leihRolle(S, p, v){
  const form = v.id===S.eigen ? v.formation : v.stil.formation, pos = [p.pos, ...(p.np||[])];
  const plaetze = (FORMATIONEN[form]||FORMATIONEN['4-4-2']).filter(r=>(LERNPOS[r]||r)===p.pos).length;
  const besser = spielerVon(S,v.id).filter(q=>q.id!==p.id && q.staerke*eignung(q,p.pos)>p.staerke).length;
  return !plaetze && pos.length<2 ? null : besser<plaetze ? 'Stamm' : besser<=plaetze ? 'Rotation' : 'Ergänzung';
}
// Will der Spieler für eine Leihe zu uns? Spielzeit zählt mehr als der Name des Vereins
function leihWille(S, p){
  const ich = vereinVon(S,S.eigen), alt = vereinVon(S,p.verein), rolle = leihRolle(S, p, ich) || 'Ergänzung';
  const w = 0.6 + (ich.ansehen-alt.ansehen)/150 + {Stamm:0.3, Rotation:0.1, 'Ergänzung':-0.3}[rolle];
  return {ok:w>=0.4, rolle, text: w>=0.4 ? (rolle==='Stamm' ? 'will kommen, er sieht sich bei dir in der ersten Elf' : rolle==='Rotation' ? 'kann es sich vorstellen, er hofft auf regelmäßige Einsätze' : 'käme, auch wenn er zunächst auf der Bank sitzt')
    : rolle==='Ergänzung' ? 'will nicht kommen, bei dir säße er wieder nur auf der Bank' : 'will nicht kommen, dein Verein ist ihm zu klein'};
}
function leiheStarten(S, p, nach, x){ // x: {bis, anteil, gebuehr, kauf}
  const von = vereinVon(S,p.verein);
  von.konto += x.gebuehr; nach.konto -= x.gebuehr;
  von.elf = von.elf.filter(id=>id!==p.id);
  p.leihe = {von:von.id, bis:x.bis, anteil:x.anteil, gebuehr:x.gebuehr, kauf:x.kauf||0, start:{st:p.staerke, e:p.einsaetze, sn:S.spieltag>SPIELTAGE ? [0,0,0] : (p.sn||[0,0,0]).slice()}};
  Object.assign(p, {verein:nach.id, stamm:0, bank:0, vk:null, versprechen:null});
  S.markt = (S.markt||[]).filter(e=>e.id!==p.id); S.leihmarkt = (S.leihmarkt||[]).filter(e=>e.id!==p.id);
}
const leihStand = p => { const s = p.leihe.start, n = (p.sn||[0,0,0]).map((x,i)=>x-s.sn[i]); return {einsaetze:p.einsaetze-s.e, note:n[0]>0 ? n[2]/2/n[0] : null, tore:Math.max(0,n[1]), plus:p.staerke-s.st}; };

// ----- Holen: Gebühr, Gehaltsanteil und Kaufoption gegen die Forderung des Stammvereins -----
function leihForderung(S, e, p, ende, kauf){ // was der Stammverein insgesamt sehen will: Gebühr plus volles Gehalt
  const n = (S.leihversuche||{})[p.id]||0;
  return (leihGebuehr(p, ende, e.f)*(kauf?1+BALANCE.leihe.optionAufschlag:1) + gehaltFuerZeit(p, ende))*(1-0.04*n);
}
const leihKaufpreis = p => rund(marktwert(p)*BALANCE.leihe.optionPreis, 50000);
const leihGeduld = (S, pid) => Math.max(0, BALANCE.leihe.geduld-((S.leihversuche||{})[pid]||0));
function leiheHolen(S, pid, w){ // w: {ende, gebuehr, anteil, kauf}
  const e = (S.leihmarkt||[]).find(x=>x.id===pid), p = S.spieler.find(x=>x.id===pid), ich = vereinVon(S,S.eigen);
  const nein = text => ({ok:false, text});
  if(!e || !p || istMensch(S,p.verein) || !leihbar(S,p)) return nein('Der Spieler ist nicht mehr zu leihen.');
  if(!fensterOffen(S)) return nein(`Das Transferfenster ist zu. Leihen geht wieder ${fensterWieder(S)}.`);
  if(geliehenVon(S,S.eigen).length>=BALANCE.leihe.maxHolen) return nein(`Mehr als ${BALANCE.leihe.maxHolen} Leihspieler gleichzeitig sind nicht erlaubt.`);
  if(vorstandSperre(S)) return nein(vorstandSperre(S));
  if(spielerVon(S,S.eigen).length+(S.vorvertraege||[]).length>=BALANCE.kaderMax) return nein(`Der Kader ist voll (${BALANCE.kaderMax} Spieler, vereinbarte Zugänge mitgezählt).`);
  if(w.gebuehr>freiesGeld(S)) return nein('Für die Leihgebühr reicht das freie Geld nicht.');
  if(!leihWille(S,p).ok) return nein(`${p.vorname} ${p.name} ${leihWille(S,p).text}.`);
  const alt = vereinVon(S,p.verein); if(!leihGeduld(S,pid)) return nein(`${alt.kurz} verhandelt über ihn nicht mehr mit dir.`);
  const ende = leihEnde(S, w.ende), soll = leihForderung(S, e, p, ende, w.kauf), wert = w.gebuehr + w.anteil*gehaltFuerZeit(p, ende);
  if(wert < soll*0.98){
    const V = S.leihversuche = S.leihversuche||{}; V[pid] = (V[pid]||0) + (wert<soll*0.7 ? 2 : 1);
    if(!leihGeduld(S,pid)) return nein(`${alt.name} lehnt ab und beendet die Gespräche.`);
    const gebuehr = Math.ceil((leihForderung(S, e, p, ende, w.kauf) - w.anteil*gehaltFuerZeit(p, ende))/10000)*10000;
    return {ok:false, gebuehr, text:`${alt.name} lehnt ab. Bei ${Math.round(w.anteil*100)} % Gehalt müssten es ${tsdT(gebuehr)} Gebühr sein.`};
  }
  leiheStarten(S, p, ich, {bis:ende.bis, anteil:w.anteil, gebuehr:w.gebuehr, kauf:w.kauf ? leihKaufpreis(p) : 0});
  p.moral = Math.min(3, p.moral+1); coachTun(S, 'verh', BALANCE.coach.tun.leihe);
  S.buchungen.push({t:S.spieltag, text:`Leihgebühr ${p.vorname} ${p.name} an ${alt.kurz}`, betrag:-w.gebuehr, k:'Transfers'});
  S.nachrichten.push({t:S.spieltag-1, text:`Leihe: ${p.vorname} ${p.name} (${p.pos}, Stärke ${sk(p.staerke)}) kommt ${ende.text} von ${alt.name}.`, typ:'markt'});
  return {ok:true, text:`${p.vorname} ${p.name} kommt ${ende.text} von ${alt.name}.`};
}
// Kaufoption eines geliehenen Spielers ziehen, jederzeit bis zum Ende der Leihe
const optionGehalt = p => Math.max(p.gehalt, rund(gehaltFuer(p.staerke)*1.1, 5000));
function kaufoptionZiehen(S, pid){
  const p = S.spieler.find(x=>x.id===pid), ich = vereinVon(S,S.eigen);
  if(!p || p.verein!==S.eigen || !p.leihe || !p.leihe.kauf) return 'Für diesen Spieler gibt es keine Kaufoption.';
  const preis = p.leihe.kauf, von = vereinVon(S,p.leihe.von); // Beteiligungen und Klauseln des Stammvereins enden mit dem Kauf
  if(vorstandSperre(S)) return vorstandSperre(S);
  if(preis>freiesGeld(S)) return `Die Kaufoption kostet ${mioT(preis)}, so viel freies Geld hast du nicht.`;
  ich.konto -= preis; von.konto += preis;
  S.buchungen.push({t:S.spieltag, text:`Kauf ${p.vorname} ${p.name} von ${von.kurz} (Kaufoption)`, betrag:-preis, k:'Transfers'});
  const j = managerIdx(S, von.id), ganzer = `${p.vorname} ${p.name}`;
  if(j<0){ const ersatz = neuerSpieler(S, p.pos, von.niveau-5, ganz(18,20), von.id); ersatz.vertragBis = S.saison+3; S.spieler.push(ersatz); }
  else mitManager(S, j, ()=>{ S.buchungen.push({t:S.spieltag, text:`Verkauf ${ganzer} an ${ich.kurz} (Kaufoption)`, betrag:preis, k:'Transfers'}); S.nachrichten.push({t:S.spieltag-1, text:`${ich.name} zieht die Kaufoption: ${ganzer} wechselt für ${mioT(preis)}.`, typ:'markt'}); });
  weiterverkauf(S, p, von.id, preis); delete p.kl; delete p.nz;
  Object.assign(p, {gehalt:optionGehalt(p), vertragBis:vertragEnde(S, laufzeitWunsch(p)), moral:Math.min(3,p.moral+1), leihe:null});
  fansZugang(S, ich, p);
  return `${ganzer} gehört jetzt dir, Vertrag bis ${vertragJahr(p.vertragBis)} für ${tsdT(p.gehalt)} im Jahr.`;
}

// ----- Verleihen: Vereine anfragen, höchstens drei antworten. Je Spieler und Spieltag gibt es nur eine Runde -----
function verleihHindernis(S, p){
  if(!p || p.verein!==S.eigen || p.leihe) return 'Geliehene Spieler kannst du nicht weiterverleihen.';
  if(!fensterOffen(S)) return `Das Transferfenster ist zu. Verleihen geht wieder ${fensterWieder(S)}.`;
  if(spielerVon(S,S.eigen).length<=BALANCE.kaderMin) return `Mindestens ${BALANCE.kaderMin} Spieler müssen im Kader bleiben.`;
  if(p.alter>BALANCE.leihe.alterMax) return `Für eine Leihe ist er zu alt, mehr als ${BALANCE.leihe.alterMax} Jahre will niemand.`;
  if(p.ende) return 'Er beendet nach der Saison seine Karriere.';
  if(!leihbar(S,p)) return 'Sein Vertrag endet vor dem Ende einer Leihe. Verlängere erst im Spielergespräch.';
  if(p.verl>3) return 'Solange er verletzt ist, will ihn niemand leihen.';
  return '';
}
const leihAngebote = (S, pid) => { const a = (S.leihangebote||{})[pid]; return a && a.n===tagNr(S) ? a.liste.filter(x=>!istMensch(S,x.vid)) : null; };
function vereineAnfragen(S, pid){
  const p = S.spieler.find(x=>x.id===pid), h = verleihHindernis(S,p); if(h) return h;
  if(leihAngebote(S,pid)) return 'Mehr Vereine melden sich an diesem Spieltag nicht.';
  const b = BALANCE.leihe, alle = S.vereine.filter(v=>!istMensch(S,v.id) && spielerVon(S,v.id).length<26).map(v=>({v, rolle:leihRolle(S,p,v)}))
    .filter(x=>x.rolle && (x.rolle!=='Ergänzung' || (p.alter<=22 && p.potenzial-p.staerke>=4)) && Math.random()<b.chance[x.rolle]).sort(()=>Math.random()-0.5);
  const liste = alle.slice(0,3).map(({v,rolle})=>({vid:v.id, rolle, anteil:wahl(b.anteil[rolle]), f:Math.round(b.gebuehrFaktor[rolle]*zufall(0.7,1.2)*100)/100,
    kauf:rolle!=='Ergänzung' && Math.random()<b.optionChance ? rund(marktwert(p)*zufall(1.1,1.4), 50000) : 0}));
  const A = S.leihangebote = S.leihangebote||{}; Object.keys(A).forEach(k=>{ if(A[k].n!==tagNr(S)) delete A[k]; }); // Alte Runden wegräumen
  A[pid] = {n:tagNr(S), liste};
  return liste.length ? `${liste.length===1?'Ein Verein möchte':liste.length+' Vereine möchten'} ${p.name} leihen.` : `Gerade will niemand ${p.name} leihen. Nach dem nächsten Spieltag kannst du wieder fragen.`;
}
const angebotsGebuehr = (p, a, ende) => a.f ? leihGebuehr(p, ende, a.f) : 0;
function verleihen(S, pid, i, endeK){
  const p = S.spieler.find(x=>x.id===pid), h = verleihHindernis(S,p); if(h) return h;
  const a = (leihAngebote(S,pid)||[])[i]; if(!a) return 'Das Angebot gilt nicht mehr.';
  const ich = vereinVon(S,S.eigen), v = vereinVon(S,a.vid), ende = leihEnde(S,endeK), gebuehr = angebotsGebuehr(p,a,ende), f = fansVon(S,ich);
  let echo = '';
  if(f.liebling===p.id){ f.liebling = null; fanGefuehl(f, {kurve:-4, stamm:-3, familie:-3}); echo = ' Die Fans vermissen ihren Liebling schon jetzt.'; }
  leiheStarten(S, p, v, {bis:ende.bis, anteil:a.anteil, gebuehr, kauf:a.kauf});
  p.moral = begrenzt(p.moral + {Stamm:1, Rotation:0, 'Ergänzung':-1}[a.rolle], -3, 3);
  if(gebuehr) S.buchungen.push({t:S.spieltag, text:`Leihgebühr ${p.vorname} ${p.name} von ${v.kurz}`, betrag:gebuehr, k:'Transfers'});
  delete S.leihangebote[pid]; S.angebote = (S.angebote||[]).filter(x=>x.pid!==pid);
  S.nachrichten.push({t:S.spieltag-1, text:`Verliehen: ${p.vorname} ${p.name} spielt ${ende.text} für ${v.name}.`, typ:'markt'});
  return `${p.vorname} ${p.name} spielt ${ende.text} für ${v.name}.${echo}`;
}

// ----- Leihende: Computervereine entscheiden über ihre Kaufoption, alle anderen Spieler gehen zurück -----
function leihenBeenden(S, t){
  const vorZeichen = x => (x>0?'+':x<0?'−':'±')+(Math.abs(x)/BALANCE.skalaSchritt).toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1});
  S.spieler.filter(p=>p.leihe && p.leihe.bis.saison*100+p.leihe.bis.t<=S.saison*100+t).forEach(p=>{
    const L = p.leihe, von = vereinVon(S,L.von), bei = vereinVon(S,p.verein), name = `${p.vorname} ${p.name}`, st = leihStand(p), i = managerIdx(S,von.id);
    const sag = (vid, text) => { const n = feldVon(S, vid, 'nachrichten'); if(n) n.push({t, text, typ:'markt'}); };
    const bilanz = `${st.einsaetze} ${st.einsaetze===1?'Einsatz':'Einsätze'}${st.note?`, Note ${st.note.toLocaleString('de-DE',{minimumFractionDigits:1, maximumFractionDigits:1})}`:''}, Stärke ${vorZeichen(st.plus)}`;
    if(L.kauf && !istMensch(S,bei.id) && bei.konto>=L.kauf && st.einsaetze>=8 && Math.random()<BALANCE.leihe.optionZieht){
      bei.konto -= L.kauf; von.konto += L.kauf;
      if(i>=0) mitManager(S, i, ()=>{ S.buchungen.push({t, text:`Verkauf ${name} an ${bei.kurz} (Kaufoption)`, betrag:L.kauf, k:'Transfers'});
        S.nachrichten.push({t, text:`${bei.name} zieht die Kaufoption: ${name} bleibt für ${mioT(L.kauf)} dort (${bilanz}).${fansAbgang(S,von,p,bei)}`, typ:'markt'}); });
      weiterverkauf(S, p, von.id, L.kauf); delete p.kl; delete p.nz;
      Object.assign(p, {leihe:null, gehalt:Math.max(p.gehalt, gehaltFuer(p.staerke)), vertragBis:vertragEnde(S, computerJahre(p))}); return;
    }
    bei.elf = bei.elf.filter(id=>id!==p.id);
    Object.assign(p, {verein:von.id, leihe:null, stamm:0, bank:0, versprechen:null});
    if(st.einsaetze>=8 && p.moral<3) p.moral++;
    sag(von.id, `Zurück von der Leihe: ${name} kommt von ${bei.name} (${bilanz}).`);
    sag(bei.id, `Leihe beendet: ${name} kehrt zu ${von.name} zurück (${bilanz}).`);
  });
}
