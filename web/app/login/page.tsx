"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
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
        <h1>Welcome to Helm</h1>
        <p className="sub">Closed, invite-only. Sign in to your command center.</p>

        {!configured && (
          <div className="setup-banner" style={{ marginBottom: 18 }}>
            <span>⚑</span>
            <span>
              Supabase isn&apos;t connected yet. See SETUP.md, then return to
              sign in. You can still{" "}
              <Link href="/dashboard" className="auth-link">
                browse the design preview
              </Link>
              .
            </span>
          </div>
        )}

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={onSubmit}>
          <label className="field">
            <span>Work email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>
          <button className="btn-full" type="submit" disabled={loading || !configured}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="sub" style={{ marginTop: 18, marginBottom: 0 }}>
          <Link href="/forgot-password" className="auth-link">
            Forgot password?
          </Link>
        </p>
      </div>
    </div>
  );
}
