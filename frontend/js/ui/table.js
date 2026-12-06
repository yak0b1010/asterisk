// @ts-check
import { display, h, setChildren } from "../core/dom.js";

/**
 * @typedef {Object} Column
 * @property {string} label
 * @property {(row: any) => any} cell  text, number, or a Node (use h())
 * @property {string} [class]
 */
/** @typedef {{label: string, onClick: () => any, tone?: "danger"}} RowAction */

/**
 * @param {{columns: Column[], rowActions?: (row: any) => RowAction[], empty?: string,
 *          onError?: (message: string) => void}} options
 */
export function createTable({ columns, rowActions, empty = "Nothing here yet.", onError = console.error }) {
  const body = h("tbody");
  const headers = columns.map((c) => h("th", { scope: "col" }, c.label));
  if (rowActions) headers.push(h("th", { scope: "col", class: "actions" }, "Actions"));
  const el = h("div", { class: "table-wrap" },
    h("table", { class: "table" }, h("thead", null, h("tr", null, headers)), body));

  /** Run an action; failures go to onError instead of becoming unhandled rejections. */
  const run = async (/** @type {() => any} */ action) => {
    try { await action(); } catch (err) { onError(/** @type {Error} */ (err).message || "Action failed"); }
  };

  return {
    el,
    /** @param {any[]} rows */
    setRows(rows) {
      if (!rows.length) {
        setChildren(body, h("tr", null, h("td", { class: "empty", colspan: columns.length + (rowActions ? 1 : 0) }, empty)));
        return;
      }
      setChildren(body, rows.map((row) => {
        const cells = columns.map((c) => {
          const value = c.cell(row);
          return h("td", { class: c.class }, value instanceof Node ? value : display(value));
        });
        if (rowActions) {
          cells.push(h("td", { class: "actions" }, rowActions(row).map((a) =>
            h("button", { class: `btn small${a.tone ? " " + a.tone : ""}`, type: "button", onclick: () => run(a.onClick) }, a.label))));
        }
        return h("tr", null, cells);
      }));
    },
  };
}

/** Status pill. @param {string} text @param {"ok"|"warn"|"bad"|"info"|""} [tone] */
export const badge = (text, tone = "") => h("span", { class: `badge ${tone}`.trim() }, text);
