// Thermal Bank — shared constants, palettes and the archipelago chart.
// One mechanic, stated plainly: HEIGHT IS CURRENCY. Rising thermals pay
// altitude into your bank; boost and steep climbs spend it back.

export const WORLD = {
  size: 9000,            // metres, square chart centred on the volcano
  ringCount: 24,
  thermalCount: 14,
  cruiseMin: 30,         // m/s
  cruiseMax: 82,
  ceiling: 1500,         // m
  bankMax: 100,          // banked-height charge
};

export const PHASES = {
  dawn: {
    skyTop: '#1d2f5e', skyMid: '#7a4a7e', skyLow: '#f2a65a', sun: '#ffd98a',
    seaTop: '#274b73', seaLow: '#101f38', fog: 'rgba(242,166,90,0.16)',
    landLow: '#2e6b4f', landMid: '#4c9455', landHigh: '#c9b458', rock: '#5d4a52',
    cloud: 'rgba(255,214,190,0.85)', hud: '#ffe9c4', accent: '#ffb454',
  },
  noon: {
    skyTop: '#2b6cb8', skyMid: '#6db3e8', skyLow: '#cfeef7', sun: '#fff6d8',
    seaTop: '#1f7a9e', seaLow: '#0d3d5c', fog: 'rgba(207,238,247,0.14)',
    landLow: '#1f7a4d', landMid: '#43a85e', landHigh: '#d8c25e', rock: '#6b5a52',
    cloud: 'rgba(255,255,255,0.92)', hud: '#eafff2', accent: '#ffd23e',
  },
  dusk: {
    skyTop: '#241a4d', skyMid: '#8a3b63', skyLow: '#ff7e47', sun: '#ffb347',
    seaTop: '#33356e', seaLow: '#141233', fog: 'rgba(255,126,71,0.15)',
    landLow: '#24513f', landMid: '#3c7a4c', landHigh: '#b98a4a', rock: '#4c3548',
    cloud: 'rgba(255,178,160,0.8)', hud: '#ffe3c2', accent: '#ff9a3e',
  },
  night: {
    skyTop: '#050a1e', skyMid: '#12244d', skyLow: '#2b4a7a', sun: '#e8f0ff',
    seaTop: '#10294d', seaLow: '#050d1f', fog: 'rgba(80,130,200,0.12)',
    landLow: '#173d33', landMid: '#22573f', landHigh: '#6e7a4a', rock: '#2c2c40',
    cloud: 'rgba(150,180,230,0.55)', hud: '#cfe8ff', accent: '#7ee0ff',
  },
};

// Seven named islands. kind drives the dressing: volcano smoke, rice
// terraces, palm groves, pine ridges, a lighthouse, a harbour town, and
// the home strip island where the mail run begins and ends.
export const ISLANDS = [
  { name: 'Mount Sera',    x: 0,     y: 900,   r: 1500, peak: 760, kind: 'volcano' },
  { name: 'Teras Isle',    x: -2300, y: 300,   r: 1150, peak: 340, kind: 'terraces' },
  { name: 'Palm Cay',      x: 2400,  y: 200,   r: 950,  peak: 210, kind: 'palms' },
  { name: 'Pine Ridge',    x: -1700, y: 2400,  r: 1050, peak: 480, kind: 'pines' },
  { name: 'Lamp Rock',     x: 1900,  y: 2500,  r: 700,  peak: 300, kind: 'lighthouse' },
  { name: 'Harbour Town',  x: 2600,  y: -1500, r: 1000, peak: 240, kind: 'town' },
  { name: 'Home Strip',    x: -300,  y: -2100, r: 1250, peak: 190, kind: 'home' },
];

// The home runway: a north-facing strip on Home Strip island.
export const RUNWAY = { x: -300, y: -2100, heading: 0, length: 820, width: 104 };

export const GRADES = [
  { grade: 'S', label: 'Dawn Postmaster', maxTime: 300 },
  { grade: 'A', label: 'Thermal Banker', maxTime: 420 },
  { grade: 'B', label: 'Ring Runner', maxTime: 600 },
  { grade: 'C', label: 'Mail Delivered', maxTime: Infinity },
];

export const CONTROLS = [
  'Mouse / A D — bank and turn',
  'Mouse up-down / W S — climb and dive',
  'SHIFT — spend banked height on boost',
  'SPACE — flap the mail wings (small lift)',
  'C — chase / cockpit view    P — pause    M — mute',
  'Ride a gold thermal to bank height. Thread every ring, then land.',
];
