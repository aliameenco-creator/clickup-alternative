import { AiBar, Pill, ScreenHead } from "@/components/ui";
import { getAiBriefing } from "@/lib/data/live";

export default async function AiPage() {
  const { items, activity } = await getAiBriefing();

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="AI Assistant"
        title="Your business, summarized from live data."
        sub="This briefing is generated right now by reading your live database — counts, overdue items, pending approvals, and the activity feed. No stale snapshots."
        status={
          <>
            <Pill tone="success">Live read</Pill>
            <Pill tone="dark">Role scoped</Pill>
          </>
        }
      />

      <AiBar
        text="“What changed, what needs a decision, and what's at risk right now?”"
        action="Refresh"
        style={{ marginBottom: 20 }}
      />

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Live briefing</h3>
              <p>Computed from your current database.</p>
            </div>
            <Pill tone="success">Current</Pill>
          </div>
          <div className="list">
            {items.map((a) => (
              <div key={a.n} className="row">
                <div className="module-icon" style={{ margin: 0 }}>
                  {a.n}
                </div>
                <div className="grow">
                  <div className="name">{a.name}</div>
                  <div className="meta">{a.meta}</div>
                </div>
              </div>
            ))}
            {items.length === 0 && <div className="muted">No data to summarize yet.</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Recent activity</h3>
              <p>The running log the briefing reads from.</p>
            </div>
          </div>
          <div className="list">
            {activity.map((a, i) => (
              <div key={i} className="row">
                <div className="module-icon" style={{ margin: 0 }}>
                  •
                </div>
                <div className="grow">
                  <div className="meta">{a}</div>
                </div>
              </div>
            ))}
            {activity.length === 0 && <div className="muted">No activity logged yet.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
