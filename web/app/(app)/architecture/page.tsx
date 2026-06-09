import { Pill, ScreenHead } from "@/components/ui";

const nodes: {
  title: string;
  lines: string[];
  center?: boolean;
}[] = [
  { title: "Web App", lines: ["Next.js + Vercel", "CEO/HR dashboards, approvals, payroll, SOPs, modules."] },
  { title: "One Supabase Project", lines: ["Auth, Postgres, RLS, Realtime, Presence, Storage, tenant isolation."], center: true },
  { title: "Android App", lines: ["React Native + Expo", "Member tasks, clock-in, payslips, SOPs, DMs, equipment."] },
  { title: "AI Server Route", lines: ["Role check, safe query builder, fresh DB read, model answer."] },
  { title: "Activity Feed", lines: ["Running log for what changed: tasks, payments, joins, deals, messages."] },
  { title: "Storage", lines: ["Documents, receipts, SOP files, profile photos, chat attachments."] },
];

export default function ArchitecturePage() {
  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Architecture"
        title="One Supabase backend, web command center, Android team app."
        sub="Presence, realtime sync, RLS, storage, and AI server routes all sit behind one shared backend."
        status={
          <>
            <Pill tone="success">Supabase</Pill>
            <Pill tone="lav">Next.js</Pill>
            <Pill tone="copper">Expo</Pill>
          </>
        }
      />

      <div className="arch">
        {nodes.map((n) => (
          <div
            key={n.title}
            className={`card arch-node${n.center ? " center-node" : ""}`}
          >
            <h3>{n.title}</h3>
            <p>
              {n.lines.map((line, i) => (
                <span key={i}>
                  {line}
                  {i < n.lines.length - 1 && <br />}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
