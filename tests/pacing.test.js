import test from "node:test";
import assert from "node:assert/strict";
import { deadline } from "../src/pacing.js";

test("30 Hz holds through small callback jitter", () => {
  let due = 0,
    count = 0;
  for (let i = 0; i < 600; i++) {
    const now = (i * 1000) / 60 + Math.sin(i);
    if (now + 2 < due) continue;
    due = deadline(now, due);
    count++;
  }
  assert.equal(count, 300);
});

test("late frames drop stale deadlines instead of bursting", () => {
  assert.equal(deadline(1000, 100), 1000 + 1000 / 30);
  assert.ok(deadline(115, 100) > 131);
});

test("one late callback leaves the next refresh available for recovery", () => {
  const period = 1000 / 30;
  assert.ok(deadline(2 * period, period) <= 2.5 * period + 0.01);
});
