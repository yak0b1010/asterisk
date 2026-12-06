// @ts-check
import { h } from "../core/dom.js";

/** A notice box that is hidden until `show()` is called. Put `el` in the page where it should appear. */
export function createAlert() {
  const el = h("div", { class: "notice", hidden: true });
  return {
    el,
    /** @param {string} message @param {"error"|"success"|"info"} [kind] */
    show(message, kind = "error") {
      el.className = `notice ${kind}`;
      el.setAttribute("role", kind === "error" ? "alert" : "status");
      el.textContent = message;
      el.hidden = false;
    },
    clear() {
      el.hidden = true;
      el.textContent = "";
    },
  };
}
