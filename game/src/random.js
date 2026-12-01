// Emberwild — small deterministic random helpers. The world is generated from
// one seed so a fresh page always grows the same valley, but gameplay (wolf
// spawns, weather) uses Math.random and stays unpredictable.

// mulberry32: a tiny seeded PRNG.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randomInt(rng, min, max) {
  return Math.floor(randomInRange(rng, min, max + 1));
}

export function pickRandom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function clampNumber(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function angleBetween(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}
