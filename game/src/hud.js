// HUD: the three numbers the brief demands (altitude, speed, heading) big
// enough to read at thumbnail size, the HEIGHT BANK meter that is the game,
// score/rings, a chart minimap, and the next-ring pointer.
import { ISLANDS, RUNWAY } from './config.js';

const pad = (n, w) => String(Math.max(0, Math.round(n))).padStart(w, '0');

function panel(ctx, x, y, w, h, pal) {
  ctx.fillStyle = 'rgba(6,18,28,0.62)';
  ctx.strokeStyle = pal.accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}

export function drawHud(ctx, w, h, plane, world, pal, state) {
  const u = Math.min(w, h) / 800; // unit scale
  ctx.save();
  ctx.textBaseline = 'middle';

  // Top-left: ALT / SPD / HDG — the lit instruments, readable small.
  const pw = 300 * u + 90, ph = 92 * u + 26;
  panel(ctx, 18, 18, pw, ph, pal);
  const hdg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  const cells = [
    ['ALT m', pad(plane.alt, 4)],
    ['SPD km/h', pad(plane.speed * 3.6, 3)],
    ['HDG °', pad(hdg, 3)],
  ];
  cells.forEach(([label, value], i) => {
    const x = 18 + (pw / 3) * i + pw / 6;
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accent;
    ctx.font = `bold ${Math.round(17 * u + 6)}px ui-monospace, monospace`;
    ctx.fillText(label, x, 18 + ph * 0.26);
    ctx.fillStyle = pal.hud;
    ctx.font = `bold ${Math.round(30 * u + 10)}px ui-monospace, monospace`;
    ctx.fillText(value, x, 18 + ph * 0.66);
  });
  // Vertical speed arrow beside ALT.
  ctx.fillStyle = plane.lift > 1.2 ? '#2ee66b' : plane.vy > 0.5 ? '#7ee0ff' : '#ff9a3e';
  ctx.font = `bold ${Math.round(20 * u + 7)}px ui-monospace, monospace`;
  ctx.textAlign = 'left';
  ctx.fillText((plane.vy >= 0 ? '▲' : '▼') + Math.abs(plane.vy).toFixed(0), 30, 18 + ph + 20 * u + 8);

  // Top-right: score, rings, clock, hull.
  const sw = 250 * u + 80;
  panel(ctx, w - sw - 18, 18, sw, ph, pal);
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.accent;
  ctx.font = `bold ${Math.round(17 * u + 6)}px ui-monospace, monospace`;
  ctx.fillText('RINGS ' + plane.ringIndex + '/24', w - sw / 2 - 18, 18 + ph * 0.24);
  ctx.fillStyle = pal.hud;
  ctx.font = `bold ${Math.round(30 * u + 10)}px ui-monospace, monospace`;
  ctx.fillText(pad(plane.score, 6), w - sw / 2 - 18, 18 + ph * 0.62);
  const mm = Math.floor(plane.time / 60), ss = Math.floor(plane.time % 60);
  ctx.font = `bold ${Math.round(16 * u + 6)}px ui-monospace, monospace`;
  ctx.fillStyle = plane.hull < 35 ? '#ff6b4a' : pal.hud;
  ctx.fillText(`${mm}:${pad(ss, 2)}   HULL ${Math.round(plane.hull)}%` +
    (plane.combo > 1 ? `   COMBO ×${plane.combo}` : ''),
    w - sw / 2 - 18, 18 + ph + 20 * u + 8);

  // Bottom-left: THE HEIGHT BANK. Gold fill = spendable height.
  const bw = 340 * u + 110, bh = 64 * u + 22;
  const bx = 18, by = h - bh - 18;
  panel(ctx, bx, by, bw, bh, pal);
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.font = `bold ${Math.round(18 * u + 7)}px ui-monospace, monospace`;
  ctx.fillText(plane.lift > 1.2 ? 'HEIGHT BANK ▲ THERMAL +' + plane.lift.toFixed(0) + ' m/s'
    : plane.boosting ? 'HEIGHT BANK ▼ SPENDING ON BOOST' : 'HEIGHT BANK — SHIFT TO SPEND',
    bx + 16, by + bh * 0.3);
  const barX = bx + 16, barW = bw - 32, barY = by + bh * 0.52, barH = bh * 0.32;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 6); ctx.fill();
  const frac = Math.max(0, Math.min(1, plane.bankCharge / 100));
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#ff9a3e'); grad.addColorStop(0.6, '#ffd23e'); grad.addColorStop(1, '#2ee66b');
  ctx.fillStyle = grad;
  if (frac > 0.01) {
    ctx.beginPath(); ctx.roundRect(barX, barY, barW * frac, barH, 6); ctx.fill();
  }
  ctx.fillStyle = '#08161c';
  ctx.font = `bold ${Math.round(17 * u + 6)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(plane.bankCharge) + '', barX + barW * Math.max(0.06, frac / 2), barY + barH / 2 + 1);

  // Bottom-right: chart minimap — islands, route, plane, next ring, strip.
  const ms = 190 * u + 70;
  const mx = w - ms - 18, my = h - ms - 18;
  panel(ctx, mx, my, ms, ms, pal);
  const toMap = (x, y) => [mx + ms / 2 + (x / 9000) * ms * 0.94, my + ms / 2 - (y / 9000) * ms * 0.94];
  ctx.fillStyle = 'rgba(31,122,158,0.5)';
  ctx.beginPath(); ctx.roundRect(mx + 5, my + 5, ms - 10, ms - 10, 9); ctx.fill();
  for (const isl of ISLANDS) {
    const [ix, iy] = toMap(isl.x, isl.y);
    ctx.fillStyle = isl.kind === 'volcano' ? '#8a5a4a' : '#43a85e';
    ctx.beginPath(); ctx.arc(ix, iy, (isl.r / 9000) * ms * 0.94, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,210,62,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  world.rings.forEach((ring, i) => {
    const [rx, ry] = toMap(ring.x, ring.y);
    if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
  });
  ctx.stroke();
  world.rings.forEach((ring) => {
    const [rx, ry] = toMap(ring.x, ring.y);
    ctx.fillStyle = ring.passed ? 'rgba(120,255,170,0.9)' : ring.i === plane.ringIndex ? '#ffd23e' : 'rgba(126,224,255,0.85)';
    ctx.beginPath(); ctx.arc(rx, ry, ring.i === plane.ringIndex ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  });
  const [rwx, rwy] = toMap(RUNWAY.x, RUNWAY.y);
  ctx.fillStyle = '#fff';
  ctx.fillRect(rwx - 2, rwy - 8, 4, 16);
  const [px, py] = toMap(plane.x, plane.y);
  ctx.save();
  ctx.translate(px, py); ctx.rotate(plane.heading);
  ctx.fillStyle = '#ff6b4a';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = pal.hud;
  ctx.font = `bold ${Math.round(13 * u + 5)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('SERA CHART', mx + ms / 2, my + 15 * u + 6);

  // Centre reticle + pointer to the next objective.
  const ring = world.rings[plane.ringIndex];
  const target = ring || { x: RUNWAY.x, y: RUNWAY.y, alt: 60 };
  const want = Math.atan2(target.x - plane.x, target.y - plane.y);
  let dh = want - plane.heading;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  const dist = Math.hypot(target.x - plane.x, target.y - plane.y);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.42, 16 * u + 8, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2 - 30 * u - 12, h * 0.42); ctx.lineTo(w / 2 - 18 * u - 8, h * 0.42);
  ctx.moveTo(w / 2 + 18 * u + 8, h * 0.42); ctx.lineTo(w / 2 + 30 * u + 12, h * 0.42);
  ctx.stroke();
  ctx.save();
  ctx.translate(w / 2, h * 0.42);
  ctx.rotate(dh);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(0, -34 * u - 16); ctx.lineTo(9 * u + 4, -18 * u - 9); ctx.lineTo(-9 * u - 4, -18 * u - 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = pal.hud;
  ctx.font = `bold ${Math.round(16 * u + 6)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText((ring ? 'RING ' + (plane.ringIndex + 1) : 'HOME STRIP') + '  ' +
    (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m') +
    '  ALT ' + Math.round(target.alt) + ' m', w / 2, h * 0.42 + 44 * u + 18);

  // Event banner.
  if (plane.messageT > 0 && plane.message) {
    ctx.globalAlpha = Math.min(1, plane.messageT);
    ctx.font = `bold ${Math.round(27 * u + 10)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,18,28,0.55)';
    const tw = ctx.measureText(plane.message).width + 40;
    ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2, h * 0.205, tw, 44 * u + 18, 14); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(plane.message, w / 2, h * 0.205 + 23 * u + 10);
    ctx.globalAlpha = 1;
  }
  if (state === 'paused') {
    ctx.fillStyle = 'rgba(4,10,18,0.55)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pal.hud; ctx.textAlign = 'center';
    ctx.font = `bold ${Math.round(44 * u + 16)}px Georgia, serif`;
    ctx.fillText('PAUSED — P to fly on', w / 2, h / 2);
  }
  ctx.restore();
}
