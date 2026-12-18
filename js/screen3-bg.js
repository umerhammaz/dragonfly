const TAU = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;
const DPR_CAP = 1.5;
const MOBILE_BP = 768;
const BG_SEED = 0x5c3e03;

const SPRITE_SIZE = 280;
const GRAIN_SIZE = 128;
const GRAIN_MAX_ALPHA = 12;
const GRAIN_DRAW_ALPHA = 0.22;

const DESKTOP_STARS = { far: 64, band: 46, mid: 20, anchor: 4 };
const MOBILE_STARS = { far: 28, band: 20, mid: 9, anchor: 2 };
const STAR_BOTTOM_LIMIT = 0.8;
const ANCHOR_SIDE_MARGIN = 0.22;
const ANCHOR_TOP_MIN = 0.08;
const ANCHOR_TOP_MAX = 0.58;
const ANCHOR_SPIKE_MIN = 4;
const ANCHOR_SPIKE_MAX = 6;
const ANCHOR_SPIKE_ALPHA = 0.105;

const GALAXY_BAND = {
  x0: 0.04,
  y0: 0.42,
  x1: 0.96,
  y1: 0.1,
  spread: 0.15,
  wRatio: 1.34,
  hRatio: 0.25,
  coreAlpha: 0.068
};

const NEBULA_VEILS = [
  { cx: 0.22, cy: 0.24, wRatio: 0.8, hRatio: 0.46, angle: -0.26, alpha: 0.082 },
  { cx: 0.76, cy: 0.22, wRatio: 0.76, hRatio: 0.42, angle: 0.24, alpha: 0.072 },
  { cx: 0.5, cy: 0.22, wRatio: 1.02, hRatio: 0.32, angle: -0.24, alpha: 0.064 },
  { cx: 0.84, cy: 0.44, wRatio: 0.58, hRatio: 0.36, angle: -0.18, alpha: 0.048 }
];

const DISTANT_GALAXIES = [
  { nx: 0.13, ny: 0.27, rx: 19, ry: 4.2, angle: -0.44, haloAlpha: 0.062, coreAlpha: 0.145 },
  { nx: 0.87, ny: 0.19, rx: 14, ry: 3.4, angle: 0.36, haloAlpha: 0.052, coreAlpha: 0.125 }
];

const CONSTELLATIONS = [
  {
    nodes: [
      { nx: 0.085, ny: 0.16, r: 1.15, alpha: 0.24, ringed: true, pulsar: true },
      { nx: 0.145, ny: 0.125, r: 0.9, alpha: 0.18 },
      { nx: 0.195, ny: 0.195, r: 1.05, alpha: 0.21 },
      { nx: 0.155, ny: 0.245, r: 0.85, alpha: 0.16 }
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3]
    ]
  },
  {
    nodes: [
      { nx: 0.815, ny: 0.14, r: 0.95, alpha: 0.19 },
      { nx: 0.875, ny: 0.12, r: 1.15, alpha: 0.24, ringed: true },
      { nx: 0.925, ny: 0.185, r: 0.9, alpha: 0.17 },
      { nx: 0.89, ny: 0.265, r: 1.05, alpha: 0.22, pulsar: true }
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 3]
    ]
  }
];

const CONSTELLATION_LINE_ALPHA = 0.044;
const CONSTELLATION_RING_R = 4.2;
const CONSTELLATION_RING_ALPHA = 0.088;

const RESEAU_MARKS = [
  { nx: 0.06, ny: 0.44 },
  { nx: 0.94, ny: 0.42 },
  { nx: 0.24, ny: 0.09 },
  { nx: 0.76, ny: 0.09 }
];
const RESEAU_ARM_PX = 3.8;
const RESEAU_GAP_PX = 1.4;
const RESEAU_ALPHA = 0.072;
const DIAL_ARC_R = 44;
const DIAL_ARC_ALPHA = 0.052;
const DIAL_TICK_COUNT = 7;

const PULSAR_CYCLE_S = 9.5;
const PULSAR_ACTIVE_SHARE = 0.34;
const PULSAR_MIN_R = 2.5;
const PULSAR_MAX_R = 13.5;
const PULSAR_PEAK_ALPHA = 0.088;

const BOTTOM_FADE_START = 0.76;
const BOTTOM_FADE_MID_ALPHA = 0.68;
const HEADER_QUIET_Y = 44;
const HEADER_QUIET_R = 230;
const ORB_WELL_SCALE = 1.52;

const STREAK_MAX_DESKTOP = 2;
const STREAK_MAX_MOBILE = 1;
const STREAK_FIRST_MIN_S = 2.8;
const STREAK_FIRST_MAX_S = 4.5;
const STREAK_CADENCE_MIN_S = 5.2;
const STREAK_CADENCE_MAX_S = 9.2;
const STREAK_PAIR_CHANCE = 0.2;
const STREAK_PAIR_DELAY_MIN_S = 0.4;
const STREAK_PAIR_DELAY_MAX_S = 0.56;
const STREAK_BOLIDE_CHANCE = 0.22;
const STREAK_ANGLE_MIN_RAD = 15 * DEG_TO_RAD;
const STREAK_ANGLE_MAX_RAD = 29 * DEG_TO_RAD;
const STREAK_SPEED_MIN = 500;
const STREAK_SPEED_MAX = 760;
const STREAK_DUR_MIN = 0.62;
const STREAK_DUR_MAX = 0.94;
const STREAK_TAIL_MIN = 88;
const STREAK_TAIL_MAX = 185;
const STREAK_PEAK_MIN = 0.42;
const STREAK_PEAK_MAX = 0.56;
const STREAK_HEAD_R = 1.05;
const STREAK_BLOOM_R = 4.4;
const BLOOM_SPRITE_SIZE = 16;
const STREAK_SPRITE_W = 128;
const STREAK_LINE_W = 0.8;
const EMBER_LIFE_MIN = 0.24;
const EMBER_LIFE_MAX = 0.36;
const ORB_ZONE_EPS = 0.5;
const STATIC_BAKE_DEBOUNCE_MS = 80;
const DIRTY_PAD_PX = 3;
const STAR_ALPHA_BUCKETS = 12;
const STAR_ALPHA_MIN = 0.015;
const STAR_ALPHA_MAX = 0.3;
const STAR_BUCKET_SCALE = STAR_ALPHA_BUCKETS / (STAR_ALPHA_MAX - STAR_ALPHA_MIN);
const STAR_BUCKET_ALPHAS = new Float32Array(STAR_ALPHA_BUCKETS);
for (let b = 0; b < STAR_ALPHA_BUCKETS; b++) {
  STAR_BUCKET_ALPHAS[b] = STAR_ALPHA_MIN + ((b + 0.5) * (STAR_ALPHA_MAX - STAR_ALPHA_MIN)) / STAR_ALPHA_BUCKETS;
}

let cachedNebulaSprites = null;
let cachedGrainTile = null;
let cachedBloomSprite = null;
let cachedStreakSprite = null;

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
  for (let i = 0; i < 7; i++) {
    const cx = half + randRange(rnd, -0.28, 0.28) * SPRITE_SIZE;
    const cy = half + randRange(rnd, -0.18, 0.18) * SPRITE_SIZE;
    const rx = randRange(rnd, 0.24, 0.46) * SPRITE_SIZE;
    const ry = rx * randRange(rnd, 0.3, 0.58);
    const rot = randRange(rnd, -0.55, 0.55);
    const peak = randRange(rnd, 0.16, 0.28);

    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `rgba(255,255,255,${peak.toFixed(3)})`);
    grad.addColorStop(0.44, `rgba(232,232,232,${(peak * 0.5).toFixed(3)})`);
    grad.addColorStop(0.76, `rgba(175,175,175,${(peak * 0.15).toFixed(3)})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, TAU);
    g.fill();
    g.restore();
  }

  // Carve subtle dark dust lanes so the silver smoke reads with photographic depth.
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 3; i++) {
    const cx = half + randRange(rnd, -0.2, 0.2) * SPRITE_SIZE;
    const cy = half + randRange(rnd, -0.16, 0.16) * SPRITE_SIZE;
    const rx = randRange(rnd, 0.18, 0.34) * SPRITE_SIZE;
    const ry = rx * randRange(rnd, 0.16, 0.3);
    const rot = randRange(rnd, -0.45, 0.45);
    const cut = randRange(rnd, 0.46, 0.72);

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
  const edgeMask = g.createRadialGradient(half, half, half * 0.25, half, half, half);
  edgeMask.addColorStop(0, "rgba(0,0,0,1)");
  edgeMask.addColorStop(0.7, "rgba(0,0,0,0.82)");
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

function bakeBloomSprite() {
  const c = document.createElement("canvas");
  c.width = BLOOM_SPRITE_SIZE;
  c.height = BLOOM_SPRITE_SIZE;
  const g = c.getContext("2d");
  if (!g) return c;

  const half = BLOOM_SPRITE_SIZE * 0.5;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, BLOOM_SPRITE_SIZE, BLOOM_SPRITE_SIZE);
  return c;
}

function bakeStreakSprite() {
  const c = document.createElement("canvas");
  c.width = STREAK_SPRITE_W;
  c.height = 1;
  const g = c.getContext("2d");
  if (!g) return c;

  const grad = g.createLinearGradient(0, 0, STREAK_SPRITE_W, 0);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.24, "rgba(232,232,232,0.22)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, STREAK_SPRITE_W, 1);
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
      r: randRange(rnd, 0.48, 0.85),
      alpha: randRange(rnd, 0.05, 0.11),
      twinkleRate: 0,
      twinklePhase: 0,
      spike: 0
    });
  }

  const bDx = GALAXY_BAND.x1 - GALAXY_BAND.x0;
  const bDy = GALAXY_BAND.y1 - GALAXY_BAND.y0;
  const bLen = Math.hypot(bDx, bDy) || 1;
  const pNx = -bDy / bLen;
  const pNy = bDx / bLen;

  for (let i = 0; i < counts.band; i++) {
    const t = randRange(rnd, 0.02, 0.98);
    const offset = (rnd() + rnd() - 1) * GALAXY_BAND.spread;
    const nx = Math.max(0.01, Math.min(0.99, GALAXY_BAND.x0 + bDx * t + pNx * offset));
    const ny = Math.max(0.02, Math.min(STAR_BOTTOM_LIMIT, GALAXY_BAND.y0 + bDy * t + pNy * offset));
    const coreWeight = 1 - Math.abs(offset) / GALAXY_BAND.spread;
    list.push({
      nx,
      ny,
      r: randRange(rnd, 0.45, 0.95),
      alpha: randRange(rnd, 0.07, 0.16) + coreWeight * 0.05,
      twinkleRate: rnd() < 0.3 ? TAU / randRange(rnd, 6.5, 13) : 0,
      twinklePhase: rnd() * TAU,
      spike: 0
    });
  }

  for (let i = 0; i < counts.mid; i++) {
    list.push({
      nx: rnd(),
      ny: rnd() * (STAR_BOTTOM_LIMIT - 0.04),
      r: randRange(rnd, 0.9, 1.24),
      alpha: randRange(rnd, 0.11, 0.21),
      twinkleRate: TAU / randRange(rnd, 6, 12.5),
      twinklePhase: rnd() * TAU,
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
      r: randRange(rnd, 1.25, 1.55),
      alpha: randRange(rnd, 0.2, 0.3),
      twinkleRate: TAU / randRange(rnd, 7.5, 14),
      twinklePhase: rnd() * TAU,
      spike: randRange(rnd, ANCHOR_SPIKE_MIN, ANCHOR_SPIKE_MAX)
    });
  }

  return list;
}

function drawDistantGalaxies(g, width, height) {
  for (let i = 0; i < DISTANT_GALAXIES.length; i++) {
    const gal = DISTANT_GALAXIES[i];
    const x = gal.nx * width;
    const y = gal.ny * height;

    g.save();
    g.translate(x, y);
    g.rotate(gal.angle);

    g.save();
    g.scale(1, gal.ry / gal.rx);
    const disc = g.createRadialGradient(0, 0, 0, 0, 0, gal.rx);
    disc.addColorStop(0, `rgba(255,255,255,${gal.coreAlpha})`);
    disc.addColorStop(0.28, `rgba(230,230,230,${gal.haloAlpha})`);
    disc.addColorStop(0.68, `rgba(180,180,180,${(gal.haloAlpha * 0.28).toFixed(3)})`);
    disc.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = disc;
    g.beginPath();
    g.arc(0, 0, gal.rx, 0, TAU);
    g.fill();
    g.restore();

    // Fine equatorial dust bar across the tilted galactic disc.
    g.strokeStyle = `rgba(255,255,255,${(gal.haloAlpha * 0.55).toFixed(3)})`;
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(-gal.rx * 0.72, 0);
    g.lineTo(gal.rx * 0.72, 0);
    g.stroke();

    g.fillStyle = `rgba(255,255,255,${(gal.coreAlpha * 1.15).toFixed(3)})`;
    g.beginPath();
    g.arc(0, 0, 0.9, 0, TAU);
    g.fill();

    g.restore();
  }
}

function drawConstellations(g, width, height) {
  g.save();
  g.lineWidth = 0.65;
  for (let i = 0; i < CONSTELLATIONS.length; i++) {
    const c = CONSTELLATIONS[i];
    g.strokeStyle = `rgba(255,255,255,${CONSTELLATION_LINE_ALPHA})`;
    g.beginPath();
    for (let e = 0; e < c.edges.length; e++) {
      const a = c.nodes[c.edges[e][0]];
      const b = c.nodes[c.edges[e][1]];
      g.moveTo(a.nx * width, a.ny * height);
      g.lineTo(b.nx * width, b.ny * height);
    }
    g.stroke();

    for (let n = 0; n < c.nodes.length; n++) {
      const node = c.nodes[n];
      const x = node.nx * width;
      const y = node.ny * height;
      if (node.ringed) {
        g.strokeStyle = `rgba(255,255,255,${CONSTELLATION_RING_ALPHA})`;
        g.beginPath();
        g.arc(x, y, CONSTELLATION_RING_R, 0, TAU);
        g.stroke();
      }
      g.fillStyle = `rgba(255,255,255,${node.alpha})`;
      g.beginPath();
      g.arc(x, y, node.r, 0, TAU);
      g.fill();
    }
  }
  g.restore();
}

function drawPlateMarks(g, width, height, isMobile) {
  g.save();
  g.lineWidth = 0.7;
  g.strokeStyle = `rgba(255,255,255,${RESEAU_ALPHA})`;

  for (let i = 0; i < RESEAU_MARKS.length; i++) {
    const m = RESEAU_MARKS[i];
    const x = Math.round(m.nx * width) + 0.5;
    const y = Math.round(m.ny * height) + 0.5;
    g.beginPath();
    g.moveTo(x - RESEAU_ARM_PX, y);
    g.lineTo(x - RESEAU_GAP_PX, y);
    g.moveTo(x + RESEAU_GAP_PX, y);
    g.lineTo(x + RESEAU_ARM_PX, y);
    g.moveTo(x, y - RESEAU_ARM_PX);
    g.lineTo(x, y - RESEAU_GAP_PX);
    g.moveTo(x, y + RESEAU_GAP_PX);
    g.lineTo(x, y + RESEAU_ARM_PX);
    g.stroke();
  }

  if (!isMobile) {
    g.strokeStyle = `rgba(255,255,255,${DIAL_ARC_ALPHA})`;
    const corners = [
      { cx: width * 0.04, cy: height * 0.07, start: 0.14, end: 1.38 },
      { cx: width * 0.96, cy: height * 0.07, start: Math.PI - 1.38, end: Math.PI - 0.14 }
    ];
    for (let i = 0; i < corners.length; i++) {
      const arc = corners[i];
      g.beginPath();
      g.arc(arc.cx, arc.cy, DIAL_ARC_R, arc.start, arc.end);
      g.stroke();

      for (let t = 0; t <= DIAL_TICK_COUNT; t++) {
        const a = arc.start + ((arc.end - arc.start) * t) / DIAL_TICK_COUNT;
        const len = t % 2 === 0 ? 4.5 : 2.5;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        g.beginPath();
        g.moveTo(arc.cx + cosA * DIAL_ARC_R, arc.cy + sinA * DIAL_ARC_R);
        g.lineTo(arc.cx + cosA * (DIAL_ARC_R + len), arc.cy + sinA * (DIAL_ARC_R + len));
        g.stroke();
      }
    }
  }

  g.restore();
}

export function mountScreen3Bg(host) {
  const staticCanvas = document.createElement("canvas");
  staticCanvas.className = "screen3-bg__canvas";
  host.appendChild(staticCanvas);
  const staticCtx = staticCanvas.getContext("2d", { alpha: false });

  const canvas = document.createElement("canvas");
  canvas.className = "screen3-bg__canvas";
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  if (!cachedNebulaSprites) {
    cachedNebulaSprites = NEBULA_VEILS.map((_, i) => bakeNebulaSprite(BG_SEED + (i + 1) * 97));
  }
  if (!cachedGrainTile) {
    cachedGrainTile = bakeGrainTile(BG_SEED ^ 0x77b);
  }
  if (!cachedBloomSprite) {
    cachedBloomSprite = bakeBloomSprite();
  }
  if (!cachedStreakSprite) {
    cachedStreakSprite = bakeStreakSprite();
  }
  const sprites = cachedNebulaSprites;
  const bloomSprite = cachedBloomSprite;
  const streakSprite = cachedStreakSprite;
  const grainPattern = staticCtx ? staticCtx.createPattern(cachedGrainTile, "repeat") : null;
  const rnd = mulberry32(BG_SEED ^ 0x993);

  const pulsars = [];
  for (let i = 0; i < CONSTELLATIONS.length; i++) {
    const nodes = CONSTELLATIONS[i].nodes;
    for (let n = 0; n < nodes.length; n++) {
      if (nodes[n].pulsar) {
        pulsars.push({ nx: nodes[n].nx, ny: nodes[n].ny, offset: i * (PULSAR_CYCLE_S * 0.52) });
      }
    }
  }

  const streaks = [];
  const embers = [];
  const queuedStreaks = [];
  const prevDirtyRects = [];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isMobile = false;
  let staticStars = [];
  let twinkleStars = [];
  let bakedTwinkle = [];
  let spikeStars = [];
  const starHead = new Int16Array(STAR_ALPHA_BUCKETS);
  let starNext = new Int16Array(0);
  let bottomGrad = null;

  let orbX = 0;
  let orbY = 0;
  let orbWellR = 0;
  let hasOrbZone = false;
  let staticBaked = false;
  let bakeTimer = 0;
  let starClearTop = 0;
  let starClearH = 0;
  let fullClearNeeded = true;
  let lastStaticMode = false;

  let clock = 0;
  let nextStreakIn = randRange(rnd, STREAK_FIRST_MIN_S, STREAK_FIRST_MAX_S);
  let destroyed = false;

  const rebuildTwinkleCache = () => {
    bakedTwinkle = [];
    spikeStars = [];
    if (!width || !height) return;
    const wellX = orbX || width * 0.5;
    const wellY = orbY || height * 0.52;
    const wellR = orbWellR || Math.min(width, height) * 0.34;
    const wellR2 = wellR * wellR;
    const fadeTop = height * BOTTOM_FADE_START;
    const fadeSpan = Math.max(1, height - fadeTop);

    for (let i = 0; i < twinkleStars.length; i++) {
      const st = twinkleStars[i];
      const x = st.nx * width;
      const y = st.ny * height;
      const dx = x - wellX;
      const dy = y - wellY;
      const d2 = dx * dx + dy * dy;
      let wellAtt = 1;
      if (d2 < wellR2) {
        const ratio = Math.sqrt(d2) / wellR;
        wellAtt = 0.22 + 0.78 * ratio * ratio;
      }
      if (y > fadeTop) {
        wellAtt *= Math.max(0, 1 - (y - fadeTop) / fadeSpan);
      }
      const effAlpha = st.alpha * wellAtt;
      if (effAlpha < 0.015) continue;
      const pad = Math.ceil(Math.max(st.r, st.spike) + 2);
      const item = {
        x,
        y,
        r: st.r,
        effAlpha,
        twinkleRate: st.twinkleRate,
        twinklePhase: st.twinklePhase,
        spike: st.spike,
        spikeEffAlpha: st.spike > 0 ? ANCHOR_SPIKE_ALPHA * wellAtt : 0,
        pad
      };
      bakedTwinkle.push(item);
      if (st.spike > 0) spikeStars.push(item);
    }
    if (starNext.length < bakedTwinkle.length) {
      starNext = new Int16Array(bakedTwinkle.length);
    }
    let minY = height;
    let maxY = 0;
    for (let i = 0; i < bakedTwinkle.length; i++) {
      const st = bakedTwinkle[i];
      if (st.y - st.pad < minY) minY = st.y - st.pad;
      if (st.y + st.pad > maxY) maxY = st.y + st.pad;
    }
    starClearTop = Math.max(0, Math.floor(minY));
    starClearH = maxY > minY ? Math.ceil(Math.min(height, maxY) - starClearTop) : 0;
    fullClearNeeded = true;
  };

  const bakeStaticLayer = () => {
    if (!staticCtx || !width || !height) return;
    clearTimeout(bakeTimer);
    bakeTimer = 0;
    const cw = Math.max(1, Math.round(width * dpr));
    const ch = Math.max(1, Math.round(height * dpr));
    if (staticCanvas.width !== cw || staticCanvas.height !== ch) {
      staticCanvas.width = cw;
      staticCanvas.height = ch;
    }
    staticBaked = true;

    staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    staticCtx.fillStyle = "#000000";
    staticCtx.fillRect(0, 0, width, height);

    // 1. Subtle monochrome galactic band + carved nebula veils
    staticCtx.save();
    staticCtx.globalCompositeOperation = "lighter";

    const gx = width * (GALAXY_BAND.x0 + GALAXY_BAND.x1) * 0.5;
    const gy = height * (GALAXY_BAND.y0 + GALAXY_BAND.y1) * 0.5;
    const gAngle = Math.atan2(
      (GALAXY_BAND.y1 - GALAXY_BAND.y0) * height,
      (GALAXY_BAND.x1 - GALAXY_BAND.x0) * width
    );
    const gRx = width * GALAXY_BAND.wRatio * 0.5;
    const gRy = Math.max(height * GALAXY_BAND.hRatio, isMobile ? height * 0.22 : 165) * 0.5;

    staticCtx.save();
    staticCtx.translate(gx, gy);
    staticCtx.rotate(gAngle);
    staticCtx.scale(1, gRy / gRx);
    const galaxyGrad = staticCtx.createRadialGradient(0, 0, 0, 0, 0, gRx);
    galaxyGrad.addColorStop(0, `rgba(255,255,255,${GALAXY_BAND.coreAlpha})`);
    galaxyGrad.addColorStop(0.36, `rgba(220,220,220,${(GALAXY_BAND.coreAlpha * 0.54).toFixed(3)})`);
    galaxyGrad.addColorStop(0.72, `rgba(165,165,165,${(GALAXY_BAND.coreAlpha * 0.14).toFixed(3)})`);
    galaxyGrad.addColorStop(1, "rgba(0,0,0,0)");
    staticCtx.fillStyle = galaxyGrad;
    staticCtx.beginPath();
    staticCtx.arc(0, 0, gRx, 0, TAU);
    staticCtx.fill();
    staticCtx.restore();

    for (let i = 0; i < NEBULA_VEILS.length; i++) {
      const v = NEBULA_VEILS[i];
      const drawW = width * v.wRatio;
      const drawH = Math.max(height * v.hRatio, isMobile ? height * 0.36 : 240);
      staticCtx.save();
      staticCtx.translate(width * v.cx, height * v.cy);
      staticCtx.rotate(v.angle);
      staticCtx.globalAlpha = v.alpha;
      staticCtx.drawImage(sprites[i], -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      staticCtx.restore();
    }

    drawDistantGalaxies(staticCtx, width, height);
    staticCtx.restore();

    // 2. Optical film grain to prevent 8-bit dark gradient banding
    if (grainPattern) {
      staticCtx.save();
      staticCtx.globalAlpha = GRAIN_DRAW_ALPHA;
      staticCtx.fillStyle = grainPattern;
      staticCtx.fillRect(0, 0, width, height);
      staticCtx.restore();
    }

    // 3. Hairline constellations & observatory plate fiducials
    drawConstellations(staticCtx, width, height);
    drawPlateMarks(staticCtx, width, height, isMobile);

    // 4. Quiet zones: orb gravitational pocket + header scrim
    const wx = orbX || width * 0.5;
    const wy = orbY || height * 0.52;
    const wr = orbWellR || Math.min(width, height) * 0.34;
    const orbWellGrad = staticCtx.createRadialGradient(wx, wy, 0, wx, wy, wr);
    orbWellGrad.addColorStop(0, "rgba(0,0,0,0.74)");
    orbWellGrad.addColorStop(0.5, "rgba(0,0,0,0.34)");
    orbWellGrad.addColorStop(1, "rgba(0,0,0,0)");
    staticCtx.fillStyle = orbWellGrad;
    staticCtx.fillRect(0, 0, width, height);

    const headerGrad = staticCtx.createRadialGradient(
      width * 0.5,
      HEADER_QUIET_Y,
      0,
      width * 0.5,
      HEADER_QUIET_Y,
      HEADER_QUIET_R
    );
    headerGrad.addColorStop(0, "rgba(0,0,0,0.66)");
    headerGrad.addColorStop(0.55, "rgba(0,0,0,0.26)");
    headerGrad.addColorStop(1, "rgba(0,0,0,0)");
    staticCtx.fillStyle = headerGrad;
    staticCtx.fillRect(0, 0, width, HEADER_QUIET_Y + HEADER_QUIET_R);

    // 5. Bake non-twinkling deep-field stars once instead of redrawing every frame.
    const wr2 = wr * wr;
    for (let i = 0; i < staticStars.length; i++) {
      const st = staticStars[i];
      const x = st.nx * width;
      const y = st.ny * height;
      const dx = x - wx;
      const dy = y - wy;
      const d2 = dx * dx + dy * dy;
      let wellAtt = 1;
      if (d2 < wr2) {
        const ratio = Math.sqrt(d2) / wr;
        wellAtt = 0.22 + 0.78 * ratio * ratio;
      }
      const alpha = st.alpha * wellAtt;
      if (alpha < 0.015) continue;
      staticCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      staticCtx.beginPath();
      staticCtx.arc(x, y, st.r, 0, TAU);
      staticCtx.fill();
    }

    if (bottomGrad) {
      staticCtx.fillStyle = bottomGrad;
      staticCtx.fillRect(0, height * BOTTOM_FADE_START, width, height * (1 - BOTTOM_FADE_START) + 2);
    }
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
    if (!staticBaked) {
      staticCanvas.width = cw;
      staticCanvas.height = ch;
    }

    if ((!staticStars.length && !twinkleStars.length) || nextMobile !== isMobile) {
      isMobile = nextMobile;
      const allStars = buildStars(isMobile);
      staticStars = [];
      twinkleStars = [];
      for (let i = 0; i < allStars.length; i++) {
        if (allStars[i].twinkleRate > 0) twinkleStars.push(allStars[i]);
        else staticStars.push(allStars[i]);
      }
    }

    if (staticCtx) {
      bottomGrad = staticCtx.createLinearGradient(0, h * BOTTOM_FADE_START, 0, h);
      bottomGrad.addColorStop(0, "rgba(0,0,0,0)");
      bottomGrad.addColorStop(0.58, `rgba(0,0,0,${BOTTOM_FADE_MID_ALPHA})`);
      bottomGrad.addColorStop(1, "rgba(0,0,0,1)");
    }

    fullClearNeeded = true;
    prevDirtyRects.length = 0;
    rebuildTwinkleCache();
    if (hasOrbZone) {
      if (staticBaked) {
        clearTimeout(bakeTimer);
        bakeTimer = setTimeout(() => {
          if (!destroyed) bakeStaticLayer();
        }, STATIC_BAKE_DEBOUNCE_MS);
      } else {
        bakeStaticLayer();
      }
    }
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
    const peak = opts.peak ?? randRange(rnd, STREAK_PEAK_MIN, STREAK_PEAK_MAX);
    const sx = opts.sx ?? randRange(rnd, 0.05, 0.64) * width;
    const sy = opts.sy ?? randRange(rnd, 0.05, 0.32) * height;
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
      isBolide,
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
          peak: peak * 0.56,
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
            r: randRange(rnd, 0.5, 0.8),
            age: 0,
            life: randRange(rnd, EMBER_LIFE_MIN, EMBER_LIFE_MAX),
            alpha: randRange(rnd, 0.18, 0.3)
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

  const drawFrame = (staticMode) => {
    if (!ctx || !width || !height) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fullClearNeeded || staticMode !== lastStaticMode) {
      ctx.clearRect(0, 0, width, height);
      fullClearNeeded = false;
      lastStaticMode = staticMode;
      prevDirtyRects.length = 0;
    } else {
      let cy0 = starClearH > 0 ? starClearTop : height;
      let cy1 = starClearH > 0 ? starClearTop + starClearH : 0;
      for (let i = 0; i < prevDirtyRects.length; i += 4) {
        const ry0 = prevDirtyRects[i + 1];
        const ry1 = ry0 + prevDirtyRects[i + 3];
        if (ry0 < cy0) cy0 = ry0;
        if (ry1 > cy1) cy1 = ry1;
      }
      if (cy1 > cy0) {
        const y0 = Math.max(0, Math.floor(cy0));
        const h0 = Math.min(height, Math.ceil(cy1)) - y0;
        if (h0 > 0) ctx.clearRect(0, y0, width, h0);
      }
      prevDirtyRects.length = 0;
    }

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ffffff";

    // 1. Dynamic twinkling stars batched into quantized alpha buckets.
    starHead.fill(-1);
    for (let i = 0; i < bakedTwinkle.length; i++) {
      const st = bakedTwinkle[i];
      const twinkle = staticMode ? 1 : 0.76 + 0.24 * Math.sin(clock * st.twinkleRate + st.twinklePhase);
      const alpha = st.effAlpha * twinkle;
      if (alpha < STAR_ALPHA_MIN) continue;
      let b = ((alpha - STAR_ALPHA_MIN) * STAR_BUCKET_SCALE) | 0;
      if (b < 0) b = 0;
      else if (b >= STAR_ALPHA_BUCKETS) b = STAR_ALPHA_BUCKETS - 1;
      starNext[i] = starHead[b];
      starHead[b] = i;
    }

    for (let b = 0; b < STAR_ALPHA_BUCKETS; b++) {
      let idx = starHead[b];
      if (idx === -1) continue;
      ctx.globalAlpha = STAR_BUCKET_ALPHAS[b];
      ctx.beginPath();
      while (idx !== -1) {
        const st = bakedTwinkle[idx];
        ctx.moveTo(st.x + st.r, st.y);
        ctx.arc(st.x, st.y, st.r, 0, TAU);
        idx = starNext[idx];
      }
      ctx.fill();
    }

    if (spikeStars.length > 0) {
      ctx.lineWidth = 0.6;
      for (let i = 0; i < spikeStars.length; i++) {
        const st = spikeStars[i];
        const twinkle = staticMode ? 1 : 0.76 + 0.24 * Math.sin(clock * st.twinkleRate + st.twinklePhase);
        if (st.effAlpha * twinkle < STAR_ALPHA_MIN) continue;
        ctx.globalAlpha = st.spikeEffAlpha * twinkle;
        ctx.beginPath();
        ctx.moveTo(st.x - st.spike, st.y);
        ctx.lineTo(st.x + st.spike, st.y);
        ctx.moveTo(st.x, st.y - st.spike);
        ctx.lineTo(st.x, st.y + st.spike);
        ctx.stroke();
      }
    }

    // 2. Subtle distant pulsar ripples & grazing micro-comets
    if (!staticMode) {
      ctx.lineWidth = 0.65;
      for (let i = 0; i < pulsars.length; i++) {
        const p = pulsars[i];
        const phase = ((clock + p.offset) % PULSAR_CYCLE_S) / PULSAR_CYCLE_S;
        if (phase >= PULSAR_ACTIVE_SHARE) continue;
        const u = phase / PULSAR_ACTIVE_SHARE;
        const eased = 1 - (1 - u) * (1 - u);
        const rad = PULSAR_MIN_R + (PULSAR_MAX_R - PULSAR_MIN_R) * eased;
        const alpha = PULSAR_PEAK_ALPHA * Math.sin(Math.PI * u) * (1 - u * 0.45);
        if (alpha < 0.008) continue;
        const px0 = p.nx * width;
        const py0 = p.ny * height;
        const pad = rad + DIRTY_PAD_PX;
        prevDirtyRects.push(px0 - pad, py0 - pad, pad * 2, pad * 2);
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(px0, py0, rad, 0, TAU);
        ctx.stroke();
      }

      for (let i = 0; i < embers.length; i++) {
        const em = embers[i];
        const fade = 1 - em.age / em.life;
        const a = em.alpha * fade * fade;
        if (a < 0.01) continue;
        const pad = em.r + DIRTY_PAD_PX;
        prevDirtyRects.push(em.x - pad, em.y - pad, pad * 2, pad * 2);
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, TAU);
        ctx.fill();
      }

      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        const p = st.age / st.dur;
        const env = Math.pow(Math.sin(Math.PI * p), 0.85);
        if (env < 0.01) continue;

        const hx = st.sx + st.vx * st.age;
        const hy = st.sy + st.vy * st.age;
        const activeLen = st.tailLen * Math.min(1, p * 3.4) * (0.45 + 0.55 * env);
        const tx = hx - st.ux * activeLen;
        const ty = hy - st.uy * activeLen;
        const pad = STREAK_BLOOM_R + DIRTY_PAD_PX;
        const rx0 = Math.min(hx, tx) - pad;
        const ry0 = Math.min(hy, ty) - pad;
        const rx1 = Math.max(hx, tx) + pad;
        const ry1 = Math.max(hy, ty) + pad;
        prevDirtyRects.push(rx0, ry0, rx1 - rx0, ry1 - ry0);

        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(Math.atan2(-st.uy, -st.ux));
        ctx.globalAlpha = st.peak * env;
        ctx.drawImage(streakSprite, 0, -STREAK_LINE_W * 0.5, activeLen, STREAK_LINE_W);
        ctx.restore();

        ctx.globalAlpha = st.peak * 0.58 * env;
        ctx.drawImage(bloomSprite, hx - STREAK_BLOOM_R, hy - STREAK_BLOOM_R, STREAK_BLOOM_R * 2, STREAK_BLOOM_R * 2);

        ctx.globalAlpha = Math.min(1, st.peak * 1.18 * env);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(hx, hy, STREAK_HEAD_R, 0, TAU);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  };

  const ro = new ResizeObserver(syncSize);
  ro.observe(host);
  syncSize();

  return {
    hasActiveStreaks() {
      return streaks.length > 0 || embers.length > 0;
    },
    hasActivePulsar() {
      for (let i = 0; i < pulsars.length; i++) {
        const phase = ((clock + pulsars[i].offset) % PULSAR_CYCLE_S) / PULSAR_CYCLE_S;
        if (phase < PULSAR_ACTIVE_SHARE) return true;
      }
      return false;
    },
    setOrbZone(x, y, radius, deferBake = false) {
      const nextR = Math.max(90, radius * ORB_WELL_SCALE);
      if (
        hasOrbZone &&
        staticBaked &&
        Math.abs(x - orbX) < ORB_ZONE_EPS &&
        Math.abs(y - orbY) < ORB_ZONE_EPS &&
        Math.abs(nextR - orbWellR) < ORB_ZONE_EPS
      ) {
        return;
      }
      orbX = x;
      orbY = y;
      orbWellR = nextR;
      hasOrbZone = true;
      rebuildTwinkleCache();
      if (deferBake && staticBaked) {
        clearTimeout(bakeTimer);
        bakeTimer = setTimeout(() => {
          if (!destroyed) bakeStaticLayer();
        }, STATIC_BAKE_DEBOUNCE_MS);
      } else {
        bakeStaticLayer();
      }
    },
    step(dt, staticMode) {
      if (destroyed) return;
      if (!width || !height) syncSize();
      if (!staticBaked) bakeStaticLayer();

      if (staticMode) {
        streaks.length = 0;
        embers.length = 0;
        queuedStreaks.length = 0;
      } else if (dt > 0) {
        clock += dt;
        updateStreaks(dt);
      }

      drawFrame(staticMode);
    },
    destroy() {
      destroyed = true;
      clearTimeout(bakeTimer);
      ro.disconnect();
      streaks.length = 0;
      embers.length = 0;
      queuedStreaks.length = 0;
      prevDirtyRects.length = 0;
      staticCanvas.width = 0;
      staticCanvas.remove();
      canvas.width = 0;
      canvas.remove();
    }
  };
}
