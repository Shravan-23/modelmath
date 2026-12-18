create table public.reports (
  id text primary key,
  workload jsonb not null,
  result jsonb not null,
  monthly_savings numeric not null default 0,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.reports(id) on delete cascade,
  kind text not null default 'report',
  email text not null,
  company text,
  role text,
  spend_band text,
  created_at timestamptz not null default now(),
  unique (report_id, email, kind)
);
create index leads_report_id_idx on public.leads (report_id);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create table public.llm_budget (
  day date primary key,
  spent_usd numeric not null default 0
);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_limits enable row level security;
alter table public.llm_budget enable row level security;

revoke all on public.reports, public.leads, public.rate_limits, public.llm_budget from anon, authenticated;
grant all on public.reports, public.leads, public.rate_limits, public.llm_budget to service_role;

create function public.consume_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c integer;
begin
  insert into public.rate_limits (key, window_start, count)
  values (p_key, w, 1)
  on conflict (key, window_start) do update set count = public.rate_limits.count + 1
  returning count into c;
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return c <= p_limit;
end;
$$;

create function public.reserve_llm_budget(p_amount numeric, p_cap numeric)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  d date := (now() at time zone 'utc')::date;
begin
  insert into public.llm_budget (day, spent_usd) values (d, 0) on conflict (day) do nothing;
  update public.llm_budget set spent_usd = spent_usd + p_amount
  where day = d and spent_usd + p_amount <= p_cap;
  return found;
end;
$$;

create function public.settle_llm_budget(p_delta numeric)
returns void
language plpgsql
set search_path = public
as $$
begin
  update public.llm_budget set spent_usd = greatest(0, spent_usd + p_delta)
  where day = (now() at time zone 'utc')::date;
end;
$$;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.reserve_llm_budget(numeric, numeric) from public, anon, authenticated;
revoke execute on function public.settle_llm_budget(numeric) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
grant execute on function public.reserve_llm_budget(numeric, numeric) to service_role;
grant execute on function public.settle_llm_budget(numeric) to service_role;