// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps, the
// renderer paints the world and the HUD paints over it. Title, play, paused, won and lost.
//
// ?seed=N fixes the world. ?shot=start|play|flip|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP, TILE, VIEW } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { audio } from './audio.js';
import { createRenderer } from './render.js';
import { drawScreen } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
let staging = false;

const game = createGame(createRandom(seed), {
  onDig: () => audio.dig(),
  onBreak: (x, y, color) => renderer.burst(x, y, color),
  onPlace: () => audio.place(),
  onFlip: (sign) => {
    if (staging) return;
    audio.flip(sign);
    const b = game.player.body;
    renderer.ring((b.x + 0.39) * TILE - game.camera.x, (b.y + 0.85) * TILE - game.camera.y, '#ffc46a');
  },
  onShard: () => audio.shard(),
  onLand: (force) => {
    renderer.addShake(force * 6);
    audio.land(force);
  },
  onWin: () => audio.win(),
  onLose: () => {
    audio.lose();
    renderer.addShake(10);
  },
});

let mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };

function runShot(name) {
  staging = true;
  mouse = stageShot(name, game, renderer) ?? mouse;
  staging = false;
  const aim = mouse;
  let painted = 0;
  function frame() {
    renderer.draw(game, aim, STEP);
    drawScreen(game, renderer.context);
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  mouse = input.mouse;
  let accumulator = 0;
  let last = performance.now();

  const begin = () => {
    game.reset(1);
    game.run.mode = MODE_PLAY;
    input.takeClicks();
  };

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += frameDt;
    const actions = input.takeActions();
    const { run } = game;

    if (actions & ACTION_RESTART) {
      audio.unlock();
      begin();
    } else if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST) begin();
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    }
    if (actions & ACTION_FLIP) game.flip();
    if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
    else if (actions & ACTION_PAUSE && run.mode === MODE_PAUSED) run.mode = MODE_PLAY;

    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      game.step(STEP, { move: input.move(), jump: input.jump(), slot: input.takeSlot(), dig: clicks.dig, place: clicks.place, mouse: input.mouse });
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, frameDt);
    drawScreen(game, renderer.context);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
