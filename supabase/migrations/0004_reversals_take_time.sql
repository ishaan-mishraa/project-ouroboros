-- An actor is compared with itself only across at least two days. Claims closer together are nearly
-- always two outlets covering one event in different words, which looked like an actor
-- contradicting itself. Disputes between two actors are not affected.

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
  order by max(sim) + case when same_actor then 0.02 else 0 end desc, a, b
  limit max_pairs;
$$;
