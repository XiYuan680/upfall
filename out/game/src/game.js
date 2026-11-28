// The rules of an Upfall run: the world, the walker, the gravity switch, the six sunshards, the
// beacon, the clock and how a run ends. One step settles loose blocks toward gravity, moves the
// body, then takes the dig or place the mouse asked for, and reports what happened through hooks so
// the renderer and audio can react without the rules knowing about either.
import { AIR, BLOCKS, GRAVEL, HOTBAR, LOAM, SAND, SLATE, STONE, SUNSHARD, TILE, VIEW } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createGravity } from './gravity.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

/** Which carried block a mined block becomes; null when it is not carried. */
const YIELD = { [LOAM]: LOAM, [STONE]: STONE, [SLATE]: STONE, [SAND]: SAND, [GRAVEL]: GRAVEL };

export function createGame(random, hooks = {}) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const gravity = createGravity();
  const run = {
    mode: MODE_TITLE,
    time: 0,
    gravity: 1,
    sunshards: 0,
    sunshardGoal: world.state.sunshards.length,
    slot: 0,
    carried: { [LOAM]: 12, [STONE]: 8, [SAND]: 4, [GRAVEL]: 2 },
    dug: 0,
    placed: 0,
    message: '',
  };
  const camera = { x: 0, y: 0 };

  function reset(newGravity = 1) {
    world.generate();
    run.sunshardGoal = world.state.sunshards.length;
    player.spawn(world.state.spawn.x, newGravity);
    gravity.set(newGravity);
    Object.assign(run, {
      time: 0,
      gravity: newGravity,
      sunshards: 0,
      slot: 0,
      carried: { [LOAM]: 12, [STONE]: 8, [SAND]: 4, [GRAVEL]: 2 },
      dug: 0,
      placed: 0,
      message: '',
    });
    follow(1);
  }

  /** Ease the camera toward the walker, kept inside the world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.39) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.85) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function inWorld(cx, cy) {
    return cx >= 0 && cy >= 0 && cx < world.width && cy < world.height;
  }

  /** The cell the walker's middle stands in. */
  function bodyCell() {
    const b = player.body;
    return { x: Math.floor(b.x + 0.39), y: Math.floor(b.y + 0.85) };
  }

  function digAt(cx, cy) {
    if (!inWorld(cx, cy) || !player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    hooks.onDig?.(id);
    hooks.onBreak?.((cx + 0.5) * TILE - camera.x, (cy + 0.5) * TILE - camera.y, BLOCKS[id].color);
    if (id === SUNSHARD) {
      run.sunshards += 1;
      run.message = run.sunshards >= run.sunshardGoal ? 'All sunshards! Reach the beacon.' : `Sunshard ${run.sunshards} of ${run.sunshardGoal}`;
      hooks.onShard?.(run.sunshards, run.sunshardGoal);
    } else if (YIELD[id] !== undefined) {
      run.carried[YIELD[id]] += 1;
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (!inWorld(cx, cy) || run.carried[id] <= 0) return false;
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    hooks.onPlace?.();
    return true;
  }

  /** Flip gravity and let go of whatever the walker was standing on. */
  function flip() {
    if (run.mode !== MODE_PLAY) return false;
    run.gravity = gravity.flip();
    const b = player.body;
    b.vy = 1.6 * run.gravity;
    b.onGround = false;
    b.coyote = 0;
    run.message = run.gravity < 0 ? 'Gravity up: walk the ceiling' : 'Gravity down: back to the ground';
    hooks.onFlip?.(run.gravity);
    return true;
  }

  /** Whether the walker is standing at the beacon with every shard. */
  function atBeacon() {
    const b = player.body;
    const bx = world.state.beacon.x + 0.5;
    const by = world.state.beacon.y + 0.5;
    return Math.abs(b.x + 0.39 - bx) < 1.1 && Math.abs(b.y + 0.85 - by) < 1.8;
  }

  /** One fixed step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    gravity.update(dt);
    run.gravity = gravity.sign;
    world.settle(dt, run.gravity);
    const result = player.update(dt, controls.move, controls.jump, run.gravity);
    if (result.landed && result.impact > 9) {
      hooks.onLand?.(Math.min(1, result.impact / PLAYER_LAND));
    }
    if (result.out) {
      run.mode = MODE_LOST;
      run.message = run.gravity < 0 ? 'You fell up out of the sky' : 'You fell down out of the sky';
      hooks.onLose?.(run.message);
      return;
    }
    if (controls.slot >= 0) run.slot = controls.slot;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig) digAt(cell.x, cell.y);
    if (controls.place) placeAt(cell.x, cell.y);
    if (run.sunshards >= run.sunshardGoal && atBeacon()) {
      run.mode = MODE_WON;
      hooks.onWin?.(run.time);
      return;
    }
    follow(0.12);
  }

  reset();
  return {
    world, player, run, camera, gravity, reset, step, follow, cellAt, inWorld, digAt, placeAt, flip, atBeacon, bodyCell,
    get gravityFlash() {
      return gravity.flash;
    },
  };
}

/** The impact speed that counts as a hard landing, for the screen shake. */
const PLAYER_LAND = 26;
