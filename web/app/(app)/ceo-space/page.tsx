import { Pill, ScreenHead } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";

const boxes = [
  ["Full financial picture", "Revenue, payroll cost, margin, outstanding invoices, overall expenses."],
  ["Private notes", "Board prep, strategy, sensitive employee concerns, founder decisions."],
  ["CEO private channel", "Executive-only messages and confidential discussions."],
  ["Unscoped CEO AI", "Ask over all business data with CEO permissions."],
  ["Access management", "Grant/revoke HR rights, approve joins, deactivate users."],
  ["Decision log", "Record product, hiring, money, and strategy decisions."],
];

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

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="CEO Space"
        title="The locked private area only the CEO can see."
        sub="Financials, strategy notes, hiring/firing pipeline, private CEO channel, full-data AI, and access control."
        status={
          <>
            <Pill tone="dark">CEO only</Pill>
            <Pill tone="lav">Scoped</Pill>
          </>
        }
      />

      <div className="card dark">
        <div className="card-head">
          <div>
            <h3>Private command room</h3>
            <p>Hidden from HR and Members at the database level.</p>
          </div>
          <span
            className="pill dark"
            style={{ border: "1px solid rgba(255,255,255,.14)" }}
          >
            🔒 Private
          </span>
        </div>
        <div className="private-grid">
          {boxes.map(([title, body]) => (
            <div key={title} className="private-box">
              <strong>{title}</strong>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
