"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  acknowledgeSop,
  addAsset,
  addCeoNote,
  addClient,
  addDeal,
  addExpense,
  assignAsset,
  clockToggle,
  createInvoice,
  createMeeting,
  createSop,
  createTask,
  deleteCeoNote,
  moveDeal,
  moveTask,
  postAnnouncement,
  recordPayment,
  requestLeave,
  returnAsset,
  setExpenseStatus,
  setInvoiceStatus,
  setLeaveStatus,
  setMemberActive,
  setMemberRole,
} from "@/app/actions";

const TASK_STATUSES = ["Backlog", "To Do", "In Progress", "Done"];
const DEAL_STAGES = ["Lead", "Qualified", "Proposal", "Negotiation", "Won"];
const INVOICE_STATUSES = ["Draft", "Sent", "Paid", "Overdue"];

const inputStyle: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 999,
  padding: "6px 12px",
  fontSize: 13,
};
const selectStyle: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: 999,
  padding: "4px 8px",
  fontSize: 11,
  fontWeight: 600,
  background: "white",
};

function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: true } | { error: string }>, after?: () => void) => {
    setError(null);
    start(async () => {
      const res = await fn();
      if ("error" in res) setError(res.error);
      else {
        after?.();
        router.refresh();
      }
    });
  };
  return { pending, error, run };
}

/* Tasks -------------------------------------------------------------------- */

export function AddTask({ status }: { status: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const { pending, error, run } = useAction();
  if (!open)
    return (
      <button
        className="btn"
        style={{ width: "100%", borderStyle: "dashed", marginTop: 4 }}
        onClick={() => setOpen(true)}
      >
        + Add task
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createTask(title, status), () => {
          setTitle("");
          setOpen(false);
        });
      }}
      style={{ marginTop: 4 }}
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title…"
        style={{ width: "100%", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 10px", fontSize: 13 }}
      />
      {error && <div className="meta" style={{ color: "var(--danger)" }}>{error}</div>}
      <div className="actions" style={{ marginTop: 6 }}>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
        <button className="btn" type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function TaskMover({ id, status }: { id: string; status: string }) {
  const { pending, run } = useAction();
  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => run(() => moveTask(id, e.target.value))}
      style={{ border: "1px solid var(--border)", borderRadius: 999, padding: "4px 8px", fontSize: 11, fontWeight: 600, background: "white" }}
      aria-label="Move task"
    >
      {TASK_STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}

/* Approvals (leave + expense) --------------------------------------------- */

export function Decision({ kind, id }: { kind: "leave" | "expense"; id: string }) {
  const { pending, error, run } = useAction();
  const approve = () =>
    run(() =>
      kind === "leave" ? setLeaveStatus(id, "approved") : setExpenseStatus(id, "Approved"),
    );
  const reject = () =>
    run(() =>
      kind === "leave" ? setLeaveStatus(id, "rejected") : setExpenseStatus(id, "Rejected"),
    );
  return (
    <div className="actions">
      <button className="btn primary" onClick={approve} disabled={pending}>
        Approve
      </button>
      <button className="btn danger" onClick={reject} disabled={pending}>
        Reject
      </button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </div>
  );
}

/* Payroll ------------------------------------------------------------------ */

export function RecordPaymentButton({ employeeId, amount, paid }: { employeeId: string; amount: number; paid: boolean }) {
  const { pending, error, run } = useAction();
  if (paid) return <span className="pill success">Paid</span>;
  return (
    <>
      <button className="btn primary" onClick={() => run(() => recordPayment(employeeId, amount))} disabled={pending}>
        {pending ? "Recording…" : "Record payment"}
      </button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </>
  );
}

/* SOPs --------------------------------------------------------------------- */

export function AcknowledgeButton({ sopId, acknowledged }: { sopId: string; acknowledged: boolean }) {
  const { pending, run } = useAction();
  if (acknowledged) return <span className="pill success">Acknowledged</span>;
  return (
    <button className="btn primary" onClick={() => run(() => acknowledgeSop(sopId))} disabled={pending}>
      {pending ? "Saving…" : "Acknowledge"}
    </button>
  );
}

/* Equipment ---------------------------------------------------------------- */

export function AssetControl({
  assetId,
  status,
  employees,
}: {
  assetId: string;
  status: string;
  employees: { id: string; full_name: string }[];
}) {
  const { pending, error, run } = useAction();
  const [emp, setEmp] = useState(employees[0]?.id ?? "");
  if (status === "Assigned" || status === "Return needed") {
    return (
      <button className="btn" onClick={() => run(() => returnAsset(assetId))} disabled={pending}>
        {pending ? "…" : "Mark returned"}
      </button>
    );
  }
  return (
    <div className="actions" style={{ alignItems: "center" }}>
      <select
        value={emp}
        onChange={(e) => setEmp(e.target.value)}
        style={{ border: "1px solid var(--border)", borderRadius: 999, padding: "4px 8px", fontSize: 11, background: "white" }}
      >
        {employees.map((e) => (
          <option key={e.id} value={e.id}>
            {e.full_name}
          </option>
        ))}
      </select>
      <button className="btn primary" onClick={() => run(() => assignAsset(assetId, emp))} disabled={pending || !emp}>
        Assign
      </button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </div>
  );
}

/* Generic toggle "create" forms ------------------------------------------- */

export function CreateSop() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>Create SOP</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createSop(title), () => {
          setTitle("");
          setOpen(false);
        });
      }}
      className="actions"
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SOP title…" autoFocus
        style={{ border: "1px solid var(--border)", borderRadius: 999, padding: "6px 12px", fontSize: 13 }} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Add"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function AddAsset() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>Add asset</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addAsset(name, Number(value)), () => {
          setName("");
          setValue("");
          setOpen(false);
        });
      }}
      className="actions"
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Asset name…" autoFocus
        style={{ border: "1px solid var(--border)", borderRadius: 999, padding: "6px 12px", fontSize: 13 }} />
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Value" inputMode="numeric"
        style={{ border: "1px solid var(--border)", borderRadius: 999, padding: "6px 12px", fontSize: 13, width: 90 }} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Add"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function PostAnnouncement() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>New announcement</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => postAnnouncement(title, body), () => {
          setTitle("");
          setBody("");
          setOpen(false);
        });
      }}
      style={{ display: "grid", gap: 8, width: 320 }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title…" autoFocus
        style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "8px 12px", fontSize: 13 }} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message…" rows={2}
        style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "8px 12px", fontSize: 13, resize: "vertical" }} />
      <div className="actions">
        <button className="btn primary" type="submit" disabled={pending}>{pending ? "Posting…" : "Post"}</button>
        <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

/* CRM: clients + deals ------------------------------------------------------ */

export function AddClient() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn" onClick={() => setOpen(true)}>Add client</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addClient(name), () => {
          setName("");
          setOpen(false);
        });
      }}
      className="actions"
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Client name…" autoFocus style={inputStyle} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Add"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function AddDeal({ clients }: { clients: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [client, setClient] = useState(clients[0]?.id ?? "");
  const [value, setValue] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>Add deal</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addDeal(client, Number(value)), () => {
          setValue("");
          setOpen(false);
        });
      }}
      className="actions"
    >
      <select value={client} onChange={(e) => setClient(e.target.value)} style={selectStyle}>
        {clients.length === 0 && <option value="">No clients yet</option>}
        {clients.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Value" inputMode="numeric" autoFocus
        style={{ ...inputStyle, width: 90 }} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Add"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function DealMover({ id, stage }: { id: string; stage: string }) {
  const { pending, run } = useAction();
  return (
    <select
      value={stage}
      disabled={pending}
      onChange={(e) => run(() => moveDeal(id, e.target.value))}
      style={selectStyle}
      aria-label="Move deal"
    >
      {DEAL_STAGES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}

/* Money: invoices + expenses ------------------------------------------------ */

export function CreateInvoice({ clients }: { clients: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [client, setClient] = useState(clients[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>Create invoice</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createInvoice(client, Number(amount)), () => {
          setAmount("");
          setOpen(false);
        });
      }}
      className="actions"
    >
      <select value={client} onChange={(e) => setClient(e.target.value)} style={selectStyle}>
        {clients.length === 0 && <option value="">No clients yet</option>}
        {clients.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" inputMode="numeric" autoFocus
        style={{ ...inputStyle, width: 100 }} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Create"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function InvoiceStatusControl({ id, status }: { id: string; status: string }) {
  const { pending, run } = useAction();
  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => run(() => setInvoiceStatus(id, e.target.value))}
      style={selectStyle}
      aria-label="Invoice status"
    >
      {INVOICE_STATUSES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}

export function AddExpense() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn" onClick={() => setOpen(true)}>Log expense</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addExpense(category, Number(amount)), () => {
          setCategory("");
          setAmount("");
          setOpen(false);
        });
      }}
      className="actions"
    >
      <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (e.g. Travel)…" autoFocus style={inputStyle} />
      <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" inputMode="numeric"
        style={{ ...inputStyle, width: 90 }} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Submit"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

/* Time: clock, leave, meetings ----------------------------------------------- */

export function ClockButton({ clockedIn, since }: { clockedIn: boolean; since: string | null }) {
  const { pending, error, run } = useAction();
  return (
    <div className="actions" style={{ alignItems: "center" }}>
      {clockedIn && <span className="pill success">In since {since}</span>}
      <button
        className={`btn ${clockedIn ? "danger" : "primary"}`}
        onClick={() => run(() => clockToggle())}
        disabled={pending}
      >
        {pending ? "…" : clockedIn ? "Clock out" : "Clock in"}
      </button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </div>
  );
}

export function RequestLeave() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("Annual leave");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn" onClick={() => setOpen(true)}>Request leave</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => requestLeave(type, start, end), () => {
          setStart("");
          setEnd("");
          setOpen(false);
        });
      }}
      className="actions"
      style={{ flexWrap: "wrap" }}
    >
      <select value={type} onChange={(e) => setType(e.target.value)} style={selectStyle}>
        {["Annual leave", "Sick leave", "Unpaid leave", "Other"].map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>
      <input type="date" value={start} onChange={(e) => setStart(e.target.value)} style={inputStyle} aria-label="Start date" />
      <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} style={inputStyle} aria-label="End date" />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Request"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function ScheduleMeeting() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [location, setLocation] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>Schedule meeting</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createMeeting(title, start, location), () => {
          setTitle("");
          setStart("");
          setLocation("");
          setOpen(false);
        });
      }}
      className="actions"
      style={{ flexWrap: "wrap" }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meeting title…" autoFocus style={inputStyle} />
      <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} style={inputStyle} aria-label="Start time" />
      <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location / link" style={inputStyle} />
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "…" : "Schedule"}</button>
      <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

/* CEO Space ------------------------------------------------------------------- */

export function AddNote() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const { pending, error, run } = useAction();
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>New private note</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addCeoNote(title, body), () => {
          setTitle("");
          setBody("");
          setOpen(false);
        });
      }}
      style={{ display: "grid", gap: 8, width: 320 }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title…" autoFocus
        style={{ ...inputStyle, borderRadius: 10, padding: "8px 12px" }} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Private to you — strategy, hiring, decisions…" rows={2}
        style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "8px 12px", fontSize: 13, resize: "vertical" }} />
      <div className="actions">
        <button className="btn primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save note"}</button>
        <button className="btn" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </form>
  );
}

export function DeleteNote({ id }: { id: string }) {
  const { pending, run } = useAction();
  return (
    <button className="btn" onClick={() => run(() => deleteCeoNote(id))} disabled={pending} aria-label="Delete note">
      {pending ? "…" : "Delete"}
    </button>
  );
}

export function AccessControl({
  profileId,
  role,
  status,
  isSelf,
}: {
  profileId: string;
  role: string;
  status: string;
  isSelf: boolean;
}) {
  const { pending, error, run } = useAction();
  if (role === "CEO" || isSelf) return <span className="meta">—</span>;
  const active = status === "active";
  return (
    <div className="actions" style={{ alignItems: "center" }}>
      {role === "HR" ? (
        <button className="btn" onClick={() => run(() => setMemberRole(profileId, "Member"))} disabled={pending}>
          Revoke HR
        </button>
      ) : (
        <button className="btn" onClick={() => run(() => setMemberRole(profileId, "HR"))} disabled={pending}>
          Grant HR
        </button>
      )}
      <button
        className={`btn ${active ? "danger" : "primary"}`}
        onClick={() => run(() => setMemberActive(profileId, !active))}
        disabled={pending}
      >
        {active ? "Deactivate" : "Reactivate"}
      </button>
      {error && <span className="meta" style={{ color: "var(--danger)" }}>{error}</span>}
    </div>
  );
}
