// @ts-check
import { del, get, post, seg } from "../core/api.js";
import { h } from "../core/dom.js";
import { memberFields, memberPayload, queuesModel } from "../models/queues.js";
import { createAlert } from "../ui/alert.js";
import { mountCrud } from "../ui/crud.js";
import { createForm } from "../ui/form.js";
import { mountShell } from "../ui/shell.js";
import { createTable } from "../ui/table.js";

const page = await mountShell({
  current: "queues.html",
  title: "Queues",
  description: "Queues and agents that Asterisk reads through ODBC realtime. Dial-in numbers are separate Dialplan entries that use the Queue application.",
});

if (page) {
  /** @type {any | null} */
  let current = null;

  const memberAlert = createAlert();
  const heading = h("h2");
  const table = createTable({
    columns: [
      { label: "Interface", cell: (m) => m.interface },
      { label: "Penalty", cell: (m) => m.penalty },
      { label: "Paused", cell: (m) => (m.paused ? "yes" : "no") },
    ],
    empty: "No members in this queue.",
    onError: (message) => memberAlert.show(message),
    rowActions: (m) => [{ label: "Remove", tone: "danger", onClick: () => removeMember(m) }],
  });
  const form = createForm("qm", memberFields, {
    submitLabel: "Add member",
    cancelLabel: null,
    onSubmit: async (values) => {
      if (!current) return;
      memberAlert.clear();
      try {
        await post(`/queues/${seg(current.id)}/members`, memberPayload(values));
        form.reset();
        await loadMembers();
      } catch (error) {
        memberAlert.show(/** @type {Error} */ (error).message || "Could not add the member.");
      }
    },
  });
  const section = h("section", { hidden: true },
    h("div", { class: "section-head" }, heading,
      h("button", { class: "btn small", type: "button", onclick: () => { section.hidden = true; current = null; } }, "Close")),
    memberAlert.el,
    h("div", { class: "panel" }, form.el),
    table.el);

  async function loadMembers() {
    table.setRows(await get(`/queues/${seg(current.id)}/members`));
  }

  async function removeMember(/** @type {any} */ member) {
    if (!confirm("Remove this member?")) return;
    await del(`/queues/${seg(current.id)}/members/${member.id}`);
    await loadMembers();
    crud.reload(); // refreshes the member count in the queue list
  }

  const crud = mountCrud(page, {
    ...queuesModel,
    extraActions: [{
      label: "Members",
      run: async (queue) => {
        current = queue;
        heading.textContent = `Members of ${queue.name}`;
        memberAlert.clear();
        section.hidden = false;
        await loadMembers();
        section.scrollIntoView({ block: "nearest" });
      },
    }],
  });
  page.main.append(section);
}
