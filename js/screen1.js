import { mount as mountParticles } from "./particle-fx.js";

const PRESET = {
  shape: "blackhole",
  params: { a: 1, b: 0.19, c: 0 },
  count: 14000,
  mods: { hollow: 0.2 },
  motion: { speed: 0.3, spin: -1.8, yaw: -1.13, tilt: 1.5, swirl: 1.6, morph: 6.5 },
  color: { mode: "radius", stops: ["#ffffff", "#2b2b2b", "#303030", "#d9d9d9"] },
  light: { mode: "studio", angle: 0.78, height: 0.58, strength: 1.25, ambient: 0.16, rim: 0.75, specular: 0.65 },
  render: { transparent: true, trail: 0.74, size: 1, zoom: 2.22, x: 0.001, y: -0.008, contrast: 0.85, gamma: 1.5, dof: 0.82, links: 0.55, quality: "potato", auto: false }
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