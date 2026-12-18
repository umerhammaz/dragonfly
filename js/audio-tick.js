let sharedCtx = null;
let warmBound = false;

function getAudioContext() {
  if (!sharedCtx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    sharedCtx = new AudioCtor();
  }
  return sharedCtx;
}

function bindWarmup() {
  if (warmBound || typeof window === "undefined") return;
  warmBound = true;
  // Create the single AudioContext on the first gesture so later wheel/click ticks avoid init stalls.
  window.addEventListener(
    "pointerdown",
    () => {
      try {
        getAudioContext();
      } catch {
        // Ignore blocked audio contexts
      }
    },
    { once: true, passive: true, capture: true }
  );
}

export function createAudioTick({ startHz, endHz, duration, volume, cooldownMs = 0 }) {
  bindWarmup();
  let lastAt = -Infinity;

  return () => {
    const now = performance.now();
    if (cooldownMs > 0 && now - lastAt < cooldownMs) return;
    lastAt = now;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(startHz, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(endHz, ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore blocked audio contexts
    }
  };
}