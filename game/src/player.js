// Emberwild — the survivor: movement, hunger, health, the axe swing, and
// what happens when a wolf's teeth (or an empty stomach) find them.
import { CONFIG } from './config.js';
import { clampNumber, distanceBetween } from './random.js';
import { isInPond, findGatherTarget } from './world.js';
import { isDown } from './input.js';

export function createPlayer() {
  return {
    x: CONFIG.worldWidth / 2,
    y: CONFIG.worldHeight / 2,
    facingX: 0,
    facingY: 1,
    moving: false,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    swingTimer: 0, // counts down between axe swings
    swingAnim: 0, // 0..1 progress of the visible swing
    hurtFlash: 0, // red vignette timer after taking damage
    torchLit: false, // a lit torch lights the player's steps at night
    torchTime: 0, // seconds of torchlight left
    alive: true,
    daysSurvived: 0,
    kills: 0,
    gathered: 0,
    built: 0,
  };
}

export function movePlayer(player, input, world, dt) {
  if (!player.alive) return;
  let dx = 0;
  let dy = 0;
  if (isDown(input, 'left')) dx -= 1;
  if (isDown(input, 'right')) dx += 1;
  if (isDown(input, 'up')) dy -= 1;
  if (isDown(input, 'down')) dy += 1;
  player.moving = dx !== 0 || dy !== 0;
  if (!player.moving) return;
  const len = Math.hypot(dx, dy);
  dx /= len;
  dy /= len;
  player.facingX = dx;
  player.facingY = dy;
  const speed = CONFIG.playerSpeed;
  const nextX = player.x + dx * speed * dt;
  const nextY = player.y + dy * speed * dt;
  // Slide along pond edges instead of sticking: try each axis separately.
  if (!isInPond(world, nextX, player.y)) player.x = nextX;
  if (!isInPond(world, player.x, nextY)) player.y = nextY;
  player.x = clampNumber(player.x, 24, CONFIG.worldWidth - 24);
  player.y = clampNumber(player.y, 24, CONFIG.worldHeight - 24);
}

// Hunger drains; an empty stomach drains health. Returns 'starving' while it bites.
export function drainHunger(player, dt) {
  if (!player.alive) return null;
  player.hunger = clampNumber(player.hunger - CONFIG.hungerDrainPerSecond * dt, 0, CONFIG.playerMaxHunger);
  if (player.hunger <= 0) {
    damagePlayer(player, CONFIG.starveDamagePerSecond * dt, 'hunger');
    return 'starving';
  }
  return null;
}

export function damagePlayer(player, amount, source) {
  if (!player.alive) return;
  player.health -= amount;
  player.hurtFlash = 1;
  if (player.health <= 0) {
    player.health = 0;
    player.alive = false;
  }
  return source;
}

export function healPlayer(player, amount) {
  if (!player.alive) return;
  player.health = clampNumber(player.health + amount, 0, CONFIG.playerMaxHealth);
}

export function feedPlayer(player, food, heal) {
  if (!player.alive) return;
  player.hunger = clampNumber(player.hunger + food, 0, CONFIG.playerMaxHunger);
  healPlayer(player, heal);
}

// Cooldown and swing animation tick in the main loop (see main.js); this
// function only decides what one swing hits. Returns an event, or null.
export function swingAxe(player, world, wolves) {
  if (player.swingTimer > 0 || !player.alive) return null;
  player.swingTimer = CONFIG.attackCooldown;
  player.swingAnim = 1;

  // Wolves first — self-defence beats firewood.
  let nearestWolf = null;
  let nearestWolfDistance = CONFIG.attackRange;
  for (const wolf of wolves) {
    if (wolf.health <= 0) continue;
    const d = distanceBetween(player.x, player.y, wolf.x, wolf.y);
    if (d < nearestWolfDistance) {
      nearestWolfDistance = d;
      nearestWolf = wolf;
    }
  }
  if (nearestWolf) {
    nearestWolf.health -= CONFIG.attackDamage;
    nearestWolf.flash = 1;
    nearestWolf.knockX = player.x;
    nearestWolf.knockY = player.y;
    return { type: 'hit-wolf', wolf: nearestWolf, killed: nearestWolf.health <= 0 };
  }

  const target = findGatherTarget(world, player.x, player.y, CONFIG.gatherRange);
  if (!target) return { type: 'swing-air' };
  target.node.hitsLeft -= 1;
  player.gathered += 1;
  if (target.kind === 'tree') return { type: 'chop', node: target.node, depleted: target.node.hitsLeft <= 0 };
  if (target.kind === 'rock') return { type: 'mine', node: target.node, depleted: target.node.hitsLeft <= 0 };
  if (target.kind === 'bush') {
    target.node.berries -= 1;
    return { type: 'pick', node: target.node, depleted: target.node.hitsLeft <= 0 };
  }
  return { type: 'swing-air' };
}
