-- HiveMind 009: log one action for several hives of an apiary at once (Story_011, CAP-007).
-- Run once after 008.
--
-- security invoker: the caller's Row Level Security applies to every row, so read-only members
-- and non-members are rejected exactly like a single insert (BR-LOG-004). The function body
-- is one statement for the caller, so any failing row rolls back the whole batch (BR-BATCH-001).
-- Honey harvests are not hive_actions (ADR004), so they can never be logged in a batch (BR-BATCH-002).
create function public.log_batch_action(
  p_apiary uuid,
  p_hive_ids uuid[],
  p_type public.hive_action_type,
  p_action_date date,
  p_note text,
  p_details jsonb
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  selected integer := (select count(distinct id) from unnest(p_hive_ids) as id);
  inserted integer;
begin
  -- BR-BATCH-003: at least one hive.
  if selected = 0 then
    raise exception 'no_hives_selected';
  end if;

  -- Every selected hive must be a (visible) hive of this apiary.
  if (select count(*) from public.hives h where h.id = any (p_hive_ids) and h.apiary_id = p_apiary) <> selected then
    raise exception 'hive_not_in_apiary';
  end if;

  -- BR-BATCH-001: one entry per selected hive; field checks come from the table constraints.
  insert into public.hive_actions (hive_id, type, action_date, note, details)
  select distinct id, p_type, p_action_date, btrim(p_note), p_details
  from unnest(p_hive_ids) as id;

  get diagnostics inserted = row_count;
  return inserted;
end;
$$;

revoke execute on function public.log_batch_action(uuid, uuid[], public.hive_action_type, date, text, jsonb) from public, anon;
grant execute on function public.log_batch_action(uuid, uuid[], public.hive_action_type, date, text, jsonb) to authenticated;
