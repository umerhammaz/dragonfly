import { LOGO_BASE, MODELS } from "./models.js";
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
const KNOCKOUT_TEX_SIZE = 64;
const KNOCKOUT_SCALE = 1.76;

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
const DT_SMOOTH = 0.28;
const BG_IDLE_INTERVAL = 1 / 24;
const CLOUD_TICK_INTERVAL = 1 / 30;
const CLOUD_BUDGET_MS = 14;
const NODE_POS_EPS = 0.05;
const NODE_SCALE_EPS = 0.001;
const NODE_OPACITY_EPS = 0.002;

const INTERACT_VIS_MIN = 0.15;
const MASK_VIS_GAIN = 3.5;
const BASE_NODE_SCALE = 0.78;
const DEPTH_NODE_SCALE = 0.22;
const ACTIVE_NODE_BOOST = 0.12;
const ACTIVE_BLEND_DAMP = 10;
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

function quadPoint(ax, ay, cx, cy, bx, by, t, out) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const twoMtT = 2 * mt * t;
  const t2 = t * t;
  out.x = mt2 * ax + twoMtT * cx + t2 * bx;
  out.y = mt2 * ay + twoMtT * cy + t2 * by;
  return out;
}

function createKnockoutStamp() {
  const c = document.createElement("canvas");
  c.width = KNOCKOUT_TEX_SIZE;
  c.height = KNOCKOUT_TEX_SIZE;
  const g = c.getContext("2d");
  if (!g) return c;
  const half = KNOCKOUT_TEX_SIZE * 0.5;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(0.58, "rgba(0,0,0,1)");
  grad.addColorStop(0.74, "rgba(0,0,0,0.92)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, KNOCKOUT_TEX_SIZE, KNOCKOUT_TEX_SIZE);
  return c;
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
  return {
    index,
    btn,
    img,
    fallback,
    k: null,
    modelIndex: -1,
    angle: 0,
    vis: 0,
    x: 0,
    y: 0,
    scale: BASE_NODE_SCALE,
    lastX: NaN,
    lastY: NaN,
    lastScale: NaN,
    lastOpacity: NaN,
    activeBlend: 0,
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

  const fx = cloudHost ? mountScreen2Cloud(cloudHost, { externalTick: true }) : null;
  const knockoutStamp = createKnockoutStamp();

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
  let orbFadeGrad = null;
  let bottomFadeGrad = null;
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
  let conduitStrength = 0;
  let pulseClock = 0;

  let raf = 0;
  let lastNow = 0;
  let smoothDt = 1 / 60;
  let bgAccum = 0;
  let cloudAccum = 0;
  let lastFrameCost = 0;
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

      for (let j = 0; j < slots.length; j++) {
        const slot = slots[j];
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
        const acc = (targetBow - sp.bow) * SPOKE_SPRING_K - sp.bowVel * SPOKE_SPRING_DAMP;
        sp.bowVel += acc * dt;
        sp.bow += sp.bowVel * dt;
        sp.glow += (targetGlow - sp.glow) * glowStep;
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

  const drawRings = (staticMode) => {
    if (!ringsCtx || !rigW || !rigH) return;
    const cx = rigW * 0.5;
    ringsCtx.setTransform(ringsDpr, 0, 0, ringsDpr, 0, 0);
    ringsCtx.clearRect(0, 0, rigW, rigH);
    ringsCtx.save();
    ringsCtx.translate(cx, orbitCy);

    ringsCtx.lineWidth = 1;
    ringsCtx.lineCap = "butt";
    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      const alpha = SPOKE_BASE_ALPHA + sp.glow * SPOKE_GLOW_ALPHA;
      ringsCtx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ringsCtx.beginPath();
      ringsCtx.moveTo(0, orbOffsetY);
      ringsCtx.quadraticCurveTo(sp.qx, sp.qy, sp.x2, sp.y2);
      ringsCtx.stroke();
    }

    if (conduitStrength > 0.01) {
      ringsCtx.lineWidth = 1.1;
      ringsCtx.lineCap = "round";
      ringsCtx.strokeStyle = `rgba(255,255,255,${(CONDUIT_ALPHA * conduitStrength).toFixed(3)})`;
      ringsCtx.beginPath();
      ringsCtx.moveTo(conduitEx, conduitEy);
      ringsCtx.quadraticCurveTo(conduitQx, conduitQy, 0, orbOffsetY);
      ringsCtx.stroke();

      const activeDur = PULSE_CYCLE_SEC * PULSE_ACTIVE_SHARE;
      if (!staticMode && conduitStrength >= 0.12 && pulseClock < activeDur) {
        const p = pulseClock / activeDur;
        const uHead = p * p * (3 - 2 * p);
        const uTail = Math.max(0, uHead - PULSE_TAIL_SPAN * Math.sin(Math.PI * p));
        const env = Math.sin(Math.PI * p) * conduitStrength;

        ringsCtx.lineWidth = 1.45;
        ringsCtx.strokeStyle = `rgba(255,255,255,${(PULSE_TAIL_ALPHA * env).toFixed(3)})`;
        ringsCtx.beginPath();
        for (let s = 0; s <= PULSE_TAIL_STEPS; s++) {
          const t = uTail + ((uHead - uTail) * s) / PULSE_TAIL_STEPS;
          quadPoint(conduitEx, conduitEy, conduitQx, conduitQy, 0, orbOffsetY, t, pulsePt);
          if (s === 0) ringsCtx.moveTo(pulsePt.x, pulsePt.y);
          else ringsCtx.lineTo(pulsePt.x, pulsePt.y);
        }
        ringsCtx.stroke();

        ringsCtx.fillStyle = `rgba(255,255,255,${(PULSE_HEAD_ALPHA * env).toFixed(3)})`;
        ringsCtx.beginPath();
        ringsCtx.arc(pulsePt.x, pulsePt.y, PULSE_HEAD_R, 0, TAU);
        ringsCtx.fill();
      }
    }

    if (orbFadeGrad) {
      ringsCtx.globalCompositeOperation = "destination-out";
      ringsCtx.fillStyle = orbFadeGrad;
      ringsCtx.fillRect(-orbMaskR, orbOffsetY - orbMaskR, orbMaskR * 2, orbMaskR * 2);
      ringsCtx.globalCompositeOperation = "source-over";
    }

    if (rigW > MOBILE_BP) {
      ringsCtx.lineWidth = 1;
      ringsCtx.strokeStyle = `rgba(255,255,255,${ECHO_RING_ALPHA})`;
      ringsCtx.beginPath();
      ringsCtx.arc(0, 0, orbitR * ECHO_RING_RATIO, 0, TAU);
      ringsCtx.stroke();
    }

    ringsCtx.lineWidth = 1;
    ringsCtx.strokeStyle = `rgba(255,255,255,${OUTER_RING_ALPHA})`;
    ringsCtx.beginPath();
    ringsCtx.arc(0, 0, orbitR, 0, TAU);
    ringsCtx.stroke();

    ringsCtx.lineCap = "round";
    for (let k = 0; k < 2; k++) {
      const base = outerArcRad + k * Math.PI;
      ringsCtx.lineWidth = 1.5;
      ringsCtx.strokeStyle = `rgba(255,255,255,${GLINT_TAIL_ALPHA})`;
      ringsCtx.beginPath();
      ringsCtx.arc(0, 0, orbitR, base, base + GLINT_TAIL_SPAN_RAD);
      ringsCtx.stroke();

      ringsCtx.lineWidth = 1.75;
      ringsCtx.strokeStyle = `rgba(255,255,255,${GLINT_HEAD_ALPHA})`;
      ringsCtx.beginPath();
      ringsCtx.arc(0, 0, orbitR, base + GLINT_HEAD_OFFSET_RAD, base + GLINT_HEAD_OFFSET_RAD + GLINT_HEAD_SPAN_RAD);
      ringsCtx.stroke();
    }

    ringsCtx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < SLOT_COUNT; i++) {
      const slot = slots[i];
      if (!slot.wasVisible) continue;
      const d = cachedNodeSize * KNOCKOUT_SCALE * slot.scale;
      ringsCtx.globalAlpha = clamp(slot.vis * MASK_VIS_GAIN, 0, 1);
      ringsCtx.drawImage(knockoutStamp, slot.x - d * 0.5, slot.y - d * 0.5, d, d);
    }
    ringsCtx.globalAlpha = 1;

    if (bottomFadeGrad) {
      const fadeTop = rigH * BOTTOM_FADE_START - orbitCy;
      ringsCtx.fillStyle = bottomFadeGrad;
      ringsCtx.fillRect(-cx, fadeTop, rigW, rigH * (1 - BOTTOM_FADE_START) + 2);
    }

    ringsCtx.restore();
  };

  const paint = (dt) => {
    const staticMode = reducedMotion.matches;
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
          slot.btn.style.visibility = "hidden";
          slot.btn.classList.remove("is-visible", "is-active");
          slot.btn.style.pointerEvents = "none";
          slot.btn.tabIndex = -1;
          slot.wasVisible = false;
          slot.wasInteractive = false;
          slot.wasActive = false;
          slot.activeBlend = 0;
        }
        continue;
      }

      if (!slot.wasVisible) {
        slot.btn.style.visibility = "visible";
        slot.btn.classList.add("is-visible");
        slot.wasVisible = true;
      }

      const isActive = k === activeK && vis >= INTERACT_VIS_MIN;
      if (isActive) {
        activeModelIdx = slot.modelIndex;
        activeSlot = slot;
      }

      const targetBlend = isActive ? 1 : 0;
      slot.activeBlend = staticMode || dt <= 0
        ? targetBlend
        : slot.activeBlend + (targetBlend - slot.activeBlend) * activeStep;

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

      if (
        !(Math.abs(x - slot.lastX) < NODE_POS_EPS) ||
        !(Math.abs(y - slot.lastY) < NODE_POS_EPS) ||
        !(Math.abs(scale - slot.lastScale) < NODE_SCALE_EPS)
      ) {
        slot.lastX = x;
        slot.lastY = y;
        slot.lastScale = scale;
        slot.btn.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      }
      if (!(Math.abs(finalOpacity - slot.lastOpacity) < NODE_OPACITY_EPS)) {
        slot.lastOpacity = finalOpacity;
        slot.btn.style.opacity = finalOpacity.toFixed(3);
      }

      const interactive = vis >= INTERACT_VIS_MIN;
      if (interactive !== slot.wasInteractive) {
        slot.wasInteractive = interactive;
        slot.btn.style.pointerEvents = interactive ? "auto" : "none";
        slot.btn.tabIndex = interactive ? 0 : -1;
      }
      if (isActive !== slot.wasActive) {
        slot.wasActive = isActive;
        slot.btn.classList.toggle("is-active", isActive);
      }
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

  const tick = (now) => {
    if (destroyed || !visible || !intersecting || reducedMotion.matches) {
      raf = 0;
      return;
    }
    const rawDt = lastNow ? Math.min(MAX_DT, (now - lastNow) / 1000) : 1 / 60;
    lastNow = now;
    smoothDt += (rawDt - smoothDt) * DT_SMOOTH;

    const t0 = performance.now();
    paint(smoothDt);

    let bgStepped = false;
    if (bg) {
      bgAccum += rawDt;
      if (bg.hasActiveStreaks() || bgAccum >= BG_IDLE_INTERVAL) {
        bg.step(bgAccum, false);
        bgAccum = 0;
        bgStepped = true;
      }
    }

    if (fx) {
      cloudAccum += rawDt;
      // Stagger center orb onto alternating frames when sky background just updated.
      const due = cloudAccum >= CLOUD_TICK_INTERVAL && (!bgStepped || cloudAccum >= CLOUD_TICK_INTERVAL * 1.5);
      if (due) {
        if (lastFrameCost < CLOUD_BUDGET_MS) {
          fx.step(cloudAccum);
          cloudAccum = 0;
        } else {
          cloudAccum = Math.min(cloudAccum, MAX_DT);
        }
      }
    }

    lastFrameCost = performance.now() - t0;
    raf = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (raf || destroyed || !visible || !intersecting || reducedMotion.matches) return;
    lastNow = 0;
    bgAccum = 0;
    cloudAccum = 0;
    lastFrameCost = 0;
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
    ptrClientX = e.clientX;
    ptrClientY = e.clientY;
    ptrDirty = true;
  };

  const onPointerLeave = () => {
    ptrInside = false;
    ptrDirty = false;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true, signal });
  window.addEventListener("resize", refreshRigRect, { passive: true, signal });
  stage.addEventListener("scroll", refreshRigRect, { passive: true, signal });
  stage.addEventListener("transitionend", refreshRigRect, { passive: true, signal });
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
    rig.style.setProperty("--orbit-cloud-scale", (cloudSize / CLOUD_LAYOUT_SIZE).toFixed(4));

    if (bg && frame) {
      bg.setOrbZone(frame.clientWidth * 0.5, stage.offsetTop + cloudCy - stage.scrollTop, cloudSize * 0.52);
    }

    if (ringsCanvas && ringsCtx) {
      ringsDpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      const cw = Math.max(1, Math.round(w * ringsDpr));
      const ch = Math.max(1, Math.round(h * ringsDpr));
      if (ringsCanvas.width !== cw || ringsCanvas.height !== ch) {
        ringsCanvas.width = cw;
        ringsCanvas.height = ch;
      }

      orbFadeGrad = ringsCtx.createRadialGradient(0, orbOffsetY, 0, 0, orbOffsetY, orbMaskR);
      orbFadeGrad.addColorStop(0, "rgba(0,0,0,1)");
      orbFadeGrad.addColorStop(0.56, "rgba(0,0,0,1)");
      orbFadeGrad.addColorStop(1, "rgba(0,0,0,0)");

      const fadeTop = h * BOTTOM_FADE_START - orbitCy;
      const fadeBot = h - orbitCy;
      bottomFadeGrad = ringsCtx.createLinearGradient(0, fadeTop, 0, fadeBot);
      bottomFadeGrad.addColorStop(0, "rgba(0,0,0,0)");
      bottomFadeGrad.addColorStop(0.6, `rgba(0,0,0,${BOTTOM_FADE_MID_ALPHA})`);
      bottomFadeGrad.addColorStop(1, "rgba(0,0,0,1)");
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
    bg?.destroy();
    bgHost?.remove();
    fx?.destroy();
    if (ringsCanvas) ringsCanvas.width = 0;
  };
}
