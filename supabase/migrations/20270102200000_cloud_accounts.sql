-- Pearcrow Cloud with a free plan: the plan, the email and the quota move from each app to an account with one or more
-- apps. A project can start with no email; an account nobody claimed is deleted after 7 days.
-- ADDITIVE: the code already in production keeps working between this migration and the deploy. Apply it first.

create table public.cloud_accounts (
  id                     uuid primary key default gen_random_uuid(),
  -- null until someone types one; alerts only go out after email_verified_at
  email                  text check (char_length(email) <= 254),
  email_verified_at      timestamptz,
  email_asked_at         timestamptz,
  -- how many confirmation emails went out: only the newest one works
  email_asks             integer not null default 0,
  plan                   text not null default 'free' check (plan in ('free', 'pro')),
  stripe_customer_id     text,
  stripe_subscription_id text unique,
  stripe_status          text,
  stripe_session_id      text,
  stripe_event_at        timestamptz,
  cancel_at              timestamptz,
  -- back on the free plan since: the longer history stays for 30 days more
  pro_ended_at           timestamptz,
  webhook_url            text check (char_length(webhook_url) <= 500),
  -- the free plan emails the first problem right away, then once a day
  first_alert_at         timestamptz,
  month                  date not null default date_trunc('month', now())::date,
  month_events           integer not null default 0,
  created_at             timestamptz not null default now()
);
create index cloud_accounts_email_idx on public.cloud_accounts (lower(email));
alter table public.cloud_accounts enable row level security;
revoke all on public.cloud_accounts from anon, authenticated;
grant select, insert, update, delete on public.cloud_accounts to service_role;

-- each app there is today gets its own account, with the same id: no subscription changes
insert into public.cloud_accounts (id, email, email_verified_at, plan, stripe_customer_id, stripe_subscription_id, stripe_status, stripe_session_id, stripe_event_at, cancel_at, month, month_events, created_at)
select id, email, case when status <> 'pending' then created_at end, case when status = 'active' then 'pro' else 'free' end,
       stripe_customer_id, stripe_subscription_id, stripe_status, stripe_session_id, stripe_event_at, cancel_at, month, month_events, created_at
from public.cloud_apps;

alter table public.cloud_apps add column account_id uuid references public.cloud_accounts (id) on delete cascade;
update public.cloud_apps set account_id = id;
alter table public.cloud_apps alter column account_id set not null;
alter table public.cloud_apps alter column email drop not null;
alter table public.cloud_apps drop constraint cloud_apps_status_check;
-- paused: over the number of projects of the free plan, after a subscription ends
alter table public.cloud_apps add constraint cloud_apps_status_check check (status in ('pending', 'active', 'paused', 'ended'));
create index cloud_apps_account_idx on public.cloud_apps (account_id);

-- For the code from before this migration: an app bought in the minutes before the deploy still gets an account.
create function public.cloud_apps_legacy()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.account_id is null then
      insert into public.cloud_accounts (id, email) values (new.id, new.email);
      new.account_id := new.id;
    end if;
  elsif new.status = 'active' and new.stripe_subscription_id is not null and new.stripe_subscription_id is distinct from old.stripe_subscription_id then
    update public.cloud_accounts set plan = 'pro', email = new.email, email_verified_at = coalesce(email_verified_at, now()),
      stripe_customer_id = new.stripe_customer_id, stripe_subscription_id = new.stripe_subscription_id
    where id = new.account_id and stripe_subscription_id is null;
  end if;
  return new;
end;
$$;
create trigger cloud_apps_legacy before insert or update of stripe_subscription_id on public.cloud_apps
  for each row execute function public.cloud_apps_legacy();

alter table public.cloud_issues
  add column last_action text not null default '' check (char_length(last_action) <= 120),
  add column stack       text not null default '' check (char_length(stack) <= 800),
  add column error_code  text not null default '' check (char_length(error_code) <= 40),
  -- the "Test it now" button: never in an alert
  add column is_test     boolean not null default false;

-- A new project. Null when the account is already at its limit (the lock keeps two clicks from passing together).
create function public.cloud_add_project(p_account uuid, p_key text, p_url text, p_host text, p_locale text, p_free_projects integer)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_account uuid := p_account;
  v_plan text := 'free';
  v_app uuid;
begin
  if v_account is null then
    insert into public.cloud_accounts default values returning id into v_account;
  else
    select plan into v_plan from public.cloud_accounts where id = v_account for update;
    if not found then return null; end if;
    if v_plan = 'free' and (select count(*) from public.cloud_apps where account_id = v_account and status in ('active', 'paused')) >= p_free_projects then return null; end if;
  end if;
  insert into public.cloud_apps (account_id, key, app_url, app_host, locale, status) values (v_account, p_key, p_url, p_host, p_locale, 'active') returning id into v_app;
  return v_app;
end;
$$;

-- Which projects run on the current plan: all on pro, the oldest on free.
create function public.cloud_sync_projects(p_account uuid, p_free_projects integer)
returns void
language plpgsql
set search_path = ''
as $$
declare v_plan text;
begin
  select plan into v_plan from public.cloud_accounts where id = p_account for update;
  update public.cloud_apps a set status = x.status
  from (
    select id, case when v_plan = 'pro' or row_number() over (order by created_at, id) <= p_free_projects then 'active' else 'paused' end as status
    from public.cloud_apps where account_id = p_account and status in ('active', 'paused')
  ) x
  where a.id = x.id and a.status <> x.status;
end;
$$;

-- The person opened the newest link we emailed. 'ok', 'limit' when that email already has its free project, or null when
-- the link isn't the newest. Confirming also cancels the link of whoever created the project: it may not be the same
-- person, and from here on the account can hold other projects.
create function public.cloud_confirm_email(p_app uuid, p_version integer, p_free_projects integer)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_app public.cloud_apps;
  v_old public.cloud_accounts;
  v_mine public.cloud_accounts;
begin
  select * into v_app from public.cloud_apps where id = p_app for update;
  if not found then return null; end if;
  select * into v_mine from public.cloud_accounts where id = v_app.account_id for update;
  if v_mine.email is null or v_mine.email_verified_at is not null or v_mine.email_asks = 0 or p_version <> v_app.link_version + v_mine.email_asks then return null; end if;
  -- two confirmations of the same email wait for each other
  perform pg_advisory_xact_lock(hashtext(lower(v_mine.email)));
  select * into v_old from public.cloud_accounts
    where lower(email) = lower(v_mine.email) and email_verified_at is not null and id <> v_mine.id
    order by plan = 'pro' desc, created_at limit 1 for update;
  if found then
    if v_old.plan = 'free' and (select count(*) from public.cloud_apps where account_id in (v_old.id, v_mine.id) and status in ('active', 'paused')) > p_free_projects then
      return 'limit';
    end if;
    update public.cloud_apps set account_id = v_old.id where account_id = v_mine.id;
    delete from public.cloud_accounts where id = v_mine.id;
  else
    update public.cloud_accounts set email_verified_at = now() where id = v_mine.id;
  end if;
  update public.cloud_apps set link_version = p_version where id = p_app;
  return 'ok';
end;
$$;

-- Same batch as before, plus: the quota is the account's, each event brings its own visitor code, and the newest
-- action, stack and code are kept.
drop function public.cloud_ingest(text, text, boolean, jsonb, integer, integer);
create function public.cloud_ingest(p_key text, p_visitor text, p_ping boolean, p_events jsonb, p_month_limit integer, p_issue_limit integer, p_free_month_limit integer default 2000)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  a public.cloud_apps;
  c public.cloud_accounts;
  e jsonb;
  n integer;
  v_test boolean;
  v_limit integer;
  v_issue uuid;
  v_today date := (now() at time zone 'utc')::date;
  v_month date := date_trunc('month', now() at time zone 'utc')::date;
begin
  select * into a from public.cloud_apps where key = p_key and status = 'active';
  if not found then return null; end if;
  -- the lock keeps two batches of the same account from racing for the limits
  select * into c from public.cloud_accounts where id = a.account_id for update;
  if not found then return null; end if;
  if c.month <> v_month then
    update public.cloud_accounts set month = v_month, month_events = 0 where id = c.id;
    c.month_events := 0;
  end if;
  v_limit := case when c.plan = 'pro' then p_month_limit else least(p_free_month_limit, p_month_limit) end;
  if a.connected_at is null and (p_ping or jsonb_array_length(p_events) > 0) then
    update public.cloud_apps set connected_at = now() where id = a.id;
  end if;

  for e in select value from jsonb_array_elements(p_events) loop
    n := least(greatest((e->>'count')::integer, 1), 1000);
    v_test := coalesce((e->>'test')::boolean, false);
    exit when c.month_events + n > v_limit;
    v_issue := null;
    update public.cloud_issues i set
      count = i.count + n,
      last_seen = now(),
      page = e->>'page',
      route = e->>'route',
      last_action = coalesce(nullif(e->>'action', ''), i.last_action),
      stack = coalesce(nullif(e->>'stack', ''), i.stack),
      error_code = coalesce(nullif(e->>'code', ''), i.error_code),
      -- a tab opened before the fix can still report for a while: only a later failure reopens it
      reopened_at = case when i.resolved_at < now() - interval '30 minutes' then now() else i.reopened_at end,
      alerted_at = case when i.resolved_at < now() - interval '30 minutes' then null else i.alerted_at end,
      resolved_at = case when v_test or i.resolved_at < now() - interval '30 minutes' then null else i.resolved_at end
    where i.app_id = a.id and i.fingerprint = e->>'fingerprint'
    returning i.id into v_issue;
    if v_issue is null then
      continue when (select count(*) from public.cloud_issues i where i.app_id = a.id) >= p_issue_limit;
      insert into public.cloud_issues (app_id, fingerprint, cause, area, method, route, status, message, page, count, last_action, stack, error_code, is_test)
      values (a.id, e->>'fingerprint', e->>'cause', e->>'area', e->>'method', e->>'route', (e->>'status')::integer, e->>'message', e->>'page', n,
              coalesce(e->>'action', ''), coalesce(e->>'stack', ''), coalesce(e->>'code', ''), v_test)
      returning id into v_issue;
    end if;
    c.month_events := c.month_events + n;
    insert into public.cloud_issue_days as d (issue_id, day, count) values (v_issue, v_today, n)
      on conflict (issue_id, day) do update set count = d.count + excluded.count;
    insert into public.cloud_issue_visitors (issue_id, day, visitor) values (v_issue, v_today, coalesce(e->>'visitor', p_visitor))
      on conflict do nothing;
  end loop;
  update public.cloud_accounts set month_events = c.month_events where id = c.id;
  return a.id;
end;
$$;

-- As before for pro: one email an hour, plus one for a checkout or sign-up. On free: the first problem right away,
-- then only the daily run (p_daily). Nobody is emailed before confirming the address.
drop function public.cloud_claim_alerts(uuid, text[]);
create function public.cloud_claim_alerts(p_app uuid, p_soft text[], p_daily boolean default false)
returns setof public.cloud_issues
language plpgsql
set search_path = ''
as $$
declare
  a public.cloud_apps;
  c public.cloud_accounts;
  v_any boolean;
  v_urgent boolean;
  v_issue public.cloud_issues;
  v_sent boolean := false;
  v_sent_urgent boolean := false;
begin
  select * into a from public.cloud_apps where id = p_app and status = 'active' and alerts_on for update;
  if not found then return; end if;
  select * into c from public.cloud_accounts where id = a.account_id;
  if c.email_verified_at is null then return; end if;
  if c.plan = 'pro' then
    v_any := a.last_alert_at is null or a.last_alert_at < now() - interval '1 hour';
    v_urgent := a.last_urgent_alert_at is null or a.last_urgent_alert_at < now() - interval '1 hour';
  else
    v_any := c.first_alert_at is null or (p_daily and (a.last_alert_at is null or a.last_alert_at < now() - interval '20 hours'));
    v_urgent := false;
  end if;
  if not (coalesce(v_any, false) or v_urgent) then return; end if;
  for v_issue in
    update public.cloud_issues i set alerted_at = now()
    where i.app_id = p_app and i.alerted_at is null and i.resolved_at is null and not i.is_test and i.cause <> all (p_soft)
      and (v_any or i.area in ('checkout', 'signup'))
      -- one visitor's connection, ad blocker or impatience is enough to cause these
      and (not (i.cause in ('no_response', 'dead_click') or (i.cause = 'missing_file' and i.route not like '/%'))
           or (select count(distinct v.visitor) from public.cloud_issue_visitors v where v.issue_id = i.id) >= 3)
    returning i.*
  loop
    v_sent := true;
    v_sent_urgent := v_sent_urgent or v_issue.area in ('checkout', 'signup');
    return next v_issue;
  end loop;
  if v_sent then
    update public.cloud_apps set
      last_alert_at = case when v_any then now() else last_alert_at end,
      last_urgent_alert_at = case when v_sent_urgent then now() else last_urgent_alert_at end
    where id = p_app;
    update public.cloud_accounts set first_alert_at = coalesce(first_alert_at, now()) where id = c.id;
  end if;
end;
$$;

create or replace function public.cloud_release_alerts(p_app uuid, p_issues uuid[])
returns void
language sql
set search_path = ''
as $$
  update public.cloud_issues set alerted_at = null where app_id = p_app and id = any (p_issues);
  update public.cloud_apps set last_alert_at = null, last_urgent_alert_at = null where id = p_app;
  update public.cloud_accounts set first_alert_at = null where id = (select account_id from public.cloud_apps where id = p_app);
$$;

create or replace function public.cloud_dashboard(p_app uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.item order by x.open desc, x.last_seen desc), '[]'::jsonb) from (
    select i.last_seen, i.resolved_at is null as open, jsonb_build_object(
      'id', i.id, 'cause', i.cause, 'area', i.area, 'method', i.method, 'route', i.route, 'status', i.status, 'message', i.message,
      'page', i.page, 'count', i.count, 'firstSeen', i.first_seen, 'lastSeen', i.last_seen, 'resolvedAt', i.resolved_at, 'reopenedAt', i.reopened_at,
      'action', i.last_action, 'stack', i.stack, 'code', i.error_code, 'test', i.is_test,
      -- the same person on two days counts once
      'visitors', (select count(distinct v.visitor) from public.cloud_issue_visitors v where v.issue_id = i.id),
      'days', (select coalesce(jsonb_object_agg(d.day, d.count), '{}'::jsonb) from public.cloud_issue_days d
               where d.issue_id = i.id and d.day > (now() at time zone 'utc')::date - 14)
    ) as item
    from public.cloud_issues i where i.app_id = p_app
    order by (i.resolved_at is null) desc, i.last_seen desc limit 100
  ) x;
$$;

-- What /privacy promises: visitor codes 30 days, history 90 days on pro and 7 on free (30 days after a subscription ends), a project nobody claimed 7 days.
create or replace function public.cloud_cleanup()
returns void
language sql
set search_path = ''
as $$
  delete from public.cloud_issue_visitors where day < (now() at time zone 'utc')::date - 30;
  delete from public.cloud_issue_days where day < (now() at time zone 'utc')::date - 90;
  delete from public.cloud_issues where last_seen < now() - interval '90 days';
  delete from public.cloud_issues i using public.cloud_apps a, public.cloud_accounts c
    where a.id = i.app_id and c.id = a.account_id and c.plan = 'free' and (c.pro_ended_at is null or c.pro_ended_at < now() - interval '30 days') and a.status <> 'ended' and i.last_seen < now() - interval '7 days';
  delete from public.cloud_issue_days d using public.cloud_issues i, public.cloud_apps a, public.cloud_accounts c
    where i.id = d.issue_id and a.id = i.app_id and c.id = a.account_id and c.plan = 'free' and (c.pro_ended_at is null or c.pro_ended_at < now() - interval '30 days') and a.status <> 'ended' and d.day < (now() at time zone 'utc')::date - 7;
  delete from public.cloud_issues i using public.cloud_apps a where a.id = i.app_id and a.status = 'ended' and a.ended_at < now() - interval '30 days';
  delete from public.cloud_apps where status = 'pending' and created_at < now() - interval '7 days';
  delete from public.cloud_accounts where plan = 'free' and email_verified_at is null and created_at < now() - interval '7 days';
  delete from public.cloud_accounts c where c.plan = 'free' and c.created_at < now() - interval '7 days'
    and not exists (select 1 from public.cloud_apps a where a.account_id = c.id);
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'cloud_apps_legacy()', 'cloud_add_project(uuid, text, text, text, text, integer)', 'cloud_sync_projects(uuid, integer)', 'cloud_confirm_email(uuid, integer, integer)',
    'cloud_ingest(text, text, boolean, jsonb, integer, integer, integer)', 'cloud_claim_alerts(uuid, text[], boolean)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
