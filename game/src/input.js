// Keyboard + mouse steering. The mouse is a yoke: distance from screen
// centre is bank and pitch. Keys blend over it so either hand can fly.
export function makeInput(canvas, hooks) {
  const state = {
    keys: new Set(), mouseX: 0, mouseY: 0, mouseSeen: false,
    steer: { bankTarget: 0, pitchTarget: 0, boost: false, flap: false },
  };
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    state.keys.add(k);
    if (k === 'c') hooks.onCamera();
    if (k === 'p') hooks.onPause();
    if (k === 'm') hooks.onMute();
    if (k === 'enter' || k === ' ') hooks.onConfirm();
    if (k === 'r') hooks.onRestart();
  });
  addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    state.mouseX = (e.clientX / innerWidth) * 2 - 1;
    state.mouseY = (e.clientY / innerHeight) * 2 - 1;
    state.mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', () => hooks.onConfirm());
  let touch = null;
  canvas.addEventListener('touchstart', (e) => { touch = e.touches[0]; }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    if (!touch) return;
    const t = e.touches[0];
    state.mouseX = Math.max(-1, Math.min(1, (t.clientX - touch.clientX) / 130));
    state.mouseY = Math.max(-1, Math.min(1, (t.clientY - touch.clientY) / 130));
    state.mouseSeen = true;
  }, { passive: true });

  state.read = () => {
    const k = state.keys;
    let bank = state.mouseSeen ? state.mouseX * 1.15 : 0;
    let pitch = state.mouseSeen ? -state.mouseY * 0.95 : 0;
    if (k.has('a') || k.has('arrowleft')) bank = -1;
    if (k.has('d') || k.has('arrowright')) bank = 1;
    if (k.has('w') || k.has('arrowup')) pitch = 0.85;
    if (k.has('s') || k.has('arrowdown')) pitch = -0.85;
    const dead = (v) => (Math.abs(v) < 0.07 ? 0 : v);
    state.steer.bankTarget = Math.max(-1, Math.min(1, dead(bank)));
    state.steer.pitchTarget = Math.max(-1, Math.min(1, dead(pitch)));
    state.steer.boost = k.has('shift');
    state.steer.flap = k.has(' ');
    return state.steer;
  };
  return state;
}
