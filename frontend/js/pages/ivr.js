// @ts-check
import { h } from "../core/dom.js";
import { mountShell } from "../ui/shell.js";

// The backend answers every /api/ivr request with 501 until the IVR provisioning design is approved,
// so this page makes no API calls. Replace this module with a mountCrud() page when the API exists.
const page = await mountShell({
  current: "ivr.html",
  title: "IVR",
  description: "Interactive voice response menus.",
});

if (page) {
  page.main.append(
    h("div", { class: "notice info" },
      "The managed IVR editor is unavailable until its provisioning design is approved. " +
      "Existing IVRs run normally from dialplan records; inspect their steps on the Dialplan page."),
    h("div", null, h("a", { class: "btn", href: "dialplan.html" }, "Open dialplan")));
}
