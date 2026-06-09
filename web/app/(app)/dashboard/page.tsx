import Link from "next/link";
import { AiBar, Pill, ScreenHead, StatCard } from "@/components/ui";
import { getDashboardStats } from "@/lib/data/live";
import { dashboardStats as seedStats, moduleCards, whatsNew } from "@/lib/seed";

export default async function DashboardPage() {
  const { stats, live } = await getDashboardStats();
  const dashboardStats = live ? stats : seedStats;
  return (
    <section className="screen">
      <ScreenHead
        eyebrow="CEO Home"
        title="One screen for people, work, money, chat, docs, and AI."
        sub="The Helm command center: salary visibility rules, payslips, SOP acknowledgement, live presence, unlimited channels, company-wide DMs, and AI that reads fresh live data."
        status={
          <>
            <Pill tone="success">Live presence</Pill>
            <Pill tone="lav">Unlimited channels</Pill>
            <Pill tone="copper">SOPs</Pill>
            <Pill tone="dark">CEO Space</Pill>
          </>
        }
      />

      <AiBar
        text="Ask Helm AI: “What changed since yesterday, who is online, and what payroll payments were recorded this month?”"
        style={{ marginBottom: 20 }}
      />

      <div className="stats">
        {dashboardStats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>All modules</h3>
              <p>Open a module below or use the sidebar to move around the system.</p>
            </div>
          </div>
          <div className="grid-3">
            {moduleCards.map((m) => (
              <Link key={m.href} href={m.href} className="card soft module">
                <div>
                  <div className="module-icon">{m.icon}</div>
                  <h3>{m.title}</h3>
                  <p>{m.desc}</p>
                </div>
                <div className="module-foot">
                  <Pill tone={m.tone}>{m.status}</Pill>
                  <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
                    View →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>What’s new in v0.3</h3>
              <p>The added features from the latest spec.</p>
            </div>
          </div>
          <div className="list">
            {whatsNew.map((w) => (
              <div key={w.name} className="row">
                <div className="module-icon" style={{ margin: 0 }}>
                  {w.icon}
                </div>
                <div className="grow">
                  <div className="name">{w.name}</div>
                  <div className="meta">{w.meta}</div>
                </div>
                <Pill tone={w.tone}>{w.pill}</Pill>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
