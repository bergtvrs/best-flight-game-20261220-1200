// BARA PADAM — briefing, tactical map with refits/feats, and result screens.

import { WORLD, LAKES, FIRE_LINES, THERMALS, REFITS, FEATS, HEADLINE } from './world-data.js';
import { extinguished } from './flight-model.js';
import { panel, drawMinimap } from './hud-renderer.js';

function inventoryTiles(ctx, cx, y) {
  const tiles = [
    [LAKES.length, 'LAKES', '#29b6f6'],
    [FIRE_LINES.length, 'FIRE LINES', '#ff8a00'],
    [WORLD.maxDrops, 'WATER DROPS', '#4fc3f7'],
    [THERMALS.length, 'HEAT COLUMNS', '#80deea'],
    [REFITS.length, 'REFITS', '#a5d6a7'],
    [FEATS.length, 'FEATS', '#ffd54f'],
  ];
  const tw = 128, gap = 12;
  const startX = cx - (tiles.length * tw + (tiles.length - 1) * gap) / 2;
  tiles.forEach(([num, label, color], i) => {
    const x = startX + i * (tw + gap);
    panel(ctx, x, y, tw, 78, 'rgba(255,255,255,0.07)');
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText(String(num), x + tw / 2, y + 40);
    ctx.fillStyle = '#e8f5e9';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(label, x + tw / 2, y + 64);
  });
}

export function drawBriefing(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(6,16,12,0.55)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 470, 54, 940, 692, 'rgba(9,26,19,0.94)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb74d';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillText('🔥 BARA PADAM 💧', w / 2, 142);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText('Scoop 9 lakes, drown 7 fire lines — a pine-ridge water bomber', w / 2, 182);
  ctx.fillStyle = '#ffe9c9';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(HEADLINE, w / 2, 214);
  inventoryTiles(ctx, w / 2, 236);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '700 18px system-ui, sans-serif';
  const mission = [
    'MISSION: Fly low over a lake and hold SHIFT to scoop-lock the tank,',
    'then press SPACE over a fire line. Wind drifts every plume, fire',
    'lines spread each tick, and 6 heat columns lift — and shake — you.',
    'Land low and slow on the strip to refuel and repair the hull.',
    'WIN: all 7 fire lines out.  LOSE: hull heat or fuel runs dry.',
  ];
  mission.forEach((line, i) => ctx.fillText(line, w / 2 - 408, 356 + i * 27));

  ctx.fillStyle = '#ffe0b2';
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText('CONTROLS', w / 2 - 408, 518);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('↑ ↓ / A D pitch & bank    W / S throttle    SHIFT scoop    SPACE drop', w / 2 - 408, 546);
  ctx.fillText('Mouse steers, click drops    M tactical map    P pause    R restart    G autopilot demo', w / 2 - 408, 574);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#a5d6a7';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO FLY', w / 2, 640);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('18 refits and 24 feats unlock as you save the ridge — check them any time with M.', w / 2, 676);
}

export function drawMapScreen(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(5,14,11,0.72)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, 30, 24, w - 60, h - 48, 'rgba(8,24,18,0.96)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb74d';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('🗺 TACTICAL MAP — BARA PADAM', 56, 68);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`${extinguished(state)}/7 lines out • drop ${state.dropsUsed}/${WORLD.maxDrops} • ${state.hectaresSaved.toLocaleString('en-US')} ha saved`, w - 56, 68);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c9';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText(HEADLINE, w / 2, 98);

  // labelled world map on the left
  drawMinimap(ctx, state, 52, 116, 486, 512, true);
  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText('💧 scoop low over blue lakes   🔥 orange = burning   ↑ cyan = lift', 56, 656);
  ctx.fillText('⛽ yellow strip: land low & slow to refuel + repair.  M = cockpit.', 56, 682);
  ctx.fillStyle = '#ffe0b2';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`Fuel ${Math.round(state.fuel)}%   Tank ${Math.round(state.tank)}%   Hull heat ${Math.round(state.heat)}%   Precision drops ${state.preciseDrops}`, 56, 716);

  // 18 refits, two columns
  const rx = 562;
  ctx.fillStyle = '#a5d6a7';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`🛠 18 REFITS  (${state.refits.filter(Boolean).length} unlocked)`, rx, 140);
  REFITS.forEach(([name, effect, unlock], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = rx + col * 332, y = 154 + row * 31;
    const on = state.refits[i];
    panel(ctx, x, y, 320, 27, on ? 'rgba(46,94,52,0.85)' : 'rgba(255,255,255,0.06)');
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillStyle = on ? '#d7ffd7' : '#9db8a6';
    ctx.fillText(`${on ? '✓' : '🔒'} ${name}`, x + 9, y + 18);
    ctx.textAlign = 'right';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = on ? '#b9e7c0' : '#7e9687';
    ctx.fillText(on ? effect : unlock, x + 311, y + 18);
    ctx.textAlign = 'left';
  });

  // 24 feats, three columns
  const fy = 462;
  ctx.fillStyle = '#ffd54f';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`★ 24 FEATS  (${state.feats.filter(Boolean).length} earned)`, rx, fy);
  FEATS.forEach(([name, deed], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = rx + col * 222, y = fy + 12 + row * 31;
    const on = state.feats[i];
    panel(ctx, x, y, 212, 27, on ? 'rgba(104,82,16,0.88)' : 'rgba(255,255,255,0.06)');
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillStyle = on ? '#fff3c4' : '#9db8a6';
    ctx.fillText(`${on ? '★' : '☆'} ${name}`, x + 8, y + 13);
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = on ? '#ffe9a8' : '#7e9687';
    ctx.fillText(deed, x + 8, y + 24);
  });
}

export function drawResult(ctx, state, w, h) {
  const won = state.mode === 'win';
  const out = extinguished(state);
  const accuracy = state.dropsUsed ? Math.round(state.preciseDrops / state.dropsUsed * 100) : 0;
  panel(ctx, 16, 92, 560, 612, won ? 'rgb(10,42,24)' : 'rgb(48,16,10)');
  ctx.textAlign = 'left';
  ctx.fillStyle = won ? '#a5d6a7' : '#ffab91';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(won ? '💧 BARA PADAM!' : '🔥 RIDGE LOST', 48, 176);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(won ? `All 7 fire lines extinguished — ${out}/7` : `${out}/7 fire lines extinguished`, 48, 216);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(won ? 'The pine ridge steams, drips, and survives the dusk.' : state.loseReason, 48, 248);
  ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.fillText(HEADLINE, 48, 282);

  const rows = [
    ['🌲 Hectares saved', state.hectaresSaved.toLocaleString('en-US')],
    ['💧 Water drops used', `${state.dropsUsed} / ${WORLD.maxDrops}`],
    ['🎯 Precision drops', `${state.preciseDrops}  (${accuracy}% accuracy)`],
    ['🛠 Refits unlocked', `${state.refits.filter(Boolean).length} / ${REFITS.length}`],
    ['★ Feats earned', `${state.feats.filter(Boolean).length} / ${FEATS.length}`],
    ['⛽ Fuel remaining', `${Math.max(0, Math.round(state.fuel))}%`],
    ['🌡 Peak hull heat', `${Math.round(state.maxHeat)}%`],
    ['🏁 Landings', String(state.landings)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 330 + i * 36;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8d4';
    ctx.fillText(label, 48, y);
    ctx.textAlign = 'right';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, 548, y);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#a5d6a7';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('Press R or Enter to fly again', 48, 646);
  ctx.fillStyle = '#cfe8d4';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('Press M for the tactical map, refits and feats.', 48, 674);
}
