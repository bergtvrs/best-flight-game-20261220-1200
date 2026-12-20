// BARA PADAM — keyboard and mouse input.
// Arrows/WASD fly, Shift scoops, Space drops; the mouse also steers
// (move to bank/pitch) and a click drops, so both control schemes work.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createInput(canvas, onAction) {
  const keys = new Set();
  let mouseX = 0.5, mouseY = 0.5, mouseActive = false;
  let dropQueued = false;

  const actionFor = {
    Enter: 'start', KeyP: 'pause', KeyR: 'restart', KeyM: 'map', KeyG: 'autopilot',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') dropQueued = true;
    if (actionFor[e.code]) onAction(actionFor[e.code]);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    mouseY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', () => onAction('click'));

  return {
    queueDrop() { dropQueued = true; },
    poll() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      const up = keys.has('ArrowUp');
      const down = keys.has('ArrowDown');
      let bank = (right ? 1 : 0) - (left ? 1 : 0);
      let pitch = (up ? 1 : 0) - (down ? 1 : 0);
      if (bank === 0 && mouseActive) bank = clamp((mouseX - 0.5) * 2.2, -1, 1);
      if (pitch === 0 && mouseActive) pitch = clamp((0.52 - mouseY) * 1.7, -1, 1);
      const input = {
        bank,
        pitch,
        throttleDelta: (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0),
        scoop: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        dropPressed: dropQueued,
      };
      dropQueued = false;
      return input;
    },
  };
}
