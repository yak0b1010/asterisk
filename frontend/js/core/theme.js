// @ts-check
import { h } from "./dom.js";

const KEY = "theme";
const MODES = ["auto", "light", "dark"];
const LABELS = { auto: "Theme: auto", light: "Theme: light", dark: "Theme: dark" };

/** @returns {"auto"|"light"|"dark"} */
export function getThemeMode() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* ignore */ }
  return "auto";
}

/** @param {"auto"|"light"|"dark"} mode */
export function setThemeMode(mode) {
  if (mode === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = mode;
  try {
    if (mode === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, mode);
  } catch { /* ignore */ }
}

/** A button that cycles auto → light → dark. */
export function themeToggle() {
  const button = h("button", { class: "btn small", type: "button" });
  const render = () => { button.textContent = LABELS[getThemeMode()]; };
  button.addEventListener("click", () => {
    setThemeMode(/** @type {any} */ (MODES[(MODES.indexOf(getThemeMode()) + 1) % MODES.length]));
    render();
  });
  render();
  return button;
}
