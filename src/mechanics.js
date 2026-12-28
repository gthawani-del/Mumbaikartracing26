export const DURATION = 1.64;
export function phase(vehicle, remaining) {
  const t = Math.min(1, Math.max(0, remaining / DURATION));
  return vehicle === "bike" ? 1 - t : t;
}
export function pose(t) {
  function ease(a, b) {
    const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }
  return {
    open: ease(0.025, 0.32),
    fold: ease(0.23, 0.69),
    rider: ease(0.19, 0.61),
    dock: ease(0.51, 0.965),
    axle: ease(0.32, 0.86),
    turn: ease(0.02, 0.46) - ease(0.58, 0.99),
  };
}
