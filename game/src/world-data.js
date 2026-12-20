// BARA PADAM — fixed-seed world data. Every headline number in the game is
// counted from these tables: 9 lakes, 7 fire lines, 6 heat columns,
// 48 water drops, 18 refits and 24 feats.

export const WORLD = { width: 2200, height: 1500, maxDrops: 48 };

export const LAKES = [
  { name: 'Cermin Lake',   x: 330,  y: 300,  r: 150 },
  { name: 'Pinus Lake',    x: 820,  y: 240,  r: 128 },
  { name: 'Bening Lake',   x: 1370, y: 300,  r: 160 },
  { name: 'Rawa Biru',     x: 1880, y: 330,  r: 138 },
  { name: 'Telaga Senja',  x: 430,  y: 760,  r: 172 },
  { name: 'Danau Kaca',    x: 1080, y: 700,  r: 145 },
  { name: 'Sumber Asri',   x: 1690, y: 790,  r: 156 },
  { name: 'Telaga Pagi',   x: 650,  y: 1210, r: 140 },
  { name: 'Danau Terakhir',x: 1510, y: 1220, r: 168 },
];

export const FIRE_LINES = [
  { name: 'North Ridge',   x: 560,  y: 430,  angle: 0.35,  length: 300, intensity: 3, hectares: 420 },
  { name: 'Crown Fire',    x: 1120, y: 430,  angle: -0.25, length: 360, intensity: 5, hectares: 680 },
  { name: 'East Slope',    x: 1640, y: 540,  angle: 0.8,   length: 280, intensity: 2, hectares: 310 },
  { name: 'Pine Heart',    x: 760,  y: 930,  angle: 0.1,   length: 330, intensity: 4, hectares: 540 },
  { name: 'Dry Creek',     x: 1320, y: 980,  angle: -0.6,  length: 260, intensity: 1, hectares: 190 },
  { name: 'South Wall',    x: 1010, y: 1280, angle: 0.45,  length: 340, intensity: 4, hectares: 590 },
  { name: 'Ember Gate',    x: 1840, y: 1120, angle: -0.15, length: 300, intensity: 3, hectares: 450 },
];

export const THERMALS = [
  { name: 'Thermal A', x: 620,  y: 620,  r: 130, lift: 26 },
  { name: 'Thermal B', x: 1240, y: 560,  r: 150, lift: 32 },
  { name: 'Thermal C', x: 1760, y: 660,  r: 125, lift: 24 },
  { name: 'Thermal D', x: 520,  y: 1060, r: 140, lift: 28 },
  { name: 'Thermal E', x: 1180, y: 1130, r: 155, lift: 34 },
  { name: 'Thermal F', x: 1960, y: 940,  r: 120, lift: 22 },
];

export const AIRFIELD = { x: 1080, y: 1370, angle: 0, length: 340, width: 54 };
export const TOWER = { x: 1245, y: 1320 };

// Wind changes by mission phase (extinguished count), pushing every plume.
export const WIND_PHASES = [
  { label: 'Calm dawn',    x: 6,   y: 2 },
  { label: 'Ridge breeze', x: 16,  y: -4 },
  { label: 'Crosswind',    x: -22, y: 6 },
  { label: 'Ember gusts',  x: 30,  y: 10 },
];

// 18 refits: name, visible effect, and the progress that unlocks each one.
export const REFITS = [
  ['Wide Scoop',      '+25% scoop rate',     'first scoop'],
  ['Deep Tank',       '+20% drop power',     'first drop'],
  ['Foam Mix',        '+15% drop radius',    '1 line out'],
  ['Heat Shield',     '-30% hull heating',   'heat over 40%'],
  ['Long Tanks',      '-15% fuel burn',      '2 lines out'],
  ['Turbo Props',     '+12% top speed',      'speed over 110'],
  ['Fast Valves',     'quicker reload feel', '3 drops'],
  ['Ridge Radar',     'fires glow on map',   'open the map'],
  ['Thermal Map',     'columns marked',      'ride a thermal'],
  ['Night Lamps',     'brighter plume',      '5 drops'],
  ['Carbon Hull',     '-20% heat again',     '3 lines out'],
  ['Big Pontoons',    'scoop at 110 m',      'scoop 300% total'],
  ['Wind Computer',   'plume drift halved',  '4 lines out'],
  ['Rapid Pump',      '+25% scoop again',    '8 drops'],
  ['Reserve Fuel',    '+18 fuel on landing', 'land once'],
  ['Foam Cannon',     '+20% drop power',     '5 lines out'],
  ['Cooling Vents',   'heat cools 2x',       'heat over 70%'],
  ['Legend Livery',   '+10% score',          '6 lines out'],
];

// 24 feats: name and the deed that earns it.
export const FEATS = [
  ['First Splash',    'drop water once'],
  ['Lake Skimmer',    'fill the tank fully'],
  ['Bullseye',        'a precision drop'],
  ['Triple Bullseye', '3 precision drops'],
  ['Line Breaker',    'extinguish 1 line'],
  ['Halfway Hero',    'extinguish 3 lines'],
  ['Ridge Saviour',   'extinguish 5 lines'],
  ['Bara Padam',      'extinguish all 7'],
  ['Thermal Rider',   'gain lift in a column'],
  ['Heat Walker',     'survive 70% hull heat'],
  ['Low Runner',      'fly under 60 m'],
  ['High Watch',      'climb over 320 m'],
  ['Speed Demon',     'pass 115 knots'],
  ['Marathon Tank',   'scoop 500% total'],
  ['Rain Maker',      'make 10 drops'],
  ['Storm Bringer',   'make 20 drops'],
  ['Frugal Ace',      'win with fuel to spare'],
  ['Perfect Sheet',   'win, heat under 50%'],
  ['Hectare Guard',   'save 1,500 hectares'],
  ['Forest Shield',   'save 2,500 hectares'],
  ['Safe Landing',    'refuel at the strip'],
  ['Nine Lakes Tour', 'scoop from 5 lakes'],
  ['Wind Reader',     'hit in a crosswind'],
  ['Dawn Patrol',     'finish the mission'],
];

export const HEADLINE =
  `${LAKES.length} LAKES  •  ${FIRE_LINES.length} FIRE LINES  •  ${WORLD.maxDrops} DROPS  •  ` +
  `${THERMALS.length} HEAT COLUMNS  •  ${REFITS.length} REFITS  •  ${FEATS.length} FEATS`;
