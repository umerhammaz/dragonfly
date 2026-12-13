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
const LINK_SPAN = 0.16;
const MAX_EMITTERS = 16;
const MAX_DT = 0.05;
const DPR_CAP = 1.5;
const MAX_PIXELS = 1600000;
const MIN_SIDE = 16;
const MIN_COUNT = 200;
const MIN_ADAPT = 0.15;
const ADAPT_DOWN = 0.85;
const ADAPT_UP = 1.15;
const LOAD_HIGH = 0.7;
const LOAD_LOW = 0.35;
const DOWN_FRAMES = 20;
const UP_FRAMES = 120;
const FRAME_SLACK = 1.5;
const SMOOTHING = 0.1;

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

let cachedData = null;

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
  return { preset, cloud };
}

async function loadCloudData(signal) {
  if (cachedData) return cachedData;
  const res = await fetch(SOURCE_URL, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const parsed = parsePresetFromSource(await res.text());
  cachedData = parsed;
  return parsed;
}

function evalAces(v) {
  if (v <= 0) return 0;
  const out = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14);
  return out < 0 ? 0 : out > 1 ? 1 : out;
}

function createRenderer(host, preset, cloud, opts = {}) {
  const externalTick = !!opts.externalTick;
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
  const octHdr = new Float32Array(OCT_TEXELS);
  const octTone = new Float32Array(OCT_TEXELS);
  const linkX = new Float32Array(LINK_SAMPLE);
  const linkY = new Float32Array(LINK_SAMPLE);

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
  let normX = null;
  let normY = null;
  let normZ = null;
  let densA = null;
  let densB = null;

  let n = 0;
  let rw = 0;
  let rh = 0;
  let image = null;
  let buf = null;
  let prevMinY = 0;
  let prevMaxY = -1;
  const trailFill = render.trail > 0.005 ? "rgba(0,0,0," + (1 - render.trail).toFixed(3) + ")" : "";
  let dirCount = 0;
  let spCount = 0;
  let adapt = 1;
  let cost = 0;
  let slow = 0;
  let fast = 0;
  let lightTime = 0;
  let yaw = 0;
  let raf = 0;
  let last = 0;
  let playing = true;
  let visible = !document.hidden;
  let intersecting = true;

  function buildLut() {
    const lastIdx = stops.length - 1;
    const contrast = Math.max(0.2, Math.min(3, render.contrast || 1));
    const gamma = Math.max(0.25, Math.min(3, render.gamma || 1));
    const invGamma = 1 / gamma;
    for (let c = 0; c < PALETTE_SIZE; c++) {
      const u = (c / (PALETTE_SIZE - 1)) * lastIdx;
      const i0 = Math.min(lastIdx, u | 0);
      const i1 = Math.min(lastIdx, i0 + 1);
      const f = u - i0;
      const g = stops[i0] + (stops[i1] - stops[i0]) * f;
      for (let sh = 0; sh < SHADE_LEVELS; sh++) {
        let k = Math.pow(sh / SHADE_MAX, invGamma);
        k = Math.max(0, Math.min(1, (k - 0.5) * contrast + 0.5));
        const v = Math.round(Math.max(0, Math.min(255, g * k)));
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

  function computeNormals() {
    if (!n) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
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
      if (!densA) {
        densA = new Float32Array(DENS_CELLS);
        densB = new Float32Array(DENS_CELLS);
      }
      densA.fill(0);
      const span = maxSpan * 1.15;
      const invSpan = (DENS_N - 3) / span;
      const half = span * 0.5;
      const ox0 = cx - half;
      const oy0 = cy - half;
      const oz0 = cz - half;
      const strideZ = DENS_N * DENS_N;

      for (let i = 0; i < n; i++) {
        const gx = Math.max(1, Math.min(DENS_N - 2, ((px[i] - ox0) * invSpan + 1) | 0));
        const gy = Math.max(1, Math.min(DENS_N - 2, ((py[i] - oy0) * invSpan + 1) | 0));
        const gz = Math.max(1, Math.min(DENS_N - 2, ((pz[i] - oz0) * invSpan + 1) | 0));
        densA[gz * strideZ + gy * DENS_N + gx] += 1;
      }
      for (let z = 1; z < DENS_N - 1; z++) {
        const zo = z * strideZ;
        for (let y = 1; y < DENS_N - 1; y++) {
          const row = zo + y * DENS_N;
          for (let x = 1; x < DENS_N - 1; x++) {
            densB[row + x] = densA[row + x - 1] + densA[row + x] * 2 + densA[row + x + 1];
          }
        }
      }
      for (let z = 1; z < DENS_N - 1; z++) {
        const zo = z * strideZ;
        for (let y = 1; y < DENS_N - 1; y++) {
          const row = zo + y * DENS_N;
          for (let x = 1; x < DENS_N - 1; x++) {
            densA[row + x] = densB[row + x - DENS_N] + densB[row + x] * 2 + densB[row + x + DENS_N];
          }
        }
      }
      for (let z = 1; z < DENS_N - 1; z++) {
        const zo = z * strideZ;
        for (let y = 1; y < DENS_N - 1; y++) {
          const row = zo + y * DENS_N;
          for (let x = 1; x < DENS_N - 1; x++) {
            densB[row + x] = densA[row + x - strideZ] + densA[row + x] * 2 + densA[row + x + strideZ];
          }
        }
      }
      for (let i = 0; i < n; i++) {
        const gx = Math.max(1, Math.min(DENS_N - 2, ((px[i] - ox0) * invSpan + 1) | 0));
        const gy = Math.max(1, Math.min(DENS_N - 2, ((py[i] - oy0) * invSpan + 1) | 0));
        const gz = Math.max(1, Math.min(DENS_N - 2, ((pz[i] - oz0) * invSpan + 1) | 0));
        const cell = gz * strideZ + gy * DENS_N + gx;
        let nx = densB[cell - 1] - densB[cell + 1];
        let ny = densB[cell - DENS_N] - densB[cell + DENS_N];
        let nz = densB[cell - strideZ] - densB[cell + strideZ];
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
      return;
    }

    for (let i = 0; i < n; i++) {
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

  function buildTargets() {
    n = Math.max(MIN_COUNT, Math.round(baseCount * tier.count * adapt));
    if (!px || px.length < n) {
      px = new Float32Array(n);
      py = new Float32Array(n);
      pz = new Float32Array(n);
      pc = new Uint8Array(n);
      normX = new Float32Array(n);
      normY = new Float32Array(n);
      normZ = new Float32Array(n);
    }
    const pts = cloud.pts;
    const total = cloud.count;
    for (let i = 0; i < n; i++) {
      if (total > 0) {
        const off3 = (Math.floor((i * total) / n) % total) * 3;
        px[i] = pts[off3];
        py[i] = pts[off3 + 1];
        pz[i] = pts[off3 + 2];
      } else {
        px[i] = py[i] = pz[i] = 0;
      }
      let t;
      if (colorMode === "radius") t = Math.hypot(px[i], py[i], pz[i]) / COLOR_RADIUS;
      else if (colorMode === "height") t = (py[i] + 1) / 2;
      else if (colorMode === "angle") t = Math.atan2(pz[i], px[i]) / TAU + 0.5;
      else t = i / n;
      pc[i] = Math.max(0, Math.min(255, (t * 255) | 0));
    }
    computeNormals();
  }

  function resize() {
    const cssW = Math.max(MIN_SIDE, Math.round(host.clientWidth));
    const cssH = Math.max(MIN_SIDE, Math.round(host.clientHeight));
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
    if (reduced && n > 0) renderScene(0);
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
    const doLinks = render.links > 0.01;
    const linkStep = doLinks ? Math.max(1, (n / LINK_SAMPLE) | 0) : 1;
    let linkCount = 0;

    if (prevMaxY >= prevMinY) {
      buf.fill(0, prevMinY * rw, (prevMaxY + 1) * rw);
    }
    let minX = rw;
    let minY = rh;
    let maxX = -1;
    let maxY = -1;

    for (let i = 0; i < n; i++) {
      const x = px[i];
      const y = py[i];
      const z = pz[i];
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;
      const depth = CAM_DIST - (z2 + zShift);
      if (depth < MIN_DEPTH) continue;

      const invD = 1 / depth;
      const sx = ox + x1 * projScale * invD;
      const sy = oy - y2 * projScale * invD;
      const ix = sx | 0;
      const iy = sy | 0;
      if (ix < -3 || iy < -3 || ix >= rw + 3 || iy >= rh + 3) continue;

      const dFade = Math.max(MIN_FADE, Math.min(1, 1 - (depth - NEAR_DEPTH * CAM_DIST) * DEPTH_RANGE));
      let shade = dFade;

      if (light.on) {
        const rnx = normX[i] * cosY - normZ[i] * sinY;
        const rnz1 = normX[i] * sinY + normZ[i] * cosY;
        const rny = normY[i] * cosP - rnz1 * sinP;
        const rnz = normY[i] * sinP + rnz1 * cosP;
        const invSum = 1 / (Math.abs(rnx) + Math.abs(rny) + Math.abs(rnz) + NORMAL_EPS);
        let uOct = rnx * invSum;
        let vOct = rny * invSum;
        if (rnz < 0) {
          const tmpU = uOct;
          uOct = (1 - Math.abs(vOct)) * (tmpU >= 0 ? 1 : -1);
          vOct = (1 - Math.abs(tmpU)) * (vOct >= 0 ? 1 : -1);
        }
        const iu = Math.max(0, Math.min(OCT_SIZE - 1, ((uOct * 0.5 + 0.5) * OCT_SIZE) | 0));
        const iv = Math.max(0, Math.min(OCT_SIZE - 1, ((vOct * 0.5 + 0.5) * OCT_SIZE) | 0));
        const oIdx = iv * OCT_SIZE + iu;
        let mapped;
        if (spCount === 0) {
          mapped = octTone[oIdx];
        } else {
          let lit = octHdr[oIdx];
          for (let j = 0; j < spCount; j++) {
            const sd = Math.abs(x1 * spDx[j] + y2 * spDy[j] + z2 * spDz[j] - spX[j]);
            const u = sd / spThick[j];
            if (u < 3.2) lit += Math.exp(-u * u) * spInt[j];
          }
          mapped = evalAces(lit * light.exposure);
        }
        shade = Math.max(0, Math.min(1, dFade * mapped));
      }

      if (doLinks && i % linkStep === 0 && linkCount < LINK_SAMPLE && sx >= 0 && sy >= 0 && sx < rw && sy < rh) {
        linkX[linkCount] = sx;
        linkY[linkCount] = sy;
        linkCount++;
      }

      const sh = Math.max(0, Math.min(SHADE_MAX, (shade * SHADE_MAX) | 0));
      const base = pc[i] << SHADE_SHIFT;
      if (!smooth) {
        const colA = lut[base | sh] >>> 24;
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
          let a = (lut[base | Math.min(SHADE_MAX, (g * (1 - wx) * (1 - wy)) | 0)] >>> 24) + (buf[at] >>> 24);
          buf[at] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          a = (lut[base | Math.min(SHADE_MAX, (g * wx * (1 - wy)) | 0)] >>> 24) + (buf[at + 1] >>> 24);
          buf[at + 1] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          a = (lut[base | Math.min(SHADE_MAX, (g * (1 - wx) * wy) | 0)] >>> 24) + (buf[at + rw] >>> 24);
          buf[at + rw] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
          a = (lut[base | Math.min(SHADE_MAX, (g * wx * wy) | 0)] >>> 24) + (buf[at + rw + 1] >>> 24);
          buf[at + rw + 1] = ((a > 255 ? 255 : a) << 24) | 0x00ffffff;
        }
      }
    }

    prevMinY = minY;
    prevMaxY = maxY;
    if (trailFill) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = trailFill;
      ctx.fillRect(0, 0, rw, rh);
      ctx.globalCompositeOperation = "source-over";
    } else {
      ctx.clearRect(0, 0, rw, rh);
    }
    if (maxX >= minX && maxY >= minY) {
      const dw = maxX - minX + 1;
      const dh = maxY - minY + 1;
      octx.putImageData(image, 0, 0, minX, minY, dw, dh);
      ctx.drawImage(off, minX, minY, dw, dh, minX, minY, dw, dh);
    }

    if (doLinks && linkCount > 1) {
      const maxDist = minDim * LINK_SPAN * (0.4 + render.links * 0.9);
      const maxD2 = maxDist * maxDist;
      ctx.save();
      ctx.lineWidth = 0.75;
      for (let a = 0; a < linkCount; a++) {
        const ax = linkX[a];
        const ay = linkY[a];
        let linksForPt = 0;
        for (let b = a + 1; b < linkCount && linksForPt < 3; b++) {
          const dx = ax - linkX[b];
          const dy = ay - linkY[b];
          const d2 = dx * dx + dy * dy;
          if (d2 > 9 && d2 < maxD2) {
            const alpha = (1 - Math.sqrt(d2) / maxDist) * 0.28 * render.links;
            ctx.strokeStyle = "rgba(230,230,230," + alpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(linkX[b], linkY[b]);
            ctx.stroke();
            linksForPt++;
          }
        }
      }
      ctx.restore();
    }
  }

  function adaptQuality(frameMs) {
    if (!render.auto) return;
    const budget = 1000 / tier.fps;
    cost = cost ? cost + (frameMs - cost) * SMOOTHING : frameMs;
    const load = cost / budget;
    if (load > LOAD_HIGH) {
      slow++;
      fast = 0;
      if (slow >= DOWN_FRAMES && adapt > MIN_ADAPT) {
        adapt = Math.max(MIN_ADAPT, adapt * ADAPT_DOWN);
        slow = 0;
        buildTargets();
      }
    } else if (load < LOAD_LOW) {
      fast++;
      slow = 0;
      if (fast >= UP_FRAMES && adapt < 1) {
        adapt = Math.min(1, adapt * ADAPT_UP);
        fast = 0;
        buildTargets();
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
    const t0 = performance.now();
    renderScene(dt);
    adaptQuality(performance.now() - t0);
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
      const t0 = performance.now();
      renderScene(Math.min(MAX_DT, dt));
      adaptQuality(performance.now() - t0);
    },
    destroy() {
      playing = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.remove();
    }
  };
}

export function mountScreen2Cloud(host, opts = {}) {
  const controller = new AbortController();
  let disposed = false;
  let renderer = null;

  loadCloudData(controller.signal)
    .then(({ preset, cloud }) => {
      if (disposed || !host.isConnected) return;
      renderer = createRenderer(host, preset, cloud, opts);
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