// @ts-check
import { ApiError, api, checkHealth, get } from "../core/api.js";
import { LOGIN_PAGE, PAGES } from "../core/config.js";
import { h } from "../core/dom.js";
import { clearSession, getUser, goTo, isAuthenticated } from "../core/session.js";
import { themeToggle } from "../core/theme.js";
import { createAlert } from "./alert.js";

/**
 * Verify the admin session, then render the sidebar and page header around the page.
 * Returns null when the browser is being sent to the login page.
 *
 * @param {{current: string, title: string, description?: string}} options  current = this page's file name
 */
export async function mountShell({ current, title, description }) {
  const user = await authorize();
  if (!user) return null;

  const alert = createAlert();
  const banner = createAlert();
  const actions = h("div", { class: "page-actions" });
  const main = h("main");

  const nav = h("ul", { class: "nav" }, PAGES.map((page) =>
    h("li", null, h("a", { href: page.href, "aria-current": page.href === current ? "page" : null }, page.label))));

  const logout = h("button", { class: "btn small", type: "button" }, "Sign out");
  logout.addEventListener("click", async () => {
    // Give the server a moment to revoke the token, but never block sign-out on it.
    await Promise.race([api("/auth/logout", { method: "POST" }).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    clearSession();
    goTo(LOGIN_PAGE);
  });

  const sidebar = h("aside", { class: "sidebar", id: "sidebar", "aria-label": "Main" },
    h("div", { class: "brand" }, h("strong", null, "Asterisk Appliance"), h("span", null, "PBX administration")),
    h("nav", null, nav),
    h("div", { class: "sidebar-foot" },
      h("div", { class: "whoami" }, user.username, h("span", null, user.role)),
      h("div", { class: "foot-actions" }, themeToggle(), logout)));

  const menu = h("button", { class: "btn small menu-btn", type: "button", "aria-controls": "sidebar", "aria-expanded": "false" }, "Menu");
  const content = h("div", { class: "content" },
    h("header", { class: "page-head" },
      h("div", { class: "head-main" }, menu,
        h("div", null, h("h1", null, title), description && h("p", { class: "lede" }, description))),
      actions),
    banner.el, alert.el, main);

  const app = h("div", { class: "app" }, sidebar, content);
  const setNav = (/** @type {boolean} */ open) => {
    app.classList.toggle("nav-open", open);
    menu.setAttribute("aria-expanded", String(open));
  };
  menu.addEventListener("click", () => setNav(!app.classList.contains("nav-open")));
  content.addEventListener("click", (event) => { if (event.target !== menu) setNav(false); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") setNav(false); });

  document.body.replaceChildren(app);

  checkHealth().then((result) => {
    if (!result.ok) banner.show(`Backend not reachable: ${result.error}`);
  });

  return { main, alert, actions, user };
}

/** @returns {Promise<{username: string, role: string} | null>} */
async function authorize() {
  if (!isAuthenticated()) {
    goTo(LOGIN_PAGE);
    return null;
  }
  try {
    const user = await get("/auth/me");
    if (user.role !== "admin") throw new ApiError("Administrator access required", 403);
    return user;
  } catch (error) {
    // Backend down: keep the cached identity so the page can show its own "not reachable" banner.
    if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
      return getUser() ?? { username: "unknown", role: "" };
    }
    clearSession();
    goTo(LOGIN_PAGE);
    return null;
  }
}
