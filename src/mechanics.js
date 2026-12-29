export const DURATION = 2.9;
export const STEPS = 84;
export const VIEWS = 36;
export function phase(vehicle, remaining) {
  const t = Math.min(1, Math.max(0, remaining / DURATION));
  return vehicle === "bike" ? 1 - t : t;
}
function smooth(a, b, t) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
export function pose(t) {
  return {
    open: smooth(.025,.28,t),
    fold: smooth(.215,.62,t),
    rider: smooth(.29,.73,t),
    dock: smooth(.54,.945,t),
    axle: smooth(.39,.85,t),
    steering: smooth(.32,.77,t),
    fairing: smooth(.12,.52,t),
  };
}
// The baked camera and live road camera follow the same reversible arc.
export function orbit(t) {
  const push = smooth(0,.34,t) * (1-smooth(.7,1,t));
  const yaw = 1.12 * smooth(.045,.55,t) * (1-smooth(.55,.955,t));
  return {push, yaw};
}
