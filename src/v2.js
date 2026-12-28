import { DURATION } from "./mechanics.js";
export const prices = { paint: 15, horn: 20, kit: 35, turbo: 50 };
export function profile() {
  try {
    const p = JSON.parse(localStorage.getItem("marine-v2"));
    if (
      p &&
      Number.isSafeInteger(p.bank) &&
      p.bank >= 0 &&
      Array.isArray(p.owned)
    )
      return p;
  } catch {}
  return { bank: 0, owned: [], best: 0 };
}
export function save(p) {
  try {
    localStorage.setItem("marine-v2", JSON.stringify(p));
  } catch {}
}
export function buy(p, id) {
  if (!prices[id] || p.bank < prices[id] || p.owned.includes(id)) return false;
  p.bank -= prices[id];
  p.owned.push(id);
  save(p);
  return true;
}
export function init(r, vehicle, p) {
  const v = (r.v = {
    vehicle,
    p,
    coins: 0,
    hp: 100,
    shield: false,
    magnet: 0,
    double: 0,
    jump: 0,
    slip: 0,
    transition: 0,
    used: new Set(),
    items: [],
    clean: true,
    gate: 0,
    drift: 0,
    toast: "",
    until: 0,
    checkpoint: 0,
    damageAt: -2,
    lap: 0,
  });
  for (let lap = 0; lap < 3; lap++) {
    const add = (kind, m, lane = 0) =>
      v.items.push({ kind, d: (lap + m / 720) * r.length, lane, lap });
    for (const m of [
      18, 27, 36, 50, 113, 124, 135, 211, 221, 231, 310, 321, 332, 406, 418,
      430, 566, 577, 588, 685, 696,
    ])
      add("coin", m, m > 200 && m < 250 ? 2.4 : 0);
    add("zone", 72);
    add("zone", 374);
    add("shield", 60);
    add("pothole", 119, -3.5);
    add("barrier", 150, 3.5);
    add("ramp", 175);
    add("crate", 192);
    add("nitro", 246);
    add("oil", 265, -2.8);
    add("magnet", 290);
    add("bump", 307, 3);
    add("water", 348, -3.5);
    add("double", 403);
    add("tyre", 442, 3);
    add("repair", 465);
    add("closure", 490, -4);
    add("cone", 518, -1.5);
    add("cone", 545, 1.5);
    add("cone", 572, -1.5);
    add("cone", 599, 1.5);
    add("ramp", 625);
    add("barrier", 641);
    add("checkpoint", 672);
  }
  return v;
}
export function zone(r) {
  const m = (r.player.distance / r.length) * 720;
  return r.v.items.find(
    (o) =>
      o.kind === "zone" &&
      m >= (o.d / r.length) * 720 - 1e-6 &&
      m < (o.d / r.length) * 720 + 70 &&
      !r.v.used.has(o),
  );
}
export function message(r, s) {
  r.v.toast = s;
  r.v.until = r.time + 1.2;
}
export function swap(r) {
  const v = r.v,
    gate = zone(r);
  if (!gate || r.finished || r.player.spinoutTime || v.jump) return false;
  v.used.add(gate);
  v.from = v.vehicle;
  v.vehicle = v.vehicle === "auto" ? "bike" : "auto";
  v.transition = DURATION;
  message(r, v.vehicle === "bike" ? "BIKE  /  AGILITY" : "AUTO  /  ARMOUR");
  return true;
}
export function moveTraffic(r) {
  r.traffic.forEach((car, i) => {
    if (i % 3 === 0)
      car.lane = (i % 2 ? 1 : -1) * (5.35 + 1.3 * Math.sin(r.time * 0.66 + i));
  });
  for (const o of r.v.items)
    if (o.kind === "tyre") o.lane = 4 * Math.sin(r.time * 1.3);
}
export function advance(r, prev, event, dt) {
  const v = r.v,
    p = r.player;
  for (const key of ["magnet", "double", "jump", "slip", "transition"])
    v[key] = Math.max(0, v[key] - dt);
  function prize(n, label) {
    const amount = n * (v.double ? 2 : 1);
    v.coins += amount;
    if (label) message(r, label + "  +" + amount);
  }
  function damage(label) {
    if (v.shield) {
      v.shield = false;
      message(r, "SHIELD BLOCK");
      return;
    }
    v.clean = false;
    v.hp = Math.max(0, v.hp - (v.vehicle === "bike" ? 15 : 10));
    p.speed *= v.vehicle === "bike" ? 0.53 : 0.74;
    message(r, label);
  }
  if (
    event.impact &&
    r.time - v.damageAt > 3 &&
    (event.impactType !== "rival" || event.impactSpeed > 10)
  ) {
    damage("CONTACT");
    v.damageAt = r.time;
  }
  if (event.drifting) {
    v.drift += dt;
    if (v.drift >= 0.55) {
      prize(2, "DRIFT");
      v.drift = 0;
    }
  } else v.drift = 0;
  for (const car of r.traffic) {
    const d = car.distance + Math.floor(prev / r.length) * r.length;
    const gap =
      Math.abs(p.lane - car.lane) -
      car.halfWidth -
      (v.vehicle === "bike" ? 0.39 : 0.7);
    if (prev < d && p.distance >= d && gap > 0 && gap < 0.7 && p.speed > 14)
      prize(2, "NEAR MISS");
  }
  for (const o of v.items) {
    if (o.done || o.kind === "zone" || o.d > p.distance || o.d < prev) continue;
    o.done = true;
    const delta = p.lane - o.lane,
      gap = Math.abs(delta);
    if (o.kind === "checkpoint") {
      if (r.time - v.checkpoint < 30) prize(6, "CHECKPOINT");
      else message(r, "TIME MISSED");
      v.checkpoint = r.time;
      continue;
    }
    if (o.kind === "cone") {
      if (delta * o.lane < 0 && gap > 1) {
        if (++v.gate === 4) prize(6, "SLALOM");
      } else v.gate = 0;
    }
    if (
      gap >
      (o.kind === "coin" && v.magnet
        ? 6
        : o.kind === "closure"
          ? 2.7
          : o.kind === "ramp"
            ? 1.7
            : v.vehicle === "bike"
              ? 0.94
              : 1.22)
    )
      continue;
    switch (o.kind) {
      case "coin":
        prize(1);
        break;
      case "shield":
        v.shield = true;
        message(r, "SHIELD");
        break;
      case "repair":
        v.hp = Math.min(100, v.hp + 40);
        message(r, "REPAIR");
        break;
      case "nitro":
        p.boost = 1;
        message(r, "NITRO FULL");
        break;
      case "magnet":
        v.magnet = 6;
        message(r, "MAGNET");
        break;
      case "double":
        v.double = 7;
        message(r, "DOUBLE COINS");
        break;
      case "ramp":
        if (p.speed > 12) {
          v.jump = 1.15;
          prize(3, "AIRTIME");
        }
        break;
      default:
        if (v.jump) break;
        if (o.kind === "barrier" && v.vehicle === "auto" && p.speed > 18) {
          prize(2, "RAM");
          break;
        }
        const blocked = v.shield;
        damage(o.kind.toUpperCase());
        if (!blocked && ["oil", "water"].includes(o.kind)) v.slip = 0.85;
    }
  }
  if (p.distance >= r.length * (v.lap + 1)) {
    if (v.clean) prize(10, "PERFECT LAP");
    v.clean = true;
    v.gate = 0;
    v.lap++;
  }
}
export function settle(r, rank) {
  const v = r.v;
  if (v.paid || !r.finished) return;
  v.paid = true;
  v.coins += Math.max(2, 14 - 2 * rank);
  v.p.bank += v.coins;
  v.record = !v.p.best || r.time < v.p.best;
  if (v.record) v.p.best = r.time;
  save(v.p);
}
