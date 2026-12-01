// Emberwild — the valley: trees to chop, rocks to mine, berry bushes to pick,
// ponds to walk around, and the structures the player builds on top of it.
import { CONFIG } from './config.js';
import { mulberry32, randomInRange, randomInt } from './random.js';

export function createWorld(seed = 20261130) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    ponds: [],
    structures: [], // campfires, shelters, fences the player builds
    grassTufts: [],
  };

  const margin = 90;
  const clearOfPonds = (x, y, pad = 70) =>
    world.ponds.every((p) => Math.hypot(x - p.x, y - p.y) > p.r + pad);
  const clearOfSpawn = (x, y) => {
    const cx = CONFIG.worldWidth / 2;
    const cy = CONFIG.worldHeight / 2;
    return Math.hypot(x - cx, y - cy) > 170;
  };
  const scatter = (count, ok) => {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 40) {
      guard++;
      const x = randomInRange(rng, margin, CONFIG.worldWidth - margin);
      const y = randomInRange(rng, margin, CONFIG.worldHeight - margin);
      if (!ok(x, y)) continue;
      placed.push({ x, y });
    }
    return placed;
  };

  world.ponds = scatter(CONFIG.pondCount, (x, y) => {
    const cx = CONFIG.worldWidth / 2;
    const cy = CONFIG.worldHeight / 2;
    return Math.hypot(x - cx, y - cy) > 320;
  }).map((p) => ({ ...p, r: randomInRange(rng, 70, 120) }));

  world.trees = scatter(CONFIG.treeCount, (x, y) => clearOfPonds(x, y, 60) && clearOfSpawn(x, y))
    .map((p) => ({
      ...p,
      kind: 'tree',
      hitsLeft: CONFIG.treeHits,
      size: randomInRange(rng, 0.85, 1.25),
      swayPhase: rng() * Math.PI * 2,
    }));
  world.rocks = scatter(CONFIG.rockCount, (x, y) => clearOfPonds(x, y, 50) && clearOfSpawn(x, y))
    .map((p) => ({
      ...p,
      kind: 'rock',
      hitsLeft: CONFIG.rockHits,
      size: randomInRange(rng, 0.8, 1.3),
    }));
  world.bushes = scatter(CONFIG.bushCount, (x, y) => clearOfPonds(x, y, 50) && clearOfSpawn(x, y))
    .map((p) => ({
      ...p,
      kind: 'bush',
      hitsLeft: CONFIG.bushHits,
      berries: randomInt(rng, 3, 5),
      size: randomInRange(rng, 0.9, 1.2),
    }));
  world.flowers = scatter(CONFIG.flowerCount, (x, y) => clearOfPonds(x, y, 30))
    .map((p) => ({ ...p, color: ['#e86a92', '#f2d16b', '#c9a7eb'][randomInt(rng, 0, 2)] }));
  world.grassTufts = scatter(220, (x, y) => clearOfPonds(x, y, 20))
    .map((p) => ({ ...p, lean: randomInRange(rng, -0.3, 0.3) }));

  return world;
}

// The nearest gatherable node of any kind within reach of (x, y).
export function findGatherTarget(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  const consider = (node, kind) => {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = { node, kind, distance: d };
    }
  };
  for (const tree of world.trees) if (tree.hitsLeft > 0) consider(tree, 'tree');
  for (const rock of world.rocks) if (rock.hitsLeft > 0) consider(rock, 'rock');
  for (const bush of world.bushes) if (bush.hitsLeft > 0 && bush.berries > 0) consider(bush, 'bush');
  return best;
}

// A tree/rock/bush that has been harvested to nothing is removed from the world.
export function pruneDepletedNodes(world) {
  world.trees = world.trees.filter((t) => t.hitsLeft > 0);
  world.rocks = world.rocks.filter((r) => r.hitsLeft > 0);
  world.bushes = world.bushes.filter((b) => b.hitsLeft > 0 && b.berries > 0);
}

// Is (x, y) inside a pond? Ponds block movement.
export function isInPond(world, x, y) {
  return world.ponds.some((p) => Math.hypot(x - p.x, y - p.y) < p.r - 6);
}

// Is (x, y) inside the safe glow of a lit campfire or a shelter?
export function isInSafeLight(world, x, y) {
  for (const s of world.structures) {
    if (s.type === 'campfire' && s.lit) {
      if (Math.hypot(x - s.x, y - s.y) < CONFIG.campfireSafeRadius) return true;
    }
    if (s.type === 'shelter') {
      if (Math.hypot(x - s.x, y - s.y) < CONFIG.shelterSafeRadius) return true;
    }
  }
  return false;
}

// Add a built structure; returns the structure or null when the spot is blocked.
export function placeStructure(world, type, x, y) {
  if (isInPond(world, x, y)) return null;
  if (world.structures.some((s) => Math.hypot(s.x - x, s.y - y) < 56)) return null;
  if (world.trees.some((t) => Math.hypot(t.x - x, t.y - y) < 48)) return null;
  if (world.rocks.some((r) => Math.hypot(r.x - x, r.y - y) < 48)) return null;
  const structure = {
    type,
    x,
    y,
    lit: type === 'campfire',
    health: type === 'fence' ? CONFIG.fenceHealth : Infinity,
    builtAt: Date.now(),
  };
  world.structures.push(structure);
  return structure;
}
