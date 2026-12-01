// Emberwild — crafting and building: campfire, shelter and fence, plus the
// torch the player lights from wood and fiber. Building spends inventory and
// places a structure on the ground through the build ghost.
import { CONFIG } from './config.js';
import { hasIngredients, spendIngredients } from './inventory.js';
import { placeStructure } from './world.js';

export function createBuildState() {
  return {
    open: false, // build menu visible
    selectedRecipe: 'campfire',
    ghostX: 0,
    ghostY: 0,
    ghostValid: false,
    message: '',
    messageTimer: 0,
  };
}

export function buildMenuRecipes() {
  return Object.entries(CONFIG.recipes).map(([id, recipe]) => ({ id, ...recipe }));
}

export function canAffordRecipe(inventory, recipeId) {
  const recipe = CONFIG.recipes[recipeId];
  if (!recipe) return false;
  const { label, key, ...cost } = recipe;
  return hasIngredients(inventory, cost);
}

// Try to build the selected recipe at (x, y). Returns an event for the log.
// A torch is carried, not placed: lighting it spends the same ingredients.
export function tryBuild(build, inventory, world, player, recipeId, x, y) {
  if (recipeId === 'torch') {
    const lit = lightTorch(inventory);
    if (!lit) return { type: 'build-failed', reason: 'Need 1 wood + 1 fiber for a torch.' };
    player.torchLit = true;
    player.torchTime = 90;
    return { type: 'torch-lit' };
  }
  const recipe = CONFIG.recipes[recipeId];
  if (!recipe) return { type: 'build-failed', reason: 'Unknown recipe.' };
  const { label, key, ...cost } = recipe;
  if (!hasIngredients(inventory, cost)) {
    return { type: 'build-failed', reason: `Not enough materials for a ${label}.` };
  }
  const structure = placeStructure(world, recipeId, x, y);
  if (!structure) {
    return { type: 'build-failed', reason: 'No room to build there.' };
  }
  spendIngredients(inventory, cost);
  player.built += 1;
  return { type: 'built', recipeId, label, structure };
}

// A torch is carried, not placed: it lights the player's steps at night.
export function lightTorch(inventory) {
  const { label, key, ...cost } = CONFIG.recipes.torch;
  if (!hasIngredients(inventory, cost)) return null;
  spendIngredients(inventory, cost);
  return { type: 'torch-lit' };
}

// Where the ghost preview sits: a fixed reach in front of the player, or the mouse.
export function updateBuildGhost(build, player, mouseWorldX, mouseWorldY, world) {
  const dx = mouseWorldX - player.x;
  const dy = mouseWorldY - player.y;
  const dist = Math.hypot(dx, dy);
  const reach = 110;
  if (dist <= reach) {
    build.ghostX = mouseWorldX;
    build.ghostY = mouseWorldY;
  } else {
    build.ghostX = player.x + (dx / dist) * reach;
    build.ghostY = player.y + (dy / dist) * reach;
  }
  const blocked =
    world.structures.some((s) => Math.hypot(s.x - build.ghostX, s.y - build.ghostY) < 56) ||
    world.trees.some((t) => Math.hypot(t.x - build.ghostX, t.y - build.ghostY) < 48) ||
    world.rocks.some((r) => Math.hypot(r.x - build.ghostX, r.y - build.ghostY) < 48);
  build.ghostValid = !blocked;
}
