// ================= Fenster nach dem Spieltag: Ergebnis, Besonderheiten, Elf des Spieltags =================
// Liegt wie das Spielerprofil über der Seite, darunter wartet der Spielbericht. Es ist das einzige Fenster nach dem Abpfiff:
// Von der Bilanz des Heimspiels steht hier nur eine Zeile, die zum ausführlichen Teil im Spielbericht führt.
let rueckAuf = null; // der gezeigte Rückblick
const RUECK_BILD = {plus:'bericht', minus:'bericht'};
const rueckBild = typ => typ==='karte' ? '<i class="tkarte r"></i>' : symbol(RUECK_BILD[typ] || typ);
const rueckTitel = r => r.pk===undefined ? `${r.t}. Spieltag` : r.n || `Pokal, ${POKAL_ALT[r.pk].n}`;
// Rückblick zum Spielbericht, falls es noch der neueste seiner Art ist
const rueckZu = (t, pokal) => { const r = (S.rueck||{})[pokal ? 'pokal' : 'liga']; return r && r.saison===S.saison && r.t===t ? r : null; };

function rueckFeld(r){
  const orte = grundOrte(r.elf.map(x=>[x[0], x[1]]));
  return `<div class="feld rueckfeld">${feldSVG()}${r.elf.map(([pid,platz,n,tore,vid,name])=>{ const v = vereinVon(S,vid), da = spielerMap(S)[pid];
    return `<button class="mk ${vid===S.eigen?'an':''}" ${ortStil(orte[pid])} ${da ? `data-sid="${pid}" data-rprofil="${pid}"` : 'disabled'} aria-label="${esc(name)}, ${POSITION[platz]}, ${esc(v.name)}, Note ${noteText(n)}${tore?`, ${tore} ${tore===1?'Tor':'Tore'}`:''}">${trikot(v, platz)}${tore?`<span class="rtor">${symbol('ball')}${tore>1?tore:''}</span>`:''}<span class="schild"><span>${esc(name)}</span></span><small>${esc(kurzname(v, S.vereine))}</small></button>`; }).join('')}</div>`;
}
function rueckElfTeil(r){
  if(!r.elf.length) return '';
  const meine = r.elf.filter(x=>x[4]===S.eigen), b = r.elf.find(x=>x[0]===r.best), oft = r.elf.filter(x=>x[6]>2).sort((a,c)=>c[6]-a[6])[0];
  return `<div class="karte"><h3>${r.pk===undefined ? 'Elf des Spieltags' : 'Elf der Pokalrunde'} <span class="leise">${r.form}</span></h3>${rueckFeld(r)}
    <p>${b ? `Bester Mann: <b>${esc(b[5])}</b> (${esc(vereinVon(S,b[4]).name)}), Note ${noteText(b[2])}${b[3]?`, ${b[3]} ${b[3]===1?'Tor':'Tore'}`:''}. ` : ''}${meine.length ? `Von dir dabei: <b>${meine.map(x=>esc(x[5])).join(', ')}</b>.` : 'Von dir ist diesmal keiner dabei.'}${oft ? ` ${esc(oft[5])} steht schon zum ${oft[6]}. Mal in dieser Saison drin.` : ''}</p>
    <p class="leise">Gewählt nach den Noten, dazu zählt, wer über sich hinauswächst.${meine.length?' Deine Spieler sind gelb umrandet.':''} Antippen zeigt das Profil.</p></div>`;
}
// Kurzfassung des eigenen Spiels, bei Heimspielen mit einer Zeile zur Bilanz
function rueckMeins(sp){
  if(!sp) return '';
  const h = sp.h===S.eigen && sp.hb, voll = h && sp.z>=h.kap;
  return `<div class="tafel ${{S:'sieg',U:'remis',N:'nied'}[ausgang(sp)]}"><div class="paar"><div>${wp(sp.h,'gross-w')}<b>${vname(sp.h,1)}</b></div><div class="zahl">${sp.th}:${sp.tg}</div><div>${wp(sp.g,'gross-w')}<b>${vname(sp.g,1)}</b></div></div>${sp.nv ? `<p class="mitte">${sp.elf ? `${sp.elf[0]}:${sp.elf[1]} im Elfmeterschießen` : 'nach Verlängerung'}</p>` : ''}
    ${h ? `<button class="vvzeile" data-rueck="heim"><span>Dein Heimspiel: <b>${voll ? 'ausverkauft' : `${Math.min(99,Math.round(sp.z/h.kap*100))} % ausgelastet`}</b></span><span>${euro(heimUmsatz(h))} Umsatz ›</span></button>` : ''}</div>`;
}
function rueckHtml(r){
  const pokal = r.pk!==undefined, runde = pokal ? pokalSpiele(S, r.pk, r.w) : S.spiele.filter(sp=>sp.t===r.t), meins = runde.find(sp=>sp.h===S.eigen || sp.g===S.eigen);
  const tab = pokal ? [] : tabelle(S), vor = pokal ? null : tabelleVor(S), ich = platzVon(tab, S.eigen), zeigen = tab.map((x,i)=>[x,i+1]).filter(([,p])=>p<=3 || Math.abs(p-ich)<=1);
  return `<div class="pkarte rueck" role="dialog" aria-modal="true" aria-label="Rückblick ${rueckTitel(r)}">
    <div class="pleiste"><h2 style="margin:0">${rueckTitel(r)}</h2><button class="knopf voll" data-rueck="zu">${meins && ['spieltag','pokalspiel'].includes(ansicht) ? 'Zum Spielbericht' : 'Schließen'}</button></div>
    ${rueckMeins(meins)}${pokal ? '' : rueckPresse(r)}
    <div class="${r.elf.length ? 'rspalten' : ''}"><div>${rueckElfTeil(r)}
      ${tab.length ? `<div class="karte" style="padding:6px 8px"><table>${zeigen.map(([x,p])=>`<tr class="${x.id===S.eigen?'eigen':''}">${platzBew(vor, x.id, p)}<td class="r">${p}.</td><td>${wp(x.id)}${vname(x.id,1)}</td><td class="r"><b>${x.pkt}</b> Pkt</td></tr>`).join('')}</table></div>` : ''}</div><div>
      <div class="karte"><h3>Das war los</h3>${r.txt.length ? `<ul class="rliste">${r.txt.map(x=>`<li class="${x.v.includes(S.eigen)?'an':''}">${rueckBild(x.typ)}<span>${esc(x.text)}</span></li>`).join('')}</ul>` : '<p>Ein Spieltag ohne besondere Vorkommnisse. Auch das gibt es.</p>'}
        <p class="leise">${stk(r.tore)} Tore in ${runde.length===1?'einem Spiel':runde.length+' Spielen'}, ${stk(r.z)} Zuschauer, ${r.gelb} Gelbe Karten${r.rot?`, ${r.rot===1?'ein Platzverweis':r.rot+' Platzverweise'}`:''}.</p></div>
      <div class="karte" style="padding:6px 8px"><table class="erg">${runde.map(sp=>`<tr class="${sp===meins?'eigen':''}"><td>${vname(sp.h,1)}${mensch(sp.h)}${wp(sp.h)}</td><td>${sp.th}:${sp.tg}${sp.nv?`<small>${sp.elf?`${sp.elf[0]}:${sp.elf[1]} i. E.`:'n. V.'}</small>`:''}</td><td>${wp(sp.g)}${vname(sp.g,1)}${mensch(sp.g)}</td></tr>`).join('')}</table></div>
    </div></div></div>`;
}
function rueckZeigen(r){
  if(!r || S.live) return;
  rueckAuf = r; $('rueck').innerHTML = rueckHtml(r); $('rueck').hidden = false; $('rueck').scrollTop = 0;
  document.body.classList.add('gesperrt'); wegAngleichen();
  const m = S.manager[S.aktiv]; if((m.rueck||0)<r.k){ m.rueck = r.k; speichern(); }
}
// Nach dem Abpfiff und bei der Übergabe an den nächsten Manager: nur, was er noch nicht gesehen hat
function rueckMelden(){ if(feierMelden()) return; if(S && !S.live && !S.uebergabe && !(S.schlange||[]).length) rueckZeigen(rueckUngesehen(S)); }
function rueckSchliessen(){
  if(!rueckAuf) return;
  rueckAuf = null; $('rueck').hidden = true; $('rueck').innerHTML = ''; document.body.classList.remove('gesperrt'); wegAngleichen(); losMelden();
}
function rueckKlick(d){
  if(d.rprofil){ profilZeigen(d.rprofil, rueckAuf ? rueckAuf.elf.map(x=>x[0]).filter(id=>spielerMap(S)[id]) : null); return true; }
  if(!d.rueck) return false;
  if(d.rueck==='liga' || d.rueck==='pokal'){ rueckZeigen((S.rueck||{})[d.rueck]); return true; }
  const r = rueckAuf; rueckSchliessen();
  if(d.rueck==='presse'){ zeige('presse'); return true; }
  if(d.rueck==='heim'){ if(!$('heimbilanz')) zeige(r && r.pk!==undefined ? 'pokalspiel' : 'spieltag'); const e = $('heimbilanz'); if(e) e.scrollIntoView(); }
  return true;
}
document.addEventListener('click', e=>{ if(rueckAuf && !profilAuf && e.target.id==='rueck') rueckSchliessen(); });
document.addEventListener('keydown', e=>{ if(rueckAuf && !profilAuf && e.key==='Escape') rueckSchliessen(); });
