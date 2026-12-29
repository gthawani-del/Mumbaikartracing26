import { staticCanvas, snapshot } from "./static-surface.js";
// Native tile size, columns, rows, transparent insets (left, top, right, bottom).
// Measured across every view, leaving at least two pixels for interpolation.
export const layout = {
  auto: [256, 9, 8, 12, 52, 12, 30],
  fold: [256, 12, 13, 20, 28, 12, 20],
  bike: [256, 9, 8, 18, 28, 18, 12],
  wheelie: [256, 6, 4, 4, 16, 4, 14],
  taxi: [256, 4, 4, 10, 72, 10, 56],
  bus: [256, 4, 4, 12, 76, 12, 60],
  palm: [256, 2, 2, 50, 14, 50, 16],
};

export function pack(image, spec) {
  try {
    return compact(image, spec);
  } finally {
    if (image.close) image.close();
    else image.removeAttribute("src");
  }
}

function compact(image, [size, cols, rows, x, y, right, bottom]) {
  const w = size - x - right,
    h = size - y - bottom;
  const canvas = staticCanvas(w * cols, h * rows);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++)
      ctx.drawImage(
        image,
        j * size + x,
        i * size + y,
        w,
        h,
        j * w,
        i * h,
        w,
        h,
      );
  // Flush deferred draws before releasing the full-size decoder buffer.
  ctx.getImageData(0, 0, 1, 1);
  const source = snapshot(canvas);
  return {
    n: cols * rows,
    draw(g, index, left, top, width) {
      const k = width / size;
      g.drawImage(
        source,
        (index % cols) * w,
        Math.floor(index / cols) * h,
        w,
        h,
        left + x * k,
        top + y * k,
        w * k,
        h * k,
      );
    },
  };
}
