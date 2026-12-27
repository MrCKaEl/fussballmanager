// ================= Seite „Heimspiele“: Vorverkauf der nächsten Heimspiele und Bilanz der gespielten =================
let heimAuf = null; // Nummer der aufgeklappten Bilanz in der Liste, null: die neueste
const heimGegner = sp => vereinVon(S, sp.g);
const heimTitel = sp => istPokal(sp) ? `Pokal, ${POKALRUNDE[sp.pk]}` : `${sp.t}. Spieltag`;
// Wochentag zu „d Tage vor dem Spiel“
function vvWann(sp, d){ const i = (istPokal(sp) ? 2 : 5)-d; return i>=0 ? `seit ${WOCHENTAG[i]}` : i>=-6 ? 'schon seit der Woche davor' : 'schon zwei Wochen vorher'; }
const vvUrteil = x => x.voll ? ['ausverkauft','S'] : x.wollen>=x.kap ? ['wohl bald ausverkauft','S'] : x.quote>=0.85 ? ['läuft gut','S'] : x.quote>=0.65 ? ['läuft ordentlich','U'] : ['läuft schleppend','N'];
const plaetzeBalken = (teile, kap) => `<div class="kbalken" aria-hidden="true">${teile.map(([k,x])=>`<i class="${k}" style="width:${Math.min(100,x/kap*100)}%"></i>`).join('')}</div>`;
const plaetzeLegende = l => `<p class="klegende">${l.map(([k,t])=>`<span><i class="${k}"></i>${t}</span>`).join('')}</p>`;

// Eine Zeile für Büro und Trainingswoche. Führt auf die Seite „Heimspiele“
function vorverkaufZeile(){
  const v = vereinVon(S,S.eigen); if(vvWartet(S,v)) return '';
  const sp = heimspieleOffen(S,v).find(x=>x.vv); if(!sp) return '';
  const x = vorverkaufStand(S,v,sp); if(!x) return '';
  const g = heimGegner(sp), [u] = vvUrteil(x), weg = x.dk+x.n;
  return `<button class="vvzeile" data-nav="heimspiele"><span>Vorverkauf gegen ${esc(kurzname(g,S.vereine))}: <b>${u}</b></span><span>${stk(weg)} von ${stk(x.kap)}</span>${plaetzeBalken([['dk',x.dk],['vk',x.n]], x.kap)}</button>`;
}
function vorverkaufKarte(sp){
  const v = vereinVon(S,S.eigen), x = vorverkaufStand(S,v,sp), g = heimGegner(sp), kopf = `<div class="hkopf">${wp(sp.g,'mittel')}<div><h3>${esc(g.name)}</h3><span class="leise">${heimTitel(sp)}${x && !istPokal(sp) && x.art!=='normal' ? ` · ${{derby:'Derby', top:'Spitzenspiel', keller:'Abstiegskandidat'}[x.art]}` : ''}</span></div></div>`;
  if(!x) return `<div class="karte">${kopf}<p class="leise">Der Vorverkauf hat noch nicht begonnen.</p></div>`;
  const [u, f] = vvUrteil(x), ziel = {preis:'Eintrittspreise', fans:'Fanarbeit'}, W = sp.vv, tage = W.v.slice(-6);
  const mehr = tage.map(([d,n],i)=>{ const vor = i ? tage[i-1][1] : W.v.length>tage.length ? W.v[W.v.length-tage.length-1][1] : 0, w = ((istPokal(sp)?2:5)-d+18)%6; return [WTAGE[w], Math.max(0,n-vor)]; }), max = Math.max(1, ...mehr.map(m=>m[1]));
  return `<div class="karte">${kopf}<p class="zahl ${f}">${stk(x.dk+x.n)} <small class="leise">von ${stk(x.kap)} Plätzen vergeben</small></p>
    ${plaetzeBalken([['dk',x.dk],['vk',x.n],['hr',Math.max(0,x.ziel-x.dk-x.n)]], x.kap)}
    ${plaetzeLegende([...(x.dk?[['dk',`Dauerkarten ${stk(x.dk)}`]]:[]), ['vk',`Vorverkauf ${stk(x.n)}`], ...(x.voll?[]:[['hr','noch erwartet']])])}
    <p>${x.voll ? `<b>Ausverkauft</b>, ${vvWann(sp, W.voll)}` : `${x.wollen>=x.kap ? 'Das Spiel ist <b>wohl bald ausverkauft</b>' : `Der Verkauf <b>${u}</b>`}. Erwartet werden etwa <b>${stk(x.ziel)}</b> Zuschauer (${Math.min(100,Math.round(x.quote*100))} %)`}.</p>
    <div class="vvtage">${mehr.map(([t,n])=>`<div><span>${stk(n)}</span><i style="height:${Math.max(2,Math.round(n/max*44))}px"></i><small>${t}</small></div>`).join('')}</div>
    <p class="leise">Verkaufte Karten an den letzten Tagen. Eine Karte kostet derzeit ${x.preis} €, fair fänden die Fans etwa ${Math.round(x.fair)} €. Bisher ${euro(W.p*eintrittFaktor(v)*(istPokal(sp)?0.5:1))}${istPokal(sp)?' für euch, die andere Hälfte bekommt der Gegner':''}. Abgerechnet wird nach dem Spiel.</p>
    ${x.rat.slice(0,2).map(([k,t])=>tippZeile({k, text:t}, ziel[k])).join('')}</div>`;
}
const TIPPZIEL = {preis:'Preise', shop:'Fanshop', fans:'Fans', ausbau:'Ausbau'};
const tippZeile = (x, name) => `<div class="tipp"><span>${esc(x.text)}${x.geld>0 ? ` <b class="plus">Etwa +${euro(x.geld)} je Spiel.</b>` : ''}</span>${x.k ? `<button class="knopf" data-heimziel="${x.k}">${name || TIPPZIEL[x.k]}</button>` : ''}</div>`;

// Bilanz eines gespielten Heimspiels, auch im Spielbericht
function heimKarte(sp, titel){
  const h = sp.hb; if(!h) return '';
  const v = vereinVon(S,S.eigen), voll = sp.z>=h.kap, ums = heimUmsatz(h), quote = sp.z/h.kap, max = Math.max(...h.posten.map(p=>p[1]), 1);
  const andere = heimBilanzen(S,v).filter(x=>x!==sp && !istPokal(x)===!istPokal(sp) && spielDatum(x)<spielDatum(sp)), schnitt = andere.length ? andere.reduce((a,x)=>a+heimUmsatz(x.hb),0)/andere.length : 0, d = ums-schnitt;
  const ohne = Math.round((h.will-h.kap)/100)*100, frueh = h.voll ? `, ${vvWann(sp, h.voll)}` : '';
  return `<div class="karte heimb">${titel || ''}
    <p class="zahl ${voll||quote>=0.85?'S':quote>=0.65?'U':'N'}">${voll ? 'Ausverkauft' : `${Math.min(99,Math.round(quote*100))} % ausgelastet`}</p>
    <p>${stk(sp.z)} von ${stk(h.kap)} Plätzen besetzt${voll?frueh:''}.${voll && ohne>=100 ? ` Etwa ${stk(ohne)} Leute bekamen keine Karte mehr.` : !voll ? ` ${stk(h.kap-sp.z)} blieben leer.` : ''}</p>
    ${plaetzeBalken([['dk',h.dk],['vk',h.vvk],['tk',h.kasse]], h.kap)}
    ${plaetzeLegende([...(h.dk?[['dk',`Dauerkarten ${stk(h.dk)}`]]:[]), ['vk',`Vorverkauf ${stk(h.vvk)}`], ['tk',`Tageskasse ${stk(h.kasse)}`]])}
    <div class="reihe" style="justify-content:space-between;margin-top:14px"><b>Umsatz${istPokal(sp)?' (euer Anteil)':''}</b><b class="plus" style="font-size:20px">${euro(ums)}</b></div>
    ${schnitt ? `<p class="leise" style="margin:2px 0 0">${Math.abs(d)<schnitt*0.03 ? 'So viel wie sonst bei Heimspielen.' : `${euro(Math.abs(d))} ${d>0?'mehr':'weniger'} als im Schnitt der ${istPokal(sp)?'Pokalheimspiele':'Heimspiele'} davor.`}</p>` : ''}
    <div class="pbalken">${h.posten.map(([n,x])=>`<div><span>${n}</span><span>${euro(x)}</span><div class="balken"><i style="width:${Math.max(1,x/max*100)}%"></i></div></div>`).join('')}</div>
    <p class="leise">Eine Karte kostete im Schnitt ${h.preis.toLocaleString('de-DE')} €.${h.dk ? ' Die Dauerkarten sind schon vor der Saison abgerechnet.' : ''}${istPokal(sp) ? ' Im Pokal teilen sich beide Vereine die Eintrittsgelder.' : ''}</p>
    <h4>Was besser ginge</h4>${h.tipps.length ? h.tipps.map(x=>tippZeile(x)).join('') : '<p>Nichts Dringendes. Der Schatzmeister lächelt, und das kommt selten vor.</p>'}</div>`;
}
function heimspieleSeite(){
  const v = vereinVon(S,S.eigen), offen = heimspieleOffen(S,v), jetzt = offen.filter(x=>x.vv), zeigen = jetzt.length ? jetzt.slice(0,3) : offen.slice(0,1), l = heimBilanzen(S,v), auf = l.find((x,i)=>i===(heimAuf===null ? 0 : heimAuf));
  return `<h2>Heimspiele</h2>${vvWartet(S,v) ? '<div class="karte warn"><p>Der Verkauf der Einzelkarten beginnt, sobald der Preis der Dauerkarten feststeht.</p><button class="knopf voll" data-heimziel="fans">Dauerkarten festlegen</button></div>' : ''}
    ${zeigen.length ? `<h3>Vorverkauf</h3><div class="raster vvraster">${zeigen.map(vorverkaufKarte).join('')}</div><p class="leise">Ein neuer Preis gilt nur für Karten, die noch nicht verkauft sind.</p>` : ''}
    <h3>Gespielt</h3>${l.length ? `<div class="karte liste">${l.map((sp,i)=>`<button class="zeile ${sp===auf?'an':''}" data-heim="${sp===auf?-1:i}" aria-expanded="${sp===auf}" style="grid-template-columns:minmax(0,1fr) auto"><span>${wp(sp.g)} <b>${esc(heimGegner(sp).name)}</b> ${sp.th}:${sp.tg}<br><span class="info">${heimTitel(sp)} · ${stk(sp.z)} Zuschauer, ${sp.z>=sp.hb.kap?'ausverkauft':Math.min(99,Math.round(sp.z/sp.hb.kap*100))+' %'}</span></span><span class="st" style="font-size:20px">${tsdT(tsdRund(heimUmsatz(sp.hb)))}<small>Umsatz</small></span></button>${sp===auf?heimKarte(sp):''}`).join('')}</div>` : '<p class="leise">Nach dem nächsten Heimspiel steht hier, wie viele kamen, was sie ausgegeben haben und was besser ginge.</p>'}`;
}
function heimKlick(d){
  if(d.heim!==undefined){ heimAuf = +d.heim; renderHalten(); return true; }
  if(!d.heimziel) return false;
  if(d.heimziel==='preis'){ zeige('geld'); const e = $('eintritt'); if(e) e.scrollIntoView(); }
  else if(d.heimziel==='ausbau'){ stadionTab = 'ausbau'; zeige('stadion'); }
  else { fanTab = d.heimziel==='shop' ? 'shop' : 'fans'; zeige('fans'); }
  return true;
}
