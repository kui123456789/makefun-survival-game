// Emberwild — keyboard and mouse: WASD/arrows to walk, mouse to gather and
// fight, number keys for the hotbar, B/Tab for building, E to eat, M to mute.
export function createInput() {
  return {
    keys: new Set(),
    mouseX: 0, // canvas pixels
    mouseY: 0,
    mouseWorldX: 0, // world coordinates (camera applied)
    mouseWorldY: 0,
    clicked: false, // a fresh left-click this frame (consumed by main.js)
    clickedWorldX: 0,
    clickedWorldY: 0,
    pressedKeys: new Set(), // keys pressed since last frame (edge-triggered)
  };
}

const KEY_MAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

export function attachInputListeners(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressedKeys.add(event.code);
    input.keys.add(event.code);
    const action = KEY_MAP[event.code];
    if (action) input.keys.add(action);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    const action = KEY_MAP[event.code];
    if (action) input.keys.delete(action);
  });
  // Map pointer positions into canvas pixels, whatever size the page shows
  // the canvas at: the game's coordinates are the canvas's own 1280x720.
  const toCanvasCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvasCoords(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const p = toCanvasCoords(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.clicked = true;
    input.clickedWorldX = input.mouseWorldX;
    input.clickedWorldY = input.mouseWorldY;
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
}

export function isDown(input, action) {
  return input.keys.has(action);
}

// True once for the frame the key went down; main.js clears it each frame.
export function wasPressed(input, code) {
  return input.pressedKeys.has(code);
}

export function endFrameInput(input) {
  input.pressedKeys.clear();
  input.clicked = false;
}
