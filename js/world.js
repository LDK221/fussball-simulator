/* Fußball-Welt-Simulator – feste Weltdaten: Länder, Ligen, Auf-/Abstieg, Europapokal-Plätze */
(function (g) {
  'use strict';
  const FS = g.FS = g.FS || {}; const W = FS.W = {};
  // Code | ISO (Flagge) | Name | englischer Name (+ weitere Schreibweisen) | Verband | Spielstärke
  const RAW = `
GER|de|Deutschland|Germany|UEFA|85
FRA|fr|Frankreich|France|UEFA|88
ESP|es|Spanien|Spain|UEFA|88
ENG|gb-eng|England|England|UEFA|87
ITA|it|Italien|Italy|UEFA|83
POR|pt|Portugal|Portugal|UEFA|86
NED|nl|Niederlande|Netherlands,HOL|UEFA|84
BEL|be|Belgien|Belgium|UEFA|81
CRO|hr|Kroatien|Croatia|UEFA|80
SUI|ch|Schweiz|Switzerland|UEFA|79
DEN|dk|Dänemark|Denmark|UEFA|79
AUT|at|Österreich|Austria|UEFA|78
TUR|tr|Türkei|Turkey,Türkiye|UEFA|78
NOR|no|Norwegen|Norway|UEFA|80
SWE|se|Schweden|Sweden|UEFA|77
UKR|ua|Ukraine|Ukraine|UEFA|76
POL|pl|Polen|Poland|UEFA|76
SRB|rs|Serbien|Serbia,SER|UEFA|76
SCO|gb-sct|Schottland|Scotland|UEFA|75
WAL|gb-wls|Wales|Wales|UEFA|73
CZE|cz|Tschechien|Czech Republic,Czechia|UEFA|75
HUN|hu|Ungarn|Hungary|UEFA|75
GRE|gr|Griechenland|Greece|UEFA|75
ROU|ro|Rumänien|Romania,ROM|UEFA|73
SVK|sk|Slowakei|Slovakia|UEFA|73
SVN|si|Slowenien|Slovenia|UEFA|73
IRL|ie|Irland|Republic of Ireland,Ireland,IRE,ROI|UEFA|72
NIR|gb-nir|Nordirland|Northern Ireland|UEFA|68
RUS|ru|Russland|Russia|UEFA|75
BIH|ba|Bosnien-Herzegowina|Bosnia and Herzegovina,Bosnia-Herzegovina|UEFA|71
ALB|al|Albanien|Albania|UEFA|71
GEO|ge|Georgien|Georgia,Georgia (country)|UEFA|71
ISL|is|Island|Iceland|UEFA|70
FIN|fi|Finnland|Finland|UEFA|69
MKD|mk|Nordmazedonien|North Macedonia,Macedonia|UEFA|68
MNE|me|Montenegro|Montenegro|UEFA|68
KVX|xk|Kosovo|Kosovo,KOS|UEFA|70
ISR|il|Israel|Israel|UEFA|70
BUL|bg|Bulgarien|Bulgaria|UEFA|67
ARM|am|Armenien|Armenia|UEFA|65
AZE|az|Aserbaidschan|Azerbaijan|UEFA|63
KAZ|kz|Kasachstan|Kazakhstan|UEFA|64
BLR|by|Belarus|Belarus|UEFA|65
LUX|lu|Luxemburg|Luxembourg|UEFA|65
CYP|cy|Zypern|Cyprus|UEFA|62
EST|ee|Estland|Estonia|UEFA|60
LVA|lv|Lettland|Latvia|UEFA|60
LTU|lt|Litauen|Lithuania|UEFA|59
FRO|fo|Färöer|Faroe Islands|UEFA|59
MDA|md|Moldau|Moldova|UEFA|58
MLT|mt|Malta|Malta|UEFA|56
AND|ad|Andorra|Andorra|UEFA|54
GIB|gi|Gibraltar|Gibraltar|UEFA|48
LIE|li|Liechtenstein|Liechtenstein|UEFA|47
SMR|sm|San Marino|San Marino|UEFA|44
ARG|ar|Argentinien|Argentina|CONMEBOL|88
BRA|br|Brasilien|Brazil|CONMEBOL|86
URU|uy|Uruguay|Uruguay|CONMEBOL|81
COL|co|Kolumbien|Colombia|CONMEBOL|80
ECU|ec|Ecuador|Ecuador|CONMEBOL|78
PAR|py|Paraguay|Paraguay|CONMEBOL|75
CHI|cl|Chile|Chile|CONMEBOL|73
PER|pe|Peru|Peru|CONMEBOL|72
VEN|ve|Venezuela|Venezuela|CONMEBOL|72
BOL|bo|Bolivien|Bolivia|CONMEBOL|68
USA|us|USA|United States,US|CONCACAF|77
MEX|mx|Mexiko|Mexico|CONCACAF|77
CAN|ca|Kanada|Canada|CONCACAF|76
PAN|pa|Panama|Panama|CONCACAF|72
CRC|cr|Costa Rica|Costa Rica|CONCACAF|71
JAM|jm|Jamaika|Jamaica|CONCACAF|70
HON|hn|Honduras|Honduras|CONCACAF|68
HAI|ht|Haiti|Haiti|CONCACAF|66
CUW|cw|Curaçao|Curaçao,Curacao|CONCACAF|66
SUR|sr|Suriname|Suriname|CONCACAF|65
SLV|sv|El Salvador|El Salvador|CONCACAF|64
GUA|gt|Guatemala|Guatemala|CONCACAF|64
TRI|tt|Trinidad und Tobago|Trinidad and Tobago|CONCACAF|63
NCA|ni|Nicaragua|Nicaragua|CONCACAF|58
DOM|do|Dominikanische Republik|Dominican Republic|CONCACAF|58
CUB|cu|Kuba|Cuba|CONCACAF|57
MAR|ma|Marokko|Morocco|CAF|82
SEN|sn|Senegal|Senegal|CAF|80
NGA|ng|Nigeria|Nigeria|CAF|78
CIV|ci|Elfenbeinküste|Ivory Coast,Côte d'Ivoire,Cote d'Ivoire|CAF|78
EGY|eg|Ägypten|Egypt|CAF|77
ALG|dz|Algerien|Algeria|CAF|77
CMR|cm|Kamerun|Cameroon|CAF|75
GHA|gh|Ghana|Ghana|CAF|75
MLI|ml|Mali|Mali|CAF|75
TUN|tn|Tunesien|Tunisia|CAF|74
COD|cd|DR Kongo|DR Congo,Democratic Republic of the Congo,Congo DR,DRC|CAF|74
RSA|za|Südafrika|South Africa|CAF|72
BFA|bf|Burkina Faso|Burkina Faso|CAF|72
GUI|gn|Guinea|Guinea|CAF|71
CPV|cv|Kap Verde|Cape Verde|CAF|71
GAB|ga|Gabun|Gabon|CAF|70
ANG|ao|Angola|Angola|CAF|70
ZAM|zm|Sambia|Zambia|CAF|69
EQG|gq|Äquatorialguinea|Equatorial Guinea|CAF|68
GAM|gm|Gambia|Gambia,The Gambia|CAF|68
UGA|ug|Uganda|Uganda|CAF|67
BEN|bj|Benin|Benin|CAF|67
MOZ|mz|Mosambik|Mozambique|CAF|66
GNB|gw|Guinea-Bissau|Guinea-Bissau|CAF|66
KEN|ke|Kenia|Kenya|CAF|65
MTN|mr|Mauretanien|Mauritania|CAF|65
TOG|tg|Togo|Togo|CAF|65
ZIM|zw|Simbabwe|Zimbabwe|CAF|65
SDN|sd|Sudan|Sudan|CAF|65
COM|km|Komoren|Comoros|CAF|65
TAN|tz|Tansania|Tanzania|CAF|64
LBY|ly|Libyen|Libya|CAF|64
MAD|mg|Madagaskar|Madagascar|CAF|64
CGO|cg|Kongo|Congo,Republic of the Congo|CAF|64
NAM|na|Namibia|Namibia|CAF|63
SLE|sl|Sierra Leone|Sierra Leone|CAF|63
NIG|ne|Niger|Niger|CAF|62
RWA|rw|Ruanda|Rwanda|CAF|62
MWI|mw|Malawi|Malawi|CAF|61
LBR|lr|Liberia|Liberia|CAF|61
BDI|bi|Burundi|Burundi|CAF|61
CTA|cf|Zentralafrikanische Republik|Central African Republic|CAF|60
ETH|et|Äthiopien|Ethiopia|CAF|60
BOT|bw|Botswana|Botswana|CAF|60
JPN|jp|Japan|Japan|AFC|80
KOR|kr|Südkorea|South Korea,Korea Republic|AFC|78
IRN|ir|Iran|Iran,IR Iran|AFC|77
AUS|au|Australien|Australia|AFC|75
UZB|uz|Usbekistan|Uzbekistan|AFC|73
KSA|sa|Saudi-Arabien|Saudi Arabia|AFC|72
QAT|qa|Katar|Qatar|AFC|71
JOR|jo|Jordanien|Jordan|AFC|71
IRQ|iq|Irak|Iraq|AFC|70
UAE|ae|Ver. Arab. Emirate|United Arab Emirates|AFC|70
OMA|om|Oman|Oman|AFC|67
BHR|bh|Bahrain|Bahrain|AFC|66
CHN|cn|China|China,China PR|AFC|65
SYR|sy|Syrien|Syria|AFC|65
IDN|id|Indonesien|Indonesia|AFC|65
PLE|ps|Palästina|Palestine|AFC|64
THA|th|Thailand|Thailand|AFC|64
VIE|vn|Vietnam|Vietnam|AFC|63
MAS|my|Malaysia|Malaysia|AFC|62
KGZ|kg|Kirgisistan|Kyrgyzstan|AFC|62
TJK|tj|Tadschikistan|Tajikistan|AFC|62
LBN|lb|Libanon|Lebanon,LIB|AFC|62
PRK|kp|Nordkorea|North Korea,Korea DPR|AFC|62
KUW|kw|Kuwait|Kuwait|AFC|61
IND|in|Indien|India|AFC|60
TKM|tm|Turkmenistan|Turkmenistan|AFC|59
PHI|ph|Philippinen|Philippines|AFC|58
HKG|hk|Hongkong|Hong Kong|AFC|57
SGP|sg|Singapur|Singapore|AFC|56
NZL|nz|Neuseeland|New Zealand|OFC|68
NCL|nc|Neukaledonien|New Caledonia|OFC|55
FIJ|fj|Fidschi|Fiji|OFC|54
TAH|pf|Tahiti|Tahiti|OFC|53
SOL|sb|Salomonen|Solomon Islands|OFC|53
PNG|pg|Papua-Neuguinea|Papua New Guinea|OFC|52
VAN|vu|Vanuatu|Vanuatu|OFC|51`;
  W.C = {}; W.alias = {}; W.list = [];
  RAW.trim().split('\n').forEach(l => { const a = l.split('|'); const o = { c: a[0], iso: a[1], n: a[2], en: a[3].split(',')[0], cf: a[4], r: +a[5] }; W.C[o.c] = o; W.list.push(o.c); W.alias[o.c.toLowerCase()] = o.c; a[3].split(',').forEach(x => W.alias[x.trim().toLowerCase()] = o.c); W.alias[o.n.toLowerCase()] = o.c; });
  W.BANNED = { RUS: 1 };
  W.CONF = { UEFA: 'Europa', CONMEBOL: 'Südamerika', CONCACAF: 'Nord- und Mittelamerika', CAF: 'Afrika', AFC: 'Asien', OFC: 'Ozeanien' };
  W.natCode = s => { if (!s) return ''; const k = String(s).trim().toLowerCase(); return W.alias[k] || ''; };
  W.byConf = cf => W.list.filter(c => W.C[c].cf === cf && !W.BANNED[c]);

  // ---------- Ligen ----------
  // legs = wie oft jeder gegen jeden · start/brk = Kalenderwochen der Saison · det = wie genau Spiele gespeichert werden
  const L = W.L = {
    GER1: { n: 'Bundesliga', c: 'GER', tier: 1, start: 2, brk: [20, 21], det: 2 }, GER2: { n: '2. Bundesliga', c: 'GER', tier: 2, start: 1, brk: [20, 21], det: 1 }, GER3: { n: '3. Liga', c: 'GER', tier: 3, start: 1, brk: [20, 21] },
    ENG1: { n: 'Premier League', c: 'ENG', tier: 1, det: 2 }, ENG2: { n: 'Championship', c: 'ENG', tier: 2, det: 1 }, ENG3: { n: 'League One', c: 'ENG', tier: 3 },
    ESP1: { n: 'La Liga', c: 'ESP', tier: 1, det: 2 }, ESP2: { n: 'La Liga 2', c: 'ESP', tier: 2, det: 1 }, ESP3A: { n: 'Primera Federación · Gruppe 1', c: 'ESP', tier: 3, start: 3 }, ESP3B: { n: 'Primera Federación · Gruppe 2', c: 'ESP', tier: 3, start: 3 },
    ITA1: { n: 'Serie A', c: 'ITA', tier: 1, start: 2, det: 2 }, ITA2: { n: 'Serie B', c: 'ITA', tier: 2, start: 2, det: 1 }, ITA3A: { n: 'Serie C · Girone A', c: 'ITA', tier: 3, start: 3 }, ITA3B: { n: 'Serie C · Girone B', c: 'ITA', tier: 3, start: 3 }, ITA3C: { n: 'Serie C · Girone C', c: 'ITA', tier: 3, start: 3 },
    FRA1: { n: 'Ligue 1', c: 'FRA', tier: 1, start: 1, brk: [20], det: 2 }, FRA2: { n: 'Ligue 2', c: 'FRA', tier: 2, start: 1, brk: [20], det: 1 }, FRA3: { n: 'National', c: 'FRA', tier: 3, start: 1, brk: [20] },
    POR1: { n: 'Liga Portugal', c: 'POR', tier: 1, start: 1, det: 1 }, NED1: { n: 'Eredivisie', c: 'NED', tier: 1, start: 1, brk: [20, 21], det: 1 }, BEL1: { n: 'Pro League', c: 'BEL', tier: 1, start: 0, det: 1 },
    TUR1: { n: 'Süper Lig', c: 'TUR', tier: 1, start: 1, det: 1 }, SCO1: { n: 'Scottish Premiership', c: 'SCO', tier: 1, legs: 3, start: 0 }, AUT1: { n: 'Bundesliga (Österreich)', c: 'AUT', tier: 1, legs: 3, start: 0, brk: [19, 20, 21, 22, 23] },
    SUI1: { n: 'Super League (Schweiz)', c: 'SUI', tier: 1, legs: 3, start: 0, brk: [20, 21, 22] }, GRE1: { n: 'Super League (Griechenland)', c: 'GRE', tier: 1, start: 3 }, CZE1: { n: 'Fortuna Liga', c: 'CZE', tier: 1, start: 0, brk: [19, 20, 21, 22, 23] },
    DEN1: { n: 'Superliga', c: 'DEN', tier: 1, legs: 3, start: 0, brk: [18, 19, 20, 21, 22, 23, 24] }, NOR1: { n: 'Eliteserien', c: 'NOR', tier: 1, start: 0, brk: [18, 19, 20, 21, 22, 23, 24, 25, 26] }, SWE1: { n: 'Allsvenskan', c: 'SWE', tier: 1, start: 0, brk: [18, 19, 20, 21, 22, 23, 24, 25, 26] },
    POL1: { n: 'Ekstraklasa', c: 'POL', tier: 1, start: 0, brk: [19, 20, 21, 22, 23] }, CRO1: { n: 'HNL', c: 'CRO', tier: 1, legs: 4, start: 0, brk: [20, 21, 22] }, SRB1: { n: 'SuperLiga', c: 'SRB', tier: 1, start: 0, brk: [19, 20, 21, 22, 23] },
    UKR1: { n: 'Premjer-Liha', c: 'UKR', tier: 1, start: 0, brk: [18, 19, 20, 21, 22, 23, 24, 25] },
    BRA1: { n: 'Série A (Brasilien)', c: 'BRA', tier: 1, det: 1 }, ARG1: { n: 'Liga Profesional', c: 'ARG', tier: 1, legs: 1, start: 2, det: 1 }, MEX1: { n: 'Liga MX', c: 'MEX', tier: 1, start: 1 },
    USA1: { n: 'Major League Soccer', c: 'USA', tier: 1, legs: 1, start: 2, det: 1 }, KSA1: { n: 'Saudi Pro League', c: 'KSA', tier: 1, start: 2, det: 1 }, JPN1: { n: 'J1 League', c: 'JPN', tier: 1 }
  };
  Object.keys(L).forEach(k => { L[k].id = k; });
  W.TOP5 = ['GER', 'ENG', 'ESP', 'ITA', 'FRA'];
  W.EURO = ['ENG', 'ESP', 'GER', 'ITA', 'FRA', 'POR', 'NED', 'BEL', 'TUR', 'SCO', 'AUT', 'SUI', 'GRE', 'CZE', 'DEN', 'NOR', 'SWE', 'POL', 'CRO', 'SRB', 'UKR'];
  // Reihenfolge der Länder in der Navigation
  W.NAV = ['GER', 'ENG', 'ESP', 'ITA', 'FRA', 'POR', 'NED', 'BEL', 'TUR', 'SCO', 'AUT', 'SUI', 'GRE', 'CZE', 'DEN', 'NOR', 'SWE', 'POL', 'CRO', 'SRB', 'UKR', 'BRA', 'ARG', 'MEX', 'USA', 'KSA', 'JPN'];
  W.leaguesOf = c => Object.keys(L).filter(k => L[k].c === c).sort((a, b) => L[a].tier - L[b].tier || (a < b ? -1 : 1));

  // ---------- Auf- und Abstieg ----------
  // down/up = direkte Plätze · rel = Relegation [Platz oben, Platz unten] · po = Aufstiegs-Play-off der Plätze
  W.PYR = [
    { hi: 'GER1', lo: ['GER2'], down: 2, up: 2, rel: [16, 3] }, { hi: 'GER2', lo: ['GER3'], down: 2, up: 2, rel: [16, 3] },
    { hi: 'ENG1', lo: ['ENG2'], down: 3, up: 2, po: [3, 4, 5, 6] }, { hi: 'ENG2', lo: ['ENG3'], down: 3, up: 2, po: [3, 4, 5, 6] },
    { hi: 'ESP1', lo: ['ESP2'], down: 3, up: 2, po: [3, 4, 5, 6] }, { hi: 'ESP2', lo: ['ESP3A', 'ESP3B'], down: 4, up: 1, po: [2, 3, 4, 5] },
    { hi: 'ITA1', lo: ['ITA2'], down: 3, up: 2, po: [3, 4, 5, 6] }, { hi: 'ITA2', lo: ['ITA3A', 'ITA3B', 'ITA3C'], down: 4, up: 1, poAll: 1 },
    { hi: 'FRA1', lo: ['FRA2'], down: 2, up: 2, rel: [16, 3] }, { hi: 'FRA2', lo: ['FRA3'], down: 2, up: 2, rel: [16, 3] }
  ];
  // nationale Pokale der fünf großen Länder
  W.CUPS = {
    GER: { id: 'GERC', n: 'DFB-Pokal', sup: 'Supercup' }, ENG: { id: 'ENGC', n: 'FA Cup', sup: 'Community Shield', lc: { id: 'ENGL', n: 'Ligapokal (EFL Cup)' } },
    ESP: { id: 'ESPC', n: 'Copa del Rey', sup: 'Supercopa' }, ITA: { id: 'ITAC', n: 'Coppa Italia', sup: 'Supercoppa' }, FRA: { id: 'FRAC', n: 'Coupe de France', sup: 'Trophée des Champions' }
  };
  W.AMATEUR = {
    GER: ['Kickers Offenbach', 'Rot-Weiß Oberhausen', 'Carl Zeiss Jena', 'Lok Leipzig', 'BFC Dynamo', 'Chemnitzer FC', 'FC 08 Homburg', 'SV Meppen', 'VfB Lübeck', 'Würzburger Kickers', 'SpVgg Bayreuth', 'Wuppertaler SV', 'KFC Uerdingen', 'Stuttgarter Kickers', 'Eintracht Trier', 'FC Gütersloh', 'Bremer SV', 'TuS Koblenz', 'Hallescher FC', 'SV Drochtersen/Assel', 'FV Illertissen', 'Eintracht Norderstedt'],
    FRA: ['Stade Briochin', 'US Granville', 'Les Herbiers VF', 'AS Cannes', 'FC Chambly', 'US Avranches', 'Bergerac Périgord', 'Vierzon FC', 'AS Vitré', 'Stade Poitevin', 'GFA Rumilly-Vallières', 'SAS Épinal', 'Le Puy Foot', 'Andrézieux-Bouthéon', 'Canet Roussillon', 'FC Fleury 91', 'Racing Besançon', 'US Saint-Malo', 'Jura Sud Foot', 'Blois Football 41'],
    ESP: ['CD Alcoyano', 'Linares Deportivo', 'UD Melilla', 'SD Logroñés', 'CD Guijuelo', 'UE Cornellà', 'CD Numancia', 'Real Avilés', 'CD Badajoz', 'Recreativo Huelva', 'Salamanca CF', 'UD San Sebastián de los Reyes'],
    ITA: [], ENG: ['Stockport County', 'York City', 'Oldham Athletic', 'Southend United', 'Chesterfield', 'Notts County', 'Grimsby Town', 'Tranmere Rovers', 'Carlisle United', 'Swindon Town', 'Walsall', 'Crewe Alexandra', 'Gillingham', 'Colchester United', 'Barrow', 'Salford City', 'Harrogate Town', 'Accrington Stanley', 'MK Dons', 'Newport County']
  };

  // ---------- Europapokal: Startplätze nach Rang in der Fünfjahreswertung ----------
  W.UEFA = {
    cl: [4, 4, 4, 4, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], // + 2 Zusatzplätze für die zwei besten Länder der Vorsaison
    el: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1],
    ecl: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    // Startwert der Fünfjahreswertung (Punkte pro Saison)
    start: { ENG: 23, ITA: 20, ESP: 19.5, GER: 18.5, FRA: 16, NED: 13.5, POR: 13.3, BEL: 12, TUR: 10.5, CZE: 9.6, GRE: 9, NOR: 8.4, POL: 8.8, DEN: 8.2, AUT: 7.6, SUI: 7.4, SCO: 7.2, SWE: 6.6, CRO: 6, SRB: 5.8, UKR: 5.6 }
  };
  // Gastgeber der großen Turniere (danach zufällig)
  W.HOSTS = { WM: { 2030: ['ESP', 'POR', 'MAR'], 2034: ['KSA'] }, EM: { 2028: ['ENG', 'SCO', 'WAL', 'IRL'], 2032: ['ITA', 'TUR'] }, COPA: { 2028: ['ECU'] } };
  W.WMSLOTS = { UEFA: 16, CAF: 10, AFC: 8, CONMEBOL: 7, CONCACAF: 6, OFC: 1 };
  W.TITLES = { WM: 'Weltmeisterschaft', EM: 'Europameisterschaft', COPA: 'Copa América', AFCON: 'Afrika-Cup', ASIA: 'Asien-Cup', GOLD: 'Gold Cup', NL: 'Nations League', CWC: 'Klub-WM', UCL: 'Champions League', UEL: 'Europa League', UECL: 'Conference League', USC: 'UEFA-Supercup', LIB: 'Copa Libertadores', AFCCL: 'AFC Champions League', CAFCL: 'CAF Champions League', CONCL: 'CONCACAF Champions Cup' };
})(typeof window !== 'undefined' ? window : globalThis);
