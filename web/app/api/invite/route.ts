import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Invite a new member by email (CEO/HR only).
 *
 * Uses the Supabase service role key, which stays server-side — never shipped
 * to the browser. The caller is verified to be CEO or HR before any invite is
 * sent, matching the closed, invite-only model in the spec.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 },
    );
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.json(
      { error: "Server is missing SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, business_id")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "CEO" && profile.role !== "HR")) {
    return NextResponse.json(
      { error: "Only the CEO or HR can invite members." },
      { status: 403 },
    );
  }

  let email: string;
  let role: "HR" | "Member";
  try {
    const body = await request.json();
    email = String(body.email ?? "").trim();
    role = body.role === "HR" ? "HR" : "Member";
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  const admin = createAdminClient(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: {
      role,
      business_id: profile.business_id,
      invited_by: user.id,
    },
    redirectTo: new URL("/accept-invite", request.url).toString(),
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, user_id: data.user?.id ?? null });
}
