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
const OUTER_ARC_DEG_PER_SEC = 14;
const OUTER_HEAD_OFFSET_DEG = 15;
const SPEED_DAMP = 7;
const MAX_DT = 0.05;

const STAR_SEED = 0x5c3e9a1f;
const STAR_COLS = 8;
const STAR_ROWS = 8;
const STAR_DPR_CAP = 1.5;
const STAR_BASE_ALPHA_MIN = 0.06;
const STAR_BASE_ALPHA_SPAN = 0.2;
const STAR_SIZE_MIN = 0.7;
const STAR_SIZE_SPAN = 0.65;
const STAR_TWINKLE_SHARE = 0.45;
const STAR_TWINKLE_AMP = 0.45;
const STAR_TWINKLE_MIN_SPEED = 0.45;
const STAR_TWINKLE_SPEED_SPAN = 0.75;
const STAR_ORB_CLEAR_RATIO = 0.54;
const STAR_ORB_SOFT_RATIO = 0.36;
const STAR_ORB_MIN_ALPHA = 0.14;
const STAR_FOOTER_FADE_MARGIN = 18;
const SHOOT_POOL_SIZE = 2;
const SHOOT_INITIAL_DELAY_MIN = 1.8;
const SHOOT_INITIAL_DELAY_SPAN = 2.6;
const SHOOT_GAP_MIN = 4.8;
const SHOOT_GAP_SPAN = 5.2;
const SHOOT_DUR_MIN = 0.65;
const SHOOT_DUR_SPAN = 0.3;
const SHOOT_DIST_MIN = 140;
const SHOOT_DIST_RATIO = 0.2;
const SHOOT_TAIL_RATIO = 0.46;
const SHOOT_PEAK_ALPHA = 0.38;

const INTERACT_VIS_MIN = 0.15;
const BASE_NODE_SCALE = 0.84;
const VIS_NODE_SCALE = 0.16;
const ACTIVE_NODE_BOOST = 0.08;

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
  const rig = stage.querySelector(".orbit-rig");
  const cloudHost = stage.querySelector(".orbit-cloud-host");
  const track = stage.querySelector(".orbit-track");
  const ringsSvg = stage.querySelector(".orbit-rings");
  const outerRing = stage.querySelector(".orbit-ring--outer");
  const outerTail = stage.querySelector(".orbit-glint--tail");
  const outerHead = stage.querySelector(".orbit-glint--head");
  const spokeFade = stage.querySelector("#orbit-spoke-fade");
  const spokeMask = stage.querySelector("#orbit-spoke-mask");
  const spokeMaskRect = spokeMask ? spokeMask.querySelector("rect") : null;
  const spokeLines = Array.from(stage.querySelectorAll(".orbit-spokes line"));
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
  let fullVisRad = (56 * Math.PI) / 180;
  let hideVisRad = (84 * Math.PI) / 180;
  let phase = 0;
  let speed = BASE_SPEED_SLOTS;
  let outerArcDeg = 0;
  let autoK = 0;
  let hoveredK = null;
  let lockedK = null;
  let hoverTimer = 0;
  let lockTimer = 0;
  let raf = 0;
  let lastNow = 0;
  let visible = !document.hidden;
  let intersecting = true;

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
      outerArcDeg = (outerArcDeg + OUTER_ARC_DEG_PER_SEC * dt) % 360;
    }

    const activeK = resolveActiveK();
    const visSpan = Math.max(0.05, hideVisRad - fullVisRad);
    let activeModelIdx = modIndex(activeK, MODELS.length);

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
      }

      slot.angle = angle;
      slot.vis = vis;

      const x = Math.sin(angle) * orbitR;
      const y = -Math.cos(angle) * orbitR;
      const scale = BASE_NODE_SCALE + VIS_NODE_SCALE * vis + (isActive ? ACTIVE_NODE_BOOST : 0);

      slot.btn.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      slot.btn.style.opacity = vis.toFixed(3);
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

    rig.style.setProperty("--orbit-cy", `${cy.toFixed(2)}px`);
    rig.style.setProperty("--orbit-cloud-cy", `${cloudCy}px`);
    rig.style.setProperty("--orbit-cloud-scale", (cloudSize / CLOUD_LAYOUT_SIZE).toFixed(4));

    if (ringsSvg) {
      ringsSvg.setAttribute("viewBox", `${-cx} ${-cy} ${w} ${h}`);
    }
    for (const el of [outerRing, outerTail, outerHead]) {
      if (el) el.setAttribute("r", orbitR.toFixed(2));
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
  };
}