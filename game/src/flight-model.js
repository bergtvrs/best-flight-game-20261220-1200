// BARA PADAM — flight, water, fire and autopilot simulation.
// Pure state + step functions: the renderer only reads, input only asks.

import { WORLD, LAKES, FIRE_LINES, THERMALS, AIRFIELD, WIND_PHASES, REFITS, FEATS } from './world-data.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function createState() {
  return {
    mode: 'briefing',           // briefing | flying | map | win | lose
    paused: false,
    demo: false,                // deterministic autopilot
    shot: null,                 // scoop | drop | map | win (frozen showcase)
    time: 0,
    plane: {
      x: AIRFIELD.x, y: AIRFIELD.y + 260, heading: 0, altitude: 190,
      speed: 78, bank: 0, pitch: 0, throttle: 0.62,
    },
    fuel: 100, tank: 0, heat: 0,
    fires: FIRE_LINES.map((f) => ({
      ...f, hp: f.intensity * 2.4, maxHp: f.intensity * 2.4, out: false, steam: 0,
    })),
    dropsUsed: 0, preciseDrops: 0, scoopedTotal: 0, lakesScooped: new Set(),
    hectaresSaved: 0, hectaresLost: 0, landings: 0,
    maxHeat: 0, maxSpeed: 0, maxAltitude: 0, minAltitude: 999,
    spreadTimer: 0, message: '', messageTimer: 0,
    plumes: [], spray: [], smoke: [], events: [],
    refits: REFITS.map(() => false),
    feats: FEATS.map(() => false),
    scooping: false, inThermal: false, landed: false, loseReason: '',
  };
}

export const extinguished = (s) => s.fires.filter((f) => f.out).length;
export const wind = (s) => WIND_PHASES[Math.min(WIND_PHASES.length - 1, Math.floor(extinguished(s) / 2))];
export const headingDeg = (s) => ((Math.round(s.plane.heading * 180 / Math.PI) % 360) + 360) % 360;

function say(s, text) { s.message = text; s.messageTimer = 4; }
function event(s, name) { s.events.push(name); }

function unlocks(s) {
  const out = extinguished(s);
  const cond = [
    s.scoopedTotal > 0, s.dropsUsed > 0, out >= 1, s.maxHeat > 40, out >= 2,
    s.maxSpeed > 110, s.dropsUsed >= 3, s.mode === 'map' || s.mapOpened,
    s.rodeThermal, s.dropsUsed >= 5, out >= 3, s.scoopedTotal >= 300,
    out >= 4, s.dropsUsed >= 8, s.landings >= 1, out >= 5, s.maxHeat > 70, out >= 6,
  ];
  cond.forEach((ok, i) => { if (ok && !s.refits[i]) { s.refits[i] = true; say(s, `REFIT UNLOCKED: ${REFITS[i][0]} — ${REFITS[i][1]}`); } });
  const featCond = [
    s.dropsUsed >= 1, s.tank >= 99, s.preciseDrops >= 1, s.preciseDrops >= 3,
    out >= 1, out >= 3, out >= 5, out >= 7,
    s.rodeThermal, s.maxHeat >= 70, s.minAltitude < 60, s.maxAltitude > 320,
    s.maxSpeed > 115, s.scoopedTotal >= 500, s.dropsUsed >= 10, s.dropsUsed >= 20,
    s.mode === 'win' && s.fuel > 25, s.mode === 'win' && s.maxHeat < 50,
    s.hectaresSaved >= 1500, s.hectaresSaved >= 2500, s.landings >= 1,
    s.lakesScooped.size >= 5, s.hitInWind, s.mode === 'win',
  ];
  featCond.forEach((ok, i) => { if (ok && !s.feats[i]) { s.feats[i] = true; say(s, `FEAT EARNED: ${FEATS[i][0]}`); } });
}

// Multipliers granted by unlocked refits.
const mods = (s) => ({
  scoop: (s.refits[0] ? 1.25 : 1) * (s.refits[13] ? 1.25 : 1),
  power: (s.refits[1] ? 1.2 : 1) * (s.refits[15] ? 1.2 : 1),
  radius: s.refits[2] ? 1.15 : 1,
  heatIn: (s.refits[3] ? 0.7 : 1) * (s.refits[10] ? 0.8 : 1),
  fuelBurn: s.refits[4] ? 0.85 : 1,
  topSpeed: s.refits[5] ? 1.12 : 1,
  scoopCeiling: s.refits[11] ? 110 : 90,
  drift: s.refits[12] ? 0.5 : 1,
  cool: s.refits[16] ? 2 : 1,
  score: s.refits[17] ? 1.1 : 1,
});

export function nearestLake(s) {
  let best = null;
  for (const lake of LAKES) {
    const d = dist(s.plane.x, s.plane.y, lake.x, lake.y) - lake.r;
    if (!best || d < best.d) best = { lake, d };
  }
  return best;
}

export function lakeBelow(s) {
  return LAKES.find((l) => dist(s.plane.x, s.plane.y, l.x, l.y) < l.r) || null;
}

// Distance from a point to a fire line segment.
export function fireDistance(fire, x, y) {
  const dx = Math.cos(fire.angle), dy = Math.sin(fire.angle);
  const t = clamp((x - fire.x) * dx + (y - fire.y) * dy, -fire.length / 2, fire.length / 2);
  return dist(x, y, fire.x + dx * t, fire.y + dy * t);
}

export function startDrop(s) {
  if (s.mode !== 'flying' || s.tank < 15 || s.dropsUsed >= WORLD.maxDrops) return false;
  const p = s.plane, w = wind(s), m = mods(s);
  const amount = s.tank;
  s.tank = 0;
  s.dropsUsed += 1;
  // The plume leaves ahead of the aircraft and drifts with the phase wind.
  const fallTime = clamp(p.altitude / 130, 0.7, 2.2);
  s.plumes.push({
    x: p.x + Math.sin(p.heading) * 40, y: p.y - Math.cos(p.heading) * 40,
    vx: Math.sin(p.heading) * p.speed * 0.55 + w.x * m.drift,
    vy: -Math.cos(p.heading) * p.speed * 0.55 + w.y * m.drift,
    age: 0, fallTime, amount, landed: false,
  });
  event(s, 'drop');
  say(s, `DROP ${s.dropsUsed}/${WORLD.maxDrops} — ${Math.round(amount)}% tank away, wind ${w.label.toLowerCase()}`);
  return true;
}

function landPlume(s, plume) {
  const m = mods(s);
  const radius = (120 + plume.amount * 1.1) * m.radius;
  let bestHit = 0, hitFire = null;
  for (const fire of s.fires) {
    if (fire.out) continue;
    const d = fireDistance(fire, plume.x, plume.y);
    if (d < radius + 70) {
      const falloff = clamp(1 - d / (radius + 70), 0.15, 1);
      const damage = (plume.amount / 100) * 3.7 * m.power * falloff;
      const before = fire.hp;
      fire.hp = Math.max(0, fire.hp - damage);
      fire.steam = 1;
      const totalHectares = s.fires.reduce((sum, f) => sum + f.hectares, 0);
      s.hectaresSaved = Math.min(totalHectares,
        s.hectaresSaved + Math.round((before - fire.hp) / fire.maxHp * fire.hectares * m.score));
      if (damage > bestHit) { bestHit = damage; hitFire = fire; }
      if (fire.hp <= 0 && !fire.out) {
        fire.out = true;
        say(s, `${fire.name.toUpperCase()} EXTINGUISHED — ${extinguished(s)}/7 lines out, ${fire.hectares} ha saved`);
        event(s, 'extinguish');
      }
    }
  }
  if (hitFire && fireDistance(hitFire, plume.x, plume.y) < 90) {
    s.preciseDrops += 1;
    if (Math.abs(wind(s).x) >= 20) s.hitInWind = true;
    say(s, `PRECISION DROP on ${hitFire.name} (+${Math.round(bestHit * 100)} soak)`);
  } else if (!hitFire) {
    say(s, 'Drop missed the fire line — mind the wind drift');
  }
  for (let i = 0; i < 26; i++) {
    s.spray.push({ x: plume.x + (Math.random() - 0.5) * radius, y: plume.y + (Math.random() - 0.5) * radius * 0.6, age: 0, life: 1.4, kind: 'steam' });
  }
  if (extinguished(s) >= 7) {
    s.mode = 'win';
    event(s, 'win');
  }
}

export function step(s, input, dt) {
  if (s.mode !== 'flying' || s.paused) return;
  s.time += dt;
  const p = s.plane, m = mods(s);
  if (s.messageTimer > 0) s.messageTimer -= dt;

  // --- flight controls: pitch, bank, throttle (keyboard or mouse) ---
  p.bank += (clamp(input.bank, -1, 1) - p.bank) * Math.min(1, dt * 3.2);
  p.pitch += (clamp(input.pitch, -1, 1) - p.pitch) * Math.min(1, dt * 3.2);
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0.15, 1);
  p.heading += p.bank * dt * 0.85;
  const drag = s.scooping ? 16 : 0;
  const targetSpeed = (42 + p.throttle * 82) * m.topSpeed - drag - p.pitch * 14;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.9);
  p.altitude += (p.pitch * 58 - 4) * dt;

  // --- heat columns: lift plus turbulence ---
  s.inThermal = false;
  for (const t of THERMALS) {
    if (dist(p.x, p.y, t.x, t.y) < t.r) {
      s.inThermal = true;
      s.rodeThermal = true;
      p.altitude += t.lift * dt;
      p.bank += Math.sin(s.time * 7 + t.x) * dt * 0.55; // turbulence shove
    }
  }
  p.altitude = clamp(p.altitude, 28, 430);
  p.x = clamp(p.x + Math.sin(p.heading) * p.speed * dt, 60, WORLD.width - 60);
  p.y = clamp(p.y - Math.cos(p.heading) * p.speed * dt, 60, WORLD.height - 60);

  s.maxSpeed = Math.max(s.maxSpeed, p.speed);
  s.maxAltitude = Math.max(s.maxAltitude, p.altitude);
  s.minAltitude = Math.min(s.minAltitude, p.altitude);

  // --- fuel and hull heat ---
  s.fuel -= dt * (0.32 + p.throttle * 0.38) * m.fuelBurn;
  let heatRate = -4.2 * m.cool;
  for (const fire of s.fires) {
    if (fire.out) continue;
    const d = fireDistance(fire, p.x, p.y);
    if (d < 270) heatRate += (1 - d / 270) * fire.intensity * (p.altitude < 160 ? 3.4 : 1.3) * m.heatIn;
  }
  s.heat = clamp(s.heat + heatRate * dt, 0, 100);
  s.maxHeat = Math.max(s.maxHeat, s.heat);
  if (s.heat > 78 && Math.floor(s.time * 2) !== Math.floor((s.time - dt) * 2)) event(s, 'alarm');

  // --- scoop-lock: low over a lake with Shift held fills the tank ---
  const lake = lakeBelow(s);
  s.scooping = Boolean(input.scoop && lake && p.altitude < m.scoopCeiling && s.tank < 100);
  if (s.scooping) {
    const gain = Math.min(100 - s.tank, dt * 34 * m.scoop);
    s.tank += gain;
    s.scoopedTotal += gain;
    s.lakesScooped.add(lake.name);
    if (Math.floor(s.time * 3) !== Math.floor((s.time - dt) * 3)) event(s, 'scoop');
    say(s, `SCOOP-LOCK on ${lake.name} — tank ${Math.round(s.tank)}%`);
    for (let i = 0; i < 3; i++) {
      s.spray.push({ x: p.x + (Math.random() - 0.5) * 60, y: p.y + (Math.random() - 0.5) * 40, age: 0, life: 0.9, kind: 'spray' });
    }
  }

  if (input.dropPressed) startDrop(s);

  // --- plumes fall, drift and soak ---
  for (const plume of s.plumes) {
    plume.age += dt;
    plume.x += plume.vx * dt;
    plume.y += plume.vy * dt;
    if (!plume.landed && plume.age >= plume.fallTime) { plume.landed = true; landPlume(s, plume); }
  }
  s.plumes = s.plumes.filter((pl) => pl.age < pl.fallTime + 1.6);
  for (const sp of s.spray) sp.age += dt;
  s.spray = s.spray.filter((sp) => sp.age < sp.life);
  for (const fire of s.fires) fire.steam = Math.max(0, fire.steam - dt * 0.25);

  // --- fire spread tick: lines regrow and eat hectares ---
  s.spreadTimer += dt;
  if (s.spreadTimer >= 9) {
    s.spreadTimer = 0;
    for (const fire of s.fires) {
      if (fire.out) continue;
      fire.hp = Math.min(fire.maxHp * 1.15, fire.hp + 0.16 * fire.intensity);
      fire.length = Math.min(430, fire.length + 4);
      s.hectaresLost += fire.intensity * 3;
    }
    say(s, `Fire lines spread — wind now ${wind(s).label.toLowerCase()}`);
  }

  // --- landing strip: low and slow over the runway refuels and repairs ---
  const overStrip = Math.abs(p.x - AIRFIELD.x) < 70 && Math.abs(p.y - AIRFIELD.y) < AIRFIELD.length / 2;
  if (overStrip && p.altitude < 52 && p.speed < 86 && !s.landed) {
    s.landed = true;
    s.landings += 1;
    s.fuel = Math.min(100, s.fuel + 72 + (s.refits[14] ? 18 : 0));
    s.heat = Math.max(0, s.heat - 65);
    say(s, 'LANDED — refuelled and hull repaired. Climb away to continue.');
    event(s, 'land');
  }
  if (!overStrip || p.altitude > 90) s.landed = false;

  unlocks(s);

  if (s.heat >= 100) { s.mode = 'lose'; s.loseReason = 'Hull heat maxed out over the fire line.'; event(s, 'lose'); }
  else if (s.fuel <= 0) { s.mode = 'lose'; s.loseReason = 'Fuel exhausted before the last line went out.'; event(s, 'lose'); }
  else if (s.dropsUsed >= WORLD.maxDrops && s.tank < 15 && extinguished(s) < 7) {
    s.mode = 'lose'; s.loseReason = 'All 48 water drops are spent.'; event(s, 'lose');
  }
}

// Deterministic autopilot: lake -> scoop -> fire -> drop, strip when dry.
// It flies the same physics as the player, so a demo run proves the win.
export function autopilotInput(s) {
  const p = s.plane;
  const input = { pitch: 0, bank: 0, throttleDelta: 0, scoop: false, dropPressed: false };
  let target, targetAlt = 170;

  const burning = s.fires.filter((f) => !f.out);
  if (s.heat > 58) {
    // climb into cool air over the nearest lake before the next run
    target = nearestLake(s).lake; targetAlt = 275;
  } else if (s.fuel < 22 && s.tank < 40) {
    target = { x: AIRFIELD.x, y: AIRFIELD.y + 120 }; targetAlt = 46;
  } else if (s.tank < 88) {
    target = nearestLake(s).lake; targetAlt = 64;
  } else if (burning.length) {
    target = burning.reduce((a, b) =>
      dist(p.x, p.y, a.x, a.y) < dist(p.x, p.y, b.x, b.y) ? a : b);
    targetAlt = 150;
  } else {
    target = AIRFIELD; targetAlt = 180;
  }

  const desired = Math.atan2(target.x - p.x, -(target.y - p.y));
  let diff = desired - p.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  input.bank = clamp(diff * 1.5, -1, 1);
  input.pitch = clamp((targetAlt - p.altitude) / 70, -1, 1);
  input.throttleDelta = p.speed < 76 ? 1 : p.speed > 96 ? -1 : 0;

  const lake = lakeBelow(s);
  if (lake && s.tank < 98 && p.altitude < 92) input.scoop = true;

  if (s.tank >= 80 && burning.length) {
    // Release when the wind-drifted landing point sits on a fire line.
    const w = wind(s);
    const fall = clamp(p.altitude / 130, 0.7, 2.2);
    const lx = p.x + Math.sin(p.heading) * (40 + p.speed * 0.55 * fall) + w.x * fall;
    const ly = p.y - Math.cos(p.heading) * (40 + p.speed * 0.55 * fall) + w.y * fall;
    if (burning.some((f) => fireDistance(f, lx, ly) < 95)) input.dropPressed = true;
  }
  return input;
}

// Frozen, rich showcase states for the four screenshots.
export function applyShotScene(s, shot) {
  s.shot = shot;
  s.mode = 'flying';
  const p = s.plane;
  const setProgress = (outCount, drops, precise, hectares) => {
    s.fires.forEach((f, i) => {
      if (i < outCount) { f.out = true; f.hp = 0; f.steam = 0.8; }
    });
    s.dropsUsed = drops; s.preciseDrops = precise; s.hectaresSaved = hectares;
    s.scoopedTotal = drops * 92; s.maxHeat = 64; s.maxSpeed = 118;
    s.maxAltitude = 340; s.minAltitude = 44; s.rodeThermal = true; s.landings = 1;
    LAKES.slice(0, 5).forEach((l) => s.lakesScooped.add(l.name));
    s.refits = s.refits.map((_, i) => i < 11);
    s.feats = s.feats.map((_, i) => i < 13);
  };

  if (shot === 'scoop') {
    const lake = LAKES[4]; // Telaga Senja
    Object.assign(p, { x: lake.x, y: lake.y + 150, heading: 0, altitude: 58, speed: 72, bank: -0.18, pitch: 0.05, throttle: 0.58 });
    s.tank = 68; s.fuel = 82; s.heat = 24; s.scooping = true;
    setProgress(2, 9, 4, 1180);
    s.message = 'SCOOP-LOCK on Telaga Senja — tank 68% and climbing';
    for (let i = 0; i < 42; i++) {
      s.spray.push({ x: p.x + (i % 7 - 3) * 16, y: p.y + 20 + Math.floor(i / 7) * 13, age: (i % 5) * 0.08, life: 1, kind: 'spray' });
    }
  } else if (shot === 'drop') {
    const fire = s.fires[1]; // Crown Fire, intensity 5 — still burning
    Object.assign(p, { x: fire.x + 150, y: fire.y + 330, heading: -0.2, altitude: 168, speed: 92, bank: 0.22, pitch: -0.08, throttle: 0.74 });
    s.tank = 0; s.fuel = 66; s.heat = 57;
    setProgress(3, 17, 8, 1960);
    fire.out = false; // the plume is falling on the biggest line right now
    fire.hp = fire.maxHp * 0.45; fire.steam = 0.9;
    s.plumes.push({ x: fire.x - 12, y: fire.y + 96, vx: 14, vy: -52, age: 0.85, fallTime: 1.5, amount: 100, landed: false });
    s.message = 'DROP 17/48 — 100% plume over Crown Fire (intensity 5)';
    for (let i = 0; i < 34; i++) {
      s.spray.push({ x: fire.x + (i % 9 - 4) * 34, y: fire.y + (Math.floor(i / 9) - 1) * 22, age: (i % 4) * 0.1, life: 1.4, kind: 'steam' });
    }
  } else if (shot === 'map') {
    Object.assign(p, { x: 1040, y: 860, heading: -0.4, altitude: 220, speed: 88, bank: 0.3, pitch: 0.1, throttle: 0.7 });
    s.tank = 84; s.fuel = 58; s.heat = 41;
    setProgress(4, 23, 11, 2640);
    s.mode = 'map'; s.mapOpened = true;
    s.message = 'Tactical map — 9 lakes, 7 fire lines, 6 heat columns';
  } else if (shot === 'win') {
    const fire = s.fires[6]; // Ember Gate, the last line
    Object.assign(p, { x: fire.x - 60, y: fire.y + 360, heading: 0.1, altitude: 205, speed: 84, bank: -0.25, pitch: 0.16, throttle: 0.66 });
    s.tank = 22; s.fuel = 37; s.heat = 48;
    setProgress(6, 31, 17, 3180);
    fire.out = true; fire.hp = 0; fire.steam = 1;
    s.mode = 'win';
    s.refits = s.refits.map((_, i) => i < 16);
    s.feats = s.feats.map((_, i) => i < 21);
    s.message = 'Ember Gate is out — all 7 fire lines extinguished';
    for (let i = 0; i < 40; i++) {
      s.spray.push({ x: fire.x + (i % 10 - 5) * 30, y: fire.y + (Math.floor(i / 10) - 1) * 20, age: (i % 5) * 0.09, life: 1.6, kind: 'steam' });
    }
  }
  return s;
}
