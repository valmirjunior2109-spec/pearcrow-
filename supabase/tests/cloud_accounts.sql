-- Pearcrow Cloud accounts: run on an empty Postgres with the roles anon, authenticated and service_role, after every cloud migration.
\set ON_ERROR_STOP on
begin;
create function pg_temp.ev(f text, c text, n int, extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('fingerprint', f, 'cause', c, 'area', 'page', 'method', 'POST', 'route', '/x', 'status', 500, 'message', '', 'page', '/', 'count', n) || extra) $$;
create function pg_temp.send(k text, v text, e jsonb) returns uuid language sql as $$ select public.cloud_ingest('pk_' || repeat(k, 24), v, false, e, 1000, 50, 20) $$;
create function pg_temp.add(acc uuid, k text) returns uuid language sql as $$ select public.cloud_add_project(acc, 'pk_' || repeat(k, 24), 'https://' || k || '.com', k || '.com', 'en', 1) $$;
do $$
declare app uuid; app2 uuid; other uuid; acc uuid; acc2 uuid; r jsonb; soft text[] := array['bad_request'];
begin
  set local role service_role;
  -- a free project, without an email
  app := pg_temp.add(null, 'a');
  select account_id into acc from public.cloud_apps where id = app;
  assert pg_temp.add(acc, 'b') is null, 'free has one project';
  assert pg_temp.add(gen_random_uuid(), 'b') is null, 'unknown account';
  assert pg_temp.send('a', 'v1', pg_temp.ev('t', 'js_crash', 1, '{"test": true}')) = app, 'test event';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 1, '{"action": "clicked \"Pay\"", "stack": "pay /a.js:1:2", "code": "42501", "visitor": "p1"}'));
  -- the same person, another day
  update public.cloud_issue_visitors set day = day - 1;
  perform pg_temp.send('a', 'v1', pg_temp.ev('f1', 'server_error', 1, '{"visitor": "p1"}'));
  select x into r from jsonb_array_elements(public.cloud_dashboard(app)) x where x->>'cause' = 'server_error';
  assert (r->>'visitors')::int = 1 and (r->>'count')::int = 2, 'one person ' || r;
  assert r->>'action' = 'clicked "Pay"' and r->>'stack' = 'pay /a.js:1:2' and r->>'code' = '42501', 'context kept ' || r;
  -- no email before the address is confirmed
  assert (select count(*) from public.cloud_claim_alerts(app, soft)) = 0, 'not confirmed';
  assert public.cloud_confirm_email(app, 0, 1) is null, 'no email yet';
  update public.cloud_accounts set email = 'Ana@a.com', email_asks = 2 where id = acc;
  assert public.cloud_confirm_email(app, 1, 1) is null, 'only the newest email works';
  assert public.cloud_confirm_email(app, 2, 1) = 'ok', 'confirmed';
  assert (select link_version from public.cloud_apps where id = app) = 2, 'the link of who created it is cancelled';
  assert public.cloud_confirm_email(app, 4, 1) is null, 'already confirmed';
  -- free: the first right away (never the test), then once a day
  assert (select array_agg(fingerprint) from public.cloud_claim_alerts(app, soft)) = array['f1'], 'first alert';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f2', 'server_error', 1));
  update public.cloud_apps set last_alert_at = now() - interval '2 hours' where id = app;
  assert (select count(*) from public.cloud_claim_alerts(app, soft)) = 0, 'free waits for the daily run';
  assert (select count(*) from public.cloud_claim_alerts(app, soft, true)) = 0, 'not twice a day';
  update public.cloud_apps set last_alert_at = now() - interval '21 hours' where id = app;
  assert (select count(*) from public.cloud_claim_alerts(app, soft, true)) = 1, 'daily';
  -- free quota is the account's
  perform pg_temp.send('a', 'v1', pg_temp.ev('f2', 'server_error', 16));
  assert (select month_events from public.cloud_accounts where id = acc) = 20, 'free quota';
  perform pg_temp.send('a', 'v1', pg_temp.ev('f2', 'server_error', 5));
  assert (select month_events from public.cloud_accounts where id = acc) <= 20, 'free quota holds';
  -- a second project of the same person, started without an email
  other := pg_temp.add(null, 'c');
  select account_id into acc2 from public.cloud_apps where id = other;
  update public.cloud_accounts set email = 'ana@a.com', email_asks = 1 where id = acc2;
  assert public.cloud_confirm_email(other, 1, 1) = 'limit', 'one free project per email';
  update public.cloud_accounts set plan = 'pro' where id = acc;
  assert public.cloud_confirm_email(other, 1, 1) = 'ok', 'pro takes it in';
  assert (select account_id from public.cloud_apps where id = other) = acc and not exists (select 1 from public.cloud_accounts where id = acc2), 'moved';
  app2 := pg_temp.add(acc, 'b');
  assert app2 is not null, 'pro has more projects';
  -- back to free: the oldest stays
  update public.cloud_apps set created_at = now() - interval '1 day' where id = app;
  update public.cloud_accounts set plan = 'free' where id = acc;
  perform public.cloud_sync_projects(acc, 1);
  assert (select array_agg(id) from public.cloud_apps where status = 'active') = array[app], 'one stays on';
  assert pg_temp.send('b', 'v', pg_temp.ev('f', 'server_error', 1)) is null, 'paused saves nothing';
  delete from public.cloud_apps where id = app;
  perform public.cloud_sync_projects(acc, 1);
  assert (select count(*) from public.cloud_apps where status = 'active') = 1, 'the next one takes its place';
  -- the code from before the deploy
  insert into public.cloud_apps (id, key, app_url, app_host, email) values ('00000000-0000-4000-8000-000000000009', 'pk_' || repeat('z', 24), 'https://z.com', 'z.com', 'z@z.com');
  update public.cloud_apps set status = 'active', stripe_subscription_id = 'sub_z', stripe_customer_id = 'cus_z' where app_host = 'z.com';
  assert (select plan = 'pro' and email = 'z@z.com' and stripe_subscription_id = 'sub_z' from public.cloud_accounts where id = '00000000-0000-4000-8000-000000000009'), 'bought during the deploy';
  -- cleanup
  perform pg_temp.add(null, 'd');
  update public.cloud_accounts set created_at = now() - interval '8 days' where email is null;
  perform pg_temp.send('z', 'v', pg_temp.ev('old', 'server_error', 1));
  update public.cloud_issues set last_seen = now() - interval '8 days';
  perform public.cloud_cleanup();
  assert not exists (select 1 from public.cloud_apps where app_host = 'd.com'), 'unclaimed is deleted';
  assert (select array_agg(fingerprint) from public.cloud_issues) = array['old'], 'free keeps 7 days, pro keeps more';
  update public.cloud_accounts set plan = 'free', pro_ended_at = now() where email = 'z@z.com';
  perform public.cloud_cleanup();
  assert (select count(*) from public.cloud_issues) = 1, 'a subscription that just ended keeps its history';
  update public.cloud_accounts set pro_ended_at = now() - interval '31 days' where email = 'z@z.com';
  perform public.cloud_cleanup();
  assert (select count(*) from public.cloud_issues) = 0, '30 days later';
  reset role;
end;
$$;
do $$ begin
  set local role anon;
  begin perform 1 from public.cloud_accounts; raise exception 'anon read cloud_accounts'; exception when insufficient_privilege then null; end;
  begin perform public.cloud_add_project(null, '', '', '', '', 1); raise exception 'anon ran cloud_add_project'; exception when insufficient_privilege then null; end;
end $$;
rollback;
\echo cloud_accounts.sql ok
