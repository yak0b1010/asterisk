// @ts-check
import { mountShell } from "../ui/shell.js";
import { mountCrud } from "../ui/crud.js";
import { extensionsModel } from "../models/extensions.js";

const page = await mountShell({
  current: "extensions.html",
  title: "Extensions",
  description: "PJSIP accounts stored in PostgreSQL and read by Asterisk through ODBC realtime. New extensions get call routing automatically; edit routing on the Dialplan page and mailboxes on the Voicemail page. Deleting an extension keeps its routing and mailboxes and does not end active calls.",
});
if (page) mountCrud(page, extensionsModel);
