# Helm — Master Build Spec

> The single source of truth for the product. Everything we decide, design, and build lives here. Edit it as the product grows. When something changes, log it in the Changelog and (if it is a real decision) in the Decision Log.

**Working product name:** Helm (placeholder, change freely)
**One line:** The single command center a business owner uses to run people, work, money, and equipment, with a web app for the owner and an Android app for the team, all on one shared backend.
**Owner:** Ali Amin (Remotely Available)
**Version:** 0.3.2
**Status:** Building
**Last updated:** 2026-06-10

---

## 0. How to use this document

This is a living spec, not a one-time plan. Treat it like the project's brain.

- **Adding a feature?** Put it in the right Module section, set its Status, and add a line to the Changelog.
- **Not sure yet?** Drop it in the Backlog (section 12). Nothing is lost, nothing clutters the live plan.
- **Made a real choice** (a tool, an architecture call, a scope cut)? Record it in the Decision Log (section 2) with the date and the why, so future you does not relitigate it.
- **Versioning:** bump the version on meaningful changes. 0.x while scoping and building Phase 1. 1.0.0 when Phase 1 ships and works end to end.
- **Status values used throughout:** `Idea`, `Scoped`, `Building`, `Done`, `Parked`.

---

## 1. Changelog

| Date | Version | Change |
| --- | --- | --- |
| 2026-06-09 | 0.1.0 | Initial master spec created. Vision, architecture, modules, data model, AI layer, and Phase 1 roadmap defined. |
| 2026-06-09 | 0.2.0 | Added Communication module (Slack-style chat), three-role model (CEO, HR, Member), company-email join with approval and tenant isolation, and the private CEO Space. |
| 2026-06-09 | 0.3.0 | Added online presence, anyone-to-anyone DMs and unlimited channels, salary visibility model (employee sees own last payslip; CEO and HR run payroll; overall expenses CEO-only), SOPs and onboarding docs, and a spec for how the AI stays current. |
| 2026-06-09 | 0.3.1 | Locked auth to closed invite-only: public signup off, email and password only, no OAuth. CEO seeded once, employees join by invite. Domain self-signup moved to the backlog as a future option. |
| 2026-06-10 | 0.3.2 | Web app made fully functional end to end: one-to-one DMs and app-wide live presence; working "ask your business" AI (deterministic, role-scoped, logged to ai_queries); CEO Space live (financials, private notes, grant/revoke HR, deactivate accounts); CRM add client/deal + pipeline moves; create invoices + status changes + log expenses; clock in/out, request leave, schedule meetings; live joiners/leavers; topbar quick-search and real online count; all key actions write to the activity feed. Verified by a 20-check browser e2e suite (scripts/e2e-smoke.mjs). |

---

## 2. Decision Log

Record the choices that shape the build so they do not get re-argued later.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-06-09 | One product, modular build. Ship a tight core first, bolt modules on after. | Avoids overscoping. The core proves the architecture and is demoable on its own. |
| 2026-06-09 | One Supabase project as the shared backend (auth + Postgres + RLS + Realtime). | Single database, single auth, role-based access. Matches the "big company" architecture goal and keeps the stack simple. |
| 2026-06-09 | Two clients: Next.js on Vercel (owner web) and React Native + Expo (team Android). | Web is the owner's command center, Android is the team's field tool. Same backend, two surfaces. |
| 2026-06-09 | Salaries and full-company data are owner-only, enforced at the database with RLS. | Trust and privacy are a selling point. An employee must never see another employee's pay or data. |
| 2026-06-09 | Three roles: CEO, HR, Member. The CEO grants HR its access. | Mirrors how a real company delegates. HR manages people, the CEO retains the full picture and the private space. |
| 2026-06-09 | Company-email domain plus approval for joining. Invite-first, domain self-request as fallback. | Only real company members can get in, and an authorized person approves each one. Gives clean tenant isolation. |
| 2026-06-09 | Communication lives inside the tool (channels and DMs), not a separate app. | Lets a message become a task and keeps work and talk in one place. The all-in-one promise. |
| 2026-06-09 | A private CEO Space, CEO-only at the database level. | The things only the CEO can see: financials, strategy notes, private channel, unscoped AI. |
| 2026-06-09 | Online presence shown in chat via Supabase Realtime Presence (live, not stored). | Users expect to see who is online, like Slack. Presence is connection state, so no table is needed. |
| 2026-06-09 | Salary split: employee sees own last payslip only; CEO and HR run payroll; overall expenses are CEO-only. | Lets HR manage pay without exposing the whole money picture, and gives employees transparency on their own pay. |
| 2026-06-09 | SOPs and onboarding docs delivered to new joiners with acknowledgement. | New people get what they need to know on day one, and there is a record they read it. |
| 2026-06-09 | The AI reads live data on demand and via an activity feed; "new" is defined by timestamps. | No background watching or stale training. The answer is always current because it reads the live database each time. |
| 2026-06-09 | Closed, invite-only auth for now. Public signup disabled, email and password only, no OAuth. | Ali only wants himself and his employees in. The tightest possible setup for a single company. |
| 2026-06-09 | The CEO account and company are seeded once; everyone else joins by invite. | Removes any open registration door while still letting the team in cleanly. |

---

## 3. Vision and positioning

**The problem.** A small or mid business owner runs the company across five or six disconnected tools: one for HR, one for invoices, one for a CRM, one for tasks, a spreadsheet for equipment, a calendar for meetings. Nothing talks to each other. The owner never sees the whole picture in one place.

**The product.** Helm puts all of it in one screen for the owner, and gives every employee a phone app for the part that concerns them. The owner opens the web dashboard and sees the company move in real time: who joined, who left, what each person is working on, what is owed, what is overdue, who is in today.

**Why it works as a web plus Android system.** A real business has two kinds of people. The owner at a desk (web) and the team out doing the work (phone). One database, two roles, live sync. The architecture is not decoration, it is the reason the product exists.

**The edge (the AI layer).** The owner can ask the business questions in plain English ("who is free Thursday," "what is Ahmed working on," "what is our payroll this month") and get an answer pulled straight from the live data. That single feature is what turns Helm from another dashboard into something people talk about.

---

## 4. Target user and buyer

- **Primary buyer:** owner or director of a small to mid business (roughly 3 to 50 staff) who currently juggles multiple tools.
- **Strong early verticals:** professional services, agencies, clinics, consultancies, trades with an office plus field split.
- **Secondary user:** the employee, who only ever sees their own slice (their tasks, their meetings, their clock-in, their assigned equipment).
- **Why it sells for Remotely Available:** every business owner already feels this pain, and the role-based privacy makes it trustworthy enough to pay for.

---

## 5. Core principles (non-negotiables)

1. **One database, one login.** A person signs up once and the same account works on web and Android.
2. **Role decides the view.** Owner sees everything. Employee sees only their own data. Enforced at the database, not just hidden in the UI.
3. **Real-time by default.** A change on one surface appears on the other without a refresh.
4. **Modular.** Each module is self-contained so we can add, remove, or sell modules independently.
5. **AI is a layer, not a gimmick.** It reads the real data and saves real time. It never invents records.
6. **Build the core first.** Resist adding modules until the core works end to end.

---

## 6. Architecture overview

```
                 ┌─────────────────────────────┐
                 │      One Supabase Project     │
                 │                               │
                 │  Auth  (owner / employee)     │
                 │  Postgres  (all tables)       │
                 │  Row Level Security           │
                 │  Realtime  (live sync)        │
                 │  Storage  (photos, files)     │
                 └──────────────┬───────────────┘
                                │  same URL + keys
            ┌───────────────────┴────────────────────┐
            │                                          │
   ┌────────▼─────────┐                      ┌─────────▼────────┐
   │  Web App (owner)  │                      │ Android (team)    │
   │  Next.js + Vercel │                      │ React Native+Expo │
   │  Command center    │                      │ Their day, on phone│
   └────────┬─────────┘                      └─────────┬────────┘
            │                                          │
            └──────────────┐          ┌────────────────┘
                           ▼          ▼
                   ┌───────────────────────────┐
                   │      AI Layer (server)      │
                   │  Claude / OpenAI            │
                   │  Reads DB safely, returns   │
                   │  answers, briefings, drafts │
                   └───────────────────────────┘
```

**Stack**
- Backend: Supabase (Postgres, Auth, RLS, Realtime, Storage).
- Web: Next.js on Vercel.
- Mobile: React Native with Expo (Android first, iOS possible later from the same code).
- AI: Claude and/or OpenAI, called from a protected server route, never directly from the client.
- Automation glue (optional): n8n for scheduled jobs like the daily briefing.

---

## 7. Roles and permissions

Three roles at launch: **CEO** (owner), **HR** (admin), and **Member** (employee). Designed so extra roles (manager, finance) can slot in later. The CEO can grant and revoke access, and the CEO decides exactly what HR can see and do.

### 7.1 Permissions matrix

| Capability | CEO | HR | Member |
| --- | --- | --- | --- |
| See and use everything below | Yes | No | No |
| Access the private CEO Space | Yes | No | No |
| See overall company expenses and full financials | Yes | No | No |
| Assign salaries and record payments | Yes | Yes | No |
| See total salary paid (per person and payroll total) | Yes | Yes | No |
| See own salary and payslip history | Own | Own | Own |
| See all invoices and revenue | Yes | View only | No |
| Add, edit, invite, and remove members | Yes | Yes | No |
| Approve join requests and assign roles | Yes | Yes | No |
| Manage onboarding, SOPs, and offboarding | Yes | Yes | No |
| Read assigned SOPs and onboarding docs | Yes | Yes | Yes |
| See the full company tasks board | Yes | Yes | Own tasks only |
| See CRM and all deals | Yes | View only | Own deals only |
| Approve leave and expenses | Yes | Yes | Request only |
| Manage equipment and assignments | Yes | Yes | See own items |
| Clock in and out | Yes | Yes | Yes |
| Company channels and group chat | Yes | Yes | Yes |
| Direct message anyone in the company | Yes | Yes | Yes |
| See who is online | Yes | Yes | Yes |
| Private CEO channel | Yes | No | No |
| Post company announcements | Yes | Yes | Read only |
| Ask the AI about the business | Full data | Granted data | Own data only |

> The rule: the CEO sees the whole business. HR is a manager of people and process, with financial visibility only where the CEO grants it. A Member only ever sees their own slice. All of this is enforced at the database with Row Level Security, not just hidden in the interface.

### 7.2 How people join (access and onboarding)

For now this is a closed, invite-only system. There is no public signup and no Google or other social login. Only the CEO and invited employees can have an account.

1. **Email and password only.** Public signups are turned off in Supabase. Social and OAuth login (Google and others) is off for now and can be added later.
2. **The CEO account is seeded once.** Ali's CEO account and the company are created one time (via the Supabase dashboard or a one-time setup screen). After that, the signup door stays closed.
3. **Employees join by invite only.** The CEO or HR enters an employee's email in the app. The server sends a secure invite link. The employee clicks it, sets their own password, and lands attached to the company with their assigned role (HR or Member). They never self-register.
4. **No outsider can get in.** With public signup disabled, a random person cannot create an account at all. There is nothing to approve from the outside.
5. **Offboarding.** When someone leaves, the CEO or HR deactivates them. Their access is cut immediately, and any assigned equipment is flagged for return.

*Future option (parked):* once you want to sell this to other companies, open a controlled signup where a person can register only with a verified company email and then wait for CEO or HR approval. See the Backlog.

### 7.3 Auth mechanics (technical)

- Supabase Auth, email and password provider only. All OAuth providers off.
- "Allow new users to sign up" disabled, so only invited accounts can exist.
- Invites use Supabase admin `inviteUserByEmail`, called from a protected server route. The service role key lives server-side only, never in the client.
- The login page is login plus forgot-password only. There is no public create-account screen.
- Auth and access are separate layers: auth controls who is allowed to exist, RLS controls what each account can touch once logged in.

---

## 8. Modules

Each module lists its purpose, key features, the tables it touches, web and mobile screens, AI features, and a Status. This is where most future edits will happen.

### 8.1 People (HR core) — Status: Scoped
**Purpose:** the source of truth for who works here, what they are paid, and what they need to know.
- Employee directory: name, role, start date, status (active, on leave, left).
- Joiners and leavers timeline.
- Salary management: CEO and HR assign a salary to a person and record each payment. They see the total paid per person per month and the overall payroll total. Overall company expenses beyond payroll stay CEO-only.
- Payslip visibility: each employee sees their own salary and last paid amount, plus their own payment history. They never see anyone else's.
- SOPs and onboarding docs: a library of company SOPs and policies. When a person is added, the SOPs assigned to them land in their app to read and acknowledge. CEO and HR manage the library.
- Documents per person (contract, ID, certificates).
- Onboarding and offboarding checklists (onboarding links to SOPs, offboarding links to Equipment return).
- **Tables:** `profiles`, `employees`, `employee_documents`, `payroll`, `salary_payments`, `sops`, `sop_acknowledgements`.
- **Web:** team list, employee detail, add or invite member, assign salary, record payment, payroll totals, SOP library and assignment.
- **Mobile:** my profile, my salary and last payslip, my assigned SOPs (read and acknowledge), my documents.
- **AI:** "summarize this person's tenure and current workload," "what did we pay in salaries this month."

### 8.2 Work — Tasks and CRM — Status: Scoped
**Purpose:** what the company is working on and for whom.
- Tasks grouped under projects or clients, with status and assignee.
- The "who is working on what right now" board (the live showpiece).
- CRM: clients and deals, each deal tied to a responsible person.
- Activity feed of completed tasks and updates.
- **Tables:** `projects`, `tasks`, `clients`, `deals`, `activity`.
- **Web:** tasks board, project view, CRM pipeline, client detail, activity feed.
- **Mobile:** my tasks, update task status, add a quick task, my deals.
- **AI:** "what is everyone working on," "which clients went quiet," meeting-to-tasks.

### 8.3 Money — Status: Scoped
**Purpose:** what is coming in and going out.
- Invoices: draft, sent, paid, overdue.
- Revenue this month, total outstanding.
- Expenses and reimbursements (employee snaps receipt, owner approves).
- **Tables:** `invoices`, `invoice_items`, `expenses`.
- **Web:** invoices list, create invoice, revenue view, expense approvals.
- **Mobile:** snap a receipt to log an expense, see reimbursement status.
- **AI:** receipt to expense (vision), completed project to draft invoice.

### 8.4 Time and Meetings — Status: Scoped
**Purpose:** attendance and scheduling.
- Clock in and out from the phone.
- Leave and time-off requests with owner approval.
- Book and track meetings, internal or with clients, synced to attendees.
- **Tables:** `time_entries`, `leave_requests`, `meetings`, `meeting_attendees`.
- **Web:** attendance overview, leave inbox, meeting calendar.
- **Mobile:** clock in/out, request leave, my meetings, meeting reminders.
- **AI:** "who is free Thursday afternoon," meeting briefing and recap.

### 8.5 Equipment and Assets — Status: Scoped
**Purpose:** what the company owns and who has it.
- Asset register: item, condition, value, status.
- Assign to a person, check out and return.
- Linked to joiners and leavers (return on exit).
- **Tables:** `assets`, `asset_assignments`.
- **Web:** asset list, assign or return, asset detail.
- **Mobile:** my assigned equipment.
- **AI:** "what equipment is unreturned," "what is assigned to people who left."

### 8.6 Approvals Inbox — Status: Idea
**Purpose:** one decision queue for the owner.
- Leave requests, expense claims, and invoice approvals in one list.
- **Tables:** reuses `leave_requests`, `expenses`, `invoices` with a shared view.
- **Web:** unified approvals inbox with approve/reject.
- **AI:** "summarize what needs my approval today."

### 8.7 CEO Home (the daily dashboard) — Status: Scoped
**Purpose:** the whole company in a handful of numbers.
- Headcount, monthly payroll, revenue, outstanding invoices, open tasks, who is in today, overdue items.
- **Tables:** read-only across all of the above.
- **Web:** the landing screen the owner sees on login.
- **AI:** the morning briefing (see section 9).

### 8.8 Announcements — Status: Idea
**Purpose:** owner posts once, the whole team sees it on their phone.
- **Tables:** `announcements`, `announcement_reads`.
- **Web:** post and manage announcements.
- **Mobile:** announcement feed and push notification.

### 8.9 AI Assistant (ask your business) — Status: Scoped
**Purpose:** the headline feature. See section 9 for the full spec.

### 8.10 Communication (Slack-style) — Status: Scoped
**Purpose:** keep all company talk inside the same tool as the work, so a message can become a task and nothing lives in a separate app.
- Channels: create as many as you want, company-wide, per team, or per project. Public to the company or private to invited members. CEO and HR can create; members can create if allowed.
- Direct messages: anyone in the company can message anyone else, one to one or as a group, exactly like Slack.
- Online presence: a live green dot shows who is online now, grey for offline, with an optional last-seen time. Powered by Supabase Realtime Presence (no table, it is live connection state).
- Threads, @mentions, reactions, and file or photo sharing.
- Turn any message into a task assigned to someone.
- A private CEO channel that only the CEO can see (part of the CEO Space).
- Real-time delivery and unread counts via Supabase Realtime.
- **Tables:** `channels`, `channel_members`, `messages`, `message_reads`, `dm_threads`, `dm_messages`. Presence is live, not stored.
- **Web:** channel list with create-channel, channel view with threads, DM list with online dots, message-to-task action.
- **Mobile:** channels, DMs, online status, push on mention.
- **AI:** "summarize this channel since yesterday," "what was decided in #project-x."

### 8.11 CEO Space (private) — Status: Scoped
**Purpose:** the locked area only the CEO sees. The things only the CEO can see.
- Full financial picture: revenue, payroll cost, margins, outstanding.
- Private strategic notes and the hiring and firing pipeline.
- The private CEO channel.
- The AI assistant with full, unscoped company data.
- Role and access management: grant or revoke HR rights, approve joins.
- **Tables:** reuses financial and people tables, plus `ceo_notes`. Access is CEO-only at the database level.
- **Web:** a separate locked section in the sidebar, visible only when the role is CEO.

---

## 9. AI layer spec

The AI never talks to the database directly from the user's device. It runs through a protected server route that checks the user's role, builds a safe scoped query, fetches only the rows that user is allowed to see, and then asks the model to answer over that data.

**Features**
1. **Ask your business (chat).** Owner types a question in plain English. The server figures out which tables to read, pulls the relevant rows (respecting the role), and the model answers. Examples: payroll totals, who is free, what a person is working on, which clients went quiet.
2. **Daily CEO briefing.** A scheduled job (n8n or a cron) writes a short morning summary: what got done, who clocked in, new deals, overdue invoices, what needs a decision.
3. **Meeting to tasks.** Dictate or paste meeting notes, the model extracts action items and assigns them to people.
4. **Receipt to expense.** Photo of a receipt, vision model extracts vendor, amount, and category, creates the expense row.
5. **Project to invoice.** A completed project becomes a draft invoice with line items for the owner to review.

**How it knows what is new and what is going on**
The AI does not watch the company in the background and it does not rely on training. It reads the live database at the moment you ask, so the answer is always current. Three mechanisms make this work:
1. *Live read on demand.* When someone asks, the server runs a fresh query against the current tables (recent tasks, new joiners, new messages, open deals, overdue invoices) and gives only that data to the model. Nothing is cached or stale.
2. *Timestamps define "new".* Every row carries `created_at` and `updated_at`. To find what is new, the system pulls rows created or changed since a chosen time, for example since yesterday or since the last briefing.
3. *The activity feed is the running log.* Every meaningful event (a task completed, a member joined, a deal moved, a payment recorded) writes a row to `activity`. The daily briefing and any "what changed" question read this log and summarize it. For chat-heavy questions ("what was decided in this channel"), the system pulls the recent messages for that channel and summarizes them.

So the instant something happens it is in the database, and the AI sees it the next time it reads, whether that is you asking or the scheduled morning briefing running.

**Safety rules**
- Role is checked server-side on every AI request. An employee's AI is scoped to their own data only.
- The model is given data to read, never write access. Any record it proposes (an expense, an invoice, a task) is created by our code after the owner confirms, not by the model directly.
- Token and cost limits per request. Usage logged.

**Models:** Claude as primary, OpenAI as fallback. Vision tasks (receipts) go to whichever vision model performs best at test time.

---

## 10. Data model (first pass)

One Postgres database. Every table carries `business_id` so the product is multi-tenant ready (one install can serve many businesses, fully isolated).

```
profiles            id (=auth user), business_id, full_name, role, status (pending/active/inactive), avatar_url, created_at
businesses          id, name, owner_id, email_domain, created_at
employees           id, business_id, profile_id, job_title, start_date, end_date, status
employee_documents  id, employee_id, type, file_url, uploaded_at
payroll             id, employee_id, base_salary, currency, effective_from        (CEO and HR; employee sees own)
salary_payments     id, business_id, employee_id, amount, currency, month, paid_at, recorded_by
sops                id, business_id, title, body_or_file_url, assign_to_role, created_by, created_at
sop_acknowledgements id, sop_id, user_id, acknowledged_at

projects            id, business_id, name, client_id, status, created_at
tasks               id, business_id, project_id, title, description, assigned_to, status, due_date
clients             id, business_id, name, email, phone, notes, created_at
deals               id, business_id, client_id, owner_user, stage, value, currency, updated_at
activity            id, business_id, actor_id, type, summary, created_at

invoices            id, business_id, client_id, project_id, amount, currency, status, issued_at
invoice_items       id, invoice_id, description, qty, unit_price
expenses            id, business_id, employee_id, amount, currency, category, receipt_url, status

time_entries        id, business_id, employee_id, clock_in, clock_out
leave_requests      id, business_id, employee_id, type, start_date, end_date, status
meetings            id, business_id, title, start_time, end_time, location, created_by
meeting_attendees   id, meeting_id, user_id, response

assets              id, business_id, name, category, condition, value, status
asset_assignments   id, asset_id, employee_id, assigned_at, returned_at

announcements       id, business_id, title, body, created_by, created_at
announcement_reads  id, announcement_id, user_id, read_at

channels            id, business_id, name, type (company/team/project), visibility (public/private), created_by
channel_members     id, channel_id, user_id, role
messages            id, channel_id, sender_id, body, created_at
message_reads       id, message_id, user_id, read_at
dm_threads          id, business_id, created_at
dm_messages         id, thread_id, sender_id, body, created_at

invites             id, business_id, email, role, token, status, invited_by, created_at
membership_requests id, business_id, profile_id, status (pending/approved/rejected), reviewed_by
ceo_notes           id, business_id, title, body, created_at                       (CEO-only)

ai_queries          id, business_id, user_id, question, answer, tokens, created_at
```

> RLS lives on every table. The pattern: owner can access all rows where `business_id` matches their business; an employee can access rows where they are the assignee or the subject, plus shared business-wide rows (announcements, their own meetings).

---

## 11. Build roadmap

Build in phases. Do not start a phase until the one before it works end to end. Each phase has a clear "definition of done."

### Phase 1 — The Core (the architecture proof and the demo)
**Goal:** prove the shared backend, the three-role split, the company-email join, and live sync.
- [ ] Supabase project set up: auth, `businesses` (with `email_domain`), `profiles` (with `role` and `status`), `employees`, `tasks`, `projects`, with RLS.
- [ ] Onboarding: CEO creates company and sets the email domain; invite and domain-self-request join; pending state; CEO approval queue; role assignment (HR or Member).
- [ ] Web: CEO login, CEO home (basic), team list, add or invite member, approvals queue, tasks board with assignee, the "who is working on what" view.
- [ ] Android: member login (same account), my tasks, update a task status, clock in and out.
- [ ] Live sync demo: assign a task on web, it appears on the phone; complete it on the phone, web updates.
**Done when:** a CEO can invite and approve a member, and the two of them on separate devices see each other's changes live, with correct role-based visibility.

### Phase 2 — People and Time
- [ ] Full People module: joiners and leavers, documents, payroll (CEO-only, HR if granted).
- [ ] Time and Meetings: leave requests with approval, meetings with attendees.
**Done when:** the CEO and HR can manage the full team and approve leave from one place.

### Phase 3 — Communication
- [ ] Channels (company, team, project), public and private.
- [ ] Direct messages and group DMs, threads, mentions, reactions, file sharing.
- [ ] Message-to-task action. Private CEO channel.
**Done when:** the team can chat in real time inside the tool and turn a message into a task.

### Phase 4 — Money
- [ ] Invoices and invoice items, revenue view.
- [ ] Expenses with receipt photo upload and approval.
**Done when:** an invoice can be created and an expense approved end to end.

### Phase 5 — CRM and Equipment
- [ ] CRM: clients, deals, pipeline, activity feed.
- [ ] Equipment: asset register, assign and return, linked to leavers.
**Done when:** every deal has an owner and every asset has a holder.

### Phase 6 — The AI Layer and the CEO Space
- [ ] Ask your business (chat over scoped data).
- [ ] Daily CEO briefing.
- [ ] Receipt to expense and meeting to tasks.
- [ ] CEO Space: financials, private notes, role and access management, unscoped AI.
**Done when:** the CEO can ask a real question and get a correct answer from live data, inside the private space.

### Phase 7 — Polish and Multi-tenant
- [ ] Approvals inbox, announcements, notifications.
- [ ] Full multi-tenant isolation, onboarding flow, billing.
**Done when:** a second business can sign up and is fully isolated from the first.

---

## 12. Backlog (the parking lot)

Ideas that are real but not yet scoped into a phase. Move them up when ready.

- Manager role (a middle tier between owner and employee).
- Controlled public signup for selling to other companies (verified company email plus CEO or HR approval).
- Client portal (a client logs in and sees their project status).
- One-on-one and performance notes per employee.
- Goals and OKRs tracking.
- iOS app from the same Expo codebase.
- Slack or WhatsApp notifications.
- Time-off balance tracking and accrual.
- Recurring invoices and payment links (Stripe).
- Reporting and export (PDF and CSV) per module.
- AI "what should I focus on today" prioritizer for the owner.
- Offline mode for the mobile app.

---

## 13. Open questions

- What does Phase 1 pricing look like (per seat, flat per business, free tier)?
- Single business at launch, or multi-tenant from day one?
- Which currency and localization defaults for the first market (UK)?
- Do employees self-register, or does the owner invite them?
- Push notifications via Expo, or a separate service?

---

## 14. The three returns

This single build does triple duty, which is why it is worth the focus:
1. The cross-platform architecture YouTube video for @AgenticAli.
2. The flagship cross-platform project for the AI Engineer Academy.
3. A genuinely sellable product for Remotely Available clients.

---

*End of master spec. Keep it current. When in doubt, log the change.*