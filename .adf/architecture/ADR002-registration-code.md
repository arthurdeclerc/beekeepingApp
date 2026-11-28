# ADR002: Registration code checked by a Supabase "before user created" auth hook

- Status: Accepted, to be validated by a spike (risk R1 in `architecture.md`)
- Analysis refs: CAP-001, BR-ACCOUNT-001, AF-ACCOUNT-001, ENT-009

## Context
Sign-up must fail unless the user enters the secret registration code. The code may never reach the app or the repo, and Arthur changes it in the database.

## Options
1. **Auth hook `before_user_created` (Postgres function)**:
   - The app calls `supabase.auth.signUp({ email, password, options: { data: { registration_code } } })`.
   - The hook compares the code with a row in a table in a non-exposed schema (`private.registration_code`) and rejects the sign-up otherwise.
   - Pro: no new runtime, and it cannot be bypassed because every public sign-up goes through the hook.
   - Con: the code the user typed is also stored in that user's metadata.
2. **Edge Function `register`**: checks the code and creates the user with the admin API (service key stays on the server).
   - Pro: the code is never stored.
   - Con: a new runtime, and public sign-up must be disabled.
3. **Check in the app**: rejected, because a client-side check can be skipped.

## Decision
Option 1. The stored metadata holds only the code that user typed in themselves, which is acceptable. Arthur rotates the code after it leaks.
- Disable "Confirm email" in Supabase Auth, because the analysis has no email delivery.
- Set a minimum password length in the Auth settings (OQ-020 decides the value).

## Consequences
- The hook must be enabled in the dashboard (Authentication > Hooks), next to running the migration.
- Fallback when the spike fails (hook unavailable on the plan, or the metadata is missing in the payload): option 2.

## Update 2026-11-28 (Story_001)
- Spike R1 passed: the hook is available on Free and receives `user_metadata`.
- The entered code is stripped from the user metadata by a trigger (on insert and update), so the stated con no longer applies.
- By the user's decision, the demo code is published in the README for the lecturer. Rotating it closes registration again.
