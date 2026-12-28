const tokens = {
  coin: ["₹", "#ffc337"],
  magnet: ["M", "#ee568d"],
  double: ["2×", "#b997ff"],
  repair: ["+", "#6dfa9d"],
  shield: ["S", "#56ceff"],
  nitro: ["N", "#ff8037"],
};
export function roadArt(g, o, k, t) {
  const { kind } = o;
  g.scale(k, k);
  function oval(x, y, w, h, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fill();
  }
  function poly(c, ...pts) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fill();
  }
  function rect(c, ...a) {
    g.fillStyle = c;
    g.fillRect(...a);
  }
  function label(s, x, y, size, color) {
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 " + size + "px sans-serif";
    g.fillText(s, x, y);
  }
  if (kind === "zone" || kind === "checkpoint") {
    const gate = kind === "zone",
      c = gate ? "#53ffdf" : "#ffc643";
    for (const i of [-1, 1]) {
      rect("#153445", i * 7.45 - 0.21, -5.3, 0.42, 5.3);
      rect(c, i * 7.45 - 0.08, -5.3, 0.16, 5.3);
      for (let j = 0; j < 4; j++)
        rect("#ffffff", i * 7.45 - 0.22, -j * 0.56 - 0.2, 0.44, 0.16);
    }
    rect("#102432", -7.68, -5.45, 15.36, 1.15);
    rect(c, -7.68, -5.45, 15.36, 0.09);
    rect(c, -7.68, -4.34, 15.36, 0.08);
    label(
      gate ? "⇄    SWITCH ZONE    ⇄" : "◆    CHECKPOINT    ◆",
      0,
      -4.84,
      0.81,
      c,
    );
    rect(c, -7.4, -0.04, 14.8, 0.08);
    return;
  }
  oval(0, 0, 0.69, 0.105, "#08192670");
  if (tokens[kind]) {
    const [s, c] = tokens[kind];
    g.translate(0, -0.91 + 0.078 * Math.sin(t * 4 + o.d));
    const b = kind === "coin" ? 0.4 : 0.56;
    oval(0, 0, b * 1.29, b * 1.29, c + "38");
    oval(0, 0.055, b, b, "#714621");
    oval(0, 0, b, b, "#fff1cd");
    oval(0, 0, b * 0.91, b * 0.91, c);
    oval(0, 0, b * 0.75, b * 0.75, kind === "coin" ? "#ffb520" : "#153247");
    label(s, 0, 0.026, b * 1.14, kind === "coin" ? "#693600" : c);
    return;
  }
  if (kind === "ramp") {
    poly("#172c39", -1.94, 0.14, 1.94, 0.14, 1.58, -0.84, -1.58, -0.84);
    for (const s of [1, -1])
      poly(
        "#ffba48",
        1.8 * s,
        0.14,
        1.94 * s,
        0.14,
        1.58 * s,
        -0.84,
        1.43 * s,
        -0.84,
      );
    for (const y of [0, -0.34])
      poly(
        "#62ffdf",
        -1,
        y,
        0,
        y - 0.32,
        1,
        y,
        1,
        y + 0.12,
        0,
        y - 0.18,
        -1,
        y + 0.12,
      );
  } else if (kind === "cone") {
    rect("#302f32", -0.42, -0.11, 0.84, 0.13);
    poly("#ff591b", -0.32, -0.11, 0.32, -0.11, 0.048, -1.08, -0.048, -1.08);
    poly("#fff4de", -0.22, -0.44, 0.22, -0.44, 0.17, -0.62, -0.17, -0.62);
  } else if (kind === "tyre") {
    g.translate(0, -0.53);
    g.rotate(t * 6);
    oval(0, 0, 0.55, 0.55, "#181c20");
    oval(0, 0, 0.3, 0.3, "#757c80");
    oval(0, 0, 0.23, 0.23, "#26292c");
    rect("#ffda73", -0.04, -0.53, 0.08, 0.19);
  } else if (kind === "crate") {
    rect("#754627", -0.62, -1.19, 1.24, 1.19);
    rect("#c08142", -0.53, -1.12, 1.06, 1);
    poly("#ffcf82", -0.56, 0, -0.4, 0, 0.58, -1.1, 0.42, -1.1);
    poly("#ffcf82", 0.56, 0, 0.4, 0, -0.58, -1.1, -0.42, -1.1);
  } else if (["water", "oil", "pothole"].includes(kind)) {
    oval(0, 0, 1.3, 0.24, kind === "water" ? "#6694aa" : "#212331");
    oval(
      -0.18,
      -0.04,
      0.86,
      0.12,
      kind === "oil" ? "#644880" : kind === "water" ? "#d6edfb" : "#0c1419",
    );
  } else {
    const b = kind === "closure" ? 2.65 : 1.16;
    if (kind === "bump") g.scale(1, 0.22);
    for (const x of [-b + 0.19, b - 0.19])
      rect("#273038", x - 0.08, -1, 0.16, 1);
    rect("#ff5427", -b, -1, b * 2, 0.7);
    for (let x = -b; x < b - 0.48; x += 0.61)
      poly("#fff0d4", x, -0.3, x + 0.26, -0.3, x + 0.55, -1, x + 0.3, -1);
    if (kind === "closure") label("ROAD CLOSED", 0, -1.39, 0.48, "#ffbe43");
  }
}
export function transform(g, v, w, ground, draw) {
  const progress = 1 - v.transition / 0.95;
  if (!v.transition) {
    draw(v.vehicle);
    return;
  }
  const y = ground - w * 0.8 * progress;
  for (const [vehicle, top, bottom] of [
    [v.from, -w, y],
    [v.vehicle, y, w],
  ]) {
    g.save();
    g.beginPath();
    g.rect(-w, top, w * 2, bottom - top);
    g.clip();
    draw(vehicle);
    g.restore();
  }
  g.save();
  g.globalCompositeOperation = "lighter";
  for (let j = 1; j < 6; j++) {
    g.fillStyle = "#37cace35";
    g.fillRect(-w * 0.37, y - w * 0.01 * j, w * 0.74, w * 0.02 * j);
  }
  g.fillStyle = "#f6ffea";
  g.fillRect(-w * 0.34, y - w * 0.008, w * 0.68, w * 0.016);
  for (let i = 0; i < 38; i++) {
    const a = i * 2.4,
      r = w * (0.24 + 0.24 * Math.sin(progress * 3 + i) ** 2);
    g.fillStyle = i % 2 ? "#59f9e9" : "#ffd278";
    g.fillRect(
      Math.cos(a) * r,
      y + Math.sin(a) * w * 0.2,
      w * 0.012,
      w * 0.024,
    );
  }
  g.restore();
}
