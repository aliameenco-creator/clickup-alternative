"use client";

import Link from "next/link";
import { useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/accept-invite`,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="mark">H</div>
        <h1>Reset your password</h1>
        <p className="sub">
          We&apos;ll email you a secure link to set a new password.
        </p>

        {error && <div className="auth-error">{error}</div>}
        {sent && (
          <div className="auth-ok">
            If an account exists for {email}, a reset link is on its way.
          </div>
        )}

        <form onSubmit={onSubmit}>
          <label className="field">
            <span>Work email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </label>
          <button className="btn-full" type="submit" disabled={loading || !configured}>
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>

        <p className="sub" style={{ marginTop: 18, marginBottom: 0 }}>
          <Link href="/login" className="auth-link">
            ← Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
