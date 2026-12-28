// Run after replacing any sprite sheet. Requires FFmpeg.
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { layout } from "../src/atlas.js";
let full = 0,
  packed = 0;
for (const [
  name,
  [size, cols, rows, left, top, right, bottom],
] of Object.entries(layout)) {
  const alpha = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-threads",
      "1",
      "-i",
      "public/assets/" + name + "-views.webp",
      "-vf",
      "alphaextract",
      "-f",
      "rawvideo",
      "-",
    ],
    { maxBuffer: size * size * cols * rows + 1 },
  );
  assert.equal(alpha.length, size * size * cols * rows);
  full += alpha.length * 4;
  packed += (size - left - right) * (size - top - bottom) * cols * rows * 4;
  for (let i = 0; i < alpha.length; i++) {
    if (!alpha[i]) continue;
    const x = i % size,
      y = Math.floor(i / (size * cols)) % size;
    if (
      x < left + 2 ||
      x >= size - right - 2 ||
      y < top + 2 ||
      y >= size - bottom - 2
    )
      assert.fail(name + " crop touches visible pixels");
  }
}
console.log({ full, packed });
