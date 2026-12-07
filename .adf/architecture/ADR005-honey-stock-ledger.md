# ADR005: Honey stock as a ledger with a computed stock view

- Status: Accepted
- Analysis refs: ENT-006..008, CAP-011..014, INV-HONEY-003..004, INV-STOCK-001, BR-STOCK-001..003

## Decision
Nothing stores a running "stock" number. The stock is always derived from the records.
- **Tables:**
  - `jar_sizes`: owner_id, grams, unique per owner. The four defaults (250/450/500/1000) are seeded for every user at sign-up (trigger on `auth.users`, migration 019; Arthur, 2026-12-04: the defaults are there for everyone, who can change them in Settings).
  - `jarrings`: owner_id, date, honey_type, harvest_year.
  - `jarring_sources`: jarring_id, harvest_id, kg_used.
  - `jarring_lines`: jarring_id, grams, count.
  - `stock_removals`: jarring_id, grams, count, reason, removed_by, removed_at (Story_022, migration 023; owner, type and year come from the jarring).
- **Views:**
  - Remaining kg per harvest = `harvest.kg - sum(kg_used)`.
  - Stock per (owner, type, year, grams) = `sum(lines.count) - sum(removals.count)`; per jarring and size the same, which INV-STOCK-001 checks.
- **RPCs:**
  - `create_jarring(...)` checks INV-HONEY-003/004 inside one transaction, with a row lock on the source harvests.
  - `remove_jars(...)` checks INV-STOCK-001.
  - `next_lot_number(owner, year)` returns `YEAR-NN`. A trigger uses it on harvest insert; the lot number stays editable (unique constraint).
- **Access:** the owner sees all of their stock. A contributor+ member sees and handles harvests from apiaries where they are contributor+ (BR-STOCK-001/002).
- **Delete:** honey tables reference `owner_id`, not the apiary with cascade, so the stock survives deleting an apiary (BR-STOCK-003).

## Consequences
- Always correct and auditable: the history is the stock.
- Open questions change the shape, not the approach:
  - OQ-019: removal per jarring/lot would add a `jarring_id` to `stock_removals`. Decided by CR-003 (Arthur, 2026-12-05): removals are per jarring, so Story_022 adds `jarring_id`, and INV-STOCK-001 is checked per jarring and size.
  - OQ-024: how the per-apiary filter works for a mixed jarring.
