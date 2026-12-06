// @ts-check
import { mountShell } from "../ui/shell.js";
import { mountCrud } from "../ui/crud.js";
import { dialplanModel } from "../models/dialplan.js";

const page = await mountShell({
  current: "dialplan.html",
  title: "Dialplan",
  description: "Numbering plan patterns that Asterisk reads through ODBC realtime.",
});
if (page) mountCrud(page, dialplanModel);
