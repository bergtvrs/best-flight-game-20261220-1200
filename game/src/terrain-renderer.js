// BARA PADAM — pseudo-3D chase-view renderer, drawn from scratch on Canvas 2D.
// World points are rotated into the aircraft frame and projected by depth.

import { LAKES, THERMALS, AIRFIELD, TOWER } from './world-data.js';
import { fireDistance } from './flight-model.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const hash = (a, b) => {
  let n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export function makeProjector(state, w, h) {
  const p = state.plane;
  const dirX = Math.sin(p.heading), dirY = -Math.cos(p.heading);
  const rightX = Math.cos(p.heading), rightY = Math.sin(p.heading);
  const horizon = h * 0.365 - p.pitch * 46 + p.bank * 10;
  return {
    horizon,
    project(x, y, height = 0) {
      const dx = x - p.x, dy = y - p.y;
      const fwd = dx * dirX + dy * dirY;
      const side = dx * rightX + dy * rightY;
      if (fwd < -220) return null;
      const depth = fwd + 310;
      const scale = 440 / depth;
      return {
        x: w / 2 + side * scale,
        y: horizon + (p.altitude + 135 - height) * 255 / depth,
        scale, fwd, side,
      };
    },
  };
}

function ridge(ctx, w, baseY, amp, color, offset, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, baseY + amp + 90);
  for (let x = -20; x <= w + 20; x += 28) {
    const n = Math.sin((x + offset) * 0.011 + seed) * 0.55
      + Math.sin((x + offset) * 0.027 + seed * 2.7) * 0.3
      + Math.sin((x + offset) * 0.061 + seed * 5.1) * 0.15;
    ctx.lineTo(x, baseY + n * amp);
  }
  ctx.lineTo(w + 20, baseY + amp + 90);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, size, tone) {
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - size * 0.045, y - size * 0.22, size * 0.09, size * 0.24);
  const greens = ['#173d24', '#1d4d2c', '#256036', '#2c6e3e'];
  for (let i = 0; i < 3; i++) {
    const tierW = size * (0.62 - i * 0.16);
    const tierY = y - size * (0.18 + i * 0.27);
    ctx.fillStyle = greens[(tone + i) % greens.length];
    ctx.beginPath();
    ctx.moveTo(x - tierW / 2, tierY);
    ctx.lineTo(x + tierW / 2, tierY);
    ctx.lineTo(x, tierY - size * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLake(ctx, lake, pr) {
  const c = pr.project(lake.x, lake.y);
  if (!c || c.x < -260 || c.x > 1540) return;
  const rx = lake.r * c.scale, ry = Math.max(7, rx * 0.30);
  ctx.fillStyle = '#c9b183'; // sandy shore
  ctx.beginPath(); ctx.ellipse(c.x, c.y, rx * 1.06, ry * 1.22, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createRadialGradient(c.x - rx * 0.3, c.y - ry * 0.4, 4, c.x, c.y, rx);
  grad.addColorStop(0, '#7fe3ff');
  grad.addColorStop(0.55, '#25a8e0');
  grad.addColorStop(1, '#0d6fb8');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = Math.max(1, 2.4 * c.scale);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(c.x + i * rx * 0.34, c.y + i * ry * 0.22, rx * 0.20, ry * 0.20, 0, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  if (c.scale > 0.42) {
    ctx.font = `700 ${clamp(17 * c.scale, 11, 19)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4,38,64,0.88)';
    ctx.fillText(`💧 ${lake.name}`, c.x, c.y - ry - 7);
  }
}

function drawFire(ctx, fire, pr, time) {
  const dx = Math.cos(fire.angle), dy = Math.sin(fire.angle);
  const a = pr.project(fire.x - dx * fire.length / 2, fire.y - dy * fire.length / 2);
  const b = pr.project(fire.x + dx * fire.length / 2, fire.y + dy * fire.length / 2);
  const c = pr.project(fire.x, fire.y);
  if (!a || !b || !c || c.x < -420 || c.x > 1700) return;
  const s = c.scale;

  if (fire.out) {
    ctx.strokeStyle = 'rgba(70,70,70,0.85)';
    ctx.lineWidth = Math.max(3, 13 * s);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    // steam columns over the drowned line
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const rise = ((time * 22 + i * 17) % 52) * s;
      ctx.fillStyle = `rgba(240,248,255,${0.5 - rise / (130 * s)})`;
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(time + i) * 8 * s, y - 18 * s - rise, (20 + rise * 0.35) * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s > 0.4) label(ctx, `✓ ${fire.name} OUT`, c.x, Math.min(a.y, b.y) - 34 * s, '#dff5e2', 'rgba(18,64,32,0.88)', clamp(17 * s, 11, 19));
    return;
  }

  // scorched earth, glowing core, then individual flame tongues
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(38,20,10,0.92)';
  ctx.lineWidth = Math.max(5, 30 * s);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  const glow = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  glow.addColorStop(0, '#ff5a00'); glow.addColorStop(0.5, '#ffb300'); glow.addColorStop(1, '#ff3d00');
  ctx.strokeStyle = glow;
  ctx.lineWidth = Math.max(3, 15 * s);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

  const tongues = Math.round(9 + fire.intensity * 3);
  for (let i = 0; i < tongues; i++) {
    const t = tongues === 1 ? 0.5 : i / (tongues - 1);
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const flick = 0.75 + hash(i, Math.floor(time * 6)) * 0.55;
    const fh = (30 + fire.intensity * 11) * s * flick;
    const fw = Math.max(3, 13 * s);
    const flame = ctx.createLinearGradient(x, y, x, y - fh);
    flame.addColorStop(0, '#ff6d00'); flame.addColorStop(0.6, '#ffb300'); flame.addColorStop(1, '#fff3b0');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(x - fw / 2, y);
    ctx.quadraticCurveTo(x - fw * 0.25, y - fh * 0.55, x + Math.sin(time * 5 + i * 1.7) * 5 * s, y - fh);
    ctx.quadraticCurveTo(x + fw * 0.3, y - fh * 0.5, x + fw / 2, y);
    ctx.closePath(); ctx.fill();
    // smoke
    const rise = ((time * 30 + i * 23) % 95) * s;
    ctx.fillStyle = `rgba(52,46,44,${Math.max(0, 0.42 - rise / (230 * s))})`;
    ctx.beginPath();
    ctx.ellipse(x + rise * 0.35, y - fh - rise, (13 + rise * 0.3) * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s > 0.36) {
    label(ctx, `🔥 ${fire.name}  ${'●'.repeat(fire.intensity)}${'○'.repeat(5 - fire.intensity)}`,
      c.x, Math.min(a.y, b.y) - (52 + fire.intensity * 8) * s, '#ffe9c9', 'rgba(92,26,0,0.88)', clamp(17 * s, 11, 19));
    // remaining strength bar
    const bw = 118 * s, bx = c.x - bw / 2, by = Math.min(a.y, b.y) - (40 + fire.intensity * 8) * s;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx, by, bw, 7);
    ctx.fillStyle = '#ff8a00'; ctx.fillRect(bx, by, bw * clamp(fire.hp / fire.maxHp, 0, 1), 7);
  }
}

function label(ctx, text, x, y, fg, bg, size) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size - 5, w, size + 13, 7); ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 3);
}

function drawThermal(ctx, thermal, pr, time) {
  const c = pr.project(thermal.x, thermal.y);
  if (!c || c.x < -240 || c.x > 1520) return;
  const s = c.scale;
  ctx.strokeStyle = 'rgba(160,240,255,0.55)';
  ctx.lineWidth = Math.max(1.5, 3.4 * s);
  for (let ring = 0; ring < 4; ring++) {
    const liftPhase = (time * 0.55 + ring * 0.25) % 1;
    const y = c.y - liftPhase * 165 * s;
    const rx = thermal.r * s * (0.34 + liftPhase * 0.3);
    ctx.globalAlpha = 0.75 - liftPhase * 0.5;
    ctx.beginPath(); ctx.ellipse(c.x, y, rx, rx * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (s > 0.45) label(ctx, `↑ ${thermal.name}`, c.x, c.y - 178 * s, '#dff9ff', 'rgba(8,74,96,0.8)', clamp(15 * s, 10, 16));
}

function drawAirfield(ctx, pr, time) {
  const hw = AIRFIELD.width / 2, hl = AIRFIELD.length / 2;
  const corners = [
    pr.project(AIRFIELD.x - hw, AIRFIELD.y - hl), pr.project(AIRFIELD.x + hw, AIRFIELD.y - hl),
    pr.project(AIRFIELD.x + hw, AIRFIELD.y + hl), pr.project(AIRFIELD.x - hw, AIRFIELD.y + hl),
  ];
  if (corners.every(Boolean)) {
    ctx.fillStyle = '#3c4148';
    ctx.beginPath();
    corners.forEach((c, i) => i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#ffd54f'; ctx.setLineDash([12, 10]); ctx.lineWidth = 3;
    const top = pr.project(AIRFIELD.x, AIRFIELD.y - hl);
    const bot = pr.project(AIRFIELD.x, AIRFIELD.y + hl);
    if (top && bot) { ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke(); }
    ctx.setLineDash([]);
    const c = pr.project(AIRFIELD.x, AIRFIELD.y);
    if (c && c.scale > 0.4) label(ctx, '⛽ REFUEL STRIP', c.x, c.y - 26 * c.scale, '#fff8e1', 'rgba(60,44,0,0.88)', clamp(16 * c.scale, 11, 18));
  }
  const t = pr.project(TOWER.x, TOWER.y);
  if (t && t.x > -80 && t.x < 1360) {
    const s = t.scale, th = 118 * s;
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(t.x - 9 * s, t.y - th, 18 * s, th);
    ctx.fillStyle = '#37474f'; ctx.fillRect(t.x - 24 * s, t.y - th - 26 * s, 48 * s, 28 * s);
    ctx.fillStyle = '#b3e5fc'; ctx.fillRect(t.x - 19 * s, t.y - th - 21 * s, 38 * s, 15 * s);
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.moveTo(t.x - 30 * s, t.y - th - 26 * s); ctx.lineTo(t.x + 30 * s, t.y - th - 26 * s); ctx.lineTo(t.x, t.y - th - 48 * s);
    ctx.closePath(); ctx.fill();
    if (Math.floor(time * 1.6) % 2 === 0) {
      ctx.fillStyle = '#ff5252';
      ctx.beginPath(); ctx.arc(t.x, t.y - th - 52 * s, Math.max(2, 5 * s), 0, Math.PI * 2); ctx.fill();
    }
    if (s > 0.45) label(ctx, 'WATCHTOWER', t.x, t.y - th - 58 * s, '#eceff1', 'rgba(38,50,56,0.85)', clamp(14 * s, 10, 15));
  }
}

function drawPlumes(ctx, state, pr) {
  for (const plume of state.plumes) {
    const ground = pr.project(plume.x, plume.y);
    if (!ground) continue;
    const fall = clamp(plume.age / plume.fallTime, 0, 1);
    const topY = ground.y - (1 - fall) * 240 - 30;
    const spread = (26 + fall * 120) * ground.scale + 12;
    const grad = ctx.createLinearGradient(0, topY, 0, ground.y);
    grad.addColorStop(0, 'rgba(180,235,255,0.12)');
    grad.addColorStop(1, 'rgba(64,180,255,0.72)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ground.x - 16, topY);
    ctx.lineTo(ground.x + 16, topY);
    ctx.lineTo(ground.x + spread, ground.y);
    ctx.lineTo(ground.x - spread, ground.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220,248,255,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 17; i++) {
      const t = i / 16;
      const xTop = ground.x + (t - 0.5) * 30;
      const xBot = ground.x + (t - 0.5) * spread * 2;
      const dropPhase = ((state.time * 1.7 + i * 0.13) % 1);
      const y1 = topY + (ground.y - topY) * dropPhase;
      ctx.beginPath(); ctx.moveTo(xTop + (xBot - xTop) * dropPhase, y1); ctx.lineTo(xTop + (xBot - xTop) * (dropPhase + 0.12), y1 + 26); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(235,250,255,0.8)';
    ctx.beginPath(); ctx.ellipse(ground.x, ground.y, spread, spread * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const sp of state.spray) {
    const c = pr.project(sp.x, sp.y, 12);
    if (!c) continue;
    const a = clamp(1 - sp.age / sp.life, 0, 1);
    ctx.fillStyle = sp.kind === 'steam' ? `rgba(245,250,255,${a * 0.75})` : `rgba(190,240,255,${a * 0.9})`;
    const r = Math.max(3, (sp.kind === 'steam' ? 30 : 17) * c.scale * (0.6 + sp.age));
    ctx.beginPath(); ctx.ellipse(c.x, c.y - sp.age * 26 * c.scale, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlane(ctx, state, w, h, time) {
  const p = state.plane;
  const cx = w / 2 + p.bank * 26;
  const cy = h * 0.735 + p.pitch * -18 + Math.sin(time * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.38);
  const s = 1.12;
  ctx.scale(s, s);

  // shadow hint on the ground far below the frame centre
  ctx.fillStyle = 'rgba(10,30,16,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 118, 240, 26, 0, 0, Math.PI * 2); ctx.fill();

  // main wing (high wing, slight dihedral)
  const wing = ctx.createLinearGradient(-290, 0, 290, 0);
  wing.addColorStop(0, '#c62828'); wing.addColorStop(0.5, '#f5f0e6'); wing.addColorStop(1, '#c62828');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-292, -34); ctx.lineTo(-58, -58); ctx.lineTo(58, -58); ctx.lineTo(292, -34);
  ctx.lineTo(282, -6); ctx.lineTo(58, -22); ctx.lineTo(-58, -22); ctx.lineTo(-282, -6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,20,20,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  // wing floats
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#37474f';
    ctx.beginPath(); ctx.ellipse(side * 248, 16, 13, 30, side * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 240, -16); ctx.lineTo(side * 248, 2); ctx.stroke();
  }

  // engines + blurred propellers
  for (const side of [-1, 1]) {
    const ex = side * 128;
    ctx.fillStyle = '#455a64';
    ctx.beginPath(); ctx.ellipse(ex, -34, 30, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(30,34,38,0.30)';
    ctx.beginPath(); ctx.ellipse(ex, -34, 17, 64, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,24,28,0.5)'; ctx.lineWidth = 3;
    for (let blade = 0; blade < 3; blade++) {
      const ang = time * 34 + blade * Math.PI * 2 / 3 + side;
      ctx.beginPath();
      ctx.moveTo(ex, -34);
      ctx.lineTo(ex + Math.cos(ang) * 15, -34 + Math.sin(ang) * 60);
      ctx.stroke();
    }
    ctx.fillStyle = '#eceff1';
    ctx.beginPath(); ctx.arc(ex, -34, 7, 0, Math.PI * 2); ctx.fill();
  }

  // fuselage: boat hull water bomber seen from behind-above
  const body = ctx.createLinearGradient(-62, 0, 62, 0);
  body.addColorStop(0, '#b0bec5'); body.addColorStop(0.28, '#ffffff');
  body.addColorStop(0.55, '#ffe082'); body.addColorStop(1, '#90a4ae');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);                       // nose
  ctx.quadraticCurveTo(52, -104, 60, -46);
  ctx.quadraticCurveTo(64, 22, 40, 74);
  ctx.quadraticCurveTo(24, 104, 0, 108);
  ctx.quadraticCurveTo(-24, 104, -40, 74);
  ctx.quadraticCurveTo(-64, 22, -60, -46);
  ctx.quadraticCurveTo(-52, -104, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,20,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // red cheatline + water tank doors
  ctx.fillStyle = '#c62828';
  ctx.fillRect(-58, -6, 116, 13);
  ctx.fillStyle = '#1565c0';
  ctx.beginPath(); ctx.roundRect(-34, 22, 68, 34, 8); ctx.fill();
  ctx.fillStyle = '#e3f2fd';
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`💧 ${Math.round(state.tank)}%`, 0, 45);
  // cockpit glass
  const glass = ctx.createLinearGradient(0, -112, 0, -66);
  glass.addColorStop(0, '#b3e5fc'); glass.addColorStop(1, '#0277bd');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-34, -68); ctx.quadraticCurveTo(0, -116, 34, -68);
  ctx.quadraticCurveTo(0, -54, -34, -68);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(0, -62); ctx.stroke();
  // tail fin + tailplane
  ctx.fillStyle = '#c62828';
  ctx.beginPath();
  ctx.moveTo(-9, 62); ctx.lineTo(9, 62); ctx.lineTo(13, 118); ctx.lineTo(-13, 118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f5f0e6';
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText('BP', 0, 102);
  ctx.fillStyle = '#c62828';
  ctx.beginPath();
  ctx.moveTo(-104, 92); ctx.lineTo(104, 92); ctx.lineTo(92, 112); ctx.lineTo(-92, 112);
  ctx.closePath(); ctx.fill();

  // pontoons / hull step
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#37474f';
    ctx.beginPath(); ctx.ellipse(side * 44, 66, 15, 44, side * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78909c';
    ctx.beginPath(); ctx.ellipse(side * 44, 40, 11, 16, 0, 0, Math.PI * 2); ctx.fill();
  }

  // scoop spray streaming from the hull
  if (state.scooping) {
    ctx.strokeStyle = 'rgba(225,248,255,0.92)';
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = hash(i, Math.floor(time * 9));
      ctx.lineWidth = 2 + t * 3;
      ctx.beginPath();
      ctx.moveTo(side * 38, 78);
      ctx.quadraticCurveTo(side * (90 + t * 90), 104 + t * 26, side * (150 + t * 150), 138 + t * 34);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,252,255,0.85)';
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.ellipse(side * (90 + hash(i, 7) * 190), 122 + hash(i, 13) * 44, 20 + hash(i, 3) * 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawScene(ctx, state, w, h, time) {
  const p = state.plane;
  const pr = makeProjector(state, w, h);

  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, pr.horizon + 60);
  sky.addColorStop(0, '#2c4a73');
  sky.addColorStop(0.45, '#7a6a9b');
  sky.addColorStop(0.78, '#e8834f');
  sky.addColorStop(1, '#ffc46b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, pr.horizon + 70);
  // sun + clouds, drifting with heading
  const sunX = w * 0.72 - Math.sin(p.heading) * 180;
  const sun = ctx.createRadialGradient(sunX, pr.horizon - 74, 6, sunX, pr.horizon - 74, 120);
  sun.addColorStop(0, 'rgba(255,244,190,0.98)');
  sun.addColorStop(0.35, 'rgba(255,190,90,0.75)');
  sun.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 130, pr.horizon - 204, 260, 260);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, pr.horizon - 74, 34, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const cx = ((hash(i, 21) * (w + 420) - p.heading * 130 - time * 4) % (w + 420) + w + 420) % (w + 420) - 210;
    const cy = 42 + hash(i, 31) * (pr.horizon - 130);
    ctx.fillStyle = i % 2 ? 'rgba(255,214,190,0.72)' : 'rgba(240,230,250,0.62)';
    for (let puff = 0; puff < 4; puff++) {
      ctx.beginPath();
      ctx.ellipse(cx + puff * 42 - 60, cy + Math.sin(puff * 1.8 + i) * 7, 52 - puff * 6, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // layered pine ridges
  ridge(ctx, w, pr.horizon - 96, 44, '#4b5d7d', p.x * 0.05 + p.heading * 160, 1.3);
  ridge(ctx, w, pr.horizon - 52, 52, '#33513f', p.x * 0.11 + p.heading * 260, 4.1);
  ridge(ctx, w, pr.horizon - 8, 40, '#21402c', p.x * 0.2 + p.heading * 380, 8.7);

  // ground
  const ground = ctx.createLinearGradient(0, pr.horizon, 0, h);
  ground.addColorStop(0, '#3f6b3a');
  ground.addColorStop(0.4, '#2c552e');
  ground.addColorStop(1, '#173d22');
  ctx.fillStyle = ground;
  ctx.fillRect(0, pr.horizon, w, h - pr.horizon);

  // perspective contour bands sweeping under the aircraft
  ctx.strokeStyle = 'rgba(255,240,190,0.13)';
  for (let i = 0; i < 9; i++) {
    const fwd = ((i * 190 - (state.time * p.speed) % 190) + 1710) % 1710 - 120;
    const left = pr.project(p.x - Math.cos(p.heading) * 1500 + Math.sin(p.heading) * fwd,
      p.y - Math.sin(p.heading) * 1500 - Math.cos(p.heading) * fwd);
    const right = pr.project(p.x + Math.cos(p.heading) * 1500 + Math.sin(p.heading) * fwd,
      p.y + Math.sin(p.heading) * 1500 - Math.cos(p.heading) * fwd);
    if (left && right) {
      ctx.lineWidth = 1 + i * 0.35;
      ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
    }
  }

  // depth-sorted world objects
  const drawables = [];
  for (const lake of LAKES) drawables.push({ d: Math.hypot(lake.x - p.x, lake.y - p.y), fn: () => drawLake(ctx, lake, pr) });
  for (const fire of state.fires) drawables.push({ d: Math.hypot(fire.x - p.x, fire.y - p.y), fn: () => drawFire(ctx, fire, pr, time) });
  for (const t of THERMALS) drawables.push({ d: Math.hypot(t.x - p.x, t.y - p.y), fn: () => drawThermal(ctx, t, pr, time) });
  drawables.push({ d: Math.hypot(AIRFIELD.x - p.x, AIRFIELD.y - p.y), fn: () => drawAirfield(ctx, pr, time) });

  // deterministic pine forest on a world grid around the aircraft
  const step = 96;
  const gx0 = Math.floor((p.x - 1250) / step), gx1 = Math.floor((p.x + 1250) / step);
  const gy0 = Math.floor((p.y - 1250) / step), gy1 = Math.floor((p.y + 1250) / step);
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gy = gy0; gy <= gy1; gy++) {
      const jx = (hash(gx, gy) - 0.5) * 62;
      const jy = (hash(gy, gx * 3) - 0.5) * 62;
      const x = gx * step + jx, y = gy * step + jy;
      if (x < 20 || y < 20 || x > 2180 || y > 1480) continue;
      if (LAKES.some((l) => Math.hypot(x - l.x, y - l.y) < l.r + 14)) continue;
      if (Math.abs(x - AIRFIELD.x) < 80 && Math.abs(y - AIRFIELD.y) < 210) continue;
      if (state.fires.some((f) => !f.out && fireDistance(f, x, y) < 46)) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d > 1300) continue;
      const tone = Math.floor(hash(gx * 7, gy * 11) * 4);
      drawables.push({
        d,
        fn: () => {
          const c = pr.project(x, y);
          if (!c || c.x < -70 || c.x > w + 70 || c.y < pr.horizon - 6) return;
          pine(ctx, c.x, c.y, clamp(64 * c.scale, 7, 92), tone);
        },
      });
    }
  }
  drawables.sort((a, b) => b.d - a.d).forEach((item) => item.fn());

  drawPlumes(ctx, state, pr);
  drawPlane(ctx, state, w, h, time);

  // heat shimmer vignette when the hull is cooking
  if (state.heat > 55) {
    const a = (state.heat - 55) / 45 * 0.34;
    const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, h * 0.78);
    vig.addColorStop(0, 'rgba(255,60,0,0)');
    vig.addColorStop(1, `rgba(255,60,0,${a})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}
