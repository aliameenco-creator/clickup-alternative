import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { DashboardStat, Tone } from "@/lib/types";

/* Helpers ------------------------------------------------------------------ */

function money(n: number): string {
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `$${n.toLocaleString()}`;
}
function exact(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}
function timeLabel(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
function dateLabel(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

/* Dashboard ---------------------------------------------------------------- */

export async function getDashboardStats(): Promise<{ stats: DashboardStat[]; live: boolean }> {
  if (!isSupabaseConfigured()) return { stats: [], live: false };
  try {
    const s = await createClient();
    const today = new Date().toISOString().slice(0, 10);

    const [emp, tasksOpen, tasksOverdue, payroll, channels, leave, expenses] =
      await Promise.all([
        s.from("employees").select("id", { count: "exact", head: true }).neq("status", "offboarding"),
        s.from("tasks").select("id", { count: "exact", head: true }).neq("status", "Done"),
        s.from("tasks").select("id", { count: "exact", head: true }).neq("status", "Done").lt("due_date", today),
        s.from("payroll").select("base_salary"),
        s.from("channels").select("id", { count: "exact", head: true }),
        s.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
        s.from("expenses").select("id", { count: "exact", head: true }).eq("status", "Review"),
      ]);

    const payrollTotal = ((payroll.data ?? []) as any[]).reduce(
      (sum, r) => sum + Number(r.base_salary ?? 0),
      0,
    );
    const pending = (leave.count ?? 0) + (expenses.count ?? 0);

    const stats: DashboardStat[] = [
      { label: "Headcount", value: String(emp.count ?? 0), trend: "Active team" },
      { label: "Open tasks", value: String(tasksOpen.count ?? 0), trend: "In flight" },
      { label: "Monthly payroll", value: money(payrollTotal), trend: "CEO + HR", trend_tone: "neutral" },
      { label: "Open channels", value: String(channels.count ?? 0), trend: "Realtime chat" },
      { label: "Pending approvals", value: String(pending), trend: pending ? "Needs review" : "All clear", trend_tone: pending ? "warn" : undefined },
      { label: "Overdue tasks", value: String(tasksOverdue.count ?? 0), trend: (tasksOverdue.count ?? 0) ? "Past due" : "On track", trend_tone: (tasksOverdue.count ?? 0) ? "danger" : undefined },
    ];
    return { stats, live: true };
  } catch {
    return { stats: [], live: false };
  }
}

/* Work / tasks + CRM ------------------------------------------------------- */

export interface LiveTask {
  id: string;
  title: string;
  status: string;
  assignee: string | null;
}
export interface LiveDeal {
  id: string;
  name: string;
  note: string;
  value: string;
  stage: string;
}

export interface LiveClient {
  id: string;
  name: string;
}

export async function getWork(): Promise<{ tasks: LiveTask[]; deals: LiveDeal[]; clients: LiveClient[] }> {
  const empty = { tasks: [], deals: [], clients: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const [t, d, cl] = await Promise.all([
      s.from("tasks").select("id, title, status, assignee:profiles(full_name)").order("created_at"),
      s.from("deals").select("id, stage, value, client:clients(name)").order("value", { ascending: false }),
      s.from("clients").select("id, name").order("name"),
    ]);
    const tasks: LiveTask[] = ((t.data ?? []) as any[]).map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status,
      assignee: r.assignee?.full_name ?? null,
    }));
    const deals: LiveDeal[] = ((d.data ?? []) as any[]).map((r) => ({
      id: r.id,
      name: r.client?.name ?? "Untitled deal",
      note: r.stage,
      value: money(Number(r.value ?? 0)),
      stage: r.stage,
    }));
    const clients: LiveClient[] = ((cl.data ?? []) as any[]).map((r) => ({ id: r.id, name: r.name }));
    return { tasks, deals, clients };
  } catch {
    return empty;
  }
}

/* Payroll ------------------------------------------------------------------ */

export interface LivePayrollRow {
  employee_id: string;
  employee_name: string;
  base_salary: string;
  last_paid: string;
  month: string;
  paid: boolean;
}

export async function getPayroll(): Promise<{ rows: LivePayrollRow[]; stats: DashboardStat[] }> {
  const empty = { rows: [], stats: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const [p, pay] = await Promise.all([
      s.from("payroll").select("employee_id, base_salary, employee:employees(full_name)"),
      s.from("salary_payments").select("employee_id, amount, month, paid_at").order("paid_at", { ascending: false }),
    ]);
    const payments = (pay.data ?? []) as any[];
    const lastByEmp = new Map<string, number>();
    for (const row of payments) if (!lastByEmp.has(row.employee_id)) lastByEmp.set(row.employee_id, Number(row.amount));

    const rows: LivePayrollRow[] = ((p.data ?? []) as any[]).map((r) => {
      const last = lastByEmp.get(r.employee_id);
      return {
        employee_id: r.employee_id,
        employee_name: r.employee?.full_name ?? "—",
        base_salary: exact(Number(r.base_salary ?? 0)),
        last_paid: last != null ? exact(last) : "$0",
        month: "June",
        paid: last != null,
      };
    });

    const total = ((p.data ?? []) as any[]).reduce((sum, r) => sum + Number(r.base_salary ?? 0), 0);
    const pendingCount = rows.filter((r) => !r.paid).length;
    const stats: DashboardStat[] = [
      { label: "Payroll this month", value: money(total), trend: "CEO + HR only", trend_tone: "neutral" },
      { label: "Recorded payments", value: String(payments.length), trend: "June cycle" },
      { label: "Pending payslips", value: String(pendingCount), trend: pendingCount ? "Need review" : "Done", trend_tone: pendingCount ? "warn" : undefined },
      { label: "Employees", value: String(rows.length), trend: "On payroll", trend_tone: "neutral" },
    ];
    return { rows, stats };
  } catch {
    return empty;
  }
}

/* Money -------------------------------------------------------------------- */

export interface LiveInvoice {
  id: string;
  number: string;
  client: string;
  amount: string;
  status: string;
  owner: string;
}
export interface LiveExpense {
  id: string;
  title: string;
  meta: string;
  employee_name: string;
  status: string;
}

export async function getMoney(): Promise<{
  invoices: LiveInvoice[];
  expenses: LiveExpense[];
  stats: DashboardStat[];
}> {
  const empty = { invoices: [], expenses: [], stats: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const [inv, exp] = await Promise.all([
      s.from("invoices").select("id, number, amount, status, client:clients(name), owner:profiles(full_name)").order("issued_at", { ascending: false }),
      s.from("expenses").select("id, amount, category, status, employee:employees(full_name)").order("created_at", { ascending: false }),
    ]);

    const invoices: LiveInvoice[] = ((inv.data ?? []) as any[]).map((r) => ({
      id: r.id,
      number: r.number ?? "—",
      client: r.client?.name ?? "—",
      amount: exact(Number(r.amount ?? 0)),
      status: r.status,
      owner: r.owner?.full_name ?? "—",
    }));
    const expenses: LiveExpense[] = ((exp.data ?? []) as any[]).map((r) => ({
      id: r.id,
      title: r.category ?? "Expense",
      meta: `${r.category ?? "Expense"} · ${exact(Number(r.amount ?? 0))}`,
      employee_name: r.employee?.full_name ?? "—",
      status: r.status,
    }));

    const all = (inv.data ?? []) as any[];
    const revenue = all.filter((i) => i.status === "Paid").reduce((s2, i) => s2 + Number(i.amount), 0);
    const outstanding = all.filter((i) => i.status === "Sent" || i.status === "Overdue").reduce((s2, i) => s2 + Number(i.amount), 0);
    const pendingExp = ((exp.data ?? []) as any[]).filter((e) => e.status === "Review").reduce((s2, e) => s2 + Number(e.amount), 0);

    const stats: DashboardStat[] = [
      { label: "Revenue (paid)", value: money(revenue), trend: "Collected" },
      { label: "Outstanding invoices", value: money(outstanding), trend: "Awaiting payment", trend_tone: "warn" },
      { label: "Expenses pending", value: money(pendingExp), trend: "To approve", trend_tone: "warn" },
      { label: "Overall expenses", value: "CEO", trend: "CEO-only view", trend_tone: "neutral" },
    ];
    return { invoices, expenses, stats };
  } catch {
    return empty;
  }
}

/* Time + meetings ---------------------------------------------------------- */

export interface LiveMeeting {
  id: string;
  time: string;
  title: string;
  meta: string;
}
export interface LiveLeave {
  id: string;
  employee_name: string;
  type: string;
  range: string;
  status: string;
}

export async function getTime(): Promise<{
  meetings: LiveMeeting[];
  leave: LiveLeave[];
  stats: DashboardStat[];
}> {
  const empty = { meetings: [], leave: [], stats: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const [mtg, lv, clocked, onLeave] = await Promise.all([
      s.from("meetings").select("id, title, start_time, location").order("start_time"),
      s.from("leave_requests").select("id, type, start_date, end_date, status, employee:employees(full_name)").order("start_date"),
      s.from("time_entries").select("id", { count: "exact", head: true }).is("clock_out", null),
      s.from("employees").select("id", { count: "exact", head: true }).eq("status", "on_leave"),
    ]);

    const meetings: LiveMeeting[] = ((mtg.data ?? []) as any[]).map((r) => ({
      id: r.id,
      time: timeLabel(r.start_time),
      title: r.title,
      meta: r.location ?? "—",
    }));
    const leave: LiveLeave[] = ((lv.data ?? []) as any[]).map((r) => ({
      id: r.id,
      employee_name: r.employee?.full_name ?? "—",
      type: r.type ?? "Leave",
      range: `${dateLabel(r.start_date)} – ${dateLabel(r.end_date)}`,
      status: r.status,
    }));
    const stats: DashboardStat[] = [
      { label: "Clocked in", value: String(clocked.count ?? 0), trend: "Right now" },
      { label: "On leave", value: String(onLeave.count ?? 0), trend: "Today", trend_tone: "neutral" },
      { label: "Meetings", value: String(meetings.length), trend: "Scheduled", trend_tone: "warn" },
    ];
    return { meetings, leave, stats };
  } catch {
    return empty;
  }
}

/* Equipment ---------------------------------------------------------------- */

export interface LiveAsset {
  id: string;
  name: string;
  assigned_to: string;
  condition: string;
  value: string;
  status: string;
}

export async function getEquipment(): Promise<{ assets: LiveAsset[] }> {
  if (!isSupabaseConfigured()) return { assets: [] };
  try {
    const s = await createClient();
    const { data } = await s
      .from("assets")
      .select("id, name, condition, value, status, asset_assignments(returned_at, employee:employees(full_name))")
      .order("name");
    const assets: LiveAsset[] = ((data ?? []) as any[]).map((r) => {
      const current = (r.asset_assignments ?? []).find((a: any) => !a.returned_at);
      return {
        id: r.id,
        name: r.name,
        assigned_to: current?.employee?.full_name ?? "Unassigned",
        condition: r.condition ?? "—",
        value: exact(Number(r.value ?? 0)),
        status: r.status,
      };
    });
    return { assets };
  } catch {
    return { assets: [] };
  }
}

/* Approvals ---------------------------------------------------------------- */

export interface LiveApproval {
  id: string;
  kind: "leave" | "expense";
  type: string;
  type_tone: Tone;
  request: string;
  from: string;
  risk: string;
  risk_tone: Tone;
}

export async function getApprovals(): Promise<{ rows: LiveApproval[] }> {
  if (!isSupabaseConfigured()) return { rows: [] };
  try {
    const s = await createClient();
    const [lv, exp] = await Promise.all([
      s.from("leave_requests").select("id, type, start_date, end_date, employee:employees(full_name)").eq("status", "pending"),
      s.from("expenses").select("id, amount, category, employee:employees(full_name)").eq("status", "Review"),
    ]);
    const rows: LiveApproval[] = [];
    for (const r of (lv.data ?? []) as any[]) {
      rows.push({
        id: r.id, kind: "leave", type: "Leave", type_tone: "warn",
        request: `${r.type} ${dateLabel(r.start_date)}–${dateLabel(r.end_date)}`,
        from: r.employee?.full_name ?? "—", risk: "Coverage", risk_tone: "warn",
      });
    }
    for (const r of (exp.data ?? []) as any[]) {
      rows.push({
        id: r.id, kind: "expense", type: "Expense", type_tone: "copper",
        request: `${r.category} · ${exact(Number(r.amount))}`,
        from: r.employee?.full_name ?? "—", risk: "Normal", risk_tone: "success",
      });
    }
    return { rows };
  } catch {
    return { rows: [] };
  }
}

/* SOPs --------------------------------------------------------------------- */

export interface LiveSop {
  id: string;
  title: string;
  assigned_to: string;
  ack_done: number;
  ack_total: number;
  acknowledged_by_me: boolean;
}

export async function getSops(myId?: string): Promise<{ rows: LiveSop[] }> {
  if (!isSupabaseConfigured()) return { rows: [] };
  try {
    const s = await createClient();
    const [sops, headcount, myAcks] = await Promise.all([
      s.from("sops").select("id, title, assign_to_role, sop_acknowledgements(count)").order("created_at"),
      s.from("employees").select("id", { count: "exact", head: true }).neq("status", "offboarding"),
      myId
        ? s.from("sop_acknowledgements").select("sop_id").eq("user_id", myId)
        : Promise.resolve({ data: [] as any[] }),
    ]);
    const total = headcount.count ?? 0;
    const mine = new Set(((myAcks.data ?? []) as any[]).map((a) => a.sop_id));
    const rows: LiveSop[] = ((sops.data ?? []) as any[]).map((r) => ({
      id: r.id,
      title: r.title,
      assigned_to: r.assign_to_role ?? "All members",
      ack_done: r.sop_acknowledgements?.[0]?.count ?? 0,
      ack_total: total,
      acknowledged_by_me: mine.has(r.id),
    }));
    return { rows };
  } catch {
    return { rows: [] };
  }
}

/* Announcements ------------------------------------------------------------ */

export interface LiveAnnouncement {
  id: string;
  title: string;
  body: string;
  reads: number;
}

export async function getAnnouncements(): Promise<{ rows: LiveAnnouncement[] }> {
  if (!isSupabaseConfigured()) return { rows: [] };
  try {
    const s = await createClient();
    const { data } = await s
      .from("announcements")
      .select("id, title, body, announcement_reads(count)")
      .order("created_at", { ascending: false });
    const rows: LiveAnnouncement[] = ((data ?? []) as any[]).map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body ?? "",
      reads: r.announcement_reads?.[0]?.count ?? 0,
    }));
    return { rows };
  } catch {
    return { rows: [] };
  }
}

/* AI live briefing --------------------------------------------------------- */

export interface BriefingItem {
  n: string;
  name: string;
  meta: string;
}

export async function getAiBriefing(): Promise<{ items: BriefingItem[]; activity: string[] }> {
  const empty = { items: [], activity: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const today = new Date().toISOString().slice(0, 10);
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

    const [recentTasks, overdue, pendingLeave, reviewExp, recentAct, openInv] = await Promise.all([
      s.from("tasks").select("id", { count: "exact", head: true }).gte("created_at", since),
      s.from("tasks").select("id", { count: "exact", head: true }).neq("status", "Done").lt("due_date", today),
      s.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      s.from("expenses").select("id", { count: "exact", head: true }).eq("status", "Review"),
      s.from("activity").select("summary, created_at").order("created_at", { ascending: false }).limit(6),
      s.from("invoices").select("number").eq("status", "Overdue"),
    ]);

    const overdueInvoices = ((openInv.data ?? []) as any[]).map((i) => i.number).join(", ");
    const items: BriefingItem[] = [
      { n: "1", name: "New in the last 24h", meta: `${recentTasks.count ?? 0} new task(s) and ${((recentAct.data ?? []) as any[]).length} logged events.` },
      { n: "2", name: "Needs a decision", meta: `${pendingLeave.count ?? 0} leave request(s) and ${reviewExp.count ?? 0} expense(s) waiting for approval.` },
      { n: "3", name: "Revenue blockers", meta: overdueInvoices ? `Overdue invoices: ${overdueInvoices}.` : "No overdue invoices." },
      { n: "4", name: "Work at risk", meta: `${overdue.count ?? 0} task(s) past their due date.` },
    ];
    const activity = ((recentAct.data ?? []) as any[]).map((a) => a.summary);
    return { items, activity };
  } catch {
    return empty;
  }
}

/* AI query history ----------------------------------------------------------- */

export interface AiQueryRow {
  id: string;
  question: string;
  answer: string;
  asked_at: string;
}

export async function getAiHistory(): Promise<{ rows: AiQueryRow[] }> {
  if (!isSupabaseConfigured()) return { rows: [] };
  try {
    const s = await createClient();
    const { data } = await s
      .from("ai_queries")
      .select("id, question, answer, created_at")
      .order("created_at", { ascending: false })
      .limit(8);
    const rows: AiQueryRow[] = ((data ?? []) as any[]).map((r) => ({
      id: r.id,
      question: r.question ?? "",
      answer: r.answer ?? "",
      asked_at: new Date(r.created_at).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    }));
    return { rows };
  } catch {
    return { rows: [] };
  }
}

/* My clock state (Time screen) ------------------------------------------------ */

export async function getMyClockState(): Promise<{ clockedIn: boolean; since: string | null }> {
  const empty = { clockedIn: false, since: null };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const {
      data: { user },
    } = await s.auth.getUser();
    if (!user) return empty;
    const { data: emp } = await s.from("employees").select("id").eq("profile_id", user.id).maybeSingle();
    if (!emp) return empty;
    const { data: open } = await s
      .from("time_entries")
      .select("clock_in")
      .eq("employee_id", emp.id)
      .is("clock_out", null)
      .maybeSingle();
    return { clockedIn: Boolean(open), since: open ? timeLabel(open.clock_in) : null };
  } catch {
    return empty;
  }
}

/* People: joiners and leavers -------------------------------------------------- */

export interface MovementRow {
  id: string;
  name: string;
  meta: string;
  badge: string;
  tone: Tone;
}

export async function getPeopleMovement(): Promise<{ rows: MovementRow[]; live: boolean }> {
  if (!isSupabaseConfigured()) return { rows: [], live: false };
  try {
    const s = await createClient();
    const { data } = await s
      .from("employees")
      .select("id, full_name, job_title, status, start_date, end_date, created_at")
      .order("created_at", { ascending: false });
    const all = (data ?? []) as any[];
    const leavers = all.filter((r) => r.status === "offboarding" || r.end_date);
    const joiners = all.filter((r) => r.status !== "offboarding" && !r.end_date).slice(0, 4);
    const rows: MovementRow[] = [
      ...joiners.map((r) => ({
        id: r.id,
        name: r.full_name ?? "—",
        meta: `${r.job_title ?? "—"} · joined ${dateLabel(r.start_date ?? r.created_at)}`,
        badge: r.status === "on_leave" ? "On leave" : "Joined",
        tone: (r.status === "on_leave" ? "warn" : "success") as Tone,
      })),
      ...leavers.slice(0, 3).map((r) => ({
        id: r.id,
        name: r.full_name ?? "—",
        meta: `${r.job_title ?? "—"} · leaving${r.end_date ? ` ${dateLabel(r.end_date)}` : ""} · equipment return flagged`,
        badge: "Offboarding",
        tone: "danger" as Tone,
      })),
    ];
    return { rows, live: true };
  } catch {
    return { rows: [], live: false };
  }
}

/* CEO Space --------------------------------------------------------------------- */

export interface CeoNoteRow {
  id: string;
  title: string;
  body: string;
  created: string;
}
export interface AccessRow {
  profile_id: string;
  full_name: string;
  role: string;
  status: string;
}

export async function getCeoSpace(): Promise<{
  stats: DashboardStat[];
  notes: CeoNoteRow[];
  access: AccessRow[];
}> {
  const empty = { stats: [], notes: [], access: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const s = await createClient();
    const [inv, payroll, exp, notes, profiles] = await Promise.all([
      s.from("invoices").select("amount, status"),
      s.from("payroll").select("base_salary"),
      s.from("expenses").select("amount").eq("status", "Approved"),
      s.from("ceo_notes").select("id, title, body, created_at").order("created_at", { ascending: false }),
      s.from("profiles").select("id, full_name, role, status").order("created_at"),
    ]);

    const invoices = (inv.data ?? []) as any[];
    const revenue = invoices.filter((r) => r.status === "Paid").reduce((x, r) => x + Number(r.amount), 0);
    const outstanding = invoices
      .filter((r) => r.status === "Sent" || r.status === "Overdue")
      .reduce((x, r) => x + Number(r.amount), 0);
    const payrollCost = ((payroll.data ?? []) as any[]).reduce((x, r) => x + Number(r.base_salary ?? 0), 0);
    const approvedExp = ((exp.data ?? []) as any[]).reduce((x, r) => x + Number(r.amount), 0);
    const margin = revenue - payrollCost - approvedExp;

    const stats: DashboardStat[] = [
      { label: "Revenue (paid)", value: money(revenue), trend: "Collected" },
      { label: "Payroll cost", value: money(payrollCost), trend: "Monthly", trend_tone: "neutral" },
      { label: "Approved expenses", value: money(approvedExp), trend: "Spent", trend_tone: "neutral" },
      {
        label: "Margin",
        value: money(margin),
        trend: margin >= 0 ? "Positive" : "Negative",
        trend_tone: margin >= 0 ? undefined : "danger",
      },
      { label: "Outstanding", value: money(outstanding), trend: "Awaiting payment", trend_tone: "warn" },
    ];

    const noteRows: CeoNoteRow[] = ((notes.data ?? []) as any[]).map((r) => ({
      id: r.id,
      title: r.title ?? "Untitled",
      body: r.body ?? "",
      created: dateLabel(r.created_at),
    }));
    const access: AccessRow[] = ((profiles.data ?? []) as any[]).map((r) => ({
      profile_id: r.id,
      full_name: r.full_name ?? "—",
      role: r.role,
      status: r.status,
    }));
    return { stats, notes: noteRows, access };
  } catch {
    return empty;
  }
}
