import { AcknowledgeButton, CreateSop } from "@/components/actions";
import { Pill, ScreenHead } from "@/components/ui";
import { getSops } from "@/lib/data/live";
import { createClient } from "@/lib/supabase/server";

export default async function SopsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { rows } = await getSops(user?.id);

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="SOPs and Onboarding Docs"
        title="Company knowledge delivered to the right people."
        sub="CEO and HR manage the library; everyone acknowledges what they've read — tracked live."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone="copper">{rows.length} SOPs</Pill>
          </>
        }
      />

      <div className="card">
        <div className="card-head">
          <div>
            <h3>SOP library</h3>
            <p>Policies, process docs, and read acknowledgements.</p>
          </div>
          <CreateSop />
        </div>
        <table>
          <thead>
            <tr>
              <th>SOP</th>
              <th>Assigned to</th>
              <th>Acknowledged</th>
              <th>Your status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>{s.title}</td>
                <td>{s.assigned_to}</td>
                <td>
                  {s.ack_done}/{s.ack_total}
                </td>
                <td>
                  <AcknowledgeButton sopId={s.id} acknowledged={s.acknowledged_by_me} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="muted">No SOPs yet — create one.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
