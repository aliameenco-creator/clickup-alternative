"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  acknowledgeSop,
  addAsset,
  assignAsset,
  createSop,
  createTask,
  moveTask,
  postAnnouncement,
  recordPayment,
  returnAsset,
  setExpenseStatus,
  setLeaveStatus,
} from "@/app/actions";

const TASK_STATUSES = ["Backlog", "To Do", "In Progress", "Done"];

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
