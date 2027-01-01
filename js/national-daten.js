// ================= Nationalmannschaften: Länder, Verbände, Stärke (ohne Oberfläche) =================
// Kürzel wie in NATIONEN und in den Datensätzen. Länder, die nur hier vorkommen, stehen absichtlich nicht in NATIONEN: Von dort bekommen Spieler und Trainer ihre Herkunft.
// [Name, Flagge nach ISO, Namenspool, Niveau]. Niveau: So stark sind die besten 14 im Verhältnis zur Mitte der deutschen 1. Liga. Es gilt nur für erfundene Spieler,
// die irgendwo im Ausland ihr Geld verdienen. Wer in den Ligen des Spiels besser ist, verdrängt sie. Die fünf großen Länder stehen deshalb niedrig: Ihre Besten spielen alle im Spiel mit.
// UEFA: alle Verbände außer Russland, das gerade nicht mitspielen darf. 54 ergeben neun Qualifikationsgruppen zu sechst.
const NMLAND = {
 uefa:{GER:['Deutschland','DE','de',3], FRA:['Frankreich','FR','fr',4], ESP:['Spanien','ES','es',4], ENG:['England','ENG','en',4], ITA:['Italien','IT','it',3], POR:['Portugal','PT','pt',11], NED:['Niederlande','NL','nl',10],
  BEL:['Belgien','BE','nl',8], CRO:['Kroatien','HR','hr',7], SUI:['Schweiz','CH','SUI',6], DEN:['Dänemark','DK','da',6], AUT:['Österreich','AT','AUT',5], TUR:['Türkei','TR','tr',6], NOR:['Norwegen','NO','sv',7], UKR:['Ukraine','UA','sr',4],
  SWE:['Schweden','SE','sv',4], POL:['Polen','PL','pl',4], SRB:['Serbien','RS','sr',4], SCO:['Schottland','SCO','en',3], CZE:['Tschechien','CZ','cs',3], HUN:['Ungarn','HU','cs',3], GRE:['Griechenland','GR','el',3], WAL:['Wales','WAL','en',2],
  ROM:['Rumänien','RO','it',1], SVK:['Slowakei','SK','cs',1], SVN:['Slowenien','SI','hr',1], IRL:['Irland','IE','en',0], GEO:['Georgien','GE','el',0], ALB:['Albanien','AL','hr',0], BIH:['Bosnien-Herzegowina','BA','hr',-1],
  MAC:['Nordmazedonien','MK','sr',-3], NIR:['Nordirland','GB','en',-4], FIN:['Finnland','FI','sv',-4], ISL:['Island','IS','sv',-4], ISR:['Israel','IL','el',-4], MNE:['Montenegro','ME','sr',-5], BUL:['Bulgarien','BG','sr',-6], KOS:['Kosovo','XK','hr',-3],
  LUX:['Luxemburg','LU','de',-8], ARM:['Armenien','AM','el',-9], BLS:['Belarus','BY','sr',-9], KAZ:['Kasachstan','KZ','sr',-10], AZB:['Aserbaidschan','AZ','tr',-10], EST:['Estland','EE','sv',-11], CYP:['Zypern','CY','el',-11], LAT:['Lettland','LV','pl',-12], LIT:['Litauen','LT','pl',-12],
  FAR:['Färöer','FO','da',-13], MOL:['Moldau','MD','it',-14], MLT:['Malta','MT','it',-15], AND:['Andorra','AD','es',-20], LIE:['Liechtenstein','LI','de',-23], GIB:['Gibraltar','GI','en',-22], SMR:['San Marino','SM','it',-26]},
 conmebol:{ARG:['Argentinien','AR','es',12], BRA:['Brasilien','BR','pt',12], URU:['Uruguay','UY','es',7], COL:['Kolumbien','CO','es',7], ECU:['Ecuador','EC','es',5], PAR:['Paraguay','PY','es',1], PER:['Peru','PE','es',-2], CHL:['Chile','CL','es',-1], VEN:['Venezuela','VE','es',-3], BOL:['Bolivien','BO','es',-6]},
 caf:{MAR:['Marokko','MA','fr',8], SEN:['Senegal','SN','wa',6], NGA:['Nigeria','NG','ga',4], EGY:['Ägypten','EG','wa',2], ALG:['Algerien','DZ','fr',3], CIV:['Elfenbeinküste','CI','wa',4], CMR:['Kamerun','CM','wa',2], TUN:['Tunesien','TN','fr',0], GHA:['Ghana','GH','ga',2], MLI:['Mali','ML','wa',1], COD:['DR Kongo','CD','wa',1], RSA:['Südafrika','ZA','ga',-2], ANG:['Angola','AO','pt',-4], GUI:['Guinea','GN','wa',-3]},
 concacaf:{USA:['USA','US','en',4], MEX:['Mexiko','MX','es',4], CAN:['Kanada','CA','en',3], PAN:['Panama','PA','es',-3], CRC:['Costa Rica','CR','es',-4], JAM:['Jamaika','JM','ga',-4], HON:['Honduras','HN','es',-7], SLV:['El Salvador','SV','es',-10], CUW:['Curaçao','CW','nl',-7], HAI:['Haiti','HT','fr',-7]},
 afc:{JPN:['Japan','JP','ja',6], KOR:['Südkorea','KR','ko',4], IRN:['Iran','IR','tr',1], AUS:['Australien','AU','en',1], USB:['Usbekistan','UZ','tr',-2], QAT:['Katar','QA','tr',-6], SAU:['Saudi-Arabien','SA','tr',-5], IRQ:['Irak','IQ','tr',-5], JOR:['Jordanien','JO','tr',-5], VAE:['Ver. Arab. Emirate','AE','tr',-7], OMA:['Oman','OM','tr',-9], CHN:['China','CN','ko',-10]},
 ofc:{NZL:['Neuseeland','NZ','en',-6], NKL:['Neukaledonien','NC','fr',-18]}};
const NMKONF = {uefa:'Europa', conmebol:'Südamerika', caf:'Afrika', concacaf:'Nord- und Mittelamerika', afc:'Asien', ofc:'Ozeanien'};
const NMALLE = Object.assign({}, ...Object.values(NMLAND)), NMLISTE = Object.keys(NMALLE), NMEUROPA = Object.keys(NMLAND.uefa);
// Startplätze bei der WM mit 48 Mannschaften. Auf den anderen Kontinenten wird die Qualifikation nicht ausgespielt, die Plätze gehen nach Stärke mit etwas Zufall weg
const NMWM = {uefa:16, caf:10, afc:9, concacaf:6, conmebol:6, ofc:1};
// Kader mit 26 Spielern: [Plätze im Kader, Plätze in der Elf] je Gruppe von Positionen
const NMPLATZ = [[['TW'],3,1], [['LV'],2,1], [['IV'],4,2], [['RV'],2,1], [['DM'],4,2], [['LM','LA'],3,1], [['RM','RA'],3,1], [['OM'],2,1], [['ST'],3,1]];
// Termine je Saison, acht Länderspiele in den Pausen aus LAENDERPAUSEN: [Pause, Tage nach deren erstem Samstag]
const NMTAGE = [[0,0],[0,3],[0,7],[0,10],[1,0],[1,3],[2,0],[2,3]];
const NMTURNIER = {
 em:{name:'Europameisterschaft', kurz:'EM', die:'die EM', gruppen:6, dritte:4, runden:['Achtelfinale','Viertelfinale','Halbfinale','Finale'], ab:[5,11]},
 wm:{name:'Weltmeisterschaft', kurz:'WM', die:'die WM', gruppen:12, dritte:8, runden:['Sechzehntelfinale','Achtelfinale','Viertelfinale','Halbfinale','Finale'], ab:[5,11]}};
// Trikotfarben: Hemd und Besatz. Ohne Eintrag blau und weiß
const NMFARBE = {GER:'ffffff 17181a', FRA:'1d3f8f c8202f', ESP:'c8102e f7c516', ENG:'ffffff 1c2f6b', ITA:'1f66c1 ffffff', POR:'a3142b 0c6b3d', NED:'f36c21 17181a', BEL:'c8202f f7d117', CRO:'d81e2c ffffff', SUI:'d52b1e ffffff', DEN:'c60c30 ffffff', AUT:'d81e2c ffffff', TUR:'ffffff d81e2c', NOR:'ba0c2f 00205b', UKR:'ffd500 1c5aa6',
 SWE:'fecc00 1c5aa6', POL:'ffffff d4213d', SRB:'b8202f ffffff', SCO:'1b2a52 ffffff', CZE:'d7141a 1c3f78', HUN:'c8202f 2f7d4f', WAL:'c8202f ffffff', ROM:'fcd116 1c3f91', IRL:'16813f ffffff', GEO:'ffffff d81e2c', ALB:'d81e2c 17181a', MAC:'d20000 ffe600', NIR:'1a7a45 ffffff', BUL:'ffffff 16813f', MNE:'c40308 d3ae3b', LUX:'d81e2c 00a1de',
 ARM:'c8202f f2a800', BLS:'ffffff c8202f', LAT:'8e2433 ffffff', LIT:'fdb913 006a44', MLT:'c8202f ffffff', AND:'c8202f fedf00', GIB:'c8202f ffffff', ARG:'8fc5ea ffffff', BRA:'f7dd16 1a7a45', URU:'6cb6e4 17181a', COL:'fcd116 1c3f91', PAR:'d52b1e ffffff', PER:'ffffff d91023', CHL:'d52b1e 1c3f91', ECU:'ffdd00 1c3f91', VEN:'7b1e3a ffffff', BOL:'1f8a4c ffffff',
 MAR:'c1272d 0c6b3d', SEN:'ffffff 0c853f', NGA:'1a8a50 ffffff', EGY:'ce1126 ffffff', ALG:'ffffff 0c6b3d', CIV:'f77f00 ffffff', CMR:'0c7a5e ce1126', TUN:'ffffff e70013', GHA:'ffffff 17181a', MLI:'fcd116 14b53a', RSA:'ffcc00 0c6b3d', ANG:'ce1126 17181a', MEX:'146847 ffffff', USA:'ffffff 1c2f6b', CAN:'d81e2c ffffff', PAN:'d21034 ffffff', CRC:'ce1126 1c2f6b', JAM:'fed100 17181a',
 JPN:'1c2f7b ffffff', KOR:'d8323c 17181a', IRN:'ffffff da2032', AUS:'fdc82f 0c6b3d', QAT:'8a1538 ffffff', SAU:'ffffff 0c6b3d', IRQ:'1a7a45 ffffff', JOR:'ffffff ce1126', CHN:'de2910 ffde00', NZL:'ffffff 17181a'};
