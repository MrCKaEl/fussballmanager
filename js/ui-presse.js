// ================= Büro, Reiter „Presse“: Einladungen, Schlagzeilen, Reporter, eigene Ansagen, dazu die Karte für Vorfälle in der Trainingswoche =================
// Gesichter der Reporter: gezeichnet wie die Spieler, die Kennung bestimmt das Aussehen, die Laune den Ausdruck
const REPORTER = {b:{id:'regina76', vorname:'Regina', name:'Tappe', alter:30}, g:{id:'zuendorf10', vorname:'Ronny', name:'Zündorf', alter:58}, r:{id:'lampe11', vorname:'Piet', name:'Lampe', alter:27}};
const reporterBild = m => portraet({...REPORTER[m], verein:null, frische:90, moral:Math.round((presseVon(S).ton[m]-50)/15)}, 'reporter');
const folgenZeile = l => l.length ? `<p class="folgen">${l.map(([t,d])=>`<span class="${d>0?'plus':d<0?'minus':''}">${esc(t)}</span>`).join('')}</p>` : '<p class="folgen"><span>Keine spürbare Wirkung</span></p>';
const protTeil = l => l.map(x=>`<div class="pprot">${x.q ? `<p class="leise">${esc(MEDIUM[x.m].wer)}: ${esc(x.q)}</p>` : ''}<p><b>${esc(x.n)}</b></p><p>${esc(x.a)}</p>${folgenZeile(x.f)}</div>`).join('');

function presseFrageKarte(a){
  const f = a.fragen[a.i], m = FRAGE[f.k].m, n = a.fragen.length;
  return `<div class="karte pressefrage"><p class="leise">${presseTitel(a)}${n>1 ? ` · Frage ${a.i+1} von ${n}` : ''}</p>
    <div class="pfrage">${reporterBild(m)}<div><b>${MEDIUM[m].wer}</b><br><span class="leise">${MEDIUM[m].name}</span><p class="blase">${esc(fragenText(S, f))}</p></div></div>
    ${antworten(S, f).map((o,i)=>`<button class="knopf pwahl" data-pantwort="${i}"><b>${esc(o.n)}</b><small>${esc(o.i)}</small></button>`).join('')}
    ${a.i===0 ? `<div class="reihe pneben"><button class="knopf" data-akt="presseWeg">${a.art==='pk' ? 'Jemand anderen schicken' : 'Absagen'}</button></div><p class="leise">Du musst nicht hingehen. ${MEDIUM[m].wer} ist dann nur etwas verstimmt.</p>` : ''}</div>
    ${a.i && S.presse.prot ? `<div class="karte">${protTeil(S.presse.prot.slice().reverse())}</div>` : ''}`;
}
// Titelseite: die jüngste Schlagzeile groß, mit Bild
function titelseite(b){
  const p = b.pid && S.spieler.find(p=>p.id===b.pid), sp = S.spiele.find(s=>s.t===b.t && (s.h===S.eigen || s.g===S.eigen)), d = datumVon(S, begrenzt(b.t, 1, SPIELTAGE));
  return `<div class="zeitung m-${b.m}"><div class="zkopf"><b>${MEDIUM[b.m].name}</b><span>${b.t>SPIELTAGE ? 'Sommerausgabe' : `${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}`} · ${MEDIUM[b.m].art}</span></div>
    <div class="ztitel ${p || sp ? 'mitbild' : ''}"><div><h2>${esc(b.h)}</h2>${b.u ? `<p>${esc(b.u)}</p>` : ''}</div>${p ? portraet(p, 'zbild') : sp ? `<div class="zwappen">${wp(sp.h,'gross-w')}${wp(sp.g,'gross-w')}</div>` : ''}</div></div>`;
}
const blattZeile = b => `<div class="bzeile"><span class="btag">${b.t>SPIELTAGE ? 'Ende' : b.t+'.'}</span><span><b>${esc(b.h)}</b><br><span class="leise">${MEDIUM[b.m].name}</span></span></div>`;
function rufKarte(){
  const n = rufWarten(S), da = Object.keys(RUF).filter(k=>!RUF[k].da || RUF[k].da(S)); if(S.spieltag>SPIELTAGE) return '';
  return `<div class="karte"><h3>Selbst zum Hörer greifen</h3>${n ? `<p class="leise">Die Presse hat gerade erst von dir gehört. Wieder möglich in ${n===1 ? 'einem Spieltag' : n+' Spieltagen'}.</p>`
    : `<p class="leise">Eine Botschaft, alle ${BALANCE.presse.rufAbstand} Spieltage.</p>${da.map(k=>`<button class="knopf pwahl" data-pruf="${k}"><b>${RUF[k].n}</b><small>${RUF[k].i}</small></button>`).join('')}`}</div>`;
}
function presseSeite(){
  const P = presseVon(S), a = !amSpieltag(S) && presseAnfrage(S), l = P.blatt.slice().reverse(), F = vorfallVon(S).akten.slice().reverse(), worte = Object.keys(P.wort).filter(id=>P.wort[id]===S.saison).map(id=>S.spieler.find(p=>p.id===id && p.verein===S.eigen)).filter(Boolean);
  const A = P.ansage && P.ansage.t===S.spieltag ? vereinVon(S,P.ansage.vid) : null;
  return `${a ? presseFrageKarte(a) : P.prot && P.protT===S.spieltag ? `<div class="karte"><h3>Das hast du gesagt</h3>${protTeil(P.prot)}</div>` : ''}
  ${A ? `<div class="karte warn"><p><b>Du hast einen Sieg gegen ${esc(A.name)} angekündigt.</b> Alle haben es gehört.</p></div>` : ''}
  <div class="pspalten"><div>${l.length ? titelseite(l[0]) : '<div class="karte"><h3>Noch keine Schlagzeilen</h3><p>Die erste kommt nach dem nächsten Spieltag. Zündorf spitzt schon den Bleistift.</p></div>'}
    ${l.length>1 ? `<div class="karte">${l.slice(1,6).map(blattZeile).join('')}${l.length>6 ? `<details><summary>Ältere Schlagzeilen (${l.length-6})</summary>${l.slice(6).map(blattZeile).join('')}</details>` : ''}</div>` : ''}</div>
  <div><div class="karte"><h3>Wie sie über dich denken</h3>${Object.keys(MEDIUM).map(m=>`<div class="medium">${reporterBild(m)}<div><b>${MEDIUM[m].wer}</b>, ${MEDIUM[m].name}<br><span class="leise">${MEDIUM[m].info}</span><div class="balken"><i style="width:${Math.max(3,P.ton[m])}%"></i></div></div><span class="mton">${tonText(P.ton[m])}</span></div>`).join('')}
      <p class="leise">Wohlwollende Medien verstärken deine Worte und heben mit der Zeit die Stimmung der Fans.${P.schwein ? ` Im Phrasenschwein: ${P.schwein} €.` : ''}${worte.length ? ` Öffentlich unverkäuflich: ${worte.map(pname).join(', ')}.` : ''}</p></div>
    ${a ? '' : rufKarte()}
    ${F.length ? `<div class="karte"><h3>Vorfälle dieser Saison</h3>${F.map(x=>`<div class="bzeile"><span class="btag">${x.t}.</span><span><b>${esc(x.titel)}</b>${x.spaet ? '' : `<br><span class="leise">${x.team ? 'Entscheidung des Teams' : 'Deine Entscheidung'}: ${esc(x.wahl)}</span>`}<br>${esc(x.text)}</span></div>`).join('')}</div>` : ''}</div></div>`;
}
// Zeile im Fenster nach dem Spieltag
function rueckPresse(r){ const b = r.saison===S.saison && S.presse && S.presse.blatt.filter(b=>b.t===r.t).pop(); return b ? `<button class="karte rpresse" data-rueck="presse">${symbol('zeitung')}<span><span class="leise">${MEDIUM[b.m].name}</span><br><b>${esc(b.h)}</b></span><i class="pfeil"></i></button>` : ''; }
function presseAufgaben(){
  const a = !amSpieltag(S) && presseAnfrage(S), o = vorfallOffen(S);
  return [[o, 'blitz', o && `${esc(VORFALL[o.k].titel)}: deine Entscheidung`, 'data-nav="woche"'],
    [a, 'zeitung', a && (a.art==='pk' ? `Pressekonferenz, ${a.fragen.length===1 ? 'eine Frage' : a.fragen.length+' Fragen'} (freiwillig)` : `${presseTitel(a)} (freiwillig)`), 'data-nav="presse"', 1]];
}

// ----- Vorfälle in der Trainingswoche -----
function vorfallKarte(){
  const o = vorfallZeigen(S);
  return `<div class="karte warn pfall" role="alert"><h3>${symbol('blitz')} ${esc(o.titel)}</h3><p>${esc(o.text)}</p>
    ${o.wahl.map((w,i)=>`<button class="knopf pwahl" data-vfall="${i}" ${w[3]?'disabled':''}><b>${esc(w[0])}</b><small>${esc(w[1])}${w[3]?'. Dafür fehlt das Geld':''}</small></button>`).join('')}
    <div class="reihe pneben"><button class="knopf" data-nav="kader">Kader ansehen</button><button class="knopf" data-nav="geld">Finanzen</button></div></div>`;
}
function vorfallErgebnis(){
  const l = S.vorfall && S.vorfall.akten, x = l && l[l.length-1]; if(!x || x.spaet || x.team || x.t!==S.spieltag) return '';
  return `<div class="karte"><h3>${esc(x.titel)}</h3><p class="leise">Deine Entscheidung: ${esc(x.wahl)}</p><p>${esc(x.text)}</p>${!S.sponsor && S.sponsorWahl ? '<button class="knopf voll" data-nav="geld">Neuen Sponsor wählen</button>' : ''}</div>`;
}
function presseKlick(d){
  if(!S) return false;
  const oben = r => { speichern(); render(); window.scrollTo(0,0); if(r) melde(r); return true; };
  if(d.pantwort!==undefined) return oben(presseAntwort(S, +d.pantwort));
  if(d.pruf) return oben(presseRufen(S, d.pruf));
  if(d.akt==='presseWeg') return oben(presseAbsagen(S));
  if(d.vfall!==undefined){ const war = S.vorfall && S.vorfall.offen, r = vorfallEntscheiden(S, +d.vfall); return oben(war && S.vorfall.offen ? r : ''); }
  return false;
}
