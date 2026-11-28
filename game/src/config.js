// Every tuning number of Upfall in one place: the slice of sky, its blocks, the walker's body and
// speed, and how fast loose blocks answer gravity. Tiles are the unit of length; seconds the unit of
// time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One block on screen, in pixels. */
export const TILE = 24;

/**
 * The world, in tiles: a tall slice of sky. The lower island's face sits near `lowerFace`, the upper
 * island's underside near `upperFace` plus its thickness, and the void above and below ends a run.
 */
export const WORLD = {
  width: 72,
  height: 84,
  lowerFace: 54,
  lowerThickness: 14,
  upperFace: 27,
  upperThickness: 12,
  sunshards: 6,
};

/** Every this many seconds each loose block on the wrong side of gravity falls one tile. */
export const FALL_EVERY = 0.09;

export const AIR = 0;
export const LOAM = 1;
export const STONE = 2;
export const SLATE = 3;
export const SAND = 4;
export const GRAVEL = 5;
export const SUNSHARD = 6;
export const EMBERGLASS = 7;
export const SKYROOT = 8;

/**
 * Each block kind by id: its name, its flat colour, its shadow colour and whether it obeys gravity.
 * Cold blue-grey stone below, warm amber and rose above, one burning mineral in the middle.
 */
export const BLOCKS = [
  { name: 'Air', color: null, shadow: null, loose: false },
  { name: 'Loam', color: '#6a4832', shadow: '#4b3122', loose: false },
  { name: 'Stone', color: '#59647a', shadow: '#3d4659', loose: false },
  { name: 'Slate', color: '#39414f', shadow: '#252b37', loose: false },
  { name: 'Sand', color: '#c9a46b', shadow: '#9a7748', loose: true },
  { name: 'Gravel', color: '#7d7f8c', shadow: '#5a5c68', loose: true },
  { name: 'Sunshard', color: '#ffb84d', shadow: '#c47a1f', loose: false },
  { name: 'Emberglass', color: '#c86a63', shadow: '#8d4340', loose: false },
  { name: 'Skyroot', color: '#7c5a72', shadow: '#553c4f', loose: false },
];

/** The blocks the walker can place, in hotbar order (keys 1 to 4). */
export const HOTBAR = [LOAM, STONE, SAND, GRAVEL];

/** The walker: a narrow body, a good jump, and gravity that pulls hard. */
export const PLAYER = { width: 0.78, height: 1.7, speed: 6.4, jump: 11.6, gravity: 34, terminal: 30, reach: 4.6 };

