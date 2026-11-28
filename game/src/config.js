// Gobble or Gone — configuration: one place for every number the game tunes by.
// All drawing is in logical pixels on a 1280x720 field; the page scales the canvas.
export const FIELD = { width: 1280, height: 720, groundY: 640 };
export const STEP = 1 / 60;
export const GRAVITY = 2600;
export const PLAYER = {
  x: 220,
  width: 64,
  height: 58,
  slideHeight: 34,
  jumpSpeed: 1100,
  flutterSpeed: 820,
  maxFalls: 1500,
};
export const RUN = {
  startSpeed: 380,
  maxSpeed: 680,
  speedGain: 6, // px/s gained per second alive
  pxPerMetre: 40,
  escapeMetres: 1500,
  stageMetres: 500, // a new stage every 500 m
};
export const FARMER = {
  startGap: 34, // 0..100: how close the farmer is (100 = caught)
  hitPush: 12,
  creepPerSecond: 0.55,
  cornPushBack: 8,
  dashPushBack: 2,
};
export const LIVES = { start: 3, max: 3 };
export const SCORE = { corn: 10, metre: 1, letter: 50, stageBonus: 100 };
export const SPAWN = {
  minGap: 300, // px between obstacle groups, before speed scaling
  gapPerSpeed: 0.5, // extra px of gap per px/s of speed
};
export const LETTER_SPOTS = [200, 450, 700, 950, 1200, 1400]; // metres
export const STAGES = [
  { name: 'Farmyard', skyTop: '#f7b267', skyMid: '#f4845f', skyBottom: '#e3645a', sun: '#fff3b0', sunX: 1120, sunY: 175, hill: '#7a9b4e', hillFar: '#a8b878', ground: '#8a5a2b', groundTop: '#b07a3e' },
  { name: 'Barn', skyTop: '#7b4b8f', skyMid: '#c65d7b', skyBottom: '#f28c6b', sun: '#ffd166', sunX: 150, sunY: 195, hill: '#5d7a3a', hillFar: '#8aa061', ground: '#6e4423', groundTop: '#96683a' },
  { name: 'Kitchen', skyTop: '#1d2340', skyMid: '#3b2d5c', skyBottom: '#7a3b4f', sun: '#ffe9a8', sunX: 1120, sunY: 175, hill: '#2e3a2e', hillFar: '#4a5540', ground: '#4a3220', groundTop: '#6b4a2f' },
];
