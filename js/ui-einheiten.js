// ================= Training, Reiter „Wochenplan“: bis zu drei Einheiten je Tag, Pensum, Wirkung =================
const TAGNAME = ['Montag','Dienstag','Mittwoch','Donnerstag','Freitag'];
// Was der Plan im nächsten Spiel bringt, in Worten. plan und mehr wie aus planJetzt und mehrJetzt
function planWirkung(plan, mehr){
  const T = trainingVon(S), b = BALANCE.training, voll = belElfAnteil(S), rest = belElfAnteil(S, true), n = {}, alle = [...plan, ...mehr.flat()], hat = e => alle.includes(e);
  plan.forEach(e=>{ n[e] = (n[e]||0) + (itHarterTag(e) ? voll : 1); }); mehr.flat().forEach(e=>{ n[e] = (n[e]||0) + (itHarterTag(e) ? rest : 1); });
  const w = wochenWirkung({sp:n.spielform, at:n.athletik, an:n.angriff, ab:n.abwehr, st:n.standards, vi:n.video, pr:n.stabil}), pz = x => (Math.abs(x)*100).toLocaleString('de-DE',{maximumFractionDigits:1})+' %', aus = [];
  const an = w.an-1, ab = w.ab-1;
  if(an>0 || ab>0) aus.push(['Nächstes Spiel', Math.abs(an-ab)<1e-9 ? `Angriff und Abwehr +${pz(an)}` : [an>0 && `Angriff +${pz(an)}`, ab>0 && `Abwehr +${pz(ab)}`].filter(Boolean).join(', ')]);
  if(w.st>1) aus.push(['Ecken und Freistöße', `${pz(w.st-1)} mehr Tore daraus`]);
  if(w.kon<1) aus.push(['Kondition', `${pz(1-w.kon)} weniger Frischeverlust im Spiel`]);
  if(w.verl<1) aus.push(['Verletzungen', `${pz(1-w.verl)} weniger im Spiel`]);
  if(hat('mplan')){ const P = epPlan(S, S.eigen, spielVon(S, S.eigen)), B = Object.keys(epB(S, S.eigen)).length; aus.push(['Matchplan', wocheFertig(S) ? 'zählt für das übernächste Spiel, den Plan dafür legst du nach dem Abpfiff fest' : P ? `„${esc(epName(P))}“ ${epSitzt(epGeuebt(S, S.eigen, P.a, epGeplant(S)))} zum Anpfiff` : B ? 'nur Plan B wird geübt, ein Plan A fehlt' : '<span class="minus">es gibt noch keinen, die Einheit bringt so nichts</span>']); }
  if(hat('spielform')) aus.push(['Zusammenspiel', 'die Elf spielt sich ein']);
  if(hat('athletik')) aus.push(['Entwicklung', 'bessere Aussichten bei der nächsten Aufwertung, kleines Verletzungsrisiko']);
  if(plan.includes('spezial')) aus.push(['Fähigkeit', `${SF[T.sf][0]} für ${gruppenText(SF[T.sf][1])}`]);
  if(hat('frei') || hat('team')) aus.push(['Moral', hat('frei') ? 'steigt bei einigen, vor allem durch den ersten freien Tag' : 'steigt bei einigen, die gerade schlecht gelaunt sind']);
  return aus;
}
function pensumTeil(plan, mehr){
  const b = BALANCE.training.pensum, w = wochenFrische(plan, mehr), stufe = w.pensum<=b.frei ? '' : w.pensum<b.murrenAb ? 'U' : 'N', pokal = plan.includes('pokal');
  return `<div class="pensum"><p><b>Pensum: ${w.pensum===1?'eine Einheit':w.pensum+' Einheiten'}</b>, ${pensumText(w.pensum)}${pokal?' (das Pokalspiel zählt wie zwei)':''}</p><div class="balken ${stufe}"><i style="width:${Math.min(100, w.pensum/15*100)}%"></i></div>
    <p>Frische in dieser Woche <b class="${w.frische<0?'minus':w.frische>0?'plus':''}">${w.frische?vz(w.frische):'±0'}</b> durch das Training, wenn jemand alles mitmacht.${w.zuviel?` Davon kostet allein das hohe Pensum ${w.zuviel}.`:''}</p>
    ${w.pensum>b.frei ? `<p class="${stufe==='N'?'minus':'gelb'}">Ab der ${b.frei+1}. Einheit wird jede weitere teurer, und im Training verletzt sich leichter jemand.${stufe==='N'?` Ab der ${b.murrenAb}. murrt die Kabine.`:''} Auf Dauer hält das keine Elf durch.</p>`
      : w.pensum<b.frei ? `<p class="leise">Bis ${b.frei} Einheiten kostet das Pensum nichts extra.</p>` : `<p class="leise">Mehr geht, kostet ab jetzt aber zusätzlich Frische.</p>`}</div>`;
}
function trainingSeite(){
  const T = trainingVon(S), plan = planJetzt(S), mehr = mehrJetzt(S, plan), vorbei = wocheLaeuft(S) ? S.woche.tage.length : 0, kader = spielerVon(S,S.eigen);
  const stT = stabVon(S).training, vs = stT ? planVorschlag(S) : null;
  const assi = stT ? `<div class="karte"><h3 style="margin-top:0">Vorschlag von ${STAB.training.namen[stT-1]}</h3><p>${vs.tage.map((e,i)=>`${WTAGE[i]} ${einheitenName(e, vs.mehr[i])}`).join(' · ')}${vs.plan.includes('spezial')?`, Spezial ${SF[vs.sf][0]}`:''}</p><p class="leise">${vs.gruende.join(' ')}</p>
    <div class="reihe"><button class="knopf voll" data-akt="planUebernehmen">Vorschlag übernehmen</button><button class="knopf ${S.stab.auto?'voll':''}" data-akt="planAuto">${S.stab.auto?'✓ Plant jede Woche selbst':'Jede Woche selbst planen lassen'}</button></div></div>`
    : `<p class="leise">Ein Trainingsassistent schlägt dir jede Woche einen Plan vor. <button class="knopf" data-nav="stab">Personal</button></p>`;
  const opt = (liste, an) => liste.map(k=>`<option value="${k}" ${an===k?'selected':''}>${EINHEIT[k]}</option>`).join('');
  const zeile = (d, i) => { const e = plan[i], fest = i<vorbei, ruhig = ruhigerTag(e), M = fest ? mehr[i] : (T.mehr||[])[i]||[];
    const haupt = `<select data-tag="${i}" aria-label="${d}, Haupteinheit" ${fest || e==='jugendtag' || e==='pokal' ? 'disabled' : ''}>${['jugendtag','pokal'].includes(e) ? `<option selected>${EINHEIT[e]}</option>` : opt(HAUPTEINHEIT, e)}</select>`;
    const zusatz = ruhig ? `<span class="ruhig leise">${e==='frei' ? 'Der ganze Tag ist frei' : 'Keine weitere Einheit'}</span>`
      : [0,1].map(k=>`<select data-mehr="${i}|${k}" aria-label="${d}, ${TAGESZEIT[k+1]}" class="${M[k]?'':'leer'}" ${fest?'disabled':''}><option value="">${TAGESZEIT[k+1]}: nichts</option>${opt(ZUSATZEINHEIT, M[k])}</select>`).join('');
    return `<div class="tagplan ${fest?'vorbei':''}"><b>${d}</b>${haupt}${zusatz}</div>`; };
  return `${assi}
  <div class="karte"><p class="leise">${vorbei ? `Die Woche vor dem ${S.spieltag}. Spieltag läuft, ${TAGNAME[vorbei-1]} ist vorbei. Die übrigen Tage kannst du noch umstellen.` : wocheFertig(S) ? `Die Woche vor dem ${S.spieltag}. Spieltag ist schon gelaufen. Dieser Plan gilt für die Woche vor dem ${S.spieltag+1}. Spieltag.` : `Plan bis zum ${S.spieltag}. Spieltag`}</p>
    <div class="tagkopf"><span></span>${TAGESZEIT.map(z=>`<span>${z}</span>`).join('')}</div>${TAGNAME.map(zeile).join('')}
    <div class="tagplan spez"><b>Spezial</b><select id="sfWahl" aria-label="Fähigkeit im Spezialtraining">${Object.entries(SF).map(([k,[n,pos]])=>`<option value="${k}" ${T.sf===k?'selected':''}>${n} (${gruppenText(pos)})</option>`).join('')}</select></div>
    ${mehr.slice(vorbei).some(m=>m.length) ? '<button class="knopf" data-akt="mehrWeg" style="margin-top:8px">Zusatzeinheiten streichen</button>' : ''}</div>
  <div class="karte">${pensumTeil(plan, mehr)}<div class="wirkung">${planWirkung(plan, mehr).map(([a,t])=>`<p><b>${a}:</b> ${t}</p>`).join('')}</div>
    <details><summary>Was bringt welche Einheit?</summary>${Object.entries(EINHEIT_TEXT).map(([e,t])=>`<p><b>${EINHEIT[e]}:</b> ${t}</p>`).join('')}
      <p class="leise">Die gleiche Einheit bringt jedes weitere Mal in der Woche weniger. Spezialtraining und Extraschichten einzelner Spieler zählen nur am Vormittag, mit Zusatzeinheiten kommen die Sterne also nicht schneller. Verletzte machen nur Erholung. Nach Pokalspielen, am Jugendtag und an freien Tagen gibt es keine zweite Einheit.</p></details></div>
  ${belastungKarte()}
  <div class="karte"><h3 style="margin-top:0">Fähigkeiten im Kader</h3>${Object.entries(SF).map(([k,[n]])=>{ const ps = kader.filter(p=>sfStufe(p,k)).sort((a,c)=>sfStufe(c,k)-sfStufe(a,k));
    return `<p style="margin:4px 0"><b>${n}:</b> ${ps.length ? ps.map(p=>`${pname(p)} ${'★'.repeat(sfStufe(p,k))}`).join(', ') : '<span class="leise">niemand</span>'}</p>`; }).join('')}
    <p class="leise">Jede Stufe macht den Spieler in seinem Bereich 2 % stärker. Tempo stärkt Konter, Passspiel Kurzpassspiel, Kopfball Flügelspiel, Zweikampf das Pressing. Der Freistoßschütze bringt 3 % Torgefahr je Stufe, wer schießt, legst du in der Taktik fest, Reflexe helfen dem Torwart auch beim Elfmeter.</p></div>`;
}
function planGeaendert(r){ itBesetzen(S, true); speichern(); renderHalten(); if(r) melde(r); }
function einheitKlick(d){
  if(d.akt==='planUebernehmen'){ planSetzen(S, planVorschlag(S)); planGeaendert('Plan übernommen.'); return true; }
  if(d.akt==='planAuto'){ S.stab.auto = !S.stab.auto; if(S.stab.auto) planSetzen(S, planVorschlag(S)); planGeaendert(S.stab.auto ? 'Der Assistent plant ab jetzt jede Woche.' : 'Du planst wieder selbst.'); return true; }
  if(d.akt==='mehrWeg'){ delete trainingVon(S).mehr; planGeaendert('Es bleibt bei einer Einheit am Tag.'); return true; }
  return false;
}
function einheitWahl(t){
  if(t.id==='sfWahl') trainingVon(S).sf = t.value;
  else if(t.dataset.tag!==undefined) trainingVon(S).plan[+t.dataset.tag] = t.value;
  else if(t.dataset.mehr!==undefined){ const [i,k] = t.dataset.mehr.split('|').map(Number); mehrSetzen(S, i, k, t.value); }
  else return false;
  planGeaendert(); return true;
}
