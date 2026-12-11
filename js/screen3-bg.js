const TAU = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;
const DPR_CAP = 1.5;
const MOBILE_BP = 768;
const BG_SEED = 0x5c3e03;

const SPRITE_SIZE = 280;
const GRAIN_SIZE = 128;
const GRAIN_MAX_ALPHA = 14;
const GRAIN_DRAW_ALPHA = 0.28;

const DESKTOP_STARS = { far: 74, band: 64, mid: 28, anchor: 6 };
const MOBILE_STARS = { far: 34, band: 28, mid: 12, anchor: 2 };
const STAR_BOTTOM_LIMIT = 0.82;
const ANCHOR_SIDE_MARGIN = 0.23;
const ANCHOR_TOP_MIN = 0.08;
const ANCHOR_TOP_MAX = 0.62;
const ANCHOR_SPIKE_MIN = 4.5;
const ANCHOR_SPIKE_MAX = 6.5;
const ANCHOR_SPIKE_ALPHA = 0.18;

const GALAXY_BAND = {
  x0: 0.04,
  y0: 0.42,
  x1: 0.96,
  y1: 0.1,
  spread: 0.16,
  wRatio: 1.38,
  hRatio: 0.28,
  coreAlpha: 0.125
};

const NEBULA_VEILS = [
  {
    cx: 0.22,
    cy: 0.24,
    wRatio: 0.82,
    hRatio: 0.48,
    angle: -0.26,
    alpha: 0.165
  },
  {
    cx: 0.76,
    cy: 0.22,
    wRatio: 0.78,
    hRatio: 0.44,
    angle: 0.24,
    alpha: 0.145
  },
  {
    cx: 0.5,
    cy: 0.22,
    wRatio: 1.06,
    hRatio: 0.34,
    angle: -0.24,
    alpha: 0.14
  },
  {
    cx: 0.84,
    cy: 0.44,
    wRatio: 0.62,
    hRatio: 0.38,
    angle: -0.18,
    alpha: 0.105
  }
];

const BOTTOM_FADE_START = 0.78;
const BOTTOM_FADE_MID_ALPHA = 0.66;
const HEADER_QUIET_Y = 44;
const HEADER_QUIET_R = 220;
const ORB_WELL_SCALE = 1.48;

const STREAK_MAX_DESKTOP = 2;
const STREAK_MAX_MOBILE = 1;
const STREAK_FIRST_MIN_S = 2.2;
const STREAK_FIRST_MAX_S = 3.6;
const STREAK_CADENCE_MIN_S = 4.2;
const STREAK_CADENCE_MAX_S = 7.8;
const STREAK_PAIR_CHANCE = 0.22;
const STREAK_PAIR_DELAY_MIN_S = 0.38;
const STREAK_PAIR_DELAY_MAX_S = 0.54;
const STREAK_BOLIDE_CHANCE = 0.22;
const STREAK_ANGLE_MIN_RAD = 15 * DEG_TO_RAD;
const STREAK_ANGLE_MAX_RAD = 29 * DEG_TO_RAD;
const STREAK_SPEED_MIN = 520;
const STREAK_SPEED_MAX = 800;
const STREAK_DUR_MIN = 0.62;
const STREAK_DUR_MAX = 0.96;
const STREAK_TAIL_MIN = 96;
const STREAK_TAIL_MAX = 205;
const STREAK_HEAD_R = 1.25;
const STREAK_BLOOM_R = 5.2;
const EMBER_LIFE_MIN = 0.26;
const EMBER_LIFE_MAX = 0.38;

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
    const peak = randRange(rnd, 0.22, 0.38);

    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `rgba(255,255,255,${peak.toFixed(3)})`);
    grad.addColorStop(0.44, `rgba(236,236,236,${(peak * 0.54).toFixed(3)})`);
    grad.addColorStop(0.76, `rgba(185,185,185,${(peak * 0.18).toFixed(3)})`);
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
    const cut = randRange(rnd, 0.42, 0.68);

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

function buildStars(isMobile) {
  const rnd = mulberry32(BG_SEED ^ (isMobile ? 0x109 : 0x417));
  const counts = isMobile ? MOBILE_STARS : DESKTOP_STARS;
  const list = [];

  for (let i = 0; i < counts.far; i++) {
    list.push({
      nx: rnd(),
      ny: rnd() * STAR_BOTTOM_LIMIT,
      r: randRange(rnd, 0.5, 0.92),
      alpha: randRange(rnd, 0.08, 0.18),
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
      r: randRange(rnd, 0.48, 1.05),
      alpha: randRange(rnd, 0.12, 0.26) + coreWeight * 0.1,
      twinkleRate: rnd() < 0.35 ? TAU / randRange(rnd, 6, 12) : 0,
      twinklePhase: rnd() * TAU,
      spike: 0
    });
  }

  for (let i = 0; i < counts.mid; i++) {
    list.push({
      nx: rnd(),
      ny: rnd() * (STAR_BOTTOM_LIMIT - 0.04),
      r: randRange(rnd, 0.95, 1.32),
      alpha: randRange(rnd, 0.18, 0.34),
      twinkleRate: TAU / randRange(rnd, 5.5, 11.5),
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
      r: randRange(rnd, 1.38, 1.72),
      alpha: randRange(rnd, 0.34, 0.46),
      twinkleRate: TAU / randRange(rnd, 7, 13),
      twinklePhase: rnd() * TAU,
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

  const sprites = NEBULA_VEILS.map((_, i) => bakeNebulaSprite(BG_SEED + (i + 1) * 97));
  const grainPattern = ctx ? ctx.createPattern(bakeGrainTile(BG_SEED ^ 0x77b), "repeat") : null;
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
  let headerGrad = null;
  let orbWellGrad = null;

  let orbX = 0;
  let orbY = 0;
  let orbWellR = 0;

  let clock = 0;
  let nextStreakIn = randRange(rnd, STREAK_FIRST_MIN_S, STREAK_FIRST_MAX_S);
  let destroyed = false;

  const rebuildOrbWell = () => {
    if (!ctx || !width || !height) return;
    const x = orbX || width * 0.5;
    const y = orbY || height * 0.52;
    const r = orbWellR || Math.min(width, height) * 0.34;
    orbWellGrad = ctx.createRadialGradient(x, y, 0, x, y, r);
    orbWellGrad.addColorStop(0, "rgba(0,0,0,0.62)");
    orbWellGrad.addColorStop(0.5, "rgba(0,0,0,0.24)");
    orbWellGrad.addColorStop(1, "rgba(0,0,0,0)");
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
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));

    if (!stars.length || nextMobile !== isMobile) {
      isMobile = nextMobile;
      stars = buildStars(isMobile);
    }

    if (ctx) {
      bottomGrad = ctx.createLinearGradient(0, h * BOTTOM_FADE_START, 0, h);
      bottomGrad.addColorStop(0, "rgba(0,0,0,0)");
      bottomGrad.addColorStop(0.58, `rgba(0,0,0,${BOTTOM_FADE_MID_ALPHA})`);
      bottomGrad.addColorStop(1, "rgba(0,0,0,1)");

      headerGrad = ctx.createRadialGradient(w * 0.5, HEADER_QUIET_Y, 0, w * 0.5, HEADER_QUIET_Y, HEADER_QUIET_R);
      headerGrad.addColorStop(0, "rgba(0,0,0,0.52)");
      headerGrad.addColorStop(0.55, "rgba(0,0,0,0.2)");
      headerGrad.addColorStop(1, "rgba(0,0,0,0)");

      rebuildOrbWell();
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
    const peak = opts.peak ?? randRange(rnd, 0.56, 0.72);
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
          peak: peak * 0.58,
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
            r: randRange(rnd, 0.55, 0.85),
            age: 0,
            life: randRange(rnd, EMBER_LIFE_MIN, EMBER_LIFE_MAX),
            alpha: randRange(rnd, 0.24, 0.38)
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
    ctx.clearRect(0, 0, width, height);

    // 1. Static monochrome galactic band + nebula veils
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const gx = width * (GALAXY_BAND.x0 + GALAXY_BAND.x1) * 0.5;
    const gy = height * (GALAXY_BAND.y0 + GALAXY_BAND.y1) * 0.5;
    const gAngle = Math.atan2(
      (GALAXY_BAND.y1 - GALAXY_BAND.y0) * height,
      (GALAXY_BAND.x1 - GALAXY_BAND.x0) * width
    );
    const gRx = width * GALAXY_BAND.wRatio * 0.5;
    const gRy = Math.max(height * GALAXY_BAND.hRatio, isMobile ? height * 0.24 : 180) * 0.5;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(gAngle);
    ctx.scale(1, gRy / gRx);
    const galaxyGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, gRx);
    galaxyGrad.addColorStop(0, `rgba(255,255,255,${GALAXY_BAND.coreAlpha})`);
    galaxyGrad.addColorStop(0.36, `rgba(224,224,224,${(GALAXY_BAND.coreAlpha * 0.56).toFixed(3)})`);
    galaxyGrad.addColorStop(0.72, `rgba(170,170,170,${(GALAXY_BAND.coreAlpha * 0.16).toFixed(3)})`);
    galaxyGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = galaxyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, gRx, 0, TAU);
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < NEBULA_VEILS.length; i++) {
      const v = NEBULA_VEILS[i];
      const drawW = width * v.wRatio;
      const drawH = Math.max(height * v.hRatio, isMobile ? height * 0.38 : 250);
      const cx = width * v.cx;
      const cy = height * v.cy;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(v.angle);
      ctx.globalAlpha = v.alpha;
      ctx.drawImage(sprites[i], -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }
    ctx.restore();

    // 2. Optical film grain to eliminate 8-bit dark gradient banding
    if (grainPattern) {
      ctx.save();
      ctx.globalAlpha = GRAIN_DRAW_ALPHA;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 3. Quiet zones: orb gravitational pocket + header scrim
    if (orbWellGrad) {
      ctx.fillStyle = orbWellGrad;
      ctx.fillRect(0, 0, width, height);
    }
    if (headerGrad) {
      ctx.fillStyle = headerGrad;
      ctx.fillRect(0, 0, width, HEADER_QUIET_Y + HEADER_QUIET_R);
    }

    // 4. Deep-field star dust across 3 parallax strata
    const wellX = orbX || width * 0.5;
    const wellY = orbY || height * 0.52;
    const wellR = orbWellR || Math.min(width, height) * 0.34;
    const wellR2 = wellR * wellR;

    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const x = st.nx * width;
      const y = st.ny * height;

      const dx = x - wellX;
      const dy = y - wellY;
      const d2 = dx * dx + dy * dy;
      let wellAtt = 1;
      if (d2 < wellR2) {
        const ratio = Math.sqrt(d2) / wellR;
        wellAtt = 0.25 + 0.75 * ratio * ratio;
      }

      const twinkle =
        staticMode || st.twinkleRate === 0
          ? 1
          : 0.74 + 0.26 * Math.sin(clock * st.twinkleRate + st.twinklePhase);
      const alpha = st.alpha * twinkle * wellAtt;
      if (alpha < 0.015) continue;

      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, st.r, 0, TAU);
      ctx.fill();

      if (st.spike > 0) {
        const spAlpha = ANCHOR_SPIKE_ALPHA * twinkle * wellAtt;
        ctx.strokeStyle = `rgba(255,255,255,${spAlpha.toFixed(3)})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(x - st.spike, y);
        ctx.lineTo(x + st.spike, y);
        ctx.moveTo(x, y - st.spike);
        ctx.lineTo(x, y + st.spike);
        ctx.stroke();
      }
    }

    // 5. Grazing micro-comets and bolide embers
    if (!staticMode) {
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
        const env = Math.pow(Math.sin(Math.PI * p), 0.85);
        if (env < 0.01) continue;

        const hx = st.sx + st.vx * st.age;
        const hy = st.sy + st.vy * st.age;
        const activeLen = st.tailLen * Math.min(1, p * 3.4) * (0.45 + 0.55 * env);
        const tx = hx - st.ux * activeLen;
        const ty = hy - st.uy * activeLen;

        const grad = ctx.createLinearGradient(hx, hy, tx, ty);
        grad.addColorStop(0, `rgba(255,255,255,${(st.peak * env).toFixed(3)})`);
        grad.addColorStop(0.24, `rgba(235,235,235,${(st.peak * 0.24 * env).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 0.95;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        const bloom = ctx.createRadialGradient(hx, hy, 0, hx, hy, STREAK_BLOOM_R);
        bloom.addColorStop(0, `rgba(255,255,255,${(st.peak * 0.65 * env).toFixed(3)})`);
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
    }

    // 6. Bottom headline floor dissolve into pure black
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
      orbX = x;
      orbY = y;
      orbWellR = Math.max(90, radius * ORB_WELL_SCALE);
      rebuildOrbWell();
    },
    step(dt, staticMode) {
      if (destroyed) return;
      if (!width || !height) syncSize();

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
      ro.disconnect();
      streaks.length = 0;
      embers.length = 0;
      queuedStreaks.length = 0;
      canvas.width = 0;
      canvas.remove();
    }
  };
}
