// @ts-check

/** @type {import("../ui/form.js").Field[]} */
export const cdrFields = [
  { name: "src", label: "Source", placeholder: "from extension" },
  { name: "dst", label: "Destination", placeholder: "to extension" },
  { name: "disposition", label: "Disposition", type: "select", options: [
    ["", "Any"], ["ANSWERED", "Answered"], ["BUSY", "Busy"], ["NO ANSWER", "No answer"],
    ["FAILED", "Failed"], ["CONGESTION", "Congestion"],
  ] },
  { name: "date_from", label: "From date", type: "date" },
  { name: "date_to", label: "To date", type: "date" },
];

/** Query string for the filled-in filters only. @param {Record<string, any>} values */
export function cdrQuery(values) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.append(key, value);
  return params.toString();
}

/** @param {string} [disposition] @returns {"ok"|"warn"|"bad"|""} */
export function dispositionTone(disposition) {
  /** @type {Record<string, "ok"|"warn"|"bad">} */
  const tones = { ANSWERED: "ok", BUSY: "warn", "NO ANSWER": "warn", FAILED: "bad", CONGESTION: "bad" };
  return tones[disposition ?? ""] ?? "";
}
