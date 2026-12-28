// ================= Deutschland unterhalb und oberhalb der eigenen Liga: 1. bis 3. Liga (alles erfunden) =================
// Aufbau wie in js/ausland-daten.js. Die Liga, in der gerade gespielt wird, steht ausführlich in S.vereine, die beiden anderen schlank in S.welt.
// vereine nur für die 2. und 3. Liga, die erste steht in VEREINE (js/daten.js). Die letzten sechs der 3. Liga warten in der Regionalliga.
const DEUTSCH = ['GER','GE2','GE3']; // von oben nach unten
const MIX_D2 = [['GER',66],['AUT',5],['SUI',2],['POL',4],['CRO',3],['SRB',2],['TUR',5],['NED',3],['DEN',3],['GHA',2],['SEN',2],['BRA',1],['JPN',1],['KOR',1]];
Object.assign(LAND, {
 GER:{name:'1. Liga', kurz:'1. Liga', in:'in der 1. Liga', aus:'aus der 1. Liga', stark:[6,-6], ansehen:[90,40], geld:1, aufschlag:1, sprache:'de', mix:Object.entries(NATIONEN).map(([k,v])=>[k,v[2]]), vereine:[]},
 GE2:{name:'2. Liga', kurz:'2. Liga', in:'in der 2. Liga', aus:'aus der 2. Liga', stark:[-4,-13], ansehen:[62,34], geld:0.6, aufschlag:0.95, sprache:'de', mix:MIX_D2,
  vereine:[['Noris Nürnberg','NOR',48000],['Leinestadt Hannover','LSH',49000],['Grubenwehr Gelsenkirchen','GWG',62000],['SC Rheinufer Düsseldorf','RUD',52000],['Elbterrassen Dresden','ETD',32000],['SV Salzhafen 09','SLH',18000],
   ['Barbarossa Kaiserslautern','BKL',49000],['Fächerstadt Karlsruhe','FKA',34000],['FC Kohlenberg','KOB',24000],['Leineweber Bielefeld','LWB',27000],['Kogge Rostock','KRO',29000],['Eintracht Lindenbruch','LIB',21000],
   ['Burglöwen Braunschweig','BLB',23000],['Fortuna Ziegelbach','ZIB',22000],['Bergwerk Bochum','BWB',26000],['Union Eisenfurt','EIF',19000],['VfL Karstenwerder','KAW',16500],['TSV Mühlenrode','MÜR',15000]]},
 GE3:{name:'3. Liga', kurz:'3. Liga', in:'in der 3. Liga', aus:'aus der 3. Liga', stark:[-11,-20], ansehen:[42,22], geld:0.35, aufschlag:0.9, sprache:'de', mix:MIX_D2,
  vereine:[['Halbkugel Magdeburg','HKM',30000],['Kaiserpfalz Aachen','KPA',32000],['Zeche Essen','ZES',20000],['Binnenhafen Duisburg','BHD',31000],['Quadrate Mannheim','QUM',24000],['Prinzipal Münster','PRM',14000],
   ['VfB Oberkirchberg','OKB',10500],['Steinerne Brücke Regensburg','SBG',15000],['Spatzennest Ulm','SNU',17000],['Friedenssaal Osnabrück','FSO',16000],['SpVgg Hinterwalden','HIW',9000],['Marktkirche Halle','MKH',15000],
   ['SV Stromfelde','STF',8800],['TuS Deichhausen','DEI',8200],['Wacker Tannenried','TAR',7900],['SC Nordersand','NOS',7500],['Holstentor Lübeck','HTL',11000],['FC Blau-Gelb Krummbeck','KRB',6800],
   ['FC Wiesengrund','WIG',3200],['Concordia Schafbrücken','SBR',3600],['SV Moorkirchen','MOK',2800],['Germania Kuhstedt-Süd','KUS',2400],['TSV Rübenfelde','RÜF',1900],['SG Hasenmoor/Entenfang','HEN',1500]]}});
LAENDER.forEach(l=>{ LAND[l].kurz = LAND[l].name; LAND[l].aus = `aus ${LAND[l].name}`; });
