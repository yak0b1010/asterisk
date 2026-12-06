// @ts-check
import { mountShell } from "../ui/shell.js";
import { mountCrud } from "../ui/crud.js";
import { usersModel } from "../models/users.js";

const page = await mountShell({
  current: "users.html",
  title: "Administrators",
  description: "Dashboard administrators only. Employees use SIP extensions, not dashboard accounts.",
});
if (page) mountCrud(page, usersModel);
