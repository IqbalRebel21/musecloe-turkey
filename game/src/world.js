// The simulation: the turkey, the farmer, obstacles, pickups, stages and the
// win/lose rules. Pure logic, no drawing here — render.js draws a state.
import { FIELD, GRAVITY, PLAYER, RUN, FARMER, LIVES, SCORE, SPAWN, LETTER_SPOTS } from './config.js';
import { mulberry32, pick, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_PIE = 'pie';
export const KIND_LETTER = 'letter';
export const EVENT_OVER = 'over';

const LETTERS = ['P', 'A', 'R', 'D', 'O', 'N'];

export function newWorld(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0, // px scrolled
    metres: 0,
    speed: RUN.startSpeed,
    score: 0,
    lives: LIVES.start,
    farmerGap: FARMER.startGap, // 0..100, 100 = caught
    shield: false,
    dashCooldown: 0,
    dashTime: 0,
    stage: 1,
    letters: [],
    letterIndex: 0,
    player: {
      x: PLAYER.x,
      y: FIELD.groundY - PLAYER.height,
      vy: 0,
      width: PLAYER.width,
      height: PLAYER.height,
      grounded: true,
      jumps: 0,
      sliding: false,
      slideTimer: 0,
      runPhase: 0,
      invulnerable: 0,
      dead: false,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    clouds: [],
    nextSpawnX: FIELD.width + 200,
    nextLetterMetres: LETTER_SPOTS[0],
    shake: 0,
    overReason: null, // 'caught' | 'escaped' | 'pardoned'
    overAt: 0,
    best: 0,
    flash: 0,
  };
}

export function stageOf(metres) {
  return Math.min(3, Math.floor(metres / RUN.stageMetres) + 1);
}

function spawnGroup(state) {
  const rng = state.rng;
  const stage = state.stage;
  const x = state.nextSpawnX;
  const roll = rng();
  const kinds = [KIND_FENCE, KIND_HAY];
  if (stage >= 1) kinds.push(KIND_PUMPKIN);
  if (stage >= 2) kinds.push(KIND_OVEN, KIND_KNIFE);
  if (stage >= 3) kinds.push(KIND_OVEN, KIND_KNIFE, KIND_KNIFE);
  const kind = pick(rng, kinds);
  const gy = FIELD.groundY;
  const mk = (k, dx, w, h, y) => ({ kind: k, x: x + dx, y, width: w, height: h, passed: false, vy: 0, phase: rng() * 6.28 });
  if (kind === KIND_FENCE) {
    state.obstacles.push(mk(KIND_FENCE, 0, 26, 78, gy - 78));
    if (roll > 0.55) state.obstacles.push(mk(KIND_FENCE, 130, 26, 78, gy - 78));
  } else if (kind === KIND_HAY) {
    state.obstacles.push(mk(KIND_HAY, 0, 84, 62, gy - 62));
  } else if (kind === KIND_PUMPKIN) {
    state.obstacles.push(mk(KIND_PUMPKIN, 0, 58, 58, gy - 58));
    if (roll > 0.6) state.obstacles.push(mk(KIND_PUMPKIN, 150, 58, 58, gy - 58));
  } else if (kind === KIND_OVEN) {
    state.obstacles.push(mk(KIND_OVEN, 0, 96, 110, gy - 110));
  } else if (kind === KIND_KNIFE) {
    // A carving knife on a rope, hanging at head height: slide under it.
    // Its bottom hangs 40 px above the ground, so a sliding turkey clears it.
    state.obstacles.push(mk(KIND_KNIFE, 0, 22, 90, gy - 130));
    if (roll > 0.5) state.obstacles.push(mk(KIND_KNIFE, 190, 22, 90, gy - 130));
  }
  // Corn arcs over low obstacles, sometimes a feather or a pie.
  if (rng() < 0.75) {
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i += 1) {
      state.pickups.push({ kind: KIND_CORN, x: x + 40 + i * 44, y: gy - 170 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 40, width: 30, height: 30, taken: false, phase: rng() * 6.28 });
    }
  }
  if (rng() < 0.1) state.pickups.push({ kind: KIND_FEATHER, x: x + 60, y: gy - 220, width: 34, height: 34, taken: false, phase: 0 });
  if (rng() < 0.08) state.pickups.push({ kind: KIND_PIE, x: x + 60, y: gy - 120, width: 34, height: 34, taken: false, phase: 0 });
  const gap = SPAWN.minGap + state.speed * SPAWN.gapPerSpeed + range(rng, 0, 260);
  state.nextSpawnX = x + gap;
}

function spawnLetter(state) {
  state.pickups.push({
    kind: KIND_LETTER, letter: LETTERS[state.letterIndex], x: FIELD.width + 120,
    y: FIELD.groundY - 70, width: 40, height: 44, taken: false, phase: 0,
  });
  state.letterIndex += 1;
  state.nextLetterMetres = LETTER_SPOTS[state.letterIndex] ?? Infinity;
}

export function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    state.particles.push({
      x, y, vx: (state.rng() - 0.5) * 320, vy: -state.rng() * 260 - 40,
      life: 0.5 + state.rng() * 0.4, max: 0.9, color, size: 3 + state.rng() * 5,
    });
  }
}

function overlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function playerBox(state) {
  const p = state.player;
  const h = p.sliding ? PLAYER.slideHeight : PLAYER.height;
  return { x: p.x + 8, y: p.y + (PLAYER.height - h), width: p.width - 16, height: h - 4 };
}

export function startRun(state) {
  const seed = state.seed;
  const best = state.best;
  const fresh = newWorld(seed);
  fresh.best = best;
  Object.assign(state, fresh);
  state.screen = SCREEN_PLAY;
}

export function hitObstacle(state, obstacle) {
  const p = state.player;
  if (p.invulnerable > 0) return;
  if (state.shield) {
    state.shield = false;
    p.invulnerable = 1.2;
    state.farmerGap = Math.min(100, state.farmerGap + 6);
    burst(state, p.x + 32, p.y + 20, '#ffd166', 14);
    state.shake = 6;
    return;
  }
  state.lives -= 1;
  state.farmerGap = Math.min(100, state.farmerGap + FARMER.hitPush);
  p.invulnerable = 1.6;
  state.shake = 10;
  state.flash = 0.35;
  burst(state, p.x + 32, p.y + 20, '#ef476f', 18);
  if (state.lives <= 0 || state.farmerGap >= 100) endRun(state, 'caught');
}

export function endRun(state, reason) {
  state.screen = SCREEN_OVER;
  state.overReason = reason;
  state.overAt = state.time;
  state.player.dead = reason === 'caught';
  if (reason === 'escaped' || reason === 'pardoned') {
    state.score += SCORE.stageBonus;
  }
  state.best = Math.max(state.best, state.metres);
}

export function stepWorld(state, dt, input) {
  // input: { jump, slide, dash } — edge-triggered jump/dash, held slide.
  state.time += dt;
  const p = state.player;
  if (state.screen !== SCREEN_PLAY) return;

  // Speed ramps with time alive.
  state.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + state.time * RUN.speedGain);
  const speed = state.dashTime > 0 ? state.speed * 1.7 : state.speed;
  if (state.dashCooldown > 0) state.dashCooldown -= dt;
  if (state.dashTime > 0) state.dashTime -= dt;

  // Player vertical physics.
  if (input.jump) {
    if (p.grounded) {
      p.vy = -PLAYER.jumpSpeed;
      p.grounded = false;
      p.jumps = 1;
      input.didJump = true;
    } else if (p.jumps < 2) {
      p.vy = -PLAYER.flutterSpeed; // flutter-jump: a turkey's second flap
      p.jumps = 2;
      input.didFlutter = true;
    }
  }
  if (input.dash && state.dashCooldown <= 0) {
    state.dashTime = 0.28;
    state.dashCooldown = 1.4;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.dashPushBack);
    input.didDash = true;
  }
  p.vy = Math.min(PLAYER.maxFalls, p.vy + GRAVITY * dt);
  if (input.slide && p.grounded) {
    p.sliding = true;
    p.slideTimer = 0.45;
  }
  if (p.slideTimer > 0) p.slideTimer -= dt;
  else p.sliding = false;
  p.y += p.vy * dt;
  const floorY = FIELD.groundY - PLAYER.height;
  if (p.y >= floorY) {
    p.y = floorY;
    p.vy = 0;
    p.grounded = true;
    p.jumps = 0;
  } else {
    p.grounded = false;
  }
  p.runPhase += dt * (speed / 28);
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (state.flash > 0) state.flash -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);

  // The world scrolls; the turkey stays put.
  const dx = speed * dt;
  state.distance += dx;
  state.metres = Math.floor(state.distance / RUN.pxPerMetre);
  state.score += dt * SCORE.metre * (speed / RUN.startSpeed);
  state.stage = stageOf(state.metres);
  state.farmerGap = Math.min(100, state.farmerGap + FARMER.creepPerSecond * dt);

  // Spawning: the next spawn point scrolls with the world.
  state.nextSpawnX -= dx;
  if (state.nextSpawnX < FIELD.width + 120) spawnGroup(state);
  if (state.metres >= state.nextLetterMetres) spawnLetter(state);

  // Move and cull obstacles and pickups.
  for (const o of state.obstacles) {
    o.x -= dx;
  }
  state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);
  // Pardon letters flutter toward the turkey when close, so a careful
  // runner can collect all six.
  for (const u of state.pickups) {
    u.x -= dx;
    if (u.kind === KIND_LETTER) {
      const cx = p.x + p.width / 2;
      const cy = p.y + PLAYER.height / 2;
      const ux = u.x + u.width / 2;
      const uy = u.y + u.height / 2;
      const dist = Math.hypot(cx - ux, cy - uy);
      if (dist < 560 && dist > 1) {
        u.x += ((cx - ux) / dist) * 900 * dt;
        u.y += ((cy - uy) / dist) * 900 * dt;
      }
    }
  }
  state.pickups = state.pickups.filter((u) => u.x + u.width > -80 && !u.taken);

  // Collisions with obstacles (forgiving hitboxes: shrink 20%).
  const box = playerBox(state);
  for (const o of state.obstacles) {
    if (o.passed) continue;
    const ob = { x: o.x + o.width * 0.12, y: o.y + o.height * 0.1, width: o.width * 0.76, height: o.height * 0.85 };
    if (overlap(box, ob)) {
      o.passed = true;
      hitObstacle(state, o);
      if (state.screen !== SCREEN_PLAY) return;
    }
  }
  // Collisions with pickups.
  for (const u of state.pickups) {
    if (u.taken) continue;
    if (overlap(box, { x: u.x, y: u.y, width: u.width, height: u.height })) {
      u.taken = true;
      if (u.kind === KIND_CORN) {
        state.score += SCORE.corn;
        state.farmerGap = Math.max(0, state.farmerGap - FARMER.cornPushBack);
        burst(state, u.x + 15, u.y + 15, '#ffd166', 8);
        input.didCorn = true;
      } else if (u.kind === KIND_FEATHER) {
        state.shield = true;
        burst(state, u.x + 17, u.y + 17, '#ffd166', 12);
        input.didShield = true;
      } else if (u.kind === KIND_PIE) {
        state.lives = Math.min(LIVES.max, state.lives + 1);
        burst(state, u.x + 17, u.y + 17, '#ef476f', 12);
        input.didHeart = true;
      } else if (u.kind === KIND_LETTER) {
        state.letters.push(u.letter);
        state.score += SCORE.letter;
        burst(state, u.x + 20, u.y + 22, '#06d6a0', 14);
        input.didLetter = true;
      }
    }
  }

  // Particles.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 900 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // Farmer catches up.
  if (state.farmerGap >= 100) { endRun(state, 'caught'); return; }
  // Escape!
  if (state.metres >= RUN.escapeMetres) {
    endRun(state, state.letters.length >= 6 ? 'pardoned' : 'escaped');
  }
}
