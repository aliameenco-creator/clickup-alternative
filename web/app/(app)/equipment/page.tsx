import { AddAsset, AssetControl } from "@/components/actions";
import { Pill, ScreenHead } from "@/components/ui";
import { getEquipment } from "@/lib/data/live";
import { getMembers } from "@/lib/data/people";
import type { Tone } from "@/lib/types";

const ASSET_TONE: Record<string, Tone> = {
  Assigned: "success",
  "Return needed": "danger",
  Available: "lav",
};

export default async function EquipmentPage() {
  const [{ assets }, { members }] = await Promise.all([getEquipment(), getMembers()]);
  const employees = members.map((m) => ({ id: m.id, full_name: m.full_name }));

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Equipment and Assets"
        title="Know what the company owns and who has it."
        sub="Add assets, assign them to people, and mark them returned — all saved live."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone="lav">{assets.length} assets</Pill>
          </>
        }
      />

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Asset register</h3>
            <p>Laptops, monitors, phones, headsets, and company hardware.</p>
          </div>
          <AddAsset />
        </div>
        <table>
          <thead>
            <tr>
              <th>Asset</th>
              <th>Assigned to</th>
              <th>Condition</th>
              <th>Value</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.assigned_to}</td>
                <td>{a.condition}</td>
                <td>{a.value}</td>
                <td>
                  <Pill tone={ASSET_TONE[a.status] ?? "lav"}>{a.status}</Pill>
                </td>
                <td>
                  <AssetControl assetId={a.id} status={a.status} employees={employees} />
                </td>
              </tr>
            ))}
            {assets.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">No assets yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
