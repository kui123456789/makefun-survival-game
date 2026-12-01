// Emberwild — tuning constants. One place for every number the game balances on.
export const CONFIG = {
  // World
  worldWidth: 2600,
  worldHeight: 1900,
  tileSize: 64,
  treeCount: 46,
  rockCount: 26,
  bushCount: 22,
  flowerCount: 60,
  pondCount: 3,

  // Player
  playerSpeed: 205, // px per second
  playerRadius: 16,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSecond: 0.55, // hunger slowly falls; empty hunger eats health
  starveDamagePerSecond: 2.2,
  gatherRange: 92,
  attackRange: 78,
  attackDamage: 34,
  attackCooldown: 0.38, // seconds between axe swings

  // Day / night — one full day is 150 s: 95 s of daylight, 55 s of night.
  dayLengthSeconds: 95,
  nightLengthSeconds: 55,

  // Wolves
  wolfHealth: 60,
  wolfSpeed: 132,
  wolfAttackDamage: 9,
  wolfAttackCooldown: 0.9,
  wolfSpawnPerNight: 4,
  wolfMeatDrop: 2,

  // Resources
  treeWoodYield: 3,
  treeHits: 3,
  rockStoneYield: 3,
  rockHits: 3,
  bushBerryYield: 2,
  bushHits: 1,

  // Crafting / building
  recipes: {
    campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1' },
    shelter: { wood: 12, stone: 4, label: 'Shelter', key: '2' },
    fence: { wood: 2, label: 'Fence', key: '3' },
    torch: { wood: 1, fiber: 1, label: 'Torch', key: '4' },
  },
  campfireLightRadius: 260,
  campfireSafeRadius: 210, // wolves will not enter this ring
  shelterHealPerSecond: 1.6,
  shelterSafeRadius: 170,
  fenceHealth: 40,

  // Eating
  berryFood: 22,
  berryHeal: 4,
  meatFood: 38,
  meatHeal: 8,

  // Weather
  rainChancePerDay: 0.45,
};

// Costs shown in the build menu, derived from the recipes above.
export function recipeCostText(recipe) {
  return Object.entries(recipe)
    .filter(([k]) => k !== 'label' && k !== 'key')
    .map(([k, v]) => `${v} ${k}`)
    .join(' + ');
}
