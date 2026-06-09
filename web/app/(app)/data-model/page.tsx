import { Pill, ScreenHead } from "@/components/ui";

const groups: { title: string; tables: string[] }[] = [
  { title: "People", tables: ["profiles", "businesses", "employees", "employee_documents", "invites", "membership_requests"] },
  { title: "Payroll + SOPs", tables: ["payroll", "salary_payments", "sops", "sop_acknowledgements"] },
  { title: "Work / CRM", tables: ["projects", "tasks", "clients", "deals", "activity"] },
  { title: "Money", tables: ["invoices", "invoice_items", "expenses"] },
  { title: "Time", tables: ["time_entries", "leave_requests", "meetings", "meeting_attendees"] },
  { title: "Equipment", tables: ["assets", "asset_assignments"] },
  { title: "Communication", tables: ["channels", "channel_members", "messages", "message_reads", "dm_threads", "dm_messages", "presence = live, not stored"] },
  { title: "CEO / AI", tables: ["ceo_notes", "ai_queries", "activity"] },
  { title: "Announcements", tables: ["announcements", "announcement_reads"] },
];

export default function DataModelPage() {
  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Data Model"
        title="Updated v0.3 tables and live presence rule."
        sub="New tables include salary_payments, sops, and sop_acknowledgements. Presence is live connection state and does not need a table."
        status={
          <>
            <Pill tone="dark">Postgres</Pill>
            <Pill tone="success">RLS</Pill>
            <Pill tone="copper">Presence live</Pill>
          </>
        }
      />

      <div className="data-grid">
        {groups.map((g) => (
          <div key={g.title} className="data-card">
            <h3>{g.title}</h3>
            <div className="table-list">
              {g.tables.map((t) => (
                <span key={t} className="table-pill">
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
