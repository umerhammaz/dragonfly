import { mount as mountParticles } from "./particle-fx.js";

const PRESET = {
  shape: "blackhole",
  params: { a: 1, b: 1, c: 0 },
  count: 13500,
  mods: { twist: -1.75 },
  motion: { speed: 0.15, spin: -1.55, yaw: 3.14, tilt: -1.5, swirl: 4, wave: 0.15, morph: 1 },
  color: { mode: "angle", stops: ["#b8b8b8", "#4d4d4d", "#8c8c8c", "#ffffff"] },
  light: { mode: "studio", angle: -1.38, height: -1, speed: 3, strength: 2, ambient: 1, rim: 1.5, specular: 0.65 },
  render: { transparent: true, trail: 0.77, zoom: 2.91, x: 0.02, y: -0.04, quality: "potato", auto: false }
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