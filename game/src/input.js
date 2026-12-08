// VOLTA STORM — keyboard and mouse input: one shared input state for the
// whole game. One job: read keys and clicks, expose them plainly.

import { KEYS } from './config.js';

export function createInput() {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    pass: false,
    shoot: false,
    sprint: false,
    press: false,
    start: false,
    shootHeld: 0, // seconds the shoot key has been held
    mouseX: 0,
    mouseY: 0,
    clicked: false, // consumed by the screen that reads it
    clickX: 0,
    clickY: 0,
    _pressed: new Set(), // edge-triggered keys, consumed on read
  };

  function keyGroup(code) {
    for (const [group, codes] of Object.entries(KEYS)) {
      if (codes.includes(code)) return group;
    }
    return null;
  }

  input.onKeyDown = (e) => {
    const group = keyGroup(e.code);
    if (!group) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!input[group]) input._pressed.add(group);
    input[group] = true;
  };

  input.onKeyUp = (e) => {
    const group = keyGroup(e.code);
    if (!group) return;
    input[group] = false;
    if (group === 'shoot') input.shootHeld = 0;
  };

  input.onMouseMove = (e) => {
    const rect = e.target.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * 800;
  };

  input.onClick = (e) => {
    const rect = e.target.getBoundingClientRect();
    input.clickX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.clickY = ((e.clientY - rect.top) / rect.height) * 800;
    input.clicked = true;
  };

  /** True once for each fresh key press; call once per frame per key. */
  input.wasPressed = (group) => {
    if (input._pressed.has(group)) {
      input._pressed.delete(group);
      return true;
    }
    return false;
  };

  input.consumeClick = () => {
    if (!input.clicked) return null;
    input.clicked = false;
    return { x: input.clickX, y: input.clickY };
  };

  input.attach = (canvas) => {
    window.addEventListener('keydown', input.onKeyDown);
    window.addEventListener('keyup', input.onKeyUp);
    canvas.addEventListener('mousemove', input.onMouseMove);
    canvas.addEventListener('click', input.onClick);
  };

  return input;
}

/** Direction vector from the held movement keys, or null when idle. */
export function moveDirection(input) {
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx === 0 && dy === 0) return null;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}
