-- Pearcrow Cloud: run on an empty Postgres with the roles anon, authenticated and service_role, after every cloud migration.
\set ON_ERROR_STOP on
begin;
insert into public.cloud_apps (id, key, app_url, app_host, email, status) values
  ('00000000-0000-4000-8000-000000000001', 'pk_' || repeat('a', 24), 'https://a.com', 'a.com', 'a@a.com', 'active'),
  ('00000000-0000-4000-8000-000000000002', 'pk_' || repeat('b', 24), 'https://b.com', 'b.com', 'b@b.com', 'pending');
update public.cloud_accounts set plan = 'pro', email_verified_at = now();
create function pg_temp.ev(f text, c text, n int) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('fingerprint', f, 'cause', c, 'area', 'checkout', 'method', 'POST', 'route', '/x', 'status', 500, 'message', '', 'page', '/', 'count', n)) $$;
create function pg_temp.send(k text, v text, e jsonb) returns uuid language sql as $$ select public.cloud_ingest('pk_' || repeat(k, 24), v, false, e, 100, 3) $$;
do $$
declare app uuid := '00000000-0000-4000-8000-000000000001'; r jsonb;
begin
  set local role service_role;
  assert pg_temp.send('b', 'v1', pg_temp.ev('f1', 'server_error', 1)) is null, 'unpaid app is refused';
  assert pg_temp.send('z', 'v1', pg_temp.ev('f1', 'server_error', 1)) is null, 'unknown key is refused';
  assert pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 2)) = app, 'paid app is saved';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 1));
  perform pg_temp.send('a', 'v2', pg_temp.ev('f1', 'server_error', 1));
  r := public.cloud_dashboard(app);
  assert (r->0->>'count')::int = 4 and (r->0->>'visitors')::int = 2, 'counts ' || r;
  assert (select connected_at is not null from public.cloud_apps where id = app), 'connected';
  -- alerts: once, then quiet for an hour
  assert (select count(*) from public.cloud_claim_alerts(app, array['bad_request'])) = 1, 'first alert';
  assert (select count(*) from public.cloud_claim_alerts(app, array['bad_request'])) = 0, 'no repeat';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f2', 'no_response', 1));
  assert (select count(*) from public.cloud_claim_alerts(app, array['bad_request'])) = 0, 'one email an hour';
  update public.cloud_apps set last_alert_at = now() - interval '2 hours', last_urgent_alert_at = now() - interval '2 hours' where id = app;
  assert (select count(*) from public.cloud_claim_alerts(app, array['bad_request'])) = 0, 'one visitor without an answer is not a problem';
  perform pg_temp.send('a', 'v2', pg_temp.ev('f2', 'no_response', 1));
  perform pg_temp.send('a', 'v3', pg_temp.ev('f2', 'no_response', 1));
  assert (select count(*) from public.cloud_claim_alerts(app, array['bad_request'])) = 1, 'three are';
  perform public.cloud_release_alerts(app, (select array_agg(id) from public.cloud_issues where fingerprint = 'f2'));
  assert (select count(*) from public.cloud_claim_alerts(app, array['bad_request'])) = 1, 'a failed email is retried';
  -- fixed, then back
  update public.cloud_issues set resolved_at = now() - interval '5 minutes' where fingerprint = 'f1';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 1));
  assert (select resolved_at is not null from public.cloud_issues where fingerprint = 'f1'), 'an old tab does not reopen';
  update public.cloud_issues set resolved_at = now() - interval '2 hours' where fingerprint = 'f1';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 1));
  assert (select resolved_at is null and reopened_at is not null and alerted_at is null from public.cloud_issues where fingerprint = 'f1'), 'a later failure does';
  -- limits
  perform pg_temp.send('a', 'v1', pg_temp.ev('f3', 'bad_request', 1));
  perform pg_temp.send('a', 'v1', pg_temp.ev('f4', 'server_error', 1));
  assert (select count(*) from public.cloud_issues) = 3, 'at most 3 different problems here';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 99));
  assert (select month_events from public.cloud_accounts where id = (select account_id from public.cloud_apps where id = app)) <= 100, 'monthly limit';
  -- cleanup
  update public.cloud_apps set status = 'ended', ended_at = now() - interval '31 days' where id = app;
  update public.cloud_apps set created_at = now() - interval '8 days' where status = 'pending';
  perform public.cloud_cleanup();
  assert (select count(*) from public.cloud_issues) = 0 and (select count(*) from public.cloud_apps) = 1, 'cleanup';
  reset role;
end;
$$;
do $$ begin
  set local role anon;
  begin perform 1 from public.cloud_apps; raise exception 'anon read cloud_apps'; exception when insufficient_privilege then null; end;
  begin perform public.cloud_dashboard('00000000-0000-4000-8000-000000000001'); raise exception 'anon ran cloud_dashboard'; exception when insufficient_privilege then null; end;
end $$;
rollback;
\echo cloud.sql ok
