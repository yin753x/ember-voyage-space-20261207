// Input: keyboard (WASD + arrows) and mouse (click to fly, click a site to
// fly there and scan it). The pointer's world coordinates are worked out
// inside the mouse handlers themselves, so a click always names the point
// under the cursor — even when the pointer jumps there between frames.

export function createInput(canvas, getCamera) {
  const input = {
    up: false, down: false, left: false, right: false,
    scanHeld: false,
    mouseX: 0, mouseY: 0, // canvas pixels
    worldX: 0, worldY: 0, // world coordinates
    clicked: null, // {x, y} world coords of the latest click, consumed by main
    anyKey: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyE: 'scanHeld',
  };

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const camera = getCamera ? getCamera() : { x: 0, y: 0 };
    input.worldX = input.mouseX * scaleX + camera.x;
    input.worldY = input.mouseY * scaleY + camera.y;
  }

  function onKeyDown(e) {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      input.anyKey = true;
      e.preventDefault();
    }
    if (e.code === 'Space') {
      input.scanHeld = true;
      input.anyKey = true;
      e.preventDefault();
    }
    if (e.code === 'Enter') input.anyKey = true;
  }

  function onKeyUp(e) {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
    if (e.code === 'Space') input.scanHeld = false;
  }

  function onMouseMove(e) {
    updatePointer(e);
  }

  function onMouseDown(e) {
    updatePointer(e);
    input.clicked = { x: input.worldX, y: input.worldY, button: e.button };
    input.anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  input.destroy = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
  };

  return input;
}
