import { phase } from "./mechanics.js";
import { bay, streets } from "./bay.js";
import { roadArt } from "./road-art.js";
// CPU drawing uses the same world coordinates and camera as WebGL.
const tau = 2 * Math.PI;
const mod = (n, size) => ((n % size) + size) % size;
export const relativeDistance = (d, origin, length) =>
  mod(d - origin + length / 2, length) - length / 2;
export const viewIndex = (angle, n) => mod(Math.round((angle * n) / tau), n);
export const nextScale = (s, fps) =>
  Math.max(
    0.7,
    Math.min(1, Math.round(10 * s + (fps < 25 ? -1 : fps > 29.5 ? 1 : 0)) / 10),
  );

export function createCoast(locate, length) {
  const domElement = document.createElement("canvas");
  const g = domElement.getContext("2d", { alpha: false });
  const sky = bay(),
    street = streets(),
    sheets = {};
  // Fine aggregate and salt staining, generated once and tiled over the road.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 512;
  const ctx = tile.getContext("2d"),
    pixels = ctx.createImageData(512, 512);
  let seed = 824;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const value = 55 + (seed % 24);
    pixels.data.set([value - 3, value - 2, value, 255], i);
  }
  ctx.putImageData(pixels, 0, 0);
  const asphalt = g.createPattern(tile, "repeat");
  const scenery = [],
    marks = [];
  const add = (name, d, lane, size, angle = 0) =>
    scenery.push({ name, d, size, ...locate(d, lane), angle });
  for (let i = 0; i < 36; i++)
    add(
      "palm",
      (i * length) / 36,
      i % 2 ? 13.5 : -13.5,
      7.5 + (i % 3) * 0.8,
      i * 1.4,
    );
  for (let i = 0; i < 34; i++)
    add(
      "block" + ((i * 5 + 2) % 6),
      (i * length) / 34,
      23 + (i % 3) * 1.4,
      18 + (i % 3) * 3,
    );
  for (let i = 0; i < 48; i++)
    add("lamp", (i * length) / 48, i % 3 === 0 ? 10.6 : -11.5, 7.9);
  for (let i = 0; i < 8; i++)
    add("board" + (i % 4), ((i + 0.43) * length) / 8, 11.5, 4.9);
  for (let i = 0; i < 19; i++) {
    const d = ((i + 0.18) * length) / 19;
    add("walk" + (i % 6), d, -13.1, 1.8);
    if (i % 3 === 0) add("walk" + ((i + 1) % 6), d + 0.64, -14.1, 1.8);
  }
  const sections = Array.from({ length: 288 }, (_, i) =>
    locate((i * length) / 288),
  );
  let scale = 1,
    width,
    height,
    frames = 0,
    stamp = 0;
  function setSize(w, h) {
    const ratio = Math.min(1, Math.sqrt(360000 / (w * h))) * scale;
    domElement.width = width = Math.round(w * ratio);
    domElement.height = height = Math.round(h * ratio);
  }
  async function load() {
    await Promise.all(
      Object.entries({
        auto: [72, 9],
        fold: [48, 8],
        bike: [72, 9],
        wheelie: [24, 6],
        taxi: [16, 4],
        bus: [16, 4],

        palm: [4, 2],
      }).map(async ([name, [n, cols]]) => {
        const image = new Image();
        image.src = "/assets/" + name + "-views.webp";
        await image.decode();
        // Decode before the countdown so the first switch needs no image decode.
        const pixels =
          typeof createImageBitmap === "function"
            ? await createImageBitmap(image)
            : image;
        if (name === "fold") {
          // Copy individual poses once, avoiding atlas resampling on the first gate.
          sheets.fold = Array.from({ length: n }, (_, i) => {
            const c = document.createElement("canvas");
            c.width = c.height = 320;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            ctx.drawImage(
              pixels,
              (i % cols) * 320,
              Math.floor(i / cols) * 320,
              320,
              320,
              0,
              0,
              320,
              320,
            );
            return c;
          });
          pixels.close?.();
        } else sheets[name] = { image: pixels, n, cols };
      }),
    );
  }
  function render(camera, race, events, clock) {
    const now = performance.now();
    if (!stamp) stamp = now;
    if (now - stamp >= 1500) {
      const next = nextScale(scale, (frames * 1000) / (now - stamp));
      if (next !== scale && !race.v?.transition) {
        scale = next;
        setSize(innerWidth, innerHeight);
      }
      frames = 0;
      stamp = now;
    }
    frames++;
    camera.updateMatrixWorld();
    const m = camera.matrixWorldInverse.elements,
      f = (height * camera.projectionMatrix.elements[5]) / 2;
    function project(x, y, z) {
      const depth = -(m[2] * x + m[6] * y + m[10] * z + m[14]);
      const k = f / Math.max(0.45, depth);
      return [
        width / 2 + k * (m[0] * x + m[4] * y + m[8] * z + m[12]),
        height / 2 - k * (m[1] * x + m[5] * y + m[9] * z + m[13]),
        k,
        depth,
      ];
    }
    const horizon = Math.round(height / 2 - (f * m[6]) / m[5]);
    const yaw = -Math.atan2(m[2], m[10]);
    const span = Math.round(f * tau),
      left = Math.round(width / 2 - span / 2 + yaw * f);
    g.fillStyle = "#476f79";
    g.fillRect(0, 0, width, height);
    for (let x = left - span; x < width; x += span)
      if (x + span > 0)
        g.drawImage(sky, x, horizon - f * 0.785, span, f * 0.98125 + 1);
    for (let i = 0; i < (scale <= 0.8 ? 28 : 90); i++) {
      const y = horizon + (((i * 47) % 137) * height) / 1000;
      g.fillStyle = i % 3 ? "#fec99838" : "#34425257";
      g.fillRect(mod(i * 193 + yaw * f + clock * 3, width), y, 2 + (i % 31), 1);
    }
    const origin = race.player.distance;
    function quad(a, b, c, d, color) {
      g.fillStyle = color;
      g.strokeStyle = color;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.lineTo(c[0], c[1]);
      g.lineTo(d[0], d[1]);
      g.closePath();
      g.fill();
      if (color.length !== 9) {
        g.lineWidth = 2;
        g.stroke();
      }
    }
    asphalt.setTransform(
      new DOMMatrix().translate(-race.player.lane * 32, origin * 20),
    );
    const start = Math.floor((origin * 288) / length);
    function edge(i, lane, y = 0) {
      const { p, v } = sections[mod(i, 288)];
      return project(p.x + v.z * lane, y, p.z - v.x * lane);
    }
    for (let i = start + 51; i >= start - 10; i--) {
      if (i > start + 15 && (i - start) % 3 !== 1) continue;
      const stride = i > start + 15 ? 3 : 1;
      const a = edge(i, 0),
        b = edge(i + 1, 0);
      if (Math.max(a[3], b[3]) < 0.5) continue;
      const strip = (l, r, col, y = 0) =>
        quad(
          edge(i, l, y),
          edge(i, r, y),
          edge(i + stride, r, y),
          edge(i + stride, l, y),
          col,
        );
      if (i > start + 15 || (scale <= 0.8 && i > start + 5)) {
        strip(-15, 17, "#9c8978");
        strip(15, 42, "#657051");
        strip(-8, 8, "#424147");
        for (const side of [-1, 1])
          strip(side * 8, side * 8.6, i % 2 ? "#313033" : "#ecb343", 0.06);

        strip(-15.3, -15, "#494849", 0.44);
        continue;
      }
      strip(-15, -8, "#87796c");
      strip(8, 17, "#87796c");
      quad(
        edge(i, -15, 0),
        edge(i, -15, 0.44),
        edge(i + 1, -15, 0.44),
        edge(i + 1, -15, 0),
        "#645e59",
      );
      strip(-15.5, -15, "#d6ad83", 0.44);
      if (i % 2 === 0) {
        const [sx, sy, sk, sz] = edge(i, -14, 0.05);
        if (sz > 2 && sx < width + sk * 3 && sx > -sk * 2) {
          g.fillStyle = "#353638";
          g.fillRect(sx - sk, sy - sk * 0.41, sk * 2, 0.39 * sk);
          g.fillStyle = "#8c7866";
          g.fillRect(sx - sk * 1.08, sy - sk * 0.53, sk * 2.16, 0.14 * sk);
        }
      }
      for (const side of [-1, 1]) {
        quad(
          edge(i, side * 9),
          edge(i, side * 15),
          edge(i + 1, side * 15),
          edge(i + 1, side * 9),
          "#9c8978",
        );
      }
      strip(15, 42, "#657051");
      strip(-8.05, 8.05, asphalt);
      for (const side of [-1, 1]) {
        strip(side * 8, side * 8.6, i % 2 ? "#313033" : "#ecb343", 0.06);
        strip(side * 7.72, side * 7.83, "#e9dabc");
        strip(side * 8.65, side * 9.1, "#796e62");
        strip(side * 9.2, side * 9.29, "#d6c5ad");
        if (side === -1) {
          strip(-15.3, -15, "#494849", 0.44);
          const [px, py, k] = edge(i, -15, 0.44);
          g.fillStyle = "#494849";
          g.fillRect(px, py, Math.max(1, k * 0.08), k * 0.48);
        }
        if (scale > 0.8 && i < start + 9)
          for (const lane of [1.2, 2.6, 4.8, 6.1])
            strip(side * lane, side * (lane + 0.38), "#171c2212");
      }
      if (i % 3 === 0) strip(-0.07, 0.07, "#eae0c6");
      if (mod(i, 288) === 0) {
        for (let j = -12; j < 12; j++) {
          const a = edge(i, j * 0.65),
            b = edge(i, (j + 1) * 0.65);
          const row = (p, t) => [p[0], p[1] + p[2] * 0.13 * t];
          const t = j % 2 === 0 ? 0 : 1;
          quad(row(a, t), row(b, t), row(b, t + 1), row(a, t + 1), "#e9decd");
        }
      }
    }
    const mist = g.createLinearGradient(
      0,
      horizon - 10,
      0,
      horizon + height * 0.085,
    );
    mist.addColorStop(0, "#f1cbae00");
    mist.addColorStop(0.16, "#fad1b426");
    mist.addColorStop(1, "#ffdab600");
    g.fillStyle = mist;
    g.fillRect(0, horizon - 10, width, height * 0.085 + 10);
    // Project fresh skid marks into world space so they stay on the road.
    if (events?.drifting && race.player.speed > 9) {
      const d = race.player.distance;
      if (!marks.length || d - marks.at(-1).d > 0.65)
        marks.push({ d, lane: race.player.lane, at: clock });
    }
    while (
      marks.length &&
      (clock - marks[0].at > 1.9 || marks[0].d > race.player.distance)
    )
      marks.shift();
    for (const mark of marks) {
      const a = locate(mark.d - 1, mark.lane);
      for (const side of [-0.55, 0.55]) {
        const [x, y, k, z] = project(
          a.p.x + a.v.z * side,
          0,
          a.p.z - a.v.x * side,
        );
        if (z < 1) continue;
        g.fillStyle =
          "rgba(18,21,23," + 0.34 * (1 - (clock - mark.at) / 1.9) + ")";
        g.fillRect(x, y, k * 0.16, k * 0.24);
      }
    }
    const objects = [];
    const v = race.v;
    if (v)
      for (const o of v.items) {
        if (o.done || o.d - origin > 94 || o.d - origin < -9) continue;
        const p =
          o.kind === "tyre"
            ? locate(o.d, o.lane).p
            : (o.point ??= locate(o.d, o.lane).p);
        const [x, y, k, z] = project(p.x, 0, p.z);
        if (z > 1 && x > -k * 8 && x < width + k * 8)
          objects.push({ x, y, k, z, o });
      }
    function item(name, p, size, angle, hero = false) {
      const [x, y, k, z] = project(p.x, size / 2, p.z);
      const w = size * k * 1.17;
      if (
        z < 1 ||
        z > (scale <= 0.8 && !hero ? 110 : 160) ||
        x + w < 0 ||
        x - w > width
      )
        return;
      objects.push({
        name,
        x,
        y,
        k,
        z,
        w,
        angle:
          angle - Math.atan2(p.x - camera.position.x, p.z - camera.position.z),
        hero,
      });
    }
    for (const o of scenery) {
      if (Math.abs(relativeDistance(o.d, origin, length)) < 150)
        item(o.name, o.p, o.size, o.angle);
    }
    race.traffic.forEach((r, i) => {
      const a = locate(r.distance, r.lane);
      item(i % 3 ? "taxi" : "bus", a.p, i % 3 ? 4.2 : 8, a.angle);
    });
    [race.player, ...race.rivals].forEach((r, i) => {
      const a = locate(r.distance, r.lane);
      item(
        "auto",
        a.p,
        3.6,
        a.angle + (i ? 0 : r.drift * 0.22 + r.spinoutAngle),
        !i,
      );
    });
    objects.sort((a, b) => b.z - a.z);
    for (const { name, x, y, k, z, w, angle, hero, o } of objects) {
      g.save();
      g.translate(x, y);
      g.globalAlpha = Math.min(1, Math.max(0.08, (155 - z) / 105));
      if (o) {
        roadArt(g, o, k, clock);
        g.restore();
        continue;
      }
      const ground = w / 2.34;
      if (street(g, name, k, ground)) {
        g.restore();
        continue;
      }
      {
        const { image, n, cols } = sheets[name],
          index = viewIndex(angle, n);
        for (let j = 0; j < 4; j++) {
          g.fillStyle = name === "palm" ? "#11161c15" : "#11161c31";
          g.beginPath();
          g.ellipse(
            0.035 * w,
            ground + w * (name === "auto" ? 0.05 : 0),
            w * ((name === "palm" ? 0.19 : 0.32) - j * 0.035),
            w * (0.057 - j * 0.009),
            -0.06,
            0,
            tau,
          );
          g.fill();
        }
        if (hero && v) {
          g.translate(0, -Math.sin((v.jump / 1.15) * Math.PI) * k * 1.35);
          if (v.shield && !v.transition) {
            g.strokeStyle = "#65dbffad";
            g.lineWidth = 2;
            g.beginPath();
            g.ellipse(
              0,
              ground - w * 0.29,
              w * 0.32,
              w * 0.37,
              0,
              0,
              Math.PI * 2,
            );
            g.stroke();
          }
        }
        const drawVehicle = (vehicle) => {
          g.save();
          if (hero && vehicle === "bike") {
            const b = w * 0.76;
            g.translate(0, ground + w * 0.055);
            g.rotate(-race.player.lateralSpeed * 0.036);
            const sheet = events?.boosting ? sheets.wheelie : sheets.bike;
            const tile = viewIndex(angle, sheet.n);
            g.drawImage(
              sheet.image,
              (tile % sheet.cols) * 256,
              Math.floor(tile / sheet.cols) * 256,
              256,
              256,
              -b / 2,
              -b * 0.93,
              b,
              b,
            );
            if (events?.boosting) {
              g.fillStyle = "#56ffff";
              for (const side of [-1, 1])
                g.fillRect(
                  side * w * 0.081,
                  -w * 0.18,
                  w * 0.018,
                  w * (0.15 + 0.06 * Math.sin(clock * 35)),
                );
            }
            g.restore();
            return;
          }
          if (hero) g.rotate(-race.player.lateralSpeed * 0.009);
          const lift =
            name === "auto"
              ? 0.32
              : name === "bus"
                ? 0.215
                : name === "taxi"
                  ? 0.23
                  : 0.5;
          const bounce = hero
            ? 0.004 *
              w *
              Math.min(race.player.speed / 24, 1) *
              Math.sin(origin * 1.45)
            : 0;
          g.translate(0, ground - (lift * w) / 1.17 + bounce);
          g.drawImage(
            image,
            (index % cols) * 256,
            Math.floor(index / cols) * 256,
            256,
            256,
            -w / 2,
            -w / 2,
            w,
            w,
          );
          if (hero && Math.cos(angle) > 0.8) {
            const dx = w * 0.36 * Math.sin((index * tau) / n);
            g.fillStyle = "#f74124";
            for (const side of [-1, 1]) {
              g.beginPath();
              g.arc(dx + side * w * 0.169, w * 0.095, w * 0.012, 0, tau);
              g.fill();
            }
            g.fillStyle = "#191b1b";
            g.fillRect(dx - w * 0.11, w * 0.135, w * 0.22, w * 0.07);
            g.fillStyle = "#36cdbb";
            g.fillRect(dx - w * 0.09, w * 0.145, w * 0.18, w * 0.05);
            g.fillStyle = "#10272c";
            g.font = "bold " + w * 0.038 + "px sans-serif";
            g.textAlign = "center";
            g.fillText("MH 02 26", dx, w * 0.184);
            if (events?.drifting) {
              g.fillStyle = "#cfcbc655";
              for (let j = 0; j < 9; j++) {
                const t = mod(clock * 2 + j / 9, 1);
                g.beginPath();
                g.arc(
                  dx +
                    w * (((j % 2) - 0.5) * 0.37 - race.player.drift * t * 0.13),
                  w * (0.27 + t * 0.18),
                  w * t * 0.09,
                  0,
                  tau,
                );
                g.fill();
              }
            }
            if (events?.boosting) {
              g.fillStyle = "#ffb95c";
              for (const side of [-1, 1])
                g.fillRect(
                  dx + side * w * 0.09,
                  w * 0.21,
                  w * 0.03,
                  w * (0.07 + 0.02 * Math.sin(clock * 32)),
                );
            }
          }
          g.restore();
        };
        if (hero && v) {
          if (v.transition > 0) {
            const u = phase(v.vehicle, v.transition),
              idx = Math.round(47 * u),
              size = w * 1.466;
            g.save();
            g.translate(0, ground - 0.2735 * w);
            g.rotate(-race.player.lateralSpeed * 0.009);
            g.drawImage(sheets.fold[idx], -size / 2, -size / 2, size, size);
            g.restore();
          } else drawVehicle(v.vehicle);
          if (v.p.owned.includes("paint")) {
            g.fillStyle = "#00fce6";
            g.fillRect(-w * 0.134, ground - w * 0.005, w * 0.268, w * 0.021);
          }
          if (v.p.owned.includes("kit")) {
            g.fillStyle = "#ffc341";
            for (const j of [-1, 1])
              g.fillRect(j * w * 0.128, ground - w * 0.13, w * 0.024, w * 0.14);
          }
          if (race.finished) {
            const side = v.vehicle === "bike" ? -0.095 : -0.2;
            g.save();
            g.translate(side * w, ground - 0.5 * w);
            g.rotate(-0.95 + 0.35 * Math.sin(clock * 8));
            g.lineCap = "round";
            g.strokeStyle = "#0d344f";
            g.lineWidth = w * 0.048;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, -w * 0.16);
            g.stroke();
            g.fillStyle = "#ffc03e";
            g.beginPath();
            g.arc(0, -w * 0.18, w * 0.036, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }
        } else drawVehicle(name);
      }
      g.restore();
    }
  }
  return { domElement, setSize, load, render };
}
