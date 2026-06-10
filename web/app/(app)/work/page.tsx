import { AddClient, AddDeal, AddTask, DealMover, TaskMover } from "@/components/actions";
import { Pill, ScreenHead } from "@/components/ui";
import { getWork } from "@/lib/data/live";

const COLUMNS = ["Backlog", "To Do", "In Progress", "Done"] as const;
const STAGES = ["Lead", "Qualified", "Proposal", "Negotiation", "Won"] as const;
const ACCENT: Record<string, string> = {
  "To Do": "danger",
  "In Progress": "lav",
  Done: "success",
};

export default async function WorkPage() {
  const { tasks, deals, clients } = await getWork();
  const openCount = tasks.filter((t) => t.status !== "Done").length;

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Work / Tasks and CRM"
        title="Tasks, projects, clients, deals, and activity."
        sub="Create tasks and move them across the board — it all saves to your database in real time."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone={openCount ? "danger" : "lav"}>{openCount} open</Pill>
          </>
        }
      />

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Company task board</h3>
            <p>Add a task to any column, then use the dropdown on a card to move it.</p>
          </div>
          <Pill tone="copper">Live board</Pill>
        </div>
        <div className="kanban">
          {COLUMNS.map((col) => {
            const items = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="col">
                <div className="col-head">
                  {col} <span className="count">{items.length}</span>
                </div>
                {items.map((t) => (
                  <div key={t.id} className={`task ${ACCENT[col] ?? ""}`.trim()}>
                    <strong>{t.title}</strong>
                    <div className="task-foot">
                      <span>{t.assignee ?? "Unassigned"}</span>
                      <TaskMover id={t.id} status={t.status} />
                    </div>
                  </div>
                ))}
                <AddTask status={col} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-head">
          <div>
            <h3>CRM pipeline</h3>
            <p>Add clients and deals, then move each deal along the pipeline.</p>
          </div>
          <div className="actions">
            <AddClient />
            <AddDeal clients={clients} />
          </div>
        </div>
        <div className="pipeline">
          {STAGES.map((stage) => {
            const items = deals.filter((d) => d.stage === stage);
            return (
              <div key={stage} className="pipe">
                <div className="col-head">
                  {stage} <span className="count">{items.length}</span>
                </div>
                {items.map((d) => (
                  <div key={d.id} className="deal">
                    <strong>{d.name}</strong>
                    <div className="value">{d.value}</div>
                    <div style={{ marginTop: 6 }}>
                      <DealMover id={d.id} stage={d.stage} />
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
