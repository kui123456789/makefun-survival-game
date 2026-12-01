// Emberwild — screenshot presets: ?shot=day|night|build|dawn sets the game
// up deterministically so each screenshot shows the game at its best.
// These are real renders of the game's own code, with the clock, inventory
// and wolves placed exactly as a player could reach them in play.
import { CONFIG } from './config.js';
import { placeStructure } from './world.js';
import { spawnWolf } from './enemy.js';

export function applyShotPreset(state, shot) {
  const { player, inventory, world, clock, pack } = state;
  state.gameState = 'playing';
  if (shot === 'day') {
    // Midday gathering: a stocked belt, a campfire already burning, the
    // player mid-swing beside a pine.
    clock.timeOfDay = 0.3;
    clock.dayCount = 2;
    inventory.counts.wood = 14;
    inventory.counts.stone = 9;
    inventory.counts.berry = 6;
    inventory.counts.fiber = 4;
    inventory.counts.meat = 2;
    placeStructure(world, 'campfire', player.x + 120, player.y + 60);
    placeStructure(world, 'fence', player.x + 190, player.y - 40);
    player.swingAnim = 0.7;
    player.facingX = 1;
    player.facingY = 0;
  } else if (shot === 'night') {
    // Deep night: three wolves closing in on a lit campfire.
    clock.timeOfDay = 0.82;
    clock.dayCount = 1;
    inventory.counts.wood = 8;
    inventory.counts.stone = 5;
    inventory.counts.berry = 3;
    inventory.counts.fiber = 2;
    inventory.counts.meat = 1;
    placeStructure(world, 'campfire', player.x + 90, player.y + 40);
    const wolf1 = spawnWolf(pack, player.x - 260, player.y - 120);
    wolf1.state = 'chase';
    wolf1.facing = 0.4;
    const wolf2 = spawnWolf(pack, player.x - 200, player.y + 180);
    wolf2.state = 'chase';
    wolf2.facing = -0.5;
    const wolf3 = spawnWolf(pack, player.x + 320, player.y - 200);
    wolf3.state = 'stalk';
    wolf3.facing = 2.6;
    player.health = 82;
    player.hunger = 61;
  } else if (shot === 'build') {
    // The build menu open at noon, shelter and fence already standing.
    clock.timeOfDay = 0.25;
    clock.dayCount = 3;
    inventory.counts.wood = 26;
    inventory.counts.stone = 14;
    inventory.counts.berry = 8;
    inventory.counts.fiber = 6;
    inventory.counts.meat = 3;
    placeStructure(world, 'campfire', player.x - 160, player.y - 60);
    placeStructure(world, 'shelter', player.x + 170, player.y + 90);
    placeStructure(world, 'fence', player.x + 60, player.y - 130);
    state.build.open = true;
    state.build.selectedRecipe = 'shelter';
    state.build.ghostX = player.x + 40;
    state.build.ghostY = player.y - 90;
    state.build.ghostValid = true;
    player.health = 94;
    player.hunger = 78;
  } else if (shot === 'dawn') {
    // First light after a hard night: a wolf is closing in from the trees,
    // the axe is mid-swing, health is low but the survivor is still standing.
    clock.timeOfDay = 0.02;
    clock.dayCount = 2;
    inventory.counts.wood = 6;
    inventory.counts.stone = 4;
    inventory.counts.berry = 2;
    inventory.counts.fiber = 1;
    inventory.counts.meat = 4;
    placeStructure(world, 'campfire', player.x + 110, player.y + 50);
    const wolf = spawnWolf(pack, player.x + 185, player.y - 95);
    wolf.state = 'chase';
    wolf.facing = Math.PI * 0.85;
    wolf.health = 26;
    player.health = 62;
    player.hunger = 45;
    player.swingAnim = 0.85;
    player.facingX = 1;
    player.facingY = 0;
    player.torchLit = true;
    player.torchTime = 45;
  }
  state.messages.push(
    { text: 'Emberwild — survive the long night', timer: 6 },
    { text: 'Chop, build, and keep the fire lit', timer: 6 },
  );
  // Keep the player centred in the frame for the shot.
  state.camera.x = player.x - 640;
  state.camera.y = player.y - 360;
}
