import { initClickGuard } from "./click-guard.js";
import { initNavDialer } from "./nav-dialer.js";
import { DEFAULT_ROUTE, NAV_SECTIONS, initRouter } from "./router.js";

initClickGuard();

const stage = document.getElementById("screen-stage");
const btn = document.querySelector(".pill-btn");
const btnText = document.querySelector(".pill-btn__text");
const dialer = document.querySelector(".nav-dialer");

const nav = initNavDialer(dialer, btn, btnText, NAV_SECTIONS, DEFAULT_ROUTE);

initRouter(stage, {
  onRouteChange: (routeId) => {
    nav.sync(routeId);
  }
});

window.SmokedGlassCursor?.update({
  size: 1.4,
  light: 1,
  shadow: 1,
  frost: 0.9,
  glow: 1,
});
