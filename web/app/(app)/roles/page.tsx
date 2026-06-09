import { Pill, ScreenHead } from "@/components/ui";
import type { Tone } from "@/lib/types";

type Cell = [Tone, string];
const yes: Cell = ["success", "Yes"];
const no: Cell = ["danger", "No"];
const own: Cell = ["lav", "Own"];

const rows: { capability: string; ceo: Cell; hr: Cell; member: Cell }[] = [
  { capability: "Access private CEO Space", ceo: yes, hr: no, member: no },
  { capability: "Overall company expenses and full financials", ceo: yes, hr: no, member: no },
  { capability: "Assign salaries and record payments", ceo: yes, hr: yes, member: no },
  { capability: "See own salary and payslip history", ceo: own, hr: own, member: own },
  { capability: "Manage SOPs and onboarding docs", ceo: yes, hr: yes, member: no },
  { capability: "Read assigned SOPs", ceo: yes, hr: yes, member: yes },
  { capability: "Company channels and group chat", ceo: yes, hr: yes, member: yes },
  { capability: "Direct message anyone in company", ceo: yes, hr: yes, member: yes },
  { capability: "See who is online", ceo: yes, hr: yes, member: yes },
  {
    capability: "Ask AI about the business",
    ceo: ["success", "Full data"],
    hr: ["warn", "Granted data"],
    member: ["lav", "Own data"],
  },
];

export default function RolesPage() {
  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Roles and Permissions"
        title="CEO, HR, and Member visibility."
        sub="The v0.3 permission model adds specific salary and payslip rules, DMs for all, and presence for all."
        status={
          <>
            <Pill tone="lav">3 roles</Pill>
            <Pill tone="success">RLS enforced</Pill>
          </>
        }
      />

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Capability</th>
              <th>CEO</th>
              <th>HR</th>
              <th>Member</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.capability}>
                <td>{r.capability}</td>
                <td>
                  <Pill tone={r.ceo[0]}>{r.ceo[1]}</Pill>
                </td>
                <td>
                  <Pill tone={r.hr[0]}>{r.hr[1]}</Pill>
                </td>
                <td>
                  <Pill tone={r.member[0]}>{r.member[1]}</Pill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
