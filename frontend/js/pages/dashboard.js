// @ts-check
import { checkHealth, get } from "../core/api.js";
import { h } from "../core/dom.js";
import { mountShell } from "../ui/shell.js";
import { badge } from "../ui/table.js";

const page = await mountShell({
  current: "dashboard.html",
  title: "Dashboard",
  description: "System overview.",
});

if (page) {
  const metrics = [
    ["extensions_total", "Extensions"],
    ["active_calls", "Active calls"],
    ["users_total", "Administrators"],
    ["queues_total", "Queues"],
  ];
  const values = new Map(metrics.map(([key]) => [key, h("dd", null, "—")]));

  const backendBadge = h("span", null, badge("Checking…", "info"));
  const backendDetail = h("span", { class: "detail" }, "Testing the connection to the backend…");
  const asteriskBadge = h("span", null, badge("Checking…", "info"));
  const asteriskDetail = h("span", { class: "detail" }, "Fetching Asterisk monitoring data…");

  page.main.append(
    h("dl", { class: "metrics" }, metrics.map(([key, label]) => h("div", null, h("dt", null, label), values.get(key)))),
    h("section", null,
      h("div", { class: "section-head" }, h("h2", null, "Services")),
      h("ul", { class: "status-list" },
        h("li", null, h("span", null, "Backend API"), backendBadge, backendDetail),
        h("li", null, h("span", null, "Asterisk"), asteriskBadge, asteriskDetail))));

  /** @param {HTMLElement} slot @param {HTMLElement} detail @param {HTMLElement} pill @param {string} text */
  const setStatus = (slot, detail, pill, text) => { slot.replaceChildren(pill); detail.textContent = text; };

  get("/dashboard/stats").then((data) => {
    for (const [key] of metrics) {
      const cell = /** @type {HTMLElement} */ (values.get(key));
      const value = data[key];
      cell.textContent = value ?? "Unavailable";
      cell.classList.toggle("muted", value == null);
    }
  }).catch((error) => page.alert.show(error.message));

  checkHealth().then((result) => result.ok
    ? setStatus(backendBadge, backendDetail, badge("Online", "ok"), "The backend API is reachable through the frontend proxy.")
    : setStatus(backendBadge, backendDetail, badge("Offline", "bad"), `Cannot reach the backend: ${result.error}`));

  get("/monitoring/asterisk").then((data) => setStatus(
    asteriskBadge, asteriskDetail,
    badge(data.status, data.status === "operational" ? "ok" : "warn"),
    data.message || "No data available.",
  )).catch(() => setStatus(
    asteriskBadge, asteriskDetail, badge("Not connected", "warn"), "Asterisk monitoring is not wired up yet.",
  ));
}
