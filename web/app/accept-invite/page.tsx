"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

/**
 * Landing page for invite + password-reset email links. The Supabase browser
 * client picks up the session from the URL automatically, then the user sets
 * (or resets) their own password — they never self-register.
 */
export default function AcceptInvitePage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="mark">H</div>
        <h1>Set your password</h1>
        <p className="sub">
          Welcome aboard. Choose a password to finish joining your company on
          Helm.
        </p>

        {!configured && (
          <div className="setup-banner" style={{ marginBottom: 18 }}>
            <span>⚑</span>
            <span>Supabase isn&apos;t connected yet — see SETUP.md.</span>
          </div>
        )}
        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={onSubmit}>
          <label className="field">
            <span>New password</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
            />
          </label>
          <button className="btn-full" type="submit" disabled={loading || !configured}>
            {loading ? "Saving…" : "Set password and continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
