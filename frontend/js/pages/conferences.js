// @ts-check
import { h } from "../core/dom.js";
import { CONFERENCES_NOTE, conferencesModel } from "../models/conferences.js";
import { mountCrud } from "../ui/crud.js";
import { mountShell } from "../ui/shell.js";

const page = await mountShell({
  current: "conferences.html",
  title: "Conference rooms",
  description: "ConfBridge rooms provisioned as native realtime dialplan steps. Managed rooms use extensions 600–699.",
});
if (page) {
  mountCrud(page, conferencesModel);
  page.main.append(h("p", { class: "note" }, CONFERENCES_NOTE));
}
