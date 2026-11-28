// All drawing: the turkey, the farmer, the farm and the kitchen, the HUD and
// the screens. Everything is drawn with canvas shapes — no image files.
import { FIELD, PLAYER, RUN, STAGES } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, KIND_FENCE, KIND_HAY, KIND_OVEN, KIND_KNIFE, KIND_PUMPKIN, KIND_CORN, KIND_FEATHER, KIND_PIE, KIND_LETTER } from './world.js';

export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, state) {
  const stage = STAGES[state.stage - 1];
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.55, stage.skyMid);
  g.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun or moon.
  ctx.fillStyle = stage.sun;
  ellipse(ctx, stage.sunX, stage.sunY, 46, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ellipse(ctx, stage.sunX, stage.sunY, 62, 62);
  // Clouds drift with distance.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 340 - state.distance * 0.08) % (FIELD.width + 300) + FIELD.width + 300) % (FIELD.width + 300) - 150;
    const cy = 60 + (i % 3) * 55;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 38, cy + 8, 44, 16);
  }
  // Far hills, then near hills (parallax).
  ctx.fillStyle = stage.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 40) {
    ctx.lineTo(x, FIELD.groundY - 90 - Math.sin((x + state.distance * 0.15) * 0.008) * 46);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 40) {
    ctx.lineTo(x, FIELD.groundY - 34 - Math.sin((x + state.distance * 0.35) * 0.01) * 26);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // Barn silhouette in stage 2, kitchen windows in stage 3.
  if (state.stage === 2) {
    ctx.fillStyle = '#5a2d20';
    const bx = FIELD.width - ((state.distance * 0.5) % 1600) - 200;
    ctx.fillRect(bx, FIELD.groundY - 150, 170, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 14, FIELD.groundY - 150);
    ctx.lineTo(bx + 85, FIELD.groundY - 220);
    ctx.lineTo(bx + 184, FIELD.groundY - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(bx + 66, FIELD.groundY - 96, 38, 54);
  }
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  // Scrolling ground marks.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const off = state.distance % 90;
  for (let x = -off; x < FIELD.width; x += 90) {
    ctx.fillRect(x, FIELD.groundY + 30, 46, 6);
    ctx.fillRect(x + 20, FIELD.groundY + 56, 30, 5);
  }
  // Stage fence posts scrolling past.
  ctx.fillStyle = '#6e4423';
  const foff = state.distance % 220;
  for (let x = -foff; x < FIELD.width; x += 220) {
    ctx.fillRect(x, FIELD.groundY - 64, 10, 64);
    ctx.fillRect(x - 30, FIELD.groundY - 52, 80, 8);
  }
}

function drawTurkey(ctx, state) {
  const p = state.player;
  const x = p.x;
  const y = p.y;
  const sliding = p.sliding;
  const blink = p.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  if (state.dashTime > 0) {
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ellipse(ctx, x + 10, y + 30, 44, 26);
  }
  const legSwing = p.grounded && !sliding ? Math.sin(p.runPhase * 2.4) * 12 : 0;
  const bodyY = sliding ? y + 26 : y + 6 + Math.abs(Math.sin(p.runPhase * 2.4)) * -4;
  // Legs: on the ground they reach the dirt; in the air they tuck up.
  const legEnd = p.grounded ? FIELD.groundY + 2 : bodyY + 46;
  ctx.strokeStyle = '#e07b39';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 26, bodyY + 34);
  ctx.lineTo(x + 26 + legSwing, legEnd);
  ctx.moveTo(x + 42, bodyY + 34);
  ctx.lineTo(x + 42 - legSwing, legEnd);
  ctx.stroke();
  // Tail fan.
  ctx.save();
  ctx.translate(x + 8, bodyY + 14);
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.38);
    ctx.fillStyle = i % 2 === 0 ? '#8a5a2b' : '#6e4423';
    ellipse(ctx, -16, -8, 10, 26);
    ctx.fillStyle = '#c98f2e';
    ellipse(ctx, -16, -24, 5, 8);
    ctx.restore();
  }
  ctx.restore();
  // Body.
  ctx.fillStyle = '#a4713b';
  ellipse(ctx, x + 34, bodyY + 18, 34, 26);
  ctx.fillStyle = '#c98f5e';
  ellipse(ctx, x + 44, bodyY + 26, 20, 14);
  // Wing.
  ctx.fillStyle = '#7a4a22';
  ctx.save();
  ctx.translate(x + 30, bodyY + 16);
  ctx.rotate(sliding ? 0.5 : Math.sin(p.runPhase * 2.4) * 0.25 - 0.2);
  ellipse(ctx, 0, 0, 20, 11);
  ctx.restore();
  // Head + beak + wattle.
  const hy = sliding ? bodyY + 2 : bodyY - 12;
  ctx.fillStyle = '#a4713b';
  ellipse(ctx, x + 58, hy + 6, 13, 12);
  ctx.fillStyle = '#f4a259';
  ctx.beginPath();
  ctx.moveTo(x + 68, hy + 4);
  ctx.lineTo(x + 84, hy + 9);
  ctx.lineTo(x + 68, hy + 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d62828';
  ellipse(ctx, x + 62, hy + 18, 4, 7);
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, x + 62, hy + 2, 2.5, 2.5);
  // Shield ring.
  if (state.shield) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 34, bodyY + 14, 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer(ctx, state) {
  // The farmer stalks in from the left; the closer the gap, the more of him shows.
  const closeness = state.farmerGap / 100;
  const x = -70 + closeness * 130;
  const y = FIELD.groundY - 150;
  const bob = Math.sin(state.time * 9) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs + overalls.
  ctx.fillStyle = '#2b4c7e';
  ctx.fillRect(18, 84, 16, 62);
  ctx.fillRect(44, 84, 16, 62);
  ctx.fillStyle = '#c0392b';
  rr(ctx, 10, 34, 58, 56, 8);
  ctx.fill();
  ctx.fillStyle = '#2b4c7e';
  ctx.fillRect(24, 34, 30, 34);
  // Arms reaching forward.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(60, 52);
  ctx.lineTo(88, 66 + Math.sin(state.time * 9) * 5);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f1c27d';
  ellipse(ctx, 39, 20, 17, 16);
  ctx.fillStyle = '#e9c46a';
  ellipse(ctx, 39, 8, 30, 7);
  ctx.fillRect(24, -14, 30, 20);
  ctx.fillStyle = '#1d1d1d';
  ctx.fillRect(36, 16, 6, 4);
  ctx.fillRect(50, 16, 6, 4);
  ctx.restore();
  // "HE'S COMING" warning when close.
  if (closeness > 0.62 && state.screen === SCREEN_PLAY) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚠ THE FARMER IS RIGHT BEHIND YOU!', 24, 118);
  }
}

function drawObstacle(ctx, o, time) {
  const gy = FIELD.groundY;
  if (o.kind === KIND_FENCE) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, o.y, 8, o.height);
    ctx.fillRect(o.x + 18, o.y, 8, o.height);
    ctx.fillRect(o.x - 6, o.y + 12, 38, 9);
    ctx.fillRect(o.x - 6, o.y + 42, 38, 9);
  } else if (o.kind === KIND_HAY) {
    ctx.fillStyle = '#d9a441';
    rr(ctx, o.x, o.y, o.width, o.height, 14);
    ctx.fill();
    ctx.strokeStyle = '#b07f2a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y + 14 + i * 18);
      ctx.lineTo(o.x + o.width - 8, o.y + 14 + i * 18);
      ctx.stroke();
    }
  } else if (o.kind === KIND_PUMPKIN) {
    ctx.fillStyle = '#e07b39';
    ellipse(ctx, o.x + 29, o.y + 32, 29, 26);
    ctx.fillStyle = '#c25e1e';
    ellipse(ctx, o.x + 29, o.y + 32, 18, 26);
    ctx.fillStyle = '#e07b39';
    ellipse(ctx, o.x + 29, o.y + 32, 8, 26);
    ctx.fillStyle = '#4a7c2e';
    ctx.fillRect(o.x + 25, o.y - 6, 8, 12);
    ctx.fillStyle = '#1d1d1d';
    ellipse(ctx, o.x + 20, o.y + 26, 3, 4);
    ellipse(ctx, o.x + 38, o.y + 26, 3, 4);
  } else if (o.kind === KIND_OVEN) {
    ctx.fillStyle = '#3d3d3d';
    rr(ctx, o.x, o.y, o.width, o.height, 8);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(o.x + 8, o.y + 8, o.width - 16, 22);
    ctx.fillStyle = '#ff9f1c';
    const fl = Math.sin(time * 14 + o.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(o.x + 22, o.y + 8);
    ctx.quadraticCurveTo(o.x + 34, o.y - 26 - fl, o.x + 48, o.y + 8);
    ctx.quadraticCurveTo(o.x + 60, o.y - 18 - fl, o.x + 74, o.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(o.x + 34, o.y + 8);
    ctx.quadraticCurveTo(o.x + 44, o.y - 12 - fl, o.x + 56, o.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.fillRect(o.x + 16, o.y + 46, o.width - 32, 40);
    ctx.fillStyle = '#222';
    ctx.fillRect(o.x + 16, o.y + 46, o.width - 32, 6);
  } else if (o.kind === KIND_KNIFE) {
    // A carving knife on a rope, swaying at head height: slide under it.
    const sway = Math.sin(time * 2.2 + o.phase) * 0.12;
    ctx.save();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(o.x + 11, 0);
    ctx.lineTo(o.x + 11, o.y - 14);
    ctx.stroke();
    ctx.translate(o.x + 11, o.y + 48);
    ctx.rotate(sway);
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.moveTo(-6, -44);
    ctx.lineTo(6, -44);
    ctx.lineTo(8, 30);
    ctx.lineTo(0, 44);
    ctx.lineTo(-8, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-7, -58, 14, 18);
    ctx.restore();
  }
}

function drawPickup(ctx, u, time) {
  const bob = Math.sin(time * 5 + u.phase) * 4;
  const y = u.y + bob;
  if (u.kind === KIND_CORN) {
    ctx.fillStyle = '#ffd166';
    ellipse(ctx, u.x + 15, y + 15, 11, 15);
    ctx.fillStyle = '#e9b949';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(u.x + 9, y + 6 + i * 8);
      ctx.lineTo(u.x + 21, y + 6 + i * 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#4a7c2e';
    ctx.fillRect(u.x + 12, y - 2, 6, 8);
  } else if (u.kind === KIND_FEATHER) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(u.x + 17, y + 17, 9, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e9b949';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(u.x + 17, y + 2);
    ctx.lineTo(u.x + 17, y + 32);
    ctx.stroke();
  } else if (u.kind === KIND_PIE) {
    ctx.fillStyle = '#b5651d';
    ctx.beginPath();
    ctx.moveTo(u.x + 2, y + 26);
    ctx.lineTo(u.x + 32, y + 26);
    ctx.lineTo(u.x + 27, y + 10);
    ctx.lineTo(u.x + 7, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef476f';
    ellipse(ctx, u.x + 17, y + 12, 12, 5);
  } else if (u.kind === KIND_LETTER) {
    ctx.fillStyle = '#06d6a0';
    rr(ctx, u.x, u.y, u.width, u.height, 8);
    ctx.fill();
    ctx.fillStyle = '#073b2e';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.letter, u.x + u.width / 2, u.y + u.height / 2 + 1);
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

export function drawHUD(ctx, state) {
  const stage = ['Farmyard', 'Barn', 'Kitchen'][state.stage - 1];
  ctx.textBaseline = 'alphabetic';
  // Top bar.
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  rr(ctx, 16, 14, 560, 86, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(state.score)}`, 34, 46);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`${state.metres} m  ·  ${stage}  ·  ${Math.round(state.speed)} px/s`, 34, 76);
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < state.lives ? '#ef476f' : 'rgba(255,255,255,0.25)';
    const hx = 470 + i * 34;
    ctx.beginPath();
    ctx.moveTo(hx, 52);
    ctx.bezierCurveTo(hx - 12, 38, hx - 22, 52, hx, 66);
    ctx.bezierCurveTo(hx + 22, 52, hx + 12, 38, hx, 52);
    ctx.fill();
  }
  // Farmer proximity bar (right).
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  rr(ctx, 940, 14, 324, 86, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FARMER', 956, 38);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 956, 48, 292, 14, 7);
  ctx.fill();
  ctx.fillStyle = state.farmerGap > 70 ? '#ef476f' : '#ffd166';
  rr(ctx, 956, 48, Math.max(8, 292 * (state.farmerGap / 100)), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(state.farmerGap > 70 ? 'RUN! He is close!' : 'Outrun the farmer', 956, 84);
  // Pardon letters.
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  rr(ctx, 16, 112, 300, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('PARDON:', 30, 141);
  ['P', 'A', 'R', 'D', 'O', 'N'].forEach((letter, i) => {
    const got = state.letters.includes(letter);
    ctx.fillStyle = got ? '#06d6a0' : 'rgba(255,255,255,0.3)';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(letter, 118 + i * 28, 142);
  });
  // Dash cooldown pip.
  if (state.dashCooldown > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('DASH recharging…', 24, 190);
  }
  // Distance progress to the pardon gate.
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  rr(ctx, 340, 660, 600, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#06d6a0';
  rr(ctx, 340, 660, Math.max(10, 600 * (state.metres / 1500)), 26, 13);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ESCAPE AT 1500 m — ${state.metres} m`, 640, 678);
  ctx.textAlign = 'left';
}

function bigButton(ctx, label, sub) {
  ctx.fillStyle = '#ff9f1c';
  rr(ctx, 490, 470, 300, 74, 16);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  rr(ctx, 490, 470, 300, 74, 16);
  ctx.stroke();
  ctx.fillStyle = '#4a2400';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 640, 516);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(sub, 640, 580);
  }
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, state) {
  drawBackground(ctx, state);
  drawFarmer(ctx, { ...state, farmerGap: 55 });
  // Idle turkey on the ground.
  drawTurkey(ctx, { ...state, player: { ...state.player, y: FIELD.groundY - PLAYER.height, runPhase: 0, grounded: true, sliding: false } });
  ctx.fillStyle = 'rgba(20,12,8,0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('GOBBLE OR GONE', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 34px Georgia, serif';
  ctx.fillText('The Great Turkey Escape', 640, 205);
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Thanksgiving dinner is coming. The farmer is already lacing his boots.', 640, 262);
  ctx.fillText('Jump the fences, slide under the knives, dodge the ovens —', 640, 296);
  ctx.fillText('and collect P-A-R-D-O-N for a presidential pardon!', 640, 330);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('SPACE / CLICK — jump (twice = flutter)    ↓ / S — slide    SHIFT / X — dash', 640, 392);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Corn slows the farmer · Golden feather = shield · Pie = +1 life · R — restart · M — mute', 640, 424);
  bigButton(ctx, '▶  START RUN', state.best > 0 ? `Best escape: ${state.best} m` : 'Reach 1500 m to escape!');
  ctx.textAlign = 'left';
}

export function drawPlay(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  drawFarmer(ctx, state);
  for (const o of state.obstacles) drawObstacle(ctx, o, state.time);
  for (const u of state.pickups) drawPickup(ctx, u, state.time);
  drawTurkey(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(239,71,111,${state.flash})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  drawHUD(ctx, state);
}

export function drawOver(ctx, state) {
  drawBackground(ctx, state);
  if (state.overReason === 'caught') {
    drawFarmer(ctx, { ...state, farmerGap: 96 });
    ctx.fillStyle = 'rgba(20,8,8,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef476f';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', 640, 220);
    ctx.fillStyle = '#fff';
    ctx.font = '28px Georgia, serif';
    ctx.fillText('The farmer got you. Dinner is served… and it is you.', 640, 280);
  } else {
    ctx.fillStyle = 'rgba(8,24,16,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (state.overReason === 'pardoned') {
      ctx.fillStyle = '#06d6a0';
      ctx.font = 'bold 84px system-ui, sans-serif';
      ctx.fillText('PARDONED!', 640, 220);
      ctx.fillStyle = '#fff';
      ctx.font = '28px Georgia, serif';
      ctx.fillText('You collected P-A-R-D-O-N. The President pardons you!', 640, 280);
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('The turkey lives to gobble another day.', 640, 322);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 84px system-ui, sans-serif';
      ctx.fillText('ESCAPED!', 640, 220);
      ctx.fillStyle = '#fff';
      ctx.font = '28px Georgia, serif';
      ctx.fillText('1500 metres! You outran the farmer and the oven.', 640, 280);
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('Tip: collect all six PARDON letters for the pardon ending.', 640, 322);
    }
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`Distance ${state.metres} m   ·   Score ${Math.floor(state.score)}   ·   Best ${state.best} m`, 640, 380);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Letters: ${state.letters.join(' ') || 'none'}`, 640, 416);
  bigButton(ctx, '↻  RUN AGAIN', 'Press R or click');
  ctx.textAlign = 'left';
}

export function draw(ctx, state) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (state.screen === SCREEN_PLAY) drawPlay(ctx, state);
  else drawOver(ctx, state);
}
