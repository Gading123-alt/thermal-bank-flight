// World generation: terrain height, the 24-ring dawn route, 14 thermals,
// island dressing (trees, houses, lamps) and bird flocks. Everything is
// seeded, so every run of the mail route is the same chart to master.
import { ISLANDS, RUNWAY, WORLD } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Smooth island cones with a flattened shore shelf. The runway plateau is
// carved flat so a landing is judged against one honest altitude.
export function terrainHeight(x, y) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, y - isl.y);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      const cone = isl.peak * Math.pow(t, 1.55);
      const shelf = t < 0.14 ? cone * (t / 0.14) : cone;
      if (shelf > h) h = shelf;
    }
  }
  const rd = Math.hypot(x - RUNWAY.x, y - RUNWAY.y);
  if (rd < 860) {
    const blend = clamp((860 - rd) / 380, 0, 1);
    h = h * (1 - blend) + 42 * blend;
  }
  return h;
}

export const RUNWAY_ALT = 42;

// The dawn route: a grand loop out of Home Strip, around the volcano,
// past every island, and home. Ring altitudes force the thermal economy —
// high rings after a thermal, low fast rings where you spend the height.
const ROUTE = [
  [-300, -1150, 210], [500, -700, 300], [1400, -500, 430], [2350, -250, 330],
  [2750, 650, 520], [2200, 1450, 640], [1900, 2350, 560], [900, 2750, 700],
  [-200, 2950, 820], [-1400, 2650, 640], [-2050, 1850, 520], [-2450, 900, 430],
  [-2300, 150, 360], [-1500, -350, 300], [-650, -650, 470], [250, -150, 620],
  [1050, 350, 760], [1250, 1250, 880], [450, 1900, 940], [-650, 1750, 860],
  [-1350, 950, 700], [-1550, -50, 520], [-1150, -950, 360], [-520, -1500, 250],
];

export function buildWorld(seed = 20261220) {
  const rng = makeRng(seed);
  const rings = ROUTE.map(([x, y, alt], i) => ({
    i, x, y, alt, r: i % 6 === 5 ? 46 : 58, passed: false, spin: rng() * 6.28,
  }));

  // Thermals sit on sun-warmed slopes: near island flanks and along the
  // route's climbs, each with its own strength and slow drift.
  const thermalSpots = [
    [700, -950], [1850, -650], [2550, 350], [2050, 1900], [1300, 2600],
    [-500, 2750], [-1750, 2200], [-2600, 500], [-1900, -250], [-950, -500],
    [650, 150], [1050, 850], [-250, 1550], [-1250, 450],
  ];
  const thermals = thermalSpots.map(([x, y], i) => ({
    i, x, y, r: 150 + rng() * 70, strength: 7.5 + rng() * 5.5,
    top: 780 + rng() * 420, phase: rng() * 6.28,
  }));

  // Island dressing: fixed scatter the renderer projects each frame.
  const dressing = [];
  for (const isl of ISLANDS) {
    const count = isl.kind === 'town' ? 90 : isl.kind === 'home' ? 60 : 130;
    for (let k = 0; k < count; k++) {
      const a = rng() * Math.PI * 2;
      const d = isl.r * (0.18 + rng() * 0.74);
      const x = isl.x + Math.cos(a) * d;
      const y = isl.y + Math.sin(a) * d;
      const h = terrainHeight(x, y);
      if (h < 14) continue;
      if (Math.hypot(x - RUNWAY.x, y - RUNWAY.y) < 430) continue;
      let kind = 'tree';
      if (isl.kind === 'town' || isl.kind === 'home') kind = rng() < 0.72 ? 'house' : 'lamp';
      else if (isl.kind === 'palms') kind = 'palm';
      else if (isl.kind === 'pines') kind = 'pine';
      else if (isl.kind === 'terraces') kind = rng() < 0.4 ? 'hut' : 'tree';
      dressing.push({ x, y, h, kind, s: 0.7 + rng() * 0.9, tone: rng() });
    }
  }

  const clouds = [];
  for (let k = 0; k < 46; k++) {
    clouds.push({
      x: (rng() - 0.5) * WORLD.size, y: (rng() - 0.5) * WORLD.size,
      alt: 620 + rng() * 620, s: 90 + rng() * 220, drift: 2 + rng() * 4,
    });
  }

  const flocks = [];
  for (let k = 0; k < 5; k++) {
    flocks.push({
      cx: (rng() - 0.5) * 5200, cy: (rng() - 0.5) * 5200,
      alt: 300 + rng() * 380, r: 260 + rng() * 320,
      speed: 0.05 + rng() * 0.05, phase: rng() * 6.28, birds: 7,
    });
  }

  return { rings, thermals, dressing, clouds, flocks, seed };
}

// Is the plane inside a thermal column right now? Returns lift m/s.
export function thermalLift(world, x, y, alt) {
  let best = 0;
  for (const t of world.thermals) {
    if (alt > t.top) continue;
    const d = Math.hypot(x - t.x, y - t.y);
    if (d < t.r) {
      const edge = 1 - (d / t.r) * (d / t.r);
      const fade = alt > t.top - 160 ? (t.top - alt) / 160 : 1;
      best = Math.max(best, t.strength * edge * fade);
    }
  }
  return best;
}

// Landing check: on the strip, aligned, gentle. Returns 'landed',
// 'rough' (survivable bump), or null.
export function runwayTouchdown(plane) {
  const along = plane.y - RUNWAY.y;
  const across = Math.abs(plane.x - RUNWAY.x);
  if (Math.abs(along) > RUNWAY.length / 2 || across > RUNWAY.width / 2 + 30) return null;
  let dh = Math.abs(((plane.heading % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  dh = Math.min(dh, Math.PI * 2 - dh);
  const aligned = dh < 0.35 || dh > Math.PI - 0.35;
  if (aligned && plane.speed < 58 && plane.vy > -9) return 'landed';
  if (plane.vy > -16) return 'rough';
  return null;
}
