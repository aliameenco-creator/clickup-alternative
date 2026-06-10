import AskAi from "@/components/AskAi";
import { Pill, ScreenHead } from "@/components/ui";
import { getAiBriefing, getAiHistory } from "@/lib/data/live";

export default async function AiPage() {
  const [{ items, activity }, { rows: history }] = await Promise.all([
    getAiBriefing(),
    getAiHistory(),
  ]);

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="AI Assistant"
        title="Ask your business — answered from live data."
        sub="Every answer is computed right now by reading your live database with your role's permissions. Nothing is cached or stale, and a Member's AI only sees their own slice."
        status={
          <>
            <Pill tone="success">Live read</Pill>
            <Pill tone="dark">Role scoped</Pill>
          </>
        }
      />

      <AskAi />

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

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-head">
          <div>
            <h3>Your recent questions</h3>
            <p>Every ask is logged to ai_queries with the answer it got.</p>
          </div>
          <Pill tone="lav">{history.length} logged</Pill>
        </div>
        <div className="list">
          {history.map((q) => (
            <div key={q.id} className="row">
              <div className="module-icon" style={{ margin: 0 }}>
                ?
              </div>
              <div className="grow">
                <div className="name">{q.question}</div>
                <div className="meta" style={{ whiteSpace: "pre-wrap" }}>{q.answer}</div>
              </div>
              <span className="meta">{q.asked_at}</span>
            </div>
          ))}
          {history.length === 0 && <div className="muted">Nothing asked yet — try a question above.</div>}
        </div>
      </div>
    </section>
  );
}
