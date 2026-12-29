import { promenade, offshore } from "./promenade.js";
import { projectionPool } from "./projection.js";
import { pack, layout } from "./atlas.js";
import { phase, STEPS, VIEWS } from "./mechanics.js";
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
  const g = domElement.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  });
  let sky, street, waterfront;
  const sheets = {};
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
  const points = projectionPool(),
    { project } = points;
  const transform = new DOMMatrix();
  const objects = [];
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
  for (let i=0;i<8;i++) {
    const stop=(i+.45)*length/8;
    for (const side of [-1,1]) {
      add("stop",stop,side*11.8,3.18);
      add("walk"+i%6,stop+2,side*10.4,1.8);
      add("walk"+(i+3)%6,stop-1.4,side*10.1,1.8);
    }
    const stall=(i+.81)*length/8;
    add("cart"+i%3,stall,i%2?10.9:-11.8,2.79);
    add("walk"+(i+1)%6,stall+2,i%2?10:-10,1.8);
  }
  add("cinema",length*.165,18.5,11.43);
  // Keep the concrete breakers behind the seawall.
  for(let i=0;i<144;i++) add("rocks",i*length/144,-16.9,1.4);
  const sections = Array.from({ length: 288 }, (_, i) =>
    locate((i * length) / 288),
  );
  let scale = 1,
    width,
    height,
    frames = 0,
    stamp = 0;
  domElement.addEventListener("contextrestored", () => {
    frames = stamp = 0;
  });
  function setSize(w, h) {
    const ratio = Math.min(1, Math.sqrt(360000 / (w * h))) * scale;
    width = Math.max(1, Math.round(w * ratio));
    height = Math.max(1, Math.round(h * ratio));
    if (domElement.width !== width) domElement.width = width;
    if (domElement.height !== height) domElement.height = height;
  }
  async function load() {
    // Decode and compact one sheet at a time before the countdown.
    // Decode the biggest sources before allocating the skyline and streets.
    const area = ([size, cols, rows]) => size * size * cols * rows;
    const names = Object.keys(layout).sort(
      (a, b) => area(layout[b]) - area(layout[a]),
    );
    for (const name of names) {
      if (name === "bike") continue; // Both road poses share the rig sheet.
      const url = "/assets/" + name + "-views.webp";
      let image;
      if (typeof createImageBitmap === "function") {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Cannot load " + name);
        image = await createImageBitmap(await response.blob());
      } else {
        image = new Image();
        image.src = url;
        await image.decode();
      }
      sheets[name] = pack(image, layout[name]);
      // Let the browser dispose of decoder buffers before the next allocation.
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    // Prepare the first scaled blits outside the timed race, including the
    // side-on poses that are never drawn in the menu.
    const warm = document.createElement("canvas");
    warm.width = warm.height = 320;
    const ctx = warm.getContext("2d", { willReadFrequently: true });
    for (let i = 0; i < STEPS; i++) {
      sheets.fold.draw(ctx, i, 0, 0, 320);
      if ((i+1) % 12 === 0) ctx.getImageData(0, 0, 1, 1);
    }
    warm.width = warm.height = 0;
    sky = bay();
    street = streets();
    waterfront = promenade();
  }
  function render(camera, race, events, clock) {
    if (g.isContextLost?.()) return;
    const now = performance.now();
    if (now - stamp > 2500) frames = stamp = 0;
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
    points.begin(m, width, height, f);
    const horizon = Math.round(height / 2 - (f * m[6]) / m[5]);
    const yaw = -Math.atan2(m[2], m[10]);
    const span = Math.round(f * tau),
      left = Math.round(width / 2 - span / 2 + yaw * f);
    g.fillStyle = "#476f79";
    g.fillRect(0, 0, width, height);
    for (let x = left - span; x < width; x += span)
      if (x + span > 0)
        g.drawImage(sky, x, horizon - f * 0.785, span, f * 0.98125 + 1);
    offshore(g,left,span,horizon,f,clock);
    for (let i = 0; i < (scale <= 0.8 ? 28 : 90); i++) {
      const y = horizon + (((i * 47) % 137) * height) / 1000;
      g.fillStyle = i % 3 ? "#fec99838" : "#34425257";
      g.fillRect(mod(i * 193 + yaw * f + clock * 3, width), y, 2 + (i % 31), 1);
    }
    const origin = race.player.distance;
    function quad(a, b, c, d, color) {
      // Reject fully clipped strips before allocating a canvas path.
      if (
        Math.min(a[1], b[1], c[1], d[1]) > height + 2 ||
        Math.max(a[1], b[1], c[1], d[1]) < -2 ||
        Math.min(a[0], b[0], c[0], d[0]) > width + 2 ||
        Math.max(a[0], b[0], c[0], d[0]) < -2
      )
        return;
      g.fillStyle = color;
      g.strokeStyle = color;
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
    transform.e = -race.player.lane * 32;
    transform.f = origin * 20;
    asphalt.setTransform(transform);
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
    objects.length = 0;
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
    for(let i=0;i<22;i++) {
      const d = mod((i+.28)*length/22 + clock*(2.3+i%4*.36),length);
      if(Math.abs(relativeDistance(d,origin,length))>95) continue;
      item("run"+i%4,locate(d,-9.95-(i%2)*.84).p,1.89,0);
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
    // Keep passing vehicles from covering the rig when the camera moves
    // into the adjacent lane. Only fade objects between the lens and driver.
    const subject = v?.transition > 0 && objects.find((obj) => obj.hero);
    for (const { name, x, y, k, z, w, angle, hero, o } of objects) {
      g.save();
      g.translate(x, y);
      g.globalAlpha = Math.min(1, Math.max(0.08, (155 - z) / 105));
      if (subject && !hero && z < subject.z) g.globalAlpha *= .13;
      if (o) {
        roadArt(g, o, k, clock);
        g.restore();
        continue;
      }
      const ground = w / 2.34;
      if (street(g, name, k, ground) || waterfront(g,name,k,ground,clock)) {
        g.restore();
        continue;
      }
      {
        const { n } = sheets[name],
          index = viewIndex(angle, n);
        for (let j = 0; j < 4; j++) {
          g.fillStyle = name === "palm" ? "#11161c15" : "#11161c31";
          g.beginPath();
          g.ellipse(
            0.035 * w,
            ground + w * (hero ? -.005 : name === "auto" ? 0.05 : 0),
            w * ((hero && v?.transition ? .39 : name === "palm" ? .19 : .32) - j * .035),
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
          if (hero && v) {
            const bike = vehicle === "bike";
            const switching = v.transition > 0;
            const tile = switching
              ? Math.round((STEPS - 1) * phase(vehicle, v.transition))
              : STEPS + (bike ? VIEWS : 0) + viewIndex(angle, VIEWS);
            const size = w * 1.09;
            const bounce = .004 * w * Math.min(race.player.speed / 24, 1) *
              Math.sin(origin * 1.45);
            g.translate(0, ground + bounce);
            g.rotate(-race.player.lateralSpeed * (bike && !switching ? .036 : .009));
            if (bike && events?.boosting && !switching) {
              g.fillStyle = "#56ffff";
              for (const side of [-1, 1])
                g.fillRect(side * w * .081, -w * .18, w * .018,
                  w * (.15 + .06 * Math.sin(clock * 35)));
              sheets.wheelie.draw(g, viewIndex(angle, sheets.wheelie.n),
                -.38*w, -.652*w, .76*w);
            } else {
              sheets.fold.draw(g, tile, -size / 2, -.844 * size, size);
            }
            if (!bike && !switching && Math.cos(angle) > .8) {
              const dx = w * .345 * Math.sin(angle);
              g.translate(0, -.268 * w);
              g.fillStyle = "#163133";
              g.font = "bold " + w * .03 + "px sans-serif";
              g.textAlign = "center";
              g.fillText("MH 02 26", dx, w * .095);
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
            return;
          }
          const lift = name === "auto" ? .32 : name === "bus" ? .215 :
            name === "taxi" ? .23 : .5;
          g.translate(0, ground - lift * w / 1.17);
          sheets[name].draw(g, index, -w / 2, -w / 2, w);
          g.restore();
        };
        if (hero && v) {
          drawVehicle(v.vehicle);
          if (!v.transition && v.p.owned.includes("paint")) {
            g.fillStyle = "#00fce6";
            g.fillRect(-w * 0.134, ground - w * 0.005, w * 0.268, w * 0.021);
          }
          if (!v.transition && v.p.owned.includes("kit")) {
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
