"use server";

import { revalidatePath } from "next/cache";
import { answerQuestion } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";

type Ctx = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  businessId: string;
  role: string;
};

/** Module-private: resolve the signed-in user's business + role. */
async function ctx(): Promise<Ctx | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("business_id, role")
    .eq("id", user.id)
    .single();
  if (!profile?.business_id) return null;
  return { supabase, userId: user.id, businessId: profile.business_id, role: profile.role as string };
}

type Result = { ok: true } | { error: string };

/** Best-effort write to the running activity log (the AI briefing reads it). */
async function logActivity(c: Ctx, type: string, summary: string) {
  await c.supabase.from("activity").insert({
    business_id: c.businessId,
    actor_id: c.userId,
    type,
    summary,
  });
}

/**
 * Resolve the signed-in user's `employees` row (needed for expenses, leave,
 * and clocking). Managers without one (e.g. the seeded CEO) get one created.
 */
async function myEmployeeId(c: Ctx): Promise<string | null> {
  const { data } = await c.supabase
    .from("employees")
    .select("id")
    .eq("profile_id", c.userId)
    .maybeSingle();
  if (data?.id) return data.id;
  if (c.role !== "CEO" && c.role !== "HR") return null;
  const { data: profile } = await c.supabase
    .from("profiles")
    .select("full_name")
    .eq("id", c.userId)
    .single();
  const { data: created } = await c.supabase
    .from("employees")
    .insert({
      business_id: c.businessId,
      profile_id: c.userId,
      full_name: profile?.full_name ?? "—",
      status: "active",
      start_date: new Date().toISOString().slice(0, 10),
    })
    .select("id")
    .single();
  return created?.id ?? null;
}

/* Work / tasks ------------------------------------------------------------- */

export async function createTask(title: string, status = "Backlog"): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!title.trim()) return { error: "Title is required." };
  const { error } = await c.supabase.from("tasks").insert({
    business_id: c.businessId,
    title: title.trim(),
    status,
    assigned_to: c.userId,
  });
  if (error) return { error: error.message };
  await logActivity(c, "task", `Task created: ${title.trim()}`);
  revalidatePath("/work");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function moveTask(id: string, status: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("tasks").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  if (status === "Done") {
    const { data: t } = await c.supabase.from("tasks").select("title").eq("id", id).single();
    await logActivity(c, "task", `Task completed: ${t?.title ?? "a task"}`);
  }
  revalidatePath("/work");
  revalidatePath("/dashboard");
  return { ok: true };
}

/* Payroll ------------------------------------------------------------------ */

export async function recordPayment(employeeId: string, amount: number): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("salary_payments").insert({
    business_id: c.businessId,
    employee_id: employeeId,
    amount,
    currency: "USD",
    month: new Date().toLocaleString("en", { month: "long" }),
    paid_at: new Date().toISOString(),
    recorded_by: c.userId,
  });
  if (error) return { error: error.message };
  await logActivity(c, "payroll", `Salary payment recorded ($${Math.round(amount).toLocaleString()})`);
  revalidatePath("/payroll");
  return { ok: true };
}

/* Money -------------------------------------------------------------------- */

export async function setExpenseStatus(id: string, status: "Approved" | "Rejected"): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("expenses").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  await logActivity(c, "expense", `Expense ${status.toLowerCase()}`);
  revalidatePath("/money");
  revalidatePath("/approvals");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function setInvoiceStatus(id: string, status: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("invoices").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/money");
  return { ok: true };
}

/* Time / leave ------------------------------------------------------------- */

export async function setLeaveStatus(id: string, status: "approved" | "rejected"): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("leave_requests").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  await logActivity(c, "leave", `Leave request ${status}`);
  revalidatePath("/time");
  revalidatePath("/approvals");
  revalidatePath("/dashboard");
  return { ok: true };
}

/* Equipment ---------------------------------------------------------------- */

export async function addAsset(name: string, value: number): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!name.trim()) return { error: "Name is required." };
  const { error } = await c.supabase.from("assets").insert({
    business_id: c.businessId,
    name: name.trim(),
    value: isNaN(value) ? 0 : value,
    condition: "Good",
    status: "Available",
  });
  if (error) return { error: error.message };
  revalidatePath("/equipment");
  return { ok: true };
}

export async function assignAsset(assetId: string, employeeId: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const ins = await c.supabase.from("asset_assignments").insert({
    asset_id: assetId,
    employee_id: employeeId,
    assigned_at: new Date().toISOString(),
  });
  if (ins.error) return { error: ins.error.message };
  const upd = await c.supabase.from("assets").update({ status: "Assigned" }).eq("id", assetId);
  if (upd.error) return { error: upd.error.message };
  revalidatePath("/equipment");
  return { ok: true };
}

export async function returnAsset(assetId: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  await c.supabase
    .from("asset_assignments")
    .update({ returned_at: new Date().toISOString() })
    .eq("asset_id", assetId)
    .is("returned_at", null);
  const upd = await c.supabase.from("assets").update({ status: "Available" }).eq("id", assetId);
  if (upd.error) return { error: upd.error.message };
  revalidatePath("/equipment");
  return { ok: true };
}

/* SOPs --------------------------------------------------------------------- */

export async function createSop(title: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!title.trim()) return { error: "Title is required." };
  const { error } = await c.supabase.from("sops").insert({
    business_id: c.businessId,
    title: title.trim(),
    assign_to_role: "Member",
    created_by: c.userId,
  });
  if (error) return { error: error.message };
  revalidatePath("/sops");
  return { ok: true };
}

export async function acknowledgeSop(sopId: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase
    .from("sop_acknowledgements")
    .insert({ sop_id: sopId, user_id: c.userId });
  if (error) return { error: error.message };
  revalidatePath("/sops");
  return { ok: true };
}

/* Announcements ------------------------------------------------------------ */

export async function postAnnouncement(title: string, body: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!title.trim()) return { error: "Title is required." };
  const { error } = await c.supabase.from("announcements").insert({
    business_id: c.businessId,
    title: title.trim(),
    body: body.trim(),
    created_by: c.userId,
  });
  if (error) return { error: error.message };
  await logActivity(c, "announcement", `Announcement posted: ${title.trim()}`);
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  return { ok: true };
}

/* CRM: clients + deals ------------------------------------------------------ */

export async function addClient(name: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!name.trim()) return { error: "Client name is required." };
  const { error } = await c.supabase.from("clients").insert({
    business_id: c.businessId,
    name: name.trim(),
  });
  if (error) return { error: error.message };
  await logActivity(c, "crm", `Client added: ${name.trim()}`);
  revalidatePath("/work");
  return { ok: true };
}

export async function addDeal(clientId: string, value: number, stage = "Lead"): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!clientId) return { error: "Pick a client (add one first if the list is empty)." };
  const { error } = await c.supabase.from("deals").insert({
    business_id: c.businessId,
    client_id: clientId,
    owner_user: c.userId,
    stage,
    value: isNaN(value) ? 0 : value,
  });
  if (error) return { error: error.message };
  await logActivity(c, "crm", `Deal created (${stage})`);
  revalidatePath("/work");
  return { ok: true };
}

export async function moveDeal(id: string, stage: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("deals").update({ stage }).eq("id", id);
  if (error) return { error: error.message };
  await logActivity(c, "crm", `Deal moved to ${stage}`);
  revalidatePath("/work");
  return { ok: true };
}

/* Money: invoices + expenses ------------------------------------------------ */

export async function createInvoice(clientId: string, amount: number): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (c.role !== "CEO") return { error: "Only the CEO can create invoices." };
  if (!clientId) return { error: "Pick a client (add one on the Work screen first)." };
  if (!amount || isNaN(amount)) return { error: "Enter an amount." };
  const { count } = await c.supabase
    .from("invoices")
    .select("id", { count: "exact", head: true });
  const number = `INV-${String((count ?? 0) + 1).padStart(3, "0")}`;
  const { error } = await c.supabase.from("invoices").insert({
    business_id: c.businessId,
    client_id: clientId,
    number,
    amount,
    status: "Draft",
    owner_user: c.userId,
  });
  if (error) return { error: error.message };
  await logActivity(c, "invoice", `Invoice ${number} created ($${Math.round(amount).toLocaleString()})`);
  revalidatePath("/money");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function addExpense(category: string, amount: number): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!category.trim()) return { error: "Category is required." };
  if (!amount || isNaN(amount)) return { error: "Enter an amount." };
  const employeeId = await myEmployeeId(c);
  if (!employeeId) return { error: "Your account has no employee record yet — ask HR to add you." };
  const { error } = await c.supabase.from("expenses").insert({
    business_id: c.businessId,
    employee_id: employeeId,
    amount,
    category: category.trim(),
    status: "Review",
  });
  if (error) return { error: error.message };
  await logActivity(c, "expense", `Expense submitted: ${category.trim()} ($${Math.round(amount).toLocaleString()})`);
  revalidatePath("/money");
  revalidatePath("/approvals");
  revalidatePath("/dashboard");
  return { ok: true };
}

/* Time: clocking, leave, meetings -------------------------------------------- */

export async function clockToggle(): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const employeeId = await myEmployeeId(c);
  if (!employeeId) return { error: "Your account has no employee record yet — ask HR to add you." };
  const { data: open } = await c.supabase
    .from("time_entries")
    .select("id")
    .eq("employee_id", employeeId)
    .is("clock_out", null)
    .maybeSingle();
  if (open) {
    const { error } = await c.supabase
      .from("time_entries")
      .update({ clock_out: new Date().toISOString() })
      .eq("id", open.id);
    if (error) return { error: error.message };
    await logActivity(c, "time", "Clocked out");
  } else {
    const { error } = await c.supabase.from("time_entries").insert({
      business_id: c.businessId,
      employee_id: employeeId,
      clock_in: new Date().toISOString(),
    });
    if (error) return { error: error.message };
    await logActivity(c, "time", "Clocked in");
  }
  revalidatePath("/time");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function requestLeave(type: string, startDate: string, endDate: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!type.trim() || !startDate || !endDate) return { error: "Type and both dates are required." };
  const employeeId = await myEmployeeId(c);
  if (!employeeId) return { error: "Your account has no employee record yet — ask HR to add you." };
  const { error } = await c.supabase.from("leave_requests").insert({
    business_id: c.businessId,
    employee_id: employeeId,
    type: type.trim(),
    start_date: startDate,
    end_date: endDate,
    status: "pending",
  });
  if (error) return { error: error.message };
  await logActivity(c, "leave", `Leave requested: ${type.trim()}`);
  revalidatePath("/time");
  revalidatePath("/approvals");
  return { ok: true };
}

export async function createMeeting(title: string, startTime: string, location: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (!title.trim()) return { error: "Title is required." };
  if (!startTime) return { error: "Pick a start time." };
  const start = new Date(startTime);
  const { error } = await c.supabase.from("meetings").insert({
    business_id: c.businessId,
    title: title.trim(),
    start_time: start.toISOString(),
    end_time: new Date(start.getTime() + 60 * 60 * 1000).toISOString(),
    location: location.trim() || null,
    created_by: c.userId,
  });
  if (error) return { error: error.message };
  await logActivity(c, "meeting", `Meeting scheduled: ${title.trim()}`);
  revalidatePath("/time");
  return { ok: true };
}

/* CEO Space: private notes + access management ------------------------------- */

export async function addCeoNote(title: string, body: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (c.role !== "CEO") return { error: "CEO only." };
  if (!title.trim()) return { error: "Title is required." };
  const { error } = await c.supabase.from("ceo_notes").insert({
    business_id: c.businessId,
    title: title.trim(),
    body: body.trim(),
  });
  if (error) return { error: error.message };
  revalidatePath("/ceo-space");
  return { ok: true };
}

export async function deleteCeoNote(id: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (c.role !== "CEO") return { error: "CEO only." };
  const { error } = await c.supabase.from("ceo_notes").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/ceo-space");
  return { ok: true };
}

export async function setMemberRole(profileId: string, role: "HR" | "Member"): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (c.role !== "CEO") return { error: "Only the CEO can grant or revoke access." };
  if (profileId === c.userId) return { error: "You cannot change your own role." };
  const { error } = await c.supabase.from("profiles").update({ role }).eq("id", profileId);
  if (error) return { error: error.message };
  await logActivity(c, "access", `Access changed: ${role === "HR" ? "HR rights granted" : "HR rights revoked"}`);
  revalidatePath("/ceo-space");
  revalidatePath("/people");
  return { ok: true };
}

export async function setMemberActive(profileId: string, active: boolean): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  if (c.role !== "CEO") return { error: "Only the CEO can deactivate accounts." };
  if (profileId === c.userId) return { error: "You cannot deactivate yourself." };
  const { error } = await c.supabase
    .from("profiles")
    .update({ status: active ? "active" : "inactive" })
    .eq("id", profileId);
  if (error) return { error: error.message };
  await c.supabase
    .from("employees")
    .update({
      status: active ? "active" : "offboarding",
      end_date: active ? null : new Date().toISOString().slice(0, 10),
    })
    .eq("profile_id", profileId);
  await logActivity(c, "access", active ? "Account reactivated" : "Account deactivated");
  revalidatePath("/ceo-space");
  revalidatePath("/people");
  return { ok: true };
}

/* AI: ask your business ------------------------------------------------------ */

export async function askAi(question: string): Promise<{ answer: string } | { error: string }> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const q = question.trim();
  if (!q) return { error: "Type a question." };
  // The user's own client runs the queries, so RLS scopes every answer to
  // their role — a Member's AI only ever sees their own slice.
  const answer = await answerQuestion(c.supabase, q);
  await c.supabase.from("ai_queries").insert({
    business_id: c.businessId,
    user_id: c.userId,
    question: q,
    answer,
  });
  revalidatePath("/ai");
  return { answer };
}
