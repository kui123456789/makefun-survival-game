// Emberwild — the game loop: wire input to the player, the clock to the
// wolves, and every event to a sound and a line in the message log.
import { CONFIG } from './config.js';
import { createWorld, pruneDepletedNodes, isInSafeLight } from './world.js';
import { createPlayer, movePlayer, drainHunger, damagePlayer, healPlayer, feedPlayer, swingAxe } from './player.js';
import { createDayNight, advanceDayNight, isNight, daylightLevel } from './daynight.js';
import { createInventory, addToInventory, gatherFiberWhileWalking, eatSelectedSlot, selectInventorySlot } from './inventory.js';
import { createBuildState, buildMenuRecipes, tryBuild, updateBuildGhost } from './craft.js';
import { createWolfPack, spawnWolvesAtNight, updateWolves } from './enemy.js';
import {
  createAudio, unlockAudio, playChopSound, playMineSound, playPickupSound, playEatSound,
  playBuildSound, playHurtSound, playWolfHowl, playWolfBiteSound, playDawnChime,
  playDuskDrone, playFireCrackle, playGameOverSound, toggleMute,
} from './audio.js';
import { createInput, attachInputListeners, isDown, wasPressed, endFrameInput } from './input.js';
import { renderGame } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  world: createWorld(20261130),
  player: createPlayer(),
  inventory: createInventory(),
  clock: createDayNight(),
  pack: createWolfPack(),
  build: createBuildState(),
  audio: createAudio(),
  input: createInput(),
  camera: { x: 0, y: 0 },
  messages: [],
  gameState: 'title', // title → playing → dead
  time: 0,
  rainDrops: [],
  fireCrackleTimer: 0,
  lastFrame: performance.now(),
};

attachInputListeners(state.input, canvas);

function pushMessage(text) {
  state.messages.push({ text, timer: 5 });
  if (state.messages.length > 6) state.messages.shift();
}

function screenToWorld(sx, sy) {
  return { x: sx + state.camera.x, y: sy + state.camera.y };
}

function updateCamera(dt) {
  const targetX = state.player.x - 640;
  const targetY = state.player.y - 360;
  // Ease the camera toward the player so it never snaps.
  state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 6);
  state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 6);
  state.camera.x = Math.max(-40, Math.min(CONFIG.worldWidth - 1240, state.camera.x));
  state.camera.y = Math.max(-40, Math.min(CONFIG.worldHeight - 680, state.camera.y));
}

function handleSwingEvent(event) {
  const { player, inventory, audio } = state;
  if (!event) return;
  if (event.type === 'chop') {
    addToInventory(inventory, 'wood', CONFIG.treeWoodYield);
    playChopSound(audio);
    pushMessage(`+${CONFIG.treeWoodYield} wood${event.depleted ? ' — tree felled!' : ''}`);
  } else if (event.type === 'mine') {
    addToInventory(inventory, 'stone', CONFIG.rockStoneYield);
    playMineSound(audio);
    pushMessage(`+${CONFIG.rockStoneYield} stone${event.depleted ? ' — rock broken!' : ''}`);
  } else if (event.type === 'pick') {
    addToInventory(inventory, 'berry', CONFIG.bushBerryYield);
    playPickupSound(audio);
    pushMessage(`+${CONFIG.bushBerryYield} berries${event.depleted ? ' — bush picked clean' : ''}`);
  } else if (event.type === 'hit-wolf') {
    playChopSound(audio);
    if (event.killed) {
      player.kills += 1;
      addToInventory(inventory, 'meat', CONFIG.wolfMeatDrop);
      playPickupSound(audio);
      pushMessage(`Wolf slain! +${CONFIG.wolfMeatDrop} meat`);
    } else {
      pushMessage('You hit the wolf!');
    }
  }
  pruneDepletedNodes(state.world);
}

function update(dt) {
  const { input, player, clock } = state;
  state.time += dt;
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 2.5);
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.swingAnim = Math.max(0, player.swingAnim - dt * 3.2);
  for (const msg of state.messages) msg.timer -= dt;
  state.messages = state.messages.filter((m) => m.timer > 0);

  // Global keys, available on every screen.
  if (wasPressed(input, 'KeyM')) {
    const muted = toggleMute(state.audio);
    pushMessage(muted ? 'Sound muted (M)' : 'Sound on (M)');
  }

  if (state.gameState === 'title') {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Space') || input.clicked) {
      unlockAudio(state.audio);
      state.gameState = 'playing';
      pushMessage('Day 1 — gather wood and stone before dark!');
    }
    updateCamera(dt);
    return;
  }

  if (state.gameState === 'dead') {
    if (wasPressed(input, 'KeyR')) restartGame();
    updateCamera(dt);
    return;
  }

  // --- playing ---
  unlockAudio(state.audio);
  const mouseWorld = screenToWorld(input.mouseX, input.mouseY);
  input.mouseWorldX = mouseWorld.x;
  input.mouseWorldY = mouseWorld.y;

  // Clock and weather.
  const phaseEvent = advanceDayNight(clock, dt);
  if (phaseEvent === 'dusk') {
    playDuskDrone(state.audio);
    pushMessage('Dusk — wolves will come. Light a fire!');
  }
  if (phaseEvent === 'dawn') {
    playDawnChime(state.audio);
    player.daysSurvived = clock.dayCount - 1;
    pushMessage(`Day ${clock.dayCount} — you survived the night!`);
    if (clock.raining) pushMessage('Rain today — the fire still burns.');
  }

  // Rain drops drift down the screen.
  if (clock.raining) {
    if (state.rainDrops.length < 90) {
      state.rainDrops.push({ x: Math.random() * 1280, y: -20, speed: 520 + Math.random() * 200 });
    }
  } else {
    state.rainDrops = [];
  }
  for (const drop of state.rainDrops) {
    drop.y += drop.speed * dt;
    drop.x -= 60 * dt;
    if (drop.y > 740) {
      drop.y = -20;
      drop.x = Math.random() * 1280;
    }
  }

  // Movement and hunger.
  movePlayer(player, input, state.world, dt);
  const fiber = gatherFiberWhileWalking(state.inventory, player.moving, dt);
  if (fiber) pushMessage('+1 fiber (tall grass)');
  drainHunger(player, dt);
  if (!player.alive) {
    state.gameState = 'dead';
    playGameOverSound(state.audio);
    return;
  }
  // Shelter heals; a lit campfire warms a cold, hungry survivor a little.
  if (isInSafeLight(state.world, player.x, player.y) && isNight(clock)) {
    healPlayer(player, 0.5 * dt);
  }
  const shelter = state.world.structures.find(
    (s) => s.type === 'shelter' && Math.hypot(s.x - player.x, s.y - player.y) < CONFIG.shelterSafeRadius,
  );
  if (shelter) healPlayer(player, CONFIG.shelterHealPerSecond * dt);
  if (player.torchLit) {
    player.torchTime -= dt;
    if (player.torchTime <= 0) {
      player.torchLit = false;
      pushMessage('Your torch burned out.');
    }
  }

  // Campfire crackle now and then.
  state.fireCrackleTimer -= dt;
  if (state.fireCrackleTimer <= 0) {
    state.fireCrackleTimer = 0.6 + Math.random() * 1.4;
    if (state.world.structures.some((s) => s.type === 'campfire' && s.lit)) playFireCrackle(state.audio);
  }

  // Hotbar and eating.
  for (let i = 0; i < 5; i++) {
    if (wasPressed(input, `Digit${i + 1}`)) selectInventorySlot(state.inventory, i);
  }
  if (wasPressed(input, 'KeyE')) {
    const eaten = eatSelectedSlot(state.inventory, player, feedPlayer);
    if (eaten) {
      playEatSound(state.audio);
      pushMessage(`Ate ${eaten.label} — hunger restored.`);
    } else {
      pushMessage('Nothing to eat in the selected slot.');
    }
  }

  // Build mode.
  if (wasPressed(input, 'KeyB') || wasPressed(input, 'Tab')) {
    state.build.open = !state.build.open;
  }
  if (state.build.open) {
    updateBuildGhost(state.build, player, mouseWorld.x, mouseWorld.y, state.world);
    for (const recipe of buildMenuRecipes()) {
      if (wasPressed(input, `Digit${recipe.key}`)) state.build.selectedRecipe = recipe.id;
    }
  }

  // Mouse: build when the menu is open, swing the axe otherwise. The build
  // spot is the mouse position this frame, not the one snapshotted at the
  // mousedown event (which can predate the last mouse move).
  if (input.clicked) {
    if (state.build.open) {
      const result = tryBuild(state.build, state.inventory, state.world, player, state.build.selectedRecipe, mouseWorld.x, mouseWorld.y);
      if (result.type === 'built') {
        playBuildSound(state.audio);
        pushMessage(`${result.label} built!`);
      } else if (result.type === 'torch-lit') {
        playBuildSound(state.audio);
        pushMessage('Torch lit — it burns for 90 seconds.');
      } else {
        pushMessage(result.reason);
      }
    } else {
      const event = swingAxe(player, state.world, state.pack.wolves, dt);
      handleSwingEvent(event);
    }
  }
  // Space also swings the axe (keyboard-only players).
  if (wasPressed(input, 'Space')) {
    const event = swingAxe(player, state.world, state.pack.wolves, dt);
    handleSwingEvent(event);
  }

  // Wolves.
  const spawnEvent = spawnWolvesAtNight(state.pack, player, isNight(clock), dt);
  if (spawnEvent) pushMessage('Something howls in the dark…');
  const wolfEvents = updateWolves(state.pack, player, state.world, dt, (damage) => {
    damagePlayer(player, damage, 'wolf');
    playHurtSound(state.audio);
    if (!player.alive) {
      state.gameState = 'dead';
      playGameOverSound(state.audio);
    }
  });
  for (const event of wolfEvents) {
    if (event.type === 'wolf-howl') playWolfHowl(state.audio);
    if (event.type === 'wolf-bite') playWolfBiteSound(state.audio);
    if (event.type === 'wolf-slain') {
      player.kills += 1;
      addToInventory(state.inventory, 'meat', CONFIG.wolfMeatDrop);
      pushMessage(`Wolf slain! +${CONFIG.wolfMeatDrop} meat`);
    }
    if (event.type === 'fence-broken') pushMessage('A wolf tore down your fence!');
  }

  updateCamera(dt);
}

function restartGame() {
  state.world = createWorld(20261130 + state.player.daysSurvived);
  state.player = createPlayer();
  state.inventory = createInventory();
  state.clock = createDayNight();
  state.pack = createWolfPack();
  state.build = createBuildState();
  state.messages = [];
  state.gameState = 'playing';
  state.rainDrops = [];
  pushMessage('Day 1 — gather wood and stone before dark!');
}

// Screenshot presets (?shot=day|night|build|dawn) set the scene up, then play.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  applyShotPreset(state, shot);
  // Let one frame settle the camera before the first paint.
  state.camera.x = state.player.x - 640;
  state.camera.y = state.player.y - 360;
}

function frame(now) {
  const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
  state.lastFrame = now;
  update(dt);
  renderGame(ctx, state);
  endFrameInput(state.input);
  requestAnimationFrame(frame);
}

// A small handle for automated play-testing: read-only state, no cheats.
window.__emberwild = {
  state,
  start() {
    state.gameState = 'playing';
  },
  snapshot() {
    return {
      gameState: state.gameState,
      health: Math.round(state.player.health),
      hunger: Math.round(state.player.hunger),
      day: state.clock.dayCount,
      timeOfDay: +state.clock.timeOfDay.toFixed(3),
      night: isNight(state.clock),
      inventory: { ...state.inventory.counts },
      wolves: state.pack.wolves.length,
      structures: state.world.structures.map((s) => s.type),
      player: { x: Math.round(state.player.x), y: Math.round(state.player.y) },
      daylight: +daylightLevel(state.clock).toFixed(2),
    };
  },
};

requestAnimationFrame(frame);
