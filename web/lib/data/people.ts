import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export interface Member {
  id: string;
  full_name: string;
  job_title: string | null;
  status: string;
  role: Role | null;
  has_login: boolean;
}

/**
 * Live company directory from `employees` (the HR record), left-joined to
 * `profiles` for the login role. Seeded teammates show even without a login;
 * invited members get both an employee row and a profile.
 */
export async function getMembers(): Promise<{ members: Member[]; live: boolean }> {
  if (!isSupabaseConfigured()) return { members: [], live: false };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("employees")
      .select("id, full_name, job_title, status, profile:profiles(role)")
      .order("created_at", { ascending: true });

    if (error || !data) return { members: [], live: false };

    const members: Member[] = (data as any[]).map((e) => {
      const prof = e.profile as { role: Role } | null;
      return {
        id: e.id as string,
        full_name: (e.full_name as string) ?? "—",
        job_title: (e.job_title as string) ?? null,
        status: (e.status as string) ?? "active",
        role: prof?.role ?? null,
        has_login: Boolean(prof),
      };
    });
    return { members, live: true };
  } catch {
    return { members: [], live: false };
  }
}
