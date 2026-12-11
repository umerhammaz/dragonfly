import { LOGO_BASE, MODELS } from "./models.js";
import { mountScreen2Cloud } from "./screen2-cloud.js";

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const DEG_TO_RAD = Math.PI / 180;
const MOBILE_BP = 768;

const SLOT_COUNT = 12;
const HALF_SLOTS = SLOT_COUNT / 2;
const SLOT_STEP_RAD = TAU / SLOT_COUNT;
const CLOUD_LAYOUT_SIZE = 640;
const APEX_Y_RATIO = 0.1;
const CLOUD_CENTER_RATIO = 0.52;
const SIDE_CHORD_RATIO = 0.535;
const MAX_DROP_CHORD_RATIO = 1.05;
const EDGE_VIS_PAD_RAD = 0.06;
const MAX_HIDE_VIS_RAD = 84 * DEG_TO_RAD;
const FULL_VIS_SHARE = 0.68;

const INNER_RING_RATIO = 0.835;
const ECHO_RING_RATIO = 1.085;
const TICK_STEP_DEG = 6;
const TICK_MAJOR_DEG = 30;
const TICK_MINOR_LEN = 3.2;
const TICK_MAJOR_LEN = 6.8;

const SPOKE_ANGLES_DEG = [-105, -70, -35, 0, 35, 70, 105];
const SPOKE_ANGLES_RAD = SPOKE_ANGLES_DEG.map((deg) => deg * DEG_TO_RAD);
const SPOKE_BASE_ALPHA = 0.046;
const SPOKE_GLOW_ALPHA = 0.085;
const ANCHOR_BASE_ALPHA = 0.14;
const ANCHOR_GLOW_ALPHA = 0.42;
const ANCHOR_BASE_R = 1.35;
const ANCHOR_GLOW_R = 0.85;
const MAGNET_WINDOW_RAD = 0.25;
const MAGNET_BOW_PX = 10.5;
const CURSOR_STRING_RADIUS = 56;
const CURSOR_BOW_PX = 7.5;
const SPOKE_SPRING_K = 48;
const SPOKE_SPRING_DAMP = 12.5;
const SPOKE_GLOW_DAMP = 9;

const CONDUIT_ALPHA = 0.145;
const CONDUIT_CURVE_PX = 16;
const CONDUIT_TRACK_DAMP = 10;
const CONDUIT_JUMP_RAD = 0.62;
const CONDUIT_FADE_OUT_RATE = 8;
const CONDUIT_FADE_IN_RATE = 4.5;
const PULSE_CYCLE_SEC = 2.7;
const PULSE_ACTIVE_SHARE = 0.72;
const PULSE_TAIL_SPAN = 0.24;
const PULSE_TAIL_STEPS = 5;
const PULSE_TAIL_ALPHA = 0.34;
const PULSE_HEAD_ALPHA = 0.56;

const BASE_SPEED_SLOTS = 0.23;
const OUTER_ARC_DEG_PER_SEC = 14;
const OUTER_HEAD_OFFSET_DEG = 15;
const SPEED_DAMP = 7;
const MAX_DT = 0.05;

const PARALLAX_DAMP = 4.2;
const PARALLAX_ARCH_X = 2.6;
const PARALLAX_ARCH_Y = 1.9;
const PARALLAX_CORE_X = 6.0;
const PARALLAX_CORE_Y = 4.2;
const PARALLAX_NODE_X = 10.0;
const PARALLAX_NODE_Y = 7.0;

const STAR_SEED = 0x5c3e9a1f;
const STAR_TOTAL = 88;
const MOBILE_STAR_RATIO = 0.65;
const STAR_FAR_SHARE = 0.54;
const STAR_MID_SHARE = 0.34;
const STAR_DPR_CAP = 1.5;
const STAR_DRIFT_RAD_PER_SEC = 0.0045;
const STAR_PARALLAX = [
  { x: -2.2, y: -1.5 },
  { x: 4.2, y: 3.0 },
  { x: 11.5, y: 8.2 }
];
const STAR_CLUSTER_CENTERS = [
  { x: 0.16, y: 0.18, s: 0.14 },
  { x: 0.84, y: 0.18, s: 0.14 },
  { x: 0.12, y: 0.56, s: 0.15 },
  { x: 0.88, y: 0.56, s: 0.15 }
];
const STAR_ORB_CLEAR_RATIO = 0.52;
const STAR_ORB_SOFT_RATIO = 0.42;
const STAR_ORB_MIN_ALPHA = 0.12;
const STAR_FOOTER_FADE_MARGIN = 18;

const STREAK_POOL_SIZE = 2;
const STREAK_INITIAL_DELAY_MIN = 1.6;
const STREAK_INITIAL_DELAY_SPAN = 2.2;
const STREAK_GAP_MIN = 4.2;
const STREAK_GAP_SPAN = 4.8;
const STREAK_CAPTURE_SHARE = 0.35;
const STREAK_DUR_MIN = 0.72;
const STREAK_DUR_SPAN = 0.36;
const STREAK_SEGMENTS = 8;
const STREAK_GRAZE_ALPHA = 0.3;
const STREAK_CAPTURE_ALPHA = 0.24;
const STREAK_TAIL_SPAN = 0.42;

const INTERACT_VIS_MIN = 0.15;
const BASE_NODE_SCALE = 0.78;
const DEPTH_NODE_SCALE = 0.22;
const ACTIVE_NODE_BOOST = 0.09;
const DEPTH_MIN_OPACITY = 0.42;
const DEPTH_CURVE_EXP = 0.82;

const SPOTLIGHT_HYSTERESIS = 0.08;
const HOVER_DWELL_MS = 70;
const LOCK_DWELL_MS = 3200;
const WIDTH_BUFFER_PX = 2;

function modIndex(k, len) {
  return ((k % len) + len) % len;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function initialsOf(name) {
  const words = name.trim().split(/\s+/);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quadPoint(ax, ay, cx, cy, bx, by, t, out) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const twoMtT = 2 * mt * t;
  const t2 = t * t;
  out.x = mt2 * ax + twoMtT * cx + t2 * bx;
  out.y = mt2 * ay + twoMtT * cy + t2 * by;
  return out;
}

function createSlot(index) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "orbit-node";
  btn.dataset.cursor = "pointer";
  btn.dataset.slot = String(index);

  const img = document.createElement("img");
  img.className = "orbit-node__icon";
  img.alt = "";
  img.width = 28;
  img.height = 28;
  img.decoding = "async";

  const fallback = document.createElement("span");
  fallback.className = "orbit-node__fallback";
  fallback.setAttribute("aria-hidden", "true");

  btn.append(img, fallback);
  return { index, btn, img, fallback, k: null, modelIndex: -1, angle: 0, vis: 0 };
}

export function mount(stage) {
  const starCanvas = stage.querySelector(".orbit-stars");
  const starCtx = starCanvas ? starCanvas.getContext("2d") : null;
  const rig = stage.querySelector(".orbit-rig");
  const cloudHost = stage.querySelector(".orbit-cloud-host");
  const track = stage.querySelector(".orbit-track");
  const ringsSvg = stage.querySelector(".orbit-rings");
  const archLayer = stage.querySelector(".orbit-arch");
  const planeLayer = stage.querySelector(".orbit-plane");
  const echoRing = stage.querySelector(".orbit-ring--echo");
  const innerRing = stage.querySelector(".orbit-ring--inner");
  const ticksPath = stage.querySelector(".orbit-ticks");
  const outerRing = stage.querySelector(".orbit-ring--outer");
  const outerTail = stage.querySelector(".orbit-glint--tail");
  const outerHead = stage.querySelector(".orbit-glint--head");
  const spokeFade = stage.querySelector("#orbit-spoke-fade");
  const spokeMask = stage.querySelector("#orbit-spoke-mask");
  const spokeMaskRect = spokeMask ? spokeMask.querySelector("rect") : null;
  const spokePaths = Array.from(stage.querySelectorAll(".orbit-spoke"));
  const anchorDots = Array.from(stage.querySelectorAll(".orbit-anchor"));
  const conduitPath = stage.querySelector(".orbit-conduit");
  const pulseTail = stage.querySelector(".orbit-pulse-tail");
  const pulseHead = stage.querySelector(".orbit-pulse-head");
  const footer = stage.querySelector(".orbit-footer");
  const brandBox = stage.querySelector(".orbit-brand");
  const brandSlots = brandBox ? Array.from(brandBox.querySelectorAll(".orbit-brand__slot")) : [];
  if (!rig || !track || !brandBox || brandSlots.length < 2) return;

  const controller = new AbortController();
  const { signal } = controller;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const fx = cloudHost ? mountScreen2Cloud(cloudHost) : null;

  for (const model of MODELS) {
    const pre = new Image();
    pre.src = `${LOGO_BASE}${model.file}`;
    pre.decode?.().catch(() => {});
  }

  let audioCtx = null;
  const playTick = () => {
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(740, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(310, audioCtx.currentTime + 0.045);
      gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.045);
    } catch {
      // Ignore blocked audio contexts
    }
  };

  let widths = [];
  let frontSlot = 0;
  let shownModelIndex = 0;
  let destroyed = false;

  const applyBrandWidth = (modelIdx) => {
    if (widths[modelIdx] > 0) {
      brandBox.style.width = `${widths[modelIdx]}px`;
    }
  };

  const measureBrandWidths = () => {
    if (destroyed) return;
    const probe = document.createElement("span");
    probe.className = "orbit-brand__slot";
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    probe.style.pointerEvents = "none";
    brandBox.append(probe);

    widths = MODELS.map((model) => {
      probe.textContent = model.name;
      return Math.ceil(probe.getBoundingClientRect().width) + WIDTH_BUFFER_PX;
    });

    probe.remove();
    applyBrandWidth(shownModelIndex);
    if (!brandBox.classList.contains("is-ready")) {
      requestAnimationFrame(() => {
        if (!destroyed) brandBox.classList.add("is-ready");
      });
    }
  };

  const setBrandName = (modelIdx) => {
    if (modelIdx === shownModelIndex) return;
    shownModelIndex = modelIdx;
    applyBrandWidth(modelIdx);

    const outgoing = brandSlots[frontSlot];
    const nextIdx = frontSlot ^ 1;
    const incoming = brandSlots[nextIdx];
    const name = MODELS[modelIdx].name;

    if (reducedMotion.matches) {
      outgoing.classList.remove("is-current", "is-exit-up", "is-enter-up");
      outgoing.setAttribute("aria-hidden", "true");
      incoming.textContent = name;
      incoming.classList.remove("is-exit-up", "is-enter-up");
      incoming.classList.add("is-current");
      incoming.removeAttribute("aria-hidden");
      frontSlot = nextIdx;
      return;
    }

    outgoing.classList.remove("is-current", "is-enter-up", "is-exit-up");
    incoming.classList.remove("is-current", "is-exit-up", "is-enter-up");
    incoming.textContent = name;
    void incoming.offsetWidth;

    outgoing.classList.add("is-exit-up");
    outgoing.setAttribute("aria-hidden", "true");
    incoming.classList.add("is-current", "is-enter-up");
    incoming.removeAttribute("aria-hidden");
    frontSlot = nextIdx;
  };

  const slots = [];
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < SLOT_COUNT; i++) {
    const slot = createSlot(i);
    slot.img.addEventListener("error", () => slot.btn.classList.add("is-fallback"), { signal });
    slots.push(slot);
    fragment.append(slot.btn);
  }
  track.append(fragment);

  const assignSlotModel = (slot, k) => {
    slot.k = k;
    const modelIdx = modIndex(k, MODELS.length);
    if (slot.modelIndex === modelIdx) return;
    slot.modelIndex = modelIdx;
    const model = MODELS[modelIdx];
    slot.btn.classList.remove("is-fallback");
    slot.btn.setAttribute("aria-label", `Highlight ${model.name}`);
    slot.fallback.textContent = initialsOf(model.name);
    slot.img.src = `${LOGO_BASE}${model.file}`;
  };

  const spokes = spokePaths.map((path, i) => ({
    path,
    anchor: anchorDots[i] || null,
    x2: 0,
    y2: 0,
    len: 1,
    nx: 1,
    ny: 0,
    anchorAngle: SPOKE_ANGLES_RAD[i] || 0,
    bow: 0,
    bowVel: 0,
    glow: 0
  }));

  let rigW = 0;
  let rigH = 0;
  let orbitR = 650;
  let orbitCy = 780;
  let orbCenterY = 340;
  let orbSize = 240;
  let orbOffsetY = -430;
  let footerTopY = 560;
  let footerSpan = 120;
  let fullVisRad = 56 * DEG_TO_RAD;
  let hideVisRad = 84 * DEG_TO_RAD;

  let phase = 0;
  let speed = BASE_SPEED_SLOTS;
  let outerArcDeg = 0;
  let autoK = 0;
  let hoveredK = null;
  let lockedK = null;
  let hoverTimer = 0;
  let lockTimer = 0;

  let ptrGoalX = 0;
  let ptrGoalY = 0;
  let ptrX = 0;
  let ptrY = 0;
  let ptrStageX = 0;
  let ptrStageY = 0;
  let ptrInside = false;

  let conduitInit = false;
  let conduitAng = 0;
  let conduitVis = 0;
  let conduitFade = 1;
  let conduitCrossfade = false;
  let pulseClock = 0;

  let raf = 0;
  let lastNow = 0;
  let visible = !document.hidden;
  let intersecting = true;

  const starRng = mulberry32(STAR_SEED);
  const stars = [];
  for (let i = 0; i < STAR_TOTAL; i++) {
    const rTier = i / STAR_TOTAL;
    const tier = rTier < STAR_FAR_SHARE ? 0 : rTier < STAR_FAR_SHARE + STAR_MID_SHARE ? 1 : 2;
    let nx = starRng();
    let ny = starRng();
    if (tier < 2 && starRng() < 0.52) {
      const c = STAR_CLUSTER_CENTERS[(starRng() * STAR_CLUSTER_CENTERS.length) | 0];
      const gaussX = (starRng() + starRng() + starRng() - 1.5) * 0.68;
      const gaussY = (starRng() + starRng() + starRng() - 1.5) * 0.68;
      nx = clamp(c.x + gaussX * c.s, 0.02, 0.98);
      ny = clamp(c.y + gaussY * c.s, 0.02, 0.96);
    }
    const twinkles = tier === 1 ? starRng() < 0.58 : tier === 0 ? starRng() < 0.3 : false;
    const isGlint = tier === 1 && starRng() < 0.22;
    stars.push({
      tier,
      nx,
      ny,
      size: tier === 0 ? 0.55 + starRng() * 0.42 : tier === 1 ? 0.85 + Math.pow(starRng(), 1.8) * 0.55 : 1.35 + starRng() * 0.8,
      baseAlpha: tier === 0 ? 0.05 + starRng() * 0.11 : tier === 1 ? 0.11 + Math.pow(starRng(), 1.5) * 0.18 : 0.045 + starRng() * 0.065,
      glintArm: isGlint ? 2.6 + starRng() * 1.6 : 0,
      twinkles,
      phase: starRng() * TAU,
      twinkleSpeed: twinkles ? 0.45 + starRng() * 0.8 : 0,
      driftX: tier === 2 ? (starRng() - 0.5) * 4.5 : 0,
      driftY: tier === 2 ? (starRng() - 0.5) * 3.0 : 0
    });
  }

  const streakPool = Array.from({ length: STREAK_POOL_SIZE }, () => ({
    active: false,
    x0: 0,
    y0: 0,
    cx: 0,
    cy: 0,
    x1: 0,
    y1: 0,
    peakAlpha: STREAK_GRAZE_ALPHA,
    elapsed: 0,
    dur: 0.85
  }));
  const ptA = { x: 0, y: 0 };
  const ptB = { x: 0, y: 0 };

  let starCssW = 0;
  let starCssH = 0;
  let starDpr = 1;
  let starClock = 0;
  let nextStreakIn = STREAK_INITIAL_DELAY_MIN + Math.random() * STREAK_INITIAL_DELAY_SPAN;

  const resizeStars = (w, h) => {
    if (!starCanvas || !starCtx || !w || !h) return;
    starDpr = Math.min(window.devicePixelRatio || 1, STAR_DPR_CAP);
    const cw = Math.max(1, Math.round(w * starDpr));
    const ch = Math.max(1, Math.round(h * starDpr));
    if (starCanvas.width !== cw || starCanvas.height !== ch) {
      starCanvas.width = cw;
      starCanvas.height = ch;
    }
    starCssW = w;
    starCssH = h;
  };

  const spawnStreak = (slot) => {
    if (starCssW < 140 || starCssH < 140) return;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const capture = Math.random() < STREAK_CAPTURE_SHARE;
    const orbX = starCssW * 0.5;
    const startX = dir > 0 ? starCssW * (0.04 + Math.random() * 0.24) : starCssW * (0.72 + Math.random() * 0.24);
    const startY = starCssH * (0.05 + Math.random() * 0.25);

    if (capture) {
      const aimAng = (dir > 0 ? -1 : 1) * (0.35 + Math.random() * 0.85);
      const endR = orbSize * 0.62;
      const endX = orbX + Math.sin(aimAng) * endR;
      const endY = orbCenterY - Math.cos(aimAng) * endR;
      const midX = (startX + endX) * 0.5;
      const midY = (startY + endY) * 0.5;
      slot.x0 = startX;
      slot.y0 = startY;
      slot.cx = midX + dir * 24;
      slot.cy = midY - 38 - Math.random() * 26;
      slot.x1 = endX;
      slot.y1 = endY;
      slot.peakAlpha = STREAK_CAPTURE_ALPHA;
    } else {
      const span = Math.max(150, Math.min(starCssW, starCssH) * (0.24 + Math.random() * 0.14));
      const ang = (12 + Math.random() * 14) * DEG_TO_RAD;
      const endX = startX + dir * Math.cos(ang) * span;
      const endY = startY + Math.sin(ang) * span;
      const midX = (startX + endX) * 0.5;
      const midY = (startY + endY) * 0.5;
      // Bend gently toward the central orb's gravitational well.
      const pull = 0.16 + Math.random() * 0.08;
      slot.x0 = startX;
      slot.y0 = startY;
      slot.cx = midX + (orbX - midX) * pull;
      slot.cy = midY + (orbCenterY - midY) * pull;
      slot.x1 = endX;
      slot.y1 = endY;
      slot.peakAlpha = STREAK_GRAZE_ALPHA;
    }

    slot.active = true;
    slot.elapsed = 0;
    slot.dur = STREAK_DUR_MIN + Math.random() * STREAK_DUR_SPAN;
  };

  const drawStars = (dt) => {
    if (!starCtx || !starCssW || !starCssH) return;
    starCtx.setTransform(starDpr, 0, 0, starDpr, 0, 0);
    starCtx.clearRect(0, 0, starCssW, starCssH);

    const staticMode = reducedMotion.matches;
    if (!staticMode && dt > 0) starClock += dt;

    const orbX = starCssW * 0.5;
    const innerR = orbSize * STAR_ORB_CLEAR_RATIO;
    const spanR = Math.max(1, orbSize * STAR_ORB_SOFT_RATIO);
    const activeCount = starCssW <= MOBILE_BP ? Math.round(stars.length * MOBILE_STAR_RATIO) : stars.length;
    const driftAng = staticMode ? 0 : starClock * STAR_DRIFT_RAD_PER_SEC;
    const cosDrift = Math.cos(driftAng);
    const sinDrift = Math.sin(driftAng);

    for (let i = 0; i < activeCount; i++) {
      const st = stars[i];
      const par = STAR_PARALLAX[st.tier];
      let sx = st.nx * starCssW;
      let sy = st.ny * starCssH;

      if (st.tier === 0 && driftAng !== 0) {
        const dx = sx - orbX;
        const dy = sy - orbitCy;
        sx = orbX + dx * cosDrift - dy * sinDrift;
        sy = orbitCy + dx * sinDrift + dy * cosDrift;
      } else if (st.tier === 2 && !staticMode) {
        sx = ((sx + starClock * st.driftX) % starCssW + starCssW) % starCssW;
        sy = ((sy + starClock * st.driftY) % starCssH + starCssH) % starCssH;
      }

      sx += ptrX * par.x;
      sy += ptrY * par.y;

      if (sx < -6 || sx > starCssW + 6 || sy < -6 || sy > starCssH + 6) continue;

      const dist = Math.hypot(sx - orbX, sy - orbCenterY);
      const tOrb = clamp((dist - innerR) / spanR, 0, 1);
      const orbFade = STAR_ORB_MIN_ALPHA + (1 - STAR_ORB_MIN_ALPHA) * (tOrb * tOrb * (3 - 2 * tOrb));
      const footFade = sy <= footerTopY ? 1 : Math.max(0.1, 1 - (sy - footerTopY) / footerSpan);
      const tw = !staticMode && st.twinkles
        ? 0.58 + 0.42 * (0.5 + 0.5 * Math.sin(starClock * st.twinkleSpeed + st.phase))
        : 1;
      const alpha = st.baseAlpha * orbFade * footFade * tw;
      if (alpha <= 0.008) continue;

      if (st.tier === 2) {
        starCtx.fillStyle = `rgba(255,255,255,${(alpha * 0.42).toFixed(3)})`;
        starCtx.beginPath();
        starCtx.arc(sx, sy, st.size * 1.45, 0, TAU);
        starCtx.fill();
        starCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        starCtx.beginPath();
        starCtx.arc(sx, sy, st.size * 0.65, 0, TAU);
        starCtx.fill();
      } else if (st.glintArm > 0) {
        const arm = st.glintArm;
        starCtx.strokeStyle = `rgba(255,255,255,${(alpha * 0.45).toFixed(3)})`;
        starCtx.lineWidth = 0.65;
        starCtx.beginPath();
        starCtx.moveTo(sx - arm, sy);
        starCtx.lineTo(sx + arm, sy);
        starCtx.moveTo(sx, sy - arm);
        starCtx.lineTo(sx, sy + arm);
        starCtx.stroke();
        starCtx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 1.15).toFixed(3)})`;
        starCtx.beginPath();
        starCtx.arc(sx, sy, st.size * 0.65, 0, TAU);
        starCtx.fill();
      } else {
        starCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        starCtx.beginPath();
        starCtx.arc(sx, sy, st.size * 0.58, 0, TAU);
        starCtx.fill();
      }
    }

    if (staticMode) {
      for (const s of streakPool) s.active = false;
      return;
    }

    if (dt > 0) {
      nextStreakIn -= dt;
      if (nextStreakIn <= 0) {
        const freeSlot = streakPool.find((s) => !s.active);
        if (freeSlot) spawnStreak(freeSlot);
        nextStreakIn = STREAK_GAP_MIN + Math.random() * STREAK_GAP_SPAN;
      }
    }

    starCtx.lineCap = "round";
    for (let i = 0; i < streakPool.length; i++) {
      const s = streakPool[i];
      if (!s.active) continue;
      if (dt > 0) s.elapsed += dt;
      if (s.elapsed >= s.dur) {
        s.active = false;
        continue;
      }
      const p = s.elapsed / s.dur;
      const tHead = 1 - Math.pow(1 - p, 2.1);
      const env = Math.sin(Math.PI * p);
      const tailSpan = STREAK_TAIL_SPAN * Math.sin(Math.PI * Math.min(1, p * 1.12));
      const tTail = Math.max(0, tHead - tailSpan);

      if (tHead - tTail > 0.005) {
        quadPoint(s.x0, s.y0, s.cx, s.cy, s.x1, s.y1, tTail, ptA);
        for (let seg = 1; seg <= STREAK_SEGMENTS; seg++) {
          const u = seg / STREAK_SEGMENTS;
          const t = tTail + (tHead - tTail) * u;
          quadPoint(s.x0, s.y0, s.cx, s.cy, s.x1, s.y1, t, ptB);
          const segAlpha = s.peakAlpha * env * Math.pow(u, 1.85);
          if (segAlpha > 0.004) {
            starCtx.strokeStyle = `rgba(255,255,255,${segAlpha.toFixed(3)})`;
            starCtx.lineWidth = 0.35 + u * 0.9;
            starCtx.beginPath();
            starCtx.moveTo(ptA.x, ptA.y);
            starCtx.lineTo(ptB.x, ptB.y);
            starCtx.stroke();
          }
          ptA.x = ptB.x;
          ptA.y = ptB.y;
        }
      } else {
        quadPoint(s.x0, s.y0, s.cx, s.cy, s.x1, s.y1, tHead, ptB);
      }

      const headAlpha = Math.min(1, s.peakAlpha * 1.25 * env);
      starCtx.fillStyle = `rgba(255,255,255,${(headAlpha * 0.28).toFixed(3)})`;
      starCtx.beginPath();
      starCtx.arc(ptB.x, ptB.y, 2.8, 0, TAU);
      starCtx.fill();
      starCtx.fillStyle = `rgba(255,255,255,${headAlpha.toFixed(3)})`;
      starCtx.beginPath();
      starCtx.arc(ptB.x, ptB.y, 1.05, 0, TAU);
      starCtx.fill();
    }
  };

  const resolveActiveK = () => {
    if (lockedK !== null) return lockedK;
    if (hoveredK !== null) return hoveredK;
    const candidate = Math.round(phase);
    const curDist = Math.abs(phase - autoK);
    const candDist = Math.abs(phase - candidate);
    if (curDist > HALF_SLOTS - 0.5 || candDist < curDist - SPOTLIGHT_HYSTERESIS) {
      autoK = candidate;
    }
    return autoK;
  };

  const updateStrings = (dt, staticMode, activeSlot, corePx, corePy, nodePx, nodePy) => {
    const pmx = ptrStageX - rigW * 0.5 - corePx;
    const pmy = ptrStageY - orbitCy - corePy;
    const useCursor = ptrInside && !staticMode && finePointer.matches && rigW > MOBILE_BP;
    const glowStep = dt > 0 ? 1 - Math.exp(-SPOKE_GLOW_DAMP * dt) : 1;

    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      let targetBow = 0;
      let targetGlow = 0;

      for (let j = 0; j < slots.length; j++) {
        const slot = slots[j];
        if (slot.vis < 0.08) continue;
        const dTheta = slot.angle - sp.anchorAngle;
        const absD = Math.abs(dTheta);
        if (absD < MAGNET_WINDOW_RAD) {
          const norm = dTheta / MAGNET_WINDOW_RAD;
          targetBow += norm * (1 - Math.abs(norm)) * 4 * MAGNET_BOW_PX * slot.vis;
          const prox = clamp(1 - absD / (MAGNET_WINDOW_RAD * 0.78), 0, 1) * slot.vis;
          if (prox > targetGlow) targetGlow = prox;
        }
      }

      if (useCursor && sp.len > 1) {
        const vx = pmx;
        const vy = pmy - orbOffsetY;
        const ux = sp.x2 / sp.len;
        const uy = (sp.y2 - orbOffsetY) / sp.len;
        const proj = (vx * ux + vy * uy) / sp.len;
        if (proj > 0.2 && proj < 0.98) {
          const perp = vx * sp.nx + vy * sp.ny;
          const absPerp = Math.abs(perp);
          if (absPerp < CURSOR_STRING_RADIUS) {
            const w = 1 - absPerp / CURSOR_STRING_RADIUS;
            const sign = perp >= 0 ? -1 : 1;
            targetBow += sign * w * w * CURSOR_BOW_PX;
            targetGlow = Math.min(1, targetGlow + w * 0.42);
          }
        }
      }

      if (staticMode) {
        sp.bow = 0;
        sp.bowVel = 0;
        sp.glow = targetGlow * 0.45;
      } else if (dt > 0) {
        const acc = (targetBow - sp.bow) * SPOKE_SPRING_K - sp.bowVel * SPOKE_SPRING_DAMP;
        sp.bowVel += acc * dt;
        sp.bow += sp.bowVel * dt;
        sp.glow += (targetGlow - sp.glow) * glowStep;
      }

      const mx = sp.x2 * 0.5;
      const my = (orbOffsetY + sp.y2) * 0.5;
      const qx = mx + sp.nx * sp.bow;
      const qy = my + sp.ny * sp.bow;
      sp.path.setAttribute("d", `M 0 ${orbOffsetY.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${sp.x2.toFixed(1)} ${sp.y2.toFixed(1)}`);
      sp.path.style.strokeOpacity = (SPOKE_BASE_ALPHA + sp.glow * SPOKE_GLOW_ALPHA).toFixed(3);

      if (sp.anchor) {
        sp.anchor.style.opacity = (ANCHOR_BASE_ALPHA + sp.glow * ANCHOR_GLOW_ALPHA).toFixed(3);
        sp.anchor.setAttribute("r", (ANCHOR_BASE_R + sp.glow * ANCHOR_GLOW_R).toFixed(2));
      }
    }

    if (!conduitPath) return;

    const targetAng = activeSlot ? activeSlot.angle : 0;
    const targetVis = activeSlot ? activeSlot.vis : 0;

    if (!conduitInit || staticMode) {
      conduitAng = targetAng;
      conduitVis = targetVis;
      conduitFade = 1;
      conduitCrossfade = false;
      conduitInit = true;
    } else if (dt > 0) {
      if (!conduitCrossfade && Math.abs(targetAng - conduitAng) > CONDUIT_JUMP_RAD) {
        conduitCrossfade = true;
      }
      if (conduitCrossfade) {
        conduitFade = Math.max(0, conduitFade - dt * CONDUIT_FADE_OUT_RATE);
        if (conduitFade <= 0.04) {
          conduitAng = targetAng;
          pulseClock = 0;
          conduitCrossfade = false;
        }
      } else {
        conduitFade = Math.min(1, conduitFade + dt * CONDUIT_FADE_IN_RATE);
        conduitAng += (targetAng - conduitAng) * (1 - Math.exp(-CONDUIT_TRACK_DAMP * dt));
      }
      conduitVis += (targetVis - conduitVis) * (1 - Math.exp(-CONDUIT_TRACK_DAMP * dt));
    }

    const ex = Math.sin(conduitAng) * orbitR + (nodePx - corePx);
    const ey = -Math.cos(conduitAng) * orbitR + (nodePy - corePy);
    const dx = ex;
    const dy = ey - orbOffsetY;
    const cLen = Math.hypot(dx, dy) || 1;
    const cNx = -dy / cLen;
    const cNy = dx / cLen;
    const curve = -Math.sin(conduitAng) * CONDUIT_CURVE_PX;
    const cqx = ex * 0.5 + cNx * curve;
    const cqy = (orbOffsetY + ey) * 0.5 + cNy * curve;

    conduitPath.setAttribute("d", `M ${ex.toFixed(1)} ${ey.toFixed(1)} Q ${cqx.toFixed(1)} ${cqy.toFixed(1)} 0 ${orbOffsetY.toFixed(1)}`);
    const conduitStrength = conduitVis * conduitFade;
    conduitPath.style.strokeOpacity = (CONDUIT_ALPHA * conduitStrength).toFixed(3);

    if (!pulseTail || !pulseHead) return;
    if (staticMode || conduitStrength < 0.12) {
      pulseTail.style.strokeOpacity = "0";
      pulseHead.style.opacity = "0";
      return;
    }

    if (dt > 0) pulseClock = (pulseClock + dt) % PULSE_CYCLE_SEC;
    const activeDur = PULSE_CYCLE_SEC * PULSE_ACTIVE_SHARE;
    if (pulseClock >= activeDur) {
      pulseTail.style.strokeOpacity = "0";
      pulseHead.style.opacity = "0";
      return;
    }

    const p = pulseClock / activeDur;
    const uHead = p * p * (3 - 2 * p);
    const uTail = Math.max(0, uHead - PULSE_TAIL_SPAN * Math.sin(Math.PI * p));
    const env = Math.sin(Math.PI * p) * conduitStrength;

    let tailD = "";
    for (let s = 0; s <= PULSE_TAIL_STEPS; s++) {
      const t = uTail + ((uHead - uTail) * s) / PULSE_TAIL_STEPS;
      quadPoint(ex, ey, cqx, cqy, 0, orbOffsetY, t, ptA);
      tailD += (s === 0 ? "M " : " L ") + ptA.x.toFixed(1) + " " + ptA.y.toFixed(1);
    }
    pulseTail.setAttribute("d", tailD);
    pulseTail.style.strokeOpacity = (PULSE_TAIL_ALPHA * env).toFixed(3);

    pulseHead.setAttribute("cx", ptA.x.toFixed(1));
    pulseHead.setAttribute("cy", ptA.y.toFixed(1));
    pulseHead.style.opacity = (PULSE_HEAD_ALPHA * env).toFixed(3);
  };

  const paint = (dt) => {
    const staticMode = reducedMotion.matches;
    const isPausedByInput = hoveredK !== null || lockedK !== null;
    const targetSpeed = staticMode || isPausedByInput ? 0 : BASE_SPEED_SLOTS;

    if (dt > 0 && !staticMode) {
      speed += (targetSpeed - speed) * (1 - Math.exp(-SPEED_DAMP * dt));
      phase += speed * dt;
      outerArcDeg = (outerArcDeg + OUTER_ARC_DEG_PER_SEC * dt) % 360;
    }

    const allowParallax = !staticMode && finePointer.matches && rigW > MOBILE_BP;
    if (!allowParallax) {
      ptrX = 0;
      ptrY = 0;
    } else if (dt > 0) {
      const pStep = 1 - Math.exp(-PARALLAX_DAMP * dt);
      ptrX += (ptrGoalX - ptrX) * pStep;
      ptrY += (ptrGoalY - ptrY) * pStep;
    }

    const archPx = ptrX * PARALLAX_ARCH_X;
    const archPy = ptrY * PARALLAX_ARCH_Y;
    const corePx = ptrX * PARALLAX_CORE_X;
    const corePy = ptrY * PARALLAX_CORE_Y;
    const nodePx = ptrX * PARALLAX_NODE_X;
    const nodePy = ptrY * PARALLAX_NODE_Y;

    if (archLayer) archLayer.setAttribute("transform", `translate(${archPx.toFixed(2)} ${archPy.toFixed(2)})`);
    if (planeLayer) planeLayer.setAttribute("transform", `translate(${corePx.toFixed(2)} ${corePy.toFixed(2)})`);
    rig.style.setProperty("--px-core", `${corePx.toFixed(2)}px`);
    rig.style.setProperty("--py-core", `${corePy.toFixed(2)}px`);
    track.style.transform = `translate3d(${nodePx.toFixed(2)}px, ${nodePy.toFixed(2)}px, 0)`;

    const activeK = resolveActiveK();
    const visSpan = Math.max(0.05, hideVisRad - fullVisRad);
    let activeModelIdx = modIndex(activeK, MODELS.length);
    let activeSlot = null;

    for (let i = 0; i < SLOT_COUNT; i++) {
      const slot = slots[i];
      const k = Math.floor((phase + HALF_SLOTS - i) / SLOT_COUNT) * SLOT_COUNT + i;
      if (slot.k !== k) assignSlotModel(slot, k);

      const offset = phase - k;
      const angle = offset * SLOT_STEP_RAD;
      const absA = Math.abs(angle);

      let vis = 0;
      if (absA <= fullVisRad) {
        vis = 1;
      } else if (absA < hideVisRad) {
        const t = (hideVisRad - absA) / visSpan;
        vis = t * t * (3 - 2 * t);
      }

      const isActive = k === activeK && vis >= INTERACT_VIS_MIN;
      if (isActive) {
        activeModelIdx = slot.modelIndex;
        activeSlot = slot;
      }

      slot.angle = angle;
      slot.vis = vis;

      const focusCos = absA < hideVisRad ? Math.cos((absA / hideVisRad) * HALF_PI) : 0;
      const depthCurve = Math.pow(Math.max(0, focusCos), DEPTH_CURVE_EXP);
      const depthOpacity = DEPTH_MIN_OPACITY + (1 - DEPTH_MIN_OPACITY) * depthCurve;
      const finalOpacity = vis * (isActive ? 1 : depthOpacity);

      const x = Math.sin(angle) * orbitR;
      const y = -Math.cos(angle) * orbitR;
      const scale = BASE_NODE_SCALE + DEPTH_NODE_SCALE * depthCurve * vis + (isActive ? ACTIVE_NODE_BOOST : 0);

      slot.btn.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      slot.btn.style.opacity = finalOpacity.toFixed(3);
      const interactive = vis >= INTERACT_VIS_MIN;
      slot.btn.style.pointerEvents = interactive ? "auto" : "none";
      slot.btn.tabIndex = interactive ? 0 : -1;
      slot.btn.classList.toggle("is-active", isActive);
    }

    if (outerTail) {
      outerTail.style.strokeDashoffset = (-outerArcDeg).toFixed(2);
    }
    if (outerHead) {
      outerHead.style.strokeDashoffset = (-(outerArcDeg + OUTER_HEAD_OFFSET_DEG)).toFixed(2);
    }

    updateStrings(dt, staticMode, activeSlot, corePx, corePy, nodePx, nodePy);
    setBrandName(activeModelIdx);
    drawStars(dt);
  };

  const stopLoop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const tick = (now) => {
    if (destroyed || !visible || !intersecting || reducedMotion.matches) {
      raf = 0;
      return;
    }
    const dt = lastNow ? Math.min(MAX_DT, (now - lastNow) / 1000) : 1 / 60;
    lastNow = now;
    paint(dt);
    raf = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (raf || destroyed || !visible || !intersecting || reducedMotion.matches) return;
    lastNow = 0;
    raf = requestAnimationFrame(tick);
  };

  const clearHover = () => {
    clearTimeout(hoverTimer);
    hoverTimer = 0;
    hoveredK = null;
  };

  const lockSlot = (slot) => {
    if (slot.vis < INTERACT_VIS_MIN || slot.k === null) return;
    playTick();
    lockedK = slot.k;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => {
      lockedK = null;
      if (reducedMotion.matches) paint(0);
    }, LOCK_DWELL_MS);
    if (reducedMotion.matches) paint(0);
  };

  for (const slot of slots) {
    slot.btn.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType === "touch" || slot.vis < INTERACT_VIS_MIN) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          if (slot.vis >= INTERACT_VIS_MIN) {
            hoveredK = slot.k;
            if (reducedMotion.matches) paint(0);
          }
        }, HOVER_DWELL_MS);
      },
      { passive: true, signal }
    );

    slot.btn.addEventListener(
      "pointerleave",
      (e) => {
        if (e.pointerType === "touch") return;
        clearHover();
        if (reducedMotion.matches) paint(0);
      },
      { passive: true, signal }
    );

    slot.btn.addEventListener(
      "focus",
      () => {
        if (!slot.btn.matches(":focus-visible") || slot.vis < INTERACT_VIS_MIN) return;
        hoveredK = slot.k;
        if (reducedMotion.matches) paint(0);
      },
      { signal }
    );

    slot.btn.addEventListener(
      "blur",
      () => {
        clearHover();
        if (reducedMotion.matches) paint(0);
      },
      { signal }
    );

    slot.btn.addEventListener("click", () => lockSlot(slot), { signal });
  }

  const onPointerMove = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const rect = rig.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rx = e.clientX - rect.left;
    const ry = e.clientY - rect.top;
    ptrInside = rx >= 0 && rx <= rect.width && ry >= 0 && ry <= rect.height;
    ptrStageX = rx;
    ptrStageY = ry;
    ptrGoalX = clamp((rx / rect.width) * 2 - 1, -1, 1);
    ptrGoalY = clamp((ry / rect.height) * 2 - 1, -1, 1);
  };

  const onPointerLeave = () => {
    ptrInside = false;
    ptrGoalX = 0;
    ptrGoalY = 0;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true, signal });
  document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true, signal });
  window.addEventListener("blur", onPointerLeave, { passive: true, signal });

  const syncGeometry = () => {
    const w = rig.clientWidth;
    const h = rig.clientHeight;
    if (!w || !h) return;

    rigW = w;
    rigH = h;
    const nodeSize = parseFloat(getComputedStyle(rig).getPropertyValue("--node-size")) || 56;
    const cx = w * 0.5;
    const yTop = Math.max(nodeSize * 0.56 + 10, Math.round(h * APEX_Y_RATIO));
    const halfChord = Math.max(90, w * SIDE_CHORD_RATIO);
    const drop = Math.max(110, Math.min(h - yTop, halfChord * MAX_DROP_CHORD_RATIO));

    orbitR = (halfChord * halfChord + drop * drop) / (2 * drop);
    orbitCy = yTop + orbitR;
    const maxSafeX = Math.max(60, w * 0.5 - nodeSize * 0.58);
    const thetaEdge = Math.asin(Math.min(0.99, maxSafeX / orbitR));
    hideVisRad = Math.min(MAX_HIDE_VIS_RAD, thetaEdge + EDGE_VIS_PAD_RAD);
    fullVisRad = hideVisRad * FULL_VIS_SHARE;

    const footerH = footer ? footer.offsetHeight : 120;
    const apexBottom = yTop + nodeSize * 0.52;
    const openSpace = Math.max(120, h - footerH - apexBottom);
    orbCenterY = Math.round(apexBottom + openSpace * CLOUD_CENTER_RATIO);
    orbSize = Math.max(120, Math.min(openSpace * 0.86, w * 0.46));
    orbOffsetY = orbCenterY - orbitCy;
    footerTopY = h - footerH - STAR_FOOTER_FADE_MARGIN;
    footerSpan = Math.max(24, footerH);

    rig.style.setProperty("--orbit-cy", `${orbitCy.toFixed(2)}px`);
    rig.style.setProperty("--orbit-cloud-cy", `${orbCenterY}px`);
    rig.style.setProperty("--orbit-cloud-scale", (orbSize / CLOUD_LAYOUT_SIZE).toFixed(4));

    if (ringsSvg) {
      ringsSvg.setAttribute("viewBox", `${-cx} ${-orbitCy} ${w} ${h}`);
    }
    const innerR = orbitR * INNER_RING_RATIO;
    const echoR = orbitR * ECHO_RING_RATIO;
    if (innerRing) innerRing.setAttribute("r", innerR.toFixed(2));
    if (echoRing) echoRing.setAttribute("r", echoR.toFixed(2));
    for (const el of [outerRing, outerTail, outerHead]) {
      if (el) el.setAttribute("r", orbitR.toFixed(2));
    }

    if (ticksPath) {
      const limitDeg = Math.floor((hideVisRad / DEG_TO_RAD) / TICK_STEP_DEG) * TICK_STEP_DEG;
      let d = "";
      for (let deg = -limitDeg; deg <= limitDeg; deg += TICK_STEP_DEG) {
        const rad = deg * DEG_TO_RAD;
        const sinA = Math.sin(rad);
        const cosA = Math.cos(rad);
        const len = deg % TICK_MAJOR_DEG === 0 ? TICK_MAJOR_LEN : TICK_MINOR_LEN;
        const r0 = innerR - len;
        d += `M ${(sinA * r0).toFixed(1)} ${(-cosA * r0).toFixed(1)} L ${(sinA * innerR).toFixed(1)} ${(-cosA * innerR).toFixed(1)} `;
      }
      ticksPath.setAttribute("d", d);
    }

    if (spokeMask) {
      spokeMask.setAttribute("x", String(-cx));
      spokeMask.setAttribute("y", String(-orbitCy));
      spokeMask.setAttribute("width", String(w));
      spokeMask.setAttribute("height", String(h));
    }
    if (spokeMaskRect) {
      spokeMaskRect.setAttribute("x", String(-cx));
      spokeMaskRect.setAttribute("y", String(-orbitCy));
      spokeMaskRect.setAttribute("width", String(w));
      spokeMaskRect.setAttribute("height", String(h));
    }
    if (spokeFade) {
      spokeFade.setAttribute("cy", orbOffsetY.toFixed(2));
      spokeFade.setAttribute("r", Math.max(80, orbSize * 0.62).toFixed(2));
    }

    const r2Diff = orbitR * orbitR - orbOffsetY * orbOffsetY;
    for (let i = 0; i < spokes.length && i < SPOKE_ANGLES_RAD.length; i++) {
      const sp = spokes[i];
      const ang = SPOKE_ANGLES_RAD[i];
      const dx = Math.sin(ang);
      const dy = -Math.cos(ang);
      const b = orbOffsetY * dy;
      const t = -b + Math.sqrt(Math.max(0, b * b + r2Diff));
      const x2 = t * dx;
      const y2 = orbOffsetY + t * dy;
      const len = Math.hypot(x2, y2 - orbOffsetY) || 1;
      sp.x2 = x2;
      sp.y2 = y2;
      sp.len = len;
      sp.nx = -(y2 - orbOffsetY) / len;
      sp.ny = x2 / len;
      sp.anchorAngle = Math.atan2(x2, -y2);
      if (sp.anchor) {
        sp.anchor.setAttribute("cx", x2.toFixed(2));
        sp.anchor.setAttribute("cy", y2.toFixed(2));
      }
    }

    resizeStars(w, h);
    measureBrandWidths();
    paint(0);
  };

  const resizeObserver = new ResizeObserver(syncGeometry);
  resizeObserver.observe(rig);

  const intersectionObserver = new IntersectionObserver((entries) => {
    intersecting = entries[entries.length - 1].isIntersecting;
    if (intersecting) startLoop();
    else stopLoop();
  });
  intersectionObserver.observe(stage);

  document.addEventListener(
    "visibilitychange",
    () => {
      visible = !document.hidden;
      if (visible) startLoop();
      else stopLoop();
    },
    { signal }
  );

  reducedMotion.addEventListener(
    "change",
    () => {
      if (reducedMotion.matches) {
        stopLoop();
        paint(0);
      } else {
        startLoop();
      }
    },
    { signal }
  );

  syncGeometry();
  document.fonts?.ready.then(syncGeometry);
  startLoop();

  return () => {
    destroyed = true;
    stopLoop();
    clearHover();
    clearTimeout(lockTimer);
    controller.abort();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    if (audioCtx) audioCtx.close();
    fx?.destroy();
    if (starCanvas) starCanvas.width = 0;
  };
}
