import { RecordPaymentButton } from "@/components/actions";
import { Avatar, Pill, ScreenHead, StatCard } from "@/components/ui";
import { getPayroll } from "@/lib/data/live";

function parseAmount(s: string): number {
  return Number(s.replace(/[^0-9.]/g, "")) || 0;
}

export default async function PayrollPage() {
  const { rows, stats } = await getPayroll();

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Payroll and Payslips"
        title="CEO and HR run payroll. Members see only their own pay."
        sub="Salary visibility is split: CEO and HR assign salary and record payments. Members see only their own salary and payslip history (enforced by row-level security)."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone="dark">Sensitive data</Pill>
          </>
        }
      />

      <div className="stats four">
        {stats.map((s) => (
          <StatCard key={s.label} stat={s} />
        ))}
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Payroll management</h3>
            <p>Visible to CEO and HR only. Record a payment to mark this month paid.</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Base salary</th>
              <th>Last paid</th>
              <th>Month</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.employee_id}>
                <td>
                  <div className="person">
                    <Avatar name={p.employee_name} />
                    <strong>{p.employee_name}</strong>
                  </div>
                </td>
                <td>{p.base_salary}</td>
                <td>{p.last_paid}</td>
                <td>{p.month}</td>
                <td>
                  <RecordPaymentButton
                    employeeId={p.employee_id}
                    amount={parseAmount(p.base_salary)}
                    paid={p.paid}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No payroll records yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
