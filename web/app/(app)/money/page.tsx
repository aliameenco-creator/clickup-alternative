import { AddExpense, CreateInvoice, Decision, InvoiceStatusControl } from "@/components/actions";
import { Avatar, Pill, ScreenHead, StatCard } from "@/components/ui";
import { getMoney, getWork } from "@/lib/data/live";
import { getCurrentUser } from "@/lib/session";
import type { Tone } from "@/lib/types";

const INVOICE_TONE: Record<string, Tone> = {
  Overdue: "danger",
  Sent: "warn",
  Paid: "success",
  Draft: "lav",
};

export default async function MoneyPage() {
  const [{ invoices, expenses, stats }, { clients }, user] = await Promise.all([
    getMoney(),
    getWork(),
    getCurrentUser(),
  ]);
  const isCeo = user.role === "CEO";

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Money"
        title="Revenue, invoices, expenses, reimbursements."
        sub="Approve or reject employee expenses. Overall financials stay CEO-only via row-level security."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone="dark">CEO financials</Pill>
          </>
        }
      />

      <div className="stats four">
        {stats.map((s) => (
          <StatCard key={s.label} stat={s} />
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Invoices</h3>
              <p>{isCeo ? "Create invoices and change their status — saved live." : "Draft, sent, paid, and overdue (view only)."}</p>
            </div>
            {isCeo && <CreateInvoice clients={clients} />}
          </div>
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Client</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td>{inv.number}</td>
                  <td>{inv.client}</td>
                  <td>{inv.amount}</td>
                  <td>
                    {isCeo ? (
                      <InvoiceStatusControl id={inv.id} status={inv.status} />
                    ) : (
                      <Pill tone={INVOICE_TONE[inv.status] ?? "lav"}>{inv.status}</Pill>
                    )}
                  </td>
                  <td>{inv.owner}</td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">No invoices yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Expense approvals</h3>
              <p>Members submit; CEO/HR approve or reject.</p>
            </div>
            <AddExpense />
          </div>
          <div className="list">
            {expenses.map((x) => (
              <div key={x.id} className="row">
                <Avatar name={x.employee_name} />
                <div className="grow">
                  <div className="name">{x.title}</div>
                  <div className="meta">
                    {x.employee_name} · {x.meta}
                  </div>
                </div>
                {x.status === "Review" ? (
                  <Decision kind="expense" id={x.id} />
                ) : (
                  <Pill tone={x.status === "Approved" ? "success" : "danger"}>{x.status}</Pill>
                )}
              </div>
            ))}
            {expenses.length === 0 && <div className="muted">No expenses submitted.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
