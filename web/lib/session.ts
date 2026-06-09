import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "./types";

export interface CurrentUser {
  full_name: string;
  role: Role;
  email?: string;
  /** True when we're showing the design preview (Supabase not connected / not signed in). */
  preview: boolean;
}

/** Default identity shown in design-preview mode (before Supabase is wired). */
const PREVIEW_USER: CurrentUser = {
  full_name: "Ali Amin",
  role: "CEO",
  preview: true,
};

/**
 * Reads the signed-in user's profile (name + role) from Supabase. This is a
 * real live integration: it drives the top bar identity and role-gated nav
 * (e.g. the CEO Space link). Falls back to the preview CEO when Supabase is
 * not connected or no session exists.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  if (!isSupabaseConfigured()) return PREVIEW_USER;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return PREVIEW_USER;

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .single();

    return {
      full_name: profile?.full_name ?? user.email ?? "Member",
      role: (profile?.role as Role) ?? "Member",
      email: user.email ?? undefined,
      preview: false,
    };
  } catch {
    return PREVIEW_USER;
  }
}
