// The screenshot scenes behind ?shot=start|play|flip|end&seed=N. Each starts the real world from the
// seed and plays the real rules forward, so the same seed always gives the same frame: the title over
// both islands, a mining moment on the lower island, the walker inverted on the ceiling beside a
// sunshard, and the win card at the beacon.
import { AIR, SAND, STEP, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Hold a set of controls for `seconds` of real play. */
function play(game, seconds, controls) {
  for (let t = 0; t < seconds; t += STEP) {
    game.step(STEP, { move: 0, jump: false, slot: -1, dig: false, place: false, mouse: { x: 0, y: 0 }, ...controls });
  }
}

/** Screen point of a block's middle. */
function screenOf(game, cx, cy) {
  return { x: (cx + 0.5) * TILE - game.camera.x, y: (cy + 0.5) * TILE - game.camera.y };
}

/** Frame the camera on a point of the world, keeping it inside. */
function lookAt(game, tx, ty) {
  game.camera.x = Math.max(0, Math.min(game.world.width * TILE - VIEW.width, tx * TILE - VIEW.width / 2));
  game.camera.y = Math.max(0, Math.min(game.world.height * TILE - VIEW.height, ty * TILE - VIEW.height / 2));
}

function titleShot(game) {
  game.run.mode = MODE_TITLE;
  const b = game.player.body;
  // Both rims of the sky slice: the ceiling at the top of the frame, the lower island's face low down.
  lookAt(game, b.x, 44);
}

function playShot(game, renderer) {
  game.run.mode = MODE_PLAY;
  play(game, 0.4, {});
  const b = game.player.body;
  const px = Math.floor(b.x + 0.39);
  const surface = game.world.topAt(px + 2);
  // Mine a shallow cut just ahead, then build one block behind: the two verbs, both visible.
  game.digAt(px + 2, surface);
  game.digAt(px + 2, surface + 1);
  game.digAt(px + 3, surface);
  renderer?.burst((px + 2.5) * TILE - game.camera.x, (surface + 0.5) * TILE - game.camera.y, '#6a4832');
  game.run.slot = 1;
  game.placeAt(px - 2, game.world.topAt(px - 2) - 1);
  game.run.sunshards = 2;
  game.run.time = 74;
  game.run.message = 'Sunshard 2 of 6';
  play(game, 0.35, {});
  game.run.message = 'Sunshard 2 of 6';
  return screenOf(game, px + 4, surface);
}

function flipShot(game) {
  game.run.mode = MODE_PLAY;
  game.flip();
  // Fall up the whole gap and land on the ceiling.
  for (let t = 0; t < 4 && !game.player.body.onGround; t += STEP) play(game, STEP, {});
  const b = game.player.body;
  const shy = game.world.state.upperBottom;
  // The nearest sunshard along the ceiling's underside.
  let target = null;
  for (const shard of game.world.state.sunshards) {
    if (target === null || Math.abs(shard.x - b.x) < Math.abs(target.x - b.x)) target = shard;
  }
  // Stand a step off the shard's column so the shard sits in clear view beside the walker.
  const standX = target.x > b.x ? target.x - 2 : target.x + 2;
  play(game, 0.4, {});
  // Let loose blocks — sand and grit from the islands — answer the new gravity.
  for (let x = Math.max(2, Math.floor(b.x) - 6); x < Math.min(game.world.width - 2, Math.floor(b.x) + 7); x += 1) {
    if (Math.abs(x - b.x) > 2.5 && game.inWorld(x, shy[x] + 2)) game.world.set(x, shy[x] + 2, SAND);
  }
  play(game, 0.5, {});
  // Clear a shelf under the ceiling so the walker stands in open light rather than in the grit the
  // sky just rained upward, then set the walker on the clean underside.
  for (let dx = -5; dx <= 5; dx += 1) {
    for (let dy = 1; dy <= 4; dy += 1) game.world.set(standX + dx, shy[standX + dx] + dy, AIR);
  }
  game.player.spawn(standX, -1);
  // Frame the ceiling as the floor it now is.
  lookAt(game, standX + 1, 44);
  game.run.sunshards = 1;
  game.run.time = 128;
  game.run.message = 'Gravity up: walk the ceiling';
  return screenOf(game, target.x, target.y);
}

function endShot(game) {
  game.run.mode = MODE_PLAY;
  for (const shard of game.world.state.sunshards) game.world.set(shard.x, shard.y, AIR);
  game.run.sunshards = game.run.sunshardGoal;
  game.player.spawn(game.world.state.beacon.x - 2, 1);
  game.run.gravity = 1;
  game.run.time = 92;
  game.run.dug = 87;
  game.run.placed = 41;
  game.run.message = '';
  lookAt(game, game.world.state.beacon.x - 6, game.world.state.beacon.y - 4);
  game.run.mode = MODE_WON;
  return { x: VIEW.width / 2, y: VIEW.height / 2 };
}

/**
 * Set `game` to the named scene and return the mouse position the frame should aim from. Unknown
 * names fall back to the title.
 */
export function stageShot(name, game, renderer) {
  game.reset();
  if (name === 'play') return playShot(game, renderer);
  if (name === 'flip') return flipShot(game);
  if (name === 'end') return endShot(game);
  titleShot(game);
  return { x: VIEW.width / 2 + 60, y: VIEW.height / 2 };
}
