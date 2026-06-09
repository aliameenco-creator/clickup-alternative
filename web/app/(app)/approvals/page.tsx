import { Decision } from "@/components/actions";
import { Pill, ScreenHead } from "@/components/ui";
import { getApprovals } from "@/lib/data/live";

export default async function ApprovalsPage() {
  const { rows } = await getApprovals();

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Approvals Inbox"
        title="One decision queue for CEO and HR."
        sub="Pending leave requests and expense claims, in one place. Approve or reject — it updates everywhere."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone={rows.length ? "danger" : "lav"}>{rows.length} pending</Pill>
          </>
        }
      />

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Unified approvals</h3>
            <p>Everything that needs a yes/no decision.</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Request</th>
              <th>From</th>
              <th>Risk</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={`${a.kind}-${a.id}`}>
                <td>
                  <Pill tone={a.type_tone}>{a.type}</Pill>
                </td>
                <td>{a.request}</td>
                <td>{a.from}</td>
                <td>
                  <Pill tone={a.risk_tone}>{a.risk}</Pill>
                </td>
                <td>
                  <Decision kind={a.kind} id={a.id} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  🎉 Nothing waiting for approval.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
