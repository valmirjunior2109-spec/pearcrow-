-- Feedback de dentro do produto (o botão "Feedback" de todas as páginas): avaliação, problema, sugestão ou comentário.
-- É anônimo: sem e-mail, sem usuário, sem IP, sem URL e sem user agent. O proposal_feedback (a pesquisa antiga sobre a
-- proposta) continua como está.
-- Migração só ADITIVA: duas tabelas e uma função novas, nada existente é alterado.
--
-- Segurança: RLS ligado, sem policy. Só a service_role (o servidor) lê e escreve.

create table if not exists public.product_feedback (
  id          uuid primary key,
  category    text not null check (category in ('experience', 'problem', 'suggestion', 'general')),
  -- 1 a 5 estrelas, só (e sempre) em 'experience'
  rating      smallint check (rating between 1 and 5),
  -- o texto principal; só em 'experience' é opcional
  message     text check (length(message) between 1 and 4000),
  -- 'problem': mais contexto; 'suggestion': como ajudaria
  context     text check (length(context) between 1 and 2000),
  severity    text check (severity in ('low', 'medium', 'high', 'critical')),
  -- a parte do produto e o tipo de tela, de listas fechadas: nunca o endereço da página
  area        text not null default 'other' check (area in ('home', 'check', 'report', 'fix', 'monitor', 'billing', 'founding', 'guides', 'other')),
  screen      text check (screen in ('desktop', 'mobile')),
  created_at  timestamptz not null default now(),
  constraint product_feedback_rating_chk   check ((category = 'experience') = (rating is not null)),
  constraint product_feedback_message_chk  check (category = 'experience' or message is not null),
  constraint product_feedback_context_chk  check (context is null or category in ('problem', 'suggestion')),
  constraint product_feedback_severity_chk check (severity is null or category = 'problem')
);
create index if not exists product_feedback_created_idx on public.product_feedback (created_at desc);

-- O limite de envios fica separado de propósito: nada aqui aponta para um feedback. A chave é um HMAC do IP que muda a
-- cada hora (e não é o ip_hash das outras tabelas, então não dá para cruzar com a lista de espera).
create table if not exists public.product_feedback_limits (
  key          text not null check (length(key) <= 64),
  window_start timestamptz not null,
  hits         integer not null default 1,
  primary key (key, window_start)
);

alter table public.product_feedback enable row level security;
alter table public.product_feedback_limits enable row level security;
revoke all on public.product_feedback, public.product_feedback_limits from anon, authenticated;
grant select, insert, update, delete on public.product_feedback, public.product_feedback_limits to service_role;

-- Limite e gravação numa transação só: pedidos ao mesmo tempo não passam do limite, e o mesmo envio repetido (o mesmo id)
-- não vira duas linhas. Devolve 'saved', 'duplicate' ou 'rate_limited'.
create or replace function public.product_feedback_submit(
  p_id uuid, p_category text, p_rating integer, p_message text, p_context text, p_severity text, p_area text, p_screen text,
  p_rate_key text, p_max_per_key integer, p_max_total integer
) returns text
language plpgsql
set search_path = ''
as $$
declare
  v_window timestamptz := date_trunc('hour', now());
  v_hits integer;
begin
  if exists (select 1 from public.product_feedback where id = p_id) then
    return 'duplicate';
  end if;

  delete from public.product_feedback_limits where window_start < v_window;

  insert into public.product_feedback_limits as l (key, window_start) values (p_rate_key, v_window)
    on conflict (key, window_start) do update set hits = l.hits + 1
    returning hits into v_hits;
  if v_hits > p_max_per_key then
    return 'rate_limited';
  end if;

  -- o teto geral segura um robô que troca de IP
  insert into public.product_feedback_limits as l (key, window_start) values ('total', v_window)
    on conflict (key, window_start) do update set hits = l.hits + 1
    returning hits into v_hits;
  if v_hits > p_max_total then
    return 'rate_limited';
  end if;

  insert into public.product_feedback (id, category, rating, message, context, severity, area, screen)
    values (p_id, p_category, p_rating, p_message, p_context, p_severity, p_area, p_screen)
    on conflict (id) do nothing;
  return case when found then 'saved' else 'duplicate' end;
end;
$$;

revoke all on function public.product_feedback_submit(uuid, text, integer, text, text, text, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.product_feedback_submit(uuid, text, integer, text, text, text, text, text, text, integer, integer) to service_role;
