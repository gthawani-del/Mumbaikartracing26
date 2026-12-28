// Original street bike and rider. +Z points down the road.
export function motorcycle(T) {
  const root = new T.Group(),
    black = 0x171921,
    blue = 0x013555,
    red = 0xed3318,
    gold = 0xffb316,
    steel = 0x98a6ac;
  function part(geo, color, x, y, z) {
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        roughness: color === black ? 0.78 : 0.36,
        metalness: color === steel ? 0.54 : 0.08,
      }),
    );
    m.position.set(x, y - 0.96, z);
    root.add(m);
    return m;
  }
  function ball(c, x, y, z, a, b, d) {
    const m = part(new T.SphereGeometry(1, 20, 16), c, x, y, z);
    m.scale.set(a, b, d);
    return m;
  }
  function bar(c, r, a, b) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      mid = u.clone().lerp(v, 0.5);
    const m = part(
      new T.CylinderGeometry(r, r * 0.92, u.distanceTo(v), 12),
      c,
      ...mid.toArray(),
    );
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      v.sub(u).normalize(),
    );
    return m;
  }
  for (const z of [-0.76, 0.76]) {
    for (const [r, t, c] of [
      [0.25, z < 0 ? 0.106 : 0.083, black],
      [0.171, 0.022, gold],
      [0.13, 0.016, steel],
    ])
      part(new T.TorusGeometry(r, t, 14, 40), c, 0, 0.36, z).rotation.y =
        Math.PI / 2;
    for (let i = 0; i < 9; i++)
      bar(
        steel,
        0.011,
        [0, 0.36, z],
        [0, 0.36 + 0.18 * Math.sin(i * 0.698), z + 0.18 * Math.cos(i * 0.698)],
      );
  }
  ball(black, 0, 0.51, 0.05, 0.23, 0.29, 0.35);
  ball(red, 0, 0.87, 0.22, 0.255, 0.22, 0.39);
  ball(black, 0, 0.88, -0.33, 0.24, 0.104, 0.43);
  ball(red, 0, 0.87, -0.65, 0.23, 0.11, 0.31);
  part(
    new T.BoxGeometry(0.32, 0.07, 0.05),
    0xff1605,
    0,
    0.9,
    -0.94,
  ).material.emissive.setHex(0xff1704);
  part(new T.BoxGeometry(0.22, 0.103, 0.03), 0xffda8c, 0, 0.75, -0.94);
  ball(blue, 0, 1.06, 0.6, 0.23, 0.21, 0.17);
  bar(black, 0.033, [-0.46, 1.1, 0.37], [0.46, 1.1, 0.37]);
  for (const s of [-1, 1]) {
    bar(gold, 0.041, [s * 0.13, 0.36, 0.76], [s * 0.13, 1.11, 0.44]);
    bar(steel, 0.05, [s * 0.12, 0.36, -0.76], [s * 0.14, 0.48, 0.15]);
    bar(steel, 0.071, [s * 0.23, 0.39, -0.33], [s * 0.24, 0.58, -0.88]);
    ball(black, s * 0.24, 0.58, -0.89, 0.057, 0.057, 0.028);
    bar(black, 0.014, [s * 0.34, 1.11, 0.37], [s * 0.49, 1.29, 0.41]);
    ball(steel, s * 0.49, 1.29, 0.41, 0.098, 0.055, 0.035);
    bar(blue, 0.118, [s * 0.12, 1, -0.29], [s * 0.244, 0.76, 0.13]);
    bar(black, 0.088, [s * 0.244, 0.76, 0.13], [s * 0.25, 0.48, -0.22]);
    ball(black, s * 0.26, 0.48, -0.15, 0.094, 0.093, 0.18);
    bar(blue, 0.09, [s * 0.228, 1.44, -0.09], [s * 0.38, 1.12, -0.16]);
    ball(gold, s * 0.235, 1.42, -0.1, 0.108, 0.101, 0.114);
    bar(black, 0.073, [s * 0.38, 1.12, -0.16], [s * 0.375, 1.1, 0.37]);
    ball(black, s * 0.375, 1.1, 0.37, 0.078, 0.08, 0.09);
  }
  ball(blue, 0, 1.24, -0.188, 0.275, 0.39, 0.198).rotation.x = 0.33;
  ball(black, 0, 1.21, -0.315, 0.206, 0.27, 0.093).rotation.x = 0.33;
  for (let i = 0; i < 3; i++)
    bar(
      gold,
      0.015,
      [-0.14 + i * 0.028, 1.37 - i * 0.054, -0.368 - i * 0.022],
      [0.14 - i * 0.028, 1.37 - i * 0.054, -0.368 - i * 0.022],
    );
  ball(black, 0, 1.57, -0.035, 0.115, 0.12, 0.12);
  ball(gold, 0, 1.74, -0.012, 0.184, 0.202, 0.198);
  ball(black, 0, 1.74, -0.012, 0.05, 0.206, 0.202);
  ball(black, 0, 1.74, 0.08, 0.186, 0.092, 0.164);
  root.scale.setScalar(0.435);
  return root;
}
