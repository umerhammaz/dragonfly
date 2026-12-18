(() => {
  "use strict";

  const GLOBAL_KEY = Symbol.for("smoked-glass-cursor.v1");
  const HOST_TAG = "smoked-glass-cursor";
  const PRIMARY_BUTTON = 1;

  const HOVER_MATCH =
    "a[href], button:not(:disabled), select:not(:disabled), label, [role='button'], input[type='range'], input[type='checkbox'], input[type='radio'], input[type='button'], input[type='submit'], input[type='reset']";
  const TEXT_MATCH =
    "textarea, [contenteditable='true'], [contenteditable=''], input:not([type='button']):not([type='submit']):not([type='reset']):not([type='range']):not([type='checkbox']):not([type='radio']):not([type='color']):not([type='file'])";
  const DISABLED_MATCH = ":disabled, [aria-disabled='true']";
  const NATIVE_HANDOFF_TAGS = new Set(["IFRAME", "OBJECT", "EMBED"]);

  const FULL_TURN = Math.PI * 2;
  const MS_PER_SECOND = 1000;
  const MAX_STEP_SECONDS = 0.05;

  const TINY_SHAKE = 1.4;
  const MAX_PUSH = 18;
  const SPEED_FADE = 18;
  const DENY_SHAKE_MS = 210;

  const MAX_DRIFT_STEP = 26;
  const DRIFT_PER_DOT = 0.011;
  const DRIFT_AXIS_X = 0.78;
  const DRIFT_AXIS_Y = 0.62;
  const DRIFT_SPAN_X = 11;
  const DRIFT_SPAN_Y = 7;

  const CHASE_LIGHT = 16;
  const CHASE_DRIFT = 14;

  const REST_GAP = 0.2;
  const REST_TURN = 0.012;
  const AURA_ANGLE_EPS = 0.012;
  const AURA_DRIFT_EPS = 0.2;
  const RIM_BAKE_PAD = 6;
  const SHADOW_BAKE_PAD = 12;
  const GLOW_BAKE_PAD = 24;
  const MAX_BAKE_SCALE = 3;
  const PREWARM_VARIANTS = ["pointer", "scroll"];
  const ARROW_CLIP_PTS = [
    [0, 0],
    [0.91, 0.54],
    [0.45, 0.69],
    [0.09, 0.92],
  ];
  const ARROW_CORE_PTS = [
    [0.086, 0.127],
    [0.762, 0.526],
    [0.422, 0.641],
    [0.153, 0.812],
  ];

  const LAMP_X_SHARE = 0.5;
  const LAMP_Y_SHARE = 0.28;
  const DEFAULT_LIGHT_ANGLE = -Math.PI * 0.72;
  const LIGHT_TILT = 0.024;

  const DIAL_RULES = {
    size: { min: 0.8, max: 2, fallback: 1, prop: "--cursor-size" },
    light: { min: 0.25, max: 1, fallback: 0.72, prop: "--light-power" },
    shadow: { min: 0.15, max: 1, fallback: 0.75, prop: "--shadow-power" },
    frost: { min: 0.15, max: 0.9, fallback: 0.45, prop: "--glass-frost" },
    glow: { min: 0, max: 1, fallback: 0.25, prop: "--glow-power" },
  };

  const ARROW_SVG = "<polygon points='0,0 20,14 9.9,17.9 2,23.9'/>";
  const BADGE_CIRCLE_SVG = "<circle cx='20.5' cy='22.5' r='6'/>";
  const TEXT_IBEAM_SVG =
    "<path d='M8.2 3h2.6c.75 0 1.2.45 1.2 1.15C12 3.45 12.45 3 13.2 3h2.6v2h-2.1c-.45 0-.7.25-.7.7v12.6c0 .45.25.7.7.7h2.1v2h-2.6c-.75 0-1.2-.45-1.2-1.15 0 .7-.45 1.15-1.2 1.15H8.2v-2h2.1c.45 0 .7-.25.7-.7V5.7c0-.45-.25-.7-.7-.7H8.2V3Z'/>";
  const RESIZE_BI_SVG = "<path d='M2 12l4.8-4.2v2.8h10.4V7.8L22 12l-4.8 4.2v-2.8H6.8v2.8L2 12Z'/>";
  const RESIZE_UNI_SVG =
    "<path d='M12 2.4l4.8 5.2h-3.2v8.2h-3.2V7.6H7.2L12 2.4ZM6.2 18.2h11.6v2.6H6.2v-2.6Z'/>";
  const RESIZE_SPLIT_SVG =
    "<path d='M10.8 3.2h2.4v17.6h-2.4V3.2ZM2 12l4.4-4v2.6h2.6v2.8H6.4V16L2 12Zm20 0l-4.4-4v2.6H15v2.8h2.6V16l4.4-4Z'/>";
  const LOUPE_SVG =
    "<circle cx='10' cy='10' r='6.8' fill='none' stroke='#fff' stroke-width='2.7'/><circle cx='10' cy='10' r='5.5' opacity='0.42'/><path d='M15.4 15.4l5.6 5.6' stroke='#fff' stroke-width='3.2' stroke-linecap='round'/>";

  function makeResizeVariant(mask, rot) {
    return { w: 24, h: 24, hx: 12, hy: 12, shadowScale: 0.72, noLift: true, dragLock: true, mask, rot };
  }

  const VARIANTS = {
    default: { w: 22, h: 26, hx: 0, hy: 0, shadowScale: 1, noLift: false },
    none: { w: 22, h: 26, hx: 0, hy: 0, shadowScale: 0, noLift: true },
    pointer: {
      w: 24,
      h: 26,
      hx: 9,
      hy: 2,
      shadowScale: 1,
      noLift: false,
      mask: "<path d='M8.5 1.8c1 0 1.7.75 1.7 1.75v6.2c.4-.4.95-.65 1.55-.65 1.05 0 1.8.7 1.9 1.7.4-.35.9-.55 1.45-.55 1.05 0 1.8.7 1.85 1.7.35-.25.8-.4 1.25-.4 1.05 0 1.8.8 1.8 1.9v3.7c0 3.7-2.2 6.85-5.7 6.85H9.6c-2.05 0-3.3-1.15-4.45-3.15l-2.65-4.7c-.55-.95-.25-2.15.65-2.65.85-.45 1.9-.2 2.45.55l1.2 1.65V3.55c0-1 .7-1.75 1.7-1.75Z'/>",
      overlay: "<path d='M13.4 11.4v3.2M16.6 12.4v2.8' stroke='#fff' stroke-width='1.1' stroke-linecap='round' opacity='0.38'/>",
    },
    "context-menu": {
      w: 28,
      h: 30,
      hx: 0,
      hy: 0,
      shadowScale: 1,
      noLift: false,
      mask: `${ARROW_SVG}<rect x='14.5' y='17' width='12' height='11.5' rx='2.2'/>`,
      overlay: "<path d='M17.2 20.3h6.6M17.2 22.8h6.6M17.2 25.3h4.5' stroke='#fff' stroke-width='1.35' stroke-linecap='round'/>",
    },
    help: {
      w: 28,
      h: 30,
      hx: 0,
      hy: 0,
      shadowScale: 1,
      noLift: false,
      mask: `${ARROW_SVG}${BADGE_CIRCLE_SVG}`,
      overlay:
        "<path d='M18.6 20.4c0-1.1.85-1.9 1.95-1.9 1.15 0 1.95.75 1.95 1.75 0 .75-.35 1.25-1.1 1.7-.6.35-.8.65-.8 1.25v.25' fill='none' stroke='#fff' stroke-width='1.5' stroke-linecap='round'/><circle cx='20.5' cy='25.5' r='0.95'/>",
    },
    progress: {
      w: 28,
      h: 30,
      hx: 0,
      hy: 0,
      shadowScale: 1,
      noLift: false,
      mask: `${ARROW_SVG}<circle cx='20.5' cy='22.5' r='5' fill='none' stroke='#fff' stroke-width='2.2' opacity='0.52'/>`,
      spinner: { x: 14.5, y: 16.5, size: 12, cut: "56%" },
    },
    wait: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.85,
      noLift: true,
      mask: "<circle cx='12' cy='12' r='8.2' fill='none' stroke='#fff' stroke-width='3.2'/><circle cx='12' cy='12' r='3.1' opacity='0.4'/>",
      spinner: { x: 2, y: 2, size: 20, cut: "63%" },
    },
    text: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.58,
      noLift: true,
      dragLock: true,
      mask: TEXT_IBEAM_SVG,
    },
    "vertical-text": {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.58,
      noLift: true,
      dragLock: true,
      mask: TEXT_IBEAM_SVG,
      rot: 90,
    },
    crosshair: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.52,
      noLift: true,
      dragLock: true,
      mask: "<rect x='11' y='2' width='2' height='7.5' rx='0.8'/><rect x='11' y='14.5' width='2' height='7.5' rx='0.8'/><rect x='2' y='11' width='7.5' height='2' rx='0.8'/><rect x='14.5' y='11' width='7.5' height='2' rx='0.8'/>",
    },
    cell: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.72,
      noLift: true,
      dragLock: true,
      mask: "<path d='M9.6 3.5h4.8v6.1h6.1v4.8h-6.1v6.1H9.6v-6.1H3.5V9.6h6.1V3.5Z'/>",
    },
    grab: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 1.2,
      noLift: false,
      mask: "<path d='M6.7 13.4V5.7a1.45 1.45 0 0 1 2.9 0v3.5V4.4a1.55 1.55 0 0 1 3.1 0v4.8V5.1a1.5 1.5 0 0 1 3 0v4.7V7.2a1.4 1.4 0 0 1 2.8 0v7.3c0 3.7-2.05 6.6-5.2 6.6H9.4c-1.85 0-3.1-1-4.2-2.9l-2.3-3.9a1.65 1.65 0 0 1 2.5-1.9l1.3 1Z'/>",
    },
    grabbing: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.55,
      noLift: true,
      dragLock: true,
      mask: "<path d='M6.4 12.8V8.6a1.5 1.5 0 0 1 3 0v-.9a1.55 1.55 0 0 1 3.1 0v.5a1.55 1.55 0 0 1 3.1 0v1.2a1.45 1.45 0 0 1 2.9 0v5.2c0 3.2-1.95 5.6-4.7 5.6H9.6c-1.85 0-3.15-.95-4.1-2.5l-1.4-2.4a1.7 1.7 0 0 1 2.3-2.5Z'/>",
      overlay: "<path d='M9.4 9.1v3M12.5 8.5v3.3M15.6 9.1v2.9' stroke='#fff' stroke-width='1.1' stroke-linecap='round' opacity='0.36'/>",
    },
    move: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.85,
      noLift: true,
      dragLock: true,
      mask: "<path d='M12 1.8l3.7 4.2h-2.4v4.7H18V8.3l4.2 3.7-4.2 3.7v-2.4h-4.7V18h2.4l-3.7 4.2L8.3 18h2.4v-4.7H6v2.4L1.8 12 6 8.3v2.4h4.7V6H8.3L12 1.8Z'/>",
    },
    scroll: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.8,
      noLift: true,
      dragLock: true,
      mask: "<polygon points='12,2.2 17.2,7.8 6.8,7.8'/><circle cx='12' cy='12' r='2.4'/><polygon points='12,21.8 17.2,16.2 6.8,16.2'/>",
    },
    "all-scroll": {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.85,
      noLift: true,
      dragLock: true,
      mask: "<circle cx='12' cy='12' r='2.2'/><polygon points='12,2.2 15.8,6.6 8.2,6.6'/><polygon points='12,21.8 15.8,17.4 8.2,17.4'/><polygon points='2.2,12 6.6,8.2 6.6,15.8'/><polygon points='21.8,12 17.4,8.2 17.4,15.8'/>",
    },
    copy: {
      w: 28,
      h: 30,
      hx: 0,
      hy: 0,
      shadowScale: 1,
      noLift: false,
      mask: `${ARROW_SVG}${BADGE_CIRCLE_SVG}`,
      overlay: "<path d='M20.5 19.3v6.4M17.3 22.5h6.4' stroke='#fff' stroke-width='1.7' stroke-linecap='round'/>",
    },
    alias: {
      w: 28,
      h: 30,
      hx: 0,
      hy: 0,
      shadowScale: 1,
      noLift: false,
      mask: `${ARROW_SVG}${BADGE_CIRCLE_SVG}`,
      overlay: "<path d='M17.8 25.1c.2-2.4 1.6-3.7 4.4-3.8M20.3 19.4l2.4 1.9-2.2 2.1' fill='none' stroke='#fff' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/>",
    },
    "no-drop": {
      w: 28,
      h: 30,
      hx: 0,
      hy: 0,
      shadowScale: 1,
      noLift: true,
      mask: `${ARROW_SVG}${BADGE_CIRCLE_SVG}`,
      overlay: "<circle cx='20.5' cy='22.5' r='3.6' fill='none' stroke='#fff' stroke-width='1.45'/><path d='M18 20l5 5' stroke='#fff' stroke-width='1.45' stroke-linecap='round'/>",
    },
    "not-allowed": {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.78,
      noLift: true,
      mask: "<circle cx='12' cy='12' r='8.1' fill='none' stroke='#fff' stroke-width='3'/><line x1='6.3' y1='6.3' x2='17.7' y2='17.7' stroke='#fff' stroke-width='2.8'/>",
    },
    "ew-resize": makeResizeVariant(RESIZE_BI_SVG, 0),
    "ns-resize": makeResizeVariant(RESIZE_BI_SVG, 90),
    "nwse-resize": makeResizeVariant(RESIZE_BI_SVG, 45),
    "nesw-resize": makeResizeVariant(RESIZE_BI_SVG, -45),
    "col-resize": makeResizeVariant(RESIZE_SPLIT_SVG, 0),
    "row-resize": makeResizeVariant(RESIZE_SPLIT_SVG, 90),
    "n-resize": makeResizeVariant(RESIZE_UNI_SVG, 0),
    "ne-resize": makeResizeVariant(RESIZE_UNI_SVG, 45),
    "e-resize": makeResizeVariant(RESIZE_UNI_SVG, 90),
    "se-resize": makeResizeVariant(RESIZE_UNI_SVG, 135),
    "s-resize": makeResizeVariant(RESIZE_UNI_SVG, 180),
    "sw-resize": makeResizeVariant(RESIZE_UNI_SVG, 225),
    "w-resize": makeResizeVariant(RESIZE_UNI_SVG, 270),
    "nw-resize": makeResizeVariant(RESIZE_UNI_SVG, 315),
    "zoom-in": {
      w: 24,
      h: 24,
      hx: 10,
      hy: 10,
      shadowScale: 0.88,
      noLift: false,
      mask: LOUPE_SVG,
      overlay: "<path d='M10 7.1v5.8M7.1 10h5.8' stroke='#fff' stroke-width='1.65' stroke-linecap='round'/>",
    },
    "zoom-out": {
      w: 24,
      h: 24,
      hx: 10,
      hy: 10,
      shadowScale: 0.88,
      noLift: false,
      mask: LOUPE_SVG,
      overlay: "<path d='M7.1 10h5.8' stroke='#fff' stroke-width='1.65' stroke-linecap='round'/>",
    },
    rotate: {
      w: 24,
      h: 24,
      hx: 12,
      hy: 12,
      shadowScale: 0.82,
      noLift: true,
      dragLock: true,
      mask: "<path d='M5.6 10.4a7 7 0 0 1 12.8 0' fill='none' stroke='#fff' stroke-width='2.4' stroke-linecap='round'/><polygon points='4.4,14.3 2.7,9.6 8.1,11.4'/><polygon points='19.6,14.3 21.3,9.6 15.9,11.4'/><circle cx='12' cy='13.2' r='1.8'/>",
    },
    eyedropper: {
      w: 24,
      h: 24,
      hx: 2,
      hy: 22,
      shadowScale: 0.82,
      noLift: true,
      mask: "<path d='M19.9 4.1a2.6 2.6 0 0 0-3.7 0l-2.3 2.3-1.1-1.1-1.6 1.6 1.2 1.2-7.8 7.8c-.4.4-.7.9-.8 1.5L2.4 21.6l4.2-1.4c.6-.1 1.1-.4 1.5-.8l7.8-7.8 1.2 1.2 1.6-1.6-1.1-1.1 2.3-2.3a2.6 2.6 0 0 0 0-3.7Z'/>",
      overlay: "<path d='M6.8 17.2l6.2-6.2' stroke='#fff' stroke-width='1.35' stroke-linecap='round'/>",
    },
    pen: {
      w: 24,
      h: 24,
      hx: 2,
      hy: 2,
      shadowScale: 0.82,
      noLift: true,
      dragLock: true,
      mask: "<path d='M2.2 2.2l11.6 3.1 6.8 6.8-8.5 8.5-6.8-6.8L2.2 2.2Z'/>",
      overlay: "<path d='M3.2 3.2l6.2 6.2' stroke='#fff' stroke-width='1.3' stroke-linecap='round'/><circle cx='10.4' cy='10.4' r='1.7'/>",
    },
  };

  const DOC_SUPPRESS_CSS = "html.sg-cursor-on, html.sg-cursor-on * { cursor: none !important; }";
  const SHADOW_SUPPRESS_CSS = ":host, * { cursor: none !important; }";

  // Keep host free of CSS containment so backdrop-filter samples live page pixels underneath.
  const SHADOW_CSS = `
:host,
:host(:popover-open) {
  all: initial !important;
  position: fixed !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  overflow: visible !important;
  pointer-events: none !important;
  user-select: none !important;
  z-index: 2147483647 !important;
}

:host::backdrop {
  display: none !important;
  background: transparent !important;
}

.studio-cursor {
  --arrow-clip: polygon(0% 0%, 91% 54%, 45% 69%, 9% 92%);
  --arrow-core: polygon(8.6% 12.7%, 76.2% 52.6%, 42.2% 64.1%, 15.3% 81.2%);
  --cursor-size: 1;
  --light-power: 0.72;
  --shadow-power: 0.75;
  --shadow-scale: 1;
  --glass-frost: 0.45;
  --glow-power: 0.25;
  --variant-w: 22px;
  --variant-h: 26px;
  --hot-x: 0px;
  --hot-y: 0px;
  --variant-mask: none;
  --variant-overlay: none;
  --spin-x: 0px;
  --spin-y: 0px;
  --spin-size: 20px;
  --spin-cut: 60%;
  --shadow-fill: rgba(0, 0, 0, 0.22);
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  user-select: none;
  opacity: 0;
  transition: opacity 120ms ease;
}

.studio-cursor.is-awake {
  opacity: 1;
}

.studio-cursor[data-variant="none"],
.studio-cursor.is-yielded {
  opacity: 0;
}

.cursor-tip {
  position: fixed;
  top: 0;
  left: 0;
  will-change: transform;
}

.cursor-scale {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  transform: scale(var(--cursor-size));
}

.cursor-shadow-shape,
.cursor-glow,
.cursor-body,
.cursor-face,
.cursor-rim,
.cursor-core-glow,
.cursor-shine,
.cursor-overlay,
.cursor-spinner,
.glass-drift {
  position: absolute;
  display: block;
}

.cursor-body {
  width: var(--variant-w);
  height: var(--variant-h);
  top: calc(-1 * var(--hot-y));
  left: calc(-1 * var(--hot-x));
  transform-origin: var(--hot-x) var(--hot-y);
  filter:
    drop-shadow(0 0 0.65px rgba(255, 255, 255, 0.72))
    drop-shadow(0 0 0.85px rgba(0, 0, 0, 0.56));
  transition: transform 110ms ease, opacity 110ms ease;
}

.cursor-face {
  inset: 0;
  overflow: hidden;
  clip-path: var(--arrow-clip);
  background: rgba(18, 18, 18, calc(0.06 + var(--glass-frost) * 0.24));
  -webkit-backdrop-filter: blur(calc(1px + var(--glass-frost) * 3.5px));
  backdrop-filter: blur(calc(1px + var(--glass-frost) * 3.5px));
  transition: background-color 110ms ease;
}

.cursor-shine {
  top: -11px;
  left: -15px;
  width: 48px;
  height: 48px;
  opacity: calc(var(--light-power) * 0.64);
  background:
    radial-gradient(circle at 78% 50%, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.24) 20%, transparent 44%),
    radial-gradient(circle at 18% 50%, rgba(255, 255, 255, 0.26) 0%, transparent 34%);
  transition: opacity 110ms ease;
}

.glass-drift {
  top: -18px;
  left: -20px;
  width: 62px;
  height: 62px;
  opacity: calc(var(--light-power) * 0.56);
  background: linear-gradient(
    122deg,
    transparent 24%,
    rgba(255, 255, 255, 0.08) 38%,
    rgba(255, 255, 255, 0.42) 50%,
    rgba(255, 255, 255, 0.08) 62%,
    transparent 76%
  );
  transition: opacity 110ms ease;
}

.cursor-shadow-shape {
  width: var(--variant-w);
  height: var(--variant-h);
  top: calc(-1 * var(--hot-y));
  left: calc(-1 * var(--hot-x));
  transform-origin: var(--hot-x) var(--hot-y);
  transform: translate3d(
    calc(1.6px * var(--shadow-scale)),
    calc(5.3px * var(--shadow-scale)),
    0
  );
  opacity: var(--shadow-power);
  background: var(--shadow-fill);
  clip-path: var(--arrow-clip);
  filter: blur(2.8px);
  transition: transform 110ms ease, opacity 110ms ease;
}

.cursor-shadow-shape::after {
  content: "";
  position: absolute;
  inset: 0;
  clip-path: var(--arrow-core);
  background: radial-gradient(circle at 38% 46%, rgba(255, 255, 255, 0.76) 0%, rgba(255, 255, 255, 0.14) 48%, transparent 72%);
  opacity: min(1, calc(var(--light-power) * 0.65 + var(--glow-power) * 0.35));
  transition: opacity 110ms ease;
}

.cursor-glow {
  top: calc(-1 * var(--hot-y));
  left: calc(-1 * var(--hot-x));
  width: var(--variant-w);
  height: var(--variant-h);
  transform-origin: var(--hot-x) var(--hot-y);
  transform: translate3d(0, 0, 0);
  opacity: var(--glow-power);
  filter:
    drop-shadow(0 0 2.5px rgba(255, 255, 255, 0.62))
    drop-shadow(0 0 8px rgba(255, 255, 255, 0.3));
  transition: transform 110ms ease, opacity 110ms ease;
}

.cursor-glow::before {
  content: "";
  position: absolute;
  inset: 0;
  clip-path: var(--arrow-clip);
  background: radial-gradient(
    ellipse 70% 64% at 30% 44%,
    rgba(255, 255, 255, 0.36) 0%,
    rgba(255, 255, 255, 0.16) 56%,
    rgba(255, 255, 255, 0.06) 100%
  );
}

.cursor-core-glow {
  inset: 0;
  background: radial-gradient(
    ellipse 68% 64% at 30% 44%,
    rgba(255, 255, 255, 0.52) 0%,
    rgba(255, 255, 255, 0.2) 44%,
    transparent 78%
  );
  opacity: calc(var(--glow-power) * 0.58);
  transition: opacity 110ms ease;
}

.cursor-overlay {
  display: none;
  inset: 0;
  background: rgba(255, 255, 255, 0.94);
  filter: drop-shadow(0 0 0.7px rgba(0, 0, 0, 0.85));
  -webkit-mask-image: var(--variant-overlay);
  mask-image: var(--variant-overlay);
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.studio-cursor.has-overlay .cursor-overlay {
  display: block;
}

.cursor-spinner {
  display: none;
  left: var(--spin-x);
  top: var(--spin-y);
  width: var(--spin-size);
  height: var(--spin-size);
  border-radius: 50%;
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    rgba(255, 255, 255, 0.14) 90deg,
    rgba(255, 255, 255, 0.95) 310deg,
    #ffffff 360deg
  );
  opacity: calc(0.55 + var(--light-power) * 0.45);
  -webkit-mask-image: radial-gradient(farthest-side, transparent var(--spin-cut), #000 calc(var(--spin-cut) + 3%));
  mask-image: radial-gradient(farthest-side, transparent var(--spin-cut), #000 calc(var(--spin-cut) + 3%));
  will-change: transform;
  animation: studio-spin 920ms linear infinite;
  animation-play-state: paused;
}

.studio-cursor.has-spinner .cursor-spinner {
  display: block;
}

.studio-cursor.is-awake.has-spinner .cursor-spinner {
  animation-play-state: running;
}

@keyframes studio-spin {
  to {
    transform: rotate(1turn);
  }
}

@keyframes studio-deny {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-2.5px);
  }
  75% {
    transform: translateX(2.5px);
  }
}

.studio-cursor.is-hover .cursor-body,
.studio-cursor.is-hover .cursor-glow {
  transform: scale(1.06);
}

.studio-cursor.is-hover .cursor-glow {
  opacity: min(1, calc(var(--glow-power) * 1.15));
}

.studio-cursor.is-pressed .cursor-body,
.studio-cursor.is-pressed .cursor-glow {
  transform: scale(0.92);
}

.studio-cursor.is-pressed .cursor-glow {
  filter:
    drop-shadow(0 0 1.8px rgba(255, 255, 255, 0.56))
    drop-shadow(0 0 5px rgba(255, 255, 255, 0.2));
}

.studio-cursor.is-pressed .cursor-shadow-shape {
  transform: translate3d(
    calc(0.5px * var(--shadow-scale)),
    calc(1.6px * var(--shadow-scale)),
    0
  ) scale(0.92);
  opacity: calc(var(--shadow-power) * 0.72);
  filter: blur(1px);
}

.studio-cursor.is-pressed .cursor-face {
  background: rgba(14, 14, 14, calc(0.14 + var(--glass-frost) * 0.3));
}

.studio-cursor.is-pressed .glass-drift {
  opacity: calc(var(--light-power) * 0.72);
}

.studio-cursor.is-pressed .cursor-shine {
  opacity: calc(var(--light-power) * 0.88);
}

.studio-cursor.is-pressed .cursor-shadow-shape::after {
  opacity: 1;
}

.studio-cursor:not([data-variant="default"]):not([data-variant="none"]) .cursor-face,
.studio-cursor:not([data-variant="default"]):not([data-variant="none"]) .cursor-glow::before {
  clip-path: none;
  -webkit-mask-image: var(--variant-mask);
  mask-image: var(--variant-mask);
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.studio-cursor:not([data-variant="default"]):not([data-variant="none"]) .cursor-shadow-shape {
  background: transparent;
  clip-path: none;
}

.studio-cursor:not([data-variant="default"]):not([data-variant="none"]) .cursor-shadow-shape::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--shadow-fill);
  -webkit-mask-image: var(--variant-mask);
  mask-image: var(--variant-mask);
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.studio-cursor:not([data-variant="default"]):not([data-variant="none"]) .cursor-shadow-shape::after {
  clip-path: none;
  -webkit-mask-image: var(--variant-mask);
  mask-image: var(--variant-mask);
  -webkit-mask-size: 86% 86%;
  mask-size: 86% 86%;
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.studio-cursor.is-no-lift.is-hover .cursor-body,
.studio-cursor.is-no-lift.is-hover .cursor-glow {
  transform: none;
}

.studio-cursor[data-variant="grabbing"] .cursor-body,
.studio-cursor[data-variant="grabbing"] .cursor-glow {
  transform: scale(0.94);
}

.studio-cursor[data-variant="grabbing"] .cursor-shadow-shape {
  transform: translate3d(
    calc(0.8px * var(--shadow-scale)),
    calc(2.6px * var(--shadow-scale)),
    0
  ) scale(0.9);
  filter: blur(1.4px);
}

.studio-cursor[data-variant="wait"].is-pressed .cursor-body,
.studio-cursor[data-variant="wait"].is-pressed .cursor-glow,
.studio-cursor[data-variant="not-allowed"].is-pressed .cursor-body,
.studio-cursor[data-variant="not-allowed"].is-pressed .cursor-glow {
  transform: none;
}

.studio-cursor[data-variant="not-allowed"] .cursor-shine {
  opacity: calc(var(--light-power) * 0.45);
}

.studio-cursor.is-denied .cursor-body {
  animation: studio-deny 190ms ease;
}

.cursor-rim {
  display: none;
  inset: -6px;
  background-size: 100% 100%;
  background-repeat: no-repeat;
  pointer-events: none;
}

.studio-cursor.is-baked[data-variant] .cursor-body {
  filter: none;
}

.studio-cursor.is-baked[data-variant] .cursor-rim {
  display: block;
  background-image: var(--rim-img);
}

.studio-cursor.is-baked[data-variant] .cursor-glow {
  top: calc(-1 * var(--hot-y) - 24px);
  left: calc(-1 * var(--hot-x) - 24px);
  width: calc(var(--variant-w) + 48px);
  height: calc(var(--variant-h) + 48px);
  transform-origin: calc(var(--hot-x) + 24px) calc(var(--hot-y) + 24px);
  filter: none;
  background-image: var(--glow-img);
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

.studio-cursor.is-baked[data-variant] .cursor-glow::before {
  display: none;
}

.studio-cursor.is-baked.is-pressed[data-variant] .cursor-glow {
  filter: none;
  background-image: var(--glow-pressed-img);
}

.studio-cursor.is-baked[data-variant] .cursor-shadow-shape {
  top: calc(-1 * var(--hot-y) - 12px);
  left: calc(-1 * var(--hot-x) - 12px);
  width: calc(var(--variant-w) + 24px);
  height: calc(var(--variant-h) + 24px);
  transform-origin: calc(var(--hot-x) + 12px) calc(var(--hot-y) + 12px);
  background-color: transparent;
  background-image: var(--shadow-img);
  background-size: 100% 100%;
  background-repeat: no-repeat;
  clip-path: none;
  filter: none;
}

.studio-cursor.is-baked[data-variant] .cursor-shadow-shape::before,
.studio-cursor.is-baked[data-variant] .cursor-shadow-shape::after {
  display: none;
}

.studio-cursor.is-baked.is-pressed[data-variant] .cursor-shadow-shape {
  filter: none;
  background-image: var(--shadow-pressed-img);
}

@media (prefers-reduced-motion: reduce) {
  .studio-cursor,
  .cursor-body,
  .cursor-face,
  .cursor-shadow-shape,
  .cursor-shadow-shape::after,
  .cursor-glow,
  .cursor-core-glow,
  .cursor-shine,
  .cursor-overlay,
  .cursor-spinner,
  .glass-drift {
    transition: none;
  }

  .studio-cursor.has-spinner .cursor-spinner,
  .studio-cursor.is-denied .cursor-body {
    animation: none;
  }
}
`;

  const CURRENT_SCRIPT = typeof document !== "undefined" ? document.currentScript : null;
  const variantAssetCache = new Map();
  const bakedLayerCache = new Map();
  const pendingBakes = new Map();
  const maskImgCache = new Map();
  let canvasFilterSupport = null;
  let bakeGen = 0;

  function limit(value, low, high) {
    return value < low ? low : value > high ? high : value;
  }

  function shortTurn(from, to) {
    const diff = (to - from + Math.PI) % FULL_TURN;
    return diff < 0 ? diff + Math.PI : diff - Math.PI;
  }

  function hasVariant(name) {
    return Object.prototype.hasOwnProperty.call(VARIANTS, name);
  }

  function toSvgDataUri(w, h, innerSvg, rot) {
    const body = rot ? `<g transform='rotate(${rot} ${w / 2} ${h / 2})'>${innerSvg}</g>` : innerSvg;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' fill='#fff'>${body}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function toSvgMaskUrl(w, h, innerSvg, rot) {
    return `url("${toSvgDataUri(w, h, innerSvg, rot)}")`;
  }

  function getVariantAssets(name, spec) {
    let assets = variantAssetCache.get(name);
    if (!assets) {
      assets = {
        mask: spec.mask ? toSvgMaskUrl(spec.w, spec.h, spec.mask, spec.rot) : "none",
        overlay: spec.overlay ? toSvgMaskUrl(spec.w, spec.h, spec.overlay, spec.rot) : "none",
      };
      variantAssetCache.set(name, assets);
    }
    return assets;
  }

  function supportsCanvasFilter() {
    if (canvasFilterSupport === null) {
      try {
        const probe = document.createElement("canvas").getContext("2d");
        canvasFilterSupport = Boolean(probe && "filter" in probe);
      } catch {
        canvasFilterSupport = false;
      }
    }
    return canvasFilterSupport;
  }

  function getMaskImage(name, spec, onReady) {
    let entry = maskImgCache.get(name);
    if (!entry) {
      const img = new Image();
      entry = { img, ready: false, failed: false, listeners: new Set() };
      img.onload = () => {
        entry.ready = true;
        for (const cb of entry.listeners) cb();
        entry.listeners.clear();
      };
      img.onerror = () => {
        entry.failed = true;
        entry.listeners.clear();
      };
      img.src = toSvgDataUri(spec.w, spec.h, spec.mask, spec.rot);
      maskImgCache.set(name, entry);
    }
    if (!entry.ready && !entry.failed && onReady) {
      entry.listeners.add(onReady);
    }
    return entry;
  }

  function tracePoly(g, pts, w, h) {
    g.beginPath();
    g.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i][0] * w, pts[i][1] * h);
    }
    g.closePath();
  }

  function bakeCacheKey(name, scale, light, glow) {
    return `${name}|${scale.toFixed(2)}|${light.toFixed(2)}|${glow.toFixed(2)}`;
  }

  function canvasToBlobUrl(canvas) {
    if (typeof canvas.toBlob !== "function" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => {
          resolve(blob ? URL.createObjectURL(blob) : null);
        });
      } catch {
        resolve(null);
      }
    });
  }

  function revokeBakedCache() {
    bakeGen++;
    pendingBakes.clear();
    if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      for (const baked of bakedLayerCache.values()) {
        for (const u of baked.urls) URL.revokeObjectURL(u);
      }
    }
    bakedLayerCache.clear();
  }

  function bakeVariantLayersAsync(name, spec, scale, light, glow, maskImg) {
    if (!supportsCanvasFilter() || name === "none") return Promise.resolve(null);
    const key = bakeCacheKey(name, scale, light, glow);
    const cached = bakedLayerCache.get(key);
    if (cached) return Promise.resolve(cached);
    const inflight = pendingBakes.get(key);
    if (inflight) return inflight;

    const sw = Math.max(1, Math.round(spec.w * scale));
    const sh = Math.max(1, Math.round(spec.h * scale));
    const tempCanvases = [];
    const freeTempCanvases = () => {
      for (let i = 0; i < tempCanvases.length; i++) {
        tempCanvases[i].width = 0;
        tempCanvases[i].height = 0;
      }
      tempCanvases.length = 0;
    };
    const makeLayer = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      tempCanvases.push(c);
      return { c, g: c.getContext("2d") };
    };

    const sil = makeLayer(sw, sh);
    const core = makeLayer(sw, sh);
    if (!sil.g || !core.g) return Promise.resolve(null);

    if (name === "default") {
      sil.g.fillStyle = "#ffffff";
      tracePoly(sil.g, ARROW_CLIP_PTS, sw, sh);
      sil.g.fill();
      core.g.fillStyle = "#ffffff";
      tracePoly(core.g, ARROW_CORE_PTS, sw, sh);
      core.g.fill();
    } else if (maskImg) {
      sil.g.drawImage(maskImg, 0, 0, sw, sh);
      const cw = sw * 0.86;
      const ch = sh * 0.86;
      core.g.drawImage(maskImg, (sw - cw) * 0.5, (sh - ch) * 0.5, cw, ch);
    } else {
      freeTempCanvases();
      return Promise.resolve(null);
    }

    // Hollow outer rim matching .cursor-body drop-shadow without wrapping backdrop-filter.
    const rimPad = RIM_BAKE_PAD * scale;
    const rim = makeLayer(Math.round((spec.w + RIM_BAKE_PAD * 2) * scale), Math.round((spec.h + RIM_BAKE_PAD * 2) * scale));
    rim.g.filter = `drop-shadow(0 0 ${(0.65 * scale).toFixed(2)}px rgba(255, 255, 255, 0.72)) drop-shadow(0 0 ${(0.85 * scale).toFixed(2)}px rgba(0, 0, 0, 0.56))`;
    rim.g.drawImage(sil.c, rimPad, rimPad, sw, sh);
    rim.g.filter = "none";
    rim.g.globalCompositeOperation = "destination-out";
    rim.g.drawImage(sil.c, rimPad, rimPad, sw, sh);

    const glowSrc = makeLayer(sw, sh);
    glowSrc.g.save();
    glowSrc.g.translate(sw * 0.3, sh * 0.44);
    glowSrc.g.scale(sw * 0.7, sh * 0.64);
    const gg = glowSrc.g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gg.addColorStop(0, "rgba(255, 255, 255, 0.36)");
    gg.addColorStop(0.56, "rgba(255, 255, 255, 0.16)");
    gg.addColorStop(1, "rgba(255, 255, 255, 0.06)");
    glowSrc.g.fillStyle = gg;
    glowSrc.g.fillRect(-2, -2, 4, 4);
    glowSrc.g.restore();
    glowSrc.g.globalCompositeOperation = "destination-in";
    glowSrc.g.drawImage(sil.c, 0, 0);

    const glowPad = GLOW_BAKE_PAD * scale;
    const gw = Math.round((spec.w + GLOW_BAKE_PAD * 2) * scale);
    const gh = Math.round((spec.h + GLOW_BAKE_PAD * 2) * scale);
    const renderGlow = (r1, a1, r2, a2) => {
      const layer = makeLayer(gw, gh);
      layer.g.filter = `drop-shadow(0 0 ${(r1 * scale).toFixed(2)}px rgba(255, 255, 255, ${a1})) drop-shadow(0 0 ${(r2 * scale).toFixed(2)}px rgba(255, 255, 255, ${a2}))`;
      layer.g.drawImage(glowSrc.c, glowPad, glowPad, sw, sh);
      return layer.c;
    };

    const caustic = makeLayer(sw, sh);
    const cx = sw * 0.38;
    const cy = sh * 0.46;
    const cr = Math.hypot(sw - cx, sh - cy);
    const cg = caustic.g.createRadialGradient(cx, cy, 0, cx, cy, cr);
    cg.addColorStop(0, "rgba(255, 255, 255, 0.76)");
    cg.addColorStop(0.48, "rgba(255, 255, 255, 0.14)");
    cg.addColorStop(0.72, "rgba(255, 255, 255, 0)");
    caustic.g.fillStyle = cg;
    caustic.g.fillRect(0, 0, sw, sh);
    caustic.g.globalCompositeOperation = "destination-in";
    caustic.g.drawImage(core.c, 0, 0);

    const shadowPad = SHADOW_BAKE_PAD * scale;
    const shw = Math.round((spec.w + SHADOW_BAKE_PAD * 2) * scale);
    const shh = Math.round((spec.h + SHADOW_BAKE_PAD * 2) * scale);
    const renderShadow = (causticAlpha, blurCss) => {
      const src = makeLayer(sw, sh);
      src.g.drawImage(sil.c, 0, 0);
      src.g.globalCompositeOperation = "source-in";
      src.g.fillStyle = "rgba(0, 0, 0, 0.22)";
      src.g.fillRect(0, 0, sw, sh);
      src.g.globalCompositeOperation = "source-over";
      src.g.globalAlpha = causticAlpha;
      src.g.drawImage(caustic.c, 0, 0);
      const out = makeLayer(shw, shh);
      out.g.filter = `blur(${(blurCss * scale).toFixed(2)}px)`;
      out.g.drawImage(src.c, shadowPad, shadowPad, sw, sh);
      return out.c;
    };

    const restCaustic = Math.min(1, light * 0.65 + glow * 0.35);
    const restBlur = name === "grabbing" ? 1.4 : 2.8;
    const gen = bakeGen;
    const job = Promise.all([
      canvasToBlobUrl(rim.c),
      canvasToBlobUrl(renderGlow(2.5, 0.62, 8, 0.3)),
      canvasToBlobUrl(renderGlow(1.8, 0.56, 5, 0.2)),
      canvasToBlobUrl(renderShadow(restCaustic, restBlur)),
      canvasToBlobUrl(renderShadow(1, 1)),
    ]).then((urls) => {
      freeTempCanvases();
      pendingBakes.delete(key);
      if (gen !== bakeGen || urls.some((u) => !u)) {
        if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
          for (const u of urls) {
            if (u) URL.revokeObjectURL(u);
          }
        }
        return null;
      }
      const baked = {
        urls,
        rim: `url("${urls[0]}")`,
        glow: `url("${urls[1]}")`,
        glowPressed: `url("${urls[2]}")`,
        shadow: `url("${urls[3]}")`,
        shadowPressed: `url("${urls[4]}")`,
      };
      bakedLayerCache.set(key, baked);
      return baked;
    });

    pendingBakes.set(key, job);
    return job;
  }

  function makeSpan(className) {
    const el = document.createElement("span");
    el.className = className;
    return el;
  }

  function canAdoptSheets(target) {
    return Boolean(target && "adoptedStyleSheets" in target && typeof CSSStyleSheet === "function");
  }

  function attachSheet(target, cssText, nonce) {
    if (canAdoptSheets(target) && !nonce) {
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(cssText);
        target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
        return {
          setEnabled(on) {
            sheet.disabled = !on;
          },
          remove() {
            target.adoptedStyleSheets = target.adoptedStyleSheets.filter((s) => s !== sheet);
          },
        };
      } catch {
        // Fall through to <style> injection when constructable sheets are blocked.
      }
    }

    const styleEl = document.createElement("style");
    if (nonce) {
      styleEl.nonce = nonce;
    }
    styleEl.textContent = cssText;
    const mountPoint = target === document ? document.head || document.documentElement : target;
    mountPoint.appendChild(styleEl);

    return {
      setEnabled(on) {
        styleEl.disabled = !on;
      },
      remove() {
        styleEl.remove();
      },
    };
  }

  let queuedOptions = null;

  function findScrollableBox(el, cache) {
    if (!el) return null;
    if (cache.has(el)) return cache.get(el);
    const visited = [];
    let found = null;
    for (let node = el; node && node !== document.documentElement && node !== document.body; node = node.parentElement) {
      if (cache.has(node)) {
        found = cache.get(node);
        break;
      }
      visited.push(node);
      if (!node.firstChild) continue;
      const hasV = node.scrollHeight > node.clientHeight && node.offsetWidth > node.clientWidth;
      const hasH = node.scrollWidth > node.clientWidth && node.offsetHeight > node.clientHeight;
      if (hasV || hasH) {
        const rect = node.getBoundingClientRect();
        found = {
          hasV,
          hasH,
          vMinX: rect.left + node.clientLeft + node.clientWidth,
          vMaxX: rect.right,
          hMinY: rect.top + node.clientTop + node.clientHeight,
          hMaxY: rect.bottom,
        };
        break;
      }
    }
    for (let i = 0; i < visited.length; i++) {
      cache.set(visited[i], found);
    }
    return found;
  }

  function createSmokedGlassCursor(initialOptions = {}) {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return null;
    }

    const existing = window[GLOBAL_KEY];
    if (existing) {
      existing.update(initialOptions);
      return existing;
    }

    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const supportsPopover =
      typeof HTMLElement !== "undefined" &&
      "popover" in HTMLElement.prototype &&
      typeof HTMLElement.prototype.showPopover === "function";

    const opts = {
      size: DIAL_RULES.size.fallback,
      light: DIAL_RULES.light.fallback,
      shadow: DIAL_RULES.shadow.fallback,
      frost: DIAL_RULES.frost.fallback,
      glow: DIAL_RULES.glow.fallback,
      autoDetect: true,
      respectCustomUrlCursors: true,
      nonce: "",
      cssUrl: "",
    };

    const host = document.createElement(HOST_TAG);
    host.setAttribute("aria-hidden", "true");
    if (supportsPopover) {
      host.popover = "manual";
    }

    const shadow = host.attachShadow({ mode: "closed" });
    const root = document.createElement("div");
    root.className = "studio-cursor";
    root.dataset.variant = "default";

    const tipEl = document.createElement("div");
    tipEl.className = "cursor-tip";
    const tipScale = makeSpan("cursor-scale");
    const shadowShapeEl = makeSpan("cursor-shadow-shape");
    const glowEl = makeSpan("cursor-glow");
    const bodyEl = makeSpan("cursor-body");
    const faceEl = makeSpan("cursor-face");
    const coreGlowEl = makeSpan("cursor-core-glow");
    const glassDriftEl = makeSpan("glass-drift");
    const shineEl = makeSpan("cursor-shine");
    const rimEl = makeSpan("cursor-rim");
    const overlayEl = makeSpan("cursor-overlay");
    const spinnerEl = makeSpan("cursor-spinner");

    faceEl.append(coreGlowEl, glassDriftEl, shineEl);
    bodyEl.append(faceEl, rimEl, overlayEl, spinnerEl);
    tipScale.append(shadowShapeEl, glowEl, bodyEl);
    tipEl.appendChild(tipScale);
    root.appendChild(tipEl);
    shadow.appendChild(root);

    let shadowStyleHandle = null;
    let docSuppressHandle = null;
    const piercedShadows = new Map();
    let sharedShadowSuppressSheet = null;
    let styleInstalled = false;

    let isDestroyed = false;
    let isPaused = false;
    let isFinePointer = finePointerQuery.matches;
    let reducedMotion = reducedMotionQuery.matches;

    let isAwake = false;
    let isSuppressed = false;
    let isYielded = false;
    let isPressed = false;
    let isHover = false;

    let variantName = "default";
    let pressLockedVariant = null;
    let lastTarget = null;
    let lastTopLayer = null;
    let denyTimer = 0;
    let scrollBoxCache = new WeakMap();
    let activeScrollBox = null;
    let isNativeYield = false;

    let screenW = window.innerWidth;
    let screenH = window.innerHeight;

    let mouseX = 0;
    let mouseY = 0;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let tipDirty = false;
    let pendingTargetSync = false;
    let pendingScrollSync = false;
    let pendingTarget = null;
    let pendingComposedPath = null;
    let pendingButtons = 0;

    let pushX = 0;
    let pushY = 0;
    let lightAngle = DEFAULT_LIGHT_ANGLE;
    let targetAngle = DEFAULT_LIGHT_ANGLE;
    let driftPhase = 0;
    let targetDrift = 0;
    let paintedAngle = NaN;
    let paintedDriftX = NaN;
    let paintedDriftY = NaN;

    let loopId = 0;
    let inTick = false;
    let lastClock = 0;

    function installStyles() {
      if (styleInstalled) {
        return;
      }
      styleInstalled = true;

      if (opts.cssUrl) {
        const linkEl = document.createElement("link");
        linkEl.rel = "stylesheet";
        linkEl.href = opts.cssUrl;
        shadow.appendChild(linkEl);
        shadowStyleHandle = { remove: () => linkEl.remove() };
      } else {
        shadowStyleHandle = attachSheet(shadow, SHADOW_CSS, opts.nonce);
      }

      docSuppressHandle = attachSheet(document, DOC_SUPPRESS_CSS, opts.nonce);
      docSuppressHandle.setEnabled(false);
    }

    function ensureHostMounted() {
      if (!host.isConnected && document.documentElement) {
        document.documentElement.appendChild(host);
      }
    }

    function setPopoverOpen(open) {
      if (!supportsPopover) {
        return;
      }
      try {
        const isOpen = host.matches(":popover-open");
        if (open && !isOpen) {
          host.showPopover();
        } else if (!open && isOpen) {
          host.hidePopover();
        }
      } catch {
        // Ignore if host is momentarily detached or top-layer transition is blocked.
      }
    }

    function bumpTopLayer() {
      if (!supportsPopover || !isAwake) {
        return;
      }
      try {
        if (host.matches(":popover-open")) {
          host.hidePopover();
        }
        host.showPopover();
      } catch {
        // Keep fixed z-index fallback without interrupting input.
      }
    }

    function setSuppressed(on) {
      if (isSuppressed === on) {
        return;
      }
      isSuppressed = on;
      if (docSuppressHandle) {
        docSuppressHandle.setEnabled(on);
      }
      if (sharedShadowSuppressSheet) {
        sharedShadowSuppressSheet.disabled = !on;
      }
      for (const fallbackHandle of piercedShadows.values()) {
        if (fallbackHandle) {
          fallbackHandle.setEnabled(on);
        }
      }
      document.documentElement.classList.toggle("sg-cursor-on", on);
    }

    function pierceHostShadowRoots(path) {
      if (!path) {
        return;
      }
      for (const node of path) {
        if (!(node instanceof ShadowRoot) || node === shadow || piercedShadows.has(node)) {
          continue;
        }
        if (canAdoptSheets(node) && !opts.nonce) {
          if (!sharedShadowSuppressSheet) {
            sharedShadowSuppressSheet = new CSSStyleSheet();
            sharedShadowSuppressSheet.replaceSync(SHADOW_SUPPRESS_CSS);
            sharedShadowSuppressSheet.disabled = !isSuppressed;
          }
          try {
            node.adoptedStyleSheets = [...node.adoptedStyleSheets, sharedShadowSuppressSheet];
            piercedShadows.set(node, null);
            continue;
          } catch {
            // Fall back to scoped <style> if adoptedStyleSheets is restricted.
          }
        }
        const handle = attachSheet(node, SHADOW_SUPPRESS_CSS, opts.nonce);
        handle.setEnabled(isSuppressed);
        piercedShadows.set(node, handle);
      }
    }

    let bakedScale = 0;
    let activeBakeKey = "";
    let prewarmTimer = 0;

    function applyBakedLayers(baked) {
      root.style.setProperty("--rim-img", baked.rim);
      root.style.setProperty("--glow-img", baked.glow);
      root.style.setProperty("--glow-pressed-img", baked.glowPressed);
      root.style.setProperty("--shadow-img", baked.shadow);
      root.style.setProperty("--shadow-pressed-img", baked.shadowPressed);
      root.classList.add("is-baked");
    }

    function schedulePointerPrewarm(scale) {
      if (isDestroyed || prewarmTimer || !supportsCanvasFilter()) return;
      const missing = PREWARM_VARIANTS.filter((name) => {
        const key = bakeCacheKey(name, scale, opts.light, opts.glow);
        return !bakedLayerCache.has(key) && !pendingBakes.has(key);
      });
      if (!missing.length) return;
      const run = () => {
        prewarmTimer = 0;
        if (isDestroyed) return;
        for (const name of missing) {
          const spec = VARIANTS[name];
          const kick = (img) => {
            if (!isDestroyed) {
              bakeVariantLayersAsync(name, spec, scale, opts.light, opts.glow, img);
            }
          };
          const entry = getMaskImage(name, spec, () => {
            if (entry.ready) kick(entry.img);
          });
          if (entry.ready) kick(entry.img);
        }
      };
      if (typeof window.requestIdleCallback === "function") {
        prewarmTimer = window.requestIdleCallback(run, { timeout: 250 });
      } else {
        prewarmTimer = window.setTimeout(run, 120);
      }
    }

    function syncBakedVariant() {
      if (isDestroyed || variantName === "none" || !supportsCanvasFilter()) {
        activeBakeKey = "";
        root.classList.remove("is-baked");
        return;
      }
      const targetVariant = variantName;
      const spec = VARIANTS[targetVariant];
      const dpr = window.devicePixelRatio || 1;
      const scale = Math.min(MAX_BAKE_SCALE, Math.max(1, dpr * opts.size));
      bakedScale = scale;
      const key = bakeCacheKey(targetVariant, scale, opts.light, opts.glow);
      activeBakeKey = key;

      const cached = bakedLayerCache.get(key);
      if (cached) {
        applyBakedLayers(cached);
        if (targetVariant === "default") schedulePointerPrewarm(scale);
        return;
      }

      root.classList.remove("is-baked");

      let maskImg = null;
      if (targetVariant !== "default") {
        if (!spec.mask) return;
        const entry = getMaskImage(targetVariant, spec, () => {
          if (!isDestroyed && variantName === targetVariant) {
            syncBakedVariant();
          }
        });
        if (!entry.ready) return;
        maskImg = entry.img;
      }

      bakeVariantLayersAsync(targetVariant, spec, scale, opts.light, opts.glow, maskImg).then((baked) => {
        if (isDestroyed || !baked || variantName !== targetVariant || activeBakeKey !== key) {
          return;
        }
        applyBakedLayers(baked);
        if (targetVariant === "default") schedulePointerPrewarm(scale);
      });
    }

    function applyVariant(nextVariant) {
      const cleanVariant = hasVariant(nextVariant) ? nextVariant : "default";
      if (variantName === cleanVariant) {
        return;
      }

      variantName = cleanVariant;
      root.dataset.variant = cleanVariant;

      const spec = VARIANTS[cleanVariant];
      const assets = getVariantAssets(cleanVariant, spec);

      root.style.setProperty("--variant-w", `${spec.w}px`);
      root.style.setProperty("--variant-h", `${spec.h}px`);
      root.style.setProperty("--hot-x", `${spec.hx}px`);
      root.style.setProperty("--hot-y", `${spec.hy}px`);
      root.style.setProperty("--shadow-scale", String(spec.shadowScale));
      root.style.setProperty("--variant-mask", assets.mask);
      root.style.setProperty("--variant-overlay", assets.overlay);

      root.classList.toggle("has-overlay", Boolean(spec.overlay));
      root.classList.toggle("has-spinner", Boolean(spec.spinner));
      root.classList.toggle("is-no-lift", Boolean(spec.noLift));

      if (spec.spinner) {
        root.style.setProperty("--spin-x", `${spec.spinner.x}px`);
        root.style.setProperty("--spin-y", `${spec.spinner.y}px`);
        root.style.setProperty("--spin-size", `${spec.spinner.size}px`);
        root.style.setProperty("--spin-cut", spec.spinner.cut);
      }

      syncBakedVariant();

      if (isAwake) {
        paintAura(true);
        startLoop();
      }
    }

    function parseComputedCursor(raw) {
      if (!raw || raw === "auto" || raw === "default") {
        return null;
      }
      if (raw.includes("url(")) {
        if (opts.respectCustomUrlCursors) {
          return "__native__";
        }
        const fallback = raw.split(",").pop().trim();
        return hasVariant(fallback) ? fallback : null;
      }
      return hasVariant(raw) ? raw : null;
    }

    function resolveVariant(el) {
      const globalVariant = document.documentElement.dataset.cursor;
      if (globalVariant && hasVariant(globalVariant)) {
        return globalVariant;
      }

      if (pressLockedVariant) {
        return pressLockedVariant;
      }

      if (!el || !el.closest) {
        return "default";
      }

      const explicit = el.closest("[data-cursor]");
      if (explicit) {
        const requested = explicit.dataset.cursor;
        if (requested && requested !== "auto" && hasVariant(requested)) {
          return requested;
        }
      }

      const styled = el.closest("[style*='cursor']");
      if (styled) {
        const inlineRaw = styled.style.cursor;
        if (hasVariant(inlineRaw)) {
          return inlineRaw;
        }
        const inlineParsed = parseComputedCursor(inlineRaw);
        if (inlineParsed) {
          return inlineParsed;
        }
      }

      if (el.closest(DISABLED_MATCH)) {
        return "not-allowed";
      }

      if (el.closest(TEXT_MATCH)) {
        return "text";
      }

      if (el.closest("[draggable='true']")) {
        return "grab";
      }

      if (el.closest(HOVER_MATCH)) {
        return "pointer";
      }

      return "default";
    }

    function setYielded(nextYielded) {
      if (isYielded === nextYielded) {
        return;
      }
      isYielded = nextYielded;
      root.classList.toggle("is-yielded", nextYielded);
      setSuppressed(isAwake && !nextYielded);
    }

    function syncTarget(rawTarget, force) {
      const el = rawTarget && rawTarget.nodeType === 1 ? rawTarget : rawTarget && rawTarget.parentElement;
      if (!force && el === lastTarget) {
        return;
      }
      lastTarget = el;

      if (el && NATIVE_HANDOFF_TAGS.has(el.tagName)) {
        sleep();
        return;
      }

      if (supportsPopover && el && el.closest) {
        const modal = el.closest("dialog[open], [popover]:popover-open");
        if (modal && modal !== host && modal !== lastTopLayer) {
          lastTopLayer = modal;
          bumpTopLayer();
        } else if (!modal) {
          lastTopLayer = null;
        }
      }

      activeScrollBox = findScrollableBox(el, scrollBoxCache);
      const resolved = resolveVariant(el);
      isNativeYield = resolved === "__native__";
      const onScrollbar =
        activeScrollBox !== null &&
        ((activeScrollBox.hasV && mouseX >= activeScrollBox.vMinX && mouseX <= activeScrollBox.vMaxX) ||
          (activeScrollBox.hasH && mouseY >= activeScrollBox.hMinY && mouseY <= activeScrollBox.hMaxY));
      if (isNativeYield || onScrollbar) {
        setYielded(true);
        return;
      }

      setYielded(false);
      applyVariant(resolved);

      const nextHover =
        variantName === "pointer" ||
        Boolean(el && el.closest && el.closest(HOVER_MATCH));
      if (isHover !== nextHover) {
        isHover = nextHover;
        root.classList.toggle("is-hover", isHover);
        startLoop();
      }
    }

    function triggerDenyShake() {
      if (reducedMotion) {
        return;
      }
      if (denyTimer) {
        window.clearTimeout(denyTimer);
      }
      root.classList.remove("is-denied");
      void root.offsetWidth;
      root.classList.add("is-denied");
      denyTimer = window.setTimeout(() => {
        root.classList.remove("is-denied");
        denyTimer = 0;
      }, DENY_SHAKE_MS);
    }

    function paintTip() {
      tipEl.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    }

    function paintAura(force) {
      if (force || Number.isNaN(paintedAngle) || Math.abs(shortTurn(paintedAngle, lightAngle)) >= AURA_ANGLE_EPS) {
        if (paintedAngle !== lightAngle) {
          paintedAngle = lightAngle;
          shineEl.style.transform = `rotate(${lightAngle.toFixed(3)}rad)`;
        }
      }

      const wave = reducedMotion ? 0 : Math.sin(driftPhase);
      const gx = wave * DRIFT_SPAN_X;
      const gy = wave * DRIFT_SPAN_Y;
      if (
        force ||
        Number.isNaN(paintedDriftX) ||
        Math.abs(gx - paintedDriftX) >= AURA_DRIFT_EPS ||
        Math.abs(gy - paintedDriftY) >= AURA_DRIFT_EPS
      ) {
        if (paintedDriftX !== gx || paintedDriftY !== gy) {
          paintedDriftX = gx;
          paintedDriftY = gy;
          glassDriftEl.style.transform = `translate3d(${gx.toFixed(2)}px, ${gy.toFixed(2)}px, 0)`;
        }
      }
    }

    function computeLightTarget() {
      const toLampX = screenW * LAMP_X_SHARE - mouseX;
      const toLampY = -screenH * LAMP_Y_SHARE - mouseY;
      const lampDist = Math.hypot(toLampX, toLampY) || 1;
      const ux = toLampX / lampDist;
      const uy = toLampY / lampDist;

      const tiltX = reducedMotion ? 0 : pushX * LIGHT_TILT;
      const tiltY = reducedMotion ? 0 : pushY * LIGHT_TILT;
      targetAngle = Math.atan2(uy - tiltY, ux - tiltX);
    }

    function syncPressed(nextPressed) {
      if (isPressed === nextPressed) {
        return;
      }
      isPressed = nextPressed;
      root.classList.toggle("is-pressed", isPressed);
    }

    function tick(now) {
      loopId = 0;
      if (!isAwake) {
        return;
      }

      if (tipDirty) {
        tipDirty = false;
        const stepX = mouseX - lastMouseX;
        const stepY = mouseY - lastMouseY;
        lastMouseX = mouseX;
        lastMouseY = mouseY;

        if (Math.hypot(stepX, stepY) >= TINY_SHAKE) {
          pushX = limit(pushX * 0.55 + stepX * 0.45, -MAX_PUSH, MAX_PUSH);
          pushY = limit(pushY * 0.55 + stepY * 0.45, -MAX_PUSH, MAX_PUSH);
          const stripStep = limit(
            stepX * DRIFT_AXIS_X + stepY * DRIFT_AXIS_Y,
            -MAX_DRIFT_STEP,
            MAX_DRIFT_STEP
          );
          targetDrift += stripStep * DRIFT_PER_DOT;
        }
        paintTip();
      }

      if (pendingTargetSync) {
        pendingTargetSync = false;
        if (pendingComposedPath) {
          pierceHostShadowRoots(pendingComposedPath);
          pendingComposedPath = null;
        }
        syncPressed((pendingButtons & PRIMARY_BUTTON) !== 0);
        inTick = true;
        try {
          syncTarget(pendingTarget, false);
        } finally {
          inTick = false;
        }
        if (!isAwake) {
          return;
        }
      } else if (activeScrollBox && !isNativeYield) {
        const onScrollbar =
          (activeScrollBox.hasV && mouseX >= activeScrollBox.vMinX && mouseX <= activeScrollBox.vMaxX) ||
          (activeScrollBox.hasH && mouseY >= activeScrollBox.hMinY && mouseY <= activeScrollBox.hMaxY);
        if (onScrollbar !== isYielded) {
          setYielded(onScrollbar);
        }
      }

      if (pendingScrollSync) {
        pendingScrollSync = false;
        const under = document.elementFromPoint(mouseX, mouseY);
        if (under) {
          inTick = true;
          try {
            syncTarget(under, true);
          } finally {
            inTick = false;
          }
          if (!isAwake) {
            return;
          }
        }
      }

      const elapsed = Math.min((now - lastClock) / MS_PER_SECOND, MAX_STEP_SECONDS);
      lastClock = now;

      const fade = Math.exp(-SPEED_FADE * elapsed);
      pushX *= fade;
      pushY *= fade;
      if (Math.hypot(pushX, pushY) < REST_GAP) {
        pushX = 0;
        pushY = 0;
      }

      computeLightTarget();

      if (reducedMotion) {
        lightAngle = targetAngle;
        driftPhase = targetDrift;
        paintAura();
        return;
      }

      const lightBlend = 1 - Math.exp(-CHASE_LIGHT * elapsed);
      const driftBlend = 1 - Math.exp(-CHASE_DRIFT * elapsed);

      const turn = shortTurn(lightAngle, targetAngle);
      const dDrift = targetDrift - driftPhase;

      lightAngle += turn * lightBlend;
      driftPhase += dDrift * driftBlend;

      const settled =
        !tipDirty &&
        !pendingTargetSync &&
        !pendingScrollSync &&
        pushX === 0 &&
        pushY === 0 &&
        Math.abs(turn) < REST_TURN &&
        Math.abs(dDrift) < REST_TURN;

      if (settled) {
        lightAngle = targetAngle;
        driftPhase = targetDrift % FULL_TURN;
        targetDrift = driftPhase;
        paintAura(true);
        return;
      }

      paintAura(false);
      if (!loopId) {
        loopId = window.requestAnimationFrame(tick);
      }
    }

    function startLoop() {
      if (!isAwake || loopId || inTick) {
        return;
      }
      lastClock = performance.now();
      loopId = window.requestAnimationFrame(tick);
    }

    function wake(x, y) {
      if (isPaused || !isFinePointer) {
        return;
      }
      if (document.fullscreenElement && !document.fullscreenElement.contains(host)) {
        return;
      }

      ensureHostMounted();
      setPopoverOpen(true);

      isAwake = true;
      mouseX = x;
      mouseY = y;
      lastMouseX = x;
      lastMouseY = y;
      pushX = 0;
      pushY = 0;

      computeLightTarget();
      lightAngle = targetAngle;
      driftPhase = targetDrift;
      paintedAngle = NaN;
      paintedDriftX = NaN;
      paintedDriftY = NaN;

      syncBakedVariant();
      paintTip();
      paintAura(true);
      root.classList.add("is-awake");
      setSuppressed(!isYielded);
    }

    function sleep() {
      if (!isAwake) {
        return;
      }
      isAwake = false;
      tipDirty = false;
      pendingTargetSync = false;
      pendingScrollSync = false;
      pendingComposedPath = null;
      if (loopId) {
        window.cancelAnimationFrame(loopId);
        loopId = 0;
      }
      if (denyTimer) {
        window.clearTimeout(denyTimer);
        denyTimer = 0;
      }
      isPressed = false;
      isHover = false;
      isYielded = false;
      isNativeYield = false;
      pressLockedVariant = null;
      lastTarget = null;
      pendingTarget = null;
      lastTopLayer = null;
      scrollBoxCache = new WeakMap();
      activeScrollBox = null;
      pushX = 0;
      pushY = 0;
      root.classList.remove("is-awake", "is-pressed", "is-hover", "is-denied", "is-yielded");
      setSuppressed(false);
      setPopoverOpen(false);
    }

    function isRealMouse(event) {
      return !event.pointerType || event.pointerType === "mouse";
    }

    function deepTarget(event) {
      const raw = event.target;
      if (raw && raw.shadowRoot && typeof event.composedPath === "function") {
        const path = event.composedPath();
        return { target: path.length ? path[0] : raw, path };
      }
      return { target: raw, path: null };
    }

    function onMove(event) {
      if (isPaused || !isFinePointer || !isRealMouse(event)) {
        sleep();
        return;
      }

      const rawTarget = event.target;
      if (rawTarget && NATIVE_HANDOFF_TAGS.has(rawTarget.tagName)) {
        sleep();
        return;
      }

      mouseX = event.clientX;
      mouseY = event.clientY;
      pendingButtons = event.buttons;

      if (!isAwake) {
        const { target, path } = deepTarget(event);
        if (target && NATIVE_HANDOFF_TAGS.has(target.tagName)) {
          return;
        }
        wake(mouseX, mouseY);
        if (!isAwake) {
          return;
        }
        pendingTarget = target;
        if (path) {
          pierceHostShadowRoots(path);
        }
        syncPressed((pendingButtons & PRIMARY_BUTTON) !== 0);
        syncTarget(target, true);
        return;
      }

      if (rawTarget !== pendingTarget || (rawTarget && rawTarget.shadowRoot)) {
        const { target, path } = deepTarget(event);
        if (target && NATIVE_HANDOFF_TAGS.has(target.tagName)) {
          sleep();
          return;
        }
        pendingTarget = target;
        pendingComposedPath = path;
        pendingTargetSync = true;
      } else if (((pendingButtons & PRIMARY_BUTTON) !== 0) !== isPressed) {
        pendingTargetSync = true;
      }

      tipDirty = true;
      startLoop();
    }

    function onDown(event) {
      if (isPaused || !isFinePointer || !isRealMouse(event)) {
        sleep();
        return;
      }

      const { target, path } = deepTarget(event);
      if (!isAwake) {
        wake(event.clientX, event.clientY);
        if (!isAwake) {
          return;
        }
      }

      pierceHostShadowRoots(path);
      syncTarget(target, true);
      if (!isAwake || isYielded) {
        return;
      }

      const pressed = (event.buttons & PRIMARY_BUTTON) !== 0;
      syncPressed(pressed);
      if (pressed) {
        if (variantName === "grab") {
          pressLockedVariant = "grabbing";
          applyVariant("grabbing");
        } else if (VARIANTS[variantName].dragLock) {
          pressLockedVariant = variantName;
        } else if (variantName === "not-allowed") {
          triggerDenyShake();
        }
      }
    }

    function onUp(event) {
      if (!isRealMouse(event)) {
        return;
      }
      syncPressed((event.buttons & PRIMARY_BUTTON) !== 0);
      if (pressLockedVariant) {
        pressLockedVariant = null;
        const { target } = deepTarget(event);
        syncTarget(target, true);
      }
    }

    function sync() {
      scrollBoxCache = new WeakMap();
      if (!isAwake) {
        return instance;
      }
      pendingScrollSync = true;
      startLoop();
      return instance;
    }

    function onScroll() {
      scrollBoxCache = new WeakMap();
      if (!isAwake) {
        return;
      }
      pendingScrollSync = true;
      startLoop();
    }

    function onToggle(event) {
      if (isAwake && event.newState === "open" && event.target !== host) {
        bumpTopLayer();
      }
    }

    function onFullscreenChange() {
      if (document.fullscreenElement && !document.fullscreenElement.contains(host)) {
        sleep();
      }
    }

    function onVisibilityChange() {
      if (document.hidden) {
        sleep();
      }
    }

    function onResize() {
      scrollBoxCache = new WeakMap();
      screenW = window.innerWidth;
      screenH = window.innerHeight;
      const nextScale = Math.min(MAX_BAKE_SCALE, Math.max(1, (window.devicePixelRatio || 1) * opts.size));
      if (Math.abs(nextScale - bakedScale) > 0.05) {
        if (bakedScale > 0) revokeBakedCache();
        syncBakedVariant();
      }
      startLoop();
    }

    function onFinePointerChange(event) {
      isFinePointer = event.matches;
      if (!isFinePointer) {
        sleep();
      }
    }

    function onReducedMotionChange(event) {
      reducedMotion = event.matches;
      startLoop();
    }

    function update(nextOptions = {}) {
      if (isDestroyed || !nextOptions || typeof nextOptions !== "object") {
        return instance;
      }

      for (const name of Object.keys(DIAL_RULES)) {
        if (nextOptions[name] === undefined) {
          continue;
        }
        const rule = DIAL_RULES[name];
        const parsed = Number(nextOptions[name]);
        opts[name] = Number.isFinite(parsed) ? limit(parsed, rule.min, rule.max) : rule.fallback;
        root.style.setProperty(rule.prop, String(opts[name]));
      }

      if (typeof nextOptions.autoDetect === "boolean") {
        opts.autoDetect = nextOptions.autoDetect;
      }
      if (typeof nextOptions.respectCustomUrlCursors === "boolean") {
        opts.respectCustomUrlCursors = nextOptions.respectCustomUrlCursors;
      }
      if (!styleInstalled) {
        if (typeof nextOptions.nonce === "string") {
          opts.nonce = nextOptions.nonce;
        }
        if (typeof nextOptions.cssUrl === "string") {
          opts.cssUrl = nextOptions.cssUrl;
        }
      }

      if (isAwake) {
        syncBakedVariant();
        paintAura(true);
        startLoop();
      }
      return instance;
    }

    function pause() {
      if (isDestroyed) {
        return instance;
      }
      isPaused = true;
      sleep();
      return instance;
    }

    function resume() {
      if (isDestroyed) {
        return instance;
      }
      isPaused = false;
      return instance;
    }

    function destroy() {
      if (isDestroyed) {
        return;
      }
      isDestroyed = true;
      sleep();

      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", sleep);
      window.removeEventListener("blur", sleep);
      window.removeEventListener("resize", onResize);

      document.documentElement.removeEventListener("pointerleave", sleep);
      document.removeEventListener("contextmenu", sleep);
      document.removeEventListener("dragstart", sleep);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);

      finePointerQuery.removeEventListener("change", onFinePointerChange);
      reducedMotionQuery.removeEventListener("change", onReducedMotionChange);

      for (const [shadowNode, handle] of piercedShadows.entries()) {
        if (handle) {
          handle.remove();
        } else if (sharedShadowSuppressSheet && shadowNode.adoptedStyleSheets) {
          shadowNode.adoptedStyleSheets = shadowNode.adoptedStyleSheets.filter(
            (s) => s !== sharedShadowSuppressSheet
          );
        }
      }
      piercedShadows.clear();

      if (prewarmTimer) {
        if (typeof window.cancelIdleCallback === "function") {
          window.cancelIdleCallback(prewarmTimer);
        } else {
          window.clearTimeout(prewarmTimer);
        }
        prewarmTimer = 0;
      }
      revokeBakedCache();

      if (docSuppressHandle) {
        docSuppressHandle.remove();
      }
      if (shadowStyleHandle) {
        shadowStyleHandle.remove();
      }
      host.remove();

      if (window[GLOBAL_KEY] === instance) {
        delete window[GLOBAL_KEY];
      }
    }

    const instance = {
      update,
      sync,
      pause,
      resume,
      destroy,
    };

    for (const name of Object.keys(DIAL_RULES)) {
      root.style.setProperty(DIAL_RULES[name].prop, String(opts[name]));
    }
    update(initialOptions);
    if (queuedOptions) {
      update(queuedOptions);
      queuedOptions = null;
    }
    installStyles();
    ensureHostMounted();

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true, capture: true });
    window.addEventListener("pointerup", onUp, { passive: true, capture: true });
    window.addEventListener("pointercancel", sleep, { passive: true });
    window.addEventListener("blur", sleep);
    window.addEventListener("resize", onResize, { passive: true });

    document.documentElement.addEventListener("pointerleave", sleep);
    document.addEventListener("contextmenu", sleep);
    document.addEventListener("dragstart", sleep);
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    document.addEventListener("toggle", onToggle, true);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);

    finePointerQuery.addEventListener("change", onFinePointerChange);
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);

    window[GLOBAL_KEY] = instance;
    return instance;
  }

  function parseScriptOptions(scriptEl) {
    if (!scriptEl) {
      return {};
    }
    const ds = scriptEl.dataset || {};
    const parsed = {};

    for (const name of Object.keys(DIAL_RULES)) {
      if (ds[name] !== undefined) {
        parsed[name] = Number(ds[name]);
      }
    }
    if (ds.autoDetect !== undefined) {
      parsed.autoDetect = ds.autoDetect !== "false";
    }
    if (ds.respectUrl !== undefined) {
      parsed.respectCustomUrlCursors = ds.respectUrl !== "false";
    }
    if (ds.cssUrl) {
      parsed.cssUrl = ds.cssUrl;
    }
    const nonce = ds.nonce || scriptEl.nonce || "";
    if (nonce) {
      parsed.nonce = nonce;
    }
    return parsed;
  }

  const api = {
    init: createSmokedGlassCursor,
    getInstance() {
      return typeof window !== "undefined" ? window[GLOBAL_KEY] || null : null;
    },
    update(options) {
      const inst = api.getInstance();
      if (inst) {
        return inst.update(options);
      }
      if (options && typeof options === "object") {
        queuedOptions = Object.assign(queuedOptions || {}, options);
      }
      return null;
    },
    sync() {
      const inst = api.getInstance();
      return inst ? inst.sync() : null;
    },
    pause() {
      const inst = api.getInstance();
      return inst ? inst.pause() : null;
    },
    resume() {
      const inst = api.getInstance();
      return inst ? inst.resume() : null;
    },
    destroy() {
      const inst = api.getInstance();
      if (inst) {
        inst.destroy();
      }
    },
  };

  if (typeof window !== "undefined") {
    window.SmokedGlassCursor = api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (CURRENT_SCRIPT && (!CURRENT_SCRIPT.dataset || CURRENT_SCRIPT.dataset.auto !== "false")) {
    const boot = () => createSmokedGlassCursor(parseScriptOptions(CURRENT_SCRIPT));
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }
})();