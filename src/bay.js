// Cache the coastline, Art Deco blocks and light fittings once per race page.
function surface(w, h) {
  const canvas =
    typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(w, h)
      : document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d", { willReadFrequently: true });
}
function freeze(canvas) {
  return canvas.transferToImageBitmap?.() ?? canvas;
}
function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function disk(c, color, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function glow(c, x, y, r) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "#fff5cf");
  g.addColorStop(0.12, "#ffc875bb");
  g.addColorStop(0.46, "#ffab482d");
  g.addColorStop(1, "#ff873600");
  box(c, g, x - r, y - r, r * 2, r * 2);
}
export function bay() {
  const g = surface(4096, 640);
  let seed = 8199;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 0, 0, 512);
  ["#183954", "#335f80", "#788a9e", "#c8a099", "#fdaf7a", "#ffe0a0"].forEach(
    (c, i) => sky.addColorStop([0, 0.35, 0.62, 0.803, 0.935, 1][i], c),
  );
  box(g, sky, 0, 0, 4096, 512);
  // Long layered cloud banks, with thinner warm highlights along the base.
  for (let i = 0; i < 148; i++) {
    const x = rnd() * 4096,
      y = 148 + rnd() * 331,
      size = rnd() * 56 + 14;
    for (let j = 0; j < 36; j++) {
      const u = rnd(),
        r = (0.2 + rnd()) * size;
      g.fillStyle = rnd() < 0.4 ? "#ffd5b412" : "#2428440b";
      g.beginPath();
      g.ellipse(
        x + u * size * 3,
        y - Math.sin(u * 3.14) * size * rnd() * 0.24,
        r,
        r * 0.13,
        0,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
    box(g, "#ffdbbc20", x, y + 2, size * 2.7, 1.4);
  }
  const sun = 1285;
  glow(g, sun, 441, 250);
  disk(g, "#fff9cf", sun, 441, 14);
  for (let i = 0; i < 64; i++)
    box(
      g,
      "#df8e6333",
      sun - 55 + rnd() * 75,
      432 + rnd() * 39,
      rnd() * 55,
      0.7,
    );
  for (let j = 0; j < 3; j++) {
    for (let x = 0; x < 4096;) {
      const w = 7 + rnd() * 15;
      const clusters = Math.pow(0.5 + 0.5 * Math.sin(x / 105 + j * 0.4), 3);
      const h =
        5 +
        (0.24 + clusters) *
          rnd() *
          (112 - j * 28) *
          (0.5 + 0.5 * Math.min(1, Math.abs(x - sun) / 120));
      const wall = ["#b9938a", "#786f75", "#424f60"][j];
      box(g, wall, x, 512 - h, w, h);
      box(g, wall, x + w * 0.15, 509 - h, w * 0.64, 5);
      if (h > 52) box(g, wall, x + w * 0.4, 502 - h, 1, 14);
      box(
        g,
        x < sun ? "#faac7266" : "#d6987660",
        x + (x < sun ? w * 0.69 : 0),
        512 - h,
        w * 0.31,
        h,
      );
      for (let y = 515 - h; y < 511; y += 3) {
        box(g, "#27374440", x, y, w, 1.15);
        for (let q = 1; q < w; q += 3)
          if (rnd() < 0.19) box(g, "#ffe8a888", x + q, y, 1.75, 1.2);
      }
      x += w + 1 + rnd() * 4;
    }
  }
  const sea = g.createLinearGradient(0, 512, 0, 640);
  sea.addColorStop(0, "#857472");
  sea.addColorStop(0.24, "#435768");
  sea.addColorStop(1, "#203844");
  box(g, sea, 0, 512, 4096, 128);
  for (let i = 0; i < 18000; i++) {
    const x = rnd() * 4096,
      y = rnd();
    box(
      g,
      rnd() < 0.6 ? "#152e452d" : "#ffcba333",
      x,
      512 + 128 * y,
      1 + rnd() * 26 * y,
      0.35 + y * 1.12,
    );
  }
  for (let i = 0; i < 1500; i++) {
    const y = rnd() * 128;
    box(
      g,
      "#ffc6775c",
      sun + (rnd() - rnd()) * (28 + y),
      512 + y,
      rnd() * (2 + y * 0.14),
      0.85,
    );
  }
  for (let x = 1; x < 4096; x += 5 + rnd() * 5) {
    const y = 513 + 1.6 * Math.sin(x * 0.055);
    glow(g, x, y, 4);
    box(g, "#ffbd6c70", x, y + 3, 1, 3 + rnd() * 13);
  }
  for (let x = 170; x < 4096; x += 325) {
    const y = 517 + rnd() * 11;
    box(g, "#242d39", x, y, 15, 2);
    box(g, "#322e34", x + 7, y - 11, 1, 11);
    box(g, "#fff3cc", x + 3, y - 2, 4, 2);
  }
  return freeze(g.canvas);
}

function apartments(n) {
  const c = surface(512, 512),
    base = ["#dcae84", "#cab385", "#c98968", "#b3b6a0", "#e2bfa3", "#a39b88"][
      n
    ];
  const accent = [
    "#8c3931",
    "#416262",
    "#864233",
    "#446678",
    "#b4593d",
    "#625447",
  ][n];
  const floors = 5 + (n % 3),
    dy = 376 / floors;
  const rect = (...a) => box(c, ...a);
  rect(base, 16, 72, 480, 440);
  rect("#59483f", 90, 47, 69, 26);
  rect("#342f31", 87, 43, 75, 6);
  rect(base, 183, 37, 149, 52);
  for (let i = 0; i < 3; i++)
    rect(accent, 196 + i * 9, 31 - i * 6, 123 - i * 18, 7);
  for (let f = 0; f < floors; f++) {
    const y = 77 + dy * f;
    rect("#32273177", 16, y, 480, dy * 0.18);
    for (let j = 0; j < 8; j++) {
      const x = 29 + j * 58;
      rect("#f7c998", x - 2, y + 11, 43, dy * 0.66);
      rect("#192838", x, y + 12, 39, dy * 0.62);
      rect(
        (n + f * 23 + j * 17) % 7 < 2 ? "#f6b86f" : "#50606a",
        x + 3,
        y + 15,
        33,
        dy * 0.49,
      );
      rect("#222d38", x + 17, y + 12, 4, dy * 0.61);
      rect("#303138", x, y + 17, 38, 3);
      if ((j + f + n) % 5 === 1) {
        rect("#d8c6ac", x + 22, y + dy * 0.57, 23, 13);
        rect("#554b45", x + 24, y + dy * 0.57 + 2, 12, 8);
      }
    }
    for (const x of [8, 322]) {
      rect("#513d37", x + 7, y + dy - 8, 169, 15);
      rect(base, x, y + dy - 17, 182, 16);
      rect(accent, x, y + dy - 15, 182, 5);
      for (let k = 0; k < 3; k++)
        rect("#24333e", x, y + dy - 31 + k * 6, 180, 1.6);
      for (let k = 0; k < 11; k++)
        rect("#283139", x + 5 + k * 17, y + dy - 31, 2, 16);
      if ((n + f) % 2 === 0)
        for (let k = 0; k < 9; k++)
          disk(c, "#394438", x + 22 + k * 4, y + dy - 25 - 6 * Math.sin(k), 5);
    }
    rect("#efc69a", 4, y - 6, 504, 6);
  }
  rect(base, 213, 51, 85, 408);
  for (const x of [222, 247, 272]) {
    rect(accent, x, 46, 18, 393);
    rect("#242f36", x + 2, 63, 10, 370);
  }
  for (let y = 68; y < 436; y += 19) rect("#b8875d", 213, y, 86, 3);
  rect("#263338", 18, 455, 475, 57);
  for (let i = 0; i < 12; i++)
    rect(i % 3 === 0 ? "#f0a457" : "#714736", 22 + i * 39, 461, 34, 40);
  rect(accent, 173, 437, 165, 32);
  c.fillStyle = "#fff2be";
  c.font = "bold 19px sans-serif";
  c.textAlign = "center";
  c.fillText(
    ["SEA VIEW", "OCEANIC", "RIVIERA", "BAY COURT", "SUNSET", "QUEENS"][n],
    255,
    460,
  );
  const shade = c.createLinearGradient(0, 0, 512, 0);
  shade.addColorStop(0, "#17203495");
  shade.addColorStop(0.44, "#311e2a32");
  shade.addColorStop(0.94, "#ffd49423");
  shade.addColorStop(1, "#442a3455");
  c.globalCompositeOperation = "source-atop";
  rect(shade, 0, 0, 512, 512);
  // Bake two perpendicular walls into a corner view, including a sunlit return.
  const out = surface(640, 576);
  for (let i = 0; i < 2; i++) {
    const start = i ? 244 : 0,
      end = i ? 640 : 244;
    const wall = c.canvas;
    for (let x = start; x < end; x++) {
      const u = (x - start) / (end - start),
        t = i ? u : 1 - u;
      const distance = 1 + t * (i ? 0.54 : 0.24);
      const source = (u * distance) / (i ? 1.54 : 1.24);
      const h = 566 / distance;
      out.drawImage(
        wall,
        source * 480 + 16,
        0,
        1.8,
        512,
        x,
        515 - h * 0.91,
        1,
        h,
      );
      if (!i)
        box(
          out,
          "#19273859",
          x,
          515 - h * 0.91 + 70 / distance,
          1,
          h - 70 / distance,
        );
    }
  }
  return freeze(out.canvas);
}
function lamp() {
  const c = surface(160, 384);
  for (const side of [-1, 1]) {
    c.strokeStyle = "#27303c";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(80, 118);
    c.quadraticCurveTo(80, 43, 80 + side * 44, 52);
    c.stroke();
    box(c, "#2a3038", 70 + side * 44, 50, 20, 6);
    glow(c, 80 + side * 44, 58, 36);
    box(c, "#fffbd2", 72 + side * 44, 55, 16, 5);
  }
  box(c, "#222a32", 76, 87, 8, 297);
  box(c, "#978671", 81, 89, 2, 290);
  box(c, "#2b3135", 72, 334, 16, 50);
  for (let y = 346; y < 381; y += 12) box(c, "#e8aa4d", 72, y, 16, 6);
  return freeze(c.canvas);
}
function board(n) {
  const c = surface(420, 200);
  box(c, "#193037", 0, 0, 420, 200);
  box(c, "#cde7d7", 3, 3, 414, 194);
  box(c, "#126057", 7, 7, 406, 186);
  c.fillStyle = "#fff8df";
  c.font = "bold 42px sans-serif";
  c.fillText("MARINE DRIVE", 22, 64);
  box(c, "#b7d0b8", 22, 87, 371, 2);
  c.font = "bold 32px sans-serif";
  c.fillText(
    ["Nariman Point", "Churchgate", "Chowpatty", "Malabar Hill"][n],
    22,
    144,
  );
  c.font = "bold 61px sans-serif";
  c.fillText("↑", 342, 147);
  return freeze(c.canvas);
}
export function streets() {
  const walk = surface(420, 116);
  for (let i = 0; i < 6; i++) {
    const x = 39 + i * 67,
      y = 40 + (i % 3) * 4;
    const cloth = [
      "#404c55",
      "#b44e2b",
      "#d7c9ad",
      "#385366",
      "#664442",
      "#242e33",
    ][i];
    disk(walk, "#53392c", x, y - 21, 6);
    disk(walk, "#211f23", x - 1, y - 24, 5.8);
    walk.lineCap = "round";
    function line(color, width, ...xy) {
      walk.strokeStyle = color;
      walk.lineWidth = width;
      walk.beginPath();
      for (let j = 0; j < xy.length; j += 2) walk.lineTo(xy[j], xy[j + 1]);
      walk.stroke();
    }
    line(cloth, 15, x, y - 9, x + 2, y + 11);
    for (const side of [-1, 1]) {
      line(
        "#26232b",
        6,
        x + side * 3,
        y + 18,
        x + side * 4,
        y + 32,
        x + side * 6,
        y + 50,
      );
      line(
        cloth,
        5,
        x + side * 7,
        y - 9,
        x + side * 10,
        y + 5,
        x + side * (i % 2 ? 4 : 9),
        y + 12,
      );
    }
  }
  const pedestrians = freeze(walk.canvas),
    lights = lamp(),
    homes = Array.from({ length: 6 }, (_, i) => apartments(i)),
    boards = [0, 1, 2, 3].map(board);
  return function draw(g, name, k, ground) {
    if (name.startsWith("walk")) {
      const n = +name.slice(4);
      g.drawImage(
        pedestrians,
        n * 67 + 10,
        0,
        55,
        100,
        -0.55 * k,
        ground - 2.02 * k,
        1.1 * k,
        2.08 * k,
      );
      return true;
    }
    if (name === "lamp") {
      g.drawImage(lights, -1.65 * k, ground - 7.9 * k, 3.3 * k, 7.9 * k);
      return true;
    }
    if (name.startsWith("block")) {
      const idx = +name.slice(5),
        h = (17 + (idx % 3) * 3) * k;
      g.drawImage(homes[idx], -12 * k, ground - h, 24 * k, h);
      return true;
    }
    if (name.startsWith("board")) {
      for (const s of [-1, 1])
        box(g, "#303c42", s * 1.45 * k, ground - 3.1 * k, 0.095 * k, 3.1 * k);
      g.drawImage(
        boards[+name.slice(5)],
        -2.3 * k,
        ground - 4.9 * k,
        4.6 * k,
        2.19 * k,
      );
      return true;
    }
    return false;
  };
}
