// @ts-check
import { h } from "../core/dom.js";

const RANGE_HINT = "Range: 600–699. Example: 640.";

/** @type {import("../ui/crud.js").CrudModel} */
export const conferencesModel = {
  noun: "conference room",
  plural: "conference rooms",
  prefix: "conf",
  endpoint: "/conferences",
  addLabel: "Add room",
  idOf: (room) => room.extension,
  // Rooms created outside this page ("Advanced") are edited on the Dialplan page only.
  canEdit: (room) => !!room.editable,
  columns: [
    { label: "Room", cell: (room) => room.name },
    { label: "Extension", cell: (room) => room.extension },
    { label: "PIN", cell: (room) => (room.pin ? "Set" : "Not set") },
    { label: "Max participants", cell: (room) => room.max_members ?? "0 (unlimited)" },
    { label: "Management", cell: (room) => h("span", { class: `badge ${room.editable ? "ok" : "info"}` }, room.editable ? "Managed" : "Advanced") },
  ],
  fields: [
    { name: "name", label: "Room name", placeholder: "project-room", maxlength: 40, required: true },
    { name: "extension", label: "Extension", placeholder: "640", inputmode: "numeric", maxlength: 3, required: true, hint: RANGE_HINT },
    { name: "pin", label: "PIN (optional)", placeholder: "0040", inputmode: "numeric", maxlength: 32, autocomplete: "off",
      hint: "Digits only. Leave blank for no PIN." },
    { name: "max_members", label: "Max participants (optional)", type: "number", min: 0, max: 10000, placeholder: "0",
      hint: "Leave blank or 0 for unlimited." },
  ],
  toPayload: (v) => {
    const raw = String(v.max_members).trim();
    const max = raw === "" ? null : parseInt(raw, 10);
    return { name: v.name.trim(), extension: v.extension.trim(), pin: v.pin.trim(), max_members: max === 0 ? null : max };
  },
  fromItem: (room) => ({ name: room.name, extension: room.extension, pin: room.pin || "", max_members: room.max_members ?? "" }),
  deleteConfirm: (room) =>
    `Delete conference room ${room.extension}? This removes its dialplan entry route; callers already in the bridge stay connected.`,
  onOpen(form, room) {
    form.input("extension").disabled = !!room;
    form.setHint("extension", room ? "The extension cannot be changed after creation." : RANGE_HINT);
  },
};

export const CONFERENCES_NOTE =
  "Rooms marked Advanced were created outside this page and must be edited on the Dialplan page. " +
  "The system demo conference at 040 is outside the managed range and remains a Dialplan-only route. " +
  "Deleting a room removes its entry route; callers already in the bridge stay connected until they hang up.";
