// Points are scratch storage. Nothing outside a draw should retain a point.
export function projectionPool() {
  const points = [];
  let used, m, cx, cy, f;
  return {
    begin(matrix, width, height, focal) {
      used = 0;
      m = matrix;
      cx = width / 2;
      cy = height / 2;
      f = focal;
    },
    project(x, y, z) {
      const depth = -(m[2] * x + m[6] * y + m[10] * z + m[14]);
      const k = f / Math.max(0.45, depth);
      const p = (points[used++] ??= [0, 0, 0, 0]);
      p[0] = cx + k * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      p[1] = cy - k * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      p[2] = k;
      p[3] = depth;
      return p;
    },
  };
}
