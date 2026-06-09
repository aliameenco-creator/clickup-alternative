"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Result = { email: string; password: string; role: string } | null;

export default function InviteMember() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Member");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setResult({ email: data.email, password: data.password, role: data.role });
        setEmail("");
        router.refresh(); // new member appears in the directory
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ position: "relative" }}>
      <button className="btn primary" onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Invite member"}
      </button>

      {open && (
        <div
          className="card"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 10px)",
            width: 340,
            zIndex: 30,
          }}
        >
          <div className="card-head" style={{ marginBottom: 12 }}>
            <div>
              <h3>Add a member</h3>
              <p>Creates a real login with a temporary password.</p>
            </div>
          </div>

          {error && <div className="auth-error">{error}</div>}

          {result ? (
            <div className="auth-ok" style={{ lineHeight: 1.6 }}>
              ✅ Added <strong>{result.email}</strong> as {result.role}.
              <br />
              Share this temporary password:
              <br />
              <code
                style={{
                  display: "inline-block",
                  marginTop: 6,
                  padding: "4px 8px",
                  background: "rgba(0,0,0,.06)",
                  borderRadius: 6,
                  fontWeight: 700,
                }}
              >
                {result.password}
              </code>
              <div style={{ marginTop: 10 }}>
                <button
                  className="btn"
                  onClick={() => {
                    setResult(null);
                    setOpen(false);
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit}>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@company.com"
                />
              </label>
              <label className="field">
                <span>Role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{
                    width: "100%",
                    height: 46,
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    background: "white",
                    padding: "0 12px",
                    fontWeight: 500,
                  }}
                >
                  <option value="Member">Member</option>
                  <option value="HR">HR</option>
                </select>
              </label>
              <button className="btn-full" type="submit" disabled={loading}>
                {loading ? "Adding…" : "Add member"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
