// Second half of the renderer: thermals you can see working, the rings,
// the home runway with approach lights, clouds, birds, ribbon trail and
// the frame assembly (world → plane → HUD → title / ending cards).
import { ISLANDS, RUNWAY, PHASES, CONTROLS, GRADES } from './config.js';
import { makeCamera, } from './render.js';
import { drawPlane, drawCockpit } from './plane.js';
import { drawHud } from './hud.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A thermal is a bank you can see: a gold spiral column of rising motes
// with stacked rings, brighter the stronger the lift inside it.
export function drawThermals(ctx, world, plane, cam, t) {
  for (const th of world.thermals) {
    const dist = Math.hypot(th.x - plane.x, th.y - plane.y);
    if (dist > 3200) continue;
    const inside = dist < th.r && plane.alt < th.top;
    for (let i = 0; i < 5; i++) {
      const frac = ((t * 0.14 + i / 5 + th.phase) % 1);
      const alt = 30 + frac * (th.top - 30);
      const p = cam.project(th.x, th.y, alt);
      if (!p) continue;
      const rw = p.s * th.r * (0.34 + frac * 0.3);
      ctx.strokeStyle = inside
        ? `rgba(46,230,107,${0.7 * (1 - frac) + 0.12})`
        : `rgba(255,200,80,${0.34 * (1 - frac) + 0.05})`;
      ctx.lineWidth = clamp(p.s * 7, 1.2, 6);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rw, rw * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rising spiral motes.
    for (let i = 0; i < 16; i++) {
      const frac = ((t * 0.22 + i / 16 + th.phase) % 1);
      const a = th.phase + frac * Math.PI * 5 + i;
      const rr = th.r * 0.62 * (1 - frac * 0.35);
      const p = cam.project(th.x + Math.cos(a) * rr, th.y + Math.sin(a) * rr,
        30 + frac * (th.top - 30));
      if (!p) continue;
      ctx.fillStyle = inside ? 'rgba(140,255,180,0.95)' : 'rgba(255,220,130,0.9)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, clamp(p.s * 6, 1.1, 5), 0, Math.PI * 2);
      ctx.fill();
    }
    // Base label so the economy reads in a still frame.
    const base = cam.project(th.x, th.y, 60);
    if (base && dist < 2600) {
      ctx.fillStyle = inside ? '#2ee66b' : 'rgba(255,220,130,0.92)';
      ctx.font = `bold ${clamp(base.s * 44, 11, 26)}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('▲ THERMAL +' + th.strength.toFixed(0), base.x, base.y);
    }
  }
}

export function drawRings(ctx, world, plane, cam, t) {
  // Far rings first so the next ring always draws on top.
  const order = [...world.rings].sort((a, b) =>
    Math.hypot(b.x - plane.x, b.y - plane.y) - Math.hypot(a.x - plane.x, a.y - plane.y));
  for (const ring of order) {
    const dist = Math.hypot(ring.x - plane.x, ring.y - plane.y);
    if (dist > 5600) continue;
    if (ring.passed && dist > 1800) continue;
    const p = cam.project(ring.x, ring.y, ring.alt);
    if (!p) continue;
    const isNext = ring.i === plane.ringIndex;
    const R = clamp(p.s * ring.r, 3, 460);
    if (isNext) {
      // Beacon pillar + pulse so the objective is unmissable.
      const top = cam.project(ring.x, ring.y, ring.alt + 420);
      const bot = cam.project(ring.x, ring.y, Math.max(0, ring.alt - 420));
      if (top && bot) {
        const grad = ctx.createLinearGradient(0, top.y, 0, bot.y);
        grad.addColorStop(0, 'rgba(255,210,62,0)');
        grad.addColorStop(0.5, 'rgba(255,210,62,0.34)');
        grad.addColorStop(1, 'rgba(255,210,62,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(p.x - R * 0.16, top.y, R * 0.32, bot.y - top.y);
      }
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      ctx.strokeStyle = 'rgba(255,210,62,0.45)';
      ctx.lineWidth = clamp(R * 0.16, 2, 16);
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 1.14 * pulse, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = ring.passed ? 'rgba(120,255,170,0.22)'
      : isNext ? '#ffd23e' : 'rgba(126,224,255,0.45)';
    ctx.lineWidth = clamp(R * (isNext ? 0.13 : 0.09), 2, 22);
    ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = clamp(R * 0.035, 1, 6);
    ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.93, 0, Math.PI * 2); ctx.stroke();
    // Chevrons on the rim, rotating — a ring that is visibly alive.
    if (R > 26) {
      ctx.fillStyle = isNext ? '#ff6b4a' : 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 8; k++) {
        const a = ring.spin + t * (isNext ? 0.9 : 0.3) + k * Math.PI / 4;
        ctx.save();
        ctx.translate(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
        ctx.rotate(a + Math.PI / 2);
        const s = R * 0.09;
        ctx.beginPath();
        ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, s); ctx.lineTo(-s * 0.8, s);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (isNext && R > 30) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = `bold ${clamp(R * 0.34, 13, 44)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(String(ring.i + 1), p.x, p.y - R - 12);
    }
  }
}

export function drawRunway(ctx, plane, cam, t, phase) {
  const corners = [
    [RUNWAY.x - RUNWAY.width / 2, RUNWAY.y - RUNWAY.length / 2],
    [RUNWAY.x + RUNWAY.width / 2, RUNWAY.y - RUNWAY.length / 2],
    [RUNWAY.x + RUNWAY.width / 2, RUNWAY.y + RUNWAY.length / 2],
    [RUNWAY.x - RUNWAY.width / 2, RUNWAY.y + RUNWAY.length / 2],
  ].map(([x, y]) => cam.project(x, y, 42));
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#2c3138';
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 3; ctx.stroke();
  // Centreline dashes + threshold bars.
  for (let i = 0; i < 12; i++) {
    const y0 = RUNWAY.y - RUNWAY.length / 2 + 40 + i * 56;
    const a = cam.project(RUNWAY.x, y0, 43);
    const b = cam.project(RUNWAY.x, y0 + 30, 43);
    if (!a || !b) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = clamp(a.s * 5, 1.4, 7);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const endY of [RUNWAY.y - RUNWAY.length / 2 + 26, RUNWAY.y + RUNWAY.length / 2 - 26]) {
    for (let i = -2; i <= 2; i++) {
      const a = cam.project(RUNWAY.x + i * 12, endY, 43);
      if (!a) continue;
      ctx.fillStyle = '#fff';
      ctx.fillRect(a.x - clamp(a.s * 3, 1, 5), a.y - 2, clamp(a.s * 6, 2, 10), 4);
    }
  }
  // Edge + approach lights, sequenced flashers guiding you home.
  for (let i = 0; i <= 14; i++) {
    const y = RUNWAY.y - RUNWAY.length / 2 + (i / 14) * RUNWAY.length;
    for (const side of [-1, 1]) {
      const p = cam.project(RUNWAY.x + side * (RUNWAY.width / 2 + 9), y, 46);
      if (!p) continue;
      ctx.fillStyle = phase === 'night' || phase === 'dusk' ? '#ffe9a8' : '#fff3b0';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.s * 5, 1.3, 5), 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 6; i++) {
    const p = cam.project(RUNWAY.x, RUNWAY.y - RUNWAY.length / 2 - 60 - i * 70, 46);
    if (!p) continue;
    const flash = ((t * 1.6 - i * 0.16) % 1 + 1) % 1 < 0.3;
    ctx.fillStyle = flash ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.s * (flash ? 9 : 5), 1.6, 8), 0, Math.PI * 2); ctx.fill();
  }
  // Windsock + hangar + the mail van waiting.
  const sock = cam.project(RUNWAY.x + 90, RUNWAY.y - 120, 42);
  if (sock) {
    const s = clamp(sock.s * 1.15, 0.15, 2);
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - 34 * s); ctx.stroke();
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.moveTo(sock.x, sock.y - 34 * s);
    ctx.lineTo(sock.x + (30 + Math.sin(t * 5) * 5) * s, sock.y - 29 * s);
    ctx.lineTo(sock.x, sock.y - 24 * s);
    ctx.closePath(); ctx.fill();
  }
  const hangar = cam.project(RUNWAY.x - 150, RUNWAY.y + 60, 42);
  if (hangar) {
    const s = clamp(hangar.s * 1.5, 0.15, 2.6);
    ctx.fillStyle = '#147d82';
    ctx.beginPath();
    ctx.moveTo(hangar.x - 52 * s, hangar.y);
    ctx.quadraticCurveTo(hangar.x, hangar.y - 58 * s, hangar.x + 52 * s, hangar.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0e3a40';
    ctx.beginPath();
    ctx.moveTo(hangar.x - 34 * s, hangar.y);
    ctx.quadraticCurveTo(hangar.x, hangar.y - 40 * s, hangar.x + 34 * s, hangar.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold ${Math.round(15 * s)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('DAWN POST', hangar.x, hangar.y - 46 * s);
  }
}

export function drawCloudsAndBirds(ctx, world, plane, pal, cam, t) {
  const clouds = world.clouds
    .map((c) => ({ c, p: cam.project(c.x + Math.sin(t * 0.02 + c.alt) * 60, c.y, c.alt) }))
    .filter((o) => o.p && o.p.fwd < 6500)
    .sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { c, p } of clouds) {
    const rw = clamp(p.s * c.s, 8, 520);
    ctx.fillStyle = pal.cloud;
    ctx.globalAlpha = clamp(0.62 - p.fwd / 11000, 0.16, 0.62);
    for (let k = 0; k < 5; k++) {
      const ox = (k - 2) * rw * 0.42;
      const oy = Math.sin(k * 2.1 + c.alt) * rw * 0.08;
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, rw * (0.52 - Math.abs(k - 2) * 0.07), rw * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Bird flocks: dark chevrons wheeling at ring altitude.
  ctx.strokeStyle = 'rgba(20,26,36,0.9)';
  for (const flock of world.flocks) {
    const a0 = flock.phase + plane.time * flock.speed * Math.PI * 2;
    for (let i = 0; i < flock.birds; i++) {
      const a = a0 - i * 0.055;
      const bx = flock.cx + Math.cos(a) * flock.r + (i % 3 - 1) * 14;
      const by = flock.cy + Math.sin(a) * flock.r + Math.floor(i / 3) * 12;
      const p = cam.project(bx, by, flock.alt + Math.sin(t * 3 + i) * 4);
      if (!p || p.fwd > 3800) continue;
      const s = clamp(p.s * 13, 2.5, 17);
      const flap = Math.sin(t * 11 + i * 1.3) * s * 0.55;
      ctx.lineWidth = clamp(s * 0.22, 1.2, 3.4);
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y - flap);
      ctx.quadraticCurveTo(p.x, p.y + s * 0.3, p.x + s, p.y - flap);
      ctx.stroke();
    }
  }
}

export function drawTrail(ctx, plane, cam) {
  if (plane.trail.length < 3) return;
  for (let i = 1; i < plane.trail.length; i++) {
    const a = plane.trail[i - 1], b = plane.trail[i];
    const pa = cam.project(a.x, a.y, a.alt);
    const pb = cam.project(b.x, b.y, b.alt);
    if (!pa || !pb) continue;
    const frac = i / plane.trail.length;
    ctx.strokeStyle = b.hot
      ? `rgba(255,180,70,${0.65 * frac})`
      : `rgba(255,255,255,${0.4 * frac})`;
    ctx.lineWidth = clamp(pb.s * 7 * frac, 0.8, 9);
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
  }
  // Speed streaks at the frame edges when boosting.
  if (plane.boosting) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.4;
    const w = ctx.canvas.width, h = ctx.canvas.height;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + plane.time * 0.7;
      const r0 = Math.min(w, h) * 0.34, r1 = r0 + 60 + (i % 5) * 22;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * r0, h * 0.46 + Math.sin(a) * r0 * 0.72);
      ctx.lineTo(w / 2 + Math.cos(a) * r1, h * 0.46 + Math.sin(a) * r1 * 0.72);
      ctx.stroke();
    }
  }
}

export { makeCamera, drawPlane, drawCockpit, drawHud, PHASES, CONTROLS, GRADES, ISLANDS };
