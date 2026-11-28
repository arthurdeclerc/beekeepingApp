# ADR001: Business rules live in the database (RLS + RPC functions)

- Status: Accepted (2026-11-28)
- Work item: WI-001-final-app
- Analysis refs: NFR-SEC-001, BR-BATCH-001 (all-or-nothing), INV-HONEY-001..004, BR-MOVE-001..004, CAP-003

## Context
The app talks directly to Supabase (PostgreSQL) through `src/services`, and Row Level Security (RLS) already enforces the apiary roles. Several new actions change more than one row and must be atomic, or must check rules across apiaries:
- accept an invitation (update the invitation + insert a member);
- move a hive (update the hive + insert a location change; check the role in both apiaries and the name clash);
- batch action (N inserts, all or nothing);
- jarring (check the remaining kg + insert the jarring, its sources and its lines);
- lot number sequence per owner per year.

## Options
1. **Postgres functions (RPC, `security definer`) + RLS**: one call from the service, one transaction, rules on the server.
2. **Supabase Edge Functions (Deno/TypeScript)**: rules in TS on the server, but a new runtime to deploy and test.
3. **Client-side multi-step calls**: no atomicity, and a tampered client can skip the rules. Rejected (NFR-SEC-001).

## Decision
Option 1.
- Simple create, read, update and delete go through tables with RLS, like today.
- Multi-row or cross-apiary actions are Postgres functions called with `supabase.rpc(...)` from `src/services`.
- Each function checks `auth.uid()` and the role itself and raises a named error.
- `serviceError.ts` maps those errors to messages.

## Consequences
- Every rule runs on the server and cannot be skipped from the app.
- More SQL in the migrations. New migrations continue the numbered files (`004_...sql` and later) and are run in order in the SQL editor.
- Edge Functions stay out of the stack (no new runtime).
