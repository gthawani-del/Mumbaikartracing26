export function burst(canvas, t) {
  if (t > 5) {
    canvas.hidden = true;
    return;
  }
  const g = canvas.getContext("2d");
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  const w = canvas.width,
    h = canvas.height;
  g.clearRect(0, 0, w, h);
  const colors = ["#ffb341", "#66ffe2", "#ff7055", "#f7fcfc"];
  for (let i = 0; i < 126; i++) {
    g.fillStyle = colors[i % 4];
    g.fillRect(
      (i * 177.3 + t * 28 + 24 * Math.sin(t * 4 + i)) % w,
      (i * 37 + t * (135 + (i % 7) * 32)) % h,
      3 + 4 * Math.abs(Math.sin(i + t * 9)),
      8,
    );
  }
  for (let i = 0; i < 4; i++) {
    const f = (t + i * 0.36) % 1.38;
    g.globalAlpha = Math.max(0, 1 - f);
    for (let j = 0; j < 28; j++) {
      const a = (j * Math.PI) / 14,
        r = f * (95 + (j % 3) * 23);
      g.fillStyle = colors[i];
      g.fillRect(
        w * (i % 2 ? 0.85 : 0.15) + Math.cos(a) * r,
        h * (i < 2 ? 0.23 : 0.57) + Math.sin(a) * r + f * f * 36,
        4,
        4,
      );
    }
  }
  g.globalAlpha = 1;
}
export function tone(ctx, hz, duration, delay = 0, drum = false) {
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = drum ? "sine" : "triangle";
  o.frequency.setValueAtTime(hz, t);
  if (drum) o.frequency.exponentialRampToValueAtTime(55, t + duration);
  g.gain.setValueAtTime(drum ? 0.24 : 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(t);
  o.stop(t + duration);
}
export function cheer(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    data = b.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] =
      (Math.random() - 0.5) * 0.12 * Math.sin((Math.PI * i) / data.length);
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  src.buffer = b;
  filter.type = "bandpass";
  filter.frequency.value = 1060;
  src.connect(filter);
  filter.connect(ctx.destination);
  src.start();
  for (let i = 0; i < 12; i++)
    tone(ctx, [175, 331, 225, 310][i % 4], 0.23, 0.145 * i, true);
}
