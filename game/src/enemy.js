// Emberwild — the night wolves: they gather at the tree line at dusk, circle
// the firelight, and rush anything warm that steps outside it.
import { CONFIG } from './config.js';
import { clampNumber, distanceBetween, angleBetween } from './random.js';
import { isInSafeLight, isInPond } from './world.js';

export function createWolfPack() {
  return { wolves: [], spawnedTonight: 0, spawnTimer: 0 };
}

export function spawnWolf(pack, x, y) {
  const wolf = {
    x,
    y,
    health: CONFIG.wolfHealth,
    speed: CONFIG.wolfSpeed * (0.9 + Math.random() * 0.25),
    state: 'stalk', // stalk → chase → attack → flee
    attackTimer: 0,
    flash: 0,
    knockX: 0,
    knockY: 0,
    howlTimer: 2 + Math.random() * 4,
    howled: false,
    wanderAngle: Math.random() * Math.PI * 2,
  };
  pack.wolves.push(wolf);
  pack.spawnedTonight += 1;
  return wolf;
}

// At dusk the pack slips in from the edges of the map, one at a time.
export function spawnWolvesAtNight(pack, player, isNightNow, dt) {
  if (!isNightNow) {
    pack.spawnedTonight = 0;
    pack.spawnTimer = 0;
    return null;
  }
  const wanted = CONFIG.wolfSpawnPerNight;
  if (pack.spawnedTonight >= wanted) return null;
  pack.spawnTimer -= dt;
  if (pack.spawnTimer > 0) return null;
  pack.spawnTimer = 5 + Math.random() * 4;
  // Enter from a random map edge, away from the player.
  const side = Math.floor(Math.random() * 4);
  let x;
  let y;
  if (side === 0) { x = 60 + Math.random() * (CONFIG.worldWidth - 120); y = 60; }
  else if (side === 1) { x = 60 + Math.random() * (CONFIG.worldWidth - 120); y = CONFIG.worldHeight - 60; }
  else if (side === 2) { x = 60; y = 60 + Math.random() * (CONFIG.worldHeight - 120); }
  else { x = CONFIG.worldWidth - 60; y = 60 + Math.random() * (CONFIG.worldHeight - 120); }
  spawnWolf(pack, x, y);
  return { type: 'wolf-spawned' };
}

export function updateWolves(pack, player, world, dt, onPlayerBitten) {
  const events = [];
  for (const wolf of pack.wolves) {
    if (wolf.health <= 0) continue;
    wolf.flash = Math.max(0, wolf.flash - dt * 4);
    wolf.attackTimer -= dt;
    wolf.howlTimer -= dt;
    if (wolf.howlTimer <= 0 && !wolf.howled) {
      wolf.howled = true;
      events.push({ type: 'wolf-howl', wolf });
    }
    const distToPlayer = distanceBetween(wolf.x, wolf.y, player.x, player.y);
    const playerSafe = isInSafeLight(world, player.x, player.y);
    const fenceNear = nearestFence(world, wolf.x, wolf.y, 70);

    // Knockback from the player's axe shoves the wolf away briefly.
    if (wolf.knockX !== 0 || wolf.knockY !== 0) {
      const ka = angleBetween(wolf.knockX, wolf.knockY, wolf.x, wolf.y);
      wolf.x += Math.cos(ka) * 260 * dt;
      wolf.y += Math.sin(ka) * 260 * dt;
      wolf.knockX = 0;
      wolf.knockY = 0;
    }

    if (!player.alive) {
      wolf.state = 'stalk';
    } else if (fenceNear) {
      // A fence in the way: gnaw at it instead of the player.
      wolf.state = 'attack';
      fenceNear.health -= 14 * dt;
      if (fenceNear.health <= 0) {
        world.structures = world.structures.filter((s) => s !== fenceNear);
        events.push({ type: 'fence-broken', fence: fenceNear });
      }
    } else if (playerSafe && distToPlayer > 190) {
      // The fire holds them: circle the light, waiting for a mistake.
      wolf.state = 'stalk';
      wolf.wanderAngle += dt * 0.7;
      const cx = player.x + Math.cos(wolf.wanderAngle) * 230;
      const cy = player.y + Math.sin(wolf.wanderAngle) * 230;
      moveWolfToward(wolf, cx, cy, wolf.speed * 0.55, world, dt);
    } else if (distToPlayer > 64) {
      wolf.state = 'chase';
      moveWolfToward(wolf, player.x, player.y, wolf.speed, world, dt);
    } else {
      wolf.state = 'attack';
      if (wolf.attackTimer <= 0) {
        wolf.attackTimer = CONFIG.wolfAttackCooldown;
        onPlayerBitten(CONFIG.wolfAttackDamage);
        events.push({ type: 'wolf-bite', wolf });
      }
    }
    wolf.x = clampNumber(wolf.x, 20, CONFIG.worldWidth - 20);
    wolf.y = clampNumber(wolf.y, 20, CONFIG.worldHeight - 20);
  }
  // The dead leave meat behind; the living stay.
  const dead = pack.wolves.filter((w) => w.health <= 0);
  pack.wolves = pack.wolves.filter((w) => w.health > 0);
  for (const wolf of dead) events.push({ type: 'wolf-slain', wolf });
  return events;
}

function nearestFence(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const s of world.structures) {
    if (s.type !== 'fence') continue;
    const d = distanceBetween(x, y, s.x, s.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = s;
    }
  }
  return best;
}

function moveWolfToward(wolf, tx, ty, speed, world, dt) {
  const angle = angleBetween(wolf.x, wolf.y, tx, ty);
  const nextX = wolf.x + Math.cos(angle) * speed * dt;
  const nextY = wolf.y + Math.sin(angle) * speed * dt;
  if (!isInPond(world, nextX, wolf.y)) wolf.x = nextX;
  if (!isInPond(world, wolf.x, nextY)) wolf.y = nextY;
  wolf.facing = angle;
}
