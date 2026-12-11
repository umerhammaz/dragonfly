import { LOGO_BASE, MODELS } from "./models.js";
import { mountScreen2Cloud } from "./screen2-cloud.js";

const TAU = Math.PI * 2;
const SLOT_COUNT = 12;
const HALF_SLOTS = SLOT_COUNT / 2;
const SLOT_STEP_RAD = TAU / SLOT_COUNT;
const CLOUD_LAYOUT_SIZE = 640;
const APEX_Y_RATIO = 0.1;
const CLOUD_CENTER_RATIO = 0.52;
const SIDE_CHORD_RATIO = 0.535;
const MAX_DROP_CHORD_RATIO = 1.05;
const EDGE_VIS_PAD_RAD = 0.06;
const MAX_HIDE_VIS_RAD = (84 * Math.PI) / 180;
const FULL_VIS_SHARE = 0.68;
const SPOKE_ANGLES_DEG = [-105, -70, -35, 0, 35, 70, 105];
const SPOKE_ANGLES_RAD = SPOKE_ANGLES_DEG.map((deg) => (deg * Math.PI) / 180);

const BASE_SPEED_SLOTS = 0.23;
const OUTER_ARC_DEG_PER_SEC = 12;
const INNER_ARC_DEG_PER_SEC = 7;
const OUTER_HEAD_OFFSET_DEG = 14;
const GLINT_PAUSED_RATIO = 0.18;
const SPEED_DAMP = 7;
const BEAM_DAMP = 9;
const PARALLAX_DAMP = 4.5;
const MAX_DT = 0.05;

const ECHO_RING_RATIO = 1.075;
const ECHO_RING_Y_OFFSET = 10;
const INNER_RING_RATIO = 0.855;
const RING_GRAD_RADIUS_RATIO = 1.16;
const AMBIENT_SIZE_RATIO = 1.45;
const TICK_MINOR_LEN = 3;
const TICK_MAJOR_IN = 6;
const TICK_MAJOR_OUT = 1.5;
const TICK_MINOR_SUBDIV_WIDE = 6;
const TICK_MINOR_SUBDIV_NARROW = 4;
const TICK_NARROW_BREAKPOINT = 768;
const ZENITH_GAP = 6;
const ZENITH_NOTCH_LEN = 6;
const ZENITH_DOT_OFFSET = 16;

const DUST_SEED = 0x5c3e9a1f;
const DUST_MAX_COUNT = 84;
const DUST_MIN_COUNT = 38;
const DUST_REF_AREA = 1280 * 720;
const DUST_DPR_CAP = 1.5;
const DUST_GOLDEN_STEP = 0.61803398875;
const DUST_ORB_CLEAR_RATIO = 0.56;
const DUST_ORB_SOFT_RATIO = 0.38;
const DUST_ORB_MIN_ALPHA = 0.12;
const DUST_FOOTER_FADE_MARGIN = 22;
const DUST_EDGE_VIGNETTE_MIN = 0.45;
const DUST_STRATA = [
  { share: 0.5, sizeMin: 0.6, sizeSpan: 0.25, alphaMin: 0.035, alphaSpan: 0.055, drift: 0.0012, parallax: 2, breathAmp: 0.12, halo: false },
  { share: 0.85, sizeMin: 0.8, sizeSpan: 0.35, alphaMin: 0.065, alphaSpan: 0.075, drift: 0.0032, parallax: 5, breathAmp: 0.22, halo: false },
  { share: 1, sizeMin: 1.05, sizeSpan: 0.4, alphaMin: 0.11, alphaSpan: 0.085, drift: 0.0052, parallax: 6.5, breathAmp: 0.3, halo: true }
];

const TRANSIT_POOL_SIZE = 2;
const TRANSIT_INITIAL_DELAY_MIN = 1.6;
const TRANSIT_INITIAL_DELAY_SPAN = 2.4;
const TRANSIT_GAP_MIN = 4.2;
const TRANSIT_GAP_SPAN = 4.8;
const TRANSIT_DUR_MIN = 1.5;
const TRANSIT_DUR_SPAN = 1.0;
const TRANSIT_SPAN_MIN_RAD = (8 * Math.PI) / 180;
const TRANSIT_SPAN_EXTRA_RAD = (8 * Math.PI) / 180;
const TRANSIT_TAIL_SHARE = 0.44;
const TRANSIT_PEAK_ALPHA = 0.21;
const TRANSIT_PARALLAX = 5;

const PARALLAX_RECESS_PX = 5;
const PARALLAX_ORB_PX = 8;
const PARALLAX_PRIMARY_PX = 10;
const PARALLAX_TRACK_PX = 13;

const INTERACT_VIS_MIN = 0.15;
const BASE_NODE_SCALE = 0.76;
const DEPTH_NODE_SCALE = 0.22;
const ACTIVE_NODE_BOOST = 0.09;

const SPOTLIGHT_HYSTERESIS = 0.08;
const HOVER_DWELL_MS = 70;
const LOCK_DWELL_MS = 3200;
const WIDTH_BUFFER_PX = 2;

function modIndex(k, len) {
  return ((k % len) + len) % len;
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
  const recessedLayer = stage.querySelector(".orbit-layer--recessed");
  const primaryLayer = stage.querySelector(".orbit-layer--primary");
  const echoRing = stage.querySelector(".orbit-ring--echo");
  const innerRing = stage.querySelector(".orbit-ring--inner");
  const innerGlint = stage.querySelector(".orbit-glint--inner");
  const outerRing = stage.querySelector(".orbit-ring--outer");
  const outerTail = stage.querySelector(".orbit-glint--tail");
  const outerHead = stage.querySelector(".orbit-glint--head");
  const ringGrad = stage.querySelector("#orbit-ring-grad");
  const ticksGroup = stage.querySelector(".orbit-ticks");
  const ticksMinorPath = stage.querySelector(".orbit-ticks__minor");
  const ticksMajorPath = stage.querySelector(".orbit-ticks__major");
  const zenithNotch = stage.querySelector(".orbit-zenith__notch");
  const zenithDot = stage.querySelector(".orbit-zenith__dot");
  const spokeFade = stage.querySelector("#orbit-spoke-fade");
  const spokeMask = stage.querySelector("#orbit-spoke-mask");
  const spokeMaskRect = spokeMask ? spokeMask.querySelector("rect") : null;
  const spokeLines = Array.from(stage.querySelectorAll(".orbit-spokes line:not(.orbit-spoke--active)"));
  const activeSpoke = stage.querySelector(".orbit-spoke--active");
  const footer = stage.querySelector(".orbit-footer");
  const brandBox = stage.querySelector(".orbit-brand");
  const brandSlots = brandBox ? Array.from(brandBox.querySelectorAll(".orbit-brand__slot")) : [];
  if (!rig || !track || !brandBox || brandSlots.length < 2) return;

  const controller = new AbortController();
  const { signal } = controller;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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

  let orbitR = 650;
  let orbitCx = 680;
  let orbitCy = 780;
  let cloudCyPx = 350;
  let cloudSizePx = 240;
  let footerHPx = 120;
  let fullVisRad = (56 * Math.PI) / 180;
  let hideVisRad = (84 * Math.PI) / 180;
  let phase = 0;
  let speed = BASE_SPEED_SLOTS;
  let outerArcDeg = 0;
  let innerArcDeg = 0;
  let beamAngle = 0;
  let beamInitialized = false;
  let autoK = 0;
  let hoveredK = null;
  let lockedK = null;
  let hoverTimer = 0;
  let lockTimer = 0;
  let raf = 0;
  let lastNow = 0;
  let visible = !document.hidden;
  let intersecting = true;

  let targetPx = 0;
  let targetPy = 0;
  let smoothPx = 0;
  let smoothPy = 0;

  const dustRng = mulberry32(DUST_SEED);
  const dust = [];
  for (let i = 0; i < DUST_MAX_COUNT; i++) {
    const roll = dustRng();
    const stratum = DUST_STRATA.find((st) => roll <= st.share) || DUST_STRATA[0];
    // Low-discrepancy placement avoids a visible grid while keeping balanced coverage.
    const nx = ((i + 0.5) * DUST_GOLDEN_STEP + (dustRng() - 0.5) * 0.08 + 1) % 1;
    const ny = (i + 0.2 + dustRng() * 0.6) / DUST_MAX_COUNT;
    const hasHalo = stratum.halo && dustRng() < 0.35;
    dust.push({
      nx,
      ny,
      size: stratum.sizeMin + Math.pow(dustRng(), 1.8) * stratum.sizeSpan,
      baseAlpha: stratum.alphaMin + Math.pow(dustRng(), 1.4) * stratum.alphaSpan,
      drift: stratum.drift,
      parallax: stratum.parallax,
      breathAmp: stratum.breathAmp,
      breathSpeed: TAU / (5.5 + dustRng() * 4.5),
      phase: dustRng() * TAU,
      halo: hasHalo,
      polarR: 0,
      polarAng: 0,
      visAlpha: 0
    });
  }

  const transitPool = Array.from({ length: TRANSIT_POOL_SIZE }, () => ({
    active: false,
    r: 680,
    startAng: 0,
    span: 0.2,
    dir: 1,
    elapsed: 0,
    dur: 2
  }));
  let starCssW = 0;
  let starCssH = 0;
  let starDpr = 1;
  let starClock = 0;
  let activeDustCount = DUST_MAX_COUNT;
  let nextTransitIn = TRANSIT_INITIAL_DELAY_MIN + Math.random() * TRANSIT_INITIAL_DELAY_SPAN;

  const computeDustFade = (sx, sy, w, h, cloudCy, cloudSize, footerH) => {
    const orbCenterX = w * 0.5;
    const innerR = cloudSize * DUST_ORB_CLEAR_RATIO;
    const outerR = innerR + cloudSize * DUST_ORB_SOFT_RATIO;
    const spanR = Math.max(1, outerR - innerR);
    const dist = Math.hypot(sx - orbCenterX, sy - cloudCy);
    const tOrb = Math.max(0, Math.min(1, (dist - innerR) / spanR));
    const orbFade = DUST_ORB_MIN_ALPHA + (1 - DUST_ORB_MIN_ALPHA) * (tOrb * tOrb * (3 - 2 * tOrb));

    const footerTop = h - footerH - DUST_FOOTER_FADE_MARGIN;
    const footerSpan = Math.max(24, footerH);
    const footFade = sy <= footerTop ? 1 : Math.max(0.08, 1 - (sy - footerTop) / footerSpan);

    const dxN = (sx - orbCenterX) / Math.max(1, orbCenterX);
    const dyN = (sy - h * 0.45) / Math.max(1, h * 0.55);
    const edgeDist = Math.min(1, Math.hypot(dxN, dyN));
    const edgeFade = 1 - (1 - DUST_EDGE_VIGNETTE_MIN) * edgeDist * edgeDist;

    return orbFade * footFade * edgeFade;
  };

  const resizeStars = (w, h, cloudCy, cloudSize, footerH) => {
    if (!starCanvas || !starCtx || !w || !h) return;
    starDpr = Math.min(window.devicePixelRatio || 1, DUST_DPR_CAP);
    const cw = Math.max(1, Math.round(w * starDpr));
    const ch = Math.max(1, Math.round(h * starDpr));
    if (starCanvas.width !== cw || starCanvas.height !== ch) {
      starCanvas.width = cw;
      starCanvas.height = ch;
    }
    starCssW = w;
    starCssH = h;
    activeDustCount = Math.max(
      DUST_MIN_COUNT,
      Math.min(DUST_MAX_COUNT, Math.round(DUST_MAX_COUNT * Math.sqrt((w * h) / DUST_REF_AREA)))
    );

    for (let i = 0; i < dust.length; i++) {
      const pt = dust[i];
      const sx = pt.nx * w;
      const sy = pt.ny * h;
      const dx = sx - orbitCx;
      const dy = sy - orbitCy;
      pt.polarR = Math.hypot(dx, dy);
      pt.polarAng = Math.atan2(dx, -dy);
      pt.visAlpha = pt.baseAlpha * computeDustFade(sx, sy, w, h, cloudCy, cloudSize, footerH);
    }
  };

  const spawnTransit = (slot) => {
    if (starCssW < 180 || starCssH < 180) return;
    const useOuter = Math.random() < 0.62;
    const r = useOuter
      ? orbitR * (1.05 + Math.random() * 0.14)
      : orbitR * (0.68 + Math.random() * 0.14);
    const span = TRANSIT_SPAN_MIN_RAD + Math.random() * TRANSIT_SPAN_EXTRA_RAD;
    const maxAng = Math.max(0.25, hideVisRad * 0.88 - span * 0.5);
    const dir = Math.random() < 0.72 ? 1 : -1;
    const midAng = (Math.random() * 2 - 1) * maxAng;
    const midX = orbitCx + Math.sin(midAng) * r;
    const midY = orbitCy - Math.cos(midAng) * r;
    const clearOrb = Math.hypot(midX - starCssW * 0.5, midY - cloudCyPx) > cloudSizePx * 0.58;
    if (!clearOrb || midY < 14 || midY > starCssH - footerHPx - 24) return;

    slot.active = true;
    slot.r = r;
    slot.dir = dir;
    slot.span = span;
    slot.startAng = midAng - dir * span * 0.5;
    slot.elapsed = 0;
    slot.dur = TRANSIT_DUR_MIN + Math.random() * TRANSIT_DUR_SPAN;
  };

  const drawStars = (dt) => {
    if (!starCtx || !starCssW || !starCssH) return;
    starCtx.setTransform(starDpr, 0, 0, starDpr, 0, 0);
    starCtx.clearRect(0, 0, starCssW, starCssH);

    const staticMode = reducedMotion.matches;
    if (!staticMode && dt > 0) starClock += dt;

    for (let i = 0; i < activeDustCount; i++) {
      const pt = dust[i];
      const driftAng = staticMode ? 0 : starClock * pt.drift;
      const ang = pt.polarAng + driftAng;
      const x = orbitCx + Math.sin(ang) * pt.polarR + smoothPx * pt.parallax;
      const y = orbitCy - Math.cos(ang) * pt.polarR + smoothPy * pt.parallax;
      if (x < -4 || x > starCssW + 4 || y < -4 || y > starCssH + 4) continue;

      const breath = staticMode
        ? 1
        : 1 - pt.breathAmp * (0.5 - 0.5 * Math.sin(starClock * pt.breathSpeed + pt.phase));
      const alpha = pt.visAlpha * breath;
      if (alpha <= 0.008) continue;

      if (pt.halo) {
        starCtx.fillStyle = `rgba(255,255,255,${(alpha * 0.22).toFixed(3)})`;
        starCtx.beginPath();
        starCtx.arc(x, y, pt.size * 2.2, 0, TAU);
        starCtx.fill();
      }
      starCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      starCtx.beginPath();
      starCtx.arc(x, y, pt.size * 0.55, 0, TAU);
      starCtx.fill();
    }

    if (staticMode) {
      for (const tr of transitPool) tr.active = false;
      return;
    }

    if (dt > 0) {
      nextTransitIn -= dt;
      if (nextTransitIn <= 0) {
        const freeSlot = transitPool.find((tr) => !tr.active);
        if (freeSlot) spawnTransit(freeSlot);
        nextTransitIn = TRANSIT_GAP_MIN + Math.random() * TRANSIT_GAP_SPAN;
      }
    }

    const tcx = orbitCx + smoothPx * TRANSIT_PARALLAX;
    const tcy = orbitCy + smoothPy * TRANSIT_PARALLAX;

    for (let i = 0; i < transitPool.length; i++) {
      const tr = transitPool[i];
      if (!tr.active) continue;
      if (dt > 0) tr.elapsed += dt;
      if (tr.elapsed >= tr.dur) {
        tr.active = false;
        continue;
      }
      const p = tr.elapsed / tr.dur;
      const travel = p * p * (3 - 2 * p);
      const env = Math.sin(Math.PI * p);
      const headAng = tr.startAng + tr.dir * tr.span * travel;
      const tailSpan = tr.span * TRANSIT_TAIL_SHARE * Math.sin(Math.PI * Math.min(1, p * 1.08));
      const tailAng = headAng - tr.dir * tailSpan;

      const hx = tcx + Math.sin(headAng) * tr.r;
      const hy = tcy - Math.cos(headAng) * tr.r;

      if (tailSpan > 0.003) {
        const tx = tcx + Math.sin(tailAng) * tr.r;
        const ty = tcy - Math.cos(tailAng) * tr.r;
        const grad = starCtx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(1, `rgba(255,255,255,${(TRANSIT_PEAK_ALPHA * env).toFixed(3)})`);
        starCtx.strokeStyle = grad;
        starCtx.lineWidth = 1.1;
        starCtx.lineCap = "round";
        starCtx.beginPath();
        // Canvas arc angles are measured from +X; our orbit angles are measured from -Y (12 o'clock).
        starCtx.arc(tcx, tcy, tr.r, tailAng - Math.PI * 0.5, headAng - Math.PI * 0.5, tr.dir < 0);
        starCtx.stroke();
      }
      starCtx.fillStyle = `rgba(255,255,255,${(TRANSIT_PEAK_ALPHA * 1.2 * env).toFixed(3)})`;
      starCtx.beginPath();
      starCtx.arc(hx, hy, 1.15, 0, TAU);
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

  const paint = (dt) => {
    const isPausedByInput = hoveredK !== null || lockedK !== null;
    const targetSpeed = reducedMotion.matches || isPausedByInput ? 0 : BASE_SPEED_SLOTS;

    if (dt > 0 && !reducedMotion.matches) {
      speed += (targetSpeed - speed) * (1 - Math.exp(-SPEED_DAMP * dt));
      phase += speed * dt;
      const speedShare = BASE_SPEED_SLOTS > 0 ? speed / BASE_SPEED_SLOTS : 1;
      const glintRate = GLINT_PAUSED_RATIO + (1 - GLINT_PAUSED_RATIO) * speedShare;
      outerArcDeg = (outerArcDeg + OUTER_ARC_DEG_PER_SEC * glintRate * dt) % 360;
      innerArcDeg = (innerArcDeg - INNER_ARC_DEG_PER_SEC * glintRate * dt + 360) % 360;
      const pLerp = 1 - Math.exp(-PARALLAX_DAMP * dt);
      smoothPx += (targetPx - smoothPx) * pLerp;
      smoothPy += (targetPy - smoothPy) * pLerp;
    } else if (reducedMotion.matches) {
      smoothPx = 0;
      smoothPy = 0;
    }

    rig.classList.toggle("has-focus", isPausedByInput);

    const activeK = resolveActiveK();
    const visSpan = Math.max(0.05, hideVisRad - fullVisRad);
    const minCos = Math.cos(hideVisRad);
    const cosSpan = Math.max(0.05, 1 - minCos);
    let activeModelIdx = modIndex(activeK, MODELS.length);
    let targetBeamAng = 0;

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

      const depth = absA < hideVisRad ? Math.max(0, Math.min(1, (Math.cos(absA) - minCos) / cosSpan)) : 0;
      const isActive = k === activeK && vis >= INTERACT_VIS_MIN;
      if (isActive) {
        activeModelIdx = slot.modelIndex;
        targetBeamAng = angle;
      }

      slot.angle = angle;
      slot.vis = vis;

      const x = Math.sin(angle) * orbitR;
      const y = -Math.cos(angle) * orbitR;
      const scale = BASE_NODE_SCALE + DEPTH_NODE_SCALE * depth + (isActive ? ACTIVE_NODE_BOOST : 0);

      slot.btn.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      slot.btn.style.opacity = vis.toFixed(3);
      slot.btn.style.setProperty("--node-depth", depth.toFixed(3));
      const interactive = vis >= INTERACT_VIS_MIN;
      slot.btn.style.pointerEvents = interactive ? "auto" : "none";
      slot.btn.tabIndex = interactive ? 0 : -1;
      slot.btn.classList.toggle("is-active", isActive);
    }

    if (!beamInitialized || reducedMotion.matches || dt <= 0) {
      beamAngle = targetBeamAng;
      beamInitialized = true;
    } else {
      beamAngle += (targetBeamAng - beamAngle) * (1 - Math.exp(-BEAM_DAMP * dt));
    }

    if (activeSpoke) {
      activeSpoke.setAttribute("x2", (Math.sin(beamAngle) * orbitR).toFixed(2));
      activeSpoke.setAttribute("y2", (-Math.cos(beamAngle) * orbitR).toFixed(2));
    }
    if (ticksGroup) {
      const tickDeg = ((phase * (360 / SLOT_COUNT)) % 360 + 360) % 360;
      ticksGroup.setAttribute("transform", `rotate(${tickDeg.toFixed(3)})`);
    }
    if (outerTail) {
      outerTail.style.strokeDashoffset = (-outerArcDeg).toFixed(2);
    }
    if (outerHead) {
      outerHead.style.strokeDashoffset = (-(outerArcDeg + OUTER_HEAD_OFFSET_DEG)).toFixed(2);
    }
    if (innerGlint) {
      innerGlint.style.strokeDashoffset = (-innerArcDeg).toFixed(2);
    }

    rig.style.setProperty("--px-orb-x", `${(smoothPx * PARALLAX_ORB_PX).toFixed(2)}px`);
    rig.style.setProperty("--px-orb-y", `${(smoothPy * PARALLAX_ORB_PX).toFixed(2)}px`);
    rig.style.setProperty("--px-track-x", `${(smoothPx * PARALLAX_TRACK_PX).toFixed(2)}px`);
    rig.style.setProperty("--px-track-y", `${(smoothPy * PARALLAX_TRACK_PX).toFixed(2)}px`);
    if (recessedLayer) {
      recessedLayer.setAttribute(
        "transform",
        `translate(${(smoothPx * PARALLAX_RECESS_PX).toFixed(2)} ${(smoothPy * PARALLAX_RECESS_PX).toFixed(2)})`
      );
    }
    if (primaryLayer) {
      primaryLayer.setAttribute(
        "transform",
        `translate(${(smoothPx * PARALLAX_PRIMARY_PX).toFixed(2)} ${(smoothPy * PARALLAX_PRIMARY_PX).toFixed(2)})`
      );
    }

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

  const syncGeometry = () => {
    const w = rig.clientWidth;
    const h = rig.clientHeight;
    if (!w || !h) return;

    const nodeSize = parseFloat(getComputedStyle(rig).getPropertyValue("--node-size")) || 56;
    const cx = w * 0.5;
    const yTop = Math.max(nodeSize * 0.56 + 10, Math.round(h * APEX_Y_RATIO));
    const halfChord = Math.max(90, w * SIDE_CHORD_RATIO);
    const drop = Math.max(110, Math.min(h - yTop, halfChord * MAX_DROP_CHORD_RATIO));

    orbitR = (halfChord * halfChord + drop * drop) / (2 * drop);
    const cy = yTop + orbitR;
    const maxSafeX = Math.max(60, w * 0.5 - nodeSize * 0.58);
    const thetaEdge = Math.asin(Math.min(0.99, maxSafeX / orbitR));
    hideVisRad = Math.min(MAX_HIDE_VIS_RAD, thetaEdge + EDGE_VIS_PAD_RAD);
    fullVisRad = hideVisRad * FULL_VIS_SHARE;

    const footerH = footer ? footer.offsetHeight : 120;
    const apexBottom = yTop + nodeSize * 0.52;
    const openSpace = Math.max(120, h - footerH - apexBottom);
    const cloudCy = Math.round(apexBottom + openSpace * CLOUD_CENTER_RATIO);
    const cloudSize = Math.max(120, Math.min(openSpace * 0.86, w * 0.46));
    const orbOffsetY = cloudCy - cy;

    orbitCx = cx;
    orbitCy = cy;
    cloudCyPx = cloudCy;
    cloudSizePx = cloudSize;
    footerHPx = footerH;

    rig.style.setProperty("--orbit-cy", `${cy.toFixed(2)}px`);
    rig.style.setProperty("--orbit-cloud-cy", `${cloudCy}px`);
    rig.style.setProperty("--orbit-cloud-scale", (cloudSize / CLOUD_LAYOUT_SIZE).toFixed(4));
    rig.style.setProperty("--orbit-ambient-size", `${Math.round(cloudSize * AMBIENT_SIZE_RATIO)}px`);

    if (ringsSvg) {
      ringsSvg.setAttribute("viewBox", `${-cx} ${-cy} ${w} ${h}`);
    }
    if (ringGrad) {
      ringGrad.setAttribute("cy", (-orbitR).toFixed(2));
      ringGrad.setAttribute("r", (orbitR * RING_GRAD_RADIUS_RATIO).toFixed(2));
    }
    if (echoRing) {
      echoRing.setAttribute("cy", String(ECHO_RING_Y_OFFSET));
      echoRing.setAttribute("r", (orbitR * ECHO_RING_RATIO).toFixed(2));
    }
    const innerR = orbitR * INNER_RING_RATIO;
    for (const el of [innerRing, innerGlint]) {
      if (el) el.setAttribute("r", innerR.toFixed(2));
    }
    for (const el of [outerRing, outerTail, outerHead]) {
      if (el) el.setAttribute("r", orbitR.toFixed(2));
    }
    if (zenithNotch) {
      zenithNotch.setAttribute("y1", (-(orbitR + ZENITH_GAP + ZENITH_NOTCH_LEN)).toFixed(2));
      zenithNotch.setAttribute("y2", (-(orbitR + ZENITH_GAP)).toFixed(2));
    }
    if (zenithDot) {
      zenithDot.setAttribute("cy", (-(orbitR + ZENITH_DOT_OFFSET)).toFixed(2));
    }
    if (ticksMinorPath && ticksMajorPath) {
      const subdiv = w <= TICK_NARROW_BREAKPOINT ? TICK_MINOR_SUBDIV_NARROW : TICK_MINOR_SUBDIV_WIDE;
      const totalTicks = SLOT_COUNT * subdiv;
      const minorParts = [];
      const majorParts = [];
      for (let i = 0; i < totalTicks; i++) {
        const ang = (i * TAU) / totalTicks;
        const s = Math.sin(ang);
        const c = -Math.cos(ang);
        if (i % subdiv === 0) {
          const r0 = orbitR - TICK_MAJOR_IN;
          const r1 = orbitR + TICK_MAJOR_OUT;
          majorParts.push(`M${(s * r0).toFixed(1)} ${(c * r0).toFixed(1)}L${(s * r1).toFixed(1)} ${(c * r1).toFixed(1)}`);
        } else {
          const r0 = orbitR - TICK_MINOR_LEN;
          minorParts.push(`M${(s * r0).toFixed(1)} ${(c * r0).toFixed(1)}L${(s * orbitR).toFixed(1)} ${(c * orbitR).toFixed(1)}`);
        }
      }
      ticksMinorPath.setAttribute("d", minorParts.join(""));
      ticksMajorPath.setAttribute("d", majorParts.join(""));
    }
    if (spokeMask) {
      spokeMask.setAttribute("x", String(-cx));
      spokeMask.setAttribute("y", String(-cy));
      spokeMask.setAttribute("width", String(w));
      spokeMask.setAttribute("height", String(h));
    }
    if (spokeMaskRect) {
      spokeMaskRect.setAttribute("x", String(-cx));
      spokeMaskRect.setAttribute("y", String(-cy));
      spokeMaskRect.setAttribute("width", String(w));
      spokeMaskRect.setAttribute("height", String(h));
    }
    if (spokeFade) {
      spokeFade.setAttribute("cy", orbOffsetY.toFixed(2));
      spokeFade.setAttribute("r", Math.max(80, cloudSize * 0.62).toFixed(2));
    }
    if (activeSpoke) {
      activeSpoke.setAttribute("y1", orbOffsetY.toFixed(2));
    }
    const r2Diff = orbitR * orbitR - orbOffsetY * orbOffsetY;
    for (let i = 0; i < spokeLines.length && i < SPOKE_ANGLES_RAD.length; i++) {
      const ang = SPOKE_ANGLES_RAD[i];
      const dx = Math.sin(ang);
      const dy = -Math.cos(ang);
      const b = orbOffsetY * dy;
      const t = -b + Math.sqrt(Math.max(0, b * b + r2Diff));
      const line = spokeLines[i];
      line.setAttribute("y1", orbOffsetY.toFixed(2));
      line.setAttribute("x2", (t * dx).toFixed(2));
      line.setAttribute("y2", (orbOffsetY + t * dy).toFixed(2));
    }

    resizeStars(w, h, cloudCy, cloudSize, footerH);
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

  const resetParallax = () => {
    targetPx = 0;
    targetPy = 0;
  };

  stage.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || reducedMotion.matches) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetPx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      targetPy = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
    },
    { passive: true, signal }
  );
  stage.addEventListener("pointerleave", resetParallax, { passive: true, signal });
  window.addEventListener("blur", resetParallax, { passive: true, signal });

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