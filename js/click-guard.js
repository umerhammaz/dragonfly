const PRIMARY_BUTTON = 0;
const PRIMARY_BUTTON_MASK = 1;
const DOUBLE_CLICK_DETAIL = 2;
const DEFAULT_DOUBLE_CLICK_MS = 300;
const GUARD_CLASS = "click-guard";
const DEFAULT_ALLOW =
  "button, [role='button'], input[type='button'], input[type='submit'], input[type='reset'], a[href]";
const DISABLED_ANCESTOR = "[aria-disabled='true'], fieldset:disabled";
const ALWAYS_BLOCKED = ["contextmenu", "dblclick", "auxclick", "selectstart", "dragstart"];

function kill(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

function isNonPrimary(event, checkButtons) {
  if (event.button !== PRIMARY_BUTTON) return true;
  return checkButtons && (event.buttons & ~PRIMARY_BUTTON_MASK) !== 0;
}

export function initClickGuard({
  allow = DEFAULT_ALLOW,
  doubleClickMs = DEFAULT_DOUBLE_CLICK_MS
} = {}) {
  const controller = new AbortController();
  const capture = { capture: true, signal: controller.signal };
  const passive = { passive: true, signal: controller.signal };

  let lastClickAt = -Infinity;
  let armed = false;

  const isRapidRepeat = () => performance.now() - lastClickAt < doubleClickMs;

  const resolveControl = (event) => {
    const path = typeof event.composedPath === "function" ? event.composedPath() : null;
    const raw = path && path.length ? path[0] : event.target;
    const el = raw instanceof Element ? raw : raw?.parentElement;
    if (!el) return null;
    const control = el.closest(allow);
    if (!control || control.matches(":disabled") || control.closest(DISABLED_ANCESTOR)) {
      return null;
    }
    return control;
  };

  const onPointerDown = (event) => {
    if (!event.isPrimary || isNonPrimary(event, true) || isRapidRepeat() || !resolveControl(event)) {
      kill(event);
      return;
    }
    armed = true;
  };

  const onMouseDown = (event) => {
    if (
      isNonPrimary(event, true) ||
      event.detail >= DOUBLE_CLICK_DETAIL ||
      isRapidRepeat() ||
      !resolveControl(event)
    ) {
      kill(event);
      return;
    }
    armed = true;
  };

  const onMouseUp = (event) => {
    if (isNonPrimary(event, false) || event.detail >= DOUBLE_CLICK_DETAIL) {
      armed = false;
      kill(event);
      return;
    }
    if (armed) {
      armed = false;
      return;
    }
    if (!resolveControl(event)) kill(event);
  };

  const onClick = (event) => {
    if (
      isNonPrimary(event, false) ||
      event.detail >= DOUBLE_CLICK_DETAIL ||
      isRapidRepeat() ||
      !resolveControl(event)
    ) {
      kill(event);
      return;
    }
    lastClickAt = performance.now();
  };

  const resetArmed = () => {
    armed = false;
  };

  document.documentElement.classList.add(GUARD_CLASS);

  for (const type of ALWAYS_BLOCKED) {
    window.addEventListener(type, kill, capture);
  }
  // Intercept at document capture so window-capture cursor animations still receive pointerdown.
  document.addEventListener("pointerdown", onPointerDown, capture);
  window.addEventListener("mousedown", onMouseDown, capture);
  window.addEventListener("mouseup", onMouseUp, capture);
  window.addEventListener("click", onClick, capture);
  window.addEventListener("pointercancel", resetArmed, passive);
  window.addEventListener("blur", resetArmed, passive);

  return {
    destroy() {
      controller.abort();
      document.documentElement.classList.remove(GUARD_CLASS);
    }
  };
}