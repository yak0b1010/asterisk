// @ts-check
/** @type {import("../ui/crud.js").CrudModel} */
export const usersModel = {
  noun: "administrator",
  plural: "administrators",
  prefix: "user",
  endpoint: "/users",
  idOf: (u) => u.id,
  columns: [
    { label: "Username", cell: (u) => u.username },
    { label: "Email", cell: (u) => u.email },
    { label: "Role", cell: (u) => u.role },
  ],
  fields: [
    { name: "username", label: "Username", placeholder: "jdoe", required: true, autocomplete: "off" },
    { name: "email", label: "Email", type: "email", placeholder: "jdoe@example.com", required: true },
    { name: "password", label: "Password", type: "password", autocomplete: "new-password",
      hint: "Leave blank when editing to keep the current password." },
    { name: "role", label: "Role", type: "select", options: [["admin", "Admin"]] },
  ],
  toPayload: (v) => ({ username: v.username, email: v.email, password: v.password, role: v.role }),
  fromItem: (u) => ({ username: u.username, email: u.email, password: "", role: u.role }),
  deleteConfirm: (u) => `Delete administrator ${u.username}?`,
};
