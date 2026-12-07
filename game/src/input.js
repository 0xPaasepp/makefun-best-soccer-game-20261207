// Keyboard + mouse. Movement is WASD or arrows; Space shoots toward the
// mouse (or straight ahead), Shift sprints, Q/Tab switches the player you
// control, Enter confirms, P or Escape pauses, M mutes. A click on the pitch
// shoots toward that spot; clicks on title / full-time buttons confirm.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOOT = 4;
export const ACTION_SWITCH = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  const keys = new Set();
  const pointer = { x: 640, y: 360, down: false, clicked: false, clickedX: 0, clickedY: 0 };
  let actions = 0;
  let shootQueued = false;
  let shootX = 0;
  let shootY = 0;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') {
      actions |= ACTION_CONFIRM;
      if (event.code === 'Space') {
        shootQueued = true;
        shootX = pointer.x;
        shootY = pointer.y;
      }
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyQ' || event.code === 'Tab') {
      actions |= ACTION_SWITCH;
      event.preventDefault();
    }
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onPointerMove(event) {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
  }
  function onPointerDown(event) {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pointer.clicked = true;
    pointer.clickedX = p.x;
    pointer.clickedY = p.y;
    shootQueued = true;
    shootX = p.x;
    shootY = p.y;
  }
  function onPointerUp() {
    pointer.down = false;
  }
  function onBlur() {
    keys.clear();
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);

  return {
    pointer,
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    takeShoot() {
      if (!shootQueued) return null;
      shootQueued = false;
      return { x: shootX, y: shootY };
    },
    takeClick() {
      if (!pointer.clicked) return null;
      pointer.clicked = false;
      return { x: pointer.clickedX, y: pointer.clickedY };
    },
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    sprinting() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
    },
  };
}
