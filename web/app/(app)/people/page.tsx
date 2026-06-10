import InviteMember from "@/components/InviteMember";
import { Avatar, Pill, ScreenHead } from "@/components/ui";
import { getPeopleMovement } from "@/lib/data/live";
import { getMembers } from "@/lib/data/people";
import { employees, onboarding } from "@/lib/seed";
import type { Tone } from "@/lib/types";

const STATUS: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  pending: { label: "Pending", tone: "warn" },
  inactive: { label: "Inactive", tone: "danger" },
  on_leave: { label: "On leave", tone: "warn" },
  offboarding: { label: "Offboarding", tone: "danger" },
};

function statusMeta(status: string) {
  return STATUS[status] ?? { label: status, tone: "lav" as Tone };
}

export default async function PeoplePage() {
  const [{ members, live }, movement] = await Promise.all([getMembers(), getPeopleMovement()]);
  const movementRows = movement.live ? movement.rows : onboarding;

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="People / HR Core"
        title="People records, onboarding, documents, salaries, and SOPs."
        sub="The source of truth for who works here, what they are paid, and what they need to know."
        status={
          <>
            <Pill tone="lav">Scoped</Pill>
            <Pill tone={live ? "success" : "warn"}>
              {live ? `${members.length} in directory` : "Preview"}
            </Pill>
          </>
        }
      />

      <div className="grid-2">
        <div className="card" style={{ overflow: "visible" }}>
          <div className="card-head">
            <div>
              <h3>Employee directory</h3>
              <p>
                {live
                  ? "Live from your database. Add a member to create their login."
                  : "Role, status, start date, payroll access, and SOP progress."}
              </p>
            </div>
            <InviteMember />
          </div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {live
                ? members.map((m) => {
                    const s = statusMeta(m.status);
                    return (
                      <tr key={m.id}>
                        <td>
                          <div className="person">
                            <Avatar name={m.full_name} />
                            <strong>{m.full_name}</strong>
                          </div>
                        </td>
                        <td>{m.job_title ?? "—"}</td>
                        <td>
                          <Pill tone={s.tone}>{s.label}</Pill>
                        </td>
                        <td>
                          {m.role ? (
                            <Pill tone={m.role === "HR" ? "copper" : m.role === "CEO" ? "dark" : "lav"}>
                              {m.role}
                            </Pill>
                          ) : (
                            <span className="meta">No login</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                : employees.map((e) => {
                    const s = statusMeta(e.status);
                    return (
                      <tr key={e.id}>
                        <td>
                          <div className="person">
                            <Avatar name={e.full_name} />
                            <strong>{e.full_name}</strong>
                          </div>
                        </td>
                        <td>{e.job_title}</td>
                        <td>
                          <Pill tone={s.tone}>{s.label}</Pill>
                        </td>
                        <td>
                          <Pill tone={e.access === "HR" ? "copper" : "lav"}>{e.access}</Pill>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Joiners and leavers</h3>
              <p>{movement.live ? "Live from your employee records." : "Access, docs, SOPs, payroll, and equipment are tied together."}</p>
            </div>
          </div>
          <div className="list">
            {movementRows.map((o) => (
              <div key={o.id} className="row">
                <Avatar name={o.name.split(" ").slice(0, 2).join(" ")} />
                <div className="grow">
                  <div className="name">{o.name}</div>
                  <div className="meta">{o.meta}</div>
                </div>
                <Pill tone={o.tone}>{o.badge}</Pill>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
