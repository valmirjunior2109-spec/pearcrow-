-- A failed checkout or sign-up no longer waits behind a smaller problem: it has its own limit of one email an hour.
-- And a file from another site (often an ad blocker) only alerts after three visitors.
alter table public.cloud_apps add column last_urgent_alert_at timestamptz;

create or replace function public.cloud_claim_alerts(p_app uuid, p_soft text[])
returns setof public.cloud_issues
language plpgsql
set search_path = ''
as $$
declare
  v_any boolean;
  v_urgent boolean;
  v_issue public.cloud_issues;
  v_sent boolean := false;
  v_sent_urgent boolean := false;
begin
  select a.last_alert_at is null or a.last_alert_at < now() - interval '1 hour',
         a.last_urgent_alert_at is null or a.last_urgent_alert_at < now() - interval '1 hour'
    into v_any, v_urgent
    from public.cloud_apps a where a.id = p_app and a.status = 'active' and a.alerts_on for update;
  if not found or not (v_any or v_urgent) then return; end if;
  for v_issue in
    update public.cloud_issues i set alerted_at = now()
    where i.app_id = p_app and i.alerted_at is null and i.resolved_at is null and i.cause <> all (p_soft)
      and (v_any or i.area in ('checkout', 'signup'))
      and (not (i.cause = 'no_response' or (i.cause = 'missing_file' and i.route not like '/%'))
           or (select count(*) from public.cloud_issue_visitors v where v.issue_id = i.id) >= 3)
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
$$;
