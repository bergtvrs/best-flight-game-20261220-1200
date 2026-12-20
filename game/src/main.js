// BARA PADAM — entry point: game loop, state transitions, shot scenes.
// Scoop 9 lakes, drown 7 fire lines: 48 water drops, 6 heat columns,
// 18 refits, 24 feats in a pine-ridge water bomber.

import { createState, step, autopilotInput, applyShotScene } from './flight-model.js';
import { drawScene } from './terrain-renderer.js';
import { drawHud } from './hud-renderer.js';
import { drawBriefing, drawMapScreen, drawResult } from './screens.js';
import { createInput } from './input.js';
import { SoundEngine } from './sound.js';

const W = 1280, H = 800;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundEngine();

let state = createState();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot && ['scoop', 'drop', 'map', 'win'].includes(shot)) {
  applyShotScene(state, shot);
} else if (params.get('demo') === '1') {
  state.mode = 'flying';
  state.demo = true;
}

function restart(flyNow = true) {
  const demo = state.demo;
  state = createState();
  state.demo = demo;
  if (flyNow) state.mode = 'flying';
}

const input = createInput(canvas, (action) => {
  sound.ensure();
  if (state.shot) return;
  if (action === 'start') {
    if (state.mode === 'briefing') state.mode = 'flying';
    else if (state.mode === 'win' || state.mode === 'lose') restart(true);
  } else if (action === 'click') {
    if (state.mode === 'briefing') state.mode = 'flying';
    else if (state.mode === 'win' || state.mode === 'lose') restart(true);
    else if (state.mode === 'flying') input.queueDrop();
  } else if (action === 'pause') {
    if (state.mode === 'flying') state.paused = !state.paused;
  } else if (action === 'restart') {
    restart(true);
  } else if (action === 'map') {
    if (state.mode === 'flying') { state.mode = 'map'; state.mapOpened = true; }
    else if (state.mode === 'map') state.mode = 'flying';
  } else if (action === 'autopilot') {
    state.demo = !state.demo;
    if (state.mode === 'briefing') state.mode = 'flying';
  }
});
window.addEventListener('keydown', () => sound.ensure(), { once: true });

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state.shot) {
    state.time += dt; // showcase scenes stay frozen but alive (props, spray)
  } else if (state.mode === 'flying' && !state.paused) {
    step(state, state.demo ? autopilotInput(state) : input.poll(), dt);
  } else {
    input.poll(); // drain queued drops outside flight
    state.time += dt;
  }

  for (const event of state.events.splice(0)) sound.play(event);
  sound.update(state);

  // letterbox the fixed 1280x800 stage into the window
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101a14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

  drawScene(ctx, state, W, H, state.time);
  if (state.mode === 'briefing') {
    drawBriefing(ctx, state, W, H);
  } else if (state.mode === 'map') {
    drawMapScreen(ctx, state, W, H);
  } else {
    drawHud(ctx, state, W, H);
    if (state.mode === 'win' || state.mode === 'lose') drawResult(ctx, state, W, H);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
