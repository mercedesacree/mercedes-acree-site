// The animated winter night in the Christmas welcome overlay, drawn on HTML5 canvas.
// christmas.js calls window.createChristmasScene(overlay) and then start() or stop().
// Everything is drawn in code, so there are no image files.
window.createChristmasScene = function createChristmasScene(overlay) {
  const TAU = Math.PI * 2;
  const MARGIN = 60; // extra width on each side, so layers can slide with the pointer
  const SLEIGH_EVERY = 22; // seconds between passes
  const SLEIGH_FLIGHT = 14; // seconds to cross the screen
  const MAX_TRAIL = 220;

  const back = document.createElement("canvas"); // the scene, behind the card
  const front = document.createElement("canvas"); // tap sparkles, in front of the card
  back.className = "xmas-scene";
  front.className = "xmas-sparkles";
  for (const canvas of [back, front]) canvas.setAttribute("aria-hidden", "true");
  const ctx = back.getContext("2d");
  const fx = front.getContext("2d");
  if (!ctx || !fx) return null; // the card still shows on plain midnight blue

  const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const between = (min, max) => min + Math.random() * (max - min);

  // Repeatable "random" numbers, so the scenery looks the same after a resize.
  function seeded(seed) {
    let a = seed;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return (min, max) => min + next() * (max - min);
  }

  /* ---------- Small reusable pictures ---------- */

  function picture(width, height, scale, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const c = canvas.getContext("2d");
    c.scale(scale, scale);
    draw(c);
    return canvas;
  }

  // A soft round blob. Each stop is [distance from the middle, opacity].
  const blob = (rgb, stops, size = 64) =>
    picture(size, size, 1, (c) => {
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      for (const [at, alpha] of stops) g.addColorStop(at, `rgba(${rgb},${alpha})`);
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
    });
  const glow = (rgb) => blob(rgb, [[0, 1], [0.25, 0.45], [1, 0]]);

  const ORNAMENTS = ["255,72,72", "255,205,84", "86,170,255", "255,120,200", "92,230,150", "255,240,214"].map(glow);
  const warmGlow = glow("255,184,84");
  const redGlow = glow("255,44,36");
  const smokePuff = glow("206,220,248");
  const moonGlow = blob("255,238,196", [[0, 0.75], [0.2, 0.42], [0.45, 0.15], [1, 0]], 256);
  const snowPuff = blob("255,255,255", [[0, 1], [0.45, 0.85], [1, 0]], 32);
  const bokehPuff = blob("232,241,255", [[0, 0.75], [0.68, 0.8], [0.84, 0.5], [1, 0]], 96);
  const sparkle = picture(48, 48, 1, (c) => {
    c.drawImage(glow("255,200,88"), 8, 8, 32, 32);
    c.fillStyle = "#fff3c9";
    c.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 ? 2.4 : 22;
      c.lineTo(24 + Math.cos((i * TAU) / 8) * r, 24 + Math.sin((i * TAU) / 8) * r);
    }
    c.fill();
  });
  // One thin vertical slice of each aurora ribbon: a bright lower edge, fading upward.
  const AURORA = ["52,232,150", "38,214,205", "160,104,255"].map((rgb) =>
    picture(1, 128, 1, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(0.55, `rgba(${rgb},0.35)`);
      g.addColorStop(0.86, `rgba(${rgb},0.95)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, 1, 128);
    }));

  function stamp(c, image, x, y, size, alpha) {
    if (alpha <= 0.01) return;
    c.globalAlpha = Math.min(1, alpha);
    c.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  /* ---------- Santa's sleigh: a dark silhouette with a thin moonlit edge ---------- */

  const SLEIGH_W = 312;
  const SLEIGH_H = 72;
  const POSES = 12;
  const NOSE = { x: 72 + 46 * 4 + 38.5, y: 32.5 }; // Rudolph leads

  function drawTeam(c, color, pose) {
    const shape = (d) => c.fill(new Path2D(d));
    const line = (d, width) => {
      c.lineWidth = width;
      c.stroke(new Path2D(d));
    };
    c.fillStyle = color;
    c.strokeStyle = color;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.save();
    c.translate(0, 8);
    // Santa, his sack and the sleigh
    shape("M4 34C1 20 5 12 12 13c6-3 11 3 9 9 1 4 0 8-1 12z");
    shape("M26 35c-2-13 3-21 10-21s11 8 11 21z");
    line("M38 20l9 3 5-3", 3.8);
    c.beginPath();
    c.arc(38, 8, 4.6, 0, TAU);
    c.fill();
    shape("M35 9c0 7 3 11 7 9 3-2 3-6 2-9z");
    shape("M32 6h12C43-1 36-6 27-4c-3 1-4 3-5 5 4-2 8 0 10 5z");
    c.beginPath();
    c.arc(21.5, 2.5, 2.3, 0, TAU);
    c.fill();
    shape("M6 34C4 26 5 22 0 18c8-3 13 3 14 9h29c5 0 6-5 6-11 9 0 9 10 6 18-2 7-6 10-12 10H18C10 44 7 41 6 34z");
    line("M17 43v7M42 43v7M4 51h47c8 0 11-4 11-11-3-2-6 0-5 3", 2);
    line("M52 21C64 31 72 32 84 32H272", 0.9);
    line("M54 34C66 37 74 37 84 36H270", 0.8);
    for (let i = 0; i < 5; i += 1) {
      const stride = (pose / POSES) * TAU + i * 1.3;
      c.save();
      c.translate(72 + 46 * i, 13 + Math.sin(stride) * 1.3);
      for (const [hipX, hipY, offset] of [[9, 26, 0], [12, 27, 0.7], [22, 27, 3.3], [24, 26, 4]]) {
        const swing = Math.sin(stride + offset) * 0.85;
        const fold = 0.25 + 0.9 * Math.max(0, Math.cos(stride + offset));
        const kneeX = hipX + Math.sin(swing) * 7;
        const kneeY = hipY + Math.cos(swing) * 7;
        c.lineWidth = 2.3;
        c.beginPath();
        c.moveTo(hipX, hipY);
        c.lineTo(kneeX, kneeY);
        c.stroke();
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(kneeX, kneeY);
        c.lineTo(kneeX + Math.sin(swing - fold) * 7.5, kneeY + Math.cos(swing - fold) * 7.5);
        c.stroke();
      }
      shape("M5 23c1-5 7-6 12-5 5 0 8-4 11-9l5 3c-2 6-3 11-6 15-4 4-15 4-19 2-3-1-4-3-3-6z");
      line("M6 21l-3-4", 2.4);
      c.beginPath();
      c.ellipse(33.5, 11.500, 5.6, 3.1, 0.25, 0, TAU);
      c.fill();
      shape("M29 9l-4-2 3 4z");
      line("M30 9C27 6 25 3 26-3M27 4l-5-3M26 0l-4-4M32 8.500c0-4 2-6 4-10M33 4l5-2M35 1l0-5", 1.200);
      c.restore();
    }
    c.restore();
  }

  /* ---------- Scenery, drawn once per screen size ---------- */

  let scene = null;
  let quality = 1;

  function pine(c, x, base, height, color, snow) {
    const width = height * 0.46;
    c.fillStyle = color;
    c.fillRect(x - height * 0.025, base - height * 0.1, height * 0.05, height * 0.13);
    for (let i = 0; i < 4; i += 1) {
      const top = base - height + height * 0.2 * i;
      const bottom = top + height * (0.26 + i * 0.03);
      const half = (width / 2) * (0.4 + i * 0.2);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, top);
      c.quadraticCurveTo(x + half * 0.4, bottom - height * 0.07, x + half, bottom);
      c.quadraticCurveTo(x, bottom + height * 0.035, x - half, bottom);
      c.quadraticCurveTo(x - half * 0.4, bottom - height * 0.07, x, top);
      c.fill();
      if (snow) {
        c.fillStyle = snow; // snow resting on the moonlit side of each branch
        c.beginPath();
        c.moveTo(x, top);
        c.quadraticCurveTo(x + half * 0.4, bottom - height * 0.07, x + half, bottom);
        c.quadraticCurveTo(x + half * 0.35, bottom - height * 0.045, x - half * 0.12, top + height * 0.07);
        c.fill();
      }
    }
  }

  function hill(c, width, height, ridge, from, to) {
    const g = c.createLinearGradient(0, ridge(0) - 20, 0, height);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) c.lineTo(x, ridge(x));
    c.lineTo(width + 8, height);
    c.fill();
  }

  // Jagged peaks with a shaded left face, a moonlit right face and ragged snow caps.
  function mountains(c, rand, width, height, base, low, high, spread, dark, light, cap) {
    for (let x = -spread; x < width + spread; x += spread * rand(0.55, 0.95)) {
      const tall = rand(low, high);
      const left = x - spread * rand(0.8, 1.15);
      const right = x + spread * rand(0.8, 1.15);
      const peak = base - tall;
      const lean = rand(-0.1, 0.1) * spread;
      const face = (edge, color) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x, peak);
        c.lineTo((x + edge) / 2 + rand(-4, 4), (peak + base) / 2 - tall * rand(0, 0.06));
        c.lineTo(edge, base + 2);
        c.lineTo(edge, height);
        c.lineTo(x + lean, height);
        c.lineTo(x + lean, base);
        c.lineTo(x + lean * 0.4 + rand(-3, 3), peak + tall * 0.45);
        c.fill();
      };
      face(left, dark);
      face(right, light);
      const snow = (edge, color) => {
        const depth = rand(0.34, 0.46);
        const reach = (edge - x) * depth;
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x, peak);
        c.lineTo(x + reach, peak + tall * depth);
        c.lineTo(x + reach * 0.72, peak + tall * depth * 0.84);
        c.lineTo(x + reach * 0.5, peak + tall * depth * 1.16);
        c.lineTo(x + reach * 0.28, peak + tall * depth * 0.8);
        c.lineTo(x + lean * 0.3, peak + tall * depth * 1.05);
        c.fill();
      };
      snow(left, cap[0]);
      snow(right, cap[1]);
    }
  }

  function drawCabin(c, x, ground, u, rand) {
    const w = 142 * u;
    const wall = 58 * u;
    const rise = 56 * u;
    const y = ground - wall;
    const left = x - w / 2;
    const windows = [];

    // chimney, behind the roof
    const chimneyX = left + w * 0.74;
    c.fillStyle = "#54465a";
    c.fillRect(chimneyX, y - rise * 1.08, 19 * u, rise);
    c.fillStyle = "rgba(20,14,30,0.4)";
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        c.fillRect(chimneyX + (col * 10 + (row % 2) * 4 + 1) * u, y - rise * 1.08 + (row * 7 + 5) * u, 6 * u, 1.3 * u);
      }
    }
    c.fillStyle = "#f2f6ff";
    c.beginPath();
    c.ellipse(chimneyX + 9.5 * u, y - rise * 1.08, 13 * u, 4.500 * u, 0, 0, TAU);
    c.fill();

    // log walls and gable
    const wood = c.createLinearGradient(left, 0, left + w, 0);
    wood.addColorStop(0, "#4a2a1c");
    wood.addColorStop(0.5, "#754329");
    wood.addColorStop(1, "#56301f");
    c.fillStyle = wood;
    c.beginPath();
    c.moveTo(left, ground + 6 * u);
    c.lineTo(left, y);
    c.lineTo(x, y - rise * 0.9);
    c.lineTo(left + w, y);
    c.lineTo(left + w, ground + 6 * u);
    c.fill();
    c.save();
    c.clip();
    for (let logY = y - rise; logY < ground + 6 * u; logY += 7.500 * u) {
      c.fillStyle = "rgba(24,10,6,0.45)";
      c.fillRect(left, logY, w, 1.5 * u);
      c.fillStyle = "rgba(255,190,130,0.12)";
      c.fillRect(left, logY + 1.5 * u, w, 1.2 * u);
    }
    c.restore();
    for (let i = 0; i < 8; i += 1) { // log ends at the corners
      for (const cornerX of [left - 1 * u, left + w + 1 * u]) {
        c.fillStyle = "#8c5636";
        c.beginPath();
        c.arc(cornerX, y + (i * 7.500 + 4) * u, 3.3 * u, 0, TAU);
        c.fill();
      }
    }

    // thick snowy roof with icicles
    const over = 17 * u;
    const drop = y + 9 * u;
    c.strokeStyle = "#2c1a17";
    c.lineWidth = 6 * u;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(left - over, drop);
    c.lineTo(x, y - rise);
    c.lineTo(left + w + over, drop);
    c.stroke();
    const roofSnow = c.createLinearGradient(0, y - rise - 14 * u, 0, drop);
    roofSnow.addColorStop(0, "#ffffff");
    roofSnow.addColorStop(1, "#c5d5f4");
    c.fillStyle = roofSnow;
    c.beginPath();
    c.moveTo(left - over - 4 * u, drop + 1 * u);
    c.quadraticCurveTo(left - over - 5 * u, drop - 10 * u, left - over + 8 * u, drop - 15 * u);
    c.lineTo(x - 8 * u, y - rise - 11 * u);
    c.quadraticCurveTo(x, y - rise - 17 * u, x + 8 * u, y - rise - 11 * u);
    c.lineTo(left + w + over - 8 * u, drop - 15 * u);
    c.quadraticCurveTo(left + w + over + 5 * u, drop - 10 * u, left + w + over + 4 * u, drop + 1 * u);
    c.lineTo(x, y - rise - 1 * u);
    c.fill();
    c.fillStyle = "rgba(222,236,255,0.9)";
    for (let i = 1; i < 12; i += 1) {
      const t = i / 12;
      const side = i % 2 ? 1 : -1;
      const ix = x + side * (w / 2 + over) * t;
      const iy = y - rise + (drop - y + rise) * t + 1 * u;
      c.beginPath();
      c.moveTo(ix - 1.700 * u, iy);
      c.lineTo(ix + 1.700 * u, iy);
      c.lineTo(ix, iy + rand(5, 12) * u);
      c.fill();
    }

    // golden windows
    const pane = (px, py, pw, ph) => {
      c.fillStyle = "#2e1a12";
      c.fillRect(px - 2.5 * u, py - 2.5 * u, pw + 5 * u, ph + 5 * u);
      const light = c.createLinearGradient(0, py, 0, py + ph);
      light.addColorStop(0, "#ffe9a8");
      light.addColorStop(1, "#ffb648");
      c.fillStyle = light;
      c.fillRect(px, py, pw, ph);
      c.fillStyle = "#4a2a18";
      c.fillRect(px + pw / 2 - 0.9 * u, py, 1.8 * u, ph);
      c.fillRect(px, py + ph / 2 - 0.9 * u, pw, 1.8 * u);
      c.fillStyle = "#f2f6ff"; // snowy sill
      c.fillRect(px - 4 * u, py + ph + 1.5 * u, pw + 8 * u, 3 * u);
      windows.push({ x: px + pw / 2, y: py + ph / 2, size: pw * 4.6, phase: rand(0, TAU) });
    };
    pane(left + 14 * u, y + 15 * u, 25 * u, 24 * u);
    pane(left + w - 39 * u, y + 15 * u, 25 * u, 24 * u);
    pane(x - 7 * u, y - 25 * u, 14 * u, 14 * u);

    // door and wreath
    c.fillStyle = "#2e1a12";
    c.fillRect(x - 14 * u, y + 13 * u, 28 * u, 52 * u);
    c.fillStyle = "#8e2430";
    c.fillRect(x - 11.500 * u, y + 15.500 * u, 23 * u, 50 * u);
    c.strokeStyle = "#2f8a56";
    c.lineWidth = 3.4 * u;
    c.beginPath();
    c.arc(x, y + 28 * u, 5.500 * u, 0, TAU);
    c.stroke();
    c.fillStyle = "#ffd564";
    c.beginPath();
    c.arc(x, y + 33.500 * u, 1.8 * u, 0, TAU);
    c.arc(x + 8 * u, y + 43 * u, 1.3 * u, 0, TAU);
    c.fill();
    return { windows, smoke: { x: chimneyX + 9.5 * u, y: y - rise * 1.08 - 5 * u } };
  }

  function drawTree(c, x, base, height, u, rand) {
    const lights = [];
    c.fillStyle = "#4b2c1c";
    c.fillRect(x - 5 * u, base - 16 * u, 10 * u, 20 * u);
    const tiers = 6;
    const half = (i) => height * (0.09 + i * 0.047);
    const topOf = (i) => base - height + i * height * 0.14;
    const bottomOf = (i) => topOf(i) + height * 0.23;
    for (let i = tiers - 1; i >= 0; i -= 1) {
      const top = topOf(i);
      const bottom = bottomOf(i);
      const wide = half(i);
      const green = c.createLinearGradient(x - wide, 0, x + wide, 0);
      green.addColorStop(0, "#0e4630");
      green.addColorStop(0.6, "#1f7a50");
      green.addColorStop(1, "#15593c");
      c.fillStyle = green;
      c.beginPath();
      c.moveTo(x, top);
      c.quadraticCurveTo(x + wide * 0.4, bottom - height * 0.06, x + wide, bottom);
      const scallops = 4 + i;
      for (let s = 0; s < scallops; s += 1) {
        const from = x + wide - (2 * wide * s) / scallops;
        const to = x + wide - (2 * wide * (s + 1)) / scallops;
        c.quadraticCurveTo((from + to) / 2, bottom + height * 0.035, to, bottom);
      }
      c.quadraticCurveTo(x - wide * 0.4, bottom - height * 0.06, x, top);
      c.fill();
      c.strokeStyle = "rgba(240,247,255,0.85)"; // snow on the branch tips
      c.lineWidth = 2.6 * u;
      c.lineCap = "round";
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + side * wide * 0.98, bottom - 1 * u);
        c.quadraticCurveTo(x + side * wide * 0.62, bottom - height * 0.03, x + side * wide * 0.4, bottom - height * 0.075);
        c.stroke();
      }
      if (i > 0) { // golden garland
        c.strokeStyle = "#f3c65b";
        c.lineWidth = 1.7 * u;
        c.beginPath();
        c.moveTo(x - wide * 0.62, bottom - height * 0.05);
        c.quadraticCurveTo(x, bottom + height * 0.03, x + wide * 0.62, bottom - height * 0.05);
        c.stroke();
      }
      const count = 2 + i;
      for (let n = 0; n < count; n += 1) {
        const t = count === 1 ? 0 : (n / (count - 1)) * 2 - 1;
        lights.push({
          x: x + t * wide * 0.72 + rand(-2, 2) * u,
          y: bottom - height * (0.02 + rand(0, 0.035)),
          color: lights.length % ORNAMENTS.length,
          speed: rand(1.2, 3),
          phase: rand(0, TAU),
        });
      }
    }
    const boxes = [[-44, 22, 17, "#b3262e", "#ffd564"], [-17, 18, 13, "#2456a8", "#eef4ff"], [16, 24, 18, "#1f7a50", "#ff6b62"], [42, 15, 12, "#7a3fa0", "#ffd564"]];
    for (const [dx, bw, bh, paper, ribbon] of boxes) {
      const bx = x + (dx - bw / 2) * u;
      const by = base - (bh - 5) * u;
      c.fillStyle = paper;
      c.fillRect(bx, by, bw * u, bh * u);
      c.fillStyle = ribbon;
      c.fillRect(bx + (bw / 2 - 1.5) * u, by, 3 * u, bh * u);
      c.fillRect(bx, by + (bh / 2 - 1.5) * u, bw * u, 3 * u);
      c.beginPath();
      c.ellipse(bx + (bw / 2 - 3) * u, by - 1.5 * u, 3.5 * u, 2.2 * u, 0.5, 0, TAU);
      c.ellipse(bx + (bw / 2 + 3) * u, by - 1.5 * u, 3.5 * u, 2.2 * u, -0.5, 0, TAU);
      c.fill();
    }
    return { lights, star: { x, y: base - height - 4 * u, size: 46 * u } };
  }

  // True when the canvas no longer matches the window's size or the screen's sharpness.
  function isStale() {
    return !scene || scene.w !== back.clientWidth || scene.h !== back.clientHeight || scene.ratio !== window.devicePixelRatio;
  }

  function build() {
    const w = back.clientWidth;
    const h = back.clientHeight;
    if (!w || !h) return;
    // Sharp on high-resolution screens, but capped so very large ones stay smooth.
    const scale = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(4e6 / (w * h))) * quality;
    for (const canvas of [back, front]) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    const narrow = w < 768;
    const wide = w + MARGIN * 2;
    const rand = seeded(25);

    const r = clamp(Math.min(w * 0.17, h * 0.135), 40, 130);
    const moon = { x: w * (narrow ? 0.62 : 0.72), y: Math.max(r + 22, h * 0.17), r };
    const moonDisc = picture(r * 2 + 4, r * 2 + 4, scale, (c) => {
      const m = r + 2;
      const disc = c.createRadialGradient(m + r * 0.25, m - r * 0.3, r * 0.1, m, m, r);
      disc.addColorStop(0, "#fffef6");
      disc.addColorStop(0.7, "#fdf0cb");
      disc.addColorStop(1, "#efd9a2");
      c.fillStyle = disc;
      c.beginPath();
      c.arc(m, m, r, 0, TAU);
      c.fill();
      c.clip();
      for (const [dx, dy, size] of [[-0.35, -0.3, 0.62], [0.05, -0.45, 0.45], [-0.5, 0.2, 0.5], [0.4, 0.05, 0.42], [-0.05, 0.3, 0.36]]) {
        const sea = c.createRadialGradient(m + dx * r, m + dy * r, 0, m + dx * r, m + dy * r, size * r);
        sea.addColorStop(0, "rgba(186,160,108,0.3)");
        sea.addColorStop(0.6, "rgba(186,160,108,0.16)");
        sea.addColorStop(1, "rgba(186,160,108,0)");
        c.fillStyle = sea;
        c.fillRect(0, 0, m * 2, m * 2);
      }
      for (let i = 0; i < 22; i += 1) {
        const a = rand(0, TAU);
        const d = Math.sqrt(rand(0, 0.85)) * r;
        const size = rand(0.02, 0.085) * r;
        const cx = m + Math.cos(a) * d;
        const cy = m + Math.sin(a) * d;
        c.fillStyle = "rgba(170,142,92,0.2)";
        c.beginPath();
        c.arc(cx, cy, size, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(255,255,246,0.45)";
        c.lineWidth = Math.max(0.6, size * 0.2);
        c.beginPath();
        c.arc(cx, cy, size, 0.3, 2.6);
        c.stroke();
      }
    });

    const sky = picture(wide, h + MARGIN, scale, (c) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#030818");
      g.addColorStop(0.45, "#081634");
      g.addColorStop(0.8, "#142a58");
      g.addColorStop(1, "#23407a");
      c.fillStyle = g;
      c.fillRect(0, 0, wide, h + MARGIN);
      const count = Math.round((wide * h) / 3600);
      for (let i = 0; i < count; i += 1) {
        c.fillStyle = `rgba(225,234,255,${rand(0.15, 0.65)})`;
        c.beginPath();
        c.arc(rand(0, wide), h * 0.85 * rand(0, 1) ** 1.2, rand(0.35, 1), 0, TAU);
        c.fill();
      }
    });
    const stars = Array.from({ length: Math.round(clamp((w * h) / 9500, 40, 150)) }, () => ({
      x: rand(0, w),
      y: rand(0, h * 0.66),
      r: rand(0.7, 1.7),
      speed: rand(0.6, 2.2),
      phase: rand(0, TAU),
      glint: rand(0, 1) > 0.87,
    })).filter((star) => Math.hypot(star.x - moon.x, star.y - moon.y) > r * 1.25);

    /* Land, back to front. u is the size of one drawing unit. */
    const landH = clamp(h * 0.44, 230, 460);
    const u = landH / 360;
    const ridge = (base, amp, f, p) => (x) =>
      landH * base + Math.sin(x * f + p) * amp * u + Math.sin(x * f * 2.7 + p * 3) * amp * 0.35 * u;

    const far = picture(wide, landH, scale, (c) => {
      mountains(c, rand, wide, landH, landH * 0.62, 90 * u, 190 * u, 135 * u, "#1a2f5f", "#2b4680", ["#8fa8d8", "#d3e0f8"]);
      const mist = c.createLinearGradient(0, landH * 0.2, 0, landH * 0.62);
      mist.addColorStop(0, "rgba(60,92,150,0)");
      mist.addColorStop(1, "rgba(60,92,150,0.6)");
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = mist;
      c.fillRect(0, 0, wide, landH);
    });
    const midRidge = ridge(0.62, 12, 0.006, 0.8);
    const mid = picture(wide, landH, scale, (c) => {
      mountains(c, rand, wide, landH, landH * 0.68, 50 * u, 112 * u, 105 * u, "#13264f", "#20396f", ["#7089bf", "#b7c9ec"]);
      for (let x = -10; x < wide + 10; x += rand(9, 20) * u) {
        pine(c, x, midRidge(x) + 8, rand(32, 62) * u, "#122850", "rgba(150,178,224,0.4)");
      }
      hill(c, wide, landH, midRidge, "#4363a2", "#2d4b86");
    });
    const nearRidge = ridge(0.72, 11, 0.0072, 2.5);
    const near = picture(wide, landH, scale, (c) => {
      for (let x = -10; x < wide + 10; x += rand(20, 48) * u) {
        pine(c, x, nearRidge(x) + 8, rand(62, 122) * u, "#0d2145", "rgba(172,198,240,0.6)");
      }
      hill(c, wide, landH, nearRidge, "#7f9cd4", "#55749f");
    });

    let cabin = null;
    let tree = null;
    const yardRidge = ridge(0.83, 7, 0.0065, 1.2);
    const yard = picture(wide, landH, scale, (c) => {
      const cabinX = MARGIN + Math.max(w * 0.15, 104 * u);
      const treeX = MARGIN + w - Math.max(w * 0.15, 74 * u);
      hill(c, wide, landH, (x) => yardRidge(x) - 9 * u, "#a9bfe8", "#7d99cf");
      cabin = drawCabin(c, cabinX, yardRidge(cabinX) + 2 * u, u, rand);
      tree = drawTree(c, treeX, yardRidge(treeX) + 5 * u, (narrow ? 172 : 205) * u, u, rand);
      hill(c, wide, landH, (x) => {
        const drift = Math.exp(-(((x - cabinX) / (95 * u)) ** 2)) * 3 + Math.exp(-(((x - treeX) / (70 * u)) ** 2)) * 2;
        return yardRidge(x) + (7 - drift) * u;
      }, "#c9d8f6", "#8ba5d8");
      c.globalCompositeOperation = "lighter"; // window and tree light falling on the snow
      c.globalAlpha = 0.34;
      c.drawImage(warmGlow, cabinX - 115 * u, yardRidge(cabinX) - 16 * u, 230 * u, 60 * u);
      c.globalAlpha = 0.24;
      c.drawImage(warmGlow, treeX - 85 * u, yardRidge(treeX) - 10 * u, 170 * u, 46 * u);
    });

    const bankRidge = ridge(0.95, 7, 0.0058, 4.2);
    const bank = picture(wide, landH, scale, (c) => {
      const edge = MARGIN + w * 0.02;
      for (const [x, tall] of [[edge - 44 * u, 230], [edge - 4 * u, 150], [wide - edge + 46 * u, 240], [wide - edge + 6 * u, 160]]) {
        pine(c, x, bankRidge(x) + 14, tall * u * (narrow ? 0.7 : 1), "#071430", "rgba(190,210,245,0.75)");
      }
      hill(c, wide, landH, bankRidge, "#eaf1ff", "#b4c8ee");
    });

    const teamW = clamp(r * 2.7, 165, 330);
    const teamScale = (teamW / SLEIGH_W) * scale;
    const team = Array.from({ length: POSES }, (_, pose) =>
      picture(SLEIGH_W, SLEIGH_H, teamScale, (c) => {
        c.save();
        c.translate(0.5, -1);
        drawTeam(c, "#ffdf9a", pose);
        c.restore();
        drawTeam(c, "#0a0f22", pose);
      }));

    const area = w * h;
    const flake = (depth, size, alpha, image) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: 0,
      vy: 0,
      depth,
      size,
      alpha,
      image,
      fall: 14 + depth * 52,
      sway: between(5, 18) * (0.5 + depth),
      phase: between(0, TAU),
    });
    const many = (count, make) => Array.from({ length: Math.round(count * quality) }, make);
    const snow = {
      fine: many(clamp(area / 5000, 70, 260), () => flake(between(0, 0.25), between(1.4, 3), between(0.4, 0.8), snowPuff)),
      medium: many(clamp(area / 10500, 36, 120), () => flake(between(0.4, 0.9), between(4.5, 10), between(0.55, 0.95), snowPuff)),
      bokeh: many(clamp(area / 60000, 8, 18), () => flake(between(1.2, 1.9), between(20, 58), between(0.09, 0.24), bokehPuff)),
    };

    scene = { w, h, ratio: window.devicePixelRatio, scale, moon, moonDisc, sky, stars, landH, u, far, mid, near, yard, bank, cabin, tree, team, teamW, snow };
  }

  /* ---------- Animation ---------- */

  const aurora = document.createElement("canvas"); // tiny, then stretched: that makes it soft
  aurora.width = 220;
  aurora.height = 110;
  const auroraCtx = aurora.getContext("2d");
  const pointer = { x: 0, y: 0, toX: 0, toY: 0, px: -999, py: -999, dx: 0, dy: 0, energy: 0 };
  let trail = [];
  let sparks = [];
  let owed = 0; // trail sparkles still to be added
  let running = false;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let slowFrames = 0;
  let timedFrames = 0;

  function drawAurora() {
    const c = auroraCtx;
    const t = clock;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, 220, 110);
    c.globalCompositeOperation = "lighter";
    AURORA.forEach((strip, i) => {
      const p = i * 2.1;
      for (let x = 0; x < 220; x += 1) {
        const foot = 68 - i * 12 + Math.sin(x * 0.021 + t * 0.13 + p) * 15 + Math.sin(x * 0.053 - t * 0.19 + p * 2) * 6;
        const tall = 40 + Math.sin(x * 0.034 + t * 0.21 + p) * 13 + Math.sin(x * 0.42 + t * 0.6) * 3;
        const band = 0.5 + 0.5 * Math.sin(x * 0.026 - t * 0.11 + p * 1.7);
        const rays = 0.8 + 0.2 * Math.sin(x * 0.55 + Math.sin(t * 0.4 + x * 0.05) * 3);
        c.globalAlpha = clamp(((i ? 0.12 : 0.26) + band * 0.62) * rays, 0, 1);
        c.drawImage(strip, x, foot - tall, 1, tall);
      }
    });
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.78;
    ctx.drawImage(aurora, -20 - pointer.x * 6, scene.h * -0.04, scene.w + 40, scene.h * 0.72);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function drawSnow(flakes, dt, still) {
    const { w, h } = scene;
    const reach = Math.min(230, w * 0.4);
    for (const f of flakes) {
      if (!still) {
        // Flakes near the pointer are swept along and curl around it.
        if (pointer.energy > 0.02) {
          const dx = f.x - pointer.px;
          const dy = f.y - pointer.py;
          const distance = Math.hypot(dx, dy) || 1;
          if (distance < reach) {
            const pull = (1 - distance / reach) * pointer.energy * (0.4 + f.depth * 0.6) * dt;
            f.vx += ((-dy / distance) * 420 + pointer.dx * 9) * pull;
            f.vy += ((dx / distance) * 420 + pointer.dy * 9) * pull;
          }
        }
        const drag = Math.exp(-dt * 1.4);
        f.vx = clamp(f.vx * drag, -260, 260);
        f.vy = clamp(f.vy * drag, -260, 260);
        f.x += (Math.sin(clock * 0.7 + f.phase) * f.sway + f.vx) * dt;
        f.y += (f.fall + f.vy) * dt;
        const edge = f.size + 40;
        if (f.y > h + edge) f.y -= h + edge * 2;
        else if (f.y < -edge) f.y += h + edge * 2;
        if (f.x > w + edge) f.x -= w + edge * 2;
        else if (f.x < -edge) f.x += w + edge * 2;
      }
      const near = 6 + f.depth * 26;
      stamp(ctx, f.image, f.x - pointer.x * near, f.y - pointer.y * near * 0.5, f.size, f.alpha);
    }
  }

  function drawSleigh(dt, still) {
    const { w, moon, team, teamW } = scene;
    const teamH = (teamW * SLEIGH_H) / SLEIGH_W;
    const elapsed = (clock - 1.2) % SLEIGH_EVERY;
    const progress = still ? 0.5 : elapsed / SLEIGH_FLIGHT;
    const flying = still || (clock > 1.2 && progress < 1);
    const x = still ? moon.x : -teamW * 0.6 + (w + teamW * 1.2) * progress;
    // A gentle arc, highest as it passes the moon
    const away = (x - moon.x) / moon.x;
    const climb = moon.r * 0.85;
    const y = moon.y + climb * away * away + (still ? 0 : Math.sin(clock * 1.9) * 3);
    const tilt = Math.atan2(2 * climb * away, moon.x);
    const unit = teamW / SLEIGH_W;

    if (flying && !still) {
      owed = Math.min(14, owed + dt * 75);
      for (; owed >= 1; owed -= 1) {
        if (trail.length >= MAX_TRAIL) trail.shift();
        trail.push({
          x: x - teamW * 0.48 - Math.random() * teamW * 0.1,
          y: y + teamH * 0.18 + between(-6, 6) - Math.sin(tilt) * teamW * 0.48,
          vx: between(-16, 0),
          vy: between(-2, 16),
          size: between(4, 16),
          age: 0,
          life: between(1.3, 3.2),
          phase: between(0, TAU),
        });
      }
    }
    if (still && !trail.length) {
      for (let i = 0; i < 60; i += 1) {
        const behind = i / 60;
        trail.push({ x: x - teamW * 0.5 - behind * w * 0.3, y: y + teamH * 0.18 + between(-9, 9) * (0.5 + behind) + behind * 20, vx: 0, vy: 0, size: between(4, 14), age: behind * 1.6, life: 2, phase: 1.6 });
      }
    }

    ctx.globalCompositeOperation = "lighter";
    trail = trail.filter((p) => p.age < p.life);
    for (const p of trail) {
      if (!still) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      const fade = Math.max(0, 1 - p.age / p.life);
      stamp(ctx, sparkle, p.x, p.y, p.size * (0.5 + fade * 0.5), fade * (0.7 + 0.3 * Math.sin(clock * 11 + p.phase)));
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    if (!flying) return;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.drawImage(team[Math.floor(clock * 17) % POSES], -teamW / 2, -teamH / 2, teamW, teamH);
    const noseX = (NOSE.x - SLEIGH_W / 2) * unit;
    const noseY = (NOSE.y - SLEIGH_H / 2) * unit;
    ctx.fillStyle = "#ff2a22";
    ctx.beginPath();
    ctx.arc(noseX, noseY, Math.max(1.6, 2.3 * unit), 0, TAU);
    ctx.fill();
    const pulse = still ? 1 : 0.8 + 0.2 * Math.sin(clock * 4);
    stamp(ctx, redGlow, noseX, noseY, Math.max(20, 27 * unit) * pulse, 0.85);
    ctx.restore();
  }

  function draw(dt) {
    if (!scene) return;
    const still = lessMotion.matches;
    const s = scene;
    ctx.setTransform(s.scale, 0, 0, s.scale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingQuality = "high";

    ctx.drawImage(s.sky, -MARGIN - pointer.x * 3, 0, s.w + MARGIN * 2, s.h + MARGIN);
    drawAurora();
    ctx.fillStyle = "#ffffff";
    for (const star of s.stars) {
      const twinkle = still ? 0.8 : 0.55 + 0.45 * Math.sin(clock * star.speed + star.phase);
      if (star.glint) {
        stamp(ctx, sparkle, star.x, star.y, 7 + twinkle * 9, 0.25 + twinkle * 0.6);
      } else {
        ctx.globalAlpha = 0.2 + twinkle * 0.75;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, TAU);
        ctx.fill();
      }
    }
    const breathe = still ? 1 : 1 + 0.03 * Math.sin(clock * 0.8);
    stamp(ctx, moonGlow, s.moon.x, s.moon.y, s.moon.r * 6.6 * breathe, 0.75);
    ctx.globalAlpha = 1;
    const disc = s.moon.r + 2;
    ctx.drawImage(s.moonDisc, s.moon.x - disc, s.moon.y - disc, disc * 2, disc * 2);
    drawSleigh(dt, still);

    const land = (image, depth) => {
      const shift = -MARGIN - pointer.x * depth;
      ctx.globalAlpha = 1;
      ctx.drawImage(image, shift, s.h - s.landH, s.w + MARGIN * 2, s.landH);
      return shift;
    };
    land(s.far, 5);
    land(s.mid, 11);
    drawSnow(s.snow.fine, dt, still);
    land(s.near, 18);
    const shift = land(s.yard, 27);
    const ground = s.h - s.landH;

    const { smoke, windows } = s.cabin;
    const puffs = 11;
    for (let i = 0; i < puffs; i += 1) {
      const p = ((still ? 0 : clock * 0.085) + i / puffs) % 1;
      const curl = Math.sin(p * 7 - clock * 0.5) * 9 * p + p * p * 34;
      stamp(ctx, smokePuff, smoke.x + shift + curl * s.u, smoke.y + ground - p * 120 * s.u, (10 + p * 44) * s.u, 0.55 * (1 - p) * Math.min(1, p * 8));
    }
    ctx.globalCompositeOperation = "lighter";
    for (const win of windows) {
      const flicker = still ? 0 : 0.09 * Math.sin(clock * 2.3 + win.phase) + 0.06 * Math.sin(clock * 7.3 + win.phase * 2) + 0.04 * Math.sin(clock * 13.1);
      stamp(ctx, warmGlow, win.x + shift, win.y + ground, win.size * (1 + flicker * 0.3), 0.55 + flicker);
    }
    for (const light of s.tree.lights) {
      const twinkle = still ? 0.8 : 0.5 + 0.5 * Math.sin(clock * light.speed + light.phase);
      stamp(ctx, ORNAMENTS[light.color], light.x + shift, light.y + ground, 21 * s.u, 0.45 + twinkle * 0.55);
      stamp(ctx, snowPuff, light.x + shift, light.y + ground, 4.500 * s.u, 0.35 + twinkle * 0.5);
    }
    const star = s.tree.star;
    const shine = still ? 1 : 0.85 + 0.15 * Math.sin(clock * 2.6);
    stamp(ctx, warmGlow, star.x + shift, star.y + ground, star.size * 1.7 * shine, 0.6);
    stamp(ctx, sparkle, star.x + shift, star.y + ground, star.size * shine, 1);
    ctx.globalCompositeOperation = "source-over";
    drawSnow(s.snow.medium, dt, still);
    land(s.bank, 42);
    drawSnow(s.snow.bokeh, dt, still);
    ctx.globalAlpha = 1;
  }

  function drawSparks(dt) {
    if (!sparks.length) return;
    fx.setTransform(scene.scale, 0, 0, scene.scale, 0, 0);
    fx.clearRect(0, 0, scene.w, scene.h);
    sparks = sparks.filter((p) => p.age < p.life);
    for (const p of sparks) {
      p.age += dt;
      p.vx *= Math.exp(-dt * 1.6);
      p.vy = p.vy * Math.exp(-dt * 1.6) + 110 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const fade = Math.max(0, 1 - p.age / p.life);
      stamp(fx, p.warm ? warmGlow : sparkle, p.x, p.y, p.size * (0.4 + fade * 0.6), fade * (p.warm ? 0.7 : 1));
    }
    fx.globalAlpha = 1;
  }

  // On a slow device, drop to a lighter version once instead of stuttering.
  function watchSpeed(gap) {
    if (quality < 1 || gap > 0.25) return;
    timedFrames += 1;
    if (gap > 0.034) slowFrames += 1;
    if (timedFrames < 120) return;
    if (slowFrames > 70) {
      quality = 0.6;
      build();
    }
    timedFrames = 0;
    slowFrames = 0;
  }

  function tick(now) {
    if (!running) return;
    const gap = last ? (now - last) / 1000 : 0;
    last = now;
    clock += Math.min(gap, 0.5);
    const dt = Math.min(gap, 0.1);
    watchSpeed(gap);
    const ease = 1 - Math.exp(-dt * 3);
    pointer.x += (pointer.toX - pointer.x) * ease;
    pointer.y += (pointer.toY - pointer.y) * ease;
    pointer.energy *= Math.exp(-dt * 2);
    draw(dt);
    drawSparks(dt);
    frame = requestAnimationFrame(tick);
  }

  function play() {
    cancelAnimationFrame(frame);
    last = 0;
    trail = [];
    sparks = [];
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.clearRect(0, 0, front.width, front.height);
    if (!running) return;
    if (lessMotion.matches) {
      pointer.x = pointer.y = 0;
      draw(0); // one still picture
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  overlay.addEventListener("pointermove", (event) => {
    if (!running || !scene) return;
    const { clientX: x, clientY: y } = event;
    if (pointer.px > -999) {
      pointer.dx = clamp(x - pointer.px, -40, 40);
      pointer.dy = clamp(y - pointer.py, -40, 40);
      pointer.energy = Math.min(1, pointer.energy + Math.hypot(pointer.dx, pointer.dy) / 90);
    }
    pointer.px = x;
    pointer.py = y;
    pointer.toX = (x / scene.w) * 2 - 1;
    pointer.toY = (y / scene.h) * 2 - 1;
  }, { passive: true });

  overlay.addEventListener("pointerdown", (event) => {
    if (!running || !scene || lessMotion.matches) return;
    pointer.px = event.clientX; // a new touch starts here, with no jump from the last one
    pointer.py = event.clientY;
    for (let i = 0; i < 34 && sparks.length < 200; i += 1) {
      const angle = between(0, TAU);
      const speed = between(30, 250);
      sparks.push({
        x: event.clientX,
        y: event.clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        size: between(7, 24),
        warm: i % 4 === 0,
        age: 0,
        life: between(0.6, 1.5),
      });
    }
  }, { passive: true });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!running || !isStale()) return;
      build();
      play();
    }, 150);
  });
  lessMotion.addEventListener?.("change", play);

  overlay.prepend(back);
  overlay.append(front);

  return {
    start() {
      running = true;
      clock = 0; // Santa sets off again on every replay
      if (isStale()) build();
      play();
    },
    stop() {
      running = false;
      cancelAnimationFrame(frame);
    },
  };
};
