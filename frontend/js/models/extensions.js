// @ts-check

/** The voicemail PIN suggests "0" + extension until the admin types their own. */
let pinEdited = false;

/** @param {ReturnType<typeof import("../ui/form.js").createForm>} form */
function syncVoicemail(form) {
  const enabled = form.input("voicemail").checked;
  form.group("pin").hidden = !enabled;
  form.group("email").hidden = !enabled;
  if (!pinEdited) {
    const number = form.input("extension").value.trim();
    form.input("pin").value = number ? "0" + number : "";
  }
}

/** @type {import("../ui/crud.js").CrudModel} */
export const extensionsModel = {
  noun: "extension",
  plural: "extensions",
  prefix: "ext",
  endpoint: "/extensions",
  perPage: 50,
  idOf: (e) => e.id,
  columns: [
    { label: "Number", cell: (e) => e.id },
    { label: "Caller ID", cell: (e) => e.callerid },
    { label: "Technology", cell: () => "PJSIP" },
    { label: "Context", cell: (e) => e.context },
    { label: "Mailbox references", cell: (e) => e.mailboxes },
  ],
  fields: [
    { name: "extension", label: "Extension number / SIP login", placeholder: "101", inputmode: "numeric", maxlength: 32, required: true },
    { name: "display_name", label: "Display name", placeholder: "Alice", maxlength: 40 },
    { name: "secret", label: "SIP password", type: "password", maxlength: 80, autocomplete: "new-password",
      hint: "Required when creating. Leave blank when editing to keep the current password.", full: true },
    { name: "voicemail", label: "Create voicemail", type: "checkbox" },
    { name: "pin", label: "Voicemail PIN (digits only)", type: "password", inputmode: "numeric", maxlength: 80, autocomplete: "new-password" },
    { name: "email", label: "Voicemail email (optional)", type: "email", maxlength: 80, autocomplete: "email" },
    { name: "mailboxes", label: "Existing mailbox references", placeholder: "1001@default", maxlength: 40 },
    { name: "context", label: "Context", value: "internal", maxlength: 40 },
  ],
  toPayload(v, editing) {
    if (editing) {
      return {
        extension: v.extension.trim(),
        secret: v.secret,
        callerid: v.display_name,
        context: v.context || "internal",
        mailboxes: v.mailboxes,
      };
    }
    const payload = { extension: v.extension.trim(), secret: v.secret, display_name: v.display_name.trim() };
    return v.voicemail ? { ...payload, voicemail: { pin: v.pin, email: v.email.trim() } } : payload;
  },
  fromItem: (e) => ({
    extension: e.id, display_name: e.callerid || "", secret: "",
    context: e.context || "internal", mailboxes: e.mailboxes || "",
  }),
  savedMessage: (creating) => creating
    ? "Extension and call routing created. Register your phone using the extension number."
    : "Extension updated. Existing routing and voicemail settings remain unchanged.",
  deleteConfirm: (e) => `Delete endpoint ${e.id}? Mailboxes, routing and active calls remain unchanged.`,
  deleteMessage: (r) =>
    `${r.message}. Retained shared objects: ${(r.retained_shared_objects ?? []).join(", ") || "none"}. ` +
    `Remaining references: ${JSON.stringify(r.remaining_references)}. ${r.warning}`,
  setup(form) {
    form.input("voicemail").addEventListener("change", () => syncVoicemail(form));
    form.input("extension").addEventListener("input", () => syncVoicemail(form));
    form.input("pin").addEventListener("input", () => { pinEdited = true; });
  },
  onOpen(form, item) {
    pinEdited = false;
    const creating = !item;
    form.input("extension").readOnly = !creating;
    form.setLabel("display_name", creating ? "Display name" : "Caller ID (maximum 40 characters)");
    for (const name of ["voicemail", "pin", "email"]) form.group(name).hidden = !creating;
    for (const name of ["mailboxes", "context"]) form.group(name).hidden = creating;
    if (creating) syncVoicemail(form);
  },
};
