const period = 1000 / 30;

// Keep phase through short stalls. Each refresh still draws at most once,
// using the current simulation state, never a replay of a missed frame.
export function deadline(now, due, hz = 30) {
  const period = 1000 / hz;
  // Leave one frame of headroom for refresh rounding during the race.
  // Preserve phase for ordinary jitter but never replay a backlog.
  if (hz < 30)
    return due
      ? Math.max(due + period, now + period - 1000 / 60)
      : now + period;
  if (!due || now - due > 250) return now + period;
  return Math.max(due + period, now - 3 * period);
}

export function frameDue(now, due, previous) {
  // A fast display may offer several callbacks during one recovery step.
  return now + 2 >= due && (!due || now - previous >= period / 2 - 2);
}
