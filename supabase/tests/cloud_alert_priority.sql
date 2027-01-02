-- Same setup as cloud.sql: a failed checkout doesn't wait behind a smaller problem.
\set ON_ERROR_STOP on
begin;
insert into public.cloud_apps (id, key, app_url, app_host, email, status) values
  ('00000000-0000-4000-8000-000000000003', 'pk_' || repeat('c', 24), 'https://c.com', 'c.com', 'c@c.com', 'active');
update public.cloud_accounts set plan = 'pro', email_verified_at = now();
create function pg_temp.send(f text, c text, area text, route text, v text default 'v1') returns uuid language sql as $$
  select public.cloud_ingest('pk_' || repeat('c', 24), v, false, jsonb_build_array(jsonb_build_object('fingerprint', f, 'cause', c, 'area', area, 'method', '', 'route', route, 'status', 500, 'message', '', 'page', '/', 'count', 1)), 100, 50) $$;
create function pg_temp.claimed() returns text language sql as $$
  select coalesce(string_agg(fingerprint, ',' order by fingerprint), '') from public.cloud_claim_alerts('00000000-0000-4000-8000-000000000003', array['bad_request']) $$;
do $$
begin
  set local role service_role;
  perform pg_temp.send('toolbar', 'missing_file', 'page', 'other.site/a.js');
  assert pg_temp.claimed() = '', 'a file from another site, one visitor';
  perform pg_temp.send('own', 'missing_file', 'page', '/app.js');
  assert pg_temp.claimed() = 'own', 'our own file';
  perform pg_temp.send('crash', 'server_error', 'request', '/api/x');
  assert pg_temp.claimed() = '', 'a second small problem waits';
  perform pg_temp.send('pay', 'server_error', 'checkout', '/api/pay');
  assert pg_temp.claimed() = 'pay', 'checkout does not wait';
  perform pg_temp.send('pay2', 'server_error', 'checkout', '/api/pay2');
  assert pg_temp.claimed() = '', 'one urgent email an hour';
  update public.cloud_apps set last_alert_at = now() - interval '2 hours';
  perform pg_temp.send('toolbar', 'missing_file', 'page', 'other.site/a.js', 'v2');
  perform pg_temp.send('toolbar', 'missing_file', 'page', 'other.site/a.js', 'v3');
  assert pg_temp.claimed() = 'crash,pay2,toolbar', 'the rest goes an hour later';
end;
$$;
rollback;
