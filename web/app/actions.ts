"use server";

import { revalidatePath } from "next/cache";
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
  revalidatePath("/work");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function moveTask(id: string, status: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("tasks").update({ status }).eq("id", id);
  if (error) return { error: error.message };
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
  revalidatePath("/payroll");
  return { ok: true };
}

/* Money -------------------------------------------------------------------- */

export async function setExpenseStatus(id: string, status: "Approved" | "Rejected"): Promise<Result> {
  const c = await ctx();
  if (!c) return { error: "Not signed in." };
  const { error } = await c.supabase.from("expenses").update({ status }).eq("id", id);
  if (error) return { error: error.message };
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
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  return { ok: true };
}
