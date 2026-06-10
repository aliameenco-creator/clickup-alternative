import { AccessControl, AddNote, DeleteNote } from "@/components/actions";
import { Avatar, Pill, ScreenHead, StatCard } from "@/components/ui";
import { getCeoSpace } from "@/lib/data/live";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Tone } from "@/lib/types";

const ROLE_TONE: Record<string, Tone> = { CEO: "dark", HR: "copper", Member: "lav" };

export default async function CeoSpacePage() {
  const user = await getCurrentUser();

  if (user.role !== "CEO") {
    return (
      <section className="screen">
        <ScreenHead
          eyebrow="CEO Space"
          title="Restricted area."
          sub="The CEO Space is visible only to the CEO. Access is enforced in the database with Row Level Security."
          status={<Pill tone="dark">CEO only</Pill>}
        />
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Access denied</h3>
              <p>Your role ({user.role}) cannot view the private CEO Space.</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { stats, notes, access } = await getCeoSpace();

  let myId: string | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    myId = authUser?.id ?? null;
  }

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="CEO Space"
        title="The locked private area only the CEO can see."
        sub="Full financials, private notes, and access control — all live, all CEO-only at the database level."
        status={
          <>
            <Pill tone="dark">CEO only</Pill>
            <Pill tone="success">Live</Pill>
          </>
        }
      />

      <div className="stats">
        {stats.map((s) => (
          <StatCard key={s.label} stat={s} />
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Private notes</h3>
              <p>Strategy, hiring, decisions — stored in ceo_notes, readable only by you.</p>
            </div>
            <AddNote />
          </div>
          <div className="list">
            {notes.map((n) => (
              <div key={n.id} className="row">
                <div className="module-icon" style={{ margin: 0 }}>
                  🔒
                </div>
                <div className="grow">
                  <div className="name">{n.title}</div>
                  <div className="meta" style={{ whiteSpace: "pre-wrap" }}>{n.body}</div>
                </div>
                <span className="meta">{n.created}</span>
                <DeleteNote id={n.id} />
              </div>
            ))}
            {notes.length === 0 && <div className="muted">No private notes yet — write the first one.</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Access management</h3>
              <p>Grant or revoke HR rights and deactivate accounts. Only you can do this.</p>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Person</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {access.map((a) => (
                <tr key={a.profile_id}>
                  <td>
                    <div className="person">
                      <Avatar name={a.full_name} />
                      <strong>{a.full_name}</strong>
                    </div>
                  </td>
                  <td>
                    <Pill tone={ROLE_TONE[a.role] ?? "lav"}>{a.role}</Pill>
                  </td>
                  <td>
                    <Pill tone={a.status === "active" ? "success" : "danger"}>{a.status}</Pill>
                  </td>
                  <td>
                    <AccessControl
                      profileId={a.profile_id}
                      role={a.role}
                      status={a.status}
                      isSelf={a.profile_id === myId}
                    />
                  </td>
                </tr>
              ))}
              {access.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">No accounts yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card dark" style={{ marginTop: 20 }}>
        <div className="card-head">
          <div>
            <h3>Also in your private space</h3>
            <p>Hidden from HR and Members at the database level.</p>
          </div>
          <span className="pill dark" style={{ border: "1px solid rgba(255,255,255,.14)" }}>
            🔒 Private
          </span>
        </div>
        <div className="private-grid">
          <div className="private-box">
            <strong>Private CEO channel</strong>
            <p>Create a private channel in Communication — only invited people (and you) can read it.</p>
          </div>
          <div className="private-box">
            <strong>Unscoped CEO AI</strong>
            <p>The AI Assistant answers with your full CEO permissions — ask about anything in the business.</p>
          </div>
          <div className="private-box">
            <strong>Full financial picture</strong>
            <p>The numbers above read invoices, payroll, and approved expenses live from the database.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
