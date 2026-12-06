// @ts-check
/** @type {import("../ui/crud.js").CrudModel} */
export const voicemailModel = {
  noun: "mailbox",
  plural: "mailboxes",
  prefix: "vm",
  endpoint: "/voicemail",
  idOf: (v) => v.id,
  columns: [
    { label: "Mailbox", cell: (v) => `${v.mailbox}@${v.context}` },
    { label: "Full name", cell: (v) => v.full_name },
    { label: "Email", cell: (v) => v.email },
    { label: "Attach audio", cell: (v) => v.attach },
  ],
  fields: [
    { name: "context", label: "Mailbox context", value: "default", maxlength: 80 },
    { name: "mailbox", label: "Mailbox", placeholder: "1001", required: true },
    { name: "password", label: "PIN", type: "password", autocomplete: "new-password",
      hint: "Leave blank when editing to keep the current PIN." },
    { name: "full_name", label: "Full name", placeholder: "John Doe" },
    { name: "email", label: "Email", type: "email", placeholder: "john@example.com" },
    { name: "attach", label: "Attach audio to email", type: "checkbox" },
  ],
  toPayload: (v) => ({
    mailbox: v.mailbox, context: v.context, password: v.password,
    full_name: v.full_name, email: v.email, attach: v.attach,
  }),
  // The API never returns the PIN, so it is left blank and a blank PIN keeps the stored one.
  fromItem: (v) => ({
    mailbox: v.mailbox, context: v.context, password: "",
    full_name: v.full_name || "", email: v.email || "", attach: v.attach === "yes",
  }),
};
