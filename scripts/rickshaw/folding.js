import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { motorcycle } from "./bike.js";
import { pose } from "../../src/mechanics.js";

// Separate the existing one-piece GLB at the centre seam, waist and axles.
export async function buildRig(source) {
  const root = new T.Group(),
    bike = motorcycle(T);
  root.add(bike);
  const auto = (await new GLTFLoader().loadAsync(source)).scene.children[0];
  const geometry = auto.geometry.clone().rotateY(Math.PI / 2);
  geometry.scale(0.526, 0.526, 0.526);
  // Intersect faces with joint planes instead of leaving a serrated edge.
  const index = geometry.index.array;
  const groups = new Map();
  function cut(poly, axis, sign, offset = 0) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const v = poly[i],
        w = poly[(i + 1) % poly.length];
      const a = (v[axis] - offset) * sign,
        b = (w[axis] - offset) * sign;
      if (a >= 0) out.push(v);
      if (a * b < 0) out.push(v.map((c, j) => c + ((w[j] - c) * a) / (a - b)));
    }
    return out;
  }
  const { position, normal, uv } = geometry.attributes;
  const verts = Array.from({ length: position.count }, (_, i) => [
    position.getX(i),
    position.getY(i),
    position.getZ(i),
    normal.getX(i),
    normal.getY(i),
    normal.getZ(i),
    uv.getX(i),
    uv.getY(i),
  ]);
  for (const side of [-1, 1])
    for (const [layer, low, high] of [
      ["hood", 0.018, 1],
      ["sill", -0.145, 0.018],
      ["wheel", -1, -0.145],
    ]) {
      const data = [];
      for (let i = 0; i < index.length; i += 3) {
        const tri = [verts[index[i]], verts[index[i + 1]], verts[index[i + 2]]];
        const poly = cut(cut(cut(tri, 0, side), 1, 1, low), 1, -1, high);
        for (let j = 1; j < poly.length - 1; j++)
          data.push(...poly[0], ...poly[j], ...poly[j + 1]);
      }
      const geo = new T.BufferGeometry(),
        buffer = new T.InterleavedBuffer(new Float32Array(data), 8);
      for (const [name, n, offset] of [
        ["position", 3, 0],
        ["normal", 3, 3],
        ["uv", 2, 6],
      ])
        geo.setAttribute(
          name,
          new T.InterleavedBufferAttribute(buffer, n, offset),
        );
      groups.set(layer + side, { layer, side, geo });
    }
  const material = auto.material.clone();
  material.metalness = 0.05;
  material.roughness = 0.64;
  material.side = T.DoubleSide;
  for (const p of groups.values()) {
    const geo = p.geo;
    p.hinge = new T.Group();
    const piece = new T.Mesh(geo, material);
    p.anchor = new T.Vector3(
      p.side * 0.133,
      p.layer === "hood" ? 0.018 : p.layer === "wheel" ? -0.22 : -0.09,
      0,
    );
    piece.position.copy(p.anchor).negate();
    p.hinge.add(piece);
    root.add(p.hinge);
  }
  const rods = [];
  for (const side of [-1, 1])
    for (const y of [-0.13, 0.012])
      for (const z of [-0.33, 0.06]) {
        const link = new T.Mesh(
          new T.CylinderGeometry(0.014, 0.014, 1, 12),
          new T.MeshStandardMaterial({ color: 0xa0acb9, metalness: 0.36 }),
        );
        const hub = new T.Mesh(
          new T.CylinderGeometry(0.033, 0.033, 0.056, 12),
          new T.MeshStandardMaterial({ color: 0xff9e15 }),
        );
        hub.rotation.x = Math.PI / 2;
        root.add(link, hub);
        rods.push({ side, hub, link, y, z });
      }
  const axis = new T.Vector3(0, 1, 0);
  return {
    root,
    frame(t) {
      const { open, fold, rider, dock, axle, turn } = pose(t),
        spread = open * (1 - dock);
      root.rotation.y = 0.56 * turn;
      bike.visible = rider > 0;
      bike.scale.setScalar(0.435 * 0.76);
      bike.position.set(
        0,
        -0.32 + 0.316 - 0.17 * (1 - rider),
        0.17 * (1 - rider),
      );
      for (const part of bike.children) {
        if (part.userData.home === undefined)
          part.userData.home = part.position.y;
        const high = part.userData.home > 0.01;
        if (high) part.position.y = part.userData.home - (1 - rider) * 0.63;
        part.visible = !high || rider > 0.015;
      }
      for (const { hinge: h, side: s, anchor, layer } of groups.values()) {
        h.position.copy(anchor);
        h.visible = dock < 1;
        if (layer === "hood") {
          h.rotation.z = -s * (open * 1.13 + fold * 1.85);
          h.rotation.x = fold * 0.74;
          h.position.x = s * (0.133 + 0.24 * spread - 0.115 * dock);
          h.position.y += 0.105 * spread - 0.083 * fold;
          h.position.z = 0.08 * fold;
          h.scale.set(
            1 - 0.9 * dock,
            1 - 0.83 * dock,
            1 - 0.55 * fold - 0.38 * dock,
          );
        } else if (layer === "sill") {
          h.rotation.z = s * fold * 1.3;
          h.position.x += s * (0.19 * spread - 0.125 * dock);
          h.position.y += 0.106 * fold;
          h.scale.set(1 - 0.9 * dock, 1 - 0.76 * dock, 1 - 0.88 * dock);
        } else {
          h.position.x += s * (0.108 * spread - 0.128 * axle);
          h.position.y += 0.103 * axle;
          h.rotation.z = s * axle * 1.56;
          h.scale.set(1 - 0.88 * dock, 1 - 0.86 * dock, 1 - 0.92 * axle);
        }
      }
      for (const { link, hub, side: s, y, z } of rods) {
        const from = new T.Vector3(s * 0.056, y - 0.034, z);
        const to = new T.Vector3(
          s * (0.115 + (y > 0 ? 0.27 : 0.18) * spread),
          y + 0.087 * spread,
          z + 0.09 * fold,
        );
        hub.position.copy(to);
        link.position.copy(from).lerp(to, 0.5);
        const dir = to.sub(from);
        link.scale.y = dir.length();
        link.quaternion.setFromUnitVectors(axis, dir.normalize());
        link.visible = hub.visible = spread > 0.03;
      }
    },
  };
}
