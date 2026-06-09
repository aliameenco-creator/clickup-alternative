import { Decision } from "@/components/actions";
import { Avatar, Pill, ScreenHead, StatCard } from "@/components/ui";
import { getTime } from "@/lib/data/live";
import type { Tone } from "@/lib/types";

const LEAVE_TONE: Record<string, Tone> = {
  pending: "warn",
  approved: "success",
  rejected: "danger",
};

export default async function TimePage() {
  const { meetings, leave, stats } = await getTime();

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Time and Meetings"
        title="Attendance, leave, and meetings."
        sub="Approve or reject leave requests; see today's meetings — all live from your database."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone="lav">{meetings.length} meetings</Pill>
          </>
        }
      />

      <div className="stats three">
        {stats.map((s) => (
          <StatCard key={s.label} stat={s} />
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Leave requests</h3>
              <p>Approve or reject time-off requests.</p>
            </div>
          </div>
          <div className="list">
            {leave.map((l) => (
              <div key={l.id} className="row">
                <Avatar name={l.employee_name} />
                <div className="grow">
                  <div className="name">{l.employee_name}</div>
                  <div className="meta">
                    {l.type} · {l.range}
                  </div>
                </div>
                {l.status === "pending" ? (
                  <Decision kind="leave" id={l.id} />
                ) : (
                  <Pill tone={LEAVE_TONE[l.status] ?? "lav"}>{l.status}</Pill>
                )}
              </div>
            ))}
            {leave.length === 0 && <div className="muted">No leave requests.</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Meeting calendar</h3>
              <p>Today&apos;s internal and client meetings.</p>
            </div>
          </div>
          <div className="list">
            {meetings.map((m) => (
              <div key={m.id} className="row">
                <Pill tone="copper">{m.time}</Pill>
                <div className="grow">
                  <div className="name">{m.title}</div>
                  <div className="meta">{m.meta}</div>
                </div>
              </div>
            ))}
            {meetings.length === 0 && <div className="muted">No meetings scheduled.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
