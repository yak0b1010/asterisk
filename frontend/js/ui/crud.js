// @ts-check
import { del, get, post, put, seg } from "../core/api.js";
import { h } from "../core/dom.js";
import { createForm } from "./form.js";
import { badge, createTable } from "./table.js";

export { badge };

/**
 * One resource = one model object (see js/models/). The controller supplies the list, the
 * add/edit panel, save and delete; the model supplies everything that differs per resource.
 *
 * @typedef {Object} CrudModel
 * @property {string} noun  singular, lower-case: "user"
 * @property {string} plural  "users" (shown as "All users")
 * @property {string} prefix  unique id prefix for form inputs
 * @property {string} endpoint  "/users"
 * @property {number} [perPage]  set when the endpoint is paginated and returns {items, total}
 * @property {string} [addLabel]
 * @property {(item: any) => string|number} idOf
 * @property {import("./table.js").Column[]} columns
 * @property {import("./form.js").Field[]} fields
 * @property {(values: any, item: any | null) => object} toPayload  item is null when creating
 * @property {(item: any) => object} fromItem  form values for editing an item
 * @property {(item: any) => boolean} [canEdit]  false hides all row actions
 * @property {Array<{label: string, run: (item: any) => any}>} [extraActions]  shown between Edit and Delete
 * @property {(item: any) => string} [deleteConfirm]
 * @property {(creating: boolean) => string} [savedMessage]
 * @property {(result: any) => string} [deleteMessage]
 * @property {(form: ReturnType<typeof createForm>) => void} [setup]  once, after the form exists
 * @property {(form: ReturnType<typeof createForm>, item: any | null) => void} [onOpen]  each time the panel opens
 */

/**
 * @param {{main: HTMLElement, alert: ReturnType<typeof import("./alert.js").createAlert>, actions: HTMLElement}} page
 * @param {CrudModel} model
 */
export function mountCrud({ main, alert, actions }, model) {
  /** @type {Map<string, any>} */
  let items = new Map();
  /** @type {any | null} */
  let editing = null;
  let page = 1;
  let total = 0;

  const form = createForm(model.prefix, model.fields, { onSubmit: save, onCancel: close });
  const title = h("h2");
  const panel = h("section", { class: "panel", hidden: true }, title, form.el);
  const count = h("span", { class: "count" }, "0");
  const table = createTable({
    columns: model.columns,
    empty: `No ${model.plural} yet.`,
    onError: (message) => alert.show(message),
    rowActions: (item) => model.canEdit && !model.canEdit(item) ? [] : [
      { label: "Edit", onClick: () => openEdit(item) },
      ...(model.extraActions ?? []).map((a) => ({ label: a.label, onClick: () => a.run(item) })),
      { label: "Delete", tone: /** @type {"danger"} */ ("danger"), onClick: () => remove(item) },
    ],
  });

  const pageLabel = h("span");
  const prev = /** @type {HTMLButtonElement} */ (h("button", { class: "btn small", type: "button", onclick: () => go(page - 1) }, "Previous"));
  const next = /** @type {HTMLButtonElement} */ (h("button", { class: "btn small", type: "button", onclick: () => go(page + 1) }, "Next"));
  const pager = model.perPage ? h("div", { class: "pager" }, prev, pageLabel, next) : null;

  actions.append(h("button", { class: "btn primary", type: "button", onclick: openCreate }, model.addLabel ?? `Add ${model.noun}`));
  main.append(panel, h("section", null,
    h("div", { class: "section-head" }, h("h2", null, `All ${model.plural}`), count), table.el, pager));

  model.setup?.(form);

  async function load() {
    /** @type {any[]} */
    let rows;
    if (model.perPage) {
      const data = await get(`${model.endpoint}?page=${page}&per_page=${model.perPage}`);
      if (!data.items.length && page > 1) { page--; return load(); }
      rows = data.items;
      total = data.total;
      prev.disabled = page === 1;
      next.disabled = page * model.perPage >= total;
      pageLabel.textContent = `Page ${page} of ${Math.max(1, Math.ceil(total / model.perPage))}`;
    } else {
      rows = await get(model.endpoint);
      total = rows.length;
    }
    items = new Map(rows.map((row) => [String(model.idOf(row)), row]));
    count.textContent = String(total);
    table.setRows(rows);
  }

  const reload = () => load().catch((error) => alert.show(error.message));

  function go(/** @type {number} */ target) {
    page = target;
    reload();
  }

  function open(/** @type {any | null} */ item) {
    editing = item;
    form.set(item ? model.fromItem(item) : {});
    title.textContent = `${item ? "Edit" : "Add"} ${model.noun}`;
    model.onOpen?.(form, item);
    alert.clear();
    panel.hidden = false;
    /** @type {HTMLElement | null} */ (form.el.querySelector("input:not([readonly]):not([disabled]):not([type=checkbox]), select"))?.focus();
    panel.scrollIntoView({ block: "nearest" });
  }
  function openCreate() { open(null); }
  function openEdit(/** @type {any} */ item) { open(item); }

  function close() {
    panel.hidden = true;
    editing = null;
  }

  async function save(/** @type {Record<string, any>} */ values) {
    alert.clear();
    const creating = !editing;
    try {
      const payload = model.toPayload(values, editing);
      if (editing) await put(`${model.endpoint}/${seg(String(model.idOf(editing)))}`, payload);
      else await post(model.endpoint, payload);
      close();
      await load();
      alert.show(model.savedMessage?.(creating) ?? "Saved.", "success");
    } catch (error) {
      alert.show(/** @type {Error} */ (error).message || `Could not save the ${model.noun}.`);
    }
  }

  async function remove(/** @type {any} */ item) {
    if (!confirm(model.deleteConfirm?.(item) ?? `Delete this ${model.noun}?`)) return;
    alert.clear();
    const result = await del(`${model.endpoint}/${seg(String(model.idOf(item)))}`);
    if (editing && String(model.idOf(editing)) === String(model.idOf(item))) close();
    await load();
    if (model.deleteMessage) alert.show(model.deleteMessage(result), "info");
  }

  reload();
  return { reload, openCreate, openEdit, items: () => items };
}
