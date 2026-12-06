// @ts-check
import { mountShell } from "../ui/shell.js";
import { mountCrud } from "../ui/crud.js";
import { voicemailModel } from "../models/voicemail.js";

const page = await mountShell({
  current: "voicemail.html",
  title: "Voicemail",
  description: "Mailboxes that Asterisk reads through ODBC realtime voicemail.",
});
if (page) mountCrud(page, voicemailModel);
