# Helm — Web App Setup

The Next.js command center for Helm. Built to the approved design system, wired
for Supabase (auth + Postgres + RLS) from day one.

## Run the design preview (no setup)

```bash
cd web
npm run dev
```

Open http://localhost:3000. Without Supabase configured, the app runs in
**design-preview mode**: every screen renders with seed data and there's no
login gate, so you can click through all 17 screens immediately.

## Go live with Supabase

### 1. Create a Supabase project
Create a project at https://supabase.com. Then in **Project Settings → API**,
copy the Project URL, the `anon` public key, and the `service_role` key.

### 2. Add environment variables
```bash
cp .env.local.example .env.local
```
Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY`.

### 3. Lock auth to invite-only
In **Authentication → Providers → Email**: keep Email enabled, turn **off**
"Allow new users to sign up", and disable all OAuth providers. This matches the
closed, invite-only model in the spec.

In **Authentication → URL Configuration**, set the Site URL to
`http://localhost:3000` (and your production URL later), and add
`http://localhost:3000/accept-invite` to the redirect allow-list.

### 4. Create the schema
Open the **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
This creates every table (each scoped by `business_id`), the role/business
helper functions, the new-user → profile trigger, and all RLS policies.

### 5. Seed the CEO + demo data
1. **Authentication → Users → Add user** — create the CEO account with email +
   password (e.g. `creative@remotelyavailable.com`). The trigger creates a
   profile automatically.
2. Edit `ceo_email` at the top of [`supabase/seed.sql`](supabase/seed.sql) if
   you used a different email, then run it in the SQL Editor. It wires that user
   up as **CEO** of a business and adds demo clients/projects/deals/SOPs/assets/
   channels.

### 6. Restart and sign in
```bash
npm run dev
```
Now you'll be redirected to `/login`. Sign in as the CEO. The top bar shows your
real name + role, and the CEO Space link appears only for the CEO.

### 7. Invite your team
The "Invite member" action posts to `app/api/invite`, which verifies you're
CEO/HR and calls the Supabase Admin API (service-role key, server-side only).
Invited users land on `/accept-invite`, set their own password, and join with
the role you assigned — they never self-register.

## How the pieces fit

| Concern | Where |
| --- | --- |
| Design tokens + component styles | `app/globals.css` (Tailwind v4 `@theme`) |
| App shell (sidebar, top bar) | `components/Sidebar.tsx`, `components/Topbar.tsx` |
| Screens (17) | `app/(app)/*/page.tsx` |
| Auth pages | `app/login`, `app/forgot-password`, `app/accept-invite` |
| Session refresh + route gate | `proxy.ts` (Next 16's renamed middleware) |
| Supabase clients | `lib/supabase/{client,server}.ts` |
| Live user/role read | `lib/session.ts` |
| Seed data (preview) | `lib/seed.ts` |
| Database + RLS | `supabase/schema.sql`, `supabase/seed.sql` |

## What's live vs. seed today

- **Live now:** auth (login / forgot / invite / sign-out), the signed-in user's
  identity + role (top bar, CEO Space gating), the secure invite API, and the
  full schema + RLS.
- **Seed-rendered for now:** the module screens display data from `lib/seed.ts`.
  Each screen is the single swap point — replace its seed import with a Supabase
  query (the tables and RLS already exist) to make it live, one module at a time.
