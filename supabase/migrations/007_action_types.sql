-- HiveMind 007: varroa treatment, feeding, super change and inspection (Story_009, OQ-017, ADR004).
-- Run once after 006.

alter type public.hive_action_type add value 'varroa_treatment';
alter type public.hive_action_type add value 'feeding';
alter type public.hive_action_type add value 'super_change';
alter type public.hive_action_type add value 'inspection';

-- Is `d` a valid details object for this action type? Exactly these keys, nothing extra:
--   note:             {}
--   varroa_treatment: product, dose            text, 1-100 characters after trimming
--   feeding:          feed_type                sugar_syrup | fondant | honey | pollen | other
--                     amount                   number > 0 and <= 100, at most 2 decimals
--                     unit                     l | kg
--   super_change:     direction                added | removed
--                     count                    whole number 1-5
--   inspection:       queen_seen, brood_seen   true/false
--                     temperament              calm | nervous | aggressive
-- The type is compared as text, so this also works in the same transaction that adds the values.
create function public.hive_action_details_valid(action_type text, d jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  keys text[] := array(select k from jsonb_object_keys(d) as k order by k);
begin
  case action_type
    when 'note' then
      return d = '{}'::jsonb;

    when 'varroa_treatment' then
      return keys = array['dose', 'product']
        and jsonb_typeof(d -> 'product') = 'string'
        and jsonb_typeof(d -> 'dose') = 'string'
        and char_length(btrim(d ->> 'product')) between 1 and 100
        and char_length(btrim(d ->> 'dose')) between 1 and 100;

    when 'feeding' then
      if keys <> array['amount', 'feed_type', 'unit'] or jsonb_typeof(d -> 'amount') <> 'number' then
        return false;
      end if;
      return d ->> 'feed_type' in ('sugar_syrup', 'fondant', 'honey', 'pollen', 'other')
        and d ->> 'unit' in ('l', 'kg')
        and (d ->> 'amount')::numeric > 0
        and (d ->> 'amount')::numeric <= 100
        and (d ->> 'amount')::numeric = round((d ->> 'amount')::numeric, 2);

    when 'super_change' then
      if keys <> array['count', 'direction'] or jsonb_typeof(d -> 'count') <> 'number' then
        return false;
      end if;
      return d ->> 'direction' in ('added', 'removed')
        and (d ->> 'count')::numeric between 1 and 5
        and (d ->> 'count')::numeric = trunc((d ->> 'count')::numeric);

    when 'inspection' then
      return keys = array['brood_seen', 'queen_seen', 'temperament']
        and jsonb_typeof(d -> 'queen_seen') = 'boolean'
        and jsonb_typeof(d -> 'brood_seen') = 'boolean'
        and d ->> 'temperament' in ('calm', 'nervous', 'aggressive');

    else
      return false;
  end case;
end;
$$;

alter table public.hive_actions
  add constraint hive_actions_details_valid
  check (public.hive_action_details_valid(type::text, details));
