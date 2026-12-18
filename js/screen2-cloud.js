const SOURCE_URL = "./assests/orbs.txt";
const PRESET_MARKER = "ParticleFX.mount(null,";
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const CLOUD_MAX = 4095;
const CLOUD_SPAN = 3;
const CLOUD_HALF = 1.5;

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const LUT_SIZE = 4096;
const LUT_MASK = LUT_SIZE - 1;
const LUT_SCALE = LUT_SIZE / TAU;
const SIN = new Float32Array(LUT_SIZE);
const COS = new Float32Array(LUT_SIZE);
for (let k = 0; k < LUT_SIZE; k++) {
  SIN[k] = Math.sin(k / LUT_SCALE);
  COS[k] = Math.cos(k / LUT_SCALE);
}

const CAM_DIST = 3.4;
const MIN_DEPTH = 0.2;
const BASE_SCALE = 0.42;
const SHADE_SHIFT = 7;
const SHADE_LEVELS = 1 << SHADE_SHIFT;
const SHADE_MAX = SHADE_LEVELS - 1;
const DEPTH_RANGE = 0.35;
const NEAR_DEPTH = 0.62;
const MIN_FADE = 0.28;
const SPLAT_GAIN = 2;
const PALETTE_SIZE = 256;
const COLOR_RADIUS = 1.3;
const LUMA_R = 0.299;
const LUMA_G = 0.587;
const LUMA_B = 0.114;
const NORMAL_EPS = 1e-6;
const FLAT_RATIO = 0.38;
const DOME_LIFT = 0.72;
const DOME_CURVE = 0.45;
const DOME_MIN_LIFT = 0.2;
const OCT_SIZE = 48;
const OCT_TEXELS = OCT_SIZE * OCT_SIZE;
const DENS_N = 24;
const DENS_CELLS = DENS_N * DENS_N * DENS_N;
const LINK_SAMPLE = 280;
const LINK_MAX_PER_PT = 3;
const LINK_MAX_SEGS = LINK_SAMPLE * LINK_MAX_PER_PT;
const LINK_SPAN = 0.16;
const MAX_EMITTERS = 16;
const MAX_DT = 0.05;
const DPR_CAP = 1.5;
const MAX_PIXELS = 1600000;
const MIN_SIDE = 16;
const MIN_COUNT = 200;
const FRAME_SLACK = 1.5;
const SCAN_CUTOFF_SIGMA = 3.2;
const EXP_LUT_SIZE = 1024;
const EXP_LUT_SCALE = (EXP_LUT_SIZE - 1) / SCAN_CUTOFF_SIGMA;
const ACES_LUT_SIZE = 1024;
const ACES_MAX_V = 12;
const ACES_LUT_SCALE = (ACES_LUT_SIZE - 1) / ACES_MAX_V;
const TRAIL_HISTORY = 18;
const TRAIL_PAD_PX = 2;

const TIERS = {
  potato: { scale: 0.5, fps: 30, count: 0.5, smooth: false },
  normal: { scale: 0.75, fps: 60, count: 1, smooth: true },
  ultra: { scale: 1, fps: 60, count: 1, smooth: true }
};

const DEFAULT_STOPS = ["#ffffff", "#ffffff", "#ffffff"];

const OCT_NX = new Float32Array(OCT_TEXELS);
const OCT_NY = new Float32Array(OCT_TEXELS);
const OCT_NZ = new Float32Array(OCT_TEXELS);
for (let j = 0; j < OCT_SIZE; j++) {
  const v = ((j + 0.5) / OCT_SIZE) * 2 - 1;
  for (let i = 0; i < OCT_SIZE; i++) {
    const u = ((i + 0.5) / OCT_SIZE) * 2 - 1;
    let nz = 1 - Math.abs(u) - Math.abs(v);
    let nx = u;
    let ny = v;
    if (nz < 0) {
      nx = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1);
      ny = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1);
    }
    const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
    const idx = j * OCT_SIZE + i;
    OCT_NX[idx] = nx * inv;
    OCT_NY[idx] = ny * inv;
    OCT_NZ[idx] = nz * inv;
  }
}

const B64_LUT = new Int8Array(128).fill(-1);
for (let k = 0; k < B64.length; k++) B64_LUT[B64.charCodeAt(k)] = k;

const EXP_LUT = new Float32Array(EXP_LUT_SIZE);
for (let k = 0; k < EXP_LUT_SIZE; k++) {
  const u = k / EXP_LUT_SCALE;
  EXP_LUT[k] = Math.exp(-u * u);
}

const ACES_LUT = new Float32Array(ACES_LUT_SIZE);
for (let k = 0; k < ACES_LUT_SIZE; k++) {
  ACES_LUT[k] = evalAces(k / ACES_LUT_SCALE);
}

let cachedData = null;
let sharedDensA = null;
let sharedDensB = null;

function hexToGray(hex) {
  const v = parseInt(String(hex).slice(1), 16);
  if (!isFinite(v)) return 255;
  const g = Math.round(LUMA_R * ((v >> 16) & 255) + LUMA_G * ((v >> 8) & 255) + LUMA_B * (v & 255));
  return Math.max(0, Math.min(255, g));
}

function normalizeStops(stops) {
  if (Array.isArray(stops) && stops.length) return stops;
  if (stops && typeof stops === "object") {
    const list = Object.keys(stops)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => stops[k])
      .filter((v) => typeof v === "string");
    if (list.length) return list;
  }
  return DEFAULT_STOPS;
}

function decodeCloud(raw) {
  const str = String(raw || "");
  const count = Math.floor(str.length / 6);
  const pts = new Float32Array(count * 3);
  const at = (k) => {
    const c = str.charCodeAt(k);
    return c < 128 ? B64_LUT[c] : -1;
  };
  let valid = 0;
  for (let i = 0; i < count; i++) {
    const off = i * 6;
    const a0 = at(off);
    const a1 = at(off + 1);
    const b0 = at(off + 2);
    const b1 = at(off + 3);
    const c0 = at(off + 4);
    const c1 = at(off + 5);
    if (a0 < 0 || a1 < 0 || b0 < 0 || b1 < 0 || c0 < 0 || c1 < 0) continue;
    pts[valid * 3] = (((a0 << 6) | a1) / CLOUD_MAX) * CLOUD_SPAN - CLOUD_HALF;
    pts[valid * 3 + 1] = (((b0 << 6) | b1) / CLOUD_MAX) * CLOUD_SPAN - CLOUD_HALF;
    pts[valid * 3 + 2] = (((c0 << 6) | c1) / CLOUD_MAX) * CLOUD_SPAN - CLOUD_HALF;
    valid++;
  }
  return { pts, count: valid };
}

function parsePresetFromSource(raw) {
  const trimmed = raw.trim();
  let preset;
  if (trimmed.startsWith("{")) {
    preset = JSON.parse(trimmed);
  } else {
    const markerIdx = raw.lastIndexOf(PRESET_MARKER);
    if (markerIdx === -1) throw new Error("Cloud preset marker not found");
    const jsonStart = raw.indexOf("{", markerIdx + PRESET_MARKER.length);
    const jsonEnd = raw.lastIndexOf(");");
    if (jsonStart === -1 || jsonEnd <= jsonStart) throw new Error("Invalid cloud preset payload");
    preset = JSON.parse(raw.slice(jsonStart, jsonEnd));
  }
  const cloud = decodeCloud(preset.cloud);
  return { preset, cloud, bakedCache: new Map() };
}

function buildBakedGeometry(cloud, n, colorMode, linkStep) {
  const pts = cloud.pts;
  const total = cloud.count;
  const maxUnique = Math.min(n, total > 0 ? total : 1);
  const px = new Float32Array(maxUnique);
  const py = new Float32Array(maxUnique);
  const pz = new Float32Array(maxUnique);
  const pc = new Uint8Array(maxUnique);
  const weight = new Uint16Array(maxUnique);
  const linkHits = new Uint8Array(maxUnique);

  let u = 0;
  let lastSrc = -1;
  for (let i = 0; i < n; i++) {
    const src = total > 0 ? Math.floor((i * total) / n) % total : 0;
    const isLink = linkStep > 0 && i % linkStep === 0;
    if (u > 0 && src === lastSrc) {
      weight[u - 1]++;
      if (isLink) linkHits[u - 1]++;
      continue;
    }
    lastSrc = src;
    if (total > 0) {
      const off3 = src * 3;
      px[u] = pts[off3];
      py[u] = pts[off3 + 1];
      pz[u] = pts[off3 + 2];
    }
    let t;
    if (colorMode === "radius") t = Math.hypot(px[u], py[u], pz[u]) / COLOR_RADIUS;
    else if (colorMode === "height") t = (py[u] + 1) / 2;
    else if (colorMode === "angle") t = Math.atan2(pz[u], px[u]) / TAU + 0.5;
    else t = i / n;
    pc[u] = Math.max(0, Math.min(255, (t * 255) | 0));
    weight[u] = 1;
    linkHits[u] = isLink ? 1 : 0;
    u++;
  }

  const normX = new Float32Array(u);
  const normY = new Float32Array(u);
  const normZ = new Float32Array(u);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < u; i++) {
    if (px[i] < minX) minX = px[i];
    if (px[i] > maxX) maxX = px[i];
    if (py[i] < minY) minY = py[i];
    if (py[i] > maxY) maxY = py[i];
    if (pz[i] < minZ) minZ = pz[i];
    if (pz[i] > maxZ) maxZ = pz[i];
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, NORMAL_EPS);
  const flatZ = (maxZ - minZ) / maxSpan < FLAT_RATIO;
  const flatY = (maxY - minY) / maxSpan < FLAT_RATIO;

  if (!flatZ && !flatY) {
    if (!sharedDensA) {
      sharedDensA = new Float32Array(DENS_CELLS);
      sharedDensB = new Float32Array(DENS_CELLS);
    }
    sharedDensA.fill(0);
    const span = maxSpan * 1.15;
    const invSpan = (DENS_N - 3) / span;
    const half = span * 0.5;
    const ox0 = cx - half;
    const oy0 = cy - half;
    const oz0 = cz - half;
    const strideZ = DENS_N * DENS_N;

    for (let i = 0; i < u; i++) {
      const gx = Math.max(1, Math.min(DENS_N - 2, ((px[i] - ox0) * invSpan + 1) | 0));
      const gy = Math.max(1, Math.min(DENS_N - 2, ((py[i] - oy0) * invSpan + 1) | 0));
      const gz = Math.max(1, Math.min(DENS_N - 2, ((pz[i] - oz0) * invSpan + 1) | 0));
      sharedDensA[gz * strideZ + gy * DENS_N + gx] += weight[i];
    }
    for (let z = 1; z < DENS_N - 1; z++) {
      const zo = z * strideZ;
      for (let y = 1; y < DENS_N - 1; y++) {
        const row = zo + y * DENS_N;
        for (let x = 1; x < DENS_N - 1; x++) {
          sharedDensB[row + x] = sharedDensA[row + x - 1] + sharedDensA[row + x] * 2 + sharedDensA[row + x + 1];
        }
      }
    }
    for (let z = 1; z < DENS_N - 1; z++) {
      const zo = z * strideZ;
      for (let y = 1; y < DENS_N - 1; y++) {
        const row = zo + y * DENS_N;
        for (let x = 1; x < DENS_N - 1; x++) {
          sharedDensA[row + x] = sharedDensB[row + x - DENS_N] + sharedDensB[row + x] * 2 + sharedDensB[row + x + DENS_N];
        }
      }
    }
    for (let z = 1; z < DENS_N - 1; z++) {
      const zo = z * strideZ;
      for (let y = 1; y < DENS_N - 1; y++) {
        const row = zo + y * DENS_N;
        for (let x = 1; x < DENS_N - 1; x++) {
          sharedDensB[row + x] = sharedDensA[row + x - strideZ] + sharedDensA[row + x] * 2 + sharedDensA[row + x + strideZ];
        }
      }
    }
    for (let i = 0; i < u; i++) {
      const gx = Math.max(1, Math.min(DENS_N - 2, ((px[i] - ox0) * invSpan + 1) | 0));
      const gy = Math.max(1, Math.min(DENS_N - 2, ((py[i] - oy0) * invSpan + 1) | 0));
      const gz = Math.max(1, Math.min(DENS_N - 2, ((pz[i] - oz0) * invSpan + 1) | 0));
      const cell = gz * strideZ + gy * DENS_N + gx;
      let nx = sharedDensB[cell - 1] - sharedDensB[cell + 1];
      let ny = sharedDensB[cell - DENS_N] - sharedDensB[cell + DENS_N];
      let nz = sharedDensB[cell - strideZ] - sharedDensB[cell + strideZ];
      let len = Math.hypot(nx, ny, nz);
      if (len < 1e-4) {
        nx = px[i] - cx;
        ny = py[i] - cy;
        nz = pz[i] - cz;
        len = Math.hypot(nx, ny, nz);
      }
      if (len > NORMAL_EPS) {
        normX[i] = nx / len;
        normY[i] = ny / len;
        normZ[i] = nz / len;
      } else {
        normX[i] = 0;
        normY[i] = 1;
        normZ[i] = 0;
      }
    }
  } else {
    for (let i = 0; i < u; i++) {
      let nx = px[i] - cx;
      let ny = py[i] - cy;
      let nz = pz[i] - cz;
      if (flatZ) {
        const r2 = (nx * nx + ny * ny) / (maxSpan * maxSpan * 0.25 + NORMAL_EPS);
        nz += Math.max(DOME_MIN_LIFT, DOME_LIFT * (1 - r2 * DOME_CURVE)) * maxSpan * 0.5;
      } else if (flatY) {
        const r2 = (nx * nx + nz * nz) / (maxSpan * maxSpan * 0.25 + NORMAL_EPS);
        ny += Math.max(DOME_MIN_LIFT, DOME_LIFT * (1 - r2 * DOME_CURVE)) * maxSpan * 0.5;
      }
      const len = Math.hypot(nx, ny, nz);
      if (len > NORMAL_EPS) {
        normX[i] = nx / len;
        normY[i] = ny / len;
        normZ[i] = nz / len;
      } else {
        normX[i] = 0;
        normY[i] = 1;
        normZ[i] = 0;
      }
    }
  }

  return {
    count: u,
    px: px.subarray(0, u),
    py: py.subarray(0, u),
    pz: pz.subarray(0, u),
    pc: pc.subarray(0, u),
    weight: weight.subarray(0, u),
    linkHits: linkHits.subarray(0, u),
    normX,
    normY,
    normZ
  };
}

function ensureBakedGeometry(cloud, bakedCache, n, colorMode, links) {
  const linkStep = links > 0.01 ? Math.max(1, (n / LINK_SAMPLE) | 0) : 0;
  const key = `${n}:${colorMode}:${linkStep}`;
  let geom = bakedCache.get(key);
  if (!geom) {
    geom = buildBakedGeometry(cloud, n, colorMode, linkStep);
    bakedCache.set(key, geom);
  }
  return geom;
}

async function loadCloudData(signal) {
  if (cachedData) return cachedData;
  const res = await fetch(SOURCE_URL, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const parsed = parsePresetFromSource(await res.text());
  cachedData = parsed;
  return parsed;
}

export function prefetchScreen2Cloud() {
  loadCloudData()
    .then(({ preset, cloud, bakedCache }) => {
      const quality = preset.render?.quality || "potato";
      const tier = TIERS[quality] || TIERS.normal;
      const baseCount = Math.max(MIN_COUNT, preset.count || 8000);
      const n = Math.max(MIN_COUNT, Math.round(baseCount * tier.count));
      ensureBakedGeometry(cloud, bakedCache, n, preset.color?.mode || "radius", preset.render?.links || 0);
    })
    .catch(() => {});
}

function evalAces(v) {
  if (v <= 0) return 0;
  const out = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14);
  return out < 0 ? 0 : out > 1 ? 1 : out;
}

function createRenderer(host, preset, cloud, bakedCache, opts = {}) {
  const externalTick = !!opts.externalTick;
  const baseSize = opts.baseSize > 0 ? opts.baseSize : 0;
  const motion = Object.assign({ speed: 1, spin: 0.25, yaw: 0, tilt: 0 }, preset.motion);
  const render = Object.assign(
    {
      transparent: true,
      trail: 0.21,
      size: 1,
      zoom: 0.82,
      x: 0,
      y: 0,
      z: 0.3,
      smooth: true,
      contrast: 1,
      gamma: 1,
      links: 0,
      quality: "potato",
      auto: true
    },
    preset.render,
    { x: 0, y: 0 }
  );
  const light = Object.assign(
    {
      on: true,
      exposure: 1,
      yaw: 0,
      pitch: 0,
      speed: 1,
      specPower: 14,
      specular: 0.45,
      rim: 0.55,
      rimPower: 2.2,
      sky: 0.25,
      ground: 0.14,
      horizon: 0,
      rig: []
    },
    preset.light
  );
  const colorMode = preset.color?.mode || "radius";
  const stops = normalizeStops(preset.color?.stops).map(hexToGray);
  const baseCount = Math.max(MIN_COUNT, preset.count || 8000);
  const tier = TIERS[render.quality] || TIERS.normal;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const off = document.createElement("canvas");
  const octx = off.getContext("2d");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lut = new Uint32Array(PALETTE_SIZE * SHADE_LEVELS);
  const uniformAlpha = new Uint8Array(SHADE_LEVELS);
  let isUniformColor = false;
  const octHdr = new Float32Array(OCT_TEXELS);
  const octTone = new Float32Array(OCT_TEXELS);
  const linkX = new Float32Array(LINK_SAMPLE);
  const linkY = new Float32Array(LINK_SAMPLE);
  const linkBucketCount = Math.max(1, Math.min(64, Math.ceil(0.28 * Math.max(0, render.links) * 255)));
  const linkBucketStyles = new Array(linkBucketCount + 1);
  for (let b = 1; b <= linkBucketCount; b++) {
    linkBucketStyles[b] = `rgba(230,230,230,${(b / 255).toFixed(3)})`;
  }
  const bucketHead = new Int16Array(linkBucketCount + 1);
  const segX1 = new Float32Array(LINK_MAX_SEGS);
  const segY1 = new Float32Array(LINK_MAX_SEGS);
  const segX2 = new Float32Array(LINK_MAX_SEGS);
  const segY2 = new Float32Array(LINK_MAX_SEGS);
  const segNext = new Int16Array(LINK_MAX_SEGS);

  const histMinX = new Int16Array(TRAIL_HISTORY);
  const histMinY = new Int16Array(TRAIL_HISTORY);
  const histMaxX = new Int16Array(TRAIL_HISTORY);
  const histMaxY = new Int16Array(TRAIL_HISTORY);
  let histPos = 0;

  const dirType = new Uint8Array(MAX_EMITTERS);
  const dirX = new Float32Array(MAX_EMITTERS);
  const dirY = new Float32Array(MAX_EMITTERS);
  const dirZ = new Float32Array(MAX_EMITTERS);
  const dirInt = new Float32Array(MAX_EMITTERS);
  const dirWrap = new Float32Array(MAX_EMITTERS);
  const dirSpec = new Float32Array(MAX_EMITTERS);
  const dirSpan = new Float32Array(MAX_EMITTERS);

  const spX = new Float32Array(MAX_EMITTERS);
  const spDx = new Float32Array(MAX_EMITTERS);
  const spDy = new Float32Array(MAX_EMITTERS);
  const spDz = new Float32Array(MAX_EMITTERS);
  const spInt = new Float32Array(MAX_EMITTERS);
  const spThick = new Float32Array(MAX_EMITTERS);
  const scanEmitters = [];

  let px = null;
  let py = null;
  let pz = null;
  let pc = null;
  let weight = null;
  let linkHits = null;
  let normX = null;
  let normY = null;
  let normZ = null;

  let n = 0;
  let uniqueCount = 0;
  let rw = 0;
  let rh = 0;
  let image = null;
  let buf = null;
  let prevMinY = 0;
  let prevMaxY = -1;
  const trailFill = render.trail > 0.005 ? "rgba(0,0,0," + (1 - render.trail).toFixed(3) + ")" : "";
  const hasTilt = Math.abs(motion.tilt) > 1e-6;
  let dirCount = 0;
  let spCount = 0;
  let lightTime = 0;
  let yaw = 0;
  let raf = 0;
  let last = 0;
  let playing = true;
  let visible = !document.hidden;
  let intersecting = true;

  function resetTrailHistory() {
    histMinX.fill(0);
    histMinY.fill(0);
    histMaxX.fill(-1);
    histMaxY.fill(-1);
    histPos = 0;
  }

  function buildLut() {
    const lastIdx = stops.length - 1;
    const contrast = Math.max(0.2, Math.min(3, render.contrast || 1));
    const gamma = Math.max(0.25, Math.min(3, render.gamma || 1));
    const invGamma = 1 / gamma;
    const firstStop = stops[0];
    isUniformColor = stops.every((g) => g === firstStop);
    const shadeCurve = new Float32Array(SHADE_LEVELS);
    for (let sh = 0; sh < SHADE_LEVELS; sh++) {
      let k = Math.pow(sh / SHADE_MAX, invGamma);
      k = Math.max(0, Math.min(1, (k - 0.5) * contrast + 0.5));
      shadeCurve[sh] = k;
      uniformAlpha[sh] = Math.round(Math.max(0, Math.min(255, firstStop * k)));
    }
    if (isUniformColor) return;
    for (let c = 0; c < PALETTE_SIZE; c++) {
      const u = (c / (PALETTE_SIZE - 1)) * lastIdx;
      const i0 = Math.min(lastIdx, u | 0);
      const i1 = Math.min(lastIdx, i0 + 1);
      const f = u - i0;
      const g = stops[i0] + (stops[i1] - stops[i0]) * f;
      for (let sh = 0; sh < SHADE_LEVELS; sh++) {
        const v = Math.round(Math.max(0, Math.min(255, g * shadeCurve[sh])));
        lut[(c << SHADE_SHIFT) | sh] = ((v & 255) << 24) | 0x00ffffff;
      }
    }
  }

  function prepareLights() {
    dirCount = 0;
    spCount = 0;
    scanEmitters.length = 0;
    if (!light.on || !Array.isArray(light.rig)) return;

    const hasSolo = light.rig.some((e) => e.solo && e.on !== false);
    for (let i = 0; i < light.rig.length && i < MAX_EMITTERS; i++) {
      const e = light.rig[i];
      if (e.on === false || (hasSolo && !e.solo) || Math.abs(e.intensity) < 1e-4) continue;
      const az = (e.az || 0) + light.yaw;
      const el = (e.el || 0) * HALF_PI + light.pitch;
      const ce = Math.cos(el);
      const lx = Math.sin(az) * ce;
      const ly = Math.sin(el);
      const lz = Math.cos(az) * ce;

      if (e.type === "dir" || e.type === "strip" || e.type === "ring") {
        dirType[dirCount] = e.type === "dir" ? 0 : e.type === "strip" ? 1 : 2;
        dirX[dirCount] = lx;
        dirY[dirCount] = ly;
        dirZ[dirCount] = lz;
        dirInt[dirCount] = e.intensity;
        dirWrap[dirCount] = e.wrap ?? 0.35;
        dirSpec[dirCount] = e.spec ?? 1;
        dirSpan[dirCount] = e.span ?? 0.8;
        dirCount++;
      } else if (e.type === "scan") {
        spX[spCount] = e.x ?? 0;
        spDx[spCount] = lx;
        spDy[spCount] = ly;
        spDz[spCount] = lz;
        spInt[spCount] = e.intensity;
        spThick[spCount] = e.thick ?? 0.18;
        scanEmitters.push({
          slot: spCount,
          x: e.x ?? 0,
          moving: e.motion === "scan",
          rate: e.rate ?? 0.3,
          amp: e.amp ?? 0.45,
          phase: e.phase ?? 0
        });
        spCount++;
      }
    }

    const hCos = Math.cos(light.horizon || 0);
    const hSin = Math.sin(light.horizon || 0);
    const sky = Math.max(0, light.sky);
    const gnd = Math.max(0, light.ground);
    const rimAmt = Math.max(0, light.rim);
    const rimPow = light.rimPower;
    const specMul = Math.max(0, light.specular);
    const specPow = light.specPower;

    for (let k = 0; k < OCT_TEXELS; k++) {
      const nx = OCT_NX[k];
      const ny = OCT_NY[k];
      const nz = OCT_NZ[k];
      const hemi = (ny * hCos + nz * hSin) * 0.5 + 0.5;
      let lit = gnd + (sky - gnd) * hemi;
      const rvx = 2 * nz * nx;
      const rvy = 2 * nz * ny;
      const rvz = 2 * nz * nz - 1;

      for (let j = 0; j < dirCount; j++) {
        let lx = dirX[j];
        let ly = dirY[j];
        let lz = dirZ[j];
        const kind = dirType[j];
        if (kind === 1) {
          const tx0 = lz;
          const tz0 = -lx;
          const tLen = Math.hypot(tx0, tz0) || 1;
          const u0 = tx0 / tLen;
          const w0 = tz0 / tLen;
          const proj = Math.max(-dirSpan[j], Math.min(dirSpan[j], (rvx - lx) * u0 + (rvz - lz) * w0));
          lx += u0 * proj;
          lz += w0 * proj;
          const inv = 1 / (Math.hypot(lx, ly, lz) || 1);
          lx *= inv;
          ly *= inv;
          lz *= inv;
        } else if (kind === 2) {
          const dot = rvx * lx + rvy * ly + rvz * lz;
          const rx = rvx - dot * lx;
          const ry = rvy - dot * ly;
          const rz = rvz - dot * lz;
          const rl = Math.hypot(rx, ry, rz);
          if (rl > 1e-4) {
            const sRing = (dirSpan[j] * 0.65) / rl;
            lx += rx * sRing;
            ly += ry * sRing;
            lz += rz * sRing;
            const inv = 1 / (Math.hypot(lx, ly, lz) || 1);
            lx *= inv;
            ly *= inv;
            lz *= inv;
          }
        }
        const ndotl = nx * lx + ny * ly + nz * lz;
        const w = dirWrap[j] > 0 ? dirWrap[j] : 0;
        const diff = Math.max(0, (ndotl + w) / (1 + w));
        let spec = 0;
        const spW = dirSpec[j] * specMul;
        if (spW > 0.001 && dirInt[j] > 0) {
          const hx = lx;
          const hy = ly;
          const hz = lz + 1;
          const ndoth = (nx * hx + ny * hy + nz * hz) / (Math.hypot(hx, hy, hz) || 1);
          if (ndoth > 0) spec = Math.pow(ndoth, specPow) * spW * 0.85;
        }
        lit += (diff + spec) * dirInt[j];
      }

      if (rimAmt > 0.001) {
        lit += Math.pow(Math.max(0, 1 - Math.abs(nz)), rimPow) * rimAmt;
      }
      octHdr[k] = lit;
      octTone[k] = evalAces(lit * light.exposure);
    }
  }

  function updateScanLights(dt) {
    if (!light.on || !scanEmitters.length) return;
    if (!reduced) lightTime += dt * light.speed;
    for (let i = 0; i < scanEmitters.length; i++) {
      const e = scanEmitters[i];
      if (!e.moving) continue;
      const ping = 1 - 2 * Math.abs((((lightTime * e.rate + e.phase / TAU) % 1) + 1) % 1 - 0.5);
      spX[e.slot] = (ping * 2 - 1) * (0.9 + e.amp * 0.4);
    }
  }

  function buildTargets() {
    n = Math.max(MIN_COUNT, Math.round(baseCount * tier.count));
    const geom = ensureBakedGeometry(cloud, bakedCache, n, colorMode, render.links);
    uniqueCount = geom.count;
    px = geom.px;
    py = geom.py;
    pz = geom.pz;
    pc = geom.pc;
    weight = geom.weight;
    linkHits = geom.linkHits;
    normX = geom.normX;
    normY = geom.normY;
    normZ = geom.normZ;
  }

  function resize() {
    const cssW = baseSize || Math.max(MIN_SIDE, Math.round(host.clientWidth));
    const cssH = baseSize || Math.max(MIN_SIDE, Math.round(host.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    let w = Math.max(MIN_SIDE, Math.round(cssW * dpr * tier.scale));
    let h = Math.max(MIN_SIDE, Math.round(cssH * dpr * tier.scale));
    if (w * h > MAX_PIXELS) {
      const k = Math.sqrt(MAX_PIXELS / (w * h));
      w = Math.max(MIN_SIDE, Math.round(w * k));
      h = Math.max(MIN_SIDE, Math.round(h * k));
    }
    if (w === rw && h === rh) return;
    rw = w;
    rh = h;
    canvas.width = rw;
    canvas.height = rh;
    off.width = rw;
    off.height = rh;
    image = octx.createImageData(rw, rh);
    buf = new Uint32Array(image.data.buffer);
    prevMinY = 0;
    prevMaxY = -1;
    resetTrailHistory();
    if (reduced && uniqueCount > 0) renderScene(0);
  }

  function renderScene(dt) {
    if (!buf) return;
    const stepDt = reduced ? 0 : dt * motion.speed;
    yaw += stepDt * motion.spin;
    const totalYaw = yaw + motion.yaw;
    const cosY = COS[((totalYaw * LUT_SCALE) | 0) & LUT_MASK];
    const sinY = SIN[((totalYaw * LUT_SCALE) | 0) & LUT_MASK];
    const cosP = COS[((motion.tilt * LUT_SCALE) | 0) & LUT_MASK];
    const sinP = SIN[((motion.tilt * LUT_SCALE) | 0) & LUT_MASK];

    updateScanLights(dt);

    const minDim = Math.min(rw, rh);
    const projScale = minDim * BASE_SCALE * render.zoom * CAM_DIST;
    const ox = (0.5 + render.x) * rw;
    const oy = (0.5 + render.y) * rh;
    const zShift = render.z || 0;
    const smooth = render.smooth && tier.smooth;
    const splatSide = Math.max(1, Math.round(render.size));
    const splatOff = -((splatSide - 1) >> 1);
    const fastSplat1 = !smooth && splatSide === 1;
    const doLinks = render.links > 0.01;
    const lightOn = light.on;
    const exposure = light.exposure;
    const singleScan = spCount === 1;
    const spDx0 = singleScan ? spDx[0] : 0;
    const spDy0 = singleScan ? spDy[0] : 0;
    const spDz0 = singleScan ? spDz[0] : 0;
    const spX0 = singleScan ? spX[0] : 0;
    const spInvThick0 = singleScan ? 1 / spThick[0] : 0;
    const spCutoff0 = singleScan ? SCAN_CUTOFF_SIGMA * spThick[0] : 0;
    const spInt0 = singleScan ? spInt[0] : 0;
    const nearDepthCam = NEAR_DEPTH * CAM_DIST;
    let linkCount = 0;

    if (prevMaxY >= prevMinY) {
      buf.fill(0, prevMinY * rw, (prevMaxY + 1) * rw);
    }
    let minX = rw;
    let minY = rh;
    let maxX = -1;
    let maxY = -1;

    for (let i = 0; i < uniqueCount; i++) {
      const x = px[i];
      const y = py[i];
      const z = pz[i];
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = hasTilt ? y * cosP - z1 * sinP : y;
      const z2 = hasTilt ? y * sinP + z1 * cosP : z1;
      const depth = CAM_DIST - (z2 + zShift);
      if (depth < MIN_DEPTH) continue;

      const invD = projScale / depth;
      const sx = ox + x1 * invD;
      const sy = oy - y2 * invD;
      const ix = sx | 0;
      const iy = sy | 0;
      if (ix < -3 || iy < -3 || ix >= rw + 3 || iy >= rh + 3) continue;

      const rawFade = 1 - (depth - nearDepthCam) * DEPTH_RANGE;
      const dFade = rawFade < MIN_FADE ? MIN_FADE : rawFade > 1 ? 1 : rawFade;
      let shade = dFade;

      if (lightOn) {
        const rnx = normX[i] * cosY - normZ[i] * sinY;
        const rnz1 = normX[i] * sinY + normZ[i] * cosY;
        const rny = hasTilt ? normY[i] * cosP - rnz1 * sinP : normY[i];
        const rnz = hasTilt ? normY[i] * sinP + rnz1 * cosP : rnz1;
        const invSum = 1 / (Math.abs(rnx) + Math.abs(rny) + Math.abs(rnz) + NORMAL_EPS);
        let uOct = rnx * invSum;
        let vOct = rny * invSum;
        if (rnz < 0) {
          const tmpU = uOct;
          uOct = (1 - Math.abs(vOct)) * (tmpU >= 0 ? 1 : -1);
          vOct = (1 - Math.abs(tmpU)) * (vOct >= 0 ? 1 : -1);
        }
        let iu = ((uOct * 0.5 + 0.5) * OCT_SIZE) | 0;
        let iv = ((vOct * 0.5 + 0.5) * OCT_SIZE) | 0;
        if (iu < 0) iu = 0;
        else if (iu >= OCT_SIZE) iu = OCT_SIZE - 1;
        if (iv < 0) iv = 0;
        else if (iv >= OCT_SIZE) iv = OCT_SIZE - 1;
        const oIdx = iv * OCT_SIZE + iu;
        let mapped;
        if (spCount === 0) {
          mapped = octTone[oIdx];
        } else if (singleScan) {
          const sd = Math.abs(x1 * spDx0 + y2 * spDy0 + z2 * spDz0 - spX0);
          if (sd >= spCutoff0) {
            mapped = octTone[oIdx];
          } else {
            const expLit = (octHdr[oIdx] + EXP_LUT[(sd * spInvThick0 * EXP_LUT_SCALE + 0.5) | 0] * spInt0) * exposure;
            mapped = expLit <= 0
              ? 0
              : expLit < ACES_MAX_V
                ? ACES_LUT[(expLit * ACES_LUT_SCALE + 0.5) | 0]
                : evalAces(expLit);
          }
        } else {
          let lit = octHdr[oIdx];
          let hit = false;
          for (let j = 0; j < spCount; j++) {
            const sd = Math.abs(x1 * spDx[j] + y2 * spDy[j] + z2 * spDz[j] - spX[j]);
            const u = sd / spThick[j];
            if (u < SCAN_CUTOFF_SIGMA) {
              lit += EXP_LUT[(u * EXP_LUT_SCALE + 0.5) | 0] * spInt[j];
              hit = true;
            }
          }
          if (!hit) {
            mapped = octTone[oIdx];
          } else {
            const expLit = lit * exposure;
            mapped = expLit <= 0
              ? 0
              : expLit < ACES_MAX_V
                ? ACES_LUT[(expLit * ACES_LUT_SCALE + 0.5) | 0]
                : evalAces(expLit);
          }
        }
        shade = dFade * mapped;
        if (shade < 0) shade = 0;
        else if (shade > 1) shade = 1;
      }

      if (doLinks && linkHits[i] > 0 && linkCount < LINK_SAMPLE && sx >= 0 && sy >= 0 && sx < rw && sy < rh) {
        const hits = linkHits[i];
        for (let h = 0; h < hits && linkCount < LINK_SAMPLE; h++) {
          linkX[linkCount] = sx;
          linkY[linkCount] = sy;
          linkCount++;
        }
      }

      let sh = (shade * SHADE_MAX) | 0;
      if (sh < 0) sh = 0;
      else if (sh > SHADE_MAX) sh = SHADE_MAX;
      const w = weight[i];

      if (fastSplat1) {
        if ((ix >>> 0) < rw && (iy >>> 0) < rh) {
          if (ix < minX) minX = ix;
          if (ix > maxX) maxX = ix;
          if (iy < minY) minY = iy;
          if (iy > maxY) maxY = iy;
          const colA = isUniformColor ? uniformAlpha[sh] : lut[(pc[i] << SHADE_SHIFT) | sh] >>> 24;
          const idx = iy * rw + ix;
          const a = colA * w + (buf[idx] >>> 24);
          buf[idx] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
        }
      } else if (!smooth) {
        const colA = (isUniformColor ? uniformAlpha[sh] : lut[(pc[i] << SHADE_SHIFT) | sh] >>> 24) * w;
        for (let dy = 0; dy < splatSide; dy++) {
          const py0 = iy + splatOff + dy;
          if (py0 < 0 || py0 >= rh) continue;
          const rowOff = py0 * rw;
          if (py0 < minY) minY = py0;
          if (py0 > maxY) maxY = py0;
          for (let dx = 0; dx < splatSide; dx++) {
            const px0 = ix + splatOff + dx;
            if (px0 < 0 || px0 >= rw) continue;
            if (px0 < minX) minX = px0;
            if (px0 > maxX) maxX = px0;
            const idx = rowOff + px0;
            const a = colA + (buf[idx] >>> 24);
            buf[idx] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          }
        }
      } else {
        const wx = sx - ix;
        const wy = sy - iy;
        const g = Math.min(SHADE_MAX, sh * SPLAT_GAIN);
        if (ix >= 0 && iy >= 0 && ix < rw - 1 && iy < rh - 1) {
          if (ix < minX) minX = ix;
          if (iy < minY) minY = iy;
          if (ix + 1 > maxX) maxX = ix + 1;
          if (iy + 1 > maxY) maxY = iy + 1;
          const at = iy * rw + ix;
          const base = pc[i] << SHADE_SHIFT;
          const s00 = Math.min(SHADE_MAX, (g * (1 - wx) * (1 - wy)) | 0);
          const s10 = Math.min(SHADE_MAX, (g * wx * (1 - wy)) | 0);
          const s01 = Math.min(SHADE_MAX, (g * (1 - wx) * wy) | 0);
          const s11 = Math.min(SHADE_MAX, (g * wx * wy) | 0);
          let a = (isUniformColor ? uniformAlpha[s00] : lut[base | s00] >>> 24) * w + (buf[at] >>> 24);
          buf[at] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          a = (isUniformColor ? uniformAlpha[s10] : lut[base | s10] >>> 24) * w + (buf[at + 1] >>> 24);
          buf[at + 1] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          a = (isUniformColor ? uniformAlpha[s01] : lut[base | s01] >>> 24) * w + (buf[at + rw] >>> 24);
          buf[at + rw] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          a = (isUniformColor ? uniformAlpha[s11] : lut[base | s11] >>> 24) * w + (buf[at + rw + 1] >>> 24);
          buf[at + rw + 1] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
        }
      }
    }

    prevMinY = minY;
    prevMaxY = maxY;
    histMinX[histPos] = maxX >= minX ? Math.max(0, minX - TRAIL_PAD_PX) : 0;
    histMinY[histPos] = maxY >= minY ? Math.max(0, minY - TRAIL_PAD_PX) : 0;
    histMaxX[histPos] = maxX >= minX ? Math.min(rw - 1, maxX + TRAIL_PAD_PX) : -1;
    histMaxY[histPos] = maxY >= minY ? Math.min(rh - 1, maxY + TRAIL_PAD_PX) : -1;
    histPos = (histPos + 1) % TRAIL_HISTORY;

    let tMinX = rw;
    let tMinY = rh;
    let tMaxX = -1;
    let tMaxY = -1;
    for (let h = 0; h < TRAIL_HISTORY; h++) {
      if (histMaxX[h] < 0) continue;
      if (histMinX[h] < tMinX) tMinX = histMinX[h];
      if (histMinY[h] < tMinY) tMinY = histMinY[h];
      if (histMaxX[h] > tMaxX) tMaxX = histMaxX[h];
      if (histMaxY[h] > tMaxY) tMaxY = histMaxY[h];
    }

    if (tMaxX >= tMinX && tMaxY >= tMinY) {
      const tw = tMaxX - tMinX + 1;
      const th = tMaxY - tMinY + 1;
      if (trailFill) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = trailFill;
        ctx.fillRect(tMinX, tMinY, tw, th);
        ctx.globalCompositeOperation = "source-over";
      } else {
        ctx.clearRect(tMinX, tMinY, tw, th);
      }
    }

    if (maxX >= minX && maxY >= minY) {
      const dw = maxX - minX + 1;
      const dh = maxY - minY + 1;
      octx.putImageData(image, 0, 0, minX, minY, dw, dh);
      ctx.drawImage(off, minX, minY, dw, dh, minX, minY, dw, dh);
    }

    if (doLinks && linkCount > 1) {
      const maxDist = minDim * LINK_SPAN * (0.4 + render.links * 0.9);
      const invMaxDist = 1 / maxDist;
      const maxD2 = maxDist * maxDist;
      const alphaScale = 0.28 * render.links * 255;
      bucketHead.fill(-1);
      let segCount = 0;

      for (let a = 0; a < linkCount; a++) {
        const ax = linkX[a];
        const ay = linkY[a];
        let linksForPt = 0;
        for (let b = a + 1; b < linkCount && linksForPt < LINK_MAX_PER_PT; b++) {
          const bx = linkX[b];
          const dx = ax - bx;
          if (dx >= maxDist || dx <= -maxDist) continue;
          const by = linkY[b];
          const dy = ay - by;
          if (dy >= maxDist || dy <= -maxDist) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 > 9 && d2 < maxD2) {
            const bIdx = Math.min(linkBucketCount, ((1 - Math.sqrt(d2) * invMaxDist) * alphaScale + 0.5) | 0);
            if (bIdx > 0 && segCount < LINK_MAX_SEGS) {
              segX1[segCount] = ax;
              segY1[segCount] = ay;
              segX2[segCount] = bx;
              segY2[segCount] = by;
              segNext[segCount] = bucketHead[bIdx];
              bucketHead[bIdx] = segCount++;
            }
            linksForPt++;
          }
        }
      }

      if (segCount > 0) {
        ctx.save();
        ctx.lineWidth = 0.75;
        for (let b = 1; b <= linkBucketCount; b++) {
          let s = bucketHead[b];
          if (s === -1) continue;
          ctx.strokeStyle = linkBucketStyles[b];
          ctx.beginPath();
          while (s !== -1) {
            ctx.moveTo(segX1[s], segY1[s]);
            ctx.lineTo(segX2[s], segY2[s]);
            s = segNext[s];
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function tick(now) {
    if (!playing || !visible || !intersecting || reduced) {
      raf = 0;
      return;
    }
    const minGap = 1000 / tier.fps - FRAME_SLACK;
    if (last && now - last < minGap) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const dt = last ? Math.min(MAX_DT, (now - last) / 1000) : 1 / 60;
    last = now;
    renderScene(dt);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (externalTick || raf || !playing || !visible || !intersecting || reduced) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  function onVisibility() {
    visible = !document.hidden;
    if (visible) start();
  }

  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver((entries) => {
    intersecting = entries[entries.length - 1].isIntersecting;
    if (intersecting) start();
  });

  buildLut();
  prepareLights();
  resize();
  buildTargets();
  renderScene(0);

  ro.observe(host);
  io.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  start();

  return {
    step(dt) {
      if (!playing || !visible || !intersecting || reduced || !buf) return;
      renderScene(Math.min(MAX_DT, dt));
    },
    destroy() {
      playing = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.width = 0;
      canvas.height = 0;
      off.width = 0;
      off.height = 0;
      image = null;
      buf = null;
      canvas.remove();
    }
  };
}

export function mountScreen2Cloud(host, opts = {}) {
  const controller = new AbortController();
  let disposed = false;
  let renderer = null;

  loadCloudData(controller.signal)
    .then(({ preset, cloud, bakedCache }) => {
      if (disposed || !host.isConnected) return;
      renderer = createRenderer(host, preset, cloud, bakedCache, opts);
    })
    .catch((err) => {
      if (err.name !== "AbortError") {
        // Leave Screen 2 usable if optional backdrop fails to load
      }
    });

  return {
    step(dt) {
      renderer?.step(dt);
    },
    destroy() {
      disposed = true;
      controller.abort();
      renderer?.destroy();
      renderer = null;
    }
  };
}