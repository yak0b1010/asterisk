// @ts-check
import { api, get } from "../core/api.js";
import { h } from "../core/dom.js";
import { cdrFields, cdrQuery, dispositionTone } from "../models/cdr.js";
import { createForm } from "../ui/form.js";
import { mountShell } from "../ui/shell.js";
import { badge, createTable } from "../ui/table.js";

const page = await mountShell({
  current: "cdr.html",
  title: "Call records",
  description: "Call detail records with filters. Export the filtered set as CSV.",
});

if (page) {
  const { main, alert, actions } = page;
  const count = h("span", { class: "count" }, "0");

  const form = createForm("cdr", cdrFields, {
    submitLabel: "Apply filters",
    cancelLabel: "Clear",
    layout: "form-grid wide",
    onSubmit: load,
    onCancel: () => { form.reset(); load(); },
  });

  // Every cell goes through h(), so caller IDs and channel names can never inject markup.
  const table = createTable({
    columns: [
      { label: "Date", cell: (c) => (c.calldate ? new Date(c.calldate).toLocaleString() : null) },
      { label: "Source", cell: (c) => h("strong", null, c.src || "—") },
      { label: "Destination", cell: (c) => c.dst },
      { label: "Channel", cell: (c) => c.channel },
      { label: "Duration", cell: (c) => (c.duration ? `${c.duration}s` : null) },
      { label: "Disposition", cell: (c) => (c.disposition ? badge(c.disposition, dispositionTone(c.disposition)) : null) },
      { label: "Unique ID", class: "id", cell: (c) => c.uniqueid },
    ],
    empty: "No records match these filters.",
    onError: (message) => alert.show(message),
  });

  async function load() {
    alert.clear();
    try {
      const data = await get(`/cdr?${cdrQuery(form.values())}`);
      count.textContent = String(data.total);
      table.setRows(data.items);
    } catch (error) {
      alert.show(/** @type {Error} */ (error).message);
    }
  }

  async function exportCsv() {
    alert.clear();
    try {
      const csv = await api(`/cdr/export?${cdrQuery(form.values())}`);
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      const link = h("a", { href: url, download: "cdr_export.csv" });
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      alert.show(/** @type {Error} */ (error).message || "Export failed");
    }
  }

  actions.append(h("button", { class: "btn primary", type: "button", onclick: exportCsv }, "Export CSV"));
  main.append(
    h("section", { class: "panel" }, form.el),
    h("section", null, h("div", { class: "section-head" }, h("h2", null, "Records"), count), table.el));
  load();
}
