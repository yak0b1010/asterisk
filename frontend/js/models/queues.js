// @ts-check
/** @type {import("../ui/crud.js").CrudModel} */
export const queuesModel = {
  noun: "queue",
  plural: "queues",
  prefix: "q",
  endpoint: "/queues",
  idOf: (q) => q.id,
  columns: [
    { label: "Name", cell: (q) => q.name },
    { label: "Strategy", cell: (q) => q.strategy },
    { label: "Members", cell: (q) => q.member_count },
    { label: "Timeout", cell: (q) => q.timeout },
  ],
  fields: [
    { name: "name", label: "Queue name", placeholder: "Support", required: true },
    { name: "strategy", label: "Strategy", type: "select", options: [
      ["ringall", "Ring all"], ["leastrecent", "Least recent"], ["fewestcalls", "Fewest calls"],
      ["random", "Random"], ["rrmemory", "Round robin with memory"],
    ] },
    { name: "timeout", label: "Timeout (seconds)", type: "number", value: "60" },
    { name: "wrapup_time", label: "Wrap-up time (seconds)", type: "number", value: "0" },
    { name: "max_len", label: "Maximum length", type: "number", value: "0", hint: "0 means unlimited." },
  ],
  toPayload: (v) => ({
    name: v.name,
    strategy: v.strategy,
    wrapup_time: parseInt(v.wrapup_time, 10) || 0,
    max_len: parseInt(v.max_len, 10) || 0,
    timeout: parseInt(v.timeout, 10) || 60,
  }),
  fromItem: (q) => ({
    name: q.name, strategy: q.strategy, timeout: String(q.timeout),
    wrapup_time: String(q.wrapup_time), max_len: String(q.max_len),
  }),
  deleteConfirm: (q) => `Delete queue ${q.name}?`,
};

/** @type {import("../ui/form.js").Field[]} */
export const memberFields = [
  { name: "interface", label: "Interface", placeholder: "PJSIP/1001", required: true },
  { name: "penalty", label: "Penalty", type: "number", value: "0" },
];

export const memberPayload = (/** @type {Record<string, any>} */ v) => ({
  interface: v.interface,
  penalty: parseInt(v.penalty, 10) || 0,
});
