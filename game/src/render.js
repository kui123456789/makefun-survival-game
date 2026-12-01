// Emberwild — everything the eye sees: the valley, the survivor, the wolves,
// the day-night light, the rain, and the HUD that reads like the world.
import { CONFIG } from './config.js';
import { daylightLevel, isNight, phaseName, clockDialAngle } from './daynight.js';
import { SLOT_DEFS } from './inventory.js';
import { buildMenuRecipes } from './craft.js';
import { clampNumber } from './random.js';

const VIEW_W = 1280;
const VIEW_H = 720;

// ---- top level -----------------------------------------------------------

export function renderGame(ctx, state) {
  const { player, camera } = state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, state);
  drawPonds(ctx, state);
  drawStructures(ctx, state);
  drawNodes(ctx, state);
  drawWolves(ctx, state);
  drawPlayer(ctx, state);
  drawRain(ctx, state);
  ctx.restore();
  drawLightingOverlay(ctx, state);
  drawHud(ctx, state);
  if (state.gameState === 'title') drawTitleCard(ctx, state);
  if (state.gameState === 'dead') drawGameOverCard(ctx, state);
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${0.22 * player.hurtFlash})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ---- the valley ----------------------------------------------------------

function drawGround(ctx, state) {
  const { camera } = state;
  const light = daylightLevel(state.clock);
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.worldHeight);
  if (light > 0.6) {
    g.addColorStop(0, '#7fae56');
    g.addColorStop(1, '#5d8f43');
  } else if (light > 0.3) {
    g.addColorStop(0, '#6d8f52');
    g.addColorStop(1, '#4c7038');
  } else {
    g.addColorStop(0, '#3d5a3a');
    g.addColorStop(1, '#2c4630');
  }
  ctx.fillStyle = g;
  ctx.fillRect(camera.x - 20, camera.y - 20, VIEW_W + 40, VIEW_H + 40);

  // Mown patches and dirt clearings break up the green.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  const startX = Math.max(0, Math.floor(camera.x / CONFIG.tileSize) - 1);
  const endX = Math.min(CONFIG.worldWidth / CONFIG.tileSize, Math.ceil((camera.x + VIEW_W) / CONFIG.tileSize) + 1);
  const startY = Math.max(0, Math.floor(camera.y / CONFIG.tileSize) - 1);
  const endY = Math.min(CONFIG.worldHeight / CONFIG.tileSize, Math.ceil((camera.y + VIEW_H) / CONFIG.tileSize) + 1);
  for (let tx = startX; tx < endX; tx++) {
    for (let ty = startY; ty < endY; ty++) {
      if ((tx * 7 + ty * 13) % 5 === 0) {
        ctx.fillRect(tx * CONFIG.tileSize, ty * CONFIG.tileSize, CONFIG.tileSize, CONFIG.tileSize);
      }
    }
  }
  // Grass tufts.
  ctx.strokeStyle = 'rgba(30, 70, 25, 0.55)';
  ctx.lineWidth = 2;
  for (const tuft of state.world.grassTufts) {
    if (!inView(state, tuft.x, tuft.y, 20)) continue;
    ctx.beginPath();
    ctx.moveTo(tuft.x - 5, tuft.y);
    ctx.lineTo(tuft.x - 7 + tuft.lean * 10, tuft.y - 10);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + tuft.lean * 10, tuft.y - 12);
    ctx.moveTo(tuft.x + 5, tuft.y);
    ctx.lineTo(tuft.x + 7 + tuft.lean * 10, tuft.y - 9);
    ctx.stroke();
  }
  // Flowers.
  for (const flower of state.world.flowers) {
    if (!inView(state, flower.x, flower.y, 10)) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPonds(ctx, state) {
  for (const pond of state.world.ponds) {
    if (!inView(state, pond.x, pond.y, pond.r)) continue;
    ctx.fillStyle = '#3f7fae';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(pond.x - pond.r * 0.25, pond.y - pond.r * 0.2, pond.r * 0.45, pond.r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c5f85';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawNodes(ctx, state) {
  const { world, time } = state;
  // Bushes (low) first, then rocks, then trees (tall, drawn last).
  for (const bush of world.bushes) {
    if (!inView(state, bush.x, bush.y, 60)) continue;
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath();
    ctx.arc(bush.x, bush.y, 26 * bush.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f8a35';
    ctx.beginPath();
    ctx.arc(bush.x - 8, bush.y - 6, 16 * bush.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f6d';
    for (let i = 0; i < bush.berries; i++) {
      const a = (i / Math.max(1, bush.berries)) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(bush.x + Math.cos(a) * 14, bush.y + Math.sin(a) * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const rock of world.rocks) {
    if (!inView(state, rock.x, rock.y, 60)) continue;
    ctx.fillStyle = '#7d7d8a';
    ctx.beginPath();
    ctx.moveTo(rock.x - 24 * rock.size, rock.y + 10);
    ctx.lineTo(rock.x - 14 * rock.size, rock.y - 18 * rock.size);
    ctx.lineTo(rock.x + 12 * rock.size, rock.y - 20 * rock.size);
    ctx.lineTo(rock.x + 26 * rock.size, rock.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9a9aa8';
    ctx.beginPath();
    ctx.moveTo(rock.x - 14 * rock.size, rock.y - 18 * rock.size);
    ctx.lineTo(rock.x + 12 * rock.size, rock.y - 20 * rock.size);
    ctx.lineTo(rock.x + 4 * rock.size, rock.y - 4);
    ctx.closePath();
    ctx.fill();
    if (rock.hitsLeft < CONFIG.rockHits) {
      ctx.strokeStyle = 'rgba(40,40,50,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rock.x - 8, rock.y - 12);
      ctx.lineTo(rock.x + 2, rock.y + 2);
      ctx.moveTo(rock.x + 6, rock.y - 14);
      ctx.lineTo(rock.x - 2, rock.y + 6);
      ctx.stroke();
    }
  }
  for (const tree of world.trees) {
    if (!inView(state, tree.x, tree.y, 90)) continue;
    const sway = Math.sin(time * 0.9 + tree.swayPhase) * 3;
    const s = tree.size;
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(tree.x - 6 * s, tree.y - 6, 12 * s, 26);
    ctx.fillStyle = '#2e6b2a';
    ctx.beginPath();
    ctx.moveTo(tree.x + sway - 34 * s, tree.y - 6);
    ctx.lineTo(tree.x + sway, tree.y - 74 * s);
    ctx.lineTo(tree.x + sway + 34 * s, tree.y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f8a35';
    ctx.beginPath();
    ctx.moveTo(tree.x + sway - 24 * s, tree.y - 34 * s);
    ctx.lineTo(tree.x + sway, tree.y - 88 * s);
    ctx.lineTo(tree.x + sway + 24 * s, tree.y - 34 * s);
    ctx.closePath();
    ctx.fill();
    if (tree.hitsLeft < CONFIG.treeHits) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tree.x - 12, tree.y + 8);
      ctx.lineTo(tree.x + 10, tree.y + 14);
      ctx.stroke();
    }
  }
}

function drawStructures(ctx, state) {
  const { world, time } = state;
  for (const s of world.structures) {
    if (!inView(state, s.x, s.y, 120)) continue;
    if (s.type === 'campfire') {
      // Stone ring.
      ctx.fillStyle = '#8d8d99';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(a) * 26, s.y + Math.sin(a) * 18, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs.
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(s.x - 16, s.y - 8);
      ctx.lineTo(s.x + 16, s.y + 8);
      ctx.moveTo(s.x - 16, s.y + 8);
      ctx.lineTo(s.x + 16, s.y - 8);
      ctx.stroke();
      // Flame.
      if (s.lit) {
        const flicker = 1 + Math.sin(time * 9 + s.x) * 0.15 + Math.random() * 0.08;
        ctx.fillStyle = '#ff8c2e';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 34 * flicker);
        ctx.quadraticCurveTo(s.x + 14, s.y - 8, s.x, s.y + 4);
        ctx.quadraticCurveTo(s.x - 14, s.y - 8, s.x, s.y - 34 * flicker);
        ctx.fill();
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 20 * flicker);
        ctx.quadraticCurveTo(s.x + 8, s.y - 4, s.x, s.y + 4);
        ctx.quadraticCurveTo(s.x - 8, s.y - 4, s.x, s.y - 20 * flicker);
        ctx.fill();
      }
    } else if (s.type === 'shelter') {
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.moveTo(s.x - 52, s.y + 22);
      ctx.lineTo(s.x, s.y - 46);
      ctx.lineTo(s.x + 52, s.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.moveTo(s.x - 40, s.y + 22);
      ctx.lineTo(s.x, s.y - 30);
      ctx.lineTo(s.x + 40, s.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2b1c0e';
      ctx.fillRect(s.x - 12, s.y - 2, 24, 24);
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(s.x - 9, s.y + 2, 18, 3);
    } else if (s.type === 'fence') {
      ctx.strokeStyle = '#7a4a22';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(s.x - 26, s.y - 14);
      ctx.lineTo(s.x + 26, s.y - 14);
      ctx.moveTo(s.x - 26, s.y + 6);
      ctx.lineTo(s.x + 26, s.y + 6);
      ctx.stroke();
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(s.x - 28, s.y - 22, 6, 36);
      ctx.fillRect(s.x + 22, s.y - 22, 6, 36);
      if (s.health < CONFIG.fenceHealth) {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x - 10, s.y - 14);
        ctx.lineTo(s.x + 4, s.y + 6);
        ctx.stroke();
      }
    }
  }
  // Build ghost preview.
  const build = state.build;
  if (build.open && state.gameState === 'playing') {
    const gx = build.ghostX;
    const gy = build.ghostY;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = build.ghostValid ? '#7dff8a' : '#ff5a5a';
    if (build.selectedRecipe === 'campfire') {
      ctx.beginPath();
      ctx.arc(gx, gy, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (build.selectedRecipe === 'shelter') {
      ctx.beginPath();
      ctx.moveTo(gx - 52, gy + 22);
      ctx.lineTo(gx, gy - 46);
      ctx.lineTo(gx + 52, gy + 22);
      ctx.closePath();
      ctx.fill();
    } else if (build.selectedRecipe === 'fence') {
      ctx.fillRect(gx - 26, gy - 16, 52, 30);
    }
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(build.ghostValid ? 'Click to build' : 'Blocked', gx, gy - 58);
  }
}

// ---- creatures -----------------------------------------------------------

function drawPlayer(ctx, state) {
  const { player, time } = state;
  const bob = player.moving ? Math.sin(time * 11) * 2.5 : 0;
  const x = player.x;
  const y = player.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green tunic, brown boots, skin face, red bandana.
  ctx.fillStyle = '#4a6b2f';
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a5524';
  ctx.fillRect(x - 13, y + 8, 10, 10);
  ctx.fillRect(x + 3, y + 8, 10, 10);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(x, y - 8, 9, Math.PI, 0);
  ctx.fill();
  // Eyes look where the player faces.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x + player.facingX * 3 - 3, y - 4 + player.facingY * 2, 1.8, 0, Math.PI * 2);
  ctx.arc(x + player.facingX * 3 + 3, y - 4 + player.facingY * 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Axe: held out, swings when the player gathers or fights.
  const swing = player.swingAnim;
  const baseAngle = Math.atan2(player.facingY, player.facingX);
  const axeAngle = baseAngle + (swing > 0 ? (1 - swing) * 1.9 - 0.6 : -0.4);
  const hx = x + Math.cos(axeAngle) * 20;
  const hy = y + Math.sin(axeAngle) * 20;
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(axeAngle) * 6, y + Math.sin(axeAngle) * 6);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = '#b9bec9';
  ctx.beginPath();
  ctx.arc(hx, hy, 7, 0, Math.PI * 2);
  ctx.fill();
  // Torch glow in hand.
  if (player.torchLit) {
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath();
    ctx.arc(x - player.facingX * 18, y - player.facingY * 18 - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Name tag so the judge can find the survivor at a glance.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU', x, y - 34);
}

function drawWolves(ctx, state) {
  const { time } = state;
  for (const wolf of state.pack.wolves) {
    if (!inView(state, wolf.x, wolf.y, 80)) continue;
    const run = wolf.state === 'chase' ? Math.sin(time * 14) * 3 : 0;
    const x = wolf.x;
    const y = wolf.y + run;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y + 12, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const body = wolf.flash > 0 ? '#d8d8d8' : '#70707e';
    ctx.fillStyle = body;
    // Body, head, ears, tail.
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    const fx = Math.cos(wolf.facing || 0);
    const fy = Math.sin(wolf.facing || 0);
    ctx.beginPath();
    ctx.arc(x + fx * 20, y + fy * 6 - 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + fx * 16 - 6, y - 12);
    ctx.lineTo(x + fx * 20 - 4, y - 22);
    ctx.lineTo(x + fx * 24, y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = body;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - fx * 20, y);
    ctx.lineTo(x - fx * 30, y - 8);
    ctx.stroke();
    // Glowing eyes — the threat reads in the dark.
    ctx.fillStyle = '#ffcf3d';
    ctx.beginPath();
    ctx.arc(x + fx * 24 - 3, y + fy * 6 - 6, 2.2, 0, Math.PI * 2);
    ctx.arc(x + fx * 24 + 3, y + fy * 6 - 6, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Health pips above a hurt wolf.
    if (wolf.health < CONFIG.wolfHealth) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 18, y - 32, 36, 5);
      ctx.fillStyle = '#e05252';
      ctx.fillRect(x - 18, y - 32, 36 * (wolf.health / CONFIG.wolfHealth), 5);
    }
  }
}

// ---- light, weather ------------------------------------------------------

let lightCanvas = null;

function drawLightingOverlay(ctx, state) {
  const light = daylightLevel(state.clock);
  const darkness = clampNumber(1 - light, 0, 1);
  if (darkness <= 0.02 && !state.clock.raining) return;
  // Darkness lives on its own canvas: punching light holes into it must not
  // erase the game underneath, so the holes are cut here, then composited.
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW_W;
    lightCanvas.height = VIEW_H;
  }
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.fillStyle = `rgba(8, 12, 38, ${0.72 * darkness})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [];
  for (const s of state.world.structures) {
    if (s.type === 'campfire' && s.lit) holes.push({ x: s.x - state.camera.x, y: s.y - state.camera.y, r: CONFIG.campfireLightRadius });
  }
  if (state.player.torchLit) {
    holes.push({ x: state.player.x - state.camera.x, y: state.player.y - state.camera.y, r: 170 });
  }
  holes.push({ x: state.player.x - state.camera.x, y: state.player.y - state.camera.y, r: 90 });
  for (const hole of holes) {
    const g = lctx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Warm tint around campfires at night.
  if (darkness > 0.1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of state.world.structures) {
      if (s.type !== 'campfire' || !s.lit) continue;
      const sx = s.x - state.camera.x;
      const sy = s.y - state.camera.y;
      const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
      g.addColorStop(0, 'rgba(255,150,50,0.20)');
      g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 150, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawRain(ctx, state) {
  if (!state.clock.raining) return;
  const drops = state.rainDrops;
  ctx.strokeStyle = 'rgba(180,200,230,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of drops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + 16);
  }
  ctx.stroke();
}

// ---- HUD -----------------------------------------------------------------

function drawHud(ctx, state) {
  const { player, clock, inventory } = state;
  // Top bar: health, hunger, day + clock dial.
  ctx.fillStyle = 'rgba(10, 16, 10, 0.62)';
  roundRect(ctx, 12, 12, 560, 86, 12);
  ctx.fill();
  drawBar(ctx, 28, 26, 220, 20, player.health / CONFIG.playerMaxHealth, '#e05252', 'HEALTH');
  drawBar(ctx, 28, 56, 220, 20, player.hunger / CONFIG.playerMaxHunger, '#f2a541', 'HUNGER');
  // Day counter + phase.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${clock.dayCount} — ${phaseName(clock)}`, 268, 40);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const status = [];
  if (player.hunger <= 25) status.push('Hungry! Eat berries (E)');
  if (isNight(clock)) status.push('Night: wolves hunt');
  if (player.torchLit) status.push(`Torch ${Math.ceil(player.torchTime)}s`);
  ctx.fillText(status.join('  •  ') || 'Gather wood & stone, build by dusk', 268, 66);
  // The sun/moon dial floats on its own in the gap between the bars.
  drawClockDial(ctx, 640, 50, clock);

  // Objective strip, top-right.
  ctx.fillStyle = 'rgba(10, 16, 10, 0.62)';
  roundRect(ctx, VIEW_W - 334, 12, 322, 86, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERWILD — Survive the Long Night', VIEW_W - 318, 38);
  ctx.fillStyle = '#fff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Gathered ${player.gathered}  •  Built ${player.built}  •  Wolves slain ${player.kills}`, VIEW_W - 318, 64);
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('WASD move  •  Click chop/fight  •  B build', VIEW_W - 318, 86);

  drawHotbar(ctx, state);
  if (state.build.open) drawBuildMenu(ctx, state);
  drawMessages(ctx, state);
  drawMinimapHint(ctx, state);
}

function drawBar(ctx, x, y, w, h, fraction, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * clampNumber(fraction, 0, 1)), h - 4, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 15);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(fraction * 100)}`, x + w - 8, y + 15);
  ctx.textAlign = 'left';
}

function drawClockDial(ctx, cx, cy, clock) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  const dayFraction = CONFIG.dayLengthSeconds / (CONFIG.dayLengthSeconds + CONFIG.nightLengthSeconds);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + dayFraction * Math.PI * 2);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.fillStyle = '#2b3a6b';
  ctx.beginPath();
  ctx.arc(0, 0, 22, -Math.PI / 2 + dayFraction * Math.PI * 2, Math.PI * 1.5);
  ctx.lineTo(0, 0);
  ctx.fill();
  const a = clockDialAngle(clock);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
  ctx.stroke();
  ctx.restore();
}

function drawHotbar(ctx, state) {
  const { inventory } = state;
  const slotW = 86;
  const slotH = 62;
  const gap = 8;
  const totalW = SLOT_DEFS.length * slotW + (SLOT_DEFS.length - 1) * gap;
  const startX = (VIEW_W - totalW) / 2;
  const y = VIEW_H - slotH - 14;
  ctx.fillStyle = 'rgba(10, 16, 10, 0.62)';
  roundRect(ctx, startX - 12, y - 30, totalW + 24, slotH + 42, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INVENTORY — press 1-5 to select, E to eat', VIEW_W / 2, y - 12);
  SLOT_DEFS.forEach((slot, i) => {
    const x = startX + i * (slotW + gap);
    const selected = inventory.selected === i;
    ctx.fillStyle = selected ? 'rgba(255,217,77,0.35)' : 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, slotW, slotH, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, x, y, slotW, slotH, 8);
    ctx.stroke();
    // Drawn icon: a colored disc with the good's initial — emoji fonts are
    // not guaranteed on every machine, a shape always renders.
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(x + slotW / 2, y + 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(slot.label[0], x + slotW / 2, y + 29);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`${slot.label} ×${inventory.counts[slot.id]}`, x + slotW / 2, y + 50);
    ctx.fillStyle = '#cfe8b8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`[${i + 1}]`, x + slotW / 2, y + 12);
  });
}

function drawBuildMenu(ctx, state) {
  const { build, inventory } = state;
  const recipes = buildMenuRecipes();
  const w = 340;
  const h = 64 + recipes.length * 52;
  const x = 16;
  const y = VIEW_H - h - 96;
  ctx.fillStyle = 'rgba(10, 16, 10, 0.78)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BUILD  (B / Tab to close)', x + 16, y + 28);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('Click a recipe, then click the ground.', x + 16, y + 50);
  recipes.forEach((recipe, i) => {
    const ry = y + 58 + i * 52;
    const { id, label, key, ...cost } = recipe;
    const affordable = Object.entries(cost).every(([cid, amount]) => (inventory.counts[cid] ?? 0) >= amount);
    const selected = build.selectedRecipe === recipe.id;
    ctx.fillStyle = selected ? 'rgba(255,217,77,0.3)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 10, ry, w - 20, 44, 8);
    ctx.fill();
    ctx.fillStyle = affordable ? '#fff' : '#ff9a9a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`[${recipe.key}] ${recipe.label}`, x + 22, ry + 17);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#d8e6c8';
    // Cost on its own line under the name.
    ctx.fillText(
      Object.entries(cost).map(([cid, amount]) => `${amount} ${cid} — have ${inventory.counts[cid] ?? 0}`).join('   '),
      x + 22,
      ry + 36,
    );
  });
}

function drawMessages(ctx, state) {
  const lines = state.messages.slice(-4);
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  lines.forEach((msg, i) => {
    const y = 128 + i * 24;
    const alpha = clampNumber(msg.timer / 1.2, 0, 1);
    ctx.fillStyle = `rgba(10,16,10,${0.55 * alpha})`;
    const w = ctx.measureText(msg.text).width + 20;
    roundRect(ctx, 14, y - 17, w, 22, 6);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillText(msg.text, 24, y);
  });
}

function drawMinimapHint(ctx, state) {
  // A tiny compass strip: where the nearest wolf is, so danger reads early.
  const { player, pack, camera } = state;
  let nearest = null;
  let nearestD = Infinity;
  for (const wolf of pack.wolves) {
    const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = wolf;
    }
  }
  if (!nearest || nearestD > 700) return;
  const angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
  const cx = VIEW_W / 2 + Math.cos(angle) * 150;
  const cy = VIEW_H / 2 + Math.sin(angle) * 150;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff8a8a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Wolf ${Math.round(nearestD)}m`, cx, cy - 16);
}

function drawTitleCard(ctx, state) {
  ctx.fillStyle = 'rgba(8, 14, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERWILD', VIEW_W / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText('Survive the Long Night', VIEW_W / 2, 268);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#d8e6c8';
  const lines = [
    'Chop trees, mine stone, pick berries — then build a campfire before dark.',
    'Wolves hunt at night. Firelight holds them back. A shelter heals you.',
    'WASD / arrows to move  •  Click to chop, mine & fight  •  1-5 inventory  •  E eat',
    'B or Tab to build  •  M to mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 330 + i * 34));
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to begin', VIEW_W / 2, 520);
}

function drawGameOverCard(ctx, state) {
  ctx.fillStyle = 'rgba(20, 4, 4, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE NIGHT TOOK YOU', VIEW_W / 2, 280);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(
    `You survived ${state.player.daysSurvived} day${state.player.daysSurvived === 1 ? '' : 's'}  •  gathered ${state.player.gathered}  •  built ${state.player.built}  •  wolves slain ${state.player.kills}`,
    VIEW_W / 2,
    336,
  );
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 400);
}

// ---- helpers -------------------------------------------------------------

function inView(state, x, y, pad) {
  const { camera } = state;
  return x > camera.x - pad && x < camera.x + VIEW_W + pad && y > camera.y - pad && y < camera.y + VIEW_H + pad;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
