-- Corrige a medição do funil pago. A migração 20261217000000 liberou "offer_view" (a oferta apareceu) na tabela, mas
-- waitlist_track continuou recusando o evento: nenhuma visualização da oferta foi gravada. O resto da função é igual.
create or replace function public.waitlist_track(
  p_event         text,
  p_detail        text default null,
  p_utm_source    text default null,
  p_utm_medium    text default null,
  p_utm_campaign  text default null,
  p_utm_content   text default null,
  p_referrer      text default null,
  p_ip_hash       text default null
) returns boolean
language plpgsql
set search_path = public
as $$
begin
  if p_event not in ('page_view', 'cta_click', 'share_click', 'offer_view') then
    return false;
  end if;
  if p_ip_hash is not null
     and (select count(*) from waitlist_events where ip_hash = p_ip_hash and created_at > now() - interval '10 minutes') >= 120 then
    return false;
  end if;
  insert into waitlist_events (event, detail, utm_source, utm_medium, utm_campaign, utm_content, referrer, ip_hash)
  values (p_event, left(p_detail, 40), p_utm_source, p_utm_medium, p_utm_campaign, p_utm_content, p_referrer, p_ip_hash);
  return true;
end;
$$;
