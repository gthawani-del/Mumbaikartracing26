import test from "node:test";
import assert from "node:assert/strict";
import { layout, pack } from "../src/atlas.js";

test("every pose retains its original centre and pixel scale", () => {
  const copies = [];
  const ctx = {
    drawImage: (...args) => copies.push(args.slice(1)),
    getImageData() {},
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    for (const spec of Object.values(layout)) {
      copies.length = 0;
      const [size, cols, rows] = spec;
      let closed = false;
      const atlas = pack(
        {
          close: () => {
            closed = true;
          },
        },
        spec,
      );
      assert.ok(closed);
      assert.equal(atlas.n, rows * cols);
      assert.equal(copies.length, atlas.n);
      for (let i = 0; i < atlas.n; i++) {
        const [sx, sy, w, h, x, y] = copies[i];
        atlas.draw(ctx, i, -size, -size, 2 * size);
        assert.deepEqual(copies.pop(), [
          x,
          y,
          w,
          h,
          2 * (sx % size) - size,
          2 * (sy % size) - size,
          2 * w,
          2 * h,
        ]);
      }
    }
  } finally {
    delete globalThis.document;
  }
});
