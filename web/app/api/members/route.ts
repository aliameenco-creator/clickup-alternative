import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Add a team member (CEO/HR only).
 *
 * Creates a real Supabase auth user with a generated temporary password and
 * returns it, so it works locally with no email/SMTP configured. The CEO/HR
 * shares the temp password; the member signs in and can change it later. The
 * handle_new_user trigger creates their profile with the assigned role.
 */
function tempPassword() {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 10; i++)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out + "x7!";
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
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
      { error: "Only the CEO or HR can add members." },
      { status: 403 },
    );
  }

  let email: string;
  let fullName: string;
  let role: "HR" | "Member";
  try {
    const body = await request.json();
    email = String(body.email ?? "").trim().toLowerCase();
    role = body.role === "HR" ? "HR" : "Member";
    fullName =
      String(body.full_name ?? "").trim() ||
      email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "A valid email is required." }, { status: 400 });
  }

  const admin = createAdminClient(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const password = tempPassword();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role,
      business_id: profile.business_id,
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Also create the HR record so they appear in the People directory.
  if (data.user?.id) {
    await admin.from("employees").insert({
      business_id: profile.business_id,
      profile_id: data.user.id,
      full_name: fullName,
      job_title: role === "HR" ? "HR" : "Team member",
      start_date: new Date().toISOString().slice(0, 10),
      status: "active",
    });
  }

  return NextResponse.json({
    ok: true,
    email,
    full_name: fullName,
    role,
    password,
    user_id: data.user?.id ?? null,
  });
}
