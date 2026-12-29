// Keep the native-sized snapshot and release the empty backing store
// created by transferToImageBitmap before decoding the next sheet.
export function staticCanvas(w, h) {
  if (typeof OffscreenCanvas === "function") return new OffscreenCanvas(w, h);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function snapshot(canvas) {
  if (!canvas.transferToImageBitmap) return canvas;
  const bitmap = canvas.transferToImageBitmap();
  canvas.width = canvas.height = 0;
  return bitmap;
}
