// @ts-check
import { h } from "../core/dom.js";

/**
 * @typedef {Object} Field
 * @property {string} name  key in the values object
 * @property {string} label
 * @property {"text"|"password"|"email"|"number"|"date"|"select"|"checkbox"} [type]
 * @property {string} [placeholder]
 * @property {string} [hint]
 * @property {boolean} [required]
 * @property {number} [maxlength]
 * @property {number} [min]
 * @property {number} [max]
 * @property {string} [inputmode]
 * @property {string} [autocomplete]
 * @property {Array<[string, string]>} [options]  [value, label] pairs for selects
 * @property {string|boolean} [value]  default value
 * @property {boolean} [full]  span both columns
 */

/** @param {Field} field */
const defaultOf = (field) => field.value ?? (field.type === "checkbox" ? false : field.type === "select" ? field.options?.[0]?.[0] ?? "" : "");

/**
 * @param {string} prefix  unique id prefix for this form's inputs
 * @param {Field[]} fields
 * @param {{submitLabel?: string, cancelLabel?: string|null, layout?: string,
 *          onSubmit: (values: Record<string, any>) => any, onCancel?: () => any}} options
 */
export function createForm(prefix, fields, { submitLabel = "Save", cancelLabel = "Cancel", layout = "form-grid", onSubmit, onCancel }) {
  /** @type {Map<string, {field: Field, input: any, group: HTMLElement, label: HTMLElement, hint: HTMLElement|null}>} */
  const parts = new Map();

  for (const field of fields) {
    const id = `${prefix}-${field.name}`;
    const input = field.type === "select"
      ? h("select", { id, name: field.name }, (field.options ?? []).map(([value, text]) => h("option", { value }, text)))
      : h("input", {
          id, name: field.name, type: field.type ?? "text", placeholder: field.placeholder,
          required: field.required, maxlength: field.maxlength, inputmode: field.inputmode,
          autocomplete: field.autocomplete, min: field.min, max: field.max,
        });
    const hint = field.hint ? h("span", { class: "hint", id: `${id}-hint` }, field.hint) : null;
    if (hint) input.setAttribute("aria-describedby", hint.id);
    const label = h("label", { for: id }, field.type === "checkbox" ? [input, field.label] : field.label);
    const group = field.type === "checkbox"
      ? h("div", { class: "field check" }, label, hint)
      : h("div", { class: `field${field.full ? " full" : ""}` }, label, input, hint);
    parts.set(field.name, { field, input, group, label, hint });
  }

  const submit = /** @type {HTMLButtonElement} */ (h("button", { class: "btn primary", type: "submit" }, submitLabel));
  const cancel = cancelLabel ? h("button", { class: "btn", type: "button", onclick: () => onCancel?.() }, cancelLabel) : null;

  const el = h("form", { novalidate: true },
    h("div", { class: layout }, [...parts.values()].map((part) => part.group)),
    h("div", { class: "form-actions" }, submit, cancel),
  );

  const api = {
    el,
    /** Current values: checkboxes are booleans, everything else is the raw string. */
    values() {
      /** @type {Record<string, any>} */
      const out = {};
      for (const [name, { field, input }] of parts) out[name] = field.type === "checkbox" ? input.checked : input.value;
      return out;
    },
    /** Set fields from `values`; fields missing from it get their default. */
    set(/** @type {Record<string, any>} */ values = {}) {
      for (const [name, { field, input }] of parts) {
        const value = name in values ? values[name] : defaultOf(field);
        if (field.type === "checkbox") input.checked = !!value;
        else input.value = value ?? "";
      }
    },
    reset() { api.set({}); },
    input: (/** @type {string} */ name) => parts.get(name)?.input,
    group: (/** @type {string} */ name) => /** @type {HTMLElement} */ (parts.get(name)?.group),
    setLabel(/** @type {string} */ name, /** @type {string} */ text) {
      const part = parts.get(name);
      if (!part) return;
      if (part.field.type === "checkbox") part.label.lastChild && (part.label.lastChild.textContent = text);
      else part.label.textContent = text;
    },
    setHint(/** @type {string} */ name, /** @type {string} */ text) {
      const hint = parts.get(name)?.hint;
      if (hint) hint.textContent = text;
    },
    setBusy(/** @type {boolean} */ busy) { submit.disabled = busy; },
  };

  el.addEventListener("submit", async (event) => {
    event.preventDefault();
    api.setBusy(true);
    try { await onSubmit(api.values()); }
    catch (error) { console.error(error); }
    finally { api.setBusy(false); }
  });

  api.reset();
  return api;
}
