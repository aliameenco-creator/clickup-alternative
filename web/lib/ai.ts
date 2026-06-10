import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Deterministic "ask your business" engine.
 *
 * Routes a plain-English question to live queries against the caller's own
 * Supabase client — so Row Level Security scopes every answer to what that
 * user is allowed to see (a Member only ever gets their own slice). No LLM
 * key is needed; when one is added later this becomes the data-fetch step.
 */

function usd(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}

function dateLabel(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

type Db = SupabaseClient;

async function payrollAnswer(s: Db): Promise<string> {
  const [p, pay] = await Promise.all([
    s.from("payroll").select("base_salary, employee:employees(full_name)"),
    s.from("salary_payments").select("amount, paid_at").order("paid_at", { ascending: false }),
  ]);
  const rows = (p.data ?? []) as any[];
  if (rows.length === 0) return "No payroll records are visible to you.";
  const total = rows.reduce((sum, r) => sum + Number(r.base_salary ?? 0), 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const paidThisMonth = ((pay.data ?? []) as any[])
    .filter((r) => r.paid_at && new Date(r.paid_at) >= monthStart)
    .reduce((sum, r) => sum + Number(r.amount ?? 0), 0);
  return (
    `Monthly payroll is ${usd(total)} across ${rows.length} ${rows.length === 1 ? "person" : "people"}. ` +
    `${usd(paidThisMonth)} has been recorded as paid so far this month.`
  );
}

async function workingOnAnswer(s: Db): Promise<string> {
  const { data } = await s
    .from("tasks")
    .select("title, status, assignee:profiles(full_name)")
    .neq("status", "Done")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "No open tasks right now — the board is clear.";
  const inProgress = rows.filter((r) => r.status === "In Progress");
  const lines = (inProgress.length ? inProgress : rows)
    .slice(0, 8)
    .map((r) => `• ${r.assignee?.full_name ?? "Unassigned"} — ${r.title}`);
  const head = inProgress.length
    ? `${inProgress.length} task(s) are in progress right now:`
    : `Nothing is marked In Progress, but ${rows.length} task(s) are open:`;
  return [head, ...lines].join("\n");
}

async function moneyAnswer(s: Db): Promise<string> {
  const { data } = await s.from("invoices").select("number, amount, status");
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "No invoices are visible to you.";
  const paid = rows.filter((r) => r.status === "Paid").reduce((x, r) => x + Number(r.amount), 0);
  const outstanding = rows
    .filter((r) => r.status === "Sent" || r.status === "Overdue")
    .reduce((x, r) => x + Number(r.amount), 0);
  const overdue = rows.filter((r) => r.status === "Overdue").map((r) => r.number);
  return (
    `Revenue collected: ${usd(paid)}. Outstanding: ${usd(outstanding)}. ` +
    (overdue.length ? `Overdue invoices: ${overdue.join(", ")}.` : "No invoices are overdue.")
  );
}

async function leaveAnswer(s: Db): Promise<string> {
  const today = new Date().toISOString().slice(0, 10);
  const [lv, clocked] = await Promise.all([
    s
      .from("leave_requests")
      .select("type, start_date, end_date, status, employee:employees(full_name)")
      .neq("status", "rejected"),
    s.from("time_entries").select("employee:employees(full_name)").is("clock_out", null),
  ]);
  const leave = (lv.data ?? []) as any[];
  const away = leave.filter(
    (r) => r.status === "approved" && r.start_date <= today && r.end_date >= today,
  );
  const pending = leave.filter((r) => r.status === "pending");
  const inNow = ((clocked.data ?? []) as any[]).map((r) => r.employee?.full_name).filter(Boolean);
  const parts: string[] = [];
  parts.push(
    away.length
      ? `On leave today: ${away.map((r) => `${r.employee?.full_name ?? "Someone"} (${r.type}, back ${dateLabel(r.end_date)})`).join(", ")}.`
      : "Nobody is on approved leave today.",
  );
  if (pending.length)
    parts.push(
      `${pending.length} leave request(s) await approval: ${pending.map((r) => r.employee?.full_name ?? "—").join(", ")}.`,
    );
  parts.push(inNow.length ? `Clocked in right now: ${inNow.join(", ")}.` : "Nobody is clocked in right now.");
  return parts.join(" ");
}

async function teamAnswer(s: Db): Promise<string> {
  const { data } = await s
    .from("employees")
    .select("full_name, job_title, status")
    .neq("status", "offboarding")
    .order("created_at");
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "No team members are visible to you.";
  const lines = rows.slice(0, 12).map((r) => `• ${r.full_name} — ${r.job_title ?? "—"}`);
  return [`Headcount is ${rows.length}:`, ...lines].join("\n");
}

async function expensesAnswer(s: Db): Promise<string> {
  const { data } = await s
    .from("expenses")
    .select("amount, category, status, employee:employees(full_name)")
    .eq("status", "Review");
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "No expenses are waiting for approval.";
  const total = rows.reduce((x, r) => x + Number(r.amount), 0);
  const lines = rows.map(
    (r) => `• ${r.employee?.full_name ?? "—"} — ${r.category ?? "Expense"} (${usd(Number(r.amount))})`,
  );
  return [`${rows.length} expense(s) totalling ${usd(total)} need a decision:`, ...lines].join("\n");
}

async function changedAnswer(s: Db): Promise<string> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data } = await s
    .from("activity")
    .select("summary, created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(10);
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "Nothing has been logged in the last 24 hours.";
  return [`${rows.length} event(s) in the last 24 hours:`, ...rows.map((r) => `• ${r.summary}`)].join("\n");
}

async function meetingsAnswer(s: Db): Promise<string> {
  const { data } = await s
    .from("meetings")
    .select("title, start_time, location")
    .gte("start_time", new Date(Date.now() - 12 * 3600 * 1000).toISOString())
    .order("start_time")
    .limit(8);
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "No upcoming meetings are scheduled.";
  const lines = rows.map((r) => {
    const t = r.start_time
      ? new Date(r.start_time).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      : "—";
    return `• ${t} — ${r.title}${r.location ? ` (${r.location})` : ""}`;
  });
  return [`Upcoming meetings:`, ...lines].join("\n");
}

async function equipmentAnswer(s: Db): Promise<string> {
  const { data } = await s
    .from("assets")
    .select("name, status, asset_assignments(returned_at, employee:employees(full_name))");
  const rows = (data ?? []) as any[];
  if (rows.length === 0) return "No assets are registered.";
  const out = rows
    .filter((r) => r.status !== "Available")
    .map((r) => {
      const holder = (r.asset_assignments ?? []).find((a: any) => !a.returned_at);
      return `• ${r.name} — ${holder?.employee?.full_name ?? "unknown holder"}${r.status === "Return needed" ? " (return needed)" : ""}`;
    });
  return out.length
    ? [`${out.length} of ${rows.length} asset(s) are out:`, ...out].join("\n")
    : `All ${rows.length} asset(s) are available — nothing is checked out.`;
}

async function snapshotAnswer(s: Db): Promise<string> {
  const today = new Date().toISOString().slice(0, 10);
  const [emp, open, overdue, leave, exp, inv] = await Promise.all([
    s.from("employees").select("id", { count: "exact", head: true }).neq("status", "offboarding"),
    s.from("tasks").select("id", { count: "exact", head: true }).neq("status", "Done"),
    s.from("tasks").select("id", { count: "exact", head: true }).neq("status", "Done").lt("due_date", today),
    s.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    s.from("expenses").select("id", { count: "exact", head: true }).eq("status", "Review"),
    s.from("invoices").select("amount, status"),
  ]);
  const invoices = (inv.data ?? []) as any[];
  const outstanding = invoices
    .filter((r) => r.status === "Sent" || r.status === "Overdue")
    .reduce((x, r) => x + Number(r.amount), 0);
  return (
    `Right now: ${emp.count ?? 0} on the team, ${open.count ?? 0} open task(s) (${overdue.count ?? 0} overdue), ` +
    `${(leave.count ?? 0) + (exp.count ?? 0)} approval(s) waiting, and ${usd(outstanding)} in outstanding invoices. ` +
    `Ask me about payroll, who's working on what, leave, expenses, invoices, meetings, equipment, or what changed.`
  );
}

const ROUTES: { test: RegExp; run: (s: Db) => Promise<string> }[] = [
  { test: /payroll|salar|payslip|paid in|wages/i, run: payrollAnswer },
  { test: /working on|in progress|task|busy|workload|doing/i, run: workingOnAnswer },
  { test: /invoice|revenue|outstanding|owed|income|cash/i, run: moneyAnswer },
  { test: /free|leave|holiday|time off|off today|away|clock|attendance|who is in/i, run: leaveAnswer },
  { test: /headcount|team|employee|staff|who works|directory|people/i, run: teamAnswer },
  { test: /expense|receipt|reimburs/i, run: expensesAnswer },
  { test: /changed|new |news|yesterday|today|update|briefing|happened|recent/i, run: changedAnswer },
  { test: /meeting|calendar|schedule/i, run: meetingsAnswer },
  { test: /equipment|asset|laptop|hardware|unreturned/i, run: equipmentAnswer },
];

export async function answerQuestion(s: Db, question: string): Promise<string> {
  const route = ROUTES.find((r) => r.test.test(question));
  try {
    return await (route ? route.run(s) : snapshotAnswer(s));
  } catch {
    return "I couldn't read the data for that question — try rephrasing it.";
  }
}
