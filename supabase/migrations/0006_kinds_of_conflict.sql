-- What a conflict is about: the question both sides answer, each answer, and the kind of clash.
-- `verdict` stays the family a conflict is drawn with.
alter table public.comparisons
  add column kind     text check (kind in ('facts', 'blame', 'demand', 'stance', 'change', 'shift', 'gap', 'promise')),
  add column question text check (char_length(question) <= 120),
  add column answer_a text check (char_length(answer_a) <= 80),
  add column answer_b text check (char_length(answer_b) <= 80);

-- Looks further for pairs worth judging:
-- 1. claims filed under different topics are compared too, when they are very close in meaning;
-- 2. an actor is compared with itself from a little further off, because a change of mind changes the words.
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
      where (c.topic = n.topic or (1 - (c.embedding <=> n.embedding)) >= min_similarity + 0.06)
        and c.id <> n.id
        and (n.kind = 'statement' or c.kind = 'statement')
        and (c.actor <> n.actor or abs(extract(epoch from c.published_at - n.published_at)) >= 2 * 86400)
        and c.published_at between n.published_at - interval '1 year' and n.published_at + interval '1 year'
      order by (c.embedding <=> n.embedding) - case when c.actor = n.actor then 0.03 else 0 end
      limit per_claim
    ) o
    where n.id = any (new_ids)
  )
  select a, b, max(sim)
  from near
  where sim >= min_similarity - case when same_actor then 0.03 else 0 end
    and not exists (select 1 from comparisons x where x.claim_a = near.a and x.claim_b = near.b)
  group by a, b, same_actor
  order by max(sim) + case when same_actor then 0.03 else 0 end desc, a, b
  limit max_pairs;
$$;
