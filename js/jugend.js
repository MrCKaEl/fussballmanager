// ================= Jugend: Nachwuchsspieler, U19-Spiele, Profiverträge, neuer Jahrgang (ohne Oberfläche) =================
// Alles liegt am Verein (v.jugend) und entsteht bei Bedarf, ältere Spielstände laufen deshalb ohne Umwandlung weiter.
// Nur Vereine mit einem menschlichen Manager haben eine Jugend. Jugendspieler stehen nicht in S.spieler, erst der Profivertrag bringt sie dorthin.
// Jugendtag und Talentsichter stehen in js/sichtung.js.
// Zusätzliche Felder eines Jugendspielers: irr (Irrtum der Prognose, −1 bis 1), jt (Tore in der U19), mit (trainiert bei den Profis), fest (Saison mit Fördervertrag)
const JUGENDETAT = [['Ehrenamtlich','Eltern fahren, der Platzwart pfeift.'],['Solide','Feste Trainer und ein eigener Kunstrasen.'],['Großzügig','Sichtung im ganzen Umland, dazu ein Fahrdienst.'],['Talentschmiede','Internat, Videoanalyse und Sichter in ganz Europa.']];
const jugendNiveau = v => BALANCE.jugend.potenzial + ((v.niveau||65)-60)*BALANCE.jugend.jeNiveau;
const talentAus = pot => pot>=84 ? 5 : pot>=76 ? 4 : pot>=68 ? 3 : pot>=60 ? 2 : 1;
const jugendTrainer = (S, v) => (feldVon(S, v.id, 'stab')||{}).jugend || 0;
const jname = p => `${p.vorname} ${p.name}`;

// mehr: {plus: Zuschlag auf die Endstärke, nat: Nation}, für Jugendtag und Talentsichter
function jugendspieler(S, v, alter, etat, mehr = {}){
  const b = BALANCE.jugend, fokus = v.jugend.fokus, plan = Object.entries(BALANCE.kaderPlan).map(([pos,n])=>[pos, n*(GRUPPE[pos]===fokus ? b.fokus : 1)]);
  const p = neuerSpieler(S, gewichtet(plan), 60, alter, v.id), pot = begrenzt(jugendNiveau(v) + etat*b.potenzialJeStufe + (mehr.plus||0) + gauss()*b.streuung, 48, 94);
  if(mehr.nat){ p.nat = mehr.nat; delete p.deutsch; profilErgaenzen(p, S); }
  let st = b.start + (pot-b.potenzial)*0.25 + gauss()*3;
  for(let a=15; a<alter; a++) st += Math.max(0,pot-st)*b.wachstum; // ältere Spieler haben schon Jahre in der Jugend hinter sich
  p.potenzial = Math.round(pot); p.staerke = Math.round(Math.min(pot,st)*10)/10; p.talent = talentAus(pot);
  p.irr = Math.round(zufall(-1,1)*100)/100; p.jt = 0; p.sf = {}; p.form = 0; delete p.gehalt; delete p.vertragBis;
  return p;
}
function jugendVon(S, v){
  if(v.jugend) return v.jugend;
  v.jugend = {etat:0, gewaehlt:false, fokus:'', summe:0, tage:0, bilanz:[0,0,0,0,0], letztes:null, angebot:null, spieler:[]};
  for(const a of [15,15,15,16,16,16,17,17,17,18,18,18]) v.jugend.spieler.push(jugendspieler(S, v, a, 0)); // einzeln, damit jeder die Namen der anderen kennt
  return v.jugend;
}
// Was der Jugendtrainer einem Spieler zutraut: eine Spanne, die mit besserem Trainer enger wird und die Wahrheit immer enthält. Ausnahme: Fehlgriffe des Talentsichters
function prognose(S, v, p){
  const w = BALANCE.jugend.unschaerfe[jugendTrainer(S,v)]*(p.vage||1), mitte = p.potenzial + p.irr*w + (p.schein||0); // vage und schein nur bei Bewerbern (js/sichtung.js)
  return {mitte, von:Math.max(p.staerke, mitte-w), bis:Math.max(p.staerke, Math.min(95, mitte+w))};
}
function jugendUrteil(S, v, p){
  const k = spielerVon(S,v.id).map(q=>q.staerke).sort((a,b)=>b-a).slice(0,14), schnitt = k.reduce((a,x)=>a+x,0)/Math.max(1,k.length), d = prognose(S,v,p).mitte-schnitt;
  return d>=5 ? [3,'kann hier ein Star werden'] : d>=-2 ? [2,'kann Stammspieler werden'] : d>=-7 ? [1,'könnte den Kader ergänzen'] : [0,'wird es bei uns schwer haben'];
}
const jugendGehalt = p => gehaltFuer(p.staerke);
// Letzte Gelegenheit: Wer 18 ist, braucht vor der neuen Saison einen Profivertrag
const jugendAbschluss = (S, v) => S.spieltag>=SPIELTAGE-BALANCE.jugend.abschlussVor ? jugendVon(S,v).spieler.filter(p=>p.alter>=18) : [];

function profiWerden(S, v, p){ // ohne Prüfung, auch für den Saisonwechsel
  const j = v.jugend; j.spieler = j.spieler.filter(q=>q!==p);
  if(j.angebot && j.angebot.pid===p.id) j.angebot = null;
  p.staerke = Math.round(p.staerke); p.gehalt = jugendGehalt(p); p.vertragBis = vertragEnde(S, BALANCE.jugend.vertragsjahre); p.eigen = 1; p.frische = 100; p.moral = 2;
  ['irr','jt','mit','fest'].forEach(k=>delete p[k]);
  S.spieler.push(p);
}
function profivertrag(S, v, pid){
  const j = jugendVon(S,v), p = j.spieler.find(x=>x.id===pid);
  if(!p) return 'Der Spieler ist nicht mehr in der Jugend.';
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(p.alter<BALANCE.jugend.profiAb) return `Einen Profivertrag gibt es ab ${BALANCE.jugend.profiAb} Jahren.`;
  if(spielerVon(S,v.id).length+(feldVon(S,v.id,'vorvertraege')||[]).length>=BALANCE.kaderMax) return `Der Kader ist voll (${BALANCE.kaderMax} Spieler, vereinbarte Zugänge mitgezählt).`;
  profiWerden(S, v, p); coachTun(S, 'tal', BALANCE.coach.tun.profi);
  if(j.fanSaison!==S.saison){ j.fanSaison = S.saison; fanGefuehl(fansVon(S,v), {kurve:2, stamm:2, familie:2}); } // einmal je Saison
  return `${jname(p)} unterschreibt bis ${vertragJahr(p.vertragBis)} und gehört jetzt zum Kader.`;
}
function mittrainieren(S, v, pid){
  const j = jugendVon(S,v), p = j.spieler.find(x=>x.id===pid), n = BALANCE.jugend.mitPlaetze + (coachStufe(S, v.id, 'tal')>=1 ? 1 : 0); if(!p) return '';
  if(p.mit){ delete p.mit; return `${jname(p)} trainiert wieder nur mit der U19.`; }
  if(p.alter<16) return 'Bei den Profis darf man ab 16 Jahren mittrainieren.';
  if(j.spieler.filter(q=>q.mit).length>=n) return `Es gibt nur ${n} Plätze im Profitraining. Nimm zuerst jemanden heraus.`;
  p.mit = 1; return `${jname(p)} trainiert ab sofort bei den Profis mit.`;
}

// ----- Spieltag: U19-Spiele parallel zu den Profis, Entwicklung, Abwerbeversuche -----
function u19Staerke(S, v, t){
  if(!istMensch(S,v.id)) return BALANCE.jugend.gegner + ((v.niveau||65)-60)*BALANCE.jugend.jeNiveau + gauss()*3;
  const e = jugendVon(S,v).spieler.map(p=>p.staerke).sort((a,b)=>b-a).slice(0,11); while(e.length<11) e.push(BALANCE.jugend.start-4);
  return e.reduce((a,x)=>a+x,0)/11;
}
function jugendSpieltag(S, t){
  S.spiele.filter(sp=>sp.t===t && (istMensch(S,sp.h) || istMensch(S,sp.g))).forEach(sp=>{ // ein direktes Duell wird nur einmal gerechnet
    const vs = [vereinVon(S,sp.h), vereinVon(S,sp.g)], st = vs.map(v=>u19Staerke(S,v,t)), tore = [poisson(1.75*Math.pow(st[0]/st[1],3)), poisson(1.5*Math.pow(st[1]/st[0],3))];
    vs.forEach((v,s)=>{ if(!istMensch(S,v.id)) return;
      const j = v.jugend, e = j.spieler.slice().sort((a,b)=>b.staerke-a.staerke).slice(0,11), wer = {}, a = tore[s], g = tore[1-s];
      if(e.length) for(let i=0;i<a;i++){ const p = torschuetze(e); p.jt++; wer[p.id] = (wer[p.id]||0)+1; }
      j.bilanz[a>g?0:a===g?1:2]++; j.bilanz[3] += a; j.bilanz[4] += g;
      j.letztes = {t, heim:!s, geg:vs[1-s].id, tore:[a,g], wer:Object.entries(wer)};
    });
  });
  S.manager.forEach(m=>{ const v = vereinVon(S,m.verein); jugendEntwickeln(S, v); jugendAngebot(S, v); sichtungSpieltag(S, v, t); });
}
function jugendEntwickeln(S, v){
  const b = BALANCE.jugend, j = jugendVon(S,v), f = (1 + b.trainerWachstum*jugendTrainer(S,v))*(1 + b.etatWachstum*j.etat)*(1 + hausWirkung(v,'internat'));
  j.summe += j.etat; j.tage++;
  j.spieler.forEach(p=>{ p.staerke = Math.min(p.potenzial, Math.round((p.staerke + Math.max(0,p.potenzial-p.staerke)*b.wachstum/SPIELTAGE*f*(p.mit?b.mitWachstum:1)*zufall(0.3,1.7))*100)/100); });
  const kand = j.spieler.filter(p=>p.potenzial-p.staerke>8);
  if(kand.length && Math.random()<b.sprungChance){ const p = wahl(kand); p.staerke = Math.round((p.staerke+b.sprung)*100)/100;
    nachrichtAn(S, v.id, wahl([`U19: ${jname(p)} (${p.alter}, ${p.pos}) macht gerade einen großen Sprung.`, `U19: ${jname(p)} (${p.alter}, ${p.pos}) ist seinen Mitspielern plötzlich weit voraus.`, `U19: ${jname(p)} (${p.alter}, ${p.pos}) ist über Nacht gewachsen, spielerisch und um vier Zentimeter.`]), 'jugend'); }
}
function jugendAngebot(S, v){
  const b = BALANCE.jugend, j = v.jugend, a = j.angebot;
  if(a){ const p = j.spieler.find(x=>x.id===a.pid);
    if(p && --a.frist>0) return;
    j.angebot = null; if(p) nachrichtAn(S, v.id, `${jname(p)} hat vergeblich auf eine Antwort gewartet. ${jugendWechsel(S, v, p, a.vid, Math.round(a.betrag/2))}`, 'jugend');
    return; }
  if(S.spieltag>=SPIELTAGE || Math.random()>=b.angebotChance*(coachStufe(S, v.id, 'tal')>=3 ? BALANCE.coach.abwerben : 1)) return;
  const kand = j.spieler.filter(p=>p.alter>=16 && p.fest!==S.saison && p.potenzial>=b.angebotAb); if(!kand.length) return;
  const p = wahl(kand), ziel = wahl(S.vereine.filter(x=>!istMensch(S,x.id)));
  if(!ziel) return;
  const betrag = Math.max(50000, Math.round(marktwert(p)*zufall(0.5,0.9)/25000)*25000);
  j.angebot = {pid:p.id, vid:ziel.id, betrag, halten:Math.max(20000, Math.round(betrag*b.halteAnteil/5000)*5000), frist:2};
  nachrichtAn(S, v.id, `${ziel.name} lockt ${jname(p)} (${p.alter}, ${p.pos}) aus deiner Jugend. Er wartet zwei Spieltage auf deine Antwort.`, 'jugendgebot');
}
// Ein Jugendspieler geht; wer alt genug und gut genug ist, spielt künftig für den neuen Verein
function jugendWechsel(S, v, p, vid, betrag){
  const ziel = vereinVon(S,vid); v.jugend.spieler = v.jugend.spieler.filter(q=>q!==p);
  if(p.alter>=17){ profiWerden(S, v, p); delete p.eigen; p.verein = vid; p.moral = 0; }
  if(betrag){ v.konto += betrag; ziel.konto -= betrag; const b = feldVon(S,v.id,'buchungen'); if(b) b.push({t:S.spieltag, text:`Ausbildungsentschädigung ${jname(p)} von ${ziel.kurz}`, betrag, k:'Jugend'}); }
  return `Er wechselt zu ${ziel.name}${betrag ? `, die Ausbildungsentschädigung beträgt ${tsdT(betrag)}` : ''}.`;
}
function jugendAntwort(S, v, was){
  const j = jugendVon(S,v), a = j.angebot, p = a && j.spieler.find(x=>x.id===a.pid);
  if(!p) return 'Das Angebot gilt nicht mehr.';
  if(amSpieltag(S)) return 'Während des Spieltags geht das nicht.';
  if(was==='profi') return profivertrag(S, v, p.id);
  if(was==='halten'){ if(v.konto<a.halten) return 'Dafür reicht das Geld nicht.';
    v.konto -= a.halten; S.buchungen.push({t:S.spieltag, text:`Fördervertrag ${jname(p)}`, betrag:-a.halten, k:'Jugend'}); p.fest = S.saison; j.angebot = null;
    return `${jname(p)} unterschreibt einen Fördervertrag. In dieser Saison ist Ruhe.`; }
  j.angebot = null; return `${jname(p)} sagt Tschüss. ${jugendWechsel(S, v, p, a.vid, a.betrag)}`;
}
function jugendAbrechnung(S, v, buch){ const k = BALANCE.jugend.etat[jugendVon(S,v).etat]; if(k) buch('Jugendarbeit', -k, 'Jugend'); }

// ----- Karriereende: fällt in der Winterpause, damit der Manager planen kann -----
function karriereEnden(S){
  if(S.karriere===S.saison) return;
  S.karriere = S.saison;
  const b = BALANCE.karriereende, bald = new Set(alleVorvertraege(S).map(x=>x.pid));
  S.spieler.forEach(p=>{ const a = p.alter-(p.pos==='TW' ? b.torwart : 0), c = a>=36 ? 1 : b.chance[a]||0;
    if(p.leihe || p.frei || bald.has(p.id) || Math.random()>=c) return; // Leihspieler laufen über den Saisonwechsel weiter
    p.ende = S.saison; p.vk = null;
    nachrichtAn(S, p.verein, `${jname(p)} (${p.alter}) kündigt an: Nach dieser Saison ist Schluss.`, 'abschied'); });
}
// ----- Saisonwechsel, nach dem Hochzählen der Saison -----
// Fehlen Spieler, rückt zuerst die eigene Jugend nach, erst danach kommt ein Vertragsamateur
function kaderNachruecken(S, v){
  const texte = [], braucht = () => { const k = spielerVon(S,v.id); return k.filter(p=>p.pos==='TW').length<BALANCE.kaderPlan.TW ? 'TW' : k.length<BALANCE.kaderMin
    ? Object.keys(BALANCE.kaderPlan).sort((a,b)=>k.filter(p=>p.pos===a).length/BALANCE.kaderPlan[a]-k.filter(p=>p.pos===b).length/BALANCE.kaderPlan[b])[0] : null; };
  for(let pos; (pos = braucht()); ){
    if(spielerVon(S,v.id).length>=BALANCE.kaderMax) break;
    const p = jugendVon(S,v).spieler.filter(q=>q.alter>=BALANCE.jugend.profiAb && eignung(q,pos)>=1-BALANCE.malusNah).sort((a,b)=>b.staerke*eignung(b,pos)-a.staerke*eignung(a,pos))[0];
    if(p){ profiWerden(S, v, p); texte.push(`${jname(p)} (${p.pos}, Stärke ${sk(p.staerke)}) rückt aus der Jugend nach, weil der Kader zu klein ist.`); }
    else { const n = neuerSpieler(S, pos, v.niveau-8, ganz(18,21), v.id); n.vertragBis = S.saison+1; S.spieler.push(n); texte.push(`${jname(n)} (${n.pos}, Stärke ${sk(n.staerke)}) kommt als Vertragsamateur, damit der Kader reicht.`); }
  }
  return texte;
}
function jugendSaison(S, v){
  const b = BALANCE.jugend, j = jugendVon(S,v), [s,u,n,tp,tm] = j.bilanz, ab = [], neu = [];
  const best = j.spieler.slice().sort((x,y)=>y.jt-x.jt)[0];
  if(s+u+n) ab.push(`Die U19 beendet die Saison mit ${s} Siegen, ${u} Unentschieden und ${n} Niederlagen (${tp}:${tm} Tore).${best && best.jt ? ` Bester Torschütze: ${jname(best)} mit ${best.jt===1?'einem Tor':best.jt+' Toren'}.` : ''}`);
  j.spieler.forEach(p=>{ p.alter++; p.jt = 0; });
  const fort = j.spieler.filter(p=>p.alter>18), klein = S.vereine.filter(x=>!istMensch(S,x.id)).map(x=>[x, spielerVon(S,x.id).length]).sort((x,y)=>x[1]-y[1]).slice(0,6);
  const weg = [];
  fort.forEach(p=>{ const ziel = klein.length ? wahl(klein)[0] : null;
    if(p.potenzial>=b.abgangAb && ziel){ jugendWechsel(S, v, p, ziel.id, 0); ab.push(`${jname(p)} (${p.pos}) bekam keinen Profivertrag und wechselt ablösefrei zu ${ziel.name}.`); }
    else { j.spieler = j.spieler.filter(q=>q!==p); weg.push(jname(p)); } });
  if(weg.length) ab.push(`Ohne Profivertrag verabschieden sich in den Amateurfußball: ${weg.join(', ')}.`);
  // Für den neuen Jahrgang zählt der Etat der ganzen letzten Saison
  const etat = j.tage ? j.summe/j.tage : j.etat, zahl = b.jahrgang[Math.round(etat)];
  for(let i=0;i<zahl;i++){ const p = jugendspieler(S, v, Math.random()<0.7?15:16, etat); j.spieler.push(p); neu.push(`${jname(p)} (${p.alter}, ${p.pos}): ${jugendUrteil(S,v,p)[1]}`); }
  Object.assign(j, {summe:0, tage:0, bilanz:[0,0,0,0,0], letztes:null, angebot:null, probe:[]});
  return {ab, neu};
}
// Computervereine sammeln über die Jahre Spieler an, die Schwächsten gehen
function kaderStutzen(S){
  const bald = new Set(alleVorvertraege(S).map(x=>x.pid)), raus = new Set();
  S.vereine.forEach(v=>{ if(istMensch(S,v.id)) return;
    const k = spielerVon(S,v.id), n = {}; k.forEach(p=> n[p.pos] = (n[p.pos]||0)+1);
    let zuviel = k.length-BALANCE.kaderMax;
    k.sort((a,b)=>Math.max(a.staerke,a.potenzial-6)-Math.max(b.staerke,b.potenzial-6)).forEach(p=>{ if(zuviel>0 && n[p.pos]>BALANCE.kaderPlan[p.pos] && !p.leihe && !bald.has(p.id)){ raus.add(p.id); n[p.pos]--; zuviel--; } });
    v.elf = v.elf.filter(id=>!raus.has(id)); });
  S.spieler = S.spieler.filter(p=>!raus.has(p.id));
}
