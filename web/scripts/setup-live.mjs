/**
 * One-shot "go live" against a cloud Supabase project.
 *
 * Reads config from .env.local (run with:  node --env-file=.env.local scripts/setup-live.mjs)
 * and:
 *   1. applies supabase/schema.sql  (tables + RLS)
 *   2. creates the CEO auth user     (via the Admin API)
 *   3. applies supabase/seed.sql     (wires the CEO + demo data)
 *
 * Required env:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY      (not used here, but validated)
 *   SUPABASE_SERVICE_ROLE_KEY
 *   SUPABASE_DB_URL                    (Settings -> Database -> Connection string -> URI)
 *   CEO_EMAIL
 *   CEO_PASSWORD
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

function need(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`✗ Missing required env var: ${name}`);
    process.exit(1);
  }
  return v;
}

const SUPABASE_URL = need("NEXT_PUBLIC_SUPABASE_URL");
need("NEXT_PUBLIC_SUPABASE_ANON_KEY");
const SERVICE_KEY = need("SUPABASE_SERVICE_ROLE_KEY");
const DB_URL = need("SUPABASE_DB_URL");
const CEO_EMAIL = need("CEO_EMAIL");
const CEO_PASSWORD = need("CEO_PASSWORD");

const schemaSql = readFileSync(join(root, "supabase", "schema.sql"), "utf8");
const seedSql = readFileSync(join(root, "supabase", "seed.sql"), "utf8");

async function runSql(client, label, sql) {
  process.stdout.write(`• ${label} ... `);
  await client.query(sql);
  console.log("done");
}

async function main() {
  const client = new pg.Client({
    connectionString: DB_URL,
    ssl: { rejectUnauthorized: false },
  });

  console.log("→ Connecting to the database ...");
  await client.connect();

  try {
    await runSql(client, "Applying schema + RLS (supabase/schema.sql)", schemaSql);
  } catch (err) {
    console.log("");
    if (/already exists/i.test(err.message)) {
      console.warn(
        `⚠ Schema looks already applied (${err.message.split("\n")[0]}). Skipping and continuing.`,
      );
    } else {
      throw err;
    }
  }

  console.log("→ Creating the CEO account ...");
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.admin.createUser({
    email: CEO_EMAIL,
    password: CEO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Ali Amin" },
  });
  if (error) {
    if (/already.*registered|already exists|email.*exists/i.test(error.message)) {
      console.warn(`⚠ CEO user already exists (${error.message}). Continuing.`);
    } else {
      throw error;
    }
  } else {
    console.log(`  created CEO ${CEO_EMAIL} (id ${data.user?.id})`);
  }

  // Make sure the seed wires up the email we actually used.
  const patchedSeed = seedSql.replace(
    /ceo_email\s+text\s*:=\s*'[^']*'/,
    `ceo_email  text := '${CEO_EMAIL.replace(/'/g, "''")}'`,
  );
  await runSql(client, "Wiring CEO + demo data (supabase/seed.sql)", patchedSeed);

  await client.end();
  console.log("\n✓ Helm is live. Start the app with:  npm run dev");
  console.log(`  Sign in at http://localhost:3000/login as ${CEO_EMAIL}`);
}

main().catch((err) => {
  console.error("\n✗ Setup failed:", err.message);
  process.exit(1);
});
