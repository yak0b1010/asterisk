// @ts-check
import { api } from "../core/api.js";
import { HOME_PAGE } from "../core/config.js";
import { h } from "../core/dom.js";
import { goTo, isAuthenticated, setSession } from "../core/session.js";
import { themeToggle } from "../core/theme.js";
import { createAlert } from "../ui/alert.js";
import { createForm } from "../ui/form.js";

if (isAuthenticated()) {
  goTo(HOME_PAGE);
} else {
  const alert = createAlert();
  const form = createForm("login", [
    { name: "username", label: "Username", placeholder: "admin", required: true, autocomplete: "username" },
    { name: "password", label: "Password", type: "password", required: true, autocomplete: "current-password" },
  ], {
    submitLabel: "Sign in",
    cancelLabel: null,
    onSubmit: async (values) => {
      alert.clear();
      try {
        const data = await api("/auth/login", { method: "POST", body: values, auth: false });
        setSession(data.token, data.user);
        goTo(HOME_PAGE);
      } catch (error) {
        alert.show(/** @type {Error} */ (error).message || "Sign in failed");
      }
    },
  });

  document.body.replaceChildren(h("div", { class: "login" },
    h("div", { class: "panel" },
      h("div", { class: "brand" }, h("strong", null, "Asterisk Appliance"), h("span", null, "PBX administration")),
      alert.el,
      form.el,
      h("div", { class: "foot" }, h("span", null, "Default login: admin / admin123"), themeToggle()))));
  form.input("username").focus();
}
