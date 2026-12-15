-- Ouroboros: claims, comparisons between claims, and a log of collection runs.
--
-- Sized for the Supabase free plan (500 MB). halfvec stores 768 dimensions in about
-- 1.5 KB, so a claim costs roughly 3 KB. There is deliberately no vector index: at
-- a few thousand claims an exact scan inside one topic is fast, gives perfect recall,
-- and saves the space an HNSW index would take.

create extension if not exists vector with schema extensions;

create table public.claims (
  id           bigint generated always as identity primary key,
  actor        text not null,                 -- canonical slug, e.g. 'united-kingdom'
  actor_name   text not null,
  speaker      text,                          -- person or office, when the report names one
  topic        text not null,
  kind         text not null check (kind in ('statement', 'action')),
  claim        text not null check (char_length(claim) <= 400),
  quote        text,                          -- only kept when it appears word for word in the source
  headline     text not null,
  url          text not null,
  source       text not null,
  published_at timestamptz not null,
  embedding    extensions.halfvec(768) not null,
  created_at   timestamptz not null default now(),
  unique (url, actor, claim)
);
create index claims_topic_published on public.claims (topic, published_at desc);
create index claims_actor_published on public.claims (actor, published_at desc);

-- Every judged pair is stored, including "no conflict", so no pair is paid for twice.
create table public.comparisons (
  id          bigint generated always as identity primary key,
  claim_a     bigint not null references public.claims (id) on delete cascade,
  claim_b     bigint not null references public.claims (id) on delete cascade,
  similarity  real not null,
  verdict     text not null check (verdict in ('none', 'reversal', 'gap', 'dispute')),
  confidence  real not null check (confidence between 0 and 1),
  explanation text not null,
  created_at  timestamptz not null default now(),
  check (claim_a < claim_b),
  unique (claim_a, claim_b)
);
create index comparisons_claim_b on public.comparisons (claim_b);
create index comparisons_conflicts on public.comparisons (created_at desc) where verdict <> 'none';

-- Articles already read. Most carry no claim, and reading them again would waste quota.
create table public.seen_articles (
  url     text primary key,
  seen_at timestamptz not null default now()
);

create table public.runs (
  id          bigint generated always as identity primary key,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  articles    int not null default 0,
  claims      int not null default 0,
  compared    int not null default 0,
  conflicts   int not null default 0,
  error       text
);

-- Daily counters for the public "check a statement" form.
create table public.check_usage (
  day    date not null default current_date,
  bucket text not null,                       -- 'all', or a salted hash of the visitor's address
  used   int not null default 0,
  primary key (day, bucket)
);

-- Pairs of claims worth judging: same topic, close in meaning, not judged before.
create function public.candidate_pairs(new_ids bigint[], min_similarity real, per_claim int, max_pairs int)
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
        and not (c.url = n.url and c.actor = n.actor)
        and c.published_at > n.published_at - interval '180 days'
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
  order by same_actor desc, max(sim) desc
  limit max_pairs;
$$;

-- Nearest claims to a visitor's statement. Nothing the visitor types is stored.
create function public.similar_claims(query_embedding extensions.halfvec(768), min_similarity real, max_rows int)
returns table (id bigint, similarity real)
language sql stable set search_path = public, extensions
as $$
  select c.id, (1 - (c.embedding <=> query_embedding))::real
  from claims c
  where 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit max_rows;
$$;

-- Takes one use from both the visitor's and the site's daily allowance, or neither.
create function public.take_check_slot(visitor text, per_visitor int, per_day int)
returns boolean
language plpgsql set search_path = public
as $$
declare visitor_used int; total_used int;
begin
  insert into check_usage (bucket) values ('all'), (visitor) on conflict do nothing;
  perform 1 from check_usage where day = current_date and bucket = 'all' for update;
  select used into total_used from check_usage where day = current_date and bucket = 'all';
  select used into visitor_used from check_usage where day = current_date and bucket = visitor;
  if total_used >= per_day or visitor_used >= per_visitor then return false; end if;
  update check_usage set used = used + 1 where day = current_date and bucket in ('all', visitor);
  return true;
end;
$$;

-- Keeps the database inside the free plan: drops year-old claims that never led to a conflict.
create function public.prune_old_rows()
returns void
language sql set search_path = public
as $$
  delete from claims c
  where c.published_at < now() - interval '1 year'
    and not exists (
      select 1 from comparisons x
      where x.verdict <> 'none' and (x.claim_a = c.id or x.claim_b = c.id)
    );
  delete from check_usage where day < current_date - 7;
  delete from seen_articles where seen_at < now() - interval '14 days';
$$;

-- Access: the public key can read claims, conflicts and runs. Only the server's secret key can write.
alter table public.claims      enable row level security;
alter table public.comparisons enable row level security;
alter table public.runs        enable row level security;
alter table public.check_usage enable row level security;
alter table public.seen_articles enable row level security;

create policy "public read" on public.claims      for select to anon, authenticated using (true);
create policy "public read" on public.comparisons for select to anon, authenticated using (verdict <> 'none');
create policy "public read" on public.runs        for select to anon, authenticated using (true);

revoke all on public.claims, public.comparisons, public.runs, public.check_usage, public.seen_articles from anon, authenticated;
grant select (id, actor, actor_name, speaker, topic, kind, claim, quote, headline, url, source, published_at, created_at)
  on public.claims to anon, authenticated;
grant select on public.comparisons to anon, authenticated;
grant select (id, started_at, finished_at, articles, claims, compared, conflicts) on public.runs to anon, authenticated;
grant all on public.claims, public.comparisons, public.runs, public.check_usage, public.seen_articles to service_role;

revoke execute on function public.candidate_pairs, public.similar_claims, public.take_check_slot, public.prune_old_rows
  from public, anon, authenticated;
grant execute on function public.candidate_pairs, public.similar_claims, public.take_check_slot, public.prune_old_rows
  to service_role;
