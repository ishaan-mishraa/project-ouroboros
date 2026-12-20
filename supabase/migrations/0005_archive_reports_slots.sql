-- The archive: how far back each official source has been read, one page at a time.
create table public.archive_progress (
  source    text primary key,
  next_page int not null default 1,
  done      boolean not null default false
);

-- "This looks wrong" from visitors. Only a fixed reason is stored, never free text.
create table public.reports (
  id         bigint generated always as identity primary key,
  comparison bigint not null references public.comparisons (id) on delete cascade,
  reason     text not null check (reason in ('same-event', 'misread', 'no-clash')),
  created_at timestamptz not null default now()
);
create index reports_comparison on public.reports (comparison);

alter table public.archive_progress enable row level security;
alter table public.reports          enable row level security;
revoke all on public.archive_progress, public.reports from anon, authenticated;
grant all on public.archive_progress, public.reports to service_role;

-- One daily allowance per feature. Takes one use from both the visitor's and the site's
-- allowance, or neither. A row is written only when a use is allowed.
create function public.take_slot(kind text, visitor text, per_visitor int, per_day int)
returns boolean
language plpgsql set search_path = public
as $$
declare
  everyone text := kind || ':all';
  one      text := kind || ':' || visitor;
  total_used int; visitor_used int;
begin
  insert into check_usage (bucket) values (everyone) on conflict do nothing;
  select used into total_used from check_usage where day = current_date and bucket = everyone for update;
  if total_used >= per_day then return false; end if;

  select used into visitor_used from check_usage where day = current_date and bucket = one;
  if coalesce(visitor_used, 0) >= per_visitor then return false; end if;

  insert into check_usage (bucket, used) values (one, 1)
    on conflict (day, bucket) do update set used = check_usage.used + 1;
  update check_usage set used = used + 1 where day = current_date and bucket = everyone;
  return true;
end;
$$;
revoke execute on function public.take_slot from public, anon, authenticated;
grant execute on function public.take_slot to service_role;

-- New claims are now compared with the whole past year.
create or replace function public.candidate_pairs(new_ids bigint[], min_similarity real, per_claim int, max_pairs int)
returns table (claim_a bigint, claim_b bigint, similarity real)
language sql stable set search_path = public, extensions
as $$
  with near as (
    select least(n.id, o.id) as a, greatest(n.id, o.id) as b,
           (1 - (n.embedding <=> o.embedding))::real as sim,
           n.actor = o.actor as same_actor
    from claims n
    cross join lateral (
      select c.id, c.actor, c.embedding
      from claims c
      where c.topic = n.topic
        and c.id <> n.id
        and (n.kind = 'statement' or c.kind = 'statement')
        and (c.actor <> n.actor or abs(extract(epoch from c.published_at - n.published_at)) >= 2 * 86400)
        and c.published_at between n.published_at - interval '1 year' and n.published_at + interval '1 year'
      order by c.embedding <=> n.embedding
      limit per_claim
    ) o
    where n.id = any (new_ids)
  )
  select a, b, max(sim)
  from near
  where sim >= min_similarity
    and not exists (select 1 from comparisons x where x.claim_a = near.a and x.claim_b = near.b)
  group by a, b, same_actor
  order by max(sim) + case when same_actor then 0.02 else 0 end desc, a, b
  limit max_pairs;
$$;
