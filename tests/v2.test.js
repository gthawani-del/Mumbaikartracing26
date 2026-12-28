import test from "node:test";
import assert from "node:assert/strict";
import { newRace, tick } from "../src/race.js";
import { init, swap, advance, buy, profile } from "../src/v2.js";
function race(type = "auto") {
  const r = newRace(720);
  init(r, type, profile());
  return r;
}
test("swap only once inside each marked zone, resets on next lap", () => {
  const r = race();
  assert.equal(swap(r), false);
  r.player.distance = 96;
  assert.ok(swap(r));
  assert.equal(r.v.vehicle, "bike");
  assert.equal(swap(r), false);
  r.player.distance += 720;
  assert.ok(swap(r));
  assert.equal(r.v.vehicle, "auto");
});
test("bike accelerates faster", () => {
  const a = race(),
    b = race("bike");
  for (const r of [a, b]) tick(r, { accelerate: true }, 0.05);
  assert.ok(b.player.speed > a.player.speed);
});
test("coin collected once, shield intercepts damage", () => {
  const r = race();
  const hit = (kind) => {
    const o = r.v.items.find((o) => o.kind === kind);
    r.player.distance = o.d;
    r.player.lane = o.lane;
    advance(r, o.d - 1, {}, 0.03);
  };
  hit("coin");
  hit("coin");
  assert.equal(r.v.coins, 1);
  hit("shield");
  hit("oil");
  assert.equal(r.v.hp, 100);
  assert.equal(r.v.shield, false);
});
test("cosmetics cannot overdraw or charge twice", () => {
  const p = profile();
  assert.equal(buy(p, "paint"), false);
  p.bank = 100;
  assert.ok(buy(p, "paint"));
  const n = p.bank;
  buy(p, "paint");
  assert.equal(p.bank, n);
});
import { settle, moveTraffic } from "../src/v2.js";
test("damage, repairs and powerups have distinct outcomes", () => {
  const r = race("bike");
  function hit(kind) {
    const o = r.v.items.find((o) => o.kind === kind);
    r.player.distance = o.d;
    r.player.lane = o.lane;
    advance(r, o.d - 0.1, {}, 0.03);
  }
  hit("pothole");
  assert.equal(r.v.hp, 85);
  hit("nitro");
  assert.equal(r.player.boost, 1);
  hit("magnet");
  assert.ok(r.v.magnet);
  hit("double");
  assert.ok(r.v.double);
  hit("repair");
  assert.equal(r.v.hp, 100);
});
test("a jump clears the crate, then lands", () => {
  const r = race();
  r.player.speed = 31;
  const ramp = r.v.items.find((o) => o.kind === "ramp");
  r.player.distance = ramp.d;
  advance(r, ramp.d - 1, {}, 0.04);
  assert.ok(r.v.jump > 0);
  for (let i = 0; i < 31; i++) {
    const prev = r.player.distance;
    r.player.distance += 1.24;
    advance(r, prev, {}, 0.04);
  }
  assert.equal(r.v.hp, 100);
  assert.equal(r.v.jump, 0);
});
test("second zone allows return, bus movement leaves escape room", () => {
  const r = race();
  r.player.distance = 90;
  swap(r);
  r.player.distance = 400;
  assert.ok(swap(r));
  assert.equal(r.v.vehicle, "auto");
  const lane = r.traffic[0].lane;
  r.time = 3;
  moveTraffic(r);
  assert.notEqual(r.traffic[0].lane, lane);
  assert.ok(Math.abs(r.traffic[0].lane) > 3);
});
test("finish pays only once and restart clears transient items", () => {
  const r = race();
  r.v.coins = 25;
  r.time = 80;
  settle(r, 1);
  assert.equal(r.v.p.bank, 0);
  r.finished = true;
  settle(r, 1);
  const bank = r.v.p.bank;
  assert.ok(bank > 25);
  settle(r, 1);
  assert.equal(bank, r.v.p.bank);
  const v = init(newRace(720), "auto", r.v.p);
  assert.equal(v.coins, 0);
  assert.equal(v.p.bank, bank);
});
