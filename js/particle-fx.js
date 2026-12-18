const SHAPES = (function createShapes() {
	const TAU = Math.PI * 2;
	const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

	const MIDRIB_SHARE = 0.08;
	const VEIN_COUNT = 8;
	const FLOWER_MAX_R = 2;
	const FLOWER_SCALE = 0.55;
	const PHYLLO_SCALE = 1.2;
	const JET_LENGTH = 1.3;
	const DISC_RADIUS = 1.2;
	const GALAXY_RADIUS = 1.3;
	const STAR_RADIUS = 1.3;
	const LORENZ_SIGMA = 10;
	const LORENZ_BETA = 8 / 3;
	const LORENZ_SPAN = 40;
	const LORENZ_MAX_DT = 0.01;
	const LORENZ_WARMUP = 300;
	const FERN_SCALE_X = 0.4;
	const FERN_SCALE_Y = 0.2;
	const CUBE_SCALE = 0.85;
	const KNOT_SCALE = 0.3;
	const LISSAJOUS_SCALE = 0.9;
	const LISSAJOUS_JITTER = 0.012;
	const MANDALA_LAYERS = 4;

	const walk = { x: 0, y: 0, z: 0 };

	function soft(rnd) {
		return (rnd() + rnd() + rnd() - 1.5) / 1.5;
	}

	function lorenzStep(rho, dt) {
		const dx = LORENZ_SIGMA * (walk.y - walk.x);
		const dy = walk.x * (rho - walk.z) - walk.y;
		const dz = walk.x * walk.y - LORENZ_BETA * walk.z;
		walk.x += dx * dt;
		walk.y += dy * dt;
		walk.z += dz * dt;
	}

	return {
		leaf: {
			group: 'Nature',
			gen(i, n, rnd, p, o) {
				const kind = rnd();
				let t = rnd();
				let s = rnd() * 2 - 1;
				if (kind < MIDRIB_SHARE) {
					s = 0;
				} else if (kind < MIDRIB_SHARE + p.c * 0.5) {
					const station = (Math.floor(rnd() * VEIN_COUNT) + 1) / (VEIN_COUNT + 1);
					const k = rnd();
					t = Math.min(1, station + k * 0.12);
					s = (rnd() < 0.5 ? -1 : 1) * k;
				}
				const edge = (0.2 + p.b * 0.5) * Math.sin(Math.PI * Math.pow(t, 0.7));
				o[0] = s * edge;
				o[1] = t * 2 - 1;
				o[2] = p.a * (s * s * edge * 1.5 + t * t * 0.6 - 0.3);
			},
		},
		flower: {
			group: 'Nature',
			gen(i, n, rnd, p, o) {
				const petals = 2 + Math.round(p.a * 10);
				const n1 = 0.4 + p.b * 1.6;
				const n23 = 0.5 + p.c * 3;
				const phi = rnd() * TAU;
				const arg = (petals * phi) / 4;
				const sum = Math.pow(Math.abs(Math.cos(arg)), n23) + Math.pow(Math.abs(Math.sin(arg)), n23);
				const edge = Math.min(Math.pow(sum, -1 / n1), FLOWER_MAX_R) * FLOWER_SCALE;
				const fill = Math.sqrt(rnd());
				o[0] = edge * fill * Math.cos(phi);
				o[1] = edge * fill * Math.sin(phi);
				o[2] = fill * fill * 0.5 - 0.15 + (rnd() - 0.5) * 0.05;
			},
		},
		phyllotaxis: {
			group: 'Nature',
			gen(i, n, rnd, p, o) {
				const r = Math.sqrt((i + 0.5) / n);
				const ang = i * (GOLDEN_ANGLE + (p.b - 0.5) * 0.1);
				o[0] = r * Math.cos(ang) * PHYLLO_SCALE;
				o[1] = (p.a - 0.5) * 2 * r * r + p.c * 0.1 * Math.sin(r * 18);
				o[2] = r * Math.sin(ang) * PHYLLO_SCALE;
			},
		},
		fern: {
			group: 'Nature',
			gen(i, n, rnd, p, o) {
				if (i === 0) {
					walk.x = 0;
					walk.y = 0;
				}
				const x = walk.x;
				const y = walk.y;
				const r = rnd();
				if (r < 0.01) {
					walk.x = 0;
					walk.y = 0.16 * y;
				} else if (r < 0.86) {
					walk.x = 0.85 * x + 0.04 * y;
					walk.y = -0.04 * x + 0.85 * y + 1.6;
				} else if (r < 0.93) {
					walk.x = 0.2 * x - 0.26 * y;
					walk.y = 0.23 * x + 0.22 * y + 1.6;
				} else {
					walk.x = -0.15 * x + 0.28 * y;
					walk.y = 0.26 * x + 0.24 * y + 0.44;
				}
				o[0] = walk.x * FERN_SCALE_X;
				o[1] = walk.y * FERN_SCALE_Y - 1;
				o[2] = (rnd() - 0.5) * p.a * 0.8;
			},
		},
		blackhole: {
			group: 'Universe',
			gen(i, n, rnd, p, o) {
				if (rnd() < p.c * 0.25) {
					const h = (rnd() < 0.5 ? -1 : 1) * rnd() * JET_LENGTH;
					const spread = 0.02 + Math.abs(h) * 0.08;
					o[0] = soft(rnd) * spread;
					o[1] = h;
					o[2] = soft(rnd) * spread;
					return;
				}
				const inner = 0.12 + p.b * 0.25;
				const r = inner + (DISC_RADIUS - inner) * Math.pow(rnd(), 1.8);
				const ang = rnd() * TAU;
				o[0] = r * Math.cos(ang);
				o[1] = soft(rnd) * (0.01 + p.a * 0.08) * (0.3 + r);
				o[2] = r * Math.sin(ang);
			},
		},
		galaxy: {
			group: 'Universe',
			gen(i, n, rnd, p, o) {
				const arms = 2 + Math.round(p.a * 4);
				const r = Math.pow(rnd(), 0.65) * GALAXY_RADIUS;
				const ang = (Math.floor(rnd() * arms) * TAU) / arms + r * (1.5 + p.b * 5) + soft(rnd) * (0.1 + p.c) * 0.8;
				o[0] = r * Math.cos(ang);
				o[1] = soft(rnd) * 0.12 * (1.2 - r);
				o[2] = r * Math.sin(ang);
			},
		},
		starfield: {
			group: 'Universe',
			gen(i, n, rnd, p, o) {
				const u = rnd() * 2 - 1;
				const ang = rnd() * TAU;
				const ring = Math.sqrt(1 - u * u);
				const r = (Math.cbrt(rnd()) * (1 - p.a) + p.a) * STAR_RADIUS;
				o[0] = r * ring * Math.cos(ang);
				o[1] = r * u * (1 - p.b * 0.8);
				o[2] = r * ring * Math.sin(ang);
			},
		},
		lorenz: {
			group: 'Universe',
			gen(i, n, rnd, p, o) {
				const rho = 26 + p.a * 20;
				const dt = Math.min(LORENZ_SPAN / n, LORENZ_MAX_DT);
				if (i === 0) {
					walk.x = 1;
					walk.y = 1;
					walk.z = 1;
					for (let k = 0; k < LORENZ_WARMUP; k++) lorenzStep(rho, dt);
				}
				lorenzStep(rho, dt);
				const jitter = p.b * 0.06;
				o[0] = walk.x / 20 + soft(rnd) * jitter;
				o[1] = (walk.z - 25) / 25 + soft(rnd) * jitter;
				o[2] = walk.y / 25 + soft(rnd) * jitter;
			},
		},
		cube: {
			group: 'Geometry',
			gen(i, n, rnd, p, o) {
				const axis = Math.floor(rnd() * 3);
				const sign = rnd() < 0.5 ? -1 : 1;
				o[0] = rnd() * 2 - 1;
				o[1] = rnd() * 2 - 1;
				o[2] = rnd() * 2 - 1;
				if (rnd() < p.a) {
					o[(axis + 1) % 3] = sign;
					o[(axis + 2) % 3] = rnd() < 0.5 ? -1 : 1;
				} else {
					o[axis] = sign;
				}
				const k = CUBE_SCALE * (1 - p.b + p.b / Math.hypot(o[0], o[1], o[2]));
				o[0] *= k;
				o[1] *= k;
				o[2] *= k;
			},
		},
		torusknot: {
			group: 'Geometry',
			gen(i, n, rnd, p, o) {
				const t = (i / n) * TAU;
				const wind = 2 + Math.round(p.a * 3);
				const loop = 3 + Math.round(p.b * 4);
				const radius = 2 + Math.cos(loop * t);
				const tube = 0.01 + p.c * 0.12;
				o[0] = radius * Math.cos(wind * t) * KNOT_SCALE + soft(rnd) * tube;
				o[1] = radius * Math.sin(wind * t) * KNOT_SCALE + soft(rnd) * tube;
				o[2] = -Math.sin(loop * t) * KNOT_SCALE + soft(rnd) * tube;
			},
		},
		lissajous: {
			group: 'Patterns',
			gen(i, n, rnd, p, o) {
				const t = (i / n) * TAU;
				const fx = 1 + Math.round(p.a * 4);
				const fy = 2 + Math.round(p.b * 4);
				const fz = 3 + Math.round(p.c * 4);
				o[0] = Math.sin(fx * t + 1.2) * LISSAJOUS_SCALE + soft(rnd) * LISSAJOUS_JITTER;
				o[1] = Math.sin(fy * t) * LISSAJOUS_SCALE + soft(rnd) * LISSAJOUS_JITTER;
				o[2] = Math.sin(fz * t + 0.4) * LISSAJOUS_SCALE + soft(rnd) * LISSAJOUS_JITTER;
			},
		},
		mandala: {
			group: 'Patterns',
			gen(i, n, rnd, p, o) {
				const sym = 3 + Math.round(p.a * 9);
				const layer = Math.floor(rnd() * MANDALA_LAYERS);
				const ang = rnd() * TAU;
				const petal = 1 + (0.25 + p.b * 0.5) * Math.cos(sym * ang + layer * Math.PI);
				const r = (0.2 + layer * 0.18) * petal * (1 - 0.12 * Math.pow(rnd(), 2));
				o[0] = r * Math.cos(ang);
				o[1] = r * Math.sin(ang);
				o[2] = (layer - (MANDALA_LAYERS - 1) / 2) * (0.05 + p.c * 0.25);
			},
		},
	};
})();

const ParticleFX = (function createParticleFX(SHAPES) {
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
	const SHADE_SHIFT = 6;
	const SHADE_LEVELS = 1 << SHADE_SHIFT;
	const SHADE_MAX = SHADE_LEVELS - 1;
	const DEPTH_RANGE = 0.35;
	const NEAR_DEPTH = 0.62;
	const MIN_FADE = 0.28;
	const SPLAT_GAIN = 2;
	const PALETTE_SIZE = 256;
	const COLOR_RADIUS = 1.3;
	const CUT_RADIUS = 1.35;
	const LUMA_R = 0.299;
	const LUMA_G = 0.587;
	const LUMA_B = 0.114;
	const INK_LIT = 0.84;
	const NORMAL_EPS = 1e-6;
	const FLAT_RATIO = 0.38;
	const DOME_LIFT = 0.72;
	const DOME_CURVE = 0.45;
	const DOME_MIN_LIFT = 0.2;
	const MAX_LIGHTS = 2;
	const KEY_WRAP = 0.35;
	const INV_KEY_WRAP = 1 / (1 + KEY_WRAP);
	const FILL_AZ = -2.1;
	const FILL_EL = -0.15;
	const FILL_WEIGHT = 0.32;
	const FILL_WRAP = 0.65;
	const INV_FILL_WRAP = 1 / (1 + FILL_WRAP);
	const RIM_AZ = Math.PI * 0.85;
	const RIM_EL = 0.45;
	const RIM_BIAS = 0.35;
	const INV_RIM_BIAS = 1 / (1 + RIM_BIAS);
	const RIM_SUBTLE = 0.5;
	const SPEC_GAIN = 0.75;
	const TONE_WHITE = 0.65;
	const DYNAMIC_BOB = 0.35;
	const BOB_RATE = 0.7;
	const LIGHT_EASE = 8;
	const SCATTER = 2.2;
	const SCATTER_SALT = 0x9e3779b9;
	const SWIRL_CORE = 0.25;
	const WAVE_FREQ = 3;
	const WAVE_RATE = 2;
	const PULSE_RATE = TAU * 1.2;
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
		ultra: { scale: 1, fps: 60, count: 1, smooth: true },
	};
	
	const DEFAULTS = {
		v: 1,
		seed: 7,
		shape: 'galaxy',
		params: { a: 0.5, b: 0.5, c: 0.5 },
		count: 8000,
		mods: { twist: 0, noise: 0, mirror: false, cut: 0, cutAngle: 0 },
		motion: { speed: 1, spin: 0.25, yaw: 0, tilt: 0.35, swirl: 0, wave: 0, pulse: 0, morph: 6 },
		color: { mode: 'index', stops: ['#383838', '#787878', '#bdbdbd', '#ffffff'] },
		light: { mode: 'off', angle: 0.6, height: 0.5, speed: 0.5, strength: 1, ambient: 0.25, rim: 0.55, specular: 0.45 },
		render: { bg: '#000000', transparent: false, trail: 0.35, size: 2, zoom: 1, x: 0, y: 0, smooth: true, quality: 'normal', auto: true },
	};
	
	const HEAVY_KEYS = ['shape', 'seed', 'params', 'formula', 'count'];
	const HEAVY_MODS = ['twist', 'noise', 'mirror'];
	
	function clone(obj) {
		return JSON.parse(JSON.stringify(obj));
	}
	function merge(dst, src) {
		for (const key in src) {
			const value = src[key];
			if (Array.isArray(value)) {
				dst[key] = value.slice();
			} else if (value && typeof value === 'object') {
				if (!dst[key] || typeof dst[key] !== 'object') dst[key] = {};
				merge(dst[key], value);
			} else {
				dst[key] = value;
			}
		}
		return dst;
	}
	function hexToGray(hex) {
		const v = parseInt(String(hex).slice(1), 16);
		if (!isFinite(v)) return 0;
		const g = Math.round(LUMA_R * ((v >> 16) & 255) + LUMA_G * ((v >> 8) & 255) + LUMA_B * (v & 255));
		return Math.max(0, Math.min(255, g));
	}
	function grayToHex(gray) {
		const c = Math.max(0, Math.min(255, Math.round(gray)))
			.toString(16)
			.padStart(2, '0');
		return '#' + c + c + c;
	}
	function mulberry32(seed) {
		let a = seed >>> 0;
		return function () {
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), a | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}
	function mount(host, userPreset, opts) {
		opts = opts || {};
		const s = merge(clone(DEFAULTS), userPreset || {});
		const ownsHost = !host;
		if (ownsHost) {
			host = document.createElement('div');
			host.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none';
			document.body.appendChild(host);
		}
		if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
		const canvas = document.createElement('canvas');
		canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
		host.appendChild(canvas);
		const ctx = canvas.getContext('2d', { alpha: !!s.render.transparent });
		const off = document.createElement('canvas');
		const octx = off.getContext('2d');
		const reduced = !opts.forceMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const lut = new Uint32Array(PALETTE_SIZE * SHADE_LEVELS);
		const lightX = new Float32Array(MAX_LIGHTS);
		const lightY = new Float32Array(MAX_LIGHTS);
		const lightZ = new Float32Array(MAX_LIGHTS);
		const cursor = { x: 0, y: 0, gx: 0, gy: 0 };
		let px, py, pz, tx, ty, tz, sp, pc, normX, normY, normZ;
		let cap = 0;
		let n = 0;
		let rw = 0;
		let rh = 0;
		let image = null;
		let buf = null;
		let prevMinY = 0;
		let prevMaxY = -1;
		let ink = false;
		let bgCss = '#000000';
		let lights = 0;
		let cosY = 1;
		let sinY = 0;
		let cosP = 1;
		let sinP = 0;
		let viewX = 0;
		let viewY = 0;
		let viewZ = 1;
		let halfX = 0;
		let halfY = 0;
		let halfZ = 1;
		let rimX = 0;
		let rimY = 0;
		let rimZ = -1;
		let adapt = 1;
		let cost = 0;
		let slow = 0;
		let fast = 0;
		let fps = 60;
		let time = 0;
		let yaw = 0;
		let progress = 1;
		let raf = 0;
		let last = 0;
		let playing = true;
		let visible = true;
		
		function tierOf() {
			return TIERS[s.render.quality] || TIERS.normal;
		}
		function alloc(count) {
			if (count <= cap) return;
			const rnd = mulberry32(s.seed ^ SCATTER_SALT);
			const grow = (old, Type) => {
				const next = new Type(count);
				if (old) next.set(old);
				return next;
			};
			px = grow(px, Float32Array);
			py = grow(py, Float32Array);
			pz = grow(pz, Float32Array);
			tx = grow(tx, Float32Array);
			ty = grow(ty, Float32Array);
			tz = grow(tz, Float32Array);
			sp = grow(sp, Float32Array);
			pc = grow(pc, Uint8Array);
			normX = grow(normX, Float32Array);
			normY = grow(normY, Float32Array);
			normZ = grow(normZ, Float32Array);
			for (let i = cap; i < count; i++) {
				px[i] = (rnd() * 2 - 1) * SCATTER;
				py[i] = (rnd() * 2 - 1) * SCATTER;
				pz[i] = (rnd() * 2 - 1) * SCATTER;
				sp[i] = 0.5 + rnd();
			}
			cap = count;
		}
		function colorIndex(mode, i, o, rnd) {
			let t;
			if (mode === 'radius') t = Math.hypot(o[0], o[1], o[2]) / COLOR_RADIUS;
			else if (mode === 'height') t = (o[1] + 1) / 2;
			else if (mode === 'angle') t = Math.atan2(o[2], o[0]) / TAU + 0.5;
			else if (mode === 'random') t = rnd();
			else t = i / n;
			return Math.max(0, Math.min(1, t)) * (PALETTE_SIZE - 1);
		}
		function buildLut() {
			const stops = s.color.stops.map(hexToGray);
			if (stops.length < 2) stops.push(stops[0]);
			const meanGray = stops.reduce((sum, g) => sum + g, 0) / stops.length;
			const bgGray = hexToGray(s.render.bg);
			bgCss = grayToHex(bgGray);
			ink = meanGray < bgGray;
			const segments = stops.length - 1;
			for (let c = 0; c < PALETTE_SIZE; c++) {
				const pos = (c / (PALETTE_SIZE - 1)) * segments;
				const k = Math.min(segments - 1, Math.floor(pos));
				const u = pos - k;
				const g = (stops[k] + (stops[k + 1] - stops[k]) * u) | 0;
				const rgb = (g << 16) | (g << 8) | g;
				for (let d = 0; d < SHADE_LEVELS; d++) {
					const alpha = Math.round((255 * d) / SHADE_MAX);
					lut[(c << SHADE_SHIFT) | d] = ((alpha << 24) | rgb) >>> 0;
				}
			}
		}
		function build() {
			n = Math.max(MIN_COUNT, Math.floor(s.count * tierOf().count * adapt));
			alloc(n);
			const shape = SHAPES[s.shape] || SHAPES[DEFAULTS.shape];
			const rnd = mulberry32(s.seed);
			const o = new Float32Array(3);
			const mods = s.mods;
			const mode = s.color.mode;
			let sumX2 = 0;
			let sumY2 = 0;
			let sumZ2 = 0;
			for (let i = 0; i < n; i++) {
				shape.gen(i, n, rnd, s.params, o, s);
				if (!isFinite(o[0] + o[1] + o[2])) o[0] = o[1] = o[2] = 0;
				if (mods.mirror && i & 1) o[0] = -o[0];
				if (mods.twist) {
					const a = o[1] * mods.twist;
					const c = Math.cos(a);
					const sn = Math.sin(a);
					const x = o[0] * c + o[2] * sn;
					o[2] = o[2] * c - o[0] * sn;
					o[0] = x;
				}
				if (mods.noise) {
					o[0] += (rnd() - 0.5) * mods.noise;
					o[1] += (rnd() - 0.5) * mods.noise;
					o[2] += (rnd() - 0.5) * mods.noise;
				}
				tx[i] = o[0];
				ty[i] = o[1];
				tz[i] = o[2];
				sumX2 += o[0] * o[0];
				sumY2 += o[1] * o[1];
				sumZ2 += o[2] * o[2];
				pc[i] = colorIndex(mode, i, o, rnd);
			}
			const rmsX = Math.sqrt(sumX2 / n);
			const rmsY = Math.sqrt(sumY2 / n);
			const rmsZ = Math.sqrt(sumZ2 / n);
			const maxRms = Math.max(rmsX, rmsY, rmsZ, NORMAL_EPS);
			const flatX = rmsX < maxRms * FLAT_RATIO ? 1 : 0;
			const flatY = rmsY < maxRms * FLAT_RATIO ? 1 : 0;
			const flatZ = rmsZ < maxRms * FLAT_RATIO ? 1 : 0;
			const flatAxis = flatX + flatY + flatZ === 1 ? (flatZ ? 3 : flatY ? 2 : 1) : 0;
			const liftBase = DOME_LIFT * maxRms;
			const invSpan2 = 1 / (maxRms * maxRms * 2 + NORMAL_EPS);
			for (let i = 0; i < n; i++) {
				let nx = tx[i];
				let ny = ty[i];
				let nz = tz[i];
				if (flatAxis) {
					const planar2 = flatAxis === 3 ? nx * nx + ny * ny : flatAxis === 2 ? nx * nx + nz * nz : ny * ny + nz * nz;
					const lift = liftBase * Math.max(DOME_MIN_LIFT, 1 - planar2 * invSpan2 * DOME_CURVE);
					if (flatAxis === 3) nz += lift;
					else if (flatAxis === 2) ny += lift;
					else nx += lift;
				}
				const len = Math.hypot(nx, ny, nz);
				if (len > NORMAL_EPS) {
					const inv = 1 / len;
					normX[i] = nx * inv;
					normY[i] = ny * inv;
					normZ[i] = nz * inv;
				} else {
					normX[i] = 0;
					normY[i] = 0;
					normZ[i] = 1;
				}
			}
		}
		function applySize() {
			const cw = Math.max(1, host.clientWidth);
			const ch = Math.max(1, host.clientHeight);
			const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
			const k = Math.min(dpr * tierOf().scale, Math.sqrt(MAX_PIXELS / (cw * ch)));
			const w = Math.max(MIN_SIDE, Math.floor(cw * k));
			const h = Math.max(MIN_SIDE, Math.floor(ch * k));
			if (w !== rw || h !== rh) {
				rw = w;
				rh = h;
				canvas.width = w;
				canvas.height = h;
				off.width = w;
				off.height = h;
				image = octx.createImageData(w, h);
				buf = new Uint32Array(image.data.buffer);
				prevMinY = 0;
				prevMaxY = -1;
			}
		}
		function aim(k, az, el) {
			const ce = Math.cos(el);
			const lx = ce * Math.sin(az);
			const ly = Math.sin(el);
			const lz = ce * Math.cos(az);
			const y = ly * cosP + lz * sinP;
			const z1 = lz * cosP - ly * sinP;
			lightX[k] = lx * cosY - z1 * sinY;
			lightY[k] = y;
			lightZ[k] = lx * sinY + z1 * cosY;
		}
		function aimRim(az, el) {
			const ce = Math.cos(el);
			const lx = ce * Math.sin(az);
			const ly = Math.sin(el);
			const lz = ce * Math.cos(az);
			const y = ly * cosP + lz * sinP;
			const z1 = lz * cosP - ly * sinP;
			rimX = lx * cosY - z1 * sinY;
			rimY = y;
			rimZ = lx * sinY + z1 * cosY;
		}
		function setLights(dt) {
			const l = s.light;
			const el = l.height * HALF_PI;
			viewX = -cosP * sinY;
			viewY = sinP;
			viewZ = cosP * cosY;
			if (l.mode === 'studio') {
				aim(0, l.angle, el);
				aim(1, l.angle + FILL_AZ, FILL_EL);
				aimRim(l.angle + RIM_AZ, RIM_EL);
				lights = 2;
			} else if (l.mode === 'dynamic') {
				const az = l.angle + time * l.speed;
				aim(0, az, el + DYNAMIC_BOB * Math.sin(time * l.speed * BOB_RATE));
				aimRim(az + RIM_AZ, RIM_EL);
				lights = 1;
			} else if (l.mode === 'cursor') {
				const ease = 1 - Math.exp(-LIGHT_EASE * dt);
				cursor.x += (cursor.gx - cursor.x) * ease;
				cursor.y += (cursor.gy - cursor.y) * ease;
				const az = cursor.x * HALF_PI;
				aim(0, az, cursor.y * HALF_PI);
				aimRim(az + RIM_AZ, RIM_EL);
				lights = 1;
			} else {
				lights = 0;
				return;
			}
			const hx = lightX[0] + viewX;
			const hy = lightY[0] + viewY;
			const hz = lightZ[0] + viewZ;
			const hlen = Math.hypot(hx, hy, hz);
			if (hlen > NORMAL_EPS) {
				const inv = 1 / hlen;
				halfX = hx * inv;
				halfY = hy * inv;
				halfZ = hz * inv;
			} else {
				halfX = viewX;
				halfY = viewY;
				halfZ = viewZ;
			}
		}
		function plot(at, base, level) {
			const color = lut[base | ((Math.min(level * SPLAT_GAIN, SHADE_MAX) + 0.5) | 0)];
			if (color >>> 24 > buf[at] >>> 24) buf[at] = color;
		}
		function render(dt) {
			const m = s.motion;
			const r = s.render;
			const l = s.light;
			const mods = s.mods;
			const sdt = dt * m.speed;
			time += sdt;
			yaw += m.spin * sdt;
			cosY = Math.cos(m.yaw + yaw);
			sinY = Math.sin(m.yaw + yaw);
			cosP = Math.cos(m.tilt);
			sinP = Math.sin(m.tilt);
			setLights(dt);
			const lightCount = lights;
			const ambient = l.ambient;
			// Ambient >= 1 makes bright === 1 identically on dark backgrounds; skip per-particle shader.
			const applyLight = lightCount > 0 && (ink || ambient < 1);
			const strength = l.strength;
			const specWeight = l.specular * SPEC_GAIN;
			const rimWeight = l.rim * (lightCount > 1 ? 1 : RIM_SUBTLE);
			const l0x = lightX[0];
			const l0y = lightY[0];
			const l0z = lightZ[0];
			const l1x = lightX[1];
			const l1y = lightY[1];
			const l1z = lightZ[1];
			const a0 = 1 - Math.exp(-m.morph * dt);
			const scale = 1 + m.pulse * SIN[((time * PULSE_RATE * LUT_SCALE) | 0) & LUT_MASK];
			const swirl = m.swirl;
			const wave = m.wave;
			const hasCut = mods.cut > 0;
			const cutPos = (mods.cut * 2 - 1) * CUT_RADIUS;
			const cutCos = hasCut ? Math.cos(mods.cutAngle) : 1;
			const cutSin = hasCut ? Math.sin(mods.cutAngle) : 0;
			const cx = rw * (0.5 + r.x);
			const cy = rh * (0.5 + r.y);
			const S = Math.min(rw, rh) * BASE_SCALE * r.zoom;
			const size = Math.max(1, Math.round(r.size));
			const smooth = r.smooth && tierOf().smooth;
			const active = Math.floor(n * progress);
			if (prevMaxY >= prevMinY) {
				buf.fill(0, prevMinY * rw, (prevMaxY + 1) * rw);
			}
			let minX = rw;
			let minY = rh;
			let maxX = -1;
			let maxY = -1;
			for (let i = 0; i < active; i++) {
				let x = tx[i] * scale;
				let y = ty[i] * scale;
				let z = tz[i] * scale;
				let swC = 1;
				let swS = 0;
				if (swirl !== 0) {
					const k = (((swirl * time) / (SWIRL_CORE + Math.sqrt(x * x + z * z))) * LUT_SCALE | 0) & LUT_MASK;
					swC = COS[k];
					swS = SIN[k];
					const nx = x * swC + z * swS;
					z = z * swC - x * swS;
					x = nx;
				}
				if (wave !== 0) y += wave * SIN[(((x * WAVE_FREQ + time * WAVE_RATE) * LUT_SCALE) | 0) & LUT_MASK];
				const a = a0 * sp[i];
				x = px[i] += (x - px[i]) * a;
				y = py[i] += (y - py[i]) * a;
				z = pz[i] += (z - pz[i]) * a;
				const x1 = x * cosY + z * sinY;
				const z1 = z * cosY - x * sinY;
				const y2 = y * cosP - z1 * sinP;
				const z2 = y * sinP + z1 * cosP;
				if (hasCut && x1 * cutCos + y2 * cutSin < cutPos) continue;
				const depth = CAM_DIST - z2;
				if (depth < MIN_DEPTH) continue;
				const f = (S * CAM_DIST) / depth;
				const scrX = cx + x1 * f;
				const scrY = cy - y2 * f;
				const sx = scrX | 0;
				const sy = scrY | 0;
				const d = Math.min(1, Math.max(0, z2 * DEPTH_RANGE + 0.5));
				let side = 2;
				if (smooth) {
					if (scrX < 0 || scrY < 0 || sx >= rw - 1 || sy >= rh - 1) continue;
				} else {
					side = d >= NEAR_DEPTH ? size : Math.max(1, size - 1);
					if (scrX < 0 || scrY < 0 || sx > rw - side || sy > rh - side) continue;
				}
				let shade = MIN_FADE + (1 - MIN_FADE) * d;
				if (applyLight) {
					let nx = normX[i];
					let ny = normY[i];
					let nz = normZ[i];
					if (swirl !== 0) {
						const rnx = nx * swC + nz * swS;
						nz = nz * swC - nx * swS;
						nx = rnx;
					}
					let sum = 0;
					const kdot = (nx * l0x + ny * l0y + nz * l0z + KEY_WRAP) * INV_KEY_WRAP;
					if (kdot > 0) sum += kdot;
					if (lightCount > 1) {
						const fdot = (nx * l1x + ny * l1y + nz * l1z + FILL_WRAP) * INV_FILL_WRAP;
						if (fdot > 0) sum += fdot * FILL_WEIGHT;
					}
					if (specWeight > 0) {
						const ndoth = nx * halfX + ny * halfY + nz * halfZ;
						if (ndoth > 0) {
							const s2 = ndoth * ndoth;
							const s4 = s2 * s2;
							const s8 = s4 * s4;
							sum += s8 * s8 * specWeight;
						}
					}
					if (rimWeight > 0) {
						const ndotv = nx * viewX + ny * viewY + nz * viewZ;
						const edge = 1 - (ndotv < 0 ? -ndotv : ndotv);
						const rimDir = nx * rimX + ny * rimY + nz * rimZ;
						if (rimDir > -RIM_BIAS) sum += edge * edge * (rimDir + RIM_BIAS) * INV_RIM_BIAS * rimWeight;
					}
					const lit = sum * strength;
					const mapped = (lit * (1 + lit * TONE_WHITE)) / (1 + lit);
					const bright = Math.min(1, ambient + (1 - ambient) * mapped);
					shade *= ink ? 1 - INK_LIT * bright : bright;
				}
				const base = pc[i] << SHADE_SHIFT;
				if (sx < minX) minX = sx;
				if (sy < minY) minY = sy;
				const ex = sx + side - 1;
				const ey = sy + side - 1;
				if (ex > maxX) maxX = ex;
				if (ey > maxY) maxY = ey;
				if (smooth) {
					const wx = scrX - sx;
					const wy = scrY - sy;
					const peak = shade * SHADE_MAX;
					const at = sy * rw + sx;
					plot(at, base, peak * (1 - wx) * (1 - wy));
					plot(at + 1, base, peak * wx * (1 - wy));
					plot(at + rw, base, peak * (1 - wx) * wy);
					plot(at + rw + 1, base, peak * wx * wy);
				} else {
					const color = lut[base | ((shade * SHADE_MAX + 0.5) | 0)];
					let at = sy * rw + sx;
					for (let row = 0; row < side; row++, at += rw) {
						for (let col = 0; col < side; col++) buf[at + col] = color;
					}
				}
			}
			prevMinY = minY;
			prevMaxY = maxY;
			ctx.globalAlpha = 1 - r.trail;
			if (r.transparent) {
				ctx.globalCompositeOperation = 'destination-out';
				ctx.fillStyle = '#000';
			} else {
				ctx.fillStyle = bgCss;
			}
			ctx.fillRect(0, 0, rw, rh);
			ctx.globalAlpha = 1;
			ctx.globalCompositeOperation = 'source-over';
			if (maxX >= minX && maxY >= minY) {
				const dw = maxX - minX + 1;
				const dh = maxY - minY + 1;
				octx.putImageData(image, 0, 0, minX, minY, dw, dh);
				ctx.drawImage(off, minX, minY, dw, dh, minX, minY, dw, dh);
			}
		}
		function retarget(value) {
			adapt = value;
			slow = 0;
			fast = 0;
			cost = 0;
			build();
		}
		function adaptQuality(budget) {
			const load = cost / budget;
			if (load > LOAD_HIGH) {
				fast = 0;
				if (++slow >= DOWN_FRAMES && adapt > MIN_ADAPT) retarget(adapt * ADAPT_DOWN);
			} else if (load < LOAD_LOW && adapt < 1) {
				slow = 0;
				if (++fast >= UP_FRAMES) retarget(Math.min(1, adapt * ADAPT_UP));
			} else {
				slow = 0;
				fast = 0;
			}
		}
		function frame(now) {
			raf = requestAnimationFrame(frame);
			const budget = 1000 / tierOf().fps;
			const elapsed = now - last;
			if (elapsed < budget - FRAME_SLACK) return;
			last = now;
			const start = performance.now();
			render(Math.min(elapsed / 1000, MAX_DT));
			cost += (performance.now() - start - cost) * SMOOTHING;
			fps += (1000 / elapsed - fps) * SMOOTHING;
			if (s.render.auto) adaptQuality(budget);
		}
		function wake() {
			if (raf || !playing || !visible || reduced) return;
			last = performance.now();
			raf = requestAnimationFrame(frame);
		}
		function sleep() {
			cancelAnimationFrame(raf);
			raf = 0;
		}
		function snap() {
			px.set(tx.subarray(0, n));
			py.set(ty.subarray(0, n));
			pz.set(tz.subarray(0, n));
		}
		function refresh() {
			if (raf) return;
			cursor.x = cursor.gx;
			cursor.y = cursor.gy;
			snap();
			render(0);
		}
		function onPointer(e) {
			const rect = canvas.getBoundingClientRect();
			if (!rect.width || !rect.height) return;
			cursor.gx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
			cursor.gy = 1 - ((e.clientY - rect.top) / rect.height) * 2;
			refresh();
		}
		function syncInput() {
			window[s.light.mode === 'cursor' ? 'addEventListener' : 'removeEventListener']('pointermove', onPointer);
		}
		function set(patch) {
			const heavy =
				HEAVY_KEYS.some((key) => key in patch) ||
				!!(patch.mods && HEAVY_MODS.some((key) => key in patch.mods)) ||
				!!(patch.render && 'quality' in patch.render) ||
				!!(patch.color && 'mode' in patch.color);
			const needSize = !!(patch.render && 'quality' in patch.render);
			const needLut = !!(patch.color && 'stops' in patch.color) || !!(patch.render && 'bg' in patch.render);
			merge(s, patch);
			if (needSize) applySize();
			if (needLut) buildLut();
			if (patch.light && 'mode' in patch.light) syncInput();
			if (heavy) build();
			refresh();
		}
		const resizeObserver = new ResizeObserver(() => {
			applySize();
			refresh();
		});
		const intersectionObserver = new IntersectionObserver((entries) => {
			visible = entries[entries.length - 1].isIntersecting;
			if (visible) wake();
			else sleep();
		});
		applySize();
		buildLut();
		build();
		syncInput();
		resizeObserver.observe(host);
		intersectionObserver.observe(host);
		if (reduced) refresh();
		else wake();
		return {
			play() {
				playing = true;
				wake();
			},
			pause() {
				playing = false;
				sleep();
			},
			set,
			morphTo(target) {
				set(typeof target === 'string' ? { shape: target } : target);
			},
			setProgress(value) {
				progress = Math.max(0, Math.min(1, value));
				refresh();
			},
			getPreset() {
				return clone(s);
			},
			stats() {
				return { fps, n, w: rw, h: rh, adapt };
			},
			destroy() {
				sleep();
				resizeObserver.disconnect();
				intersectionObserver.disconnect();
				window.removeEventListener('pointermove', onPointer);
				canvas.width = 0;
				canvas.height = 0;
				off.width = 0;
				off.height = 0;
				image = null;
				buf = null;
				canvas.remove();
				if (ownsHost) host.remove();
			},
		};
	}
	function defineElement(tag) {
		tag = tag || 'particle-fx';
		if (customElements.get(tag)) return;
		customElements.define(
			tag,
			class extends HTMLElement {
				connectedCallback() {
					if (!this.style.display) this.style.display = 'block';
					this.fx = mount(this, JSON.parse(this.getAttribute('preset') || '{}'));
				}
				disconnectedCallback() {
					if (this.fx) this.fx.destroy();
				}
			}
		);
	}
	return { mount, defineElement };
})(SHAPES);

export const mount = ParticleFX.mount;