// Neon Tide Pinball — input.js
// Keyboard and mouse input. The flippers read `pressed` every frame, so
// holding a key holds the flipper up; the plunger charges while Space is
// held and fires on release. Nudges are edge-triggered on keydown.
//
//   Z / Left Shift ....... left flipper        / / M / Right Shift ... right flipper
//   Space ................ plunger (hold to charge, release to fire) and start
//   Arrow Left / Right ... nudge the table (three fast nudges = TILT)
//   P .................... pause              Q .................... mute
//   Mouse: click the left half for the left flipper, the right half for
//   the right flipper; the speaker button in the corner toggles mute.

const Input = {
  keys: {},
  leftFlipper: false,
  rightFlipper: false,
  onKey: null, // game.js sets this to receive discrete key actions

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (
        e.code === 'Space' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown'
      ) {
        e.preventDefault();
      }
      if (e.repeat) return;
      this.keys[e.code] = true;
      this.updateFlippers();
      AudioEngine.ensure();
      if (this.onKey) this.onKey(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      this.updateFlippers();
      if (this.onKey) this.onKey(e.code + ':up');
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.updateFlippers();
    });

    // Mouse flippers: press on one half of the canvas for that flipper.
    // A press on the mute button in the corner toggles sound instead.
    canvas.addEventListener('mousedown', (e) => {
      AudioEngine.ensure();
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
      const cy = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
      if (
        cx >= MUTE_BUTTON.x &&
        cx <= MUTE_BUTTON.x + MUTE_BUTTON.w &&
        cy >= MUTE_BUTTON.y &&
        cy <= MUTE_BUTTON.y + MUTE_BUTTON.h
      ) {
        AudioEngine.setMuted(!G.muted);
        return;
      }
      const x = (e.clientX - rect.left) / rect.width;
      if (x < 0.5) this._mouseLeft = true;
      else this._mouseRight = true;
      this.updateFlippers();
      if (this.onKey) this.onKey('MouseFlip');
    });
    window.addEventListener('mouseup', () => {
      this._mouseLeft = false;
      this._mouseRight = false;
      this.updateFlippers();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  updateFlippers() {
    const k = this.keys;
    this.leftFlipper =
      !!k['KeyZ'] || !!k['ShiftLeft'] || !!this._mouseLeft;
    this.rightFlipper =
      !!k['Slash'] || !!k['KeyM'] || !!k['ShiftRight'] || !!this._mouseRight;
  },
};
