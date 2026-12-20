// BARA PADAM — heads-up display: gauges, fire checklist, minimap, headline.

import { WORLD, LAKES, THERMALS, AIRFIELD, HEADLINE } from './world-data.js';
import { extinguished, wind, headingDeg, nearestLake } from './flight-model.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function panel(ctx, x, y, w, h, fill = 'rgba(10,24,18,0.82)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function gauge(ctx, x, y, w, label, value, frac, color, warn = false) {
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = warn ? '#ff8a65' : '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(value, x + w, y);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y + 5, w, 10, 5); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    ctx.beginPath(); ctx.roundRect(x, y + 5, w * clamp(frac, 0, 1), 10, 5); ctx.fill();
  }
}

export function drawMinimap(ctx, state, x, y, w, h, labelled = false) {
  panel(ctx, x, y, w, h, 'rgba(8,26,20,0.88)');
  const sx = (wx) => x + 10 + (wx / WORLD.width) * (w - 20);
  const sy = (wy) => y + 26 + (wy / WORLD.height) * (h - 38);
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe0b2';
  ctx.fillText('TACTICAL MAP  •  N ↑', x + 12, y + 18);

  ctx.fillStyle = '#1d4d2c';
  ctx.beginPath(); ctx.roundRect(x + 10, y + 26, w - 20, h - 38, 8); ctx.fill();
  for (const lake of LAKES) {
    ctx.fillStyle = '#29b6f6';
    ctx.beginPath();
    const lakeRx = lake.r / WORLD.width * (w - 20);
    ctx.ellipse(sx(lake.x), sy(lake.y), lakeRx, lakeRx * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    if (labelled) {
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e1f5fe';
      ctx.fillText(lake.name, sx(lake.x), sy(lake.y) + 3);
    }
  }
  for (const t of THERMALS) {
    ctx.strokeStyle = 'rgba(128,222,234,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(t.x), sy(t.y), 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#b2ebf2';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↑', sx(t.x), sy(t.y) + 3);
  }
  // refuel strip
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(sx(AIRFIELD.x) - 3, sy(AIRFIELD.y) - 12, 6, 24);
  if (labelled) {
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillStyle = '#fff8e1';
    ctx.fillText('STRIP', sx(AIRFIELD.x), sy(AIRFIELD.y) + 24);
  }
  for (const fire of state.fires) {
    const dx = Math.cos(fire.angle) * fire.length / 2;
    const dy = Math.sin(fire.angle) * fire.length / 2;
    ctx.strokeStyle = fire.out ? '#9e9e9e' : '#ff6d00';
    ctx.lineWidth = fire.out ? 3 : 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx(fire.x - dx), sy(fire.y - dy));
    ctx.lineTo(sx(fire.x + dx), sy(fire.y + dy));
    ctx.stroke();
    if (labelled) {
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = fire.out ? '#cfd8dc' : '#ffccbc';
      ctx.fillText(fire.out ? `✓ ${fire.name}` : fire.name, sx(fire.x), sy(fire.y) - 8);
    }
  }
  // aircraft marker
  const p = state.plane;
  ctx.save();
  ctx.translate(sx(p.x), sy(p.y));
  ctx.rotate(p.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state, w, h) {
  const p = state.plane;
  const out = extinguished(state);
  const wnd = wind(state);

  // top banner: title, mission state, and the countable headline
  panel(ctx, 0, -14, w, 92, 'rgba(8,20,16,0.86)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb74d';
  ctx.font = '900 31px system-ui, sans-serif';
  ctx.fillText('🔥 BARA PADAM', 22, 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`${out}/7 LINES OUT   •   DROP ${state.dropsUsed}/${WORLD.maxDrops}   •   ${state.hectaresSaved.toLocaleString('en-US')} ha SAVED`, w - 22, 38);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c9';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(HEADLINE, w / 2, 68);

  // left flight gauges
  panel(ctx, 16, 92, 238, 318);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe0b2';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('✈ WATER BOMBER', 32, 120);
  gauge(ctx, 32, 146, 206, 'ALTITUDE', `${Math.round(p.altitude)} m`, p.altitude / 430, '#81d4fa');
  gauge(ctx, 32, 188, 206, 'SPEED', `${Math.round(p.speed)} kt`, p.speed / 140, '#a5d6a7');
  gauge(ctx, 32, 230, 206, 'HEADING', `${String(headingDeg(state)).padStart(3, '0')}°`, headingDeg(state) / 360, '#ce93d8');
  gauge(ctx, 32, 272, 206, 'FUEL', `${Math.max(0, Math.round(state.fuel))}%`, state.fuel / 100, state.fuel < 25 ? '#ef5350' : '#ffb74d', state.fuel < 25);
  gauge(ctx, 32, 314, 206, 'WATER TANK', `${Math.round(state.tank)}%`, state.tank / 100, '#29b6f6');
  gauge(ctx, 32, 356, 206, 'HULL HEAT', `${Math.round(state.heat)}%`, state.heat / 100, state.heat > 70 ? '#ef5350' : '#ff8a65', state.heat > 70);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe8d4';
  const near = nearestLake(state);
  ctx.fillText(`WIND ${wnd.label} (${wnd.x > 0 ? '→' : wnd.x < 0 ? '←' : '·'} ${Math.abs(wnd.x)})`, 32, 392);
  ctx.fillStyle = '#b3e5fc';
  ctx.fillText(state.scooping ? '💧 SCOOP-LOCK ACTIVE' : `Nearest lake: ${near.lake.name}`, 32, 410 - 4);

  // right fire checklist + score
  panel(ctx, w - 270, 92, 254, 318);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe0b2';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText(`🔥 FIRE LINES ${out}/7`, w - 254, 120);
  state.fires.forEach((fire, i) => {
    const y = 148 + i * 27;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = fire.out ? '#9ccc9c' : '#ffffff';
    ctx.fillText(`${fire.out ? '✓' : '🔥'} ${fire.name}`, w - 254, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = fire.out ? '#9ccc9c' : '#ffb74d';
    ctx.fillText(fire.out ? 'OUT' : `${'●'.repeat(fire.intensity)}${'○'.repeat(5 - fire.intensity)}`, w - 32, y);
    ctx.textAlign = 'left';
    if (!fire.out) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(w - 254, y + 4, 222, 4);
      ctx.fillStyle = '#ff8a00';
      ctx.fillRect(w - 254, y + 4, 222 * clamp(fire.hp / fire.maxHp, 0, 1), 4);
    }
  });
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`🌲 ${state.hectaresSaved.toLocaleString('en-US')} ha saved`, w - 254, 356);
  ctx.fillStyle = '#ffccbc';
  ctx.fillText(`🎯 ${state.preciseDrops} precision drops`, w - 254, 380);
  ctx.fillStyle = '#d7ffd7';
  ctx.fillText(`🛠 ${state.refits.filter(Boolean).length}/18 refits   ★ ${state.feats.filter(Boolean).length}/24 feats`, w - 254, 404);

  // minimap + controls
  drawMinimap(ctx, state, w - 270, h - 196, 254, 180);
  panel(ctx, 16, h - 96, 430, 80, 'rgba(8,20,16,0.78)');
  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#e8f5e9';
  ctx.fillText('↑↓ pitch   ←→ bank   W/S throttle   SHIFT scoop   SPACE drop', 30, h - 64);
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText('Mouse steers + click drops   •   M map   P pause   R restart   G autopilot', 30, h - 38);

  // status message pill
  if (state.message && (state.messageTimer > 0 || state.shot)) {
    ctx.font = '800 18px system-ui, sans-serif';
    const tw = ctx.measureText(state.message).width + 44;
    const pillY = state.demo ? 132 : 88;
    panel(ctx, w / 2 - tw / 2, pillY, tw, 42, 'rgba(20,34,24,0.92)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8e1';
    ctx.fillText(state.message, w / 2, pillY + 28);
  }
  if (state.demo) {
    panel(ctx, w / 2 - 150, 88, 300, 36, 'rgba(8,64,96,0.9)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e1f5fe';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText('🤖 AUTOPILOT DEMO', w / 2, 112);
  }
  if (state.paused) {
    panel(ctx, w / 2 - 170, h / 2 - 52, 340, 104, 'rgba(8,20,16,0.92)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('⏸ PAUSED', w / 2, h / 2 - 6);
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8d4';
    ctx.fillText('Press P to resume', w / 2, h / 2 + 28);
  }
}
