-- Checks the money rules and the tenant isolation. Runs in one transaction and rolls everything back.
-- Local database only: psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/agency_margin.sql
begin;

create or replace function pg_temp.eq(label text, got anyelement, want anyelement) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception '%: got %, want %', label, got, want; end if;
  raise notice 'ok  %', label;
end $$;
create or replace function pg_temp.fails(label text, stmt text) returns void language plpgsql as $$
declare v_failed boolean := false;
begin
  begin execute stmt; exception when others then v_failed := true; end;
  if not v_failed then raise exception '%: should have failed', label; end if;
  raise notice 'ok  %', label;
end $$;
grant execute on all functions in schema pg_temp to public;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.dev'), ('00000000-0000-4000-8000-00000000000b', 'b@test.dev');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';

-- nobody works without a plan, and nobody gives one to themselves
select pg_temp.fails('no plan: cannot create an agency', $q$ insert into agencies (name) values ('Free') $q$);
select pg_temp.fails('cannot give itself a plan', $q$ insert into agency_subscriptions (user_id, stripe_customer_id, status, current_period_end) values ('00000000-0000-4000-8000-00000000000a', 'cus_x', 'active', now() + interval '1 year') $q$);
reset role;
insert into agency_subscriptions (user_id, stripe_customer_id, status, current_period_end) values
  ('00000000-0000-4000-8000-00000000000a', 'cus_test_a', 'trialing', now() + interval '14 days'),
  ('00000000-0000-4000-8000-00000000000b', 'cus_test_b', 'active', now() + interval '30 days');
set local role authenticated;
select pg_temp.fails('cannot extend its own plan', $q$ update agency_subscriptions set current_period_end = now() + interval '9 years' $q$);
select pg_temp.eq('sees only its own plan', (select count(*) from agency_subscriptions), 1::bigint);

insert into agencies (id, name) values ('a0000000-0000-4000-8000-000000000001', 'Agency A');
insert into clients (id, agency_id, name) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Client 1');
insert into team_members (id, agency_id, name, hourly_cost) values
  ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Dana', 40);

create temp table ids as select
  create_retainer('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'SEO', 3100, 20, '2026-01-01') as ret;
insert into projects (id, agency_id, client_id, name, billing_type, fixed_fee, start_date, end_date) values
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Site', 'fixed', 1000, '2026-01-22', '2026-02-10');
insert into projects (id, agency_id, client_id, name, billing_type, hourly_rate, start_date) values
  ('e0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Consulting', 'hourly', 150, '2026-01-01');

create or replace function pg_temp.f(p uuid, a date, b date, out revenue numeric, out labor numeric, out direct numeric, out hours numeric)
language sql as $$
  select x.revenue, x.labor_cost, x.direct_cost, x.hours
  from public.project_financials('a0000000-0000-4000-8000-000000000001', a, b) x where x.project_id = p $$;

-- retainer: a full month earns exactly the fee, part of a month earns its share of days
select pg_temp.eq('retainer full January', (pg_temp.f(ret, '2026-01-01', '2026-01-31')).revenue, 3100.00) from ids;
select pg_temp.eq('retainer full February (28 days)', (pg_temp.f(ret, '2026-02-01', '2026-02-28')).revenue, 3100.00) from ids;
select pg_temp.eq('retainer 10 of 31 days', (pg_temp.f(ret, '2026-01-01', '2026-01-10')).revenue, 1000.00) from ids;
select pg_temp.eq('retainer before it starts', (pg_temp.f(ret, '2025-12-01', '2025-12-31')).revenue, 0.00) from ids;
select pg_temp.eq('retainer whole year', (pg_temp.f(ret, '2026-01-01', '2026-12-31')).revenue, 37200.00) from ids;

-- a raise from March doesn't rewrite January
insert into retainer_terms (agency_id, project_id, effective_from, monthly_fee, included_hours)
  select 'a0000000-0000-4000-8000-000000000001', ret, '2026-03-01', 6200, 30 from ids;
select pg_temp.eq('fee change: January kept', (pg_temp.f(ret, '2026-01-01', '2026-01-31')).revenue, 3100.00) from ids;
select pg_temp.eq('fee change: March raised', (pg_temp.f(ret, '2026-03-01', '2026-03-31')).revenue, 6200.00) from ids;
select pg_temp.eq('fee change: Feb + Mar', (pg_temp.f(ret, '2026-02-01', '2026-03-31')).revenue, 9300.00) from ids;
update projects set end_date = '2026-03-10' where id = (select ret from ids);
select pg_temp.eq('retainer stops on its last day', (pg_temp.f(ret, '2026-03-01', '2026-04-30')).revenue, 2000.00) from ids;
update projects set start_date = '2025-12-01' where id = (select ret from ids);
select pg_temp.eq('start moved back uses the first terms', (pg_temp.f(ret, '2025-12-01', '2025-12-31')).revenue, 3100.00) from ids;

-- fixed fee: 1000 over 20 days, 10 in January and 10 in February
select pg_temp.eq('fixed: January share', (pg_temp.f('e0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31')).revenue, 500.00);
select pg_temp.eq('fixed: whole life = fee', (pg_temp.f('e0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-12-31')).revenue, 1000.00);
insert into revenue_entries (agency_id, project_id, received_on, amount, description) values
  ('a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', '2026-01-31', 250, 'Extra page');
select pg_temp.eq('extra revenue on its day', (pg_temp.f('e0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31')).revenue, 750.00);

-- hourly: only billable hours earn; every hour costs
insert into time_entries (agency_id, project_id, member_id, worked_on, hours, billable, cost_rate, bill_rate) values
  ('a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', '2026-01-05', 10, true, 1, 9999),
  ('a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', '2026-01-31', 2.5, false, 1, 9999),
  ('a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', '2026-01-25', 4, true, 0, 0);
select pg_temp.eq('hourly: revenue uses the project rate, not the one sent', (pg_temp.f('e0000000-0000-4000-8000-000000000002', '2026-01-01', '2026-01-31')).revenue, 1500.00);
select pg_temp.eq('hourly: labor uses the teammate rate', (pg_temp.f('e0000000-0000-4000-8000-000000000002', '2026-01-01', '2026-01-31')).labor, 500.00);
select pg_temp.eq('fixed: hours add no revenue', (pg_temp.f('e0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31')).revenue, 750.00);

-- a later raise or rate change doesn't rewrite the past
update team_members set hourly_cost = 80;
update projects set hourly_rate = 300 where billing_type = 'hourly';
update time_entries set note = 'edited' where hours = 10;
select pg_temp.eq('raise keeps past labor', (pg_temp.f('e0000000-0000-4000-8000-000000000002', '2026-01-01', '2026-01-31')).labor, 500.00);
select pg_temp.eq('rate change keeps past revenue', (pg_temp.f('e0000000-0000-4000-8000-000000000002', '2026-01-01', '2026-01-31')).revenue, 1500.00);

-- costs: project, client and overhead, once and monthly
insert into costs (agency_id, project_id, client_id, description, category, amount, recurrence, incurred_on, ends_on) values
  ('a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', null, 'Copywriter', 'contractor', 200, 'once', '2026-01-31', null),
  ('a0000000-0000-4000-8000-000000000001', null, 'c0000000-0000-4000-8000-000000000001', 'Ahrefs', 'software', 310, 'monthly', '2026-01-22', '2026-02-28'),
  ('a0000000-0000-4000-8000-000000000001', null, null, 'Rent', 'office', 900, 'monthly', '2026-01-01', null);
select pg_temp.eq('project cost', (pg_temp.f('e0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31')).direct, 200.00);
select pg_temp.eq('client cost: 10 days of 310', (select amount from shared_costs('a0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31') where client_id is not null), 100.00);
select pg_temp.eq('client cost ends', (select sum(amount) from shared_costs('a0000000-0000-4000-8000-000000000001', '2026-02-01', '2026-03-31') where client_id is not null), 310.00);
select pg_temp.eq('overhead', (agency_financials('a0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31')->>'overhead')::numeric, 900.00);

-- the monthly series: 3100 retainer + 750 fixed + 1500 hourly; 160 + 500 labor + 200 project + 100 client
select pg_temp.eq('months: January', (agency_months('a0000000-0000-4000-8000-000000000001', '2026-02-10', 2)->0),
  '{"month": "2026-01", "revenue": 5350.00, "delivery_cost": 960.00, "overhead": 900.00}'::jsonb);
select pg_temp.eq('months: count', jsonb_array_length(agency_months('a0000000-0000-4000-8000-000000000001', '2026-02-10', 12)), 12);

-- constraints
select pg_temp.fails('fixed project needs an end date', $q$ insert into projects (agency_id, client_id, name, billing_type, fixed_fee, start_date) values ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'x', 'fixed', 1, '2026-01-01') $q$);
select pg_temp.fails('teammate with hours cannot be deleted', $q$ delete from team_members $q$);
select pg_temp.fails('zero hours', $q$ update time_entries set hours = 0 $q$);
select pg_temp.fails('second agency for one owner', $q$ insert into agencies (name) values ('Other') $q$);

-- the plan ends: read and delete still work, create and change don't
reset role;
update agency_subscriptions set status = 'canceled' where stripe_customer_id = 'cus_test_a';
set local role authenticated;
select pg_temp.eq('ended plan: data still readable', (select count(*) from clients), 1::bigint);
select pg_temp.fails('ended plan: cannot create', $q$ insert into clients (agency_id, name) values ('a0000000-0000-4000-8000-000000000001', 'x') $q$);
select pg_temp.fails('ended plan: cannot create a retainer', $q$ select create_retainer('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'x', 1, 1, '2026-01-01') $q$);
create temp table changed as select 0 as n;
with u as (update clients set name = 'Changed' returning 1) insert into changed select count(*) from u;
select pg_temp.eq('ended plan: nothing changes', (select sum(n) from changed), 0::bigint);
reset role;
update agency_subscriptions set status = 'active', current_period_end = now() - interval '4 days' where stripe_customer_id = 'cus_test_a';
set local role authenticated;
select pg_temp.eq('expired period without news: closed', has_plan(), false);
reset role;
update agency_subscriptions set status = 'past_due', current_period_end = now() - interval '1 day' where stripe_customer_id = 'cus_test_a';
set local role authenticated;
select pg_temp.eq('payment being retried: open', has_plan(), true);

-- isolation: agency B sees nothing of A and can't write into it
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}';
insert into agencies (id, name) values ('b0000000-0000-4000-8000-000000000001', 'Agency B');
select pg_temp.eq('B sees no clients', (select count(*) from clients), 0::bigint);
select pg_temp.eq('B sees no time', (select count(*) from time_entries), 0::bigint);
select pg_temp.eq('B sees only its agency', (select count(*) from agencies), 1::bigint);
select pg_temp.eq('B gets empty numbers for A', agency_financials('a0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31'), '{"projects": [], "client_costs": [], "overhead": 0}'::jsonb);
select pg_temp.fails('B cannot insert into A', $q$ insert into clients (agency_id, name) values ('a0000000-0000-4000-8000-000000000001', 'x') $q$);
select pg_temp.fails('B cannot attach a project to a client of A', $q$ insert into projects (agency_id, client_id, name, billing_type, hourly_rate, start_date) values ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'x', 'hourly', 1, '2026-01-01') $q$);
select pg_temp.fails('B cannot give its agency away', $q$ update agencies set owner_id = '00000000-0000-4000-8000-00000000000a' $q$);
set local role anon;
select pg_temp.fails('anon cannot read', $q$ select * from clients $q$);
select pg_temp.fails('anon cannot call the numbers', $q$ select agency_financials('a0000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-31') $q$);

-- deleting the account deletes the agency and all its data, even with hours logged
reset role;
delete from auth.users where email in ('a@test.dev', 'b@test.dev');
select pg_temp.eq('account deletion cascades', (select count(*) from time_entries where agency_id in ('a0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001')) + (select count(*) from agencies where id in ('a0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001')), 0::bigint);
rollback;
