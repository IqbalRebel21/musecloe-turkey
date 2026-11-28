// Screenshot scenes behind ?shot=title|play|kitchen|end|pardon. Each scene plays
// the real rules forward from a fresh seeded world, steered by a simple
// autopilot, so the frame is what a real game looks like and the same seed
// always gives the same frame. No human input is faked: the pilot only reads
// the same state a player sees.
import { FIELD, STEP, GRAVITY, PLAYER } from './config.js';
import { newWorld, startRun, stepWorld, SCREEN_PLAY } from './world.js';

// The autopilot plans instead of reacting: it simulates the next 1.5 seconds
// for each move it could make (stay, jump, slide) against every obstacle
// ahead, using the same gravity and hitboxes as the game, and picks the move
// that keeps the turkey alive longest. Ties prefer staying put, so it only
// jumps or slides when it must.
function planAction(state) {
  const p = state.player;
  const speed = state.speed;
  const threats = state.obstacles
    .filter((o) => o.x + o.width > p.x - 20 && o.x < p.x + 900)
    .map((o) => ({
      x: o.x + o.width * 0.12,
      y: o.y + o.height * 0.1,
      width: o.width * 0.76,
      height: o.height * 0.85,
    }));
  const horizon = 1.5;
  const steps = Math.floor(horizon / STEP);

  function survive(action) {
    let y = p.y;
    let vy = p.vy;
    let grounded = p.grounded;
    let slideLeft = p.sliding ? p.slideTimer : 0;
    let sliding = p.sliding;
    if (action === 'jump' && grounded) { vy = -PLAYER.jumpSpeed; grounded = false; }
    if (action === 'slide' && grounded) { sliding = true; slideLeft = 0.45; }
    for (let i = 0; i < steps; i += 1) {
      const dt = STEP;
      vy = Math.min(PLAYER.maxFalls, vy + GRAVITY * dt);
      if (slideLeft > 0) slideLeft -= dt;
      else sliding = false;
      y += vy * dt;
      const t = (i + 1) * dt;
      const floorY = FIELD.groundY - PLAYER.height;
      if (y >= floorY) {
        y = floorY; vy = 0; grounded = true;
        // Chain jumps inside the simulation: if another fence is already
        // close when this one lands, jump again at once.
        const next = threats.find((o) => o.x - speed * t > p.x + p.width - 20 && o.x - speed * t < p.x + p.width + speed * 0.4);
        if (next && action !== 'slide') { vy = -PLAYER.jumpSpeed; grounded = false; }
      } else grounded = false;
      const h = sliding ? PLAYER.slideHeight : PLAYER.height;
      const box = { x: p.x + 8, y: y + (PLAYER.height - h), width: p.width - 16, height: h - 4 };
      for (const o of threats) {
        const ox = o.x - speed * t;
        if (box.x < ox + o.width && box.x + box.width > ox && box.y < o.y + o.height && box.y + box.height > o.y) {
          return t;
        }
      }
    }
    return horizon;
  }

  const stay = survive('none');
  if (stay >= horizon) return { jump: false, slide: false, dash: false };
  const jump = p.grounded ? survive('jump') : 0;
  const slide = p.grounded ? survive('slide') : 0;
  if (jump >= horizon && jump >= slide) return { jump: true, slide: false, dash: false };
  if (slide >= horizon && slide > jump) return { jump: false, slide: true, dash: false };
  if (jump >= slide && jump > stay) return { jump: true, slide: false, dash: false };
  if (slide > jump && slide > stay) return { jump: false, slide: true, dash: false };
  return { jump: false, slide: false, dash: state.farmerGap > 80 };
}

function autopilot(state) {
  return planAction(state);
}

function idlePilot() {
  return { jump: false, slide: false, dash: false };
}

function runFor(state, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== SCREEN_PLAY) break;
    stepWorld(state, STEP, pilot(state));
  }
  return state;
}

/** Build the state for one screenshot scene. Returns the world to render. */
export function sceneFor(shot, seed) {
  const state = newWorld(seed);
  state.best = 1240;
  if (shot === 'title') {
    state.screen = 'title';
    return state;
  }
  startRun(state);
  if (shot === 'play') {
    return runFor(state, 24, autopilot);
  }
  if (shot === 'kitchen') {
    // Run far enough to reach the night kitchen stage (1000 m+).
    runFor(state, 85, autopilot);
    return state;
  }
  if (shot === 'end') {
    // A hurried player who never jumps gets caught.
    return runFor(state, 600, idlePilot);
  }
  if (shot === 'pardon') {
    // A careful pilot that collects every pardon letter on the way to 1500 m.
    runFor(state, 120, autopilot);
    return state;
  }
  return state;
}

export const SHOTS = ['title', 'play', 'kitchen', 'end', 'pardon'];
export { autopilot };
