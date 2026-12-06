// Payload and row mapping for every other resource page. No DOM or browser needed.
import assert from "node:assert/strict";
import { conferencesModel } from "../js/models/conferences.js";
import { dialplanModel } from "../js/models/dialplan.js";
import { memberPayload, queuesModel } from "../js/models/queues.js";
import { usersModel } from "../js/models/users.js";
import { voicemailModel } from "../js/models/voicemail.js";
import { cdrQuery, dispositionTone } from "../js/models/cdr.js";

/** Round-trip an item through the edit form and back to a payload, as the page does. */
const roundTrip = (model, item) => model.toPayload(model.fromItem(item), item);
const forbid = (payload, ...keys) => keys.forEach((k) => assert.ok(!(k in payload), `${k} must not be sent`));

// Administrators: password blank on edit; role stays admin; no is_active.
const user = { id: 8, username: "'<Admin>", email: "admin@example.invalid", role: "admin" };
assert.deepEqual(roundTrip(usersModel, user), { username: "'<Admin>", email: user.email, password: "", role: "admin" });
forbid(roundTrip(usersModel, user), "is_active");

// Dialplan: destination survives untouched, priority is an integer.
const dp = { id: 1, pattern: "_7XXX", context: "internal", priority: 1, application: "Dial", destination: "${PJSIP_DIAL_CONTACTS(7002)},20" };
assert.deepEqual(roundTrip(dialplanModel, dp), { pattern: "_7XXX", context: "internal", destination: dp.destination, priority: 1, application: "Dial" });
assert.equal(dialplanModel.toPayload({ ...dialplanModel.fromItem(dp), priority: "" }).priority, 1, "blank priority falls back to 1");

// Voicemail: context kept, PIN never prefilled, attach is a boolean.
const vm = { id: 2, mailbox: "010", context: "departments", full_name: "<Shared>", email: "", attach: "no" };
const vmForm = voicemailModel.fromItem(vm);
assert.equal(vmForm.password, "");
assert.equal(vmForm.attach, false);
assert.equal(roundTrip(voicemailModel, vm).context, "departments");
assert.equal(voicemailModel.fromItem({ ...vm, attach: "yes" }).attach, true);
assert.equal(voicemailModel.columns[0].cell(vm), "010@departments");

// Queues: numeric fields parsed, defaults applied, no "number" field, ids may contain quotes.
const queue = { id: "q-'support", name: "q-'support", strategy: "rrmemory", timeout: 20, wrapup_time: 2, max_len: 0, member_count: 1 };
assert.deepEqual(roundTrip(queuesModel, queue), { name: "q-'support", strategy: "rrmemory", wrapup_time: 2, max_len: 0, timeout: 20 });
forbid(roundTrip(queuesModel, queue), "number");
assert.equal(queuesModel.toPayload({ ...queuesModel.fromItem(queue), timeout: "" }).timeout, 60);
assert.deepEqual(memberPayload({ interface: "PJSIP/010", penalty: "" }), { interface: "PJSIP/010", penalty: 0 });

// Conferences: extension is sent unchanged, blank/0 max means unlimited (null), only managed rooms are editable.
const room = { id: "640", extension: "640", name: "ops-room", context: "internal", pin: "0042", max_members: 12, editable: true };
assert.deepEqual(roundTrip(conferencesModel, room), { name: "ops-room", extension: "640", pin: "0042", max_members: 12 });
assert.equal(conferencesModel.toPayload({ ...conferencesModel.fromItem(room), max_members: "" }).max_members, null);
assert.equal(conferencesModel.toPayload({ ...conferencesModel.fromItem(room), max_members: "0" }).max_members, null);
assert.equal(conferencesModel.canEdit({ ...room, editable: false }), false);
assert.equal(conferencesModel.idOf(room), "640");
const confForm = { disabledSet: null, input() { return this._input ??= {}; }, setHint() {} };
conferencesModel.onOpen(confForm, room);
assert.equal(confForm.input().disabled, true, "extension is read-only after creation");
conferencesModel.onOpen(confForm, null);
assert.equal(confForm.input().disabled, false);

// CDR: only filled filters are sent; dispositions map to badge tones.
assert.equal(cdrQuery({ src: "101", dst: "", disposition: "NO ANSWER", date_from: "", date_to: "2026-12-06" }),
  "src=101&disposition=NO+ANSWER&date_to=2026-12-06");
assert.equal(cdrQuery({ src: "", dst: "" }), "");
assert.deepEqual(["ANSWERED", "BUSY", "FAILED", "WHATEVER", undefined].map(dispositionTone), ["ok", "warn", "bad", "", ""]);

console.log("PASS: users, dialplan, voicemail, queues, conferences, cdr payloads match the native schema");
