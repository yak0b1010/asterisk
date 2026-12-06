// @ts-check
/** Single source of truth for pages. Add a page here and create its HTML file + js/pages module. */

export const LOGIN_PAGE = "index.html";
export const HOME_PAGE = "dashboard.html";

/** @type {ReadonlyArray<{href: string, label: string}>} */
export const PAGES = [
  { href: "dashboard.html", label: "Dashboard" },
  { href: "extensions.html", label: "Extensions" },
  { href: "users.html", label: "Administrators" },
  { href: "dialplan.html", label: "Dialplan" },
  { href: "voicemail.html", label: "Voicemail" },
  { href: "queues.html", label: "Queues" },
  { href: "conferences.html", label: "Conferences" },
  { href: "ivr.html", label: "IVR" },
  { href: "cdr.html", label: "Call records" },
];
