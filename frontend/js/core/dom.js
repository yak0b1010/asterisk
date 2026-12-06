// @ts-check
/**
 * Tiny element builder. Strings become text nodes, never HTML, so database values
 * (caller IDs, names, ...) cannot inject markup. Do not use innerHTML anywhere in this app.
 *
 *   h("button", { class: "btn", onclick: save }, "Save")
 *
 * @param {string} tag
 * @param {Record<string, any> | null} [props]  "class", "for", "on<event>", properties, or attributes
 * @param {...any} children  nodes, strings, numbers, arrays; null/false are skipped
 * @returns {HTMLElement}
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "for") /** @type {any} */ (el).htmlFor = value;
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (key in el) /** @type {any} */ (el)[key] = value;
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  append(el, children);
  return el;
}

/** @param {Node} parent @param {any[]} children */
export function append(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Replace all children of `el`. */
export function setChildren(/** @type {Node} */ el, /** @type {any[]} */ ...children) {
  el.textContent = "";
  append(el, children);
}

/** Table/detail display: empty values show an em dash, 0 stays 0. */
export const display = (/** @type {any} */ value) => (value == null || value === "" ? "—" : value);
