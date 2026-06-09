import { Pill, ScreenHead } from "@/components/ui";
import type { Tone } from "@/lib/types";

const phases: { num: string; title: string; body: string; pill: string; tone: Tone }[] = [
  { num: "Phase 1", title: "The Core", body: "Supabase setup, auth, businesses, profiles, employees, tasks, projects, RLS, CEO approval queue, Android task sync.", pill: "Next", tone: "lav" },
  { num: "Phase 2", title: "People and Time", body: "People module, documents, payroll, SOPs, payslips, leave requests, meetings.", pill: "Planned", tone: "warn" },
  { num: "Phase 3", title: "Communication", body: "Unlimited channels, DMs, group DMs, threads, mentions, presence, message-to-task.", pill: "Planned", tone: "warn" },
  { num: "Phase 4", title: "Money", body: "Invoices, invoice items, revenue view, expenses, receipt photo upload and approvals.", pill: "Planned", tone: "warn" },
  { num: "Phase 5", title: "CRM and Equipment", body: "Clients, deals, pipeline, activity feed, assets, assignments, returns.", pill: "Planned", tone: "warn" },
  { num: "Phase 6", title: "AI and CEO Space", body: "Live-data AI, daily briefing, receipt-to-expense, meeting-to-tasks, private CEO Space.", pill: "Planned", tone: "warn" },
  { num: "Phase 7", title: "Polish and Multi-tenant", body: "Approvals inbox, announcements, notifications, billing, second-business isolation.", pill: "Planned", tone: "warn" },
];

export default function RoadmapPage() {
  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Build Roadmap"
        title="Ship the core first, then bolt modules on."
        sub="The roadmap keeps Phase 1 focused on the shared backend, roles, joining, approvals, task sync, and the mobile demo."
        status={
          <>
            <Pill tone="warn">Scoping</Pill>
            <Pill tone="lav">Version 0.3.0</Pill>
          </>
        }
      />

      <div className="card">
        {phases.map((p) => (
          <div key={p.num} className="phase">
            <div className="phase-num">{p.num}</div>
            <div>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </div>
            <Pill tone={p.tone}>{p.pill}</Pill>
          </div>
        ))}
      </div>
    </section>
  );
}
