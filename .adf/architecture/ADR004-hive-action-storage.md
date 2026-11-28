# ADR004: One hive-action table with typed JSON details; honey harvest in its own table

- Status: Accepted
- Analysis refs: ENT-003, ENT-005, CAP-006, CAP-007, CAP-010, DEC-003, OQ-015, BR-MOVE-004

## Context
There are six action types with different fields. A honey harvest is shown as a log entry (DEC-003), but it must survive deletion while logs do not (OQ-015), and it keeps the apiary and owner at harvest time (BR-MOVE-004).

## Options
1. One `hive_actions` table: `type` + `details jsonb`, with a check constraint per type validating the required keys.
2. One table per action type: strict columns, but the log needs a 5-way union and many more RLS policies.
3. One wide table with nullable columns per type: many nulls, which clashes with the "no null" project rule on the TS side.

## Decision
- Option 1 for `VARROA_TREATMENT`, `FEEDING`, `SUPER_CHANGE`, `INSPECTION` and `NOTE`.
  - On the TS side, a discriminated union `HiveAction` is parsed per type in the service, like `parseHive` today.
  - Rows of `hive_actions` are deleted together with their hive.
- `honey_harvests` is its own table:
  - Columns: `hive_id` with `on delete set null`, a snapshot of the hive name, `apiary_id` and apiary name, `owner_id`, date, kg, honey_type, lot_number. Unique `(owner_id, lot_number)`.
  - The hive log screen merges `hive_actions` and `honey_harvests` for that hive (a read-only merge in the service), so the user sees one log.
- Exact field formats per type are deferred to the stories (OQ-017).

## Consequences
- Adding an action type means adding an enum value and a check rule, not a new table.
- JSON details are validated twice: by the DB check and by the TS parser.
