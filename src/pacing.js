// Keep the original 30 Hz phase through brief stalls. Recover at most one
// frame per display refresh, and discard the backlog after a long pause.
export function deadline(now, due) {
  const period = 1000 / 30;
  if (now - due > 3 * period) return now + period;
  return Math.max(due + period, now + period / 2);
}
