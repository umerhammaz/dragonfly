import { createAudioTick } from "./audio-tick.js";
import { MODELS, getModelEntry } from "./models.js";
import { mountScreen2Cloud } from "./screen2-cloud.js";
import { mountScreen3Bg } from "./screen3-bg.js";

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const DEG_TO_RAD = Math.PI / 180;
const MOBILE_BP = 768;
const DPR_CAP = 1.5;

const SLOT_COUNT = 24;
const HALF_SLOTS = SLOT_COUNT / 2;
const NODE_SPACING_RATIO = 2.5;
const CLOUD_LAYOUT_SIZE = 640;
const APEX_Y_RATIO = 0.1;
const CLOUD_CENTER_RATIO = 0.52;
const SIDE_CHORD_RATIO = 0.535;
const MAX_DROP_CHORD_RATIO = 1.05;
const EDGE_VIS_PAD_RAD = 0.06;
const MAX_HIDE_VIS_RAD = 84 * DEG_TO_RAD;
const FULL_VIS_SHARE = 0.68;

const ECHO_RING_RATIO = 1.085;
const ECHO_RING_ALPHA = 0.032;
const OUTER_RING_ALPHA = 0.1;
const GLINT_TAIL_SPAN_RAD = 48 * DEG_TO_RAD;
const GLINT_HEAD_SPAN_RAD = 18 * DEG_TO_RAD;
const GLINT_HEAD_OFFSET_RAD = 15 * DEG_TO_RAD;
const GLINT_TAIL_ALPHA = 0.24;
const GLINT_HEAD_ALPHA = 0.72;
const BOTTOM_FADE_START = 0.8;
const BOTTOM_FADE_MID_ALPHA = 0.62;
const KNOCKOUT_SCALE = 1.76;
const ATLAS_GUTTER_PX = 2;
const ATLAS_ROWS = 2;
const ATLAS_BITMAP_DEBOUNCE_MS = 60;
const BRAND_MEASURE_DEBOUNCE_MS = 100;

const SPOKE_ANGLES_DEG = [-105, -70, -35, 0, 35, 70, 105];
const SPOKE_ANGLES_RAD = SPOKE_ANGLES_DEG.map((deg) => deg * DEG_TO_RAD);
const SPOKE_BASE_ALPHA = 0.046;
const SPOKE_GLOW_ALPHA = 0.085;
const MAGNET_WINDOW_RAD = 0.25;
const MAGNET_BOW_PX = 10.5;
const CURSOR_STRING_RADIUS = 56;
const CURSOR_BOW_PX = 7.5;
const SPOKE_SPRING_K = 48;
const SPOKE_SPRING_DAMP = 12.5;
const SPOKE_GLOW_DAMP = 9;
const SPOKE_REST_EPS = 0.005;
const SPOKE_STRAIGHT_EPS = 0.1;
const SPOKE_IDLE_GLOW_EPS = 0.002;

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
const PULSE_HEAD_R = 1.7;

const BASE_SPEED_SLOTS = 0.32;
const OUTER_ARC_RAD_PER_SEC = 14 * DEG_TO_RAD;
const SPEED_DAMP = 7;
const MAX_DT = 0.05;
const VSYNC_SNAP_TOL = 0.002;
const VSYNC_MIN_PERIOD = 1 / 150;
const VSYNC_MAX_PERIOD = 1 / 45;
const BG_IDLE_INTERVAL = 1 / 12;
const BG_PULSAR_INTERVAL = 1 / 15;
const CLOUD_TICK_INTERVAL = 1 / 30;
const NODE_POS_EPS = 0.05;
const NODE_SCALE_EPS = 0.001;
const DOM_SYNC_STRIDE = 4;

const INTERACT_VIS_MIN = 0.15;
const MASK_VIS_GAIN = 3.5;
const BASE_NODE_SCALE = 0.78;
const DEPTH_NODE_SCALE = 0.22;
const ACTIVE_NODE_BOOST = 0.12;
const MAX_NODE_SCALE = BASE_NODE_SCALE + DEPTH_NODE_SCALE + ACTIVE_NODE_BOOST;
const ACTIVE_BLEND_DAMP = 10;
const DEPTH_MIN_OPACITY = 0.42;
const DEPTH_CURVE_EXP = 0.82;
const ICON_TRANSITION_SEC = 0.32;
const ICON_IDLE_ALPHA = 0.22;
const ICON_ACTIVE_ALPHA = 0.62;
const FALLBACK_IDLE_ALPHA = 0.28;
const FALLBACK_ACTIVE_ALPHA = 0.68;

const SPOTLIGHT_HYSTERESIS = 0.08;
const HOVER_DWELL_MS = 70;
const LOCK_DWELL_MS = 3200;
const AUDIO_COOLDOWN_MS = 45;
const WIDTH_BUFFER_PX = 2;
const ORB_FADE_INNER = 0.56;

const spriteAtlasCache = {
  px: 0,
  stride: 0,
  canvas: null,
  ctx: null,
  koCanvas: null,
  bitmap: null,
  dirty: false,
  pending: false,
  timer: 0,
  gen: 0
};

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

function quadPoint(ax, ay, cx, cy, bx, by, t, out) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const twoMtT = 2 * mt * t;
  const t2 = t * t;
  out.x = mt2 * ax + twoMtT * cx + t2 * bx;
  out.y = mt2 * ay + twoMtT * cy + t2 * by;
  return out;
}

function evalCssEase(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // Solve cubic-bezier(0.25, 0.1, 0.25, 1.0) via 4 Newton steps.
  let t = x;
  for (let i = 0; i < 4; i++) {
    const mt = 1 - t;
    const cx = 3 * mt * mt * t * 0.25 + 3 * mt * t * t * 0.25 + t * t * t - x;
    const dx = 3 * mt * mt * 0.25 + 6 * mt * t * 0 + 3 * t * t * 0.75;
    if (Math.abs(dx) < 1e-5) break;
    t = clamp(t - cx / dx, 0, 1);
  }
  const mt = 1 - t;
  return 3 * mt * mt * t * 0.1 + 3 * mt * t * t + t * t * t;
}

function paintKnockoutCell(px) {
  const c = spriteAtlasCache.koCanvas || document.createElement("canvas");
  if (c.width !== px || c.height !== px) {
    c.width = px;
    c.height = px;
  }
  const g = c.getContext("2d");
  if (!g) return;
  const half = px * 0.5;
  g.clearRect(0, 0, px, px);
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(0.58, "rgba(0,0,0,1)");
  grad.addColorStop(0.74, "rgba(0,0,0,0.92)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, px, px);
  spriteAtlasCache.koCanvas = c;
}

function paintModelCell(g, entry, col, row, px, stride, grayscale, brightness, modelName) {
  const ox = col * stride;
  const oy = row * stride;
  g.clearRect(ox, oy, px, px);

  if (entry.state === "loaded" && entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0) {
    const nw = entry.img.naturalWidth;
    const nh = entry.img.naturalHeight;
    const ratio = Math.min(px / nw, px / nh);
    const dw = nw * ratio;
    const dh = nh * ratio;
    const dx = (px - dw) * 0.5;
    const dy = (px - dh) * 0.5;
    if ("filter" in g) {
      g.save();
      g.beginPath();
      g.rect(ox, oy, px, px);
      g.clip();
      g.filter = `grayscale(${grayscale}) brightness(${brightness})`;
      g.drawImage(entry.img, ox + dx, oy + dy, dw, dh);
      g.restore();
    } else {
      const tmp = document.createElement("canvas");
      tmp.width = px;
      tmp.height = px;
      const tg = tmp.getContext("2d");
      if (!tg) return;
      tg.drawImage(entry.img, dx, dy, dw, dh);
      const id = tg.getImageData(0, 0, px, px);
      const d = id.data;
      const keep = 1 - grayscale;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const luma = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        d[i] = Math.min(255, (luma * grayscale + d[i] * keep) * brightness);
        d[i + 1] = Math.min(255, (luma * grayscale + d[i + 1] * keep) * brightness);
        d[i + 2] = Math.min(255, (luma * grayscale + d[i + 2] * keep) * brightness);
      }
      tg.putImageData(id, 0, 0);
      g.drawImage(tmp, ox, oy);
    }
    return;
  }

  if (entry.state === "error") {
    g.fillStyle = "#f5f5f5";
    g.font = `600 ${Math.round(px * 0.34)}px "Geist Mono", monospace`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(initialsOf(modelName), ox + px * 0.5, oy + px * 0.5);
  }
}

function flushAtlasBitmap(onReady) {
  spriteAtlasCache.timer = 0;
  if (!spriteAtlasCache.canvas || typeof createImageBitmap !== "function") return;
  if (spriteAtlasCache.dirty) {
    spriteAtlasCache.pending = true;
    return;
  }
  spriteAtlasCache.dirty = true;
  const gen = ++spriteAtlasCache.gen;
  createImageBitmap(spriteAtlasCache.canvas)
    .then((bmp) => {
      spriteAtlasCache.dirty = false;
      if (gen !== spriteAtlasCache.gen) {
        bmp.close?.();
      } else {
        spriteAtlasCache.bitmap?.close?.();
        spriteAtlasCache.bitmap = bmp;
        onReady?.();
      }
      if (spriteAtlasCache.pending) {
        spriteAtlasCache.pending = false;
        flushAtlasBitmap(onReady);
      }
    })
    .catch(() => {
      spriteAtlasCache.dirty = false;
      if (spriteAtlasCache.pending) {
        spriteAtlasCache.pending = false;
        flushAtlasBitmap(onReady);
      }
    });
}

function scheduleAtlasBitmap(onReady, immediate = false) {
  if (!spriteAtlasCache.canvas || typeof createImageBitmap !== "function") return;
  if (spriteAtlasCache.timer) {
    clearTimeout(spriteAtlasCache.timer);
    spriteAtlasCache.timer = 0;
  }
  if (immediate) {
    queueMicrotask(() => flushAtlasBitmap(onReady));
    return;
  }
  spriteAtlasCache.timer = setTimeout(() => flushAtlasBitmap(onReady), ATLAS_BITMAP_DEBOUNCE_MS);
}

function addTrimmedSpoke(ctx, x0, y0, qx, qy, x2, y2, straight, len, trimR) {
  if (straight) {
    const frac = len > 1 && trimR > 0 ? clamp(trimR / len, 0, 0.95) : 0;
    ctx.moveTo(x0 + (x2 - x0) * frac, y0 + (y2 - y0) * frac);
    ctx.lineTo(x2, y2);
    return;
  }
  const t0 = len > 1 && trimR > 0 ? clamp(trimR / len, 0, 0.85) : 0;
  if (t0 <= 0.001) {
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(qx, qy, x2, y2);
    return;
  }
  const mt = 1 - t0;
  const sx = mt * mt * x0 + 2 * mt * t0 * qx + t0 * t0 * x2;
  const sy = mt * mt * y0 + 2 * mt * t0 * qy + t0 * t0 * y2;
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mt * qx + t0 * x2, mt * qy + t0 * y2, x2, y2);
}

function createSlot(index) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "orbit-node";
  btn.dataset.cursor = "pointer";
  btn.dataset.slot = String(index);
  btn.style.visibility = "hidden";
  btn.style.pointerEvents = "none";
  btn.tabIndex = -1;

  return {
    index,
    btn,
    k: null,
    modelIndex: -1,
    angle: 0,
    vis: 0,
    x: 0,
    y: 0,
    scale: BASE_NODE_SCALE,
    opacity: 0,
    lastX: NaN,
    lastY: NaN,
    lastScale: NaN,
    activeBlend: 0,
    litTarget: 0,
    litFrom: 0,
    litElapsed: ICON_TRANSITION_SEC,
    litValue: 0,
    hovered: false,
    focused: false,
    wasVisible: false,
    wasInteractive: false,
    wasActive: false
  };
}

export function mount(stage) {
  const rig = stage.querySelector(".orbit-rig");
  const cloudHost = stage.querySelector(".orbit-cloud-host");
  const track = stage.querySelector(".orbit-track");
  const ringsCanvas = stage.querySelector(".orbit-rings");
  const ringsCtx = ringsCanvas ? ringsCanvas.getContext("2d") : null;
  const footer = stage.querySelector(".orbit-footer");
  const brandBox = stage.querySelector(".orbit-brand");
  const brandLine = brandBox ? brandBox.closest(".orbit-line") : null;
  const brandFlanks = brandLine ? Array.from(brandLine.querySelectorAll(":scope > .orbit-muted")) : [];
  const brandSlots = brandBox ? Array.from(brandBox.querySelectorAll(".orbit-brand__slot")) : [];
  if (!rig || !track || !brandBox || brandSlots.length < 2) return;

  const controller = new AbortController();
  const { signal } = controller;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const frame = stage.closest(".app-frame");
  let bgHost = null;
  let bg = null;
  if (frame) {
    bgHost = document.createElement("div");
    bgHost.className = "screen3-bg";
    bgHost.setAttribute("aria-hidden", "true");
    frame.insertBefore(bgHost, frame.firstChild);
    bg = mountScreen3Bg(bgHost);
    requestAnimationFrame(() => {
      if (!destroyed && bgHost) bgHost.classList.add("is-ready");
    });
  }

  const fx = cloudHost
    ? mountScreen2Cloud(cloudHost, { externalTick: true, baseSize: CLOUD_LAYOUT_SIZE })
    : null;

  let destroyed = false;
  const modelEntries = new Array(MODELS.length);
  const onAtlasReady = () => {
    if (!destroyed && reducedMotion.matches) paint(0);
  };

  const rebakeSingleModel = (modelIdx) => {
    if (destroyed || !spriteAtlasCache.ctx || !spriteAtlasCache.px) return;
    const entry = modelEntries[modelIdx];
    const name = MODELS[modelIdx].name;
    const px = spriteAtlasCache.px;
    const stride = spriteAtlasCache.stride;
    paintModelCell(spriteAtlasCache.ctx, entry, modelIdx, 0, px, stride, 0.75, 0.78, name);
    paintModelCell(spriteAtlasCache.ctx, entry, modelIdx, 1, px, stride, 0.15, 0.98, name);
    const allSettled = modelEntries.every((item) => item.state !== "loading");
    scheduleAtlasBitmap(onAtlasReady, allSettled);
    if (reducedMotion.matches) paint(0);
  };

  for (let i = 0; i < MODELS.length; i++) {
    const idx = i;
    modelEntries[i] = getModelEntry(MODELS[i], () => rebakeSingleModel(idx));
  }

  const ensureIconSprites = (px) => {
    const targetPx = Math.max(24, px);
    if (spriteAtlasCache.px === targetPx && spriteAtlasCache.canvas) return;
    const stride = targetPx + ATLAS_GUTTER_PX;
    const c = spriteAtlasCache.canvas || document.createElement("canvas");
    c.width = MODELS.length * stride;
    c.height = ATLAS_ROWS * stride;
    const g = c.getContext("2d");
    if (!g) return;
    spriteAtlasCache.px = targetPx;
    spriteAtlasCache.stride = stride;
    spriteAtlasCache.canvas = c;
    spriteAtlasCache.ctx = g;
    spriteAtlasCache.bitmap?.close?.();
    spriteAtlasCache.bitmap = null;
    for (let i = 0; i < MODELS.length; i++) {
      const name = MODELS[i].name;
      paintModelCell(g, modelEntries[i], i, 0, targetPx, stride, 0.75, 0.78, name);
      paintModelCell(g, modelEntries[i], i, 1, targetPx, stride, 0.15, 0.98, name);
    }
    paintKnockoutCell(targetPx);
    const allSettled = modelEntries.every((item) => item.state !== "loading");
    scheduleAtlasBitmap(onAtlasReady, allSettled);
  };

  const playTick = createAudioTick({
    startHz: 740,
    endHz: 310,
    duration: 0.045,
    volume: 0.035,
    cooldownMs: AUDIO_COOLDOWN_MS
  });

  let widths = [];
  let maxBrandWidth = 0;
  let lastBrandFontSize = "";
  let lastBrandPx = 0;
  let brandMeasureTimer = 0;
  let useGpuGlide = false;
  let frontSlot = 0;
  let shownModelIndex = 0;

  for (const slotEl of brandSlots) {
    slotEl.addEventListener(
      "animationend",
      () => {
        slotEl.classList.remove("is-exit-up", "is-enter-up");
      },
      { signal }
    );
  }

  const applyBrandWidth = (modelIdx) => {
    const targetW = widths[modelIdx];
    if (!(targetW > 0)) return;
    if (useGpuGlide && maxBrandWidth > 0 && brandFlanks.length >= 2) {
      const delta = Math.max(0, maxBrandWidth - targetW);
      const half = delta * 0.5;
      brandBox.style.width = `${maxBrandWidth}px`;
      brandBox.style.transform = `translate3d(${half.toFixed(2)}px, 0, 0)`;
      brandBox.style.clipPath = `inset(0 ${delta}px 0 0)`;
      brandFlanks[0].style.transform = `translate3d(${half.toFixed(2)}px, 0, 0)`;
      brandFlanks[1].style.transform = `translate3d(${(-half).toFixed(2)}px, 0, 0)`;
      return;
    }
    brandBox.style.transform = "";
    brandBox.style.clipPath = "";
    if (brandFlanks.length >= 2) {
      brandFlanks[0].style.transform = "";
      brandFlanks[1].style.transform = "";
    }
    brandBox.style.width = `${targetW}px`;
  };

  const measureBrandWidths = (forceExact = false) => {
    if (destroyed) return;
    const nextGpuGlide = rigW > MOBILE_BP && brandFlanks.length >= 2;
    const glideChanged = nextGpuGlide !== useGpuGlide;
    useGpuGlide = nextGpuGlide;
    brandBox.classList.toggle("is-gpu-glide", useGpuGlide);
    brandLine?.classList.toggle("is-gpu-glide", useGpuGlide);

    const fontSize = getComputedStyle(brandBox).fontSize;
    const nextPx = parseFloat(fontSize) || 0;
    if (forceExact || widths.length !== MODELS.length || fontSize !== lastBrandFontSize) {
      if (!forceExact && widths.length === MODELS.length && lastBrandPx > 0 && nextPx > 0) {
        const ratio = nextPx / lastBrandPx;
        maxBrandWidth = 0;
        for (let i = 0; i < widths.length; i++) {
          widths[i] = Math.ceil(widths[i] * ratio);
          if (widths[i] > maxBrandWidth) maxBrandWidth = widths[i];
        }
        lastBrandFontSize = fontSize;
        lastBrandPx = nextPx;
        clearTimeout(brandMeasureTimer);
        brandMeasureTimer = setTimeout(() => {
          brandMeasureTimer = 0;
          measureBrandWidths(true);
        }, BRAND_MEASURE_DEBOUNCE_MS);
      } else {
        clearTimeout(brandMeasureTimer);
        brandMeasureTimer = 0;
        lastBrandFontSize = fontSize;
        lastBrandPx = nextPx;
        const frag = document.createDocumentFragment();
        const probes = new Array(MODELS.length);
        for (let i = 0; i < MODELS.length; i++) {
          const probe = document.createElement("span");
          probe.className = "orbit-brand__slot";
          probe.style.position = "absolute";
          probe.style.visibility = "hidden";
          probe.style.pointerEvents = "none";
          probe.textContent = MODELS[i].name;
          probes[i] = probe;
          frag.append(probe);
        }
        brandBox.append(frag);
        maxBrandWidth = 0;
        widths = new Array(MODELS.length);
        for (let i = 0; i < MODELS.length; i++) {
          const w = Math.ceil(probes[i].getBoundingClientRect().width) + WIDTH_BUFFER_PX;
          widths[i] = w;
          if (w > maxBrandWidth) maxBrandWidth = w;
        }
        for (let i = 0; i < probes.length; i++) probes[i].remove();
      }
    } else if (!glideChanged) {
      return;
    }

    applyBrandWidth(shownModelIndex);
    if (!brandBox.classList.contains("is-ready")) {
      requestAnimationFrame(() => {
        if (!destroyed) {
          brandBox.classList.add("is-ready");
          brandLine?.classList.add("is-ready");
        }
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

    const needsRestart = incoming.classList.contains("is-exit-up") || incoming.classList.contains("is-enter-up");
    outgoing.classList.remove("is-current", "is-enter-up", "is-exit-up");
    incoming.classList.remove("is-current", "is-exit-up", "is-enter-up");
    incoming.textContent = name;

    outgoing.classList.add("is-exit-up");
    outgoing.setAttribute("aria-hidden", "true");
    incoming.classList.add("is-current");
    incoming.removeAttribute("aria-hidden");
    frontSlot = nextIdx;

    if (needsRestart) {
      requestAnimationFrame(() => {
        if (!destroyed && incoming.classList.contains("is-current")) {
          incoming.classList.add("is-enter-up");
        }
      });
    } else {
      incoming.classList.add("is-enter-up");
    }
  };

  const slots = [];
  const visibleSlots = [];
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < SLOT_COUNT; i++) {
    const slot = createSlot(i);
    slots.push(slot);
    fragment.append(slot.btn);
  }
  // Single desktop hit-proxy avoids promoting all orbiting ARIA buttons into GPU layers.
  const hitProxy = document.createElement("button");
  hitProxy.type = "button";
  hitProxy.className = "orbit-node";
  hitProxy.dataset.cursor = "pointer";
  hitProxy.setAttribute("aria-hidden", "true");
  hitProxy.tabIndex = -1;
  hitProxy.style.visibility = "hidden";
  hitProxy.style.pointerEvents = "none";
  fragment.append(hitProxy);
  track.append(fragment);

  let proxySlot = null;
  let proxyLastX = NaN;
  let proxyLastY = NaN;
  let proxyLastScale = NaN;

  const assignSlotModel = (slot, k) => {
    slot.k = k;
    const modelIdx = modIndex(k, MODELS.length);
    if (slot.modelIndex === modelIdx) return;
    slot.modelIndex = modelIdx;
    slot.btn.setAttribute("aria-label", `Highlight ${MODELS[modelIdx].name}`);
  };

  const spokes = SPOKE_ANGLES_RAD.map((ang) => ({
    x2: 0,
    y2: 0,
    len: 1,
    nx: 1,
    ny: 0,
    anchorAngle: ang,
    bow: 0,
    bowVel: 0,
    glow: 0,
    qx: 0,
    qy: 0
  }));

  const pulsePt = { x: 0, y: 0 };

  let rigLeft = 0;
  let rigTop = 0;
  let rigW = 0;
  let rigH = 0;
  let ringsDpr = 1;
  let cachedNodeSize = 56;
  let orbitR = 650;
  let orbitCy = 780;
  let orbOffsetY = -430;
  let orbMaskR = 240;
  let spokeOrbGrad = null;
  let bottomFadeGrad = null;
  let outerRingPath = null;
  let echoRingPath = null;
  let outerVisRad = Math.PI;
  let echoVisRad = Math.PI;
  let ringsClearTop = 0;
  let bottomFadeHalfW = 0;
  let fullVisRad = 56 * DEG_TO_RAD;
  let hideVisRad = 84 * DEG_TO_RAD;
  let slotStepRad = TAU / SLOT_COUNT;

  let phase = 0;
  let speed = BASE_SPEED_SLOTS;
  let outerArcRad = 0;
  let autoK = 0;
  let hoveredK = null;
  let lockedK = null;
  let hoverTimer = 0;
  let lockTimer = 0;

  let ptrClientX = 0;
  let ptrClientY = 0;
  let ptrDirty = false;
  let ptrStageX = 0;
  let ptrStageY = 0;
  let ptrInside = false;

  let conduitInit = false;
  let conduitAng = 0;
  let conduitVis = 0;
  let conduitFade = 1;
  let conduitCrossfade = false;
  let conduitEx = 0;
  let conduitEy = 0;
  let conduitQx = 0;
  let conduitQy = 0;
  let conduitLen = 1;
  let conduitStrength = 0;
  let pulseClock = 0;

  let raf = 0;
  let lastNow = 0;
  let vsyncPeriod = 1 / 60;
  let frameParity = 0;
  let domSyncCounter = 0;
  let bgAccum = 0;
  let cloudAccum = 0;
  let geomRaf = 0;
  let hasSyncedGeometry = false;
  let visible = !document.hidden;
  let intersecting = true;

  const refreshRigRect = () => {
    const rect = rig.getBoundingClientRect();
    rigLeft = rect.left;
    rigTop = rect.top;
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

  const updateStrings = (dt, staticMode, activeSlot) => {
    const pmx = ptrStageX - rigW * 0.5;
    const pmy = ptrStageY - orbitCy;
    const useCursor = ptrInside && !staticMode && finePointer.matches && rigW > MOBILE_BP;
    const glowStep = dt > 0 ? 1 - Math.exp(-SPOKE_GLOW_DAMP * dt) : 1;
    const magnetWindow = Math.min(MAGNET_WINDOW_RAD, slotStepRad * 0.65);

    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      let targetBow = 0;
      let targetGlow = 0;

      for (let j = 0; j < visibleSlots.length; j++) {
        const slot = visibleSlots[j];
        if (slot.vis < 0.08) continue;
        const dTheta = slot.angle - sp.anchorAngle;
        const absD = Math.abs(dTheta);
        if (absD < magnetWindow) {
          const norm = dTheta / magnetWindow;
          targetBow += norm * (1 - Math.abs(norm)) * 4 * MAGNET_BOW_PX * slot.vis;
          const prox = clamp(1 - absD / (magnetWindow * 0.78), 0, 1) * slot.vis;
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
        if (Math.abs(targetBow - sp.bow) < SPOKE_REST_EPS && Math.abs(sp.bowVel) < SPOKE_REST_EPS) {
          sp.bow = targetBow;
          sp.bowVel = 0;
        } else {
          const acc = (targetBow - sp.bow) * SPOKE_SPRING_K - sp.bowVel * SPOKE_SPRING_DAMP;
          sp.bowVel += acc * dt;
          sp.bow += sp.bowVel * dt;
        }
        sp.glow += (targetGlow - sp.glow) * glowStep;
        if (sp.glow < 0.0005 && targetGlow === 0) sp.glow = 0;
      }

      sp.qx = sp.x2 * 0.5 + sp.nx * sp.bow;
      sp.qy = (orbOffsetY + sp.y2) * 0.5 + sp.ny * sp.bow;
    }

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

    conduitEx = Math.sin(conduitAng) * orbitR;
    conduitEy = -Math.cos(conduitAng) * orbitR;
    const dx = conduitEx;
    const dy = conduitEy - orbOffsetY;
    const cLen = Math.hypot(dx, dy) || 1;
    conduitLen = cLen;
    const cNx = -dy / cLen;
    const cNy = dx / cLen;
    const curve = -Math.sin(conduitAng) * CONDUIT_CURVE_PX;
    conduitQx = conduitEx * 0.5 + cNx * curve;
    conduitQy = (orbOffsetY + conduitEy) * 0.5 + cNy * curve;
    conduitStrength = conduitVis * conduitFade;

    if (!staticMode && dt > 0 && conduitStrength >= 0.12) {
      pulseClock = (pulseClock + dt) % PULSE_CYCLE_SEC;
    }
  };

  const strokeVisibleGlint = (startRad, spanRad, lineWidth, alpha) => {
    const relStart = ((startRad + HALF_PI + Math.PI) % TAU + TAU) % TAU - Math.PI;
    const visMin = -outerVisRad;
    const visMax = outerVisRad;
    const segStart = relStart;
    const segEnd = relStart + spanRad;
    let drawMin = Math.max(segStart, visMin);
    let drawMax = Math.min(segEnd, visMax);
    if (drawMax <= drawMin && segEnd > Math.PI) {
      drawMin = Math.max(segStart - TAU, visMin);
      drawMax = Math.min(segEnd - TAU, visMax);
    }
    if (drawMax <= drawMin) return;
    ringsCtx.lineWidth = lineWidth;
    ringsCtx.globalAlpha = alpha;
    ringsCtx.beginPath();
    ringsCtx.arc(0, 0, orbitR, drawMin - HALF_PI, drawMax - HALF_PI);
    ringsCtx.stroke();
  };

  const drawRings = (staticMode) => {
    if (!ringsCtx || !rigW || !rigH) return;
    const cx = rigW * 0.5;
    const trimR = Math.max(0, orbMaskR * ORB_FADE_INNER - 2);
    ringsCtx.globalCompositeOperation = "source-over";
    ringsCtx.globalAlpha = 1;
    ringsCtx.setTransform(ringsDpr, 0, 0, ringsDpr, 0, 0);
    ringsCtx.clearRect(0, ringsClearTop, rigW, rigH - ringsClearTop);
    ringsCtx.setTransform(ringsDpr, 0, 0, ringsDpr, cx * ringsDpr, orbitCy * ringsDpr);

    // 1. Spokes, conduit & pulse trimmed past invisible orb core and masked via radial strokeStyle.
    ringsCtx.lineWidth = 1;
    ringsCtx.lineCap = "butt";
    ringsCtx.strokeStyle = spokeOrbGrad || "#ffffff";
    let hasIdleSpokes = false;
    ringsCtx.beginPath();
    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      if (sp.glow >= SPOKE_IDLE_GLOW_EPS) continue;
      hasIdleSpokes = true;
      addTrimmedSpoke(
        ringsCtx,
        0,
        orbOffsetY,
        sp.qx,
        sp.qy,
        sp.x2,
        sp.y2,
        Math.abs(sp.bow) < SPOKE_STRAIGHT_EPS,
        sp.len,
        trimR
      );
    }
    if (hasIdleSpokes) {
      ringsCtx.globalAlpha = SPOKE_BASE_ALPHA;
      ringsCtx.stroke();
    }
    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      if (sp.glow < SPOKE_IDLE_GLOW_EPS) continue;
      ringsCtx.globalAlpha = SPOKE_BASE_ALPHA + sp.glow * SPOKE_GLOW_ALPHA;
      ringsCtx.beginPath();
      addTrimmedSpoke(
        ringsCtx,
        0,
        orbOffsetY,
        sp.qx,
        sp.qy,
        sp.x2,
        sp.y2,
        Math.abs(sp.bow) < SPOKE_STRAIGHT_EPS,
        sp.len,
        trimR
      );
      ringsCtx.stroke();
    }

    if (conduitStrength > 0.01) {
      ringsCtx.lineWidth = 1.1;
      ringsCtx.lineCap = "round";
      ringsCtx.globalAlpha = CONDUIT_ALPHA * conduitStrength;
      ringsCtx.beginPath();
      addTrimmedSpoke(ringsCtx, 0, orbOffsetY, conduitQx, conduitQy, conduitEx, conduitEy, false, conduitLen, trimR);
      ringsCtx.stroke();

      const activeDur = PULSE_CYCLE_SEC * PULSE_ACTIVE_SHARE;
      if (!staticMode && conduitStrength >= 0.12 && pulseClock < activeDur) {
        const p = pulseClock / activeDur;
        const uHead = p * p * (3 - 2 * p);
        const uTail = Math.max(0, uHead - PULSE_TAIL_SPAN * Math.sin(Math.PI * p));
        const env = Math.sin(Math.PI * p) * conduitStrength;

        ringsCtx.lineWidth = 1.45;
        ringsCtx.globalAlpha = PULSE_TAIL_ALPHA * env;
        ringsCtx.beginPath();
        for (let s = 0; s <= PULSE_TAIL_STEPS; s++) {
          const t = uTail + ((uHead - uTail) * s) / PULSE_TAIL_STEPS;
          quadPoint(conduitEx, conduitEy, conduitQx, conduitQy, 0, orbOffsetY, t, pulsePt);
          if (s === 0) ringsCtx.moveTo(pulsePt.x, pulsePt.y);
          else ringsCtx.lineTo(pulsePt.x, pulsePt.y);
        }
        ringsCtx.stroke();

        const headDist = Math.hypot(pulsePt.x, pulsePt.y - orbOffsetY);
        const headOrbAtt = clamp((headDist - orbMaskR * ORB_FADE_INNER) / (orbMaskR * (1 - ORB_FADE_INNER)), 0, 1);
        if (headOrbAtt > 0.01) {
          ringsCtx.fillStyle = "#ffffff";
          ringsCtx.globalAlpha = PULSE_HEAD_ALPHA * env * headOrbAtt;
          ringsCtx.beginPath();
          ringsCtx.arc(pulsePt.x, pulsePt.y, PULSE_HEAD_R, 0, TAU);
          ringsCtx.fill();
        }
      }
    }

    ringsCtx.strokeStyle = "#ffffff";
    if (rigW > MOBILE_BP && echoRingPath) {
      ringsCtx.lineWidth = 1;
      ringsCtx.globalAlpha = ECHO_RING_ALPHA;
      ringsCtx.stroke(echoRingPath);
    }

    if (outerRingPath) {
      ringsCtx.lineWidth = 1;
      ringsCtx.globalAlpha = OUTER_RING_ALPHA;
      ringsCtx.stroke(outerRingPath);
    }

    ringsCtx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const base = outerArcRad + k * Math.PI;
      strokeVisibleGlint(base, GLINT_TAIL_SPAN_RAD, 1.5, GLINT_TAIL_ALPHA);
      strokeVisibleGlint(base + GLINT_HEAD_OFFSET_RAD, GLINT_HEAD_SPAN_RAD, 1.75, GLINT_HEAD_ALPHA);
    }

    const atlasSrc = spriteAtlasCache.bitmap || spriteAtlasCache.canvas;
    const cellPx = spriteAtlasCache.px;
    const stride = spriteAtlasCache.stride;

    // 2. Single destination-out batch: standalone radial knockout + narrow bottom-corner fades.
    ringsCtx.globalCompositeOperation = "destination-out";
    const koSrc = spriteAtlasCache.koCanvas;
    if (koSrc && cellPx > 0) {
      let lastKoAlpha = -1;
      for (let i = 0; i < visibleSlots.length; i++) {
        const slot = visibleSlots[i];
        const d = cachedNodeSize * KNOCKOUT_SCALE * slot.scale;
        const a = clamp(slot.vis * MASK_VIS_GAIN, 0, 1);
        if (a !== lastKoAlpha) {
          lastKoAlpha = a;
          ringsCtx.globalAlpha = a;
        }
        ringsCtx.drawImage(koSrc, slot.x - d * 0.5, slot.y - d * 0.5, d, d);
      }
    }
    ringsCtx.globalAlpha = 1;

    if (bottomFadeGrad) {
      const fadeTop = rigH * BOTTOM_FADE_START - orbitCy;
      const fadeH = rigH * (1 - BOTTOM_FADE_START) + 2;
      ringsCtx.fillStyle = bottomFadeGrad;
      if (bottomFadeHalfW > 0 && bottomFadeHalfW * 2 < rigW) {
        ringsCtx.fillRect(-cx, fadeTop, bottomFadeHalfW, fadeH);
        ringsCtx.fillRect(cx - bottomFadeHalfW, fadeTop, bottomFadeHalfW, fadeH);
      } else {
        ringsCtx.fillRect(-cx, fadeTop, rigW, fadeH);
      }
    }

    // 3. Blit dual-state model icons from the single VRAM-resident sprite sheet.
    ringsCtx.globalCompositeOperation = "source-over";
    if (atlasSrc && cellPx > 0) {
      for (let i = 0; i < visibleSlots.length; i++) {
        const slot = visibleSlots[i];
        const mIdx = slot.modelIndex;
        if (mIdx < 0) continue;
        const isFallback = modelEntries[mIdx]?.state === "error";
        const t = slot.litValue;
        const baseAlpha = isFallback
          ? FALLBACK_IDLE_ALPHA + (FALLBACK_ACTIVE_ALPHA - FALLBACK_IDLE_ALPHA) * t
          : ICON_IDLE_ALPHA + (ICON_ACTIVE_ALPHA - ICON_IDLE_ALPHA) * t;
        const totalAlpha = slot.opacity * baseAlpha;
        if (totalAlpha < 0.002) continue;

        const sz = cachedNodeSize * slot.scale;
        const halfSz = sz * 0.5;
        const drawX = slot.x - halfSz;
        const drawY = slot.y - halfSz;
        const sx = mIdx * stride;

        if (t <= 0.002) {
          ringsCtx.globalAlpha = totalAlpha;
          ringsCtx.drawImage(atlasSrc, sx, 0, cellPx, cellPx, drawX, drawY, sz, sz);
        } else if (t >= 0.998) {
          ringsCtx.globalAlpha = totalAlpha;
          ringsCtx.drawImage(atlasSrc, sx, stride, cellPx, cellPx, drawX, drawY, sz, sz);
        } else {
          const aTop = totalAlpha * t;
          const aBot = clamp((totalAlpha - aTop) / Math.max(1e-4, 1 - aTop), 0, 1);
          ringsCtx.globalAlpha = aBot;
          ringsCtx.drawImage(atlasSrc, sx, 0, cellPx, cellPx, drawX, drawY, sz, sz);
          ringsCtx.globalAlpha = aTop;
          ringsCtx.drawImage(atlasSrc, sx, stride, cellPx, cellPx, drawX, drawY, sz, sz);
        }
      }
    }

    ringsCtx.globalAlpha = 1;
  };

  const paint = (dt) => {
    const staticMode = reducedMotion.matches;
    const useHitProxy = finePointer.matches;
    const isPausedByInput = hoveredK !== null || lockedK !== null;
    const targetSpeed = staticMode || isPausedByInput ? 0 : BASE_SPEED_SLOTS;

    if (ptrDirty) {
      ptrDirty = false;
      const rx = ptrClientX - rigLeft;
      const ry = ptrClientY - rigTop;
      ptrInside = rx >= 0 && rx <= rigW && ry >= 0 && ry <= rigH;
      ptrStageX = rx;
      ptrStageY = ry;
    }
    const syncDom = dt <= 0 || domSyncCounter === 0;
    if (dt > 0) {
      domSyncCounter = (domSyncCounter + 1) % DOM_SYNC_STRIDE;
    }

    if (dt > 0 && !staticMode) {
      speed += (targetSpeed - speed) * (1 - Math.exp(-SPEED_DAMP * dt));
      phase += speed * dt;
      outerArcRad = (outerArcRad + OUTER_ARC_RAD_PER_SEC * dt) % TAU;
    }

    const activeK = resolveActiveK();
    const visSpan = Math.max(0.05, hideVisRad - fullVisRad);
    const activeStep = dt > 0 ? 1 - Math.exp(-ACTIVE_BLEND_DAMP * dt) : 1;
    let activeModelIdx = modIndex(activeK, MODELS.length);
    let activeSlot = null;
    visibleSlots.length = 0;

    for (let i = 0; i < SLOT_COUNT; i++) {
      const slot = slots[i];
      const k = Math.floor((phase + HALF_SLOTS - i) / SLOT_COUNT) * SLOT_COUNT + i;
      if (slot.k !== k) assignSlotModel(slot, k);

      const offset = phase - k;
      const angle = offset * slotStepRad;
      const absA = Math.abs(angle);

      let vis = 0;
      if (absA <= fullVisRad) {
        vis = 1;
      } else if (absA < hideVisRad) {
        const t = (hideVisRad - absA) / visSpan;
        vis = t * t * (3 - 2 * t);
      }

      slot.angle = angle;
      slot.vis = vis;

      const isVisible = vis > 0.005;
      if (!isVisible) {
        if (slot.wasVisible) {
          slot.wasVisible = false;
          slot.wasActive = false;
          slot.hovered = false;
          slot.focused = false;
          slot.activeBlend = 0;
          slot.litTarget = 0;
          slot.litFrom = 0;
          slot.litElapsed = ICON_TRANSITION_SEC;
          slot.litValue = 0;
          if (slot.wasInteractive) {
            slot.wasInteractive = false;
            slot.btn.style.visibility = "hidden";
            slot.btn.style.pointerEvents = "none";
            slot.btn.tabIndex = -1;
          }
        }
        continue;
      }

      slot.wasVisible = true;
      visibleSlots.push(slot);

      const isActive = k === activeK && vis >= INTERACT_VIS_MIN;
      if (isActive) {
        activeModelIdx = slot.modelIndex;
        activeSlot = slot;
      }

      const targetBlend = isActive ? 1 : 0;
      slot.activeBlend = staticMode || dt <= 0
        ? targetBlend
        : slot.activeBlend + (targetBlend - slot.activeBlend) * activeStep;

      const wantLit = isActive || slot.hovered || slot.focused ? 1 : 0;
      if (staticMode || dt <= 0) {
        slot.litTarget = wantLit;
        slot.litFrom = wantLit;
        slot.litElapsed = ICON_TRANSITION_SEC;
        slot.litValue = wantLit;
      } else {
        if (wantLit !== slot.litTarget) {
          slot.litFrom = slot.litValue;
          slot.litTarget = wantLit;
          slot.litElapsed = 0;
        }
        if (slot.litElapsed < ICON_TRANSITION_SEC) {
          slot.litElapsed = Math.min(ICON_TRANSITION_SEC, slot.litElapsed + dt);
          const eased = evalCssEase(slot.litElapsed / ICON_TRANSITION_SEC);
          slot.litValue = slot.litFrom + (slot.litTarget - slot.litFrom) * eased;
        } else {
          slot.litValue = slot.litTarget;
        }
      }

      const focusCos = absA < hideVisRad ? Math.cos((absA / hideVisRad) * HALF_PI) : 0;
      const depthCurve = Math.pow(Math.max(0, focusCos), DEPTH_CURVE_EXP);
      const depthOpacity = DEPTH_MIN_OPACITY + (1 - DEPTH_MIN_OPACITY) * depthCurve;
      const finalOpacity = vis * (depthOpacity + (1 - depthOpacity) * slot.activeBlend);

      const x = Math.sin(angle) * orbitR;
      const y = -Math.cos(angle) * orbitR;
      const scale = BASE_NODE_SCALE + DEPTH_NODE_SCALE * depthCurve * vis + ACTIVE_NODE_BOOST * slot.activeBlend;

      slot.x = x;
      slot.y = y;
      slot.scale = scale;
      slot.opacity = finalOpacity;
      slot.wasActive = isActive;

      const interactive = vis >= INTERACT_VIS_MIN;
      const becameInteractive = interactive && !slot.wasInteractive;
      if (interactive !== slot.wasInteractive) {
        slot.wasInteractive = interactive;
        slot.btn.style.visibility = interactive ? "visible" : "hidden";
        slot.btn.style.pointerEvents = interactive && !useHitProxy ? "auto" : "none";
        slot.btn.tabIndex = interactive ? 0 : -1;
      }
      const needSlotTransform = useHitProxy ? slot.focused : (becameInteractive || syncDom || slot.focused);
      if (
        interactive &&
        needSlotTransform &&
        (
          !(Math.abs(x - slot.lastX) < NODE_POS_EPS) ||
          !(Math.abs(y - slot.lastY) < NODE_POS_EPS) ||
          !(Math.abs(scale - slot.lastScale) < NODE_SCALE_EPS)
        )
      ) {
        slot.lastX = x;
        slot.lastY = y;
        slot.lastScale = scale;
        slot.btn.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      }
    }

    if (useHitProxy) {
      let nextProxy = null;
      if (ptrInside) {
        const pmx = ptrStageX - rigW * 0.5;
        const pmy = ptrStageY - orbitCy;
        let bestD2 = Infinity;
        for (let i = 0; i < visibleSlots.length; i++) {
          const slot = visibleSlots[i];
          if (slot.vis < INTERACT_VIS_MIN) continue;
          const r = cachedNodeSize * 0.5 * slot.scale;
          const dx = pmx - slot.x;
          const dy = pmy - slot.y;
          const d2 = dx * dx + dy * dy;
          if (d2 <= r * r && d2 < bestD2) {
            bestD2 = d2;
            nextProxy = slot;
          }
        }
      }
      if (nextProxy !== proxySlot) {
        if (proxySlot) proxySlot.hovered = false;
        proxySlot = nextProxy;
        clearHover();
        if (proxySlot) {
          const hoveredSlot = proxySlot;
          hoveredSlot.hovered = true;
          hitProxy.style.visibility = "visible";
          hitProxy.style.pointerEvents = "auto";
          proxyLastX = NaN;
          hoverTimer = setTimeout(() => {
            if (proxySlot === hoveredSlot && hoveredSlot.vis >= INTERACT_VIS_MIN) {
              hoveredK = hoveredSlot.k;
              if (reducedMotion.matches) paint(0);
            }
          }, HOVER_DWELL_MS);
        } else {
          hitProxy.style.visibility = "hidden";
          hitProxy.style.pointerEvents = "none";
        }
      }
      if (
        proxySlot &&
        (
          !(Math.abs(proxySlot.x - proxyLastX) < NODE_POS_EPS) ||
          !(Math.abs(proxySlot.y - proxyLastY) < NODE_POS_EPS) ||
          !(Math.abs(proxySlot.scale - proxyLastScale) < NODE_SCALE_EPS)
        )
      ) {
        proxyLastX = proxySlot.x;
        proxyLastY = proxySlot.y;
        proxyLastScale = proxySlot.scale;
        hitProxy.style.transform = `translate3d(${proxySlot.x.toFixed(2)}px, ${proxySlot.y.toFixed(2)}px, 0) scale(${proxySlot.scale.toFixed(3)})`;
      }
    } else if (proxySlot) {
      proxySlot.hovered = false;
      proxySlot = null;
      hitProxy.style.visibility = "hidden";
      hitProxy.style.pointerEvents = "none";
    }

    if (bg && (staticMode || dt <= 0)) {
      bg.step(0, staticMode);
    }

    updateStrings(dt, staticMode, activeSlot);
    drawRings(staticMode);
    setBrandName(activeModelIdx);
  };

  const stopLoop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const snapVsyncDt = (rawDt) => {
    if (rawDt >= VSYNC_MIN_PERIOD && rawDt <= VSYNC_MAX_PERIOD) {
      vsyncPeriod += (rawDt - vsyncPeriod) * 0.1;
    }
    for (let mult = 1; mult <= 3; mult++) {
      const target = vsyncPeriod * mult;
      if (Math.abs(rawDt - target) <= VSYNC_SNAP_TOL) {
        return Math.min(MAX_DT, target);
      }
    }
    return Math.min(MAX_DT, rawDt);
  };

  const tick = (now) => {
    if (destroyed || !visible || !intersecting || reducedMotion.matches) {
      raf = 0;
      return;
    }
    const rawDt = lastNow ? (now - lastNow) / 1000 : vsyncPeriod;
    lastNow = now;
    const stepDt = rawDt > MAX_DT ? MAX_DT : snapVsyncDt(rawDt);
    frameParity ^= 1;

    paint(stepDt);

    let cloudStepped = false;
    if (fx) {
      cloudAccum += stepDt;
      if (cloudAccum >= CLOUD_TICK_INTERVAL && (frameParity === 0 || cloudAccum >= CLOUD_TICK_INTERVAL * 1.5)) {
        fx.step(Math.min(MAX_DT, cloudAccum));
        cloudAccum %= CLOUD_TICK_INTERVAL;
        cloudStepped = true;
      }
    }

    if (bg) {
      bgAccum += stepDt;
      const hasStreaks = bg.hasActiveStreaks();
      const hasPulsar = !hasStreaks && bg.hasActivePulsar();
      const due = hasStreaks
        ? true
        : hasPulsar
          ? !cloudStepped && bgAccum >= BG_PULSAR_INTERVAL
          : !cloudStepped && bgAccum >= BG_IDLE_INTERVAL && (frameParity === 1 || bgAccum >= BG_IDLE_INTERVAL * 1.5);
      if (due) {
        bg.step(Math.min(MAX_DT, bgAccum), false);
        bgAccum = 0;
      }
    }

    raf = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (raf || destroyed || !visible || !intersecting || reducedMotion.matches) return;
    lastNow = 0;
    frameParity = 0;
    bgAccum = 0;
    cloudAccum = 0;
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

  hitProxy.addEventListener(
    "click",
    () => {
      if (proxySlot) lockSlot(proxySlot);
    },
    { signal }
  );

  for (const slot of slots) {
    slot.btn.addEventListener(
      "pointerenter",
      (e) => {
        if (finePointer.matches || e.pointerType === "touch" || slot.vis < INTERACT_VIS_MIN) return;
        slot.hovered = true;
        if (reducedMotion.matches) paint(0);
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
        if (finePointer.matches || e.pointerType === "touch") return;
        slot.hovered = false;
        clearHover();
        if (reducedMotion.matches) paint(0);
      },
      { passive: true, signal }
    );

    slot.btn.addEventListener(
      "focus",
      () => {
        if (!slot.btn.matches(":focus-visible") || slot.vis < INTERACT_VIS_MIN) return;
        slot.focused = true;
        hoveredK = slot.k;
        slot.lastX = NaN;
        if (reducedMotion.matches) paint(0);
      },
      { signal }
    );

    slot.btn.addEventListener(
      "blur",
      () => {
        slot.focused = false;
        if (finePointer.matches) {
          slot.btn.style.transform = "";
          slot.lastX = NaN;
        }
        clearHover();
        if (reducedMotion.matches) paint(0);
      },
      { signal }
    );

    slot.btn.addEventListener("click", () => lockSlot(slot), { signal });
  }

  const onPointerMove = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    ptrClientX = e.clientX;
    ptrClientY = e.clientY;
    ptrDirty = true;
  };

  const onPointerLeave = () => {
    ptrInside = false;
    ptrDirty = false;
    if (proxySlot) {
      proxySlot.hovered = false;
      proxySlot = null;
      clearHover();
      hitProxy.style.visibility = "hidden";
      hitProxy.style.pointerEvents = "none";
    }
  };

  const onTransitionEnd = (e) => {
    if (e.target === stage) refreshRigRect();
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true, signal });
  window.addEventListener("resize", refreshRigRect, { passive: true, signal });
  stage.addEventListener("scroll", refreshRigRect, { passive: true, signal });
  stage.addEventListener("transitionend", onTransitionEnd, { passive: true, signal });
  document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true, signal });
  window.addEventListener("blur", onPointerLeave, { passive: true, signal });

  const syncGeometry = () => {
    const w = rig.clientWidth;
    const h = rig.clientHeight;
    if (!w || !h) return;

    rigW = w;
    rigH = h;
    refreshRigRect();

    cachedNodeSize = parseFloat(getComputedStyle(rig).getPropertyValue("--node-size")) || 56;
    const yTop = Math.max(cachedNodeSize * 0.56 + 10, Math.round(h * APEX_Y_RATIO));
    const halfChord = Math.max(90, w * SIDE_CHORD_RATIO);
    const drop = Math.max(110, Math.min(h - yTop, halfChord * MAX_DROP_CHORD_RATIO));

    orbitR = (halfChord * halfChord + drop * drop) / (2 * drop);
    orbitCy = yTop + orbitR;
    const maxSafeX = Math.max(60, w * 0.5 - cachedNodeSize * 0.58);
    const thetaEdge = Math.asin(Math.min(0.99, maxSafeX / orbitR));
    hideVisRad = Math.min(MAX_HIDE_VIS_RAD, thetaEdge + EDGE_VIS_PAD_RAD);
    fullVisRad = hideVisRad * FULL_VIS_SHARE;
    slotStepRad = Math.max(
      (hideVisRad + 0.08) / (HALF_SLOTS - 1),
      (cachedNodeSize * NODE_SPACING_RATIO) / orbitR
    );

    const footerH = footer ? footer.offsetHeight : 120;
    const apexBottom = yTop + cachedNodeSize * 0.52;
    const openSpace = Math.max(120, h - footerH - apexBottom);
    const cloudCy = Math.round(apexBottom + openSpace * CLOUD_CENTER_RATIO);
    const cloudSize = Math.max(120, Math.min(openSpace * 0.86, w * 0.46));
    orbOffsetY = cloudCy - orbitCy;
    orbMaskR = Math.max(80, cloudSize * 0.62);

    rig.style.setProperty("--orbit-cy", `${orbitCy.toFixed(2)}px`);
    rig.style.setProperty("--orbit-cloud-cy", `${cloudCy}px`);
    rig.style.setProperty("--orbit-cloud-size", `${Math.round(cloudSize)}px`);

    if (bg && frame) {
      bg.setOrbZone(
        frame.clientWidth * 0.5,
        stage.offsetTop + cloudCy - stage.scrollTop,
        cloudSize * 0.52,
        hasSyncedGeometry
      );
    }

    const cx = w * 0.5;
    const computeArcSpan = (radius) => {
      const byBottom = Math.acos(clamp((orbitCy - h - 6) / radius, -1, 1));
      if (orbitCy >= h && cx + 6 < radius) {
        return Math.min(byBottom, Math.asin((cx + 6) / radius));
      }
      return byBottom;
    };
    outerVisRad = computeArcSpan(orbitR);
    echoVisRad = computeArcSpan(orbitR * ECHO_RING_RATIO);
    outerRingPath = new Path2D();
    outerRingPath.arc(0, 0, orbitR, -HALF_PI - outerVisRad, -HALF_PI + outerVisRad);
    echoRingPath = new Path2D();
    echoRingPath.arc(0, 0, orbitR * ECHO_RING_RATIO, -HALF_PI - echoVisRad, -HALF_PI + echoVisRad);
    ringsClearTop = Math.max(0, Math.floor(orbitCy - orbitR * ECHO_RING_RATIO - cachedNodeSize - 4));

    const fadeY = h * BOTTOM_FADE_START - orbitCy;
    const minChordX = orbitR > Math.abs(fadeY) ? Math.sqrt(orbitR * orbitR - fadeY * fadeY) : 0;
    const padX = cachedNodeSize * KNOCKOUT_SCALE * 0.6 + 8;
    bottomFadeHalfW = minChordX > padX ? Math.max(0, Math.ceil(cx - (minChordX - padX))) : 0;

    if (ringsCanvas && ringsCtx) {
      ringsDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      const cw = Math.max(1, Math.round(w * ringsDpr));
      const ch = Math.max(1, Math.round(h * ringsDpr));
      if (ringsCanvas.width !== cw || ringsCanvas.height !== ch) {
        ringsCanvas.width = cw;
        ringsCanvas.height = ch;
      }

      spokeOrbGrad = ringsCtx.createRadialGradient(0, orbOffsetY, 0, 0, orbOffsetY, orbMaskR);
      spokeOrbGrad.addColorStop(0, "rgba(255,255,255,0)");
      spokeOrbGrad.addColorStop(ORB_FADE_INNER, "rgba(255,255,255,0)");
      spokeOrbGrad.addColorStop(1, "rgba(255,255,255,1)");

      const fadeTop = h * BOTTOM_FADE_START - orbitCy;
      const fadeBot = h - orbitCy;
      bottomFadeGrad = ringsCtx.createLinearGradient(0, fadeTop, 0, fadeBot);
      bottomFadeGrad.addColorStop(0, "rgba(0,0,0,0)");
      bottomFadeGrad.addColorStop(0.6, `rgba(0,0,0,${BOTTOM_FADE_MID_ALPHA})`);
      bottomFadeGrad.addColorStop(1, "rgba(0,0,0,1)");

      ensureIconSprites(Math.ceil(cachedNodeSize * MAX_NODE_SCALE * ringsDpr));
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
    }

    hasSyncedGeometry = true;
    measureBrandWidths();
    paint(0);
  };

  const scheduleSyncGeometry = () => {
    if (geomRaf || destroyed) return;
    geomRaf = requestAnimationFrame(() => {
      geomRaf = 0;
      if (!destroyed) syncGeometry();
    });
  };

  const resizeObserver = new ResizeObserver(scheduleSyncGeometry);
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
  document.fonts?.ready.then(scheduleSyncGeometry);
  startLoop();

  return () => {
    destroyed = true;
    if (geomRaf) cancelAnimationFrame(geomRaf);
    stopLoop();
    clearHover();
    clearTimeout(lockTimer);
    clearTimeout(brandMeasureTimer);
    controller.abort();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    bg?.destroy();
    bgHost?.remove();
    fx?.destroy();
    if (ringsCanvas) ringsCanvas.width = 0;
  };
}
