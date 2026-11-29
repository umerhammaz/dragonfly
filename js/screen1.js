import { mount as mountParticles } from "./particle-fx.js";

const PRESET = {
  v: 1,
  seed: 7,
  shape: "blackhole",
  params: { a: 0.1, b: 0, c: 0 },
  count: 14000,
  mods: { twist: -2.85, noise: 0, mirror: false },
  motion: { speed: 0.4, spin: -2, tilt: 0.45, swirl: 0.65, wave: 0, pulse: 0, morph: 20 },
  color: { mode: "random", palette: "mono" },
  render: {
    bg: "#05060b",
    transparent: false,
    trail: 0.83,
    size: 1,
    zoom: 2,
    quality: "potato",
    auto: true
  }
};

export function mount(stage) {
  const frame = stage.closest(".app-frame");
  if (!frame) return;

  const host = document.createElement("div");
  host.className = "screen1-bg";
  host.setAttribute("aria-hidden", "true");
  frame.insertBefore(host, frame.firstChild);

  const fx = mountParticles(host, PRESET);

  return () => {
    fx.destroy();
    host.remove();
  };
}