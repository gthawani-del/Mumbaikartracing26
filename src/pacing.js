const period = 1000 / 30;

// Keep phase through short stalls. Each refresh still draws at most once,
// using the current simulation state, never a replay of a missed frame.
export function deadline(now, due) {
  if (!due || now - due > 250) return now + period;
  return Math.max(due + period, now - 3 * period);
}

export function frameDue(now, due, previous) {
  // A fast display may offer several callbacks during one recovery step.
  return now + 2 >= due && (!due || now - previous >= period / 2 - 2);
}

// Cap catch-up over an entire second, including after a stall near a
// second boundary. Use the browser clock and keep only 30 timestamps.
export function rollingLimit() {
  const recent = new Float64Array(30).fill(-Infinity);
  let cursor = 0;
  return function admit(now) {
    if (now - recent[cursor] < 1000) return false;
    recent[cursor] = now;
    cursor = (cursor + 1) % recent.length;
    return true;
  };
}
