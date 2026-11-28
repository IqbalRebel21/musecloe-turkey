// Keyboard, mouse and touch input, kept in one place so the game loop only
// reads plain flags: jumpPressed, slideHeld, dashPressed, anyPressed, muted.
export const keys = { jump: false, slide: false, dash: false, restart: false };

let jumpQueued = false;
let dashQueued = false;
let anyQueued = false;
let muted = false;
const muteListeners = new Set();

export function queueJump() { jumpQueued = true; anyQueued = true; }
export function queueDash() { dashQueued = true; anyQueued = true; }
export function consumeJump() { const v = jumpQueued; jumpQueued = false; return v; }
export function consumeDash() { const v = dashQueued; dashQueued = false; return v; }
export function consumeAny() { const v = anyQueued; anyQueued = false; return v; }
export function isMuted() { return muted; }
export function onMuteToggle(fn) { muteListeners.add(fn); }

function toggleMute() {
  muted = !muted;
  for (const fn of muteListeners) fn(muted);
}

export function bindInput(canvas) {
  const down = (e) => {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); queueJump(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); keys.slide = true; }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') { e.preventDefault(); queueDash(); }
    else if (e.code === 'KeyR') { keys.restart = true; }
    else if (e.code === 'KeyM') { toggleMute(); }
  };
  const up = (e) => {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.slide = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    queueJump();
  });
  // Touch swipe down slides, swipe up jumps, tap jumps.
  let touchY = null;
  canvas.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (touchY === null) return;
    const dy = e.changedTouches[0].clientY - touchY;
    if (dy > 40) keys.slide = true;
    else queueJump();
    touchY = null;
    setTimeout(() => { keys.slide = false; }, 350);
  }, { passive: true });
}
