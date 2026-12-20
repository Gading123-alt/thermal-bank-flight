// The mail plane, drawn large from a chase view: cream-and-teal dawn-post
// livery, coral wing stripes, a lit glass canopy with glowing instruments,
// mail sacks in the open hold, spinning prop blur and nav lights. It fills
// the lower frame on purpose — the aircraft IS the cover subject.
export function drawPlane(ctx, cx, cy, scale, plane, t, phase) {
  const bank = plane.bank;
  const wobble = Math.sin(t * 7.3) * 1.6 + plane.shake * Math.sin(t * 55) * 7;
  ctx.save();
  ctx.translate(cx + wobble, cy + Math.sin(t * 2.1) * 3 - plane.pitch * 26 * scale);
  ctx.rotate(bank * 0.72);
  ctx.scale(scale, scale);
  const night = phase === 'night' || phase === 'dusk';

  // Soft shadow-glow under the fuselage so the plane sits in the light.
  const glow = ctx.createRadialGradient(0, 26, 10, 0, 26, 210);
  glow.addColorStop(0, 'rgba(0,0,0,0.34)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(0, 30, 215, 52, 0, 0, Math.PI * 2); ctx.fill();

  const wing = (side) => {
    // Main wing: long tapered, coral tip stripe, aileron line, struts.
    const grad = ctx.createLinearGradient(0, -30, side * 235, 30);
    grad.addColorStop(0, '#f4ead2');
    grad.addColorStop(0.72, '#e8d9b8');
    grad.addColorStop(1, '#d9c49a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 16, -34);
    ctx.lineTo(side * 228, 6 - Math.abs(bank) * side * -6);
    ctx.quadraticCurveTo(side * 242, 12, side * 230, 24);
    ctx.lineTo(side * 30, 34);
    ctx.quadraticCurveTo(side * 12, 6, side * 16, -34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    // Coral tip + teal band.
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.moveTo(side * 196, -2); ctx.lineTo(side * 228, 6);
    ctx.quadraticCurveTo(side * 242, 12, side * 230, 24);
    ctx.lineTo(side * 198, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#147d82';
    ctx.beginPath();
    ctx.moveTo(side * 168, -8); ctx.lineTo(side * 188, -4);
    ctx.lineTo(side * 190, 22); ctx.lineTo(side * 170, 24);
    ctx.closePath(); ctx.fill();
    // Rib lines + aileron hinge.
    ctx.strokeStyle = 'rgba(120,95,55,0.35)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const x = side * (52 + i * 27);
      ctx.beginPath(); ctx.moveTo(x, -22 + i * 4.4); ctx.lineTo(x + side * 3, 30 - i * 1.4); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(90,70,40,0.5)';
    ctx.beginPath(); ctx.moveTo(side * 120, 26); ctx.lineTo(side * 224, 20); ctx.stroke();
    // Struts down to the fuselage.
    ctx.strokeStyle = '#5d4a33'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(side * 92, 16); ctx.lineTo(side * 20, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 140, 18); ctx.lineTo(side * 24, 60); ctx.stroke();
    // Nav light: red port, green starboard, blinking strobe at the tip.
    const blink = (t * 1.4 + (side > 0 ? 0.5 : 0)) % 1 < 0.12;
    ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b';
    ctx.beginPath(); ctx.arc(side * 234, 14, blink ? 6.5 : 4.2, 0, Math.PI * 2); ctx.fill();
    if (night || blink) {
      const lg = ctx.createRadialGradient(side * 234, 14, 1, side * 234, 14, 34);
      lg.addColorStop(0, side < 0 ? 'rgba(255,70,60,0.55)' : 'rgba(60,255,130,0.55)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(side * 234, 14, 34, 0, Math.PI * 2); ctx.fill();
    }
  };
  wing(-1); wing(1);

  // Tailplane + tall coral fin with the dawn-post sun roundel.
  ctx.fillStyle = '#e8d9b8';
  ctx.beginPath();
  ctx.moveTo(-86, 108); ctx.lineTo(86, 108); ctx.lineTo(70, 128); ctx.lineTo(-70, 128);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ff6b4a';
  ctx.beginPath();
  ctx.moveTo(-7, 132); ctx.quadraticCurveTo(-10, 62, 4, 44);
  ctx.quadraticCurveTo(20, 58, 16, 132); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(4, 82, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#147d82'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(4, 82, 15, 0, Math.PI * 2); ctx.stroke();

  // Fuselage: teal spine over cream belly, seen from behind-above.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#0e5f66');
  body.addColorStop(0.32, '#1899a2');
  body.addColorStop(0.52, '#f4ead2');
  body.addColorStop(0.78, '#e3d2ac');
  body.addColorStop(1, '#b89a6e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(34, -104, 44, -52, 40, 6);
  ctx.bezierCurveTo(37, 62, 26, 112, 12, 134);
  ctx.lineTo(-12, 134);
  ctx.bezierCurveTo(-26, 112, -37, 62, -40, 6);
  ctx.bezierCurveTo(-44, -52, -34, -104, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,50,50,0.55)'; ctx.lineWidth = 2.2; ctx.stroke();
  // Coral cheatline.
  ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-38, -6); ctx.quadraticCurveTo(0, 10, 38, -6); ctx.stroke();

  // Open mail hold with sacks — the cargo that justifies the route.
  ctx.fillStyle = '#4a3520';
  ctx.beginPath(); ctx.ellipse(0, 66, 25, 34, 0, 0, Math.PI * 2); ctx.fill();
  const sack = (x, y, r, tone) => {
    ctx.fillStyle = tone;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.82, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(80,55,25,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.72, r * 0.34, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  };
  sack(-11, 58, 15, '#d9b878'); sack(12, 66, 16, '#c9a45e'); sack(-2, 84, 14, '#e5c98c');
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('POST', 12, 70);

  // Glass canopy with lit instruments and the pilot's scarf streaming.
  const canopy = ctx.createLinearGradient(-26, -96, 26, -30);
  canopy.addColorStop(0, 'rgba(190,240,255,0.95)');
  canopy.addColorStop(0.45, 'rgba(70,150,190,0.9)');
  canopy.addColorStop(1, 'rgba(18,60,90,0.95)');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.bezierCurveTo(25, -96, 30, -58, 24, -30);
  ctx.quadraticCurveTo(0, -18, -24, -30);
  ctx.bezierCurveTo(-30, -58, -25, -96, 0, -104);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0e3a40'; ctx.lineWidth = 3; ctx.stroke();
  // Instrument glow: three lit dials + a green bank lamp that tracks charge.
  const dial = (x, y, r, col) => {
    ctx.fillStyle = '#0a1a24';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    const a = -2.2 + (plane.speed / 110) * 3.6 + x * 0.05;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); ctx.stroke();
  };
  dial(-13, -42, 8, '#ffd23e'); dial(0, -36, 9, '#7ee0ff'); dial(13, -42, 8, '#ff9a3e');
  ctx.fillStyle = plane.bankCharge > 25 ? '#2ee66b' : '#ff3b30';
  ctx.beginPath(); ctx.arc(0, -54, 4.4, 0, Math.PI * 2); ctx.fill();
  // Pilot head + coral scarf in the slipstream.
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.arc(0, -74, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3a22';
  ctx.beginPath(); ctx.arc(0, -79, 10.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -68);
  ctx.quadraticCurveTo(26 + Math.sin(t * 9) * 6, -52, 34 + Math.sin(t * 9 + 1) * 9, -30);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Canopy shine slash.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(-16, -96); ctx.lineTo(-4, -100); ctx.lineTo(-14, -44); ctx.lineTo(-22, -48);
  ctx.closePath(); ctx.fill();

  // Propeller blur disc at the nose + spinner.
  const propA = t * 46;
  ctx.save();
  ctx.translate(0, -122);
  ctx.fillStyle = 'rgba(230,240,255,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,255,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(Math.sin(propA) * 0.06);
  ctx.fillStyle = 'rgba(60,45,30,0.75)';
  ctx.beginPath(); ctx.ellipse(-40, 0, 38, 5.5, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(40, 0, 38, 5.5, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff6b4a';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Landing gear with spats, ready for the home strip.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#3d3d3d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 22, 34); ctx.lineTo(side * 34, 66); ctx.stroke();
    ctx.fillStyle = '#22252c';
    ctx.beginPath(); ctx.ellipse(side * 36, 72, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath(); ctx.arc(side * 36, 72, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Cockpit view furniture: glareshield, lit dials, yoke — for the C key.
export function drawCockpit(ctx, w, h, plane, t) {
  ctx.save();
  const dashY = h * 0.74;
  const grad = ctx.createLinearGradient(0, dashY, 0, h);
  grad.addColorStop(0, '#17323a'); grad.addColorStop(1, '#08161c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, dashY + 40);
  ctx.quadraticCurveTo(w / 2, dashY - 46, w, dashY + 40);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2ee6c8'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 40); ctx.quadraticCurveTo(w / 2, dashY - 46, w, dashY + 40);
  ctx.stroke();
  const dial = (x, y, r, label, frac, col) => {
    ctx.fillStyle = '#04121a';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
      ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
      ctx.stroke();
    }
    const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.stroke();
    ctx.fillStyle = col; ctx.font = `bold ${Math.round(r * 0.34)}px ui-monospace, monospace`;
    ctx.textAlign = 'center'; ctx.fillText(label, x, y + r * 0.62);
  };
  const cy = dashY + h * 0.1, r = Math.min(w, h) * 0.062;
  dial(w * 0.3, cy, r, 'ALT', plane.alt / 1200, '#7ee0ff');
  dial(w * 0.42, cy, r, 'SPD', plane.speed / 110, '#ffd23e');
  dial(w * 0.54, cy, r, 'BANK', plane.bankCharge / 100, '#2ee66b');
  dial(w * 0.66, cy, r, 'HULL', plane.hull / 100, '#ff9a3e');
  // Yoke that mirrors the bank.
  ctx.save();
  ctx.translate(w / 2, h * 0.97);
  ctx.rotate(plane.bank * 0.8);
  ctx.strokeStyle = '#0a0f14'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.09, 0); ctx.quadraticCurveTo(0, -h * 0.05, w * 0.09, 0); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.restore();
  // Windscreen posts.
  ctx.fillStyle = 'rgba(10,24,30,0.9)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.055, 0); ctx.lineTo(w * 0.16, dashY + 30); ctx.lineTo(0, dashY + 60); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.945, 0); ctx.lineTo(w * 0.84, dashY + 30); ctx.lineTo(w, dashY + 60); ctx.closePath(); ctx.fill();
  void t;
  ctx.restore();
}
