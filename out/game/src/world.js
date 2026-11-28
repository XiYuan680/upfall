// The world of Upfall: a tall slice of sky holding two floating landmasses. A lower island of loam,
// stone and slate, and an upper island hanging upside-down above it, its underside studded with the
// rare sunshard. Between them is open air. Loose blocks (sand, gravel) fall toward whichever way
// gravity points, so flipping gravity makes the sky rain upward.
import {
  AIR, EMBERGLASS, FALL_EVERY, GRAVEL, LOAM, SAND, SKYROOT, SLATE, STONE, SUNSHARD, WORLD,
} from './config.js';

/** Smooth 0..1 ramp used to shape both islands' rims. */
const ramp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    sunshards: [],
    beacon: { x: Math.floor(w / 2) + 9, y: 0 },
    spawn: { x: Math.floor(w / 2) - 8, y: 0 },
    lowerTop: new Int16Array(w),
    lowerBottom: new Int16Array(w),
    upperTop: new Int16Array(w),
    upperBottom: new Int16Array(w),
    fallClock: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => {
    const id = get(x, y);
    return id !== AIR;
  };

  /** Rough ground height for one island column: a wandering walk clamped to a band. */
  function ridge(min, max, step) {
    let v = (min + max) / 2;
    const out = [];
    for (let x = 0; x < w; x += 1) {
      v += (random() - 0.5) * step;
      v = Math.max(min, Math.min(max, v));
      out.push(Math.round(v));
    }
    return out;
  }

  /** The pair of faces (top then bottom) of a lens-shaped island, thickest at its middle. */
  function lens(faces, thickness, overhang) {
    const cx = w / 2;
    const half = w / 2 - 2;
    const tops = [];
    const bottoms = [];
    for (let x = 0; x < w; x += 1) {
      const d = Math.abs(x - cx) / half;
      const body = 1 - ramp(d);
      const top = faces[x];
      // The rim thins to a single block of lip, so each island ends in a clean point of rock.
      const bottom = top + Math.max(1, Math.round(thickness * body) - Math.round(overhang * (1 - body)));
      tops.push(top);
      bottoms.push(bottom);
    }
    return { tops, bottoms };
  }

  function generate() {
    cells.fill(AIR);
    state.sunshards.length = 0;
    state.fallClock = 0;

    // Lower island: the ground you walk on.
    const lowerFaces = ridge(WORLD.lowerFace - 2, WORLD.lowerFace + 2, 1.4);
    const lower = lens(lowerFaces, WORLD.lowerThickness, 3);
    for (let x = 0; x < w; x += 1) {
      const top = lower.tops[x];
      const bottom = lower.bottoms[x];
      state.lowerTop[x] = top;
      state.lowerBottom[x] = bottom;
      for (let y = top; y <= bottom; y += 1) {
        const depth = y - top;
        let id = LOAM;
        if (depth > 2) id = STONE;
        if (depth > 7) id = SLATE;
        if (depth === bottom - top) id = SLATE;
        set(x, y, id);
      }
      // A soft loam crown with loose grit scattered over it.
      if (random() < 0.16 && bottom - top > 4) set(x, top, random() < 0.5 ? SAND : GRAVEL);
    }
    // Emberglass veins: warm glass that glows through the stone.
    for (let vein = 0; vein < 14; vein += 1) {
      let vx = 4 + Math.floor(random() * (w - 8));
      let vy = lower.tops[vx] + 3 + Math.floor(random() * 5);
      for (let step = 0; step < 4 + Math.floor(random() * 3); step += 1) {
        if (get(vx, vy) === STONE || get(vx, vy) === SLATE) set(vx, vy, EMBERGLASS);
        vx += Math.floor(random() * 3) - 1;
        vy += Math.floor(random() * 3);
      }
    }
    // Sand and gravel pockets, the loose blocks that will rain upward when gravity flips.
    for (let pocket = 0; pocket < 11; pocket += 1) {
      const cx = 4 + Math.floor(random() * (w - 8));
      const cy = lower.tops[cx] + 1 + Math.floor(random() * 5);
      const loose = random() < 0.55 ? SAND : GRAVEL;
      for (let dy = 0; dy < 3; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (random() < 0.75 && get(cx + dx, cy + dy) !== AIR) set(cx + dx, cy + dy, loose);
        }
      }
    }

    // Upper island: the same lens turned over, hanging in the sky.
    const upperFaces = ridge(WORLD.upperFace - 2, WORLD.upperFace + 2, 1.4);
    const upper = lens(upperFaces, WORLD.upperThickness, 3);
    for (let x = 0; x < w; x += 1) {
      const below = upper.bottoms[x];
      const top = upper.tops[x];
      state.upperTop[x] = top;
      state.upperBottom[x] = below;
      for (let y = top; y <= below; y += 1) {
        const depth = below - y;
        let id = SKYROOT;
        if (depth < 2) id = SLATE;
        if (depth > 6) id = STONE;
        set(x, y, id);
      }
    }
    // Hanging roots and grit beneath the upper island.
    for (let x = 2; x < w - 2; x += 1) {
      const below = state.upperBottom[x];
      if (random() < 0.2 && below - state.upperTop[x] > 3) set(x, below + 1, SKYROOT);
    }
    // Sunshards: buried in the upper island's underside, spread across its width.
    for (let shard = 0; shard < WORLD.sunshards; shard += 1) {
      const cx = Math.round(((shard + 0.5) / WORLD.sunshards) * (w - 14)) + 7;
      const face = state.upperBottom[Math.max(0, Math.min(w - 1, cx))];
      let px = cx;
      let py = face - Math.floor(random() * 2);
      // Each shard sits in a little alcove so it reads as a find, not a wall.
      set(px, py, SUNSHARD);
      set(px - 1, py + 1, AIR);
      set(px, py + 1, AIR);
      set(px + 1, py + 1, AIR);
      state.sunshards.push({ x: px, y: py });
    }
    // Clear the sky around the beacon's pedestal.
    const bx = state.beacon.x;
    const top = state.lowerTop[bx];
    state.beacon.y = top - 1;
    for (let dy = -3; dy < 0; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) set(bx + dx, top + dy, AIR);
    }
    state.spawn.x = state.beacon.x - 9;
  }

  /** Dig a cell; returns the block that was there, or AIR when nothing could be dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || !inside(x, y)) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Place block `id` in an empty cell; false when the cell is taken. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The twist made concrete: every loose block with air on its gravity side drops one cell toward
   * gravity. With gravity flipped the whole sky rains upward. Returns how many blocks moved.
   */
  function settle(dt, gravity) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    const dir = gravity >= 0 ? 1 : -1;
    let fell = 0;
    if (dir > 0) {
      for (let y = h - 2; y >= 0; y -= 1) {
        for (let x = 0; x < w; x += 1) {
          if (!LOOSE[get(x, y)]) continue;
          if (get(x, y + 1) === AIR) {
            set(x, y + 1, get(x, y));
            set(x, y, AIR);
            fell += 1;
          }
        }
      }
    } else {
      for (let y = 1; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          if (!LOOSE[get(x, y)]) continue;
          if (get(x, y - 1) === AIR) {
            set(x, y - 1, get(x, y));
            set(x, y, AIR);
            fell += 1;
          }
        }
      }
    }
    return fell;
  }

  /** The lower island's surface in column x: the top of the lowest solid run (h - 1 when none). */
  function topAt(x) {
    let y = h - 1;
    while (y > 0 && !solid(x, y)) y -= 1;
    while (y > 0 && solid(x, y - 1)) y -= 1;
    return y;
  }

  /** The upper island's underside in column x: the bottom of the highest solid run (0 when none). */
  function bottomAt(x) {
    let y = 0;
    while (y < h - 1 && !solid(x, y)) y += 1;
    while (y < h - 1 && solid(x, y + 1)) y += 1;
    return y;
  }

  generate();
  return { state, get, set, solid, dig, place, settle, topAt, bottomAt, generate, width: w, height: h };
}

/** The blocks that obey gravity: sand and gravel. */
const LOOSE = { [SAND]: true, [GRAVEL]: true };
