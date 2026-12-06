// @ts-check
/** @type {import("../ui/crud.js").CrudModel} */
export const dialplanModel = {
  noun: "dialplan entry",
  plural: "dialplan entries",
  prefix: "dp",
  endpoint: "/dialplan",
  addLabel: "Add entry",
  idOf: (d) => d.id,
  columns: [
    { label: "Pattern", cell: (d) => d.pattern },
    { label: "Context", cell: (d) => d.context },
    { label: "Destination", cell: (d) => d.destination },
    { label: "Priority", cell: (d) => d.priority },
    { label: "Application", cell: (d) => d.application },
  ],
  fields: [
    { name: "pattern", label: "Pattern", placeholder: "_1XXX", required: true },
    { name: "context", label: "Context", value: "internal", required: true },
    { name: "destination", label: "Application arguments", placeholder: "${PJSIP_DIAL_CONTACTS(1001)},20" },
    { name: "priority", label: "Priority", type: "number", value: "1", required: true },
    { name: "application", label: "Application", value: "Dial", required: true },
  ],
  toPayload: (v) => ({
    pattern: v.pattern,
    context: v.context,
    destination: v.destination,
    priority: parseInt(v.priority, 10) || 1,
    application: v.application,
  }),
  fromItem: (d) => ({ pattern: d.pattern, context: d.context, destination: d.destination, priority: String(d.priority), application: d.application }),
};
