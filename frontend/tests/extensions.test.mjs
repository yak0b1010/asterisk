// Extension model: create/edit payloads and the voicemail PIN default. No DOM or browser needed.
import assert from "node:assert/strict";
import { extensionsModel as model } from "../js/models/extensions.js";

// Minimal stand-in for ui/form.js: inputs/groups the model's hooks touch.
function fakeForm() {
  const inputs = Object.fromEntries(["extension", "voicemail", "pin", "email"].map((n) => [n, { value: "", checked: false, listeners: {}, addEventListener(e, f) { this.listeners[e] = f; } }]));
  const groups = Object.fromEntries(["voicemail", "pin", "email", "mailboxes", "context"].map((n) => [n, { hidden: false }]));
  const labels = {};
  return { inputs, groups, labels, input: (n) => inputs[n], group: (n) => groups[n], setLabel: (n, t) => { labels[n] = t; } };
}

const endpoint = { id: "0017", callerid: '"<Office>" <0017>', context: "internal", mailboxes: "0017@default" };

// Edit: payload carries callerid/context/mailboxes, never voicemail or is_active.
const edit = model.toPayload({ ...model.fromItem(endpoint), voicemail: false, pin: "", email: "" }, endpoint);
assert.deepEqual(edit, { extension: "0017", secret: "", callerid: endpoint.callerid, context: "internal", mailboxes: "0017@default" });
assert.ok(!("is_active" in edit) && !("email" in edit) && !("voicemail" in edit));

// Create without voicemail.
const base = { extension: " 103 ", display_name: " Bob ", secret: "pw", voicemail: false, pin: "x", email: "x", mailboxes: "", context: "internal" };
assert.deepEqual(model.toPayload(base, null), { extension: "103", secret: "pw", display_name: "Bob" });

// Create with voicemail.
const withVm = model.toPayload({ ...base, voicemail: true, pin: "00123", email: " a@example.test " }, null);
assert.deepEqual(withVm.voicemail, { pin: "00123", email: "a@example.test" });
assert.ok(!("context" in withVm) && !("mailboxes" in withVm));

// PIN defaults to "0" + extension until the admin types one.
const form = fakeForm();
model.setup(form);
model.onOpen(form, null);
assert.equal(form.groups.pin.hidden, true, "PIN hidden until voicemail is ticked");
assert.equal(form.groups.mailboxes.hidden, true);
form.inputs.extension.value = "101";
form.inputs.voicemail.checked = true;
form.inputs.voicemail.listeners.change();
assert.equal(form.groups.pin.hidden, false);
assert.equal(form.inputs.pin.value, "0101");
form.inputs.pin.value = "00123";
form.inputs.pin.listeners.input();
form.inputs.extension.value = "102";
form.inputs.extension.listeners.input();
assert.equal(form.inputs.pin.value, "00123", "an edited PIN is not overwritten");

// Opening for edit locks the number and swaps the option groups; reopening resets the PIN tracking.
model.onOpen(form, endpoint);
assert.equal(form.inputs.extension.readOnly, true);
assert.equal(form.groups.context.hidden, false);
assert.equal(form.groups.voicemail.hidden, true);
model.onOpen(form, null);
assert.equal(form.inputs.extension.readOnly, false);
form.inputs.extension.value = "104";
form.inputs.voicemail.listeners.change();
assert.equal(form.inputs.pin.value, "0104");

// Delete confirmation and result text.
assert.match(model.deleteConfirm(endpoint), /0017/);
const message = model.deleteMessage({ message: "extension deleted", retained_shared_objects: ["ps_auths"], remaining_references: { queue_members: 1 }, warning: "Review routing" });
assert.match(message, /ps_auths/);
assert.match(message, /queue_members/);
assert.equal(model.perPage, 50);

console.log("PASS: extensions model builds create/edit payloads, PIN default, delete messages");
