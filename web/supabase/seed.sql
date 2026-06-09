-- =============================================================================
-- Helm — one-time bootstrap seed
--
-- Run AFTER schema.sql, and AFTER you've created the CEO account in
-- Supabase Auth (Authentication → Users → Add user, email + password).
--
-- This wires that auth user up as the CEO of a business and drops in a little
-- demo data so the live screens aren't empty once their reads are connected.
-- Change `ceo_email` below to the email you used for the CEO account.
-- Safe to re-run.
-- =============================================================================

do $$
declare
  ceo_email  text := 'creative@remotelyavailable.com'; -- <-- your CEO email
  v_business uuid := '0a0a0a0a-0000-4000-8000-0000000000b1';
  v_ceo      uuid;
begin
  select id into v_ceo from auth.users where email = ceo_email;
  if v_ceo is null then
    raise notice 'No auth user found for %. Create the CEO in Supabase Auth first, then re-run this seed.', ceo_email;
    return;
  end if;

  -- Business + CEO wiring -----------------------------------------------------
  insert into public.businesses (id, name, email_domain, owner_id)
  values (v_business, 'Remotely Available', 'remotelyavailable.com', v_ceo)
  on conflict (id) do update set owner_id = excluded.owner_id;

  insert into public.profiles (id, full_name, role, business_id, status)
  values (v_ceo, 'Ali Amin', 'CEO', v_business, 'active')
  on conflict (id) do update
    set role = 'CEO', business_id = v_business, status = 'active';

  -- Demo clients --------------------------------------------------------------
  insert into public.clients (id, business_id, name) values
    ('11111111-0000-4000-8000-000000000001', v_business, 'Atlas Retail'),
    ('11111111-0000-4000-8000-000000000002', v_business, 'Mercury Systems'),
    ('11111111-0000-4000-8000-000000000003', v_business, 'Northstar Labs'),
    ('11111111-0000-4000-8000-000000000004', v_business, 'Cedar Health')
  on conflict (id) do nothing;

  -- Demo project --------------------------------------------------------------
  insert into public.projects (id, business_id, name, status) values
    ('22222222-0000-4000-8000-000000000001', v_business, 'Project-X', 'active')
  on conflict (id) do nothing;

  -- Demo deals ----------------------------------------------------------------
  insert into public.deals (id, business_id, client_id, owner_user, stage, value) values
    ('33333333-0000-4000-8000-000000000001', v_business, '11111111-0000-4000-8000-000000000001', v_ceo, 'Lead', 58000),
    ('33333333-0000-4000-8000-000000000002', v_business, '11111111-0000-4000-8000-000000000002', v_ceo, 'Qualified', 34000),
    ('33333333-0000-4000-8000-000000000003', v_business, '11111111-0000-4000-8000-000000000003', v_ceo, 'Proposal', 76000),
    ('33333333-0000-4000-8000-000000000004', v_business, '11111111-0000-4000-8000-000000000004', v_ceo, 'Negotiation', 91000)
  on conflict (id) do nothing;

  -- Demo tasks (assigned to the CEO for now) ----------------------------------
  insert into public.tasks (id, business_id, project_id, title, assigned_to, status) values
    ('44444444-0000-4000-8000-000000000001', v_business, '22222222-0000-4000-8000-000000000001', 'Create onboarding template for new hires', v_ceo, 'Backlog'),
    ('44444444-0000-4000-8000-000000000002', v_business, '22222222-0000-4000-8000-000000000001', 'Follow up Northstar invoice #4418', v_ceo, 'To Do'),
    ('44444444-0000-4000-8000-000000000003', v_business, '22222222-0000-4000-8000-000000000001', 'Q3 renewal dashboard', v_ceo, 'In Progress'),
    ('44444444-0000-4000-8000-000000000004', v_business, '22222222-0000-4000-8000-000000000001', 'Send Atlas expansion proposal', v_ceo, 'Done')
  on conflict (id) do nothing;

  -- Demo SOPs -----------------------------------------------------------------
  insert into public.sops (id, business_id, title, assign_to_role, created_by) values
    ('55555555-0000-4000-8000-000000000001', v_business, 'Client Communication Standard', 'Member', v_ceo),
    ('55555555-0000-4000-8000-000000000002', v_business, 'Expense Submission Policy', 'Member', v_ceo),
    ('55555555-0000-4000-8000-000000000003', v_business, 'Equipment Care and Return', 'Member', v_ceo)
  on conflict (id) do nothing;

  -- Demo assets ---------------------------------------------------------------
  insert into public.assets (id, business_id, name, category, condition, value, status) values
    ('66666666-0000-4000-8000-000000000001', v_business, 'MacBook Pro 14 · EQ-218', 'Laptop', 'Excellent', 2100, 'Available'),
    ('66666666-0000-4000-8000-000000000002', v_business, 'Dell Ultrasharp 27 · EQ-091', 'Monitor', 'Good', 420, 'Available'),
    ('66666666-0000-4000-8000-000000000003', v_business, 'Logitech Headset · EQ-029', 'Headset', 'Fair', 95, 'Available')
  on conflict (id) do nothing;

  -- Demo announcements --------------------------------------------------------
  insert into public.announcements (id, business_id, title, body, created_by) values
    ('77777777-0000-4000-8000-000000000001', v_business, 'Quarterly planning starts Friday', 'Update roadmap notes before Thursday 5 PM.', v_ceo),
    ('77777777-0000-4000-8000-000000000002', v_business, 'Equipment audit next week', 'Confirm laptop, monitor, and headset assignments.', v_ceo)
  on conflict (id) do nothing;

  -- Demo channels -------------------------------------------------------------
  insert into public.channels (id, business_id, name, type, visibility, created_by) values
    ('88888888-0000-4000-8000-000000000001', v_business, 'general', 'company', 'public', v_ceo),
    ('88888888-0000-4000-8000-000000000002', v_business, 'project-x', 'project', 'public', v_ceo),
    ('88888888-0000-4000-8000-000000000003', v_business, 'customer-success', 'team', 'public', v_ceo),
    ('88888888-0000-4000-8000-000000000004', v_business, 'sales-pipeline', 'team', 'public', v_ceo),
    ('88888888-0000-4000-8000-000000000005', v_business, 'onboarding', 'company', 'public', v_ceo),
    ('88888888-0000-4000-8000-000000000006', v_business, 'ceo-private', 'company', 'private', v_ceo)
  on conflict (id) do nothing;

  raise notice 'Helm seed complete. CEO % is now wired to business %.', ceo_email, v_business;
end $$;
