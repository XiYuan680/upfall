// The screen's words: sunshard count and pips, the gravity dial, the hint line, the hotbar, the
// find toast, and the title, pause, win and lost cards. Drawn over the scene at 1280x720.
import { BLOCKS, HOTBAR, VIEW } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_TITLE, MODE_WON } from './game.js';
import { TWIST_LINE, gravityLabel } from './gravity.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const AMBER = '#ffc46a';
const INK = '#f2f6ff';

/** The frame's context, set once by drawScreen. */
let g = null;

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** A rounded panel in the game's dark glass style. */
function panel(x, y, w, h, alpha = 0.62) {
  g.fillStyle = `rgba(8,11,20,${alpha})`;
  g.beginPath();
  g.roundRect(x, y, w, h, 6);
  g.fill();
  g.strokeStyle = 'rgba(160,180,220,0.18)';
  g.lineWidth = 1;
  g.stroke();
}

function drawPips(game, x, y) {
  const { sunshards, sunshardGoal } = game.run;
  for (let i = 0; i < sunshardGoal; i += 1) {
    const filled = i < sunshards;
    g.save();
    g.translate(x + i * 22, y);
    g.rotate(Math.PI / 4);
    if (filled) {
      g.fillStyle = 'rgba(255,230,170,0.28)';
      g.fillRect(-11, -11, 22, 22);
    }
    g.fillStyle = filled ? AMBER : 'rgba(255,196,106,0.12)';
    g.fillRect(-6, -6, 12, 12);
    g.strokeStyle = filled ? '#ffe6b0' : 'rgba(255,196,106,0.32)';
    g.lineWidth = 1.5;
    g.strokeRect(-6, -6, 12, 12);
    g.restore();
  }
}

function drawGravityDial(game) {
  const up = game.run.gravity < 0;
  const x = VIEW.width - 168;
  const y = 16;
  panel(x, y, 152, 66);
  const ax = x + 34;
  const ay = y + 33;
  const dir = up ? -1 : 1;
  g.fillStyle = up ? AMBER : '#9fc6ff';
  g.beginPath();
  g.moveTo(ax, ay + dir * 17);
  g.lineTo(ax - 13, ay - dir * 3);
  g.lineTo(ax - 5, ay - dir * 3);
  g.lineTo(ax - 5, ay - dir * 16);
  g.lineTo(ax + 5, ay - dir * 16);
  g.lineTo(ax + 5, ay - dir * 3);
  g.lineTo(ax + 13, ay - dir * 3);
  g.closePath();
  g.fill();
  g.textAlign = 'left';
  g.fillStyle = 'rgba(200,214,240,0.7)';
  g.font = `bold 10px ${FONT}`;
  g.fillText('GRAVITY', x + 58, y + 25);
  g.fillStyle = INK;
  g.font = `bold 20px ${FONT}`;
  g.fillText(gravityLabel(game.run.gravity), x + 58, y + 47);
  g.fillStyle = 'rgba(200,214,240,0.55)';
  g.font = `10px ${FONT}`;
  g.fillText('[G]', x + 126, y + 47);
}

function drawHotbar(game) {
  const { run } = game;
  const slotW = 62;
  const total = HOTBAR.length * slotW + 16;
  const x0 = VIEW.width / 2 - total / 2;
  const y0 = VIEW.height - 84;
  panel(x0, y0, total, 68, 0.55);
  HOTBAR.forEach((id, i) => {
    const x = x0 + 8 + i * slotW;
    const y = y0 + 7;
    const selected = i === run.slot;
    if (selected) {
      g.fillStyle = 'rgba(255,196,106,0.16)';
      g.fillRect(x, y, 54, 54);
    }
    g.strokeStyle = selected ? AMBER : 'rgba(160,180,220,0.22)';
    g.lineWidth = selected ? 2 : 1;
    g.strokeRect(x + 0.5, y + 0.5, 53, 53);
    g.fillStyle = BLOCKS[id].color;
    g.fillRect(x + 13, y + 9, 28, 28);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(x + 13, y + 9, 28, 4);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(x + 13, y + 33, 28, 4);
    g.textAlign = 'left';
    g.font = `bold 10px ${FONT}`;
    g.fillStyle = selected ? AMBER : 'rgba(200,214,240,0.6)';
    g.fillText(String(i + 1), x + 5, y + 13);
    g.textAlign = 'right';
    g.fillStyle = run.carried[id] > 0 ? INK : 'rgba(200,214,240,0.35)';
    g.font = `bold 11px ${FONT}`;
    g.fillText(String(run.carried[id]), x + 49, y + 45);
  });
}

function drawHud(game) {
  const { run } = game;
  panel(16, 16, 296, 76);
  g.textAlign = 'left';
  g.fillStyle = 'rgba(200,214,240,0.72)';
  g.font = `bold 10px ${FONT}`;
  g.fillText('SUNSHARDS', 30, 38);
  g.fillStyle = AMBER;
  g.font = `bold 26px ${FONT}`;
  g.fillText(`${run.sunshards}`, 30, 70);
  const countWidth = g.measureText(`${run.sunshards}`).width;
  g.fillStyle = 'rgba(200,214,240,0.6)';
  g.font = `bold 14px ${FONT}`;
  g.fillText(`/ ${run.sunshardGoal}`, 30 + countWidth + 14, 70);
  drawPips(game, 128, 60);
  g.textAlign = 'right';
  g.fillStyle = 'rgba(200,214,240,0.6)';
  g.font = `12px ${FONT}`;
  g.fillText(formatTime(run.time), 298, 70);
  drawGravityDial(game);
  drawHotbar(game);

  const hint = run.sunshards >= run.sunshardGoal
    ? 'All six shards — touch the beacon on the lower island.'
    : run.gravity < 0
      ? 'You are walking the ceiling. Sunshards grow here. [G] drops you back down.'
      : "The sunshards hide on the upper island's underside. [G] inverts gravity.";
  g.textAlign = 'center';
  g.font = `13px ${FONT}`;
  g.fillStyle = 'rgba(10,13,22,0.62)';
  const hw = g.measureText(hint).width + 26;
  g.beginPath();
  g.roundRect(VIEW.width / 2 - hw / 2, VIEW.height - 118, hw, 24, 12);
  g.fill();
  g.fillStyle = 'rgba(220,232,255,0.82)';
  g.fillText(hint, VIEW.width / 2, VIEW.height - 102);

  if (run.message) {
    g.fillStyle = AMBER;
    g.font = `bold 15px ${FONT}`;
    g.fillText(run.message, VIEW.width / 2, 116);
  }
  // A soft amber edge while the flip's afterglow lasts.
  if (game.gravityFlash > 0.01) {
    g.strokeStyle = `rgba(255,196,106,${0.5 * game.gravityFlash})`;
    g.lineWidth = 6;
    g.strokeRect(3, 3, VIEW.width - 6, VIEW.height - 6);
  }
}

/** A dark card with a hazard strip, centred on the screen. */
function card(y, h) {
  g.fillStyle = 'rgba(3,5,10,0.55)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.fillStyle = 'rgba(8,11,20,0.88)';
  g.beginPath();
  g.roundRect(VIEW.width / 2 - 380, y, 760, h, 10);
  g.fill();
  g.strokeStyle = 'rgba(255,196,106,0.35)';
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = 'rgba(255,196,106,0.75)';
  for (let i = 0; i < 14; i += 1) g.fillRect(VIEW.width / 2 - 380 + 26 + i * 12, y + h - 18, 6, 6);
}

/** A block of centred lines: [text, size, y, colour, weight]. */
function rows(entries) {
  g.textAlign = 'center';
  for (const [text, size, y, color = INK, weight = ''] of entries) {
    if (!text) continue;
    g.fillStyle = color;
    g.font = `${weight ? `${weight} ` : ''}${size}px ${FONT}`;
    g.fillText(text, VIEW.width / 2, y);
  }
}

function drawTitle() {
  card(96, 540);
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,196,106,0.8)';
  g.font = `bold 12px ${FONT}`;
  g.fillText('A  V O X E L  S K Y  S L I C E', VIEW.width / 2, 148);
  g.fillStyle = '#fff3da';
  g.font = `bold 96px ${FONT}`;
  g.fillText('UPFALL', VIEW.width / 2, 250);
  g.fillStyle = 'rgba(255,196,106,0.9)';
  g.font = `17px ${FONT}`;
  g.fillText(TWIST_LINE, VIEW.width / 2, 292);
  g.fillStyle = 'rgba(190,206,235,0.55)';
  g.font = `12px ${FONT}`;
  g.fillText('Gravity starts DOWN. Every shard you need sits on the ceiling of the world.', VIEW.width / 2, 318);

  g.textAlign = 'left';
  const keys = [
    ['A / D', 'walk'],
    ['W / SPACE', 'jump'],
    ['G', 'invert gravity'],
    ['LEFT CLICK', 'mine a block'],
    ['RIGHT CLICK', 'build a block'],
    ['1 - 4', 'pick a block'],
    ['R', 'restart, new sky'],
    ['ENTER', 'start'],
  ];
  keys.forEach(([key, what], i) => {
    const col = i < 4 ? 0 : 1;
    const x = VIEW.width / 2 - 320 + col * 330;
    const y = 360 + (i % 4) * 32;
    g.fillStyle = 'rgba(255,196,106,0.85)';
    g.font = `bold 13px ${FONT}`;
    g.fillText(key, x, y);
    g.fillStyle = 'rgba(220,232,255,0.75)';
    g.font = `13px ${FONT}`;
    g.fillText(what, x + 112, y);
  });
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,196,106,0.22)';
  g.fillRect(VIEW.width / 2 - 300, 508, 600, 1);
  g.fillStyle = INK;
  g.font = `bold 20px ${FONT}`;
  g.fillText('PRESS ENTER TO FALL', VIEW.width / 2, 552);
  g.fillStyle = 'rgba(190,206,235,0.6)';
  g.font = `12px ${FONT}`;
  g.fillText('Collect 6 sunshards · touch the beacon · never leave the sky', VIEW.width / 2, 580);
}

function drawPaused() {
  card(240, 220);
  rows([
    ['PAUSED', 44, 316, INK, 'bold'],
    ['Press P to keep falling', 16, 356, 'rgba(190,206,235,0.75)'],
  ]);
}

function drawWon(game) {
  const { run } = game;
  card(150, 420);
  rows([
    ['SUNLIGHT CLAIMED', 46, 238, '#ffe3ae', 'bold'],
    ['Six shards carried down from the ceiling. The beacon burns again.', 17, 282, 'rgba(220,232,255,0.85)'],
    [formatTime(run.time), 52, 356, AMBER, 'bold'],
    [`${run.dug} blocks mined · ${run.placed} built`, 14, 392, 'rgba(190,206,235,0.7)'],
    ['PRESS R FOR A NEW SLICE OF SKY', 17, 470, INK, 'bold'],
    ['or ENTER to play again', 13, 500, 'rgba(190,206,235,0.6)'],
  ]);
}

function drawLost(game) {
  const { run } = game;
  card(160, 400);
  rows([
    ['LOST TO THE SKY', 46, 248, '#ff9c8a', 'bold'],
    [run.message || 'You left the world', 18, 292, 'rgba(255,220,214,0.9)'],
    [`${run.sunshards} of ${run.sunshardGoal} sunshards in ${formatTime(run.time)}`, 16, 344, 'rgba(190,206,235,0.75)'],
    ['PRESS R TO FALL AGAIN', 18, 424, INK, 'bold'],
    ['the sky rearranges itself each run', 12, 452, 'rgba(190,206,235,0.55)'],
  ]);
}

/** Paint the HUD or the card for the current mode, given the frame's context. */
export function drawScreen(game, context) {
  g = context;
  const { mode } = game.run;
  if (mode === MODE_TITLE) {
    drawTitle();
    return;
  }
  if (mode === MODE_WON) {
    drawWon(game);
    return;
  }
  if (mode === MODE_LOST) {
    drawLost(game);
    return;
  }
  drawHud(game);
  if (mode === MODE_PAUSED) drawPaused();
}
