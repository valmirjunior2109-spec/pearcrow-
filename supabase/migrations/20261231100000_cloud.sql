-- Pearcrow Cloud (US$ 19 a month per app): the failures of every visitor, history and email alerts.
-- ADDITIVE: new tables and functions only. Everything is reached by the server (service_role); the browser never
-- talks to these tables, so there is RLS with no policy and no grant for anon or authenticated.

create table public.cloud_apps (
  id                     uuid primary key default gen_random_uuid(),
  -- public by nature: it is in the app's page. It only allows sending, never reading
  key                    text not null unique check (key ~ '^pk_[a-z0-9]{24}$'),
  app_url                text not null check (char_length(app_url) <= 300),
  app_host               text not null check (char_length(app_host) <= 253),
  email                  text not null check (char_length(email) <= 254),
  locale                 text not null default 'en' check (locale in ('en', 'pt')),
  -- pending: checkout not finished; active: paid; ended: subscription over
  status                 text not null default 'pending' check (status in ('pending', 'active', 'ended')),
  stripe_customer_id     text,
  stripe_subscription_id text unique,
  stripe_status          text,
  -- to finish a paid checkout by itself if neither the return page nor the webhook got here
  stripe_session_id      text,
  -- the newest Stripe event applied, so a late one never overwrites a newer one
  stripe_event_at        timestamptz,
  cancel_at              timestamptz,
  ended_at               timestamptz,
  connected_at           timestamptz,
  alerts_on              boolean not null default true,
  last_alert_at          timestamptz,
  month                  date not null default date_trunc('month', now())::date,
  month_events           integer not null default 0,
  created_at             timestamptz not null default now()
);
create index cloud_apps_email_idx on public.cloud_apps (lower(email));

create table public.cloud_issues (
  id          uuid primary key default gen_random_uuid(),
  app_id      uuid not null references public.cloud_apps (id) on delete cascade,
  fingerprint text not null,
  cause       text not null check (char_length(cause) <= 40),
  area        text not null check (char_length(area) <= 20),
  method      text not null default '' check (char_length(method) <= 10),
  route       text not null default '' check (char_length(route) <= 300),
  status      integer not null default 0,
  message     text not null default '' check (char_length(message) <= 300),
  page        text not null default '' check (char_length(page) <= 300),
  count       bigint not null default 0,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  resolved_at timestamptz,
  -- came back after being marked as fixed
  reopened_at timestamptz,
  alerted_at  timestamptz,
  unique (app_id, fingerprint)
);
create index cloud_issues_recent_idx on public.cloud_issues (app_id, last_seen desc);

create table public.cloud_issue_days (
  issue_id uuid not null references public.cloud_issues (id) on delete cascade,
  day      date not null,
  count    bigint not null default 0,
  primary key (issue_id, day)
);

-- "how many visitors": a one-way code that changes every day, never the IP address. Deleted after 30 days
create table public.cloud_issue_visitors (
  issue_id uuid not null references public.cloud_issues (id) on delete cascade,
  day      date not null,
  visitor  text not null check (char_length(visitor) <= 64),
  primary key (issue_id, day, visitor)
);

do $$
declare t text;
begin
  foreach t in array array['cloud_apps', 'cloud_issues', 'cloud_issue_days', 'cloud_issue_visitors'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end;
$$;

-- Saves one batch. Returns the app when it should look for alerts, or null (unknown key, no active plan, over the limit).
-- p_events: [{fingerprint, cause, area, method, route, status, message, page, count}], already checked by the server.
create function public.cloud_ingest(p_key text, p_visitor text, p_ping boolean, p_events jsonb, p_month_limit integer, p_issue_limit integer)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  a public.cloud_apps;
  e jsonb;
  n integer;
  v_issue uuid;
  v_today date := (now() at time zone 'utc')::date;
  v_month date := date_trunc('month', now() at time zone 'utc')::date;
begin
  -- the lock keeps two batches of the same app from racing for the limits
  select * into a from public.cloud_apps where key = p_key and status = 'active' for update;
  if not found then return null; end if;
  if a.month <> v_month then
    update public.cloud_apps set month = v_month, month_events = 0 where id = a.id;
    a.month_events := 0;
  end if;
  if a.connected_at is null and (p_ping or jsonb_array_length(p_events) > 0) then
    update public.cloud_apps set connected_at = now() where id = a.id;
  end if;

  for e in select value from jsonb_array_elements(p_events) loop
    n := least(greatest((e->>'count')::integer, 1), 1000);
    exit when a.month_events + n > p_month_limit;
    v_issue := null;
    update public.cloud_issues i set
      count = i.count + n,
      last_seen = now(),
      page = e->>'page',
      -- a tab opened before the fix can still report for a while: only a later failure reopens it
      reopened_at = case when i.resolved_at < now() - interval '30 minutes' then now() else i.reopened_at end,
      alerted_at = case when i.resolved_at < now() - interval '30 minutes' then null else i.alerted_at end,
      resolved_at = case when i.resolved_at < now() - interval '30 minutes' then null else i.resolved_at end
    where i.app_id = a.id and i.fingerprint = e->>'fingerprint'
    returning i.id into v_issue;
    if v_issue is null then
      continue when (select count(*) from public.cloud_issues i where i.app_id = a.id) >= p_issue_limit;
      insert into public.cloud_issues (app_id, fingerprint, cause, area, method, route, status, message, page, count)
      values (a.id, e->>'fingerprint', e->>'cause', e->>'area', e->>'method', e->>'route', (e->>'status')::integer, e->>'message', e->>'page', n)
      returning id into v_issue;
    end if;
    a.month_events := a.month_events + n;
    insert into public.cloud_issue_days as d (issue_id, day, count) values (v_issue, v_today, n)
      on conflict (issue_id, day) do update set count = d.count + excluded.count;
    insert into public.cloud_issue_visitors (issue_id, day, visitor) values (v_issue, v_today, p_visitor)
      on conflict do nothing;
  end loop;
  update public.cloud_apps set month_events = a.month_events where id = a.id;
  return a.id;
end;
$$;

-- The problems to email about now, marked as sent in the same step so two requests never send the same alert.
-- At most one email an hour per app. Failures that can be normal (p_soft) never alert, and a request with no answer
-- only does after 3 visitors, because one visitor's connection or ad blocker is enough to cause it.
create function public.cloud_claim_alerts(p_app uuid, p_soft text[])
returns setof public.cloud_issues
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from public.cloud_apps a
    where a.id = p_app and a.status = 'active' and a.alerts_on and (a.last_alert_at is null or a.last_alert_at < now() - interval '1 hour')
    for update;
  if not found then return; end if;
  return query
    update public.cloud_issues i set alerted_at = now()
    where i.app_id = p_app and i.alerted_at is null and i.resolved_at is null and i.cause <> all (p_soft)
      and (i.cause <> 'no_response' or (select count(*) from public.cloud_issue_visitors v where v.issue_id = i.id) >= 3)
    returning i.*;
  if found then
    update public.cloud_apps set last_alert_at = now() where id = p_app;
  end if;
end;
$$;

-- The email didn't go out: the same problems are picked up again on the next try.
create function public.cloud_release_alerts(p_app uuid, p_issues uuid[])
returns void
language sql
set search_path = ''
as $$
  update public.cloud_issues set alerted_at = null where app_id = p_app and id = any (p_issues);
  update public.cloud_apps set last_alert_at = null where id = p_app;
$$;

create function public.cloud_dashboard(p_app uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(x.item order by x.open desc, x.last_seen desc), '[]'::jsonb) from (
    select i.last_seen, i.resolved_at is null as open, jsonb_build_object(
      'id', i.id, 'cause', i.cause, 'area', i.area, 'method', i.method, 'route', i.route, 'status', i.status, 'message', i.message,
      'page', i.page, 'count', i.count, 'firstSeen', i.first_seen, 'lastSeen', i.last_seen, 'resolvedAt', i.resolved_at, 'reopenedAt', i.reopened_at,
      'visitors', (select count(*) from public.cloud_issue_visitors v where v.issue_id = i.id),
      'days', (select coalesce(jsonb_object_agg(d.day, d.count), '{}'::jsonb) from public.cloud_issue_days d
               where d.issue_id = i.id and d.day > (now() at time zone 'utc')::date - 14)
    ) as item
    from public.cloud_issues i where i.app_id = p_app
    order by (i.resolved_at is null) desc, i.last_seen desc limit 100
  ) x;
$$;

-- What /privacy promises: visitor codes 30 days, history 90 days, everything 30 days after the plan ends,
-- and a checkout that was never paid 7 days.
create function public.cloud_cleanup()
returns void
language sql
set search_path = ''
as $$
  delete from public.cloud_issue_visitors where day < (now() at time zone 'utc')::date - 30;
  delete from public.cloud_issue_days where day < (now() at time zone 'utc')::date - 90;
  delete from public.cloud_issues where last_seen < now() - interval '90 days';
  delete from public.cloud_issues i using public.cloud_apps a where a.id = i.app_id and a.status = 'ended' and a.ended_at < now() - interval '30 days';
  delete from public.cloud_apps where status = 'pending' and created_at < now() - interval '7 days';
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'cloud_ingest(text, text, boolean, jsonb, integer, integer)', 'cloud_claim_alerts(uuid, text[])', 'cloud_release_alerts(uuid, uuid[])',
    'cloud_dashboard(uuid)', 'cloud_cleanup()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end;
$$;
