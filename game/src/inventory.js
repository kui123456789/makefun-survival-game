// Emberwild — the pack: five slots of gathered goods, a hotbar the number
// keys select, and eating straight from the belt.
import { CONFIG } from './config.js';

// The hotbar draws each good as a colored disc with its initial (emoji
// fonts are not guaranteed on every machine, a shape always renders).
export const SLOT_DEFS = [
  { id: 'wood', label: 'Wood', color: '#8a5a2b' },
  { id: 'stone', label: 'Stone', color: '#8d8d99' },
  { id: 'berry', label: 'Berry', color: '#c94f6d' },
  { id: 'fiber', label: 'Fiber', color: '#c9b458' },
  { id: 'meat', label: 'Meat', color: '#b0563a' },
];

export function createInventory() {
  const counts = {};
  for (const slot of SLOT_DEFS) counts[slot.id] = 0;
  return { counts, selected: 0, fiberTimer: 0 };
}

export function addToInventory(inventory, id, amount) {
  if (!(id in inventory.counts)) return 0;
  inventory.counts[id] += amount;
  return amount;
}

export function countInInventory(inventory, id) {
  return inventory.counts[id] ?? 0;
}

export function hasIngredients(inventory, cost) {
  return Object.entries(cost).every(([id, amount]) => (inventory.counts[id] ?? 0) >= amount);
}

export function spendIngredients(inventory, cost) {
  if (!hasIngredients(inventory, cost)) return false;
  for (const [id, amount] of Object.entries(cost)) inventory.counts[id] -= amount;
  return true;
}

// Grass underfoot slowly yields fiber while the player walks through the meadow.
export function gatherFiberWhileWalking(inventory, moving, dt) {
  if (!moving) return null;
  inventory.fiberTimer += dt;
  if (inventory.fiberTimer >= 6) {
    inventory.fiberTimer = 0;
    inventory.counts.fiber += 1;
    return { type: 'fiber', amount: 1 };
  }
  return null;
}

// Eat the selected slot when it is food. Returns what was eaten, or null.
export function eatSelectedSlot(inventory, player, feedPlayer) {
  const slot = SLOT_DEFS[inventory.selected];
  if (!slot) return null;
  if (slot.id === 'berry' && inventory.counts.berry > 0) {
    inventory.counts.berry -= 1;
    feedPlayer(player, CONFIG.berryFood, CONFIG.berryHeal);
    return { type: 'eat', id: 'berry', label: 'Berry' };
  }
  if (slot.id === 'meat' && inventory.counts.meat > 0) {
    inventory.counts.meat -= 1;
    feedPlayer(player, CONFIG.meatFood, CONFIG.meatHeal);
    return { type: 'eat', id: 'meat', label: 'Cooked Meat' };
  }
  return null;
}

export function selectInventorySlot(inventory, index) {
  if (index >= 0 && index < SLOT_DEFS.length) inventory.selected = index;
}
