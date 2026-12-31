-- Paid plan: one subscription per account, mirrored from Stripe by the server.
-- ADDITIVE: a new table, a function and extra (restrictive) policies on the agency tables. No data changes.
--
-- The rule lives in the database, not only on the screen: without a trial or a paid plan nothing can be created or
-- changed. Reading and deleting stay open, so someone who cancels can still export or erase their data.

create table public.agency_subscriptions (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id      text not null unique,
  -- null until the first checkout is completed
  stripe_subscription_id  text unique,
  status                  text,
  trial_end               timestamptz,
  current_period_end      timestamptz,
  -- set when the plan was canceled but is still running until this moment
  cancel_at               timestamptz,
  updated_at              timestamptz not null default now()
);

alter table public.agency_subscriptions enable row level security;
revoke all on public.agency_subscriptions from anon, authenticated;
-- the account only reads its own line: writing belongs to the server, after asking Stripe
grant select on public.agency_subscriptions to authenticated;
grant select, insert, update, delete on public.agency_subscriptions to service_role;
create policy "agency_subscriptions_own" on public.agency_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

-- Trial, paid, or a failed payment Stripe is still retrying. The 3 days cover a late notice of a renewal.
-- Same rule as hasAccess() in frontend/src/lib/billing.ts.
create or replace function public.has_plan()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.agency_subscriptions s
    where s.user_id = (select auth.uid())
      and s.status in ('trialing', 'active', 'past_due')
      and s.current_period_end + interval '3 days' > now()
  );
$$;
revoke all on function public.has_plan() from public, anon;
grant execute on function public.has_plan() to authenticated, service_role;

create policy "agencies_plan_insert" on public.agencies as restrictive for insert to authenticated
  with check ((select public.has_plan()));
do $$
declare t text;
begin
  foreach t in array array['clients', 'team_members', 'projects', 'retainer_terms', 'time_entries', 'revenue_entries', 'costs'] loop
    execute format('create policy %I on public.%I as restrictive for insert to authenticated with check ((select public.has_plan()))', t || '_plan_insert', t);
    execute format('create policy %I on public.%I as restrictive for update to authenticated using ((select public.has_plan())) with check ((select public.has_plan()))', t || '_plan_update', t);
  end loop;
end;
$$;
