-- The counter table could grow without limit: a row was added for every new visitor address,
-- even once the day's allowance was gone. Now a row is written only when a check is allowed,
-- so a day can never hold more than per_day + 1 rows.

create or replace function public.take_check_slot(visitor text, per_visitor int, per_day int)
returns boolean
language plpgsql set search_path = public
as $$
declare total_used int; visitor_used int;
begin
  insert into check_usage (bucket) values ('all') on conflict do nothing;
  select used into total_used from check_usage where day = current_date and bucket = 'all' for update;
  if total_used >= per_day then return false; end if;

  select used into visitor_used from check_usage where day = current_date and bucket = visitor;
  if coalesce(visitor_used, 0) >= per_visitor then return false; end if;

  insert into check_usage (bucket, used) values (visitor, 1)
    on conflict (day, bucket) do update set used = check_usage.used + 1;
  update check_usage set used = used + 1 where day = current_date and bucket = 'all';
  return true;
end;
$$;
