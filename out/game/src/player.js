// The sunwalker: a small body that walks, jumps and falls through the blocks toward whichever way
// gravity points. With gravity inverted it stands on the underside of the upper island, head "down",
// and a jump pushes it toward the lower island. Also the reach test for the cell under the mouse.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, landed: 0, coyote: 0 };

  /** Stand `x` on the surface for the current pull: the lower island's top, or the upper's underside. */
  function spawn(x, gravity) {
    const cx = Math.max(1, Math.min(world.width - 2, x));
    body.x = cx + 0.5 - PLAYER.width / 2;
    body.y = gravity >= 0 ? world.topAt(cx) - PLAYER.height - 0.02 : world.bottomAt(cx) + 1;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.landed = 0;
    body.coyote = 0;
    body.facing = 1;
    return body;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Whether the body would be held from the gravity side at (x, y): ground underfoot, or ceiling overhead. */
  function supported(x, y, dir) {
    const cx = Math.floor(x + PLAYER.width / 2);
    const cy = Math.floor(dir > 0 ? y + PLAYER.height + 0.08 : y - 0.08);
    return world.solid(cx, cy);
  }

  /**
   * One block of step assist: climbing a ledge on the floor, ducking under a dip in the ceiling. Only
   * where the new spot has something on the gravity side, so no running up walls.
   */
  function stepAssist(nx, dir) {
    const shifted = body.y - dir;
    if (!blocked(nx, shifted) && supported(nx, shifted, dir)) {
      body.x = nx;
      body.y = shifted;
      body.vy = 0;
      return true;
    }
    return false;
  }

  /**
   * Advance one step with `move` (-1, 0, 1), `jump` (held) and `gravity` (+1 down, -1 up).
   * Returns { landed, impact, out } where `out` says the body left the world entirely.
   */
  function update(dt, move, jump, gravity) {
    const dir = gravity >= 0 ? 1 : -1;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && (body.onGround || body.coyote > 0)) {
      body.vy = -PLAYER.jump * dir;
      body.coyote = 0;
      body.onGround = false;
    }
    body.coyote = Math.max(0, body.coyote - dt);
    body.vy = Math.max(-PLAYER.terminal, Math.min(PLAYER.terminal, body.vy + PLAYER.gravity * dir * dt));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else if (!(body.onGround && move !== 0 && stepAssist(nx, dir))) body.vx = 0;

    body.landed = 0;
    const ny = body.y + body.vy * dt;
    const wasFalling = body.vy * dir > 0;
    if (!blocked(body.x, ny)) {
      body.y = ny;
      body.onGround = false;
    } else {
      // Land on the far side of the body from gravity: the ground below, or the ceiling above.
      if (wasFalling) {
        body.landed = Math.abs(body.vy);
        body.onGround = true;
        body.coyote = 0.09;
      }
      if (dir > 0) body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      else body.y = Math.ceil(ny) + 0.001;
      body.vy = 0;
    }
    // A block that fell onto the head: work out of it, away from gravity, at most one block.
    for (let i = 0; i < 18 && blocked(body.x, body.y); i += 1) body.y -= dir * 0.1;
    const out = body.y + PLAYER.height < -3 || body.y > world.height + 3;
    return { landed: body.landed > 0, impact: body.landed, out };
  }

  /** Whether a cell is within the player's reach of the body's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, reaches, overlaps, blocked };
}
