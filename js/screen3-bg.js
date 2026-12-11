const TAU = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;
const DPR_CAP = 1.5;
const MOBILE_BP = 768;
const BG_SEED = 0x5c3e03;

const SPRITE_SIZE = 280;
const GRAIN_SIZE = 128;
const GRAIN_MAX_ALPHA = 15;
const GRAIN_DRAW_ALPHA = 0.3;

const DESKTOP_STARS = { far: 74, mid: 28, anchor: 6 };
const MOBILE_STARS = { far: 34, mid: 12, anchor: 2 };
const STAR_BOTTOM_LIMIT = 0.8;
const ANCHOR_SIDE_MARGIN = 0.22;
const ANCHOR_TOP_MIN = 0.08;
const ANCHOR_TOP_MAX = 0.58;
const ANCHOR_SPIKE_MIN = 5;
const ANCHOR_SPIKE_MAX = 7.5;
const ANCHOR_SPIKE_ALPHA = 0.22;

const NEBULA_VEILS = [
  { cx: 0.21, cy: 0.22, wRatio: 0.8, hRatio: 0.46, angle: -0.24, alpha: 0.135 },
  { cx: 0.79, cy: 0.26, wRatio: 0.74, hRatio: 0.42, angle: 0.25, alpha: 0.118 },
  { cx: 0.5, cy: 0.13, wRatio: 0.92, hRatio: 0.34, angle: -0.05, alpha: 0.088 },
  { cx: 0.14, cy: 0.56, wRatio: 0.48, hRatio: 0.32, angle: 0.38, alpha: 0.068 },
  { cx: 0.87, cy: 0.54, wRatio: 0.46, hRatio: 0.3, angle: -0.34, alpha: 0.064 }
];

const CONSTELLATIONS = [
  {
    nodes: [
      { nx: 0.085, ny: 0.18, r: 1.45, alpha: 0.42, ring: false },
      { nx: 0.145, ny: 0.13, r: 1.7, alpha: 0.52, ring: true },
      { nx: 0.205, ny: 0.215, r: 1.35, alpha: 0.38, ring: false },
      { nx: 0.125, ny: 0.295, r: 1.25, alpha: 0.34, ring: false }
    ],
    edges: [
      [0, 1],
      [1, 2],
      [0, 3],
      [2, 3]
    ]
  },
  {
    nodes: [
      { nx: 0.805, ny: 0.155, r: 1.3, alpha: 0.36, ring: false },
      { nx: 0.865, ny: 0.215, r: 1.75, alpha: 0.52, ring: true },
      { nx: 0.92, ny: 0.165, r: 1.35, alpha: 0.4, ring: false },
      { nx: 0.885, ny: 0.32, r: 1.25, alpha: 0.34, ring: false }
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3]
    ]
  }
];
const CONSTELLATION_LINE_ALPHA = 0.095;
const CONSTELLATION_NODE_GAP = 4.5;
const CONSTELLATION_RING_R = 5.2;
const CONSTELLATION_RING_ALPHA = 0.17;

const FIDUCIAL_POINTS = [
  { nx: 0.045, ny: 0.085 },
  { nx: 0.955, ny: 0.085 },
  { nx: 0.045, ny: 0.64 },
  { nx: 0.955, ny: 0.64 }
];
const FIDUCIAL_INNER = 2.5;
const FIDUCIAL_OUTER = 7.5;
const FIDUCIAL_ALPHA = 0.16;

const ASTRO_ARC_ALPHA = 0.06;
const ASTRO_TICK_ALPHA = 0.11;
const ASTRO_TICK_STEP_DEG = 10;
const ASTRO_TICK_LEN = 3.5;

const HORIZON_GLOW_ALPHA = 0.06;
const BOTTOM_FADE_START = 0.78;
const BOTTOM_FADE_MID_ALPHA = 0.68;
const HEADER_QUIET_Y = 44;
const HEADER_QUIET_R = 220;
const ORB_WELL_SCALE = 1.44;

const STREAK_MAX_DESKTOP = 2;
const STREAK_MAX_MOBILE = 1;
const STREAK_FIRST_MIN_S = 1.8;
const STREAK_FIRST_MAX_S = 3.2;
const STREAK_CADENCE_MIN_S = 3.4;
const STREAK_CADENCE_MAX_S = 6.4;
const STREAK_PAIR_CHANCE = 0.25;
const STREAK_PAIR_DELAY_MIN_S = 0.36;
const STREAK_PAIR_DELAY_MAX_S = 0.52;
const STREAK_BOLIDE_CHANCE = 0.25;
const STREAK_ANGLE_MIN_RAD = 15 * DEG_TO_RAD;
const STREAK_ANGLE_MAX_RAD = 29 * DEG_TO_RAD;
const STREAK_SPEED_MIN = 540;
const STREAK_SPEED_MAX = 820;
const STREAK_DUR_MIN = 0.6;
const STREAK_DUR_MAX = 0.94;
const STREAK_TAIL_MIN = 105;
const STREAK_TAIL_MAX = 220;
const STREAK_HEAD_R = 1.35;
const STREAK_BLOOM_R = 5.8;
const EMBER_LIFE_MIN = 0.26;
const EMBER_LIFE_MAX = 0.4;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rnd, lo, hi) {
  return lo + rnd() * (hi - lo);
}

function bakeNebulaSprite(seed) {
  const rnd = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = SPRITE_SIZE;
  c.height = SPRITE_SIZE;
  const g = c.getContext("2d");
  if (!g) return c;

  const half = SPRITE_SIZE * 0.5;
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 6; i++) {
    const cx = half + randRange(rnd, -0.26, 0.26) * SPRITE_SIZE;
    const cy = half + randRange(rnd, -0.18, 0.18) * SPRITE_SIZE;
    const rx = randRange(rnd, 0.22, 0.44) * SPRITE_SIZE;
    const ry = rx * randRange(rnd, 0.3, 0.6);
    const rot = randRange(rnd, -0.6, 0.6);
    const peak = randRange(rnd, 0.18, 0.34);

    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `rgba(255,255,255,${peak.toFixed(3)})`);
    grad.addColorStop(0.42, `rgba(232,232,232,${(peak * 0.5).toFixed(3)})`);
    grad.addColorStop(0.76, `rgba(180,180,180,${(peak * 0.14).toFixed(3)})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, TAU);
    g.fill();
    g.restore();
  }

  // Carve dark dust lanes so the silver smoke carries photographic volume.
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 3; i++) {
    const cx = half + randRange(rnd, -0.2, 0.2) * SPRITE_SIZE;
    const cy = half + randRange(rnd, -0.16, 0.16) * SPRITE_SIZE;
    const rx = randRange(rnd, 0.18, 0.34) * SPRITE_SIZE;
    const ry = rx * randRange(rnd, 0.15, 0.28);
    const rot = randRange(rnd, -0.45, 0.45);
    const cut = randRange(rnd, 0.44, 0.7);

    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `rgba(0,0,0,${cut.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(0,0,0,${(cut * 0.45).toFixed(3)})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, TAU);
    g.fill();
    g.restore();
  }

  g.globalCompositeOperation = "destination-in";
  const edgeMask = g.createRadialGradient(half, half, half * 0.24, half, half, half);
  edgeMask.addColorStop(0, "rgba(0,0,0,1)");
  edgeMask.addColorStop(0.7, "rgba(0,0,0,0.84)");
  edgeMask.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = edgeMask;
  g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);

  return c;
}

function bakeGrainTile(seed) {
  const rnd = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = GRAIN_SIZE;
  c.height = GRAIN_SIZE;
  const g = c.getContext("2d");
  if (!g) return c;

  const img = g.createImageData(GRAIN_SIZE, GRAIN_SIZE);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const shade = rnd() > 0.5 ? 255 : 0;
    data[i] = shade;
    data[i + 1] = shade;
    data[i + 2] = shade;
    data[i + 3] = (rnd() * GRAIN_MAX_ALPHA) | 0;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function buildStars(isMobile) {
  const rnd = mulberry32(BG_SEED ^ (isMobile ? 0x109 : 0x417));
  const counts = isMobile ? MOBILE_STARS : DESKTOP_STARS;
  const list = [];

  for (let i = 0; i < counts.far; i++) {
    list.push({
      nx: rnd(),
      ny: rnd() * STAR_BOTTOM_LIMIT,
      r: randRange(rnd, 0.52, 0.9),
      alpha: randRange(rnd, 0.08, 0.17),
      spike: 0
    });
  }

  for (let i = 0; i < counts.mid; i++) {
    list.push({
      nx: rnd(),
      ny: rnd() * (STAR_BOTTOM_LIMIT - 0.04),
      r: randRange(rnd, 0.95, 1.35),
      alpha: randRange(rnd, 0.19, 0.34),
      spike: 0
    });
  }

  for (let i = 0; i < counts.anchor; i++) {
    const leftSide = i % 2 === 0;
    const nx = leftSide
      ? randRange(rnd, 0.05, ANCHOR_SIDE_MARGIN)
      : randRange(rnd, 1 - ANCHOR_SIDE_MARGIN, 0.95);
    list.push({
      nx,
      ny: randRange(rnd, ANCHOR_TOP_MIN, ANCHOR_TOP_MAX),
      r: randRange(rnd, 1.4, 1.75),
      alpha: randRange(rnd, 0.36, 0.5),
      spike: randRange(rnd, ANCHOR_SPIKE_MIN, ANCHOR_SPIKE_MAX)
    });
  }

  return list;
}

export function mountScreen3Bg(host) {
  const canvas = document.createElement("canvas");
  canvas.className = "screen3-bg__canvas";
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const plate = document.createElement("canvas");
  const plateCtx = plate.getContext("2d");

  const sprites = NEBULA_VEILS.map((_, i) => bakeNebulaSprite(BG_SEED + (i + 1) * 97));
  const grainPattern = plateCtx ? plateCtx.createPattern(bakeGrainTile(BG_SEED ^ 0x77b), "repeat") : null;
  const rnd = mulberry32(BG_SEED ^ 0x993);

  const streaks = [];
  const embers = [];
  const queuedStreaks = [];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isMobile = false;
  let stars = [];
  let bottomGrad = null;

  let orbX = 0;
  let orbY = 0;
  let orbWellR = 0;

  let plateDirty = true;
  let hadDynamic = false;
  let nextStreakIn = randRange(rnd, STREAK_FIRST_MIN_S, STREAK_FIRST_MAX_S);
  let destroyed = false;

  const bakeStaticPlate = () => {
    if (!plateCtx || !width || !height) return;

    const g = plateCtx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);

    const wellX = orbX || width * 0.5;
    const wellY = orbY || height * 0.52;
    const wellR = orbWellR || Math.min(width, height) * 0.34;
    const wellR2 = wellR * wellR;

    // 1. Subtle upper atmospheric crown glow
    const crownR = Math.max(width * 0.56, height * 0.58);
    const crownGrad = g.createRadialGradient(width * 0.5, height * 0.16, 0, width * 0.5, height * 0.16, crownR);
    crownGrad.addColorStop(0, `rgba(255,255,255,${HORIZON_GLOW_ALPHA})`);
    crownGrad.addColorStop(0.5, `rgba(210,210,210,${(HORIZON_GLOW_ALPHA * 0.36).toFixed(3)})`);
    crownGrad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = crownGrad;
    g.fillRect(0, 0, width, height);

    // 2. Layered monochrome nebula veils
    g.save();
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < NEBULA_VEILS.length; i++) {
      const v = NEBULA_VEILS[i];
      const drawW = width * v.wRatio;
      const drawH = Math.max(height * v.hRatio, isMobile ? height * 0.36 : 250);
      g.save();
      g.translate(width * v.cx, height * v.cy);
      g.rotate(v.angle);
      g.globalAlpha = v.alpha;
      g.drawImage(sprites[i], -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      g.restore();
    }
    g.restore();

    // 3. Anti-banding optical film grain
    if (grainPattern) {
      g.save();
      g.globalAlpha = GRAIN_DRAW_ALPHA;
      g.fillStyle = grainPattern;
      g.fillRect(0, 0, width, height);
      g.restore();
    }

    // 4. Celestial reference arc and calibrated degree ticks (desktop)
    if (!isMobile) {
      const arcR = Math.max(width * 0.54, height * 0.72);
      const arcCx = width * 0.5;
      const arcCy = height * 0.08 + arcR;
      const arcStart = -Math.PI * 0.5 - 0.62;
      const arcEnd = -Math.PI * 0.5 + 0.62;

      g.save();
      g.strokeStyle = `rgba(255,255,255,${ASTRO_ARC_ALPHA})`;
      g.lineWidth = 0.85;
      g.setLineDash([3, 7]);
      g.beginPath();
      g.arc(arcCx, arcCy, arcR, arcStart, arcEnd);
      g.stroke();
      g.setLineDash([]);

      g.strokeStyle = `rgba(255,255,255,${ASTRO_TICK_ALPHA})`;
      g.lineWidth = 0.75;
      for (let deg = -35; deg <= 35; deg += ASTRO_TICK_STEP_DEG) {
        const a = -Math.PI * 0.5 + deg * DEG_TO_RAD;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const tickLen = deg % 20 === 0 ? ASTRO_TICK_LEN * 1.6 : ASTRO_TICK_LEN;
        g.beginPath();
        g.moveTo(arcCx + cosA * (arcR - tickLen), arcCy + sinA * (arcR - tickLen));
        g.lineTo(arcCx + cosA * (arcR + tickLen), arcCy + sinA * (arcR + tickLen));
        g.stroke();
      }
      g.restore();
    }

    // 5. Quiet zones around orb and floating header pill
    const orbWellGrad = g.createRadialGradient(wellX, wellY, 0, wellX, wellY, wellR);
    orbWellGrad.addColorStop(0, "rgba(0,0,0,0.74)");
    orbWellGrad.addColorStop(0.5, "rgba(0,0,0,0.34)");
    orbWellGrad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = orbWellGrad;
    g.fillRect(0, 0, width, height);

    const headerGrad = g.createRadialGradient(
      width * 0.5,
      HEADER_QUIET_Y,
      0,
      width * 0.5,
      HEADER_QUIET_Y,
      HEADER_QUIET_R
    );
    headerGrad.addColorStop(0, "rgba(0,0,0,0.66)");
    headerGrad.addColorStop(0.56, "rgba(0,0,0,0.26)");
    headerGrad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = headerGrad;
    g.fillRect(0, 0, width, HEADER_QUIET_Y + HEADER_QUIET_R);

    // 6. Deep-field star dust
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const x = st.nx * width;
      const y = st.ny * height;
      const dx = x - wellX;
      const dy = y - wellY;
      const d2 = dx * dx + dy * dy;
      let att = 1;
      if (d2 < wellR2) {
        const ratio = Math.sqrt(d2) / wellR;
        att = 0.25 + 0.75 * ratio * ratio;
      }
      const alpha = st.alpha * att;
      if (alpha < 0.015) continue;

      g.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, st.r, 0, TAU);
      g.fill();

      if (st.spike > 0) {
        g.strokeStyle = `rgba(255,255,255,${(ANCHOR_SPIKE_ALPHA * att).toFixed(3)})`;
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(x - st.spike, y);
        g.lineTo(x + st.spike, y);
        g.moveTo(x, y - st.spike);
        g.lineTo(x, y + st.spike);
        g.stroke();
      }
    }

    // 7. Curated outer-sky constellations and chart rings (desktop)
    if (!isMobile) {
      for (let c = 0; c < CONSTELLATIONS.length; c++) {
        const group = CONSTELLATIONS[c];
        g.strokeStyle = `rgba(255,255,255,${CONSTELLATION_LINE_ALPHA})`;
        g.lineWidth = 0.65;
        for (let e = 0; e < group.edges.length; e++) {
          const [i0, i1] = group.edges[e];
          const a = group.nodes[i0];
          const b = group.nodes[i1];
          const ax = a.nx * width;
          const ay = a.ny * height;
          const bx = b.nx * width;
          const by = b.ny * height;
          const dist = Math.hypot(bx - ax, by - ay);
          if (dist <= CONSTELLATION_NODE_GAP * 2.5) continue;
          const ux = (bx - ax) / dist;
          const uy = (by - ay) / dist;
          g.beginPath();
          g.moveTo(ax + ux * CONSTELLATION_NODE_GAP, ay + uy * CONSTELLATION_NODE_GAP);
          g.lineTo(bx - ux * CONSTELLATION_NODE_GAP, by - uy * CONSTELLATION_NODE_GAP);
          g.stroke();
        }

        for (let n = 0; n < group.nodes.length; n++) {
          const node = group.nodes[n];
          const x = node.nx * width;
          const y = node.ny * height;
          g.fillStyle = `rgba(255,255,255,${node.alpha.toFixed(3)})`;
          g.beginPath();
          g.arc(x, y, node.r, 0, TAU);
          g.fill();

          if (node.ring) {
            g.strokeStyle = `rgba(255,255,255,${CONSTELLATION_RING_ALPHA})`;
            g.lineWidth = 0.75;
            g.beginPath();
            g.arc(x, y, CONSTELLATION_RING_R, 0, TAU);
            g.stroke();
          }
        }
      }

      // 8. Optical glass-plate corner registration crosshairs
      g.strokeStyle = `rgba(255,255,255,${FIDUCIAL_ALPHA})`;
      g.lineWidth = 0.75;
      for (let i = 0; i < FIDUCIAL_POINTS.length; i++) {
        const x = FIDUCIAL_POINTS[i].nx * width;
        const y = FIDUCIAL_POINTS[i].ny * height;
        g.beginPath();
        g.moveTo(x - FIDUCIAL_OUTER, y);
        g.lineTo(x - FIDUCIAL_INNER, y);
        g.moveTo(x + FIDUCIAL_INNER, y);
        g.lineTo(x + FIDUCIAL_OUTER, y);
        g.moveTo(x, y - FIDUCIAL_OUTER);
        g.lineTo(x, y - FIDUCIAL_INNER);
        g.moveTo(x, y + FIDUCIAL_INNER);
        g.lineTo(x, y + FIDUCIAL_OUTER);
        g.stroke();
      }
    }

    // 9. Bottom headline floor dissolve into pure black
    const plateBottomGrad = g.createLinearGradient(0, height * BOTTOM_FADE_START, 0, height);
    plateBottomGrad.addColorStop(0, "rgba(0,0,0,0)");
    plateBottomGrad.addColorStop(0.58, `rgba(0,0,0,${BOTTOM_FADE_MID_ALPHA})`);
    plateBottomGrad.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = plateBottomGrad;
    g.fillRect(0, height * BOTTOM_FADE_START, width, height * (1 - BOTTOM_FADE_START) + 2);

    plateDirty = true;
  };

  const syncSize = () => {
    const w = Math.max(1, Math.round(host.clientWidth));
    const h = Math.max(1, Math.round(host.clientHeight));
    const nextDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    const nextMobile = w <= MOBILE_BP;

    if (w === width && h === height && nextDpr === dpr) return;
    width = w;
    height = h;
    dpr = nextDpr;
    const cw = Math.max(1, Math.round(w * dpr));
    const ch = Math.max(1, Math.round(h * dpr));
    canvas.width = cw;
    canvas.height = ch;
    plate.width = cw;
    plate.height = ch;

    if (!stars.length || nextMobile !== isMobile) {
      isMobile = nextMobile;
      stars = buildStars(isMobile);
    }

    if (ctx) {
      bottomGrad = ctx.createLinearGradient(0, h * BOTTOM_FADE_START, 0, h);
      bottomGrad.addColorStop(0, "rgba(0,0,0,0)");
      bottomGrad.addColorStop(0.58, `rgba(0,0,0,${BOTTOM_FADE_MID_ALPHA})`);
      bottomGrad.addColorStop(1, "rgba(0,0,0,1)");
    }

    bakeStaticPlate();
  };

  const spawnStreak = (opts = {}) => {
    const cap = isMobile ? STREAK_MAX_MOBILE : STREAK_MAX_DESKTOP;
    if (!width || !height || streaks.length >= cap) return;

    const angle = opts.angle ?? randRange(rnd, STREAK_ANGLE_MIN_RAD, STREAK_ANGLE_MAX_RAD);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const speed = opts.speed ?? randRange(rnd, STREAK_SPEED_MIN, STREAK_SPEED_MAX);
    const dur = opts.dur ?? randRange(rnd, STREAK_DUR_MIN, STREAK_DUR_MAX);
    const tailLen = opts.tailLen ?? randRange(rnd, STREAK_TAIL_MIN, STREAK_TAIL_MAX);
    const peak = opts.peak ?? randRange(rnd, 0.66, 0.84);
    const sx = opts.sx ?? randRange(rnd, 0.05, 0.64) * width;
    const sy = opts.sy ?? randRange(rnd, 0.05, 0.34) * height;
    const isBolide = !opts.isCompanion && rnd() < STREAK_BOLIDE_CHANCE;

    streaks.push({
      sx,
      sy,
      vx: cosA * speed,
      vy: sinA * speed,
      ux: cosA,
      uy: sinA,
      dur,
      age: 0,
      tailLen,
      peak,
      embersLeft: isBolide ? 2 + ((rnd() * 2) | 0) : 0,
      nextEmberAt: randRange(rnd, 0.28, 0.44)
    });

    if (!opts.isCompanion && !isMobile && rnd() < STREAK_PAIR_CHANCE) {
      queuedStreaks.push({
        delay: randRange(rnd, STREAK_PAIR_DELAY_MIN_S, STREAK_PAIR_DELAY_MAX_S),
        opts: {
          isCompanion: true,
          angle: angle + randRange(rnd, -0.04, 0.04),
          speed: speed * 0.88,
          dur: dur * 0.78,
          tailLen: tailLen * 0.65,
          peak: peak * 0.6,
          sx: sx + randRange(rnd, -40, 40),
          sy: sy + randRange(rnd, 16, 42)
        }
      });
    }
  };

  const updateStreaks = (dt) => {
    nextStreakIn -= dt;
    if (nextStreakIn <= 0) {
      spawnStreak();
      nextStreakIn = randRange(rnd, STREAK_CADENCE_MIN_S, STREAK_CADENCE_MAX_S);
    }

    for (let i = queuedStreaks.length - 1; i >= 0; i--) {
      const q = queuedStreaks[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        queuedStreaks.splice(i, 1);
        spawnStreak(q.opts);
      }
    }

    for (let i = streaks.length - 1; i >= 0; i--) {
      const st = streaks[i];
      st.age += dt;
      if (st.age >= st.dur) {
        streaks.splice(i, 1);
        continue;
      }
      if (st.embersLeft > 0) {
        const progress = st.age / st.dur;
        if (progress >= st.nextEmberAt) {
          const hx = st.sx + st.vx * st.age;
          const hy = st.sy + st.vy * st.age;
          embers.push({
            x: hx - st.ux * randRange(rnd, 8, 22) + randRange(rnd, -1.5, 1.5),
            y: hy - st.uy * randRange(rnd, 8, 22) + randRange(rnd, -1.5, 1.5),
            r: randRange(rnd, 0.6, 0.9),
            age: 0,
            life: randRange(rnd, EMBER_LIFE_MIN, EMBER_LIFE_MAX),
            alpha: randRange(rnd, 0.28, 0.44)
          });
          st.embersLeft--;
          st.nextEmberAt += randRange(rnd, 0.1, 0.16);
        }
      }
    }

    for (let i = embers.length - 1; i >= 0; i--) {
      const em = embers[i];
      em.age += dt;
      if (em.age >= em.life) embers.splice(i, 1);
    }
  };

  const blitPlate = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(plate, 0, 0);
    plateDirty = false;
  };

  const drawFrame = (staticMode) => {
    if (!ctx || !width || !height) return;

    const hasDynamic = !staticMode && (streaks.length > 0 || embers.length > 0);
    // Skip redundant blits on idle frames so the static cosmic plate costs 0ms per frame.
    if (!hasDynamic) {
      if (plateDirty || hadDynamic) {
        blitPlate();
        hadDynamic = false;
      }
      return;
    }

    blitPlate();
    hadDynamic = true;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (let i = 0; i < embers.length; i++) {
      const em = embers[i];
      const fade = 1 - em.age / em.life;
      const a = em.alpha * fade * fade;
      if (a < 0.01) continue;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r, 0, TAU);
      ctx.fill();
    }

    for (let i = 0; i < streaks.length; i++) {
      const st = streaks[i];
      const p = st.age / st.dur;
      const env = Math.pow(Math.sin(Math.PI * p), 0.82);
      if (env < 0.01) continue;

      const hx = st.sx + st.vx * st.age;
      const hy = st.sy + st.vy * st.age;
      const activeLen = st.tailLen * Math.min(1, p * 3.4) * (0.45 + 0.55 * env);
      const tx = hx - st.ux * activeLen;
      const ty = hy - st.uy * activeLen;

      const grad = ctx.createLinearGradient(hx, hy, tx, ty);
      grad.addColorStop(0, `rgba(255,255,255,${(st.peak * env).toFixed(3)})`);
      grad.addColorStop(0.24, `rgba(235,235,235,${(st.peak * 0.26 * env).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255,255,255,0)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      const bloom = ctx.createRadialGradient(hx, hy, 0, hx, hy, STREAK_BLOOM_R);
      bloom.addColorStop(0, `rgba(255,255,255,${(st.peak * 0.68 * env).toFixed(3)})`);
      bloom.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(hx, hy, STREAK_BLOOM_R, 0, TAU);
      ctx.fill();

      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, st.peak * 1.25 * env).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(hx, hy, STREAK_HEAD_R, 0, TAU);
      ctx.fill();
    }

    if (bottomGrad) {
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, height * BOTTOM_FADE_START, width, height * (1 - BOTTOM_FADE_START) + 2);
    }
  };

  const ro = new ResizeObserver(syncSize);
  ro.observe(host);
  syncSize();

  return {
    setOrbZone(x, y, radius) {
      const nextR = Math.max(90, radius * ORB_WELL_SCALE);
      if (Math.abs(x - orbX) < 1 && Math.abs(y - orbY) < 1 && Math.abs(nextR - orbWellR) < 1) {
        return;
      }
      orbX = x;
      orbY = y;
      orbWellR = nextR;
      bakeStaticPlate();
    },
    step(dt, staticMode) {
      if (destroyed) return;
      if (!width || !height) syncSize();

      if (staticMode) {
        streaks.length = 0;
        embers.length = 0;
        queuedStreaks.length = 0;
      } else if (dt > 0) {
        updateStreaks(dt);
      }

      drawFrame(staticMode);
    },
    destroy() {
      destroyed = true;
      ro.disconnect();
      streaks.length = 0;
      embers.length = 0;
      queuedStreaks.length = 0;
      plate.width = 0;
      canvas.width = 0;
      canvas.remove();
    }
  };
}
