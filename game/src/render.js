// Renderer: a chase-camera projection over a real chart. Every island,
// ring, thermal, house and bird lives at world coordinates and is projected
// through the same camera, so the screenshots are the game, not a painting.
import { ISLANDS, RUNWAY, PHASES } from './config.js';
import { terrainHeight } from './world.js';
import { drawPlane, drawCockpit } from './plane.js';
import { drawHud } from './hud.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeCamera(w, h, plane) {
  const focal = h * 1.05;
  const horizon = h * 0.46 + plane.pitch * h * 0.55;
  const fx = Math.sin(plane.heading), fy = Math.cos(plane.heading);
  const rx = Math.cos(plane.heading), ry = -Math.sin(plane.heading);
  const tilt = -plane.bank * 0.34;
  const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  return {
    horizon, focal,
    project(x, y, alt) {
      const dx = x - plane.x, dy = y - plane.y;
      const fwd = dx * fx + dy * fy;
      const side = dx * rx + dy * ry;
      if (fwd < 6) return null;
      const s = focal / fwd;
      let sx = w / 2 + side * s;
      let sy = horizon - (alt - plane.alt) * s;
      const ox = sx - w / 2, oy = sy - h * 0.46;
      sx = w / 2 + ox * cosT - oy * sinT;
      sy = h * 0.46 + ox * sinT + oy * cosT;
      return { x: sx, y: sy, s, fwd, side };
    },
  };
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function drawSky(ctx, w, h, plane, pal, phase, t, cam) {
  const grad = ctx.createLinearGradient(0, 0, 0, cam.horizon + h * 0.1);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Sun (or moon) placed by heading so turns swing the light honestly.
  const sunHeading = phase === 'night' ? 2.4 : phase === 'noon' ? 0.7 : phase === 'dusk' ? -1.15 : 1.25;
  let dh = sunHeading - plane.heading;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  const sunX = w / 2 + Math.tan(clamp(dh, -1.2, 1.2)) * cam.focal * 0.8;
  const sunY = cam.horizon - h * (phase === 'noon' ? 0.34 : phase === 'night' ? 0.3 : 0.13);
  if (Math.abs(dh) < 1.35) {
    const R = phase === 'night' ? h * 0.045 : h * 0.075;
    const halo = ctx.createRadialGradient(sunX, sunY, R * 0.4, sunX, sunY, R * 5.2);
    halo.addColorStop(0, phase === 'night' ? 'rgba(200,220,255,0.5)' : 'rgba(255,200,110,0.75)');
    halo.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sunX, sunY, R * 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, R, 0, Math.PI * 2); ctx.fill();
    if (phase === 'night') {
      ctx.fillStyle = pal.skyMid;
      ctx.beginPath(); ctx.arc(sunX + R * 0.42, sunY - R * 0.2, R * 0.86, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (phase === 'night' || phase === 'dawn' || phase === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 130; i++) {
      const sx = ((i * 173.3 + plane.heading * -260) % w + w) % w;
      const sy = (i * 97.7) % Math.max(60, cam.horizon * 0.85);
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      ctx.globalAlpha = (phase === 'night' ? 0.9 : 0.4) * tw;
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2.6 : 1.5, i % 7 === 0 ? 2.6 : 1.5);
    }
    ctx.globalAlpha = 1;
  }
  // Far cloud band hugging the horizon.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 10; i++) {
    const cx = ((i * 211 + plane.heading * -420 + t * 3) % (w + 360) + w + 360) % (w + 360) - 180;
    const cy = cam.horizon - 34 - (i % 4) * 19;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 95 + (i % 3) * 42, 15 + (i % 3) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSea(ctx, w, h, plane, pal, cam, t) {
  const grad = ctx.createLinearGradient(0, cam.horizon, 0, h);
  grad.addColorStop(0, pal.seaTop);
  grad.addColorStop(1, pal.seaLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, cam.horizon - 2, w, h - cam.horizon + 2);

  // Projected wave lanes: world-grid lines sliding under the plane give
  // the speed cue a flat fill never can.
  ctx.lineWidth = 1.6;
  const step = 260;
  const gx = Math.floor(plane.x / step), gy = Math.floor(plane.y / step);
  for (let i = -9; i <= 9; i++) {
    for (let j = -2; j <= 12; j++) {
      const a = cam.project((gx + i) * step, (gy + j) * step, 0);
      const b = cam.project((gx + i) * step, (gy + j + 1) * step, 0);
      if (!a || !b || a.fwd > 5200) continue;
      const alpha = clamp(0.34 - a.fwd / 16000, 0.03, 0.34);
      ctx.strokeStyle = `rgba(190,235,255,${alpha})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Sun glitter path.
  ctx.fillStyle = 'rgba(255,220,150,0.5)';
  for (let i = 0; i < 70; i++) {
    const wx = plane.x + Math.sin(plane.heading) * (i * 63 + 120) +
      Math.cos(plane.heading) * Math.sin(i * 12.9 + t * 1.7) * (30 + i * 3.2);
    const wy = plane.y + Math.cos(plane.heading) * (i * 63 + 120) -
      Math.sin(plane.heading) * Math.sin(i * 12.9 + t * 1.7) * (30 + i * 3.2);
    const p = cam.project(wx, wy, 0);
    if (!p) continue;
    ctx.globalAlpha = clamp(0.65 - i / 130, 0.05, 0.65);
    ctx.fillRect(p.x - p.s * 9, p.y, p.s * 18, Math.max(1.2, p.s * 1.6));
  }
  ctx.globalAlpha = 1;
}

// One island as stacked contour polygons — terraces you can count, a
// volcano cone with a smoke plume, shore foam at the waterline.
export function drawIsland(ctx, isl, plane, pal, cam, t) {
  const centre = cam.project(isl.x, isl.y, isl.peak * 0.4);
  const dist = Math.hypot(isl.x - plane.x, isl.y - plane.y);
  if (dist > 7800) return;
  const layers = isl.kind === 'terraces' ? 9 : 7;
  for (let L = 0; L <= layers; L++) {
    const frac = 1 - L / (layers + 0.6);
    const alt = isl.peak * Math.pow(1 - frac, 1.55);
    const pts = [];
    let ok = true;
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const wob = 1 + Math.sin(a * 3 + isl.x * 0.01) * 0.07 + Math.sin(a * 5 + isl.y * 0.01) * 0.045;
      const x = isl.x + Math.cos(a) * isl.r * frac * wob;
      const y = isl.y + Math.sin(a) * isl.r * frac * wob;
      const p = cam.project(x, y, Math.max(alt, terrainHeight(x, y) * 0.98));
      if (!p) { ok = false; break; }
      pts.push(p);
    }
    if (!ok || pts.length < 3) continue;
    let col;
    if (L === 0) col = '#e8d9a8';                                   // shore sand
    else if (isl.kind === 'volcano' && L > layers - 2) col = pal.rock;
    else if (isl.kind === 'terraces') col = L % 2 ? '#7ec850' : '#3f9e57';
    else {
      const base = L < layers * 0.45 ? pal.landLow : L < layers * 0.78 ? pal.landMid : pal.landHigh;
      col = shade(base, 0.86 + L * 0.035);
    }
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
    if (L === 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4; ctx.stroke();
    } else if (isl.kind === 'terraces') {
      ctx.strokeStyle = 'rgba(220,245,180,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(10,40,30,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  if (isl.kind === 'volcano') {
    const top = cam.project(isl.x, isl.y, isl.peak);
    if (top) {
      // Lava-lit crater + drifting smoke puffs.
      ctx.fillStyle = '#ff7e47';
      ctx.beginPath(); ctx.ellipse(top.x, top.y, Math.max(3, top.s * 90), Math.max(2, top.s * 26), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.ellipse(top.x, top.y, Math.max(2, top.s * 44), Math.max(1.4, top.s * 13), 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const rise = ((t * 0.07 + i / 9) % 1);
        const p = cam.project(isl.x + rise * 420, isl.y + rise * 130, isl.peak + 60 + rise * 520);
        if (!p) continue;
        ctx.fillStyle = `rgba(235,230,240,${0.3 * (1 - rise)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(3, p.s * (32 + rise * 92)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (isl.kind === 'lighthouse') {
    const base = cam.project(isl.x, isl.y, isl.peak);
    if (base) {
      const s = clamp(base.s * 1.35, 0.12, 2.2);
      ctx.fillStyle = '#f4ead2';
      ctx.fillRect(base.x - 7 * s, base.y - 64 * s, 14 * s, 64 * s);
      ctx.fillStyle = '#ff6b4a';
      ctx.fillRect(base.x - 7 * s, base.y - 48 * s, 14 * s, 12 * s);
      ctx.fillRect(base.x - 7 * s, base.y - 26 * s, 14 * s, 12 * s);
      const beam = 0.5 + 0.5 * Math.sin(t * 1.3);
      const lampG = ctx.createRadialGradient(base.x, base.y - 70 * s, 1, base.x, base.y - 70 * s, 90 * s);
      lampG.addColorStop(0, `rgba(255,240,170,${0.85 * beam + 0.2})`);
      lampG.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = lampG;
      ctx.beginPath(); ctx.arc(base.x, base.y - 70 * s, 90 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(base.x, base.y - 70 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  void centre;
}

export function drawDressing(ctx, world, plane, pal, cam, phase) {
  const items = [];
  for (const d of world.dressing) {
    const dist = Math.hypot(d.x - plane.x, d.y - plane.y);
    if (dist > 3400) continue;
    const p = cam.project(d.x, d.y, d.h);
    if (p) items.push({ d, p, dist });
  }
  items.sort((a, b) => b.dist - a.dist);
  for (const { d, p } of items) {
    const s = clamp(p.s * 26 * d.s, 0.6, 30);
    if (d.kind === 'house' || d.kind === 'hut') {
      ctx.fillStyle = d.tone < 0.5 ? '#f2e3c2' : '#e8cfa8';
      ctx.fillRect(p.x - s * 0.7, p.y - s * 0.8, s * 1.4, s * 0.8);
      ctx.fillStyle = d.tone < 0.33 ? '#c94f38' : d.tone < 0.66 ? '#147d82' : '#8a5a2b';
      ctx.beginPath();
      ctx.moveTo(p.x - s * 0.9, p.y - s * 0.8);
      ctx.lineTo(p.x, p.y - s * 1.5);
      ctx.lineTo(p.x + s * 0.9, p.y - s * 0.8);
      ctx.closePath(); ctx.fill();
      if (phase === 'night' || phase === 'dusk') {
        ctx.fillStyle = 'rgba(255,214,120,0.95)';
        ctx.fillRect(p.x - s * 0.22, p.y - s * 0.55, s * 0.44, s * 0.4);
      }
    } else if (d.kind === 'lamp') {
      ctx.strokeStyle = '#33404a'; ctx.lineWidth = Math.max(1, s * 0.12);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s * 1.5); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.6, Math.max(1.4, s * 0.24), 0, Math.PI * 2); ctx.fill();
    } else {
      // Trees: palm fronds, pine triangles, round canopy blobs.
      ctx.strokeStyle = '#5d4028'; ctx.lineWidth = Math.max(1, s * 0.16);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s * 0.9); ctx.stroke();
      if (d.kind === 'palm') {
        ctx.strokeStyle = '#2e9e57'; ctx.lineWidth = Math.max(1.2, s * 0.2);
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI * 0.9 + k * 0.45;
          ctx.beginPath(); ctx.moveTo(p.x, p.y - s * 0.95);
          ctx.quadraticCurveTo(p.x + Math.cos(a) * s * 0.8, p.y - s * 1.35,
            p.x + Math.cos(a) * s * 1.25, p.y - s * 0.95);
          ctx.stroke();
        }
      } else if (d.kind === 'pine') {
        ctx.fillStyle = shade(pal.landLow, 0.8 + d.tone * 0.35);
        for (let k = 0; k < 3; k++) {
          const ww = s * (0.85 - k * 0.22), yy = p.y - s * (0.55 + k * 0.5);
          ctx.beginPath();
          ctx.moveTo(p.x - ww, yy); ctx.lineTo(p.x, yy - s * 0.85); ctx.lineTo(p.x + ww, yy);
          ctx.closePath(); ctx.fill();
        }
      } else {
        ctx.fillStyle = shade(pal.landMid, 0.78 + d.tone * 0.5);
        ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.15, s * 0.72, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = shade(pal.landHigh, 0.9);
        ctx.beginPath(); ctx.arc(p.x - s * 0.25, p.y - s * 1.4, s * 0.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}
