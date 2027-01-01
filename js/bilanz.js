// ================= Bilanz der Spieltage: Ergebnis, Vergleich, Ausschläge (ohne Oberfläche) =================
// Grundlage sind allein die Buchungen. Es wird nichts zusätzlich gespeichert, alte Spielstände funktionieren unverändert.
// Einmalig: fällt unregelmäßig an und wird deshalb mit 0 € verglichen. Alles andere ist Tagesgeschäft und wird mit gleichartigen Spieltagen verglichen.
const EINMALIG = ['Transfers','Vorstand','Dauerkarten','Pokal','Europa','Vorbereitung','Winterpause','Stadionbau','Veranstaltungen','Strafen','Kreditaufnahme','Fanarbeit','Presse','Vorfälle','Ausbildungsentschädigung','Abstellung'];
const istEinmalig = k => EINMALIG.includes(k);
// Sehr alte Buchungen haben noch keinen Posten
const postenVon = x => x.k==='Kredit' && x.betrag>0 ? 'Kreditaufnahme' : /^Ausbildungsentschädigung/.test(x.text) ? 'Ausbildungsentschädigung' : x.k || (/^Zuschauer/.test(x.text) ? 'Zuschauer' : /^Fernseh/.test(x.text) ? 'Fernsehen' : /^Gehält/.test(x.text) ? 'Gehälter' : /^Betrieb/.test(x.text) ? 'Betrieb' : 'Sonstiges');
const mitte = l => { const a = l.slice().sort((x,y)=>x-y), n = a.length; return n ? (a[(n-1)>>1] + a[n>>1])/2 : 0; };

// Je Spieltag des aktiven Managers: summe, laufend (nur Tagesgeschäft), konto danach, posten, sonst (Vergleich je Posten), gruende (starke Abweichungen, größte zuerst)
function spieltagBilanz(S){
  const B = BALANCE.bilanz, tage = {};
  const tag = t => tage[t] = tage[t] || {t, spiel:null, heim:false, fertig:t<1 || t>SPIELTAGE, summe:0, laufend:0, posten:{}, buchungen:[], sonst:null, gruende:[]};
  S.spiele.forEach(s=>{ if(s.h!==S.eigen && s.g!==S.eigen) return; if(s.th===null || (amSpieltag(S) && s.t===S.spieltag)) return;
    Object.assign(tag(s.t), {spiel:s, heim:s.h===S.eigen, fertig:true}); });
  S.buchungen.forEach(b=>{ const x = tag(b.t), k = postenVon(b); x.buchungen.push(b); x.posten[k] = (x.posten[k]||0) + b.betrag; x.summe += b.betrag; if(!istEinmalig(k)) x.laufend += b.betrag; });
  const liste = Object.values(tage).filter(x=>x.buchungen.length).sort((a,c)=>a.t-c.t);
  let konto = vereinVon(S,S.eigen).konto; for(let i=liste.length-1; i>=0; i--){ liste[i].konto = konto; konto -= liste[i].summe; }
  // Heim- und Auswärtsspiele getrennt, sonst wäre jedes Heimspiel ein Ausschlag
  const gespielt = liste.filter(x=>x.spiel), art = h => gespielt.filter(x=>x.heim===h), schnitt = {};
  [true,false].forEach(h=>{ const l = art(h), ks = [...new Set(l.flatMap(x=>Object.keys(x.posten)))].filter(k=>!istEinmalig(k));
    schnitt[h?'heim':'gast'] = {n:l.length, laufend:l.length ? l.reduce((a,x)=>a+x.laufend,0)/l.length : 0, mitte:mitte(l.map(x=>x.laufend)), posten:Object.fromEntries(ks.map(k=>[k, mitte(l.map(x=>x.posten[k]||0))]))}; });
  const umsatz = mitte(gespielt.map(x=>-x.buchungen.reduce((a,b)=>a+(b.betrag<0 && !istEinmalig(postenVon(b)) ? b.betrag : 0),0)));
  const grenze = Math.max(B.mindest, umsatz*B.anteil);
  liste.forEach(x=>{ const v = schnitt[x.heim?'heim':'gast']; if(x.spiel && v.n>=B.vergleich) x.sonst = v;
    const ks = [...new Set([...Object.keys(x.posten), ...(x.sonst ? Object.keys(x.sonst.posten) : [])])];
    x.gruende = ks.filter(k=>istEinmalig(k) || x.sonst).map(k=>{ const ist = x.posten[k]||0, sonst = istEinmalig(k) ? 0 : x.sonst.posten[k]||0; return {k, ist, sonst, diff:ist-sonst}; })
      .filter(g=>Math.abs(g.diff)>=grenze).sort((a,c)=>Math.abs(c.diff)-Math.abs(a.diff)); });
  return {tage:liste, schnitt, grenze};
}
// Einnahmen und Ausgaben getrennt nach Posten, größte zuerst
function postenGeteilt(buchungen){
  const ein = {}, aus = {}; buchungen.forEach(b=>{ const z = b.betrag<0 ? aus : ein, k = postenVon(b); z[k] = (z[k]||0) + b.betrag; });
  const teil = z => { const l = Object.entries(z).filter(x=>x[1]).sort((a,c)=>Math.abs(c[1])-Math.abs(a[1])); return {liste:l, summe:l.reduce((a,x)=>a+x[1],0)}; };
  return {ein:teil(ein), aus:teil(aus)};
}
