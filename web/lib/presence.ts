"use client";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

/**
 * One shared Realtime Presence room for the whole app.
 *
 * The browser Supabase client is a singleton, so a channel topic can only be
 * subscribed once per tab — components must NOT each call
 * `supabase.channel("presence:...")`. Instead they subscribe here; the first
 * subscriber joins the room (and tracks this user as online), and everyone
 * gets the same live set of online user ids. The room stays joined across
 * page navigation, which is exactly what "online" should mean.
 */

let online = new Set<string>();
let started = false;
const listeners = new Set<(ids: Set<string>) => void>();

async function ensureStarted() {
  if (started || !isSupabaseConfigured()) return;
  started = true;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    started = false; // not signed in yet — retry on next subscriber
    return;
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, business_id")
    .eq("id", user.id)
    .single();
  if (!profile?.business_id) return;

  const room = supabase.channel(`presence:${profile.business_id}`, {
    config: { presence: { key: user.id } },
  });
  room
    .on("presence", { event: "sync" }, () => {
      online = new Set(Object.keys(room.presenceState()));
      listeners.forEach((l) => l(online));
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") await room.track({ name: profile.full_name ?? "Member" });
    });
}

/** Subscribe to the live set of online user ids. Returns an unsubscribe fn. */
export function subscribePresence(listener: (ids: Set<string>) => void): () => void {
  listener(online);
  listeners.add(listener);
  void ensureStarted();
  return () => {
    listeners.delete(listener);
  };
}
