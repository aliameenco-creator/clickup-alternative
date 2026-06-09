-- =============================================================================
-- Helm — rich demo data so every module screen is populated and interactive.
-- Run AFTER schema.sql + seed.sql. Idempotent (fixed UUIDs + on conflict).
-- =============================================================================

alter table public.employees add column if not exists full_name text;

do $$
declare
  ceo_email  text := 'creative@remotelyavailable.com';
  v_business uuid := '0a0a0a0a-0000-4000-8000-0000000000b1';
  v_ceo      uuid;
begin
  select id into v_ceo from auth.users where email = ceo_email;
  if v_ceo is null then
    raise notice 'CEO % not found; run seed.sql first.', ceo_email; return;
  end if;

  ----------------------------------------------------------------- employees ---
  insert into public.employees (id, business_id, profile_id, full_name, job_title, start_date, status) values
    ('a0000000-0000-4000-8000-000000000000', v_business, v_ceo, 'Ali Amin', 'Founder & CEO', date '2023-01-10', 'active'),
    ('a0000000-0000-4000-8000-000000000001', v_business, null, 'Priya Nair', 'Senior CS Manager', date '2025-06-09', 'active'),
    ('a0000000-0000-4000-8000-000000000002', v_business, null, 'Jon Carter', 'Sales Director', date '2025-04-03', 'active'),
    ('a0000000-0000-4000-8000-000000000003', v_business, null, 'Nina Shah', 'People Ops Lead', date '2024-11-12', 'active'),
    ('a0000000-0000-4000-8000-000000000004', v_business, null, 'Dylan Moore', 'Product Designer', date '2025-02-14', 'on_leave'),
    ('a0000000-0000-4000-8000-000000000005', v_business, null, 'Jordan Miles', 'Account Executive', date '2025-03-20', 'active'),
    ('a0000000-0000-4000-8000-000000000006', v_business, null, 'Hannah Trent', 'Support Specialist', date '2025-01-08', 'offboarding'),
    ('a0000000-0000-4000-8000-000000000007', v_business, null, 'Ari Reed', 'Product Engineer', date '2024-09-01', 'active'),
    ('a0000000-0000-4000-8000-000000000008', v_business, null, 'Sofia Chen', 'Customer Success', date '2024-10-15', 'active')
  on conflict (id) do nothing;

  ------------------------------------------------------------------- payroll ---
  insert into public.payroll (id, business_id, employee_id, base_salary, currency, effective_from) values
    ('b0000000-0000-4000-8000-000000000001', v_business, 'a0000000-0000-4000-8000-000000000001', 4800, 'USD', date '2025-06-09'),
    ('b0000000-0000-4000-8000-000000000002', v_business, 'a0000000-0000-4000-8000-000000000002', 7200, 'USD', date '2025-04-03'),
    ('b0000000-0000-4000-8000-000000000003', v_business, 'a0000000-0000-4000-8000-000000000003', 6100, 'USD', date '2024-11-12'),
    ('b0000000-0000-4000-8000-000000000004', v_business, 'a0000000-0000-4000-8000-000000000004', 5400, 'USD', date '2025-02-14'),
    ('b0000000-0000-4000-8000-000000000005', v_business, 'a0000000-0000-4000-8000-000000000005', 4200, 'USD', date '2025-03-20'),
    ('b0000000-0000-4000-8000-000000000007', v_business, 'a0000000-0000-4000-8000-000000000007', 6800, 'USD', date '2024-09-01'),
    ('b0000000-0000-4000-8000-000000000008', v_business, 'a0000000-0000-4000-8000-000000000008', 5200, 'USD', date '2024-10-15')
  on conflict (id) do nothing;

  insert into public.salary_payments (id, business_id, employee_id, amount, currency, month, paid_at, recorded_by) values
    ('c0000000-0000-4000-8000-000000000001', v_business, 'a0000000-0000-4000-8000-000000000001', 4800, 'USD', 'June', now() - interval '8 days', v_ceo),
    ('c0000000-0000-4000-8000-000000000002', v_business, 'a0000000-0000-4000-8000-000000000002', 7200, 'USD', 'June', now() - interval '8 days', v_ceo),
    ('c0000000-0000-4000-8000-000000000003', v_business, 'a0000000-0000-4000-8000-000000000003', 6100, 'USD', 'June', now() - interval '8 days', v_ceo),
    ('c0000000-0000-4000-8000-000000000005', v_business, 'a0000000-0000-4000-8000-000000000005', 4200, 'USD', 'June', now() - interval '8 days', v_ceo)
  on conflict (id) do nothing;

  ------------------------------------------------------------------ projects ---
  insert into public.projects (id, business_id, name, status) values
    ('22222222-0000-4000-8000-000000000002', v_business, 'Internal Tools', 'active')
  on conflict (id) do nothing;

  --------------------------------------------------------------------- tasks ---
  insert into public.tasks (id, business_id, project_id, title, assigned_to, status, due_date) values
    ('44444444-0000-4000-8000-000000000010', v_business, '22222222-0000-4000-8000-000000000001', 'Create onboarding template for new hires', null, 'Backlog', date '2026-06-20'),
    ('44444444-0000-4000-8000-000000000011', v_business, '22222222-0000-4000-8000-000000000001', 'Build client activity feed', null, 'Backlog', null),
    ('44444444-0000-4000-8000-000000000012', v_business, '22222222-0000-4000-8000-000000000001', 'Follow up Northstar invoice #4418', v_ceo, 'To Do', date '2026-06-10'),
    ('44444444-0000-4000-8000-000000000013', v_business, '22222222-0000-4000-8000-000000000001', 'Draft Mercury QBR summary', v_ceo, 'To Do', date '2026-06-09'),
    ('44444444-0000-4000-8000-000000000014', v_business, '22222222-0000-4000-8000-000000000001', 'Q3 renewal dashboard', v_ceo, 'In Progress', null),
    ('44444444-0000-4000-8000-000000000015', v_business, '22222222-0000-4000-8000-000000000001', 'Prepare first-week plan', v_ceo, 'In Progress', null),
    ('44444444-0000-4000-8000-000000000016', v_business, '22222222-0000-4000-8000-000000000001', 'Send Atlas expansion proposal', v_ceo, 'Done', null)
  on conflict (id) do nothing;

  --------------------------------------------------------------------- deals ---
  insert into public.deals (id, business_id, client_id, owner_user, stage, value) values
    ('33333333-0000-4000-8000-000000000005', v_business, '11111111-0000-4000-8000-000000000001', v_ceo, 'Won', 28000)
  on conflict (id) do nothing;

  ------------------------------------------------------------------ invoices ---
  insert into public.invoices (id, business_id, client_id, number, amount, currency, status, owner_user, issued_at) values
    ('d0000000-0000-4000-8000-000000000001', v_business, '11111111-0000-4000-8000-000000000003', 'INV-4418', 18600, 'USD', 'Overdue', v_ceo, now() - interval '40 days'),
    ('d0000000-0000-4000-8000-000000000002', v_business, '11111111-0000-4000-8000-000000000002', 'INV-4417', 27400, 'USD', 'Sent', v_ceo, now() - interval '10 days'),
    ('d0000000-0000-4000-8000-000000000003', v_business, '11111111-0000-4000-8000-000000000001', 'INV-4416', 58000, 'USD', 'Paid', v_ceo, now() - interval '20 days'),
    ('d0000000-0000-4000-8000-000000000004', v_business, '11111111-0000-4000-8000-000000000004', 'INV-4415', 41500, 'USD', 'Draft', v_ceo, now())
  on conflict (id) do nothing;

  insert into public.invoice_items (id, invoice_id, description, qty, unit_price) values
    ('d1000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'Consulting retainer', 1, 18600),
    ('d1000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003', 'Implementation', 1, 58000)
  on conflict (id) do nothing;

  ------------------------------------------------------------------ expenses ---
  insert into public.expenses (id, business_id, employee_id, amount, currency, category, status) values
    ('e0000000-0000-4000-8000-000000000001', v_business, 'a0000000-0000-4000-8000-000000000007', 540, 'USD', 'Software', 'Review'),
    ('e0000000-0000-4000-8000-000000000002', v_business, 'a0000000-0000-4000-8000-000000000008', 218, 'USD', 'Meals', 'Review'),
    ('e0000000-0000-4000-8000-000000000003', v_business, 'a0000000-0000-4000-8000-000000000005', 86, 'USD', 'Travel', 'Approved'),
    ('e0000000-0000-4000-8000-000000000004', v_business, 'a0000000-0000-4000-8000-000000000001', 120, 'USD', 'Software', 'Review')
  on conflict (id) do nothing;

  --------------------------------------------------------------- time + leave ---
  insert into public.time_entries (id, business_id, employee_id, clock_in, clock_out) values
    ('f0000000-0000-4000-8000-000000000001', v_business, 'a0000000-0000-4000-8000-000000000001', now() - interval '3 hours', null),
    ('f0000000-0000-4000-8000-000000000002', v_business, 'a0000000-0000-4000-8000-000000000002', now() - interval '4 hours', null),
    ('f0000000-0000-4000-8000-000000000005', v_business, 'a0000000-0000-4000-8000-000000000005', now() - interval '2 hours', null)
  on conflict (id) do nothing;

  insert into public.leave_requests (id, business_id, employee_id, type, start_date, end_date, status) values
    ('a1000000-0000-4000-8000-000000000001', v_business, 'a0000000-0000-4000-8000-000000000005', 'Annual leave', date '2026-06-18', date '2026-06-20', 'pending'),
    ('a1000000-0000-4000-8000-000000000002', v_business, 'a0000000-0000-4000-8000-000000000004', 'Sick leave', date '2026-06-09', date '2026-06-09', 'pending'),
    ('a1000000-0000-4000-8000-000000000003', v_business, 'a0000000-0000-4000-8000-000000000007', 'Annual leave', date '2026-07-01', date '2026-07-05', 'approved')
  on conflict (id) do nothing;

  ------------------------------------------------------------------ meetings ---
  insert into public.meetings (id, business_id, title, start_time, end_time, location, created_by) values
    ('a2000000-0000-4000-8000-000000000001', v_business, 'Project-X daily standup', date '2026-06-09' + time '10:30', date '2026-06-09' + time '10:45', 'Google Meet', v_ceo),
    ('a2000000-0000-4000-8000-000000000002', v_business, 'Mercury QBR prep', date '2026-06-09' + time '13:00', date '2026-06-09' + time '14:00', 'Sales room', v_ceo),
    ('a2000000-0000-4000-8000-000000000003', v_business, 'Customer success retro', date '2026-06-09' + time '15:30', date '2026-06-09' + time '16:00', 'Zoom', v_ceo)
  on conflict (id) do nothing;

  insert into public.meeting_attendees (id, meeting_id, user_id, response) values
    ('a3000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', v_ceo, 'accepted')
  on conflict (id) do nothing;

  ----------------------------------------------------------------- equipment ---
  insert into public.assets (id, business_id, name, category, condition, value, status) values
    ('a4000000-0000-4000-8000-000000000001', v_business, 'MacBook Pro 14 · EQ-218', 'Laptop', 'Excellent', 2100, 'Assigned'),
    ('a4000000-0000-4000-8000-000000000002', v_business, 'Dell Ultrasharp 27 · EQ-091', 'Monitor', 'Good', 420, 'Assigned'),
    ('a4000000-0000-4000-8000-000000000003', v_business, 'iPhone 15 · EQ-144', 'Phone', 'Good', 870, 'Return needed'),
    ('a4000000-0000-4000-8000-000000000004', v_business, 'Logitech Headset · EQ-029', 'Headset', 'Fair', 95, 'Available'),
    ('a4000000-0000-4000-8000-000000000005', v_business, 'MacBook Air · EQ-233', 'Laptop', 'Excellent', 1500, 'Available')
  on conflict (id) do nothing;

  insert into public.asset_assignments (id, asset_id, employee_id, assigned_at) values
    ('a5000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', now() - interval '2 days'),
    ('a5000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000007', now() - interval '30 days'),
    ('a5000000-0000-4000-8000-000000000003', 'a4000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000006', now() - interval '60 days')
  on conflict (id) do nothing;

  ---------------------------------------------------------- SOP acknowledgements ---
  insert into public.sop_acknowledgements (id, sop_id, user_id, acknowledged_at) values
    ('a6000000-0000-4000-8000-000000000003', '55555555-0000-4000-8000-000000000003', v_ceo, now() - interval '1 day')
  on conflict (id) do nothing;

  ------------------------------------------------------------ announcement reads ---
  insert into public.announcement_reads (id, announcement_id, user_id, read_at) values
    ('a7000000-0000-4000-8000-000000000001', '77777777-0000-4000-8000-000000000001', v_ceo, now())
  on conflict (id) do nothing;

  ------------------------------------------------------------------- activity ---
  insert into public.activity (id, business_id, actor_id, type, summary, created_at) values
    ('a8000000-0000-4000-8000-000000000001', v_business, v_ceo, 'task', 'Task "Send Atlas expansion proposal" marked Done', now() - interval '2 hours'),
    ('a8000000-0000-4000-8000-000000000002', v_business, v_ceo, 'payment', 'Recorded June salary payment for Jon Carter', now() - interval '8 days'),
    ('a8000000-0000-4000-8000-000000000003', v_business, v_ceo, 'deal', 'Deal "Ridgepoint Co." moved to Won', now() - interval '1 day'),
    ('a8000000-0000-4000-8000-000000000004', v_business, v_ceo, 'leave', 'Jordan Miles requested annual leave Jun 18-20', now() - interval '3 hours'),
    ('a8000000-0000-4000-8000-000000000005', v_business, v_ceo, 'invoice', 'Invoice INV-4418 is overdue', now() - interval '5 hours')
  on conflict (id) do nothing;

  raise notice 'Demo data seeded.';
end $$;
