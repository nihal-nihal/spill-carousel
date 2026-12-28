document.body.style.background = "#f2f2f2";
function gradient(x, y, X, Y, ...colors) {
  const g = c.createLinearGradient(x, y, X, Y);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function glow(x, y, r, light, dark) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  return g;
}
function shadow(blur = 0, y = 0, color = "#0004") {
  c.shadowColor = blur ? color : "transparent";
  c.shadowBlur = blur;
  c.shadowOffsetY = y;
}
function stroke(points, color, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = c.lineCap = "round";
  c.stroke();
}
function cable(x, y, dx, dy, swing) {
  const path = Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    return [
      x + dx * t + swing * sin(t * Math.PI),
      y + dy * t - 30 * sin(t * Math.PI),
    ];
  });
  stroke(path, "#161619", 6);
  stroke(
    path.map(([x, y]) => [x, y - 1]),
    "#555",
    1.5,
  );
}
function metal(y, h) {
  return gradient(0, y, 0, y + h, "#fff", "#b5b5b7", "#f4f4f5", "#88898b");
}
const W = 480,
  H = 640;
function scene(n) {
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const g = el.getContext("2d");
  let seed = n + 49;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 0, 0, H);
  const palette = [
    ["#688cad", "#fbd59e", "#3a647b"],
    ["#303b65", "#fa9071", "#533453"],
    ["#97ab9f", "#f3efda", "#578981"],
  ][n];
  palette.forEach((s, i) => sky.addColorStop(i * 0.5, s));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#ffefd4";
  g.beginPath();
  g.arc(120 + n * 112, 176 - n * 20, 46, 0, TAU);
  g.fill();
  for (let layer = 0; layer < 5; layer++) {
    g.fillStyle = ["#292f48", "#241a36", "#182e2d"][n];
    g.globalAlpha = 0.17 + 0.12 * layer;
    let noise = 0;
    for (let x = 0; x < W; x++) {
      noise = noise * 0.965 + rand() * 6 - 3;
      const y =
        200 +
        layer * 33 +
        noise +
        42 * sin(x * 0.012 + layer * 2 + n) +
        16 * cos(x * 0.032 + n);
      g.fillRect(x, y, 1, 410 - y);
      if (layer > 2 && rand() < 0.3) {
        const h = rand() * 72;
        g.beginPath();
        g.moveTo(x - 7, y + 3);
        g.lineTo(x, y - h);
        g.lineTo(x + 7, y + 3);
        g.fill();
      }
    }
  }
  for (let y = 410; y < H; y++) {
    g.globalAlpha = 0.48;
    g.drawImage(el, 0, 818 - y, W, 1, rand() * 18 - 9, y, W, 1);
    g.fillStyle = "#fff5";
    g.fillRect(rand() * W, y, rand() * 66, 1);
  }
  const img = g.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rand() * 16 - 8;
    for (let j = 0; j < 3; j++) img.data[i + j] += v;
  }
  g.putImageData(img, 0, 0);
  return { el, data: img.data };
}
const views = [0, 1, 2].map(scene),
  buffer = document.createElement("canvas");
buffer.width = W;
buffer.height = H;
const ctx = buffer.getContext("2d"),
  frame = ctx.createImageData(W, H),
  pixels = new Uint32Array(frame.data.buffer);
let index = 0,
  next = 0,
  progress = 1;
const threshold = new Float32Array(W * H);
run(
  380,
  400,
  (dt) => {
    let img = views[index].el;
    if (progress < 1) {
      progress = min(1, progress + dt * 0.92);
      const a = new Uint32Array(views[index].data.buffer),
        b = new Uint32Array(views[next].data.buffer);
      for (let i = 0; i < pixels.length; i++)
        pixels[i] = threshold[i] < progress ? b[i] : a[i];
      ctx.putImageData(frame, 0, 0);
      img = buffer;
      if (progress === 1) index = next;
    }
    shadow(23, 15);
    box(66, 36, 248, 328, 12, "white");
    shadow();
    c.save();
    box(70, 40, 240, 320, 9, "#fff");
    c.clip();
    c.drawImage(img, 70, 40, 240, 320);
    c.restore();
    for (let d of [-1, 1]) {
      const x = 190 + d * 94;
      shadow(6, 2);
      dot(x, 200, 16, "#fff");
      shadow();
      stroke(
        [
          [x - 3 * d, 195],
          [x + 2 * d, 200],
          [x - 3 * d, 205],
        ],
        "#222",
        1.7,
      );
    }
  },
  (t, x, y) => {
    const d = x > 190 ? 1 : -1;
    if (t !== "start" || progress < 1 || hypot(x - 190 - d * 94, y - 200) > 30)
      return;
    next = wrap(index + d, views.length);
    progress = 0;
    const a = views[index].data,
      b = views[next].data;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = j * W + i,
          r = hypot(i - 240 - d * 188, j - 320);
        const curl =
          sin(j * 0.046 + sin(i * 0.04) * 2) * 17 +
          cos(i * 0.061 + j * 0.02) * 12;
        threshold[k] = clamp(
          (r + min(1, r / 90) * (curl + (a[k * 4 + 1] - b[k * 4 + 1]) * 0.36)) /
            670,
          0,
          0.999,
        );
      }
  },
);
