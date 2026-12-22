export function createInput() {
  const keys = new Set(), pointers = new Map();
  const held = (...codes) => codes.some(code => keys.has(code) || [...pointers.values()].includes(code));
  return {
    key(code, down) { down ? keys.add(code) : keys.delete(code); },
    pointer(id, code) { pointers.set(id, code); },
    release(id) { pointers.delete(id); },
    clear() { keys.clear(); pointers.clear(); },
    read() {
      return {
        throttle: held('KeyW', 'ArrowUp'),
        brake: Number(held('KeyS', 'ArrowDown')),
        steer: Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft')),
        jump: held('Space')
      };
    }
  };
}
