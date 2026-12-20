// Thermal Bank — height is currency.
// Ride gold thermals to bank altitude, spend it on boost, thread 24 dawn
// rings over seven islands, and land the mail plane at Home Strip.
// Mouse or A/D banks, W/S climbs and dives, SHIFT spends the bank.
import { PHASES, CONTROLS, GRADES, ISLANDS } from './config.js';
import { buildWorld } from './world.js';
import { newPlane, stepPlane, autopilotSteer } from './physics.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeCamera, drawSky, drawSea, drawIsland, drawDressing } from './render.js';
import { drawThermals, drawRings, drawRunway, drawCloudsAndBirds, drawTrail } from './render2.js';
import { drawPlane, drawCockpit } from './plane.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

let W = 0, H = 0;
function resize() {
  const dpr = Math.min(1.6, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let world = buildWorld();
let plane = newPlane();
let state = 'title';           // title | playing | paused | ended
let cockpit = false;
let forcedPhase = null;
let endTimer = 0;
const audio = makeAudio();

function phaseName() {
  if (forcedPhase) return forcedPhase;
  if (plane.ringIndex < 6) return 'dawn';
  if (plane.ringIndex < 12) return 'noon';
  if (plane.ringIndex < 18) return 'dusk';
  return 'night';
}

function reset() {
  world = buildWorld();
  plane = newPlane();
  endTimer = 0;
}

const input = makeInput(canvas, {
  onCamera() { cockpit = !cockpit; },
  onPause() {
    if (state === 'playing') state = 'paused';
    else if (state === 'paused') state = 'playing';
  },
  onMute() { audio.toggleMute(); },
  onConfirm() {
    audio.unlock();
    if (state === 'title') { reset(); state = 'playing'; }
    else if (state === 'ended' && endTimer > 0.6) { reset(); state = 'playing'; }
  },
  onRestart() {
    if (state === 'playing' || state === 'ended' || state === 'paused') {
      reset(); state = 'playing';
    }
  },
});

function gradeFor() {
  if (!plane.landed || plane.ringIndex < 24) return null;
  return GRADES.find((g) => plane.time <= g.maxTime) || GRADES[GRADES.length - 1];
}

function drawTitle(pal) {
  const u = Math.min(W, H) / 800;
  ctx.save();
  ctx.fillStyle = 'rgba(5,14,24,0.52)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold ${Math.round(74 * u + 26)}px Georgia, serif`;
  ctx.fillText('THERMAL BANK', W / 2, H * 0.2);
  ctx.fillStyle = pal.hud;
  ctx.font = `italic ${Math.round(30 * u + 12)}px Georgia, serif`;
  ctx.fillText('height is currency — ride thermals, spend altitude', W / 2, H * 0.2 + 52 * u + 20);
  ctx.font = `${Math.round(20 * u + 8)}px ui-monospace, monospace`;
  ctx.fillStyle = 'rgba(255,244,220,0.95)';
  CONTROLS.forEach((line, i) => {
    ctx.fillText(line, W / 2, H * 0.46 + i * (30 * u + 12));
  });
  const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 280);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#2ee66b';
  ctx.font = `bold ${Math.round(30 * u + 12)}px Georgia, serif`;
  ctx.fillText('PRESS ENTER OR CLICK TO FLY THE DAWN POST', W / 2, H * 0.86);
  ctx.restore();
}

function drawEnding(pal) {
  const u = Math.min(W, H) / 800;
  const grade = gradeFor();
  ctx.save();
  ctx.fillStyle = 'rgba(5,14,24,0.58)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = plane.crashed ? '#ff6b4a' : '#ffd23e';
  ctx.font = `bold ${Math.round(58 * u + 22)}px Georgia, serif`;
  ctx.fillText(plane.crashed ? 'THE POST IS LATE' : grade ? 'MAIL DELIVERED' : 'DOWN SAFE', W / 2, H * 0.26);
  if (grade) {
    ctx.fillStyle = '#2ee66b';
    ctx.font = `bold ${Math.round(96 * u + 34)}px Georgia, serif`;
    ctx.fillText(grade.grade, W / 2, H * 0.44);
    ctx.fillStyle = pal.hud;
    ctx.font = `italic ${Math.round(28 * u + 11)}px Georgia, serif`;
    ctx.fillText(grade.label, W / 2, H * 0.44 + 58 * u + 22);
  }
  const mm = Math.floor(plane.time / 60), ss = String(Math.floor(plane.time % 60)).padStart(2, '0');
  ctx.fillStyle = pal.hud;
  ctx.font = `${Math.round(23 * u + 9)}px ui-monospace, monospace`;
  const lines = [
    `Rings ${plane.ringIndex}/24    Score ${plane.score}    Time ${mm}:${ss}`,
    `Best combo ×${plane.bestCombo}    Hull ${Math.round(plane.hull)}%    Bank left ${Math.round(plane.bankCharge)}`,
    plane.message || '',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, H * 0.62 + i * (36 * u + 14)));
  ctx.fillStyle = '#2ee66b';
  ctx.font = `bold ${Math.round(27 * u + 11)}px Georgia, serif`;
  ctx.fillText('ENTER / R — FLY IT AGAIN', W / 2, H * 0.86);
  ctx.restore();
}

function frame(t) {
  const phase = phaseName();
  const pal = PHASES[phase];
  const cam = makeCamera(W, H, plane);
  drawSky(ctx, W, H, plane, pal, phase, t, cam);
  drawSea(ctx, W, H, plane, pal, cam, t);
  // Islands far-to-near so nearer shores overlap honestly.
  const sorted = [...ISLANDS].sort((a, b) =>
    Math.hypot(b.x - plane.x, b.y - plane.y) - Math.hypot(a.x - plane.x, a.y - plane.y));
  for (const isl of sorted) drawIsland(ctx, isl, plane, pal, cam, t);
  drawDressing(ctx, world, plane, pal, cam, phase);
  drawRunway(ctx, plane, cam, t, phase);
  drawThermals(ctx, world, plane, cam, t);
  drawRings(ctx, world, plane, cam, t);
  drawCloudsAndBirds(ctx, world, plane, pal, cam, t);
  drawTrail(ctx, plane, cam);

  if (cockpit) {
    drawCockpit(ctx, W, H, plane, t);
  } else {
    // The aircraft: wingspan ~47% of frame width, low-centre, banking.
    const scale = Math.min(W, H) / 800 * 1.28;
    drawPlane(ctx, W / 2, H * 0.68, scale, plane, t, phase);
  }
  // Warm vignette to seat the scene.
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.42, W / 2, H * 0.5, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,8,18,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawHud(ctx, W, H, plane, world, pal, state);
  if (state === 'title') drawTitle(pal);
  if (state === 'ended') drawEnding(pal);
}

// --- Screenshot staging: deterministic mid-action states, real renders. ---
function stageShot(n) {
  reset();
  state = 'playing';
  const setups = {
    1: { phase: 'dawn', x: 980, y: -980, alt: 398, heading: 0.6, speed: 59,
         ringIndex: 2, bankCharge: 68, score: 2450, combo: 2, bank: -0.24, pitch: 0.1,
         message: 'RING 2/24  +412', time: 96 },
    2: { phase: 'noon', x: -2020, y: -680, alt: 342, heading: -0.17, speed: 54,
         ringIndex: 12, bankCharge: 74, score: 9840, combo: 5, bank: 0.3, pitch: 0.05,
         message: 'TERAS ISLE — RIDE THE GOLD', time: 268 },
    3: { phase: 'dusk', x: 230, y: 620, alt: 862, heading: 0.94, speed: 66,
         ringIndex: 17, bankCharge: 46, score: 14680, combo: 7, bank: -0.36, pitch: 0.14,
         message: 'OVER MOUNT SERA — SPEND IT WELL', time: 402 },
    4: { phase: 'night', x: -520, y: -3420, alt: 268, heading: 0.14, speed: 45,
         ringIndex: 24, bankCharge: 28, score: 21460, combo: 9, bank: 0.08, pitch: -0.08,
         message: 'ALL 24 RINGS — LAND AT HOME STRIP', time: 521 },
  };
  const s = setups[n] || setups[1];
  forcedPhase = s.phase;
  Object.assign(plane, {
    x: s.x, y: s.y, alt: s.alt, heading: s.heading, speed: s.speed,
    ringIndex: s.ringIndex, bankCharge: s.bankCharge, score: s.score,
    combo: s.combo, bestCombo: s.combo, bank: s.bank, pitch: s.pitch,
    message: s.message, messageT: 9, time: s.time, hull: n === 4 ? 88 : 100,
    lift: n === 1 ? 6.4 : n === 2 ? 8.1 : 0, vy: n === 4 ? -4 : 7,
  });
  world.rings.forEach((ring, i) => { ring.passed = i < s.ringIndex; });
  // Pre-lay a ribbon trail behind the plane so the still implies motion.
  plane.trail = [];
  for (let i = 46; i >= 0; i--) {
    const back = i * 13;
    plane.trail.push({
      x: plane.x - Math.sin(plane.heading) * back + Math.sin(i * 0.32) * 9,
      y: plane.y - Math.cos(plane.heading) * back,
      alt: plane.alt - i * 0.55, hot: i % 3 !== 0,
    });
  }
}

// --- Cold-play self test (?test=1): autopilot + economy + landing. ---
function runTest() {
  const results = {};
  reset();
  const events = [];
  for (let i = 0; i < 30 * 120 && !plane.crashed && !plane.landed; i++) {
    stepPlane(world, plane, autopilotSteer(world, plane), 1 / 30, events);
  }
  results.autopilot = {
    rings: plane.ringIndex, crashed: plane.crashed, landed: plane.landed,
    score: plane.score, time: Math.round(plane.time), hull: Math.round(plane.hull),
  };
  reset();
  const th = world.thermals[0];
  Object.assign(plane, { x: th.x, y: th.y, alt: 300, speed: 46, bankCharge: 10, heading: 0 });
  for (let i = 0; i < 150; i++) {
    stepPlane(world, plane, { bankTarget: 0.55, pitchTarget: 0.4, boost: false, flap: false }, 1 / 30, []);
  }
  results.thermalBank = { charge: Math.round(plane.bankCharge), alt: Math.round(plane.alt) };
  const beforeBoost = plane.bankCharge;
  for (let i = 0; i < 60; i++) {
    stepPlane(world, plane, { bankTarget: 0, pitchTarget: 0, boost: true, flap: false }, 1 / 30, []);
  }
  results.boostSpend = { before: Math.round(beforeBoost), after: Math.round(plane.bankCharge), speed: Math.round(plane.speed) };
  reset();
  const ring = world.rings[0];
  Object.assign(plane, { x: ring.x, y: ring.y - 130, alt: ring.alt, speed: 52, heading: 0 });
  for (let i = 0; i < 120 && plane.ringIndex === 0; i++) {
    stepPlane(world, plane, { bankTarget: 0, pitchTarget: 0, boost: false, flap: false }, 1 / 30, []);
  }
  results.ringPass = { ringIndex: plane.ringIndex, score: plane.score };
  reset();
  plane.ringIndex = 24;
  world.rings.forEach((r) => { r.passed = true; });
  Object.assign(plane, { x: -300, y: -2750, alt: 88, speed: 42, heading: 0, pitch: -0.12 });
  for (let i = 0; i < 30 * 40 && !plane.landed && !plane.crashed; i++) {
    stepPlane(world, plane, { bankTarget: 0, pitchTarget: -0.2, boost: false, flap: false }, 1 / 30, []);
  }
  results.landing = { landed: plane.landed, crashed: plane.crashed, score: plane.score };
  const pass = results.autopilot.rings >= 3 && !results.autopilot.crashed &&
    results.thermalBank.charge > 25 && results.boostSpend.after < results.boostSpend.before &&
    results.ringPass.ringIndex === 1 && results.landing.landed;
  results.pass = pass;
  statusEl.textContent = 'TEST ' + JSON.stringify(results);
  document.title = pass ? 'TEST PASS' : 'TEST FAIL';
  return results;
}

const shot = params.get('shot');
if (shot) stageShot(Number(shot));
if (params.get('auto') === '1') { reset(); state = 'playing'; }
if (params.get('test') === '1') runTest();
window.__thermalBank = { get plane() { return plane; }, get world() { return world; }, get state() { return state; } };

let last = performance.now();
let clock = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  if (state === 'playing' || state === 'title') {
    const events = [];
    const steer = state === 'title' || params.get('auto') === '1'
      ? autopilotSteer(world, plane)
      : input.read();
    if (!shot) {
      // Two substeps keep ring threading honest at boost speed.
      stepPlane(world, plane, steer, dt / 2, events);
      stepPlane(world, plane, steer, dt / 2, events);
    }
    for (const ev of events) audio.event(ev, plane);
    audio.update(plane, state === 'playing');
    if (state === 'title' && (plane.crashed || plane.landed)) reset();
    if (state === 'playing' && (plane.crashed || plane.landed)) {
      state = 'ended';
      endTimer = 0;
      statusEl.textContent = plane.message + ' Score ' + plane.score;
    }
  }
  if (state === 'ended') endTimer += dt;
  frame(shot ? 12.5 : clock);
}
requestAnimationFrame(loop);
