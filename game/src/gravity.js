// The gravity switch itself: which way the world pulls, the moment of inversion (a short window
// where the walker hangs weightless), and the words the HUD uses for both. Everything that cares
// about gravity asks here instead of guessing at a sign.
export const GRAVITY_DOWN = 1;
export const GRAVITY_UP = -1;

export function createGravity(sign = GRAVITY_DOWN) {
  const state = { sign, hang: 0, flash: 0 };

  /** Flip the pull and hand the moment back to the hang window. */
  function flip() {
    state.sign = -state.sign;
    state.hang = 0.12;
    state.flash = 1;
    return state.sign;
  }

  /** Advance the cosmetic timers. */
  function update(dt) {
    state.hang = Math.max(0, state.hang - dt);
    state.flash = Math.max(0, state.flash - dt * 1.6);
  }

  function set(next) {
    state.sign = next >= 0 ? GRAVITY_DOWN : GRAVITY_UP;
    state.hang = 0;
    state.flash = 0;
  }

  return {
    state,
    flip,
    update,
    set,
    get sign() {
      return state.sign;
    },
    get weightless() {
      return state.hang > 0;
    },
    /** 0..1, how strong the flip's afterglow is. */
    get flash() {
      return state.flash;
    },
  };
}

/** The word the HUD shows for a pull. */
export function gravityLabel(sign) {
  return sign < 0 ? 'UP' : 'DOWN';
}

/** The one-line promise under the title. */
export const TWIST_LINE = 'Gravity is a switch. Flip it and fall upward onto the upside-down island.';
