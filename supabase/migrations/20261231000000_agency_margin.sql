-- Agency Margin Monitor: agencies, clients, projects, retainers, team, time, revenue and costs.
-- ADDITIVE migration: it creates new tables and functions and changes nothing that already exists
-- (auth.users, profiles and the tables of earlier products are untouched).
--
-- Access model: the browser talks to these tables with the user's own session. RLS limits every row to the
-- agency that user owns. Composite foreign keys (id, agency_id) make it impossible to point a row at another
-- agency's client, project or teammate, even with a hand-written request.
--
-- How money is counted (one rule, day by day, so that partial months never look better than they are):
--   * retainer:  monthly fee / days in that month, for each active day. Fee changes only apply from their date.
--   * fixed fee: fee / days between start and end date, for each day of the project.
--   * hourly:    billable hours x the bill rate stored on the time entry.
--   * extras:    revenue_entries, on their date.
--   * labor:     hours x the cost rate stored on the time entry (a later raise doesn't rewrite the past).
--   * costs:     one-off on their date; monthly ones amount / days in that month, for each active day.

create table public.agencies (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  name           text not null check (char_length(btrim(name)) between 1 and 120),
  currency       text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  -- percentages: at or above target is healthy; below the alert threshold raises an alert
  target_margin  numeric(5, 2) not null default 50 check (target_margin between 1 and 95),
  alert_margin   numeric(5, 2) not null default 30 check (alert_margin between 0 and 95),
  weekly_email   boolean not null default true,
  created_at     timestamptz not null default now(),
  check (alert_margin <= target_margin)
);

create table public.clients (
  id             uuid primary key default gen_random_uuid(),
  agency_id      uuid not null references public.agencies (id) on delete cascade,
  name           text not null check (char_length(btrim(name)) between 1 and 120),
  contact_name   text check (char_length(contact_name) <= 120),
  contact_email  text check (char_length(contact_email) <= 254),
  notes          text check (char_length(notes) <= 2000),
  archived       boolean not null default false,
  created_at     timestamptz not null default now(),
  unique (id, agency_id)
);

create table public.team_members (
  id           uuid primary key default gen_random_uuid(),
  agency_id    uuid not null references public.agencies (id) on delete cascade,
  name         text not null check (char_length(btrim(name)) between 1 and 120),
  role         text check (char_length(role) <= 120),
  -- what one hour of this person costs the agency (salary, taxes and benefits), not what the client pays
  hourly_cost  numeric(10, 2) not null check (hourly_cost >= 0),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  unique (id, agency_id)
);

create table public.projects (
  id            uuid primary key default gen_random_uuid(),
  agency_id     uuid not null references public.agencies (id) on delete cascade,
  client_id     uuid not null,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  billing_type  text not null check (billing_type in ('retainer', 'fixed', 'hourly')),
  fixed_fee     numeric(12, 2) check (fixed_fee >= 0),
  hourly_rate   numeric(10, 2) check (hourly_rate >= 0),
  budget_hours  numeric(10, 2) check (budget_hours > 0),
  start_date    date not null,
  end_date      date,
  -- retainers: when the contract comes up for renewal (a reminder; it doesn't stop revenue)
  renewal_date  date,
  status        text not null default 'active' check (status in ('active', 'completed')),
  created_at    timestamptz not null default now(),
  unique (id, agency_id),
  foreign key (client_id, agency_id) references public.clients (id, agency_id) on delete cascade,
  check (end_date is null or end_date >= start_date),
  check (billing_type <> 'fixed' or (fixed_fee is not null and end_date is not null)),
  check (billing_type <> 'hourly' or hourly_rate is not null),
  -- an ended retainer needs its last day, or it would keep earning revenue
  check (billing_type <> 'retainer' or status = 'active' or end_date is not null)
);

-- The fee history of each retainer: the terms in force on a day are the latest ones at or before it.
create table public.retainer_terms (
  id              uuid primary key default gen_random_uuid(),
  agency_id       uuid not null references public.agencies (id) on delete cascade,
  project_id      uuid not null,
  effective_from  date not null,
  monthly_fee     numeric(12, 2) not null check (monthly_fee >= 0),
  included_hours  numeric(10, 2) check (included_hours > 0),
  created_at      timestamptz not null default now(),
  unique (project_id, effective_from),
  foreign key (project_id, agency_id) references public.projects (id, agency_id) on delete cascade
);

create table public.time_entries (
  id          uuid primary key default gen_random_uuid(),
  agency_id   uuid not null references public.agencies (id) on delete cascade,
  project_id  uuid not null,
  member_id   uuid not null,
  worked_on   date not null,
  hours       numeric(7, 2) not null check (hours > 0 and hours <= 1000),
  billable    boolean not null default true,
  note        text check (char_length(note) <= 500),
  -- filled in by the trigger below, from the rates in force when the entry is saved
  cost_rate   numeric(10, 2) not null check (cost_rate >= 0),
  bill_rate   numeric(10, 2) not null default 0 check (bill_rate >= 0),
  created_at  timestamptz not null default now(),
  foreign key (project_id, agency_id) references public.projects (id, agency_id) on delete cascade,
  -- no cascade: removing a teammate must not erase what their work cost
  foreign key (member_id, agency_id) references public.team_members (id, agency_id)
);

create table public.revenue_entries (
  id           uuid primary key default gen_random_uuid(),
  agency_id    uuid not null references public.agencies (id) on delete cascade,
  project_id   uuid not null,
  received_on  date not null,
  amount       numeric(12, 2) not null check (amount <> 0),
  description  text not null check (char_length(btrim(description)) between 1 and 200),
  created_at   timestamptz not null default now(),
  foreign key (project_id, agency_id) references public.projects (id, agency_id) on delete cascade
);

create table public.costs (
  id           uuid primary key default gen_random_uuid(),
  agency_id    uuid not null references public.agencies (id) on delete cascade,
  -- project: a direct cost of that project; client only: shared by that client's projects; neither: overhead
  client_id    uuid,
  project_id   uuid,
  description  text not null check (char_length(btrim(description)) between 1 and 200),
  category     text not null check (category in ('contractor', 'software', 'advertising', 'travel', 'office', 'other')),
  amount       numeric(12, 2) not null check (amount > 0),
  recurrence   text not null default 'once' check (recurrence in ('once', 'monthly')),
  incurred_on  date not null,
  ends_on      date,
  created_at   timestamptz not null default now(),
  foreign key (client_id, agency_id) references public.clients (id, agency_id) on delete cascade,
  foreign key (project_id, agency_id) references public.projects (id, agency_id) on delete cascade,
  check (project_id is null or client_id is null),
  check (ends_on is null or (recurrence = 'monthly' and ends_on >= incurred_on))
);

create index clients_agency_idx on public.clients (agency_id);
create index team_members_agency_idx on public.team_members (agency_id);
create index projects_agency_idx on public.projects (agency_id);
create index projects_client_idx on public.projects (client_id, agency_id);
create index retainer_terms_agency_idx on public.retainer_terms (agency_id);
create index time_entries_agency_day_idx on public.time_entries (agency_id, worked_on desc);
create index time_entries_project_idx on public.time_entries (project_id, agency_id);
create index time_entries_member_idx on public.time_entries (member_id, agency_id);
create index revenue_entries_agency_day_idx on public.revenue_entries (agency_id, received_on);
create index revenue_entries_project_idx on public.revenue_entries (project_id, agency_id);
create index costs_agency_day_idx on public.costs (agency_id, incurred_on);
create index costs_project_idx on public.costs (project_id, agency_id) where project_id is not null;
create index costs_client_idx on public.costs (client_id, agency_id) where client_id is not null;

-- ---------------------------------------------------------------- rates stored on each time entry

create or replace function public.time_entry_rates()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.member_id <> old.member_id then
    select m.hourly_cost into new.cost_rate
    from public.team_members m where m.id = new.member_id and m.agency_id = new.agency_id;
  end if;
  if tg_op = 'INSERT' or new.project_id <> old.project_id then
    select case when p.billing_type = 'hourly' then p.hourly_rate else 0 end into new.bill_rate
    from public.projects p where p.id = new.project_id and p.agency_id = new.agency_id;
  end if;
  return new;
end;
$$;

create trigger time_entries_rates
  before insert or update on public.time_entries
  for each row execute function public.time_entry_rates();

-- ---------------------------------------------------------------- RLS

alter table public.agencies enable row level security;
create policy "agencies_own" on public.agencies for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['clients', 'team_members', 'projects', 'retainer_terms', 'time_entries', 'revenue_entries', 'costs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (agency_id in (select a.id from public.agencies a where a.owner_id = (select auth.uid())))
         with check (agency_id in (select a.id from public.agencies a where a.owner_id = (select auth.uid())))',
      t || '_own_agency', t);
  end loop;
  foreach t in array array['agencies', 'clients', 'team_members', 'projects', 'retainer_terms', 'time_entries', 'revenue_entries', 'costs'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------- creating a retainer (project + first terms, together)

create or replace function public.create_retainer(
  p_agency uuid, p_client uuid, p_name text, p_monthly_fee numeric, p_included_hours numeric,
  p_start date, p_end date default null, p_renewal date default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare v_id uuid;
begin
  insert into public.projects (agency_id, client_id, name, billing_type, start_date, end_date, renewal_date)
  values (p_agency, p_client, p_name, 'retainer', p_start, p_end, p_renewal)
  returning id into v_id;
  insert into public.retainer_terms (agency_id, project_id, effective_from, monthly_fee, included_hours)
  values (p_agency, v_id, p_start, p_monthly_fee, p_included_hours);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------- the numbers

-- One row per project of the agency, for the days from p_from to p_to (both included).
create or replace function public.project_financials(p_agency uuid, p_from date, p_to date)
returns table (project_id uuid, revenue numeric, labor_cost numeric, direct_cost numeric, hours numeric)
language sql
stable
set search_path = ''
as $$
  with days as (
    select d::date as day, extract(day from date_trunc('month', d) + interval '1 month - 1 day')::int as month_days
    from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
  ),
  contract as (
    select p.id,
      sum(case p.billing_type
        when 'retainer' then coalesce(
          (select t.monthly_fee from public.retainer_terms t
            where t.project_id = p.id and t.effective_from <= d.day order by t.effective_from desc limit 1),
          -- the start date was moved back before the first terms: the first terms apply
          (select t.monthly_fee from public.retainer_terms t where t.project_id = p.id order by t.effective_from limit 1),
          0) / d.month_days
        else p.fixed_fee / (p.end_date - p.start_date + 1)
      end) as amount
    from public.projects p
    join days d on d.day >= p.start_date and (p.end_date is null or d.day <= p.end_date)
    where p.agency_id = p_agency and p.billing_type in ('retainer', 'fixed')
    group by p.id
  ),
  work as (
    select t.project_id as id, sum(t.hours) as hours, sum(t.hours * t.cost_rate) as labor,
      sum(case when t.billable then t.hours * t.bill_rate else 0 end) as billed
    from public.time_entries t
    where t.agency_id = p_agency and t.worked_on between p_from and p_to
    group by 1
  ),
  extras as (
    select r.project_id as id, sum(r.amount) as amount
    from public.revenue_entries r
    where r.agency_id = p_agency and r.received_on between p_from and p_to
    group by 1
  ),
  spend as (
    select c.project_id as id, sum(case when c.recurrence = 'once' then c.amount else c.amount / d.month_days end) as amount
    from public.costs c
    join days d on (c.recurrence = 'once' and d.day = c.incurred_on)
      or (c.recurrence = 'monthly' and d.day >= c.incurred_on and (c.ends_on is null or d.day <= c.ends_on))
    where c.agency_id = p_agency and c.project_id is not null
    group by 1
  )
  select p.id,
    round(coalesce(contract.amount, 0) + coalesce(work.billed, 0) + coalesce(extras.amount, 0), 2),
    round(coalesce(work.labor, 0), 2),
    round(coalesce(spend.amount, 0), 2),
    coalesce(work.hours, 0)
  from public.projects p
  left join contract on contract.id = p.id
  left join work on work.id = p.id
  left join extras on extras.id = p.id
  left join spend on spend.id = p.id
  where p.agency_id = p_agency;
$$;

-- Costs that belong to no single project: client_id set = that client's shared costs; null = agency overhead.
create or replace function public.shared_costs(p_agency uuid, p_from date, p_to date)
returns table (client_id uuid, amount numeric)
language sql
stable
set search_path = ''
as $$
  select c.client_id, round(sum(case when c.recurrence = 'once' then c.amount
      else c.amount / extract(day from date_trunc('month', d) + interval '1 month - 1 day')::int end), 2)
  from public.costs c
  join generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
    on (c.recurrence = 'once' and d::date = c.incurred_on)
    or (c.recurrence = 'monthly' and d::date >= c.incurred_on and (c.ends_on is null or d::date <= c.ends_on))
  where c.agency_id = p_agency and c.project_id is null
  group by c.client_id;
$$;

-- Everything the app needs for a period, as one JSON value (so the API's row limit never cuts a total short).
create or replace function public.agency_financials(p_agency uuid, p_from date, p_to date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'projects', coalesce((select jsonb_agg(to_jsonb(f)) from public.project_financials(p_agency, p_from, p_to) f), '[]'::jsonb),
    'client_costs', coalesce((select jsonb_agg(to_jsonb(s)) from public.shared_costs(p_agency, p_from, p_to) s where s.client_id is not null), '[]'::jsonb),
    'overhead', coalesce((select s.amount from public.shared_costs(p_agency, p_from, p_to) s where s.client_id is null), 0)
  );
$$;

-- Totals month by month, up to p_to (the current month only counts the days so far). At most 24 months.
create or replace function public.agency_months(p_agency uuid, p_to date, p_months int)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'month', to_char(m.first_day, 'YYYY-MM'),
      'revenue', f.revenue, 'delivery_cost', f.cost + s.client_cost, 'overhead', s.overhead) order by m.first_day), '[]'::jsonb)
  from (
    select g::date as first_day, least((g + interval '1 month - 1 day')::date, p_to) as last_day
    from generate_series(date_trunc('month', p_to::timestamp) - make_interval(months => least(greatest(p_months, 1), 24) - 1),
      date_trunc('month', p_to::timestamp), interval '1 month') g
  ) m
  cross join lateral (
    select coalesce(sum(x.revenue), 0) as revenue, coalesce(sum(x.labor_cost + x.direct_cost), 0) as cost
    from public.project_financials(p_agency, m.first_day, m.last_day) x
  ) f
  cross join lateral (
    select coalesce(sum(y.amount) filter (where y.client_id is not null), 0) as client_cost,
      coalesce(sum(y.amount) filter (where y.client_id is null), 0) as overhead
    from public.shared_costs(p_agency, m.first_day, m.last_day) y
  ) s;
$$;

-- All functions run with the caller's own permissions (no security definer), so RLS applies inside them.
revoke all on function public.create_retainer(uuid, uuid, text, numeric, numeric, date, date, date) from public, anon;
revoke all on function public.project_financials(uuid, date, date) from public, anon;
revoke all on function public.shared_costs(uuid, date, date) from public, anon;
revoke all on function public.agency_financials(uuid, date, date) from public, anon;
revoke all on function public.agency_months(uuid, date, int) from public, anon;
revoke all on function public.time_entry_rates() from public, anon, authenticated;
grant execute on function public.create_retainer(uuid, uuid, text, numeric, numeric, date, date, date) to authenticated, service_role;
grant execute on function public.project_financials(uuid, date, date) to authenticated, service_role;
grant execute on function public.shared_costs(uuid, date, date) to authenticated, service_role;
grant execute on function public.agency_financials(uuid, date, date) to authenticated, service_role;
grant execute on function public.agency_months(uuid, date, int) to authenticated, service_role;
