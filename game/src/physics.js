// Flight model. Deliberately readable arcade physics built on one honest
// trade: speed and height convert into each other, thermals are income,
// boost and steep climbs are spending. The bank meter is the game.
import { WORLD } from './config.js';
import { terrainHeight, thermalLift, runwayTouchdown, RUNWAY_ALT } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function newPlane() {
  return {
    x: -300, y: -2450, alt: RUNWAY_ALT + 6, vy: 0,
    heading: 0, speed: 34, pitch: 0.06, bank: 0,
    bankCharge: 35, hull: 100, score: 0, combo: 0, bestCombo: 0,
    ringIndex: 0, time: 0, lift: 0, boosting: false, flapping: 0,
    shake: 0, landed: false, crashed: false, message: '', messageT: 0,
    trail: [],
  };
}

// steer: { bankTarget -1..1, pitchTarget -1..1, boost, flap }
export function stepPlane(world, p, steer, dt, events) {
  if (p.landed || p.crashed) return;
  p.time += dt;

  // Bank and pitch ease toward the pilot's hands; bank is what turns you.
  p.bank = lerp(p.bank, clamp(steer.bankTarget, -1, 1) * 0.95, 1 - Math.pow(0.0018, dt));
  p.pitch = lerp(p.pitch, clamp(steer.pitchTarget, -1, 1) * 0.42, 1 - Math.pow(0.004, dt));
  p.heading += Math.sin(p.bank) * (26 / Math.max(24, p.speed)) * dt * 1.9;

  // Energy trade: diving buys speed, climbing spends it.
  const gravityTrade = -Math.sin(p.pitch) * 13;
  const drag = (p.speed - 48) * 0.16;
  p.speed += (gravityTrade - drag + 2.4) * dt;

  // Boost spends banked height — the core decision of the game.
  p.boosting = false;
  if (steer.boost && p.bankCharge > 0.5) {
    const spend = Math.min(p.bankCharge, 26 * dt);
    p.bankCharge -= spend;
    p.speed += spend * 1.55;
    p.boosting = true;
    if (events && !p._boostWas) events.push({ type: 'boost' });
  }
  p._boostWas = p.boosting;
  p.speed = clamp(p.speed, 16, WORLD.cruiseMax + 26);

  // Wing flap: a small honest lift for tight moments, on a cooldown.
  if (steer.flap && p.flapping <= 0) {
    p.vy += 4.6; p.flapping = 0.85; p.speed = Math.max(18, p.speed - 2.5);
    if (events) events.push({ type: 'flap' });
  }
  p.flapping = Math.max(0, p.flapping - dt);

  // Vertical: pitch climb, constant sink, thermal income.
  p.lift = thermalLift(world, p.x, p.y, p.alt);
  const climb = Math.sin(p.pitch) * p.speed * 0.88 - 1.8 + p.lift;
  p.vy = lerp(p.vy, climb, 1 - Math.pow(0.01, dt));
  if (p.lift > 1.2) {
    // Riding rising air banks height you can spend later.
    p.bankCharge = clamp(p.bankCharge + p.lift * dt * 2.1, 0, WORLD.bankMax);
    if (events && !p._thermalWas) events.push({ type: 'thermal', lift: p.lift });
  }
  p._thermalWas = p.lift > 1.2;

  // Wind gusts near the volcano push the little mail plane around.
  const volcanoD = Math.hypot(p.x, p.y - 900);
  const gust = volcanoD < 1900 ? Math.sin(p.time * 0.9 + p.y * 0.004) * (1900 - volcanoD) / 1900 : 0;

  p.x += (Math.sin(p.heading) * p.speed + gust * 3.4) * dt;
  p.y += Math.cos(p.heading) * p.speed * dt;
  p.alt += p.vy * dt;
  p.alt = Math.min(p.alt, WORLD.ceiling);
  p.x = clamp(p.x, -WORLD.size / 2, WORLD.size / 2);
  p.y = clamp(p.y, -WORLD.size / 2, WORLD.size / 2);

  // Ribbon trail points for the renderer (thermal gold, boost coral).
  p.trail.push({ x: p.x, y: p.y, alt: p.alt, hot: p.lift > 1.2 || p.boosting });
  if (p.trail.length > 90) p.trail.shift();

  // Ring threading: pass near the centre of the next ring, any heading.
  const ring = world.rings[p.ringIndex];
  if (ring && !ring.passed) {
    const d = Math.hypot(p.x - ring.x, p.y - ring.y);
    const da = Math.abs(p.alt - ring.alt);
    if (d < ring.r && da < ring.r * 0.92) {
      ring.passed = true;
      p.ringIndex += 1;
      p.combo += 1;
      p.bestCombo = Math.max(p.bestCombo, p.combo);
      const centreBonus = Math.round(120 * (1 - Math.hypot(d, da) / (ring.r * 1.35)));
      const gained = 300 + centreBonus + p.combo * 25;
      p.score += gained;
      p.bankCharge = clamp(p.bankCharge + 6, 0, WORLD.bankMax);
      p.message = `RING ${p.ringIndex}/24  +${gained}`;
      p.messageT = 2.2;
      if (events) events.push({ type: 'ring', index: p.ringIndex, gained });
      if (p.ringIndex >= world.rings.length) {
        p.message = 'ALL 24 RINGS — LAND AT HOME STRIP';
        p.messageT = 4;
      }
    } else if (d < ring.r * 2.6 && da >= ring.r * 0.92 && p.combo > 0 && d > ring.r) {
      // Skimming past at the wrong height breaks the combo chain.
      p.combo = 0;
    }
  }

  // Bird strikes: flocks circle at ring altitude; a hit costs hull.
  for (const flock of world.flocks) {
    const a = flock.phase + p.time * flock.speed * Math.PI * 2;
    const bx = flock.cx + Math.cos(a) * flock.r;
    const by = flock.cy + Math.sin(a) * flock.r;
    if (Math.hypot(p.x - bx, p.y - by) < 26 && Math.abs(p.alt - flock.alt) < 22) {
      if (!flock._hit || p.time - flock._hit > 4) {
        flock._hit = p.time;
        p.hull = Math.max(0, p.hull - 12);
        p.shake = 1; p.combo = 0;
        p.message = 'BIRD STRIKE — HULL ' + Math.round(p.hull) + '%';
        p.messageT = 2.4;
        if (events) events.push({ type: 'birds' });
      }
    }
  }

  // Ground truth.
  const ground = terrainHeight(p.x, p.y);
  if (p.alt <= ground + 3) {
    const touch = runwayTouchdown(p);
    if (touch === 'landed' && p.alt <= RUNWAY_ALT + 9) {
      p.alt = RUNWAY_ALT + 3; p.landed = true; p.vy = 0;
      const allRings = p.ringIndex >= world.rings.length;
      p.score += allRings ? 2000 + Math.round(p.hull) * 10 : 250;
      p.message = allRings ? 'MAIL DELIVERED — PERFECT LANDING' : 'LANDED EARLY — ROUTE UNFINISHED';
      if (events) events.push({ type: 'landed', allRings });
    } else if (touch === 'rough' && p.alt <= RUNWAY_ALT + 9) {
      p.alt = RUNWAY_ALT + 3; p.landed = true; p.vy = 0;
      p.hull = Math.max(5, p.hull - 25);
      p.message = 'ROUGH LANDING — MAIL SHAKEN, PILOT FINE';
      if (events) events.push({ type: 'landed', allRings: false, rough: true });
    } else {
      p.crashed = true; p.hull = 0; p.shake = 1.6;
      p.message = ground > 6 ? 'INTO THE HILLSIDE' : 'DITCHED IN THE SEA';
      if (events) events.push({ type: 'crashed' });
    }
  }
  if (p.hull <= 0 && !p.crashed && !p.landed) {
    p.crashed = true;
    p.message = 'THE MAIL PLANE GIVES UP';
    if (events) events.push({ type: 'crashed' });
  }
  p.shake = Math.max(0, p.shake - dt * 1.8);
  p.messageT = Math.max(0, p.messageT - dt);
}

// Autopilot: the demo pilot and the cold-play test share this brain. It
// steers for the next ring (or the runway), detouring into a thermal when
// the bank runs low — playing the same economy a human would.
export function autopilotSteer(world, p) {
  const ring = world.rings[p.ringIndex];
  let tx, ty, talt;
  if (ring) { tx = ring.x; ty = ring.y; talt = ring.alt; }
  else {
    tx = -300; ty = -2100;
    const stripDist = Math.hypot(p.x + 300, p.y + 2100);
    talt = stripDist < 520 ? 48 : Math.max(150, terrainHeight(p.x, p.y) + 70);
  }
  if (p.bankCharge < 18 && ring && ring.alt > p.alt + 120) {
    let best = null, bd = 1e9;
    for (const t of world.thermals) {
      const d = Math.hypot(p.x - t.x, p.y - t.y);
      if (d < bd) { bd = d; best = t; }
    }
    if (best && bd > 90) { tx = best.x; ty = best.y; talt = Math.min(best.top - 60, ring.alt + 140); }
  }
  const want = Math.atan2(tx - p.x, ty - p.y);
  let dh = want - p.heading;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  const dist = Math.hypot(tx - p.x, ty - p.y);
  const climbWant = clamp((talt - p.alt) / 240, -1, 1);
  return {
    bankTarget: clamp(dh * 1.15, -1, 1),
    pitchTarget: climbWant * 0.92,
    boost: !!ring && p.bankCharge > 55 && Math.abs(dh) < 0.25 && dist > 700,
    flap: p.alt < terrainHeight(p.x, p.y) + 55 && p.vy < -3,
  };
}
