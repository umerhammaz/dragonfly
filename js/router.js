export const DEFAULT_ROUTE = "screen1";

export const NAV_SECTIONS = [
  { id: "screen2", text: "Get Started", href: "#screen2" },
  { id: "screen3", text: "Ecosystem", href: "#screen3" },
  { id: "pricing", text: "Pricing", href: "#pricing" },
  { id: "docs", text: "Docs", href: "#docs" },
  { id: "screen1", text: "Home", href: "#screen1" }
];

const SCREENS = {
  screen1: {
    file: "./screens/screen1.html",
    css: "./css/screen1.css",
    module: "./screen1.js",
    title: "ZeroCommit"
  },
  screen2: {
    file: "./screens/screen2.html",
    css: "./css/screen2.css",
    module: "./screen2.js",
    title: "ZeroCommit — Get Started"
  },
  screen3: {
    file: "./screens/screen3.html",
    css: "./css/screen3.css",
    module: "./screen3.js",
    title: "ZeroCommit — Ecosystem"
  }
};

const ROUTE_ALIASES = {
  "get-started": "screen2",
  ecosystem: "screen3"
};

const ROUTE_PATTERN = /^[a-z0-9-]+$/;
const DYNAMIC_SCREEN_PATTERN = /^screen\d+$/;
const TRANSITION_MS = 140;

function parseRoute(hash) {
  const raw = hash.replace(/^#\/?/, "").trim().toLowerCase();
  if (!raw || !ROUTE_PATTERN.test(raw)) return DEFAULT_ROUTE;
  return ROUTE_ALIASES[raw] ?? raw;
}

function resolveScreen(routeId) {
  if (SCREENS[routeId]) return SCREENS[routeId];
  if (DYNAMIC_SCREEN_PATTERN.test(routeId)) {
    return { file: `./screens/${routeId}.html`, title: `ZeroCommit — ${routeId}` };
  }
  return null;
}

function renderFallback(routeId) {
  return `
    <section class="screen screen--content">
      <span class="screen-eyebrow">SCREEN NOT FOUND</span>
      <h1 class="screen-heading">${routeId}</h1>
      <p class="screen-copy">Add a screen fragment and register it to render inside the locked frame.</p>
      <div class="screen-actions">
        <a href="#${DEFAULT_ROUTE}" class="screen-link">Back to Screen 1</a>
      </div>
    </section>
  `;
}

export function initRouter(stage, { onRouteChange } = {}) {
  const htmlCache = new Map();
  const loadedStyles = new Set();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let activeCleanup = null;
  let activeController = null;
  let navToken = 0;
  let hasMounted = false;

  const loadStylesheet = (href) => {
    if (!href || loadedStyles.has(href)) return Promise.resolve();
    loadedStyles.add(href);

    return new Promise((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = resolve;
      link.onerror = resolve;
      document.head.appendChild(link);
    });
  };

  const fetchHtml = async (file, signal) => {
    if (htmlCache.has(file)) return htmlCache.get(file);
    const res = await fetch(file, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    htmlCache.set(file, html);
    return html;
  };

  const waitTransition = () => {
    if (!hasMounted || reducedMotion.matches) return Promise.resolve();
    stage.classList.add("is-transitioning");
    return new Promise((resolve) => setTimeout(resolve, TRANSITION_MS));
  };

  const render = async () => {
    const token = ++navToken;
    if (activeController) activeController.abort();
    activeController = new AbortController();

    const routeId = parseRoute(window.location.hash);
    const screen = resolveScreen(routeId);

    let html = null;
    let title = "ZeroCommit";

    if (screen) {
      title = screen.title;
      try {
        const [loadedHtml] = await Promise.all([
          fetchHtml(screen.file, activeController.signal),
          loadStylesheet(screen.css),
          waitTransition()
        ]);
        html = loadedHtml;
      } catch (err) {
        if (err.name === "AbortError") return;
        html = renderFallback(routeId);
      }
    } else {
      await waitTransition();
      html = renderFallback(routeId);
    }

    if (token !== navToken) return;

    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }

    stage.innerHTML = html;
    stage.scrollTop = 0;
    document.title = title;
    hasMounted = true;

    if (screen?.module) {
      const mod = await import(screen.module);
      if (token !== navToken) return;
      if (typeof mod.mount === "function") {
        const cleanup = mod.mount(stage);
        if (typeof cleanup === "function") activeCleanup = cleanup;
      }
    }

    onRouteChange?.(routeId);
    requestAnimationFrame(() => {
      stage.classList.remove("is-transitioning");
      window.SmokedGlassCursor?.sync?.();
    });
  };

  let prefetchIdle = 0;
  let prefetchTimer = 0;
  const cancelPrefetch = () => {
    if (prefetchIdle && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(prefetchIdle);
      prefetchIdle = 0;
    }
    if (prefetchTimer) {
      clearTimeout(prefetchTimer);
      prefetchTimer = 0;
    }
  };

  const prefetchScreens = () => {
    prefetchIdle = 0;
    prefetchTimer = 0;
    for (const entry of Object.values(SCREENS)) {
      fetchHtml(entry.file).catch(() => {});
      if (entry.css && !loadedStyles.has(entry.css) && !document.head.querySelector(`link[rel="prefetch"][href="${entry.css}"]`)) {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.as = "style";
        link.href = entry.css;
        document.head.appendChild(link);
      }
      if (entry.module) import(entry.module).catch(() => {});
    }
    import("./screen2-cloud.js")
      .then((mod) => mod.prefetchScreen2Cloud?.())
      .catch(() => {});
  };

  window.addEventListener("hashchange", render);
  render();
  if (typeof window.requestIdleCallback === "function") {
    prefetchIdle = window.requestIdleCallback(prefetchScreens, { timeout: 1500 });
  } else {
    prefetchTimer = setTimeout(prefetchScreens, 800);
  }

  return () => {
    cancelPrefetch();
    window.removeEventListener("hashchange", render);
    if (activeController) activeController.abort();
    if (activeCleanup) activeCleanup();
  };
}