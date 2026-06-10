/** Remove rows created by scripts/e2e-smoke.mjs from the live database. */
import pg from "pg";

const c = new pg.Client({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
});
await c.connect();

const statements = [
  `delete from public.ceo_notes where title like 'E2E%' or title like 'Debug%'`,
  `delete from public.invoices where client_id in (select id from public.clients where name like 'E2E Client%')`,
  `delete from public.deals where client_id in (select id from public.clients where name like 'E2E Client%')`,
  `delete from public.clients where name like 'E2E Client%'`,
  `delete from public.expenses where category like 'E2E Expense%'`,
  `delete from public.meetings where title like 'E2E Sync%'`,
  `delete from public.dm_messages where body like 'DM smoke%'`,
  `delete from public.activity where summary like '%E2E%'`,
  // close/remove today's smoke-test clock entries for the CEO
  `delete from public.time_entries where clock_in >= current_date and employee_id in
     (select e.id from public.employees e join public.profiles p on p.id = e.profile_id where p.role = 'CEO')`,
];

for (const sql of statements) {
  const r = await c.query(sql);
  console.log(`${r.rowCount ?? 0} row(s): ${sql.split("where")[0].trim()}`);
}
await c.end();
console.log("cleanup done");
