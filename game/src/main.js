// Gobble or Gone — the game loop: fixed-step simulation, screens, input and
// sound wiring. With ?shot=<scene>&seed=<n> it renders one deterministic
// screenshot scene instead of starting the title screen.
import { FIELD, STEP } from './config.js';
import { newWorld, startRun, stepWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';
import { draw } from './render.js';
import { bindInput, consumeJump, consumeDash, consumeAny, keys, isMuted, onMuteToggle } from './input.js';
import { sfx, setMuted } from './audio.js';
import { sceneFor } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const state = shot ? sceneFor(shot, seed) : newWorld(seed);
const storedBest = Number(window.localStorage.getItem('gobble-best') || '0') || 0;
state.best = Math.max(state.best, storedBest);

let last = performance.now();
let acc = 0;
let sfxFlags = {};

function playSounds(input) {
  if (input.didJump) sfx.jump();
  if (input.didFlutter) sfx.flutter();
  if (input.didDash) sfx.dash();
  if (input.didCorn) sfx.corn();
  if (input.didLetter) sfx.letter();
  if (input.didShield) sfx.shield();
  if (input.didHeart) sfx.heart();
}

function onOver(reason) {
  window.localStorage.setItem('gobble-best', String(state.best));
  if (reason === 'caught') sfx.caught();
  else if (reason === 'pardoned') sfx.pardoned();
  else sfx.escaped();
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    if (state.screen === SCREEN_TITLE && (consumeAny() || keys.restart)) {
      startRun(state);
    } else if (state.screen === SCREEN_OVER && (consumeAny() || keys.restart)) {
      startRun(state);
    } else if (state.screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        const input = { jump: consumeJump(), slide: keys.slide, dash: consumeDash() };
        const before = state.screen;
        stepWorld(state, STEP, input);
        playSounds(input);
        if (before === SCREEN_PLAY && state.screen === SCREEN_OVER) onOver(state.overReason);
      }
    }
    keys.restart = false;
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}

bindInput(canvas);
onMuteToggle((muted) => setMuted(muted));
setMuted(isMuted());
if (shot) {
  // Screenshot mode: draw the scene once and stop (the frame is the shot).
  draw(ctx, state);
  document.title = `Gobble or Gone — ${shot}`;
} else {
  requestAnimationFrame(frame);
}
