# Development summary: WI-001-final-app

## Story_001: Register an account with a registration code
Branch: `story-001-registration` (stacked on `adf-setup` until PR #11 is merged). Date: 2026-11-28.

### Spike R1 (ADR002)
- **Result: positive.** The Supabase docs list the "Before User Created" hook on Free and Pro plans.
- The hook payload contains `user.user_metadata`, so the code sent with `signUp` reaches the hook.
- The ADR002 fallback (Edge Function) is not needed.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/004_registration.sql` | `private.registration_code` (single row, schema not exposed). `public.profiles` (display name, RLS: own row). Backfill of empty profiles for existing accounts. Hook `hook_check_registration_code` (BR-ACCOUNT-001, name 1-50). Trigger strips the code from the stored metadata (ADR002 con removed). Trigger creates the profile (DEC-005). **Applied to the hosted project.** |
| Types | `src/types/Auth.ts` | `RegistrationInput`; new `AuthFailureReason` values. |
| Utils | `src/utils/registrationValidation.ts` | Client field checks (name 1-50, email, password ≥ 8, code required). `EMAIL_PATTERN` is now shared with login. |
| Service | `src/services/authService.ts` | `signUp()` sends name + code as metadata. `signUpFailureReason()` maps errors and hides existing emails (AF-ACCOUNT-001). |
| State | `src/state/useAuthStore.ts` | `signUp` action (logged in on success). |
| UI | `app/register.tsx` (new), `app/login.tsx` | Create account screen; "Create account" button on login. |
| Tests | `src/utils/registrationValidation.test.ts`, `src/services/authService.test.ts`, `cypress/e2e/register.cy.ts` | 11 unit tests; 4 e2e tests. |
| Test infra | `package.json`, `cypress/support/commands.ts`, `cypress/e2e/login.cy.ts`, `cypress/e2e/apiaries.cy.ts` | jest-expo (ADR007, dev deps, `npm test`). New `cy.visitApp()` waits for React hydration. This fixes the existing login spec, which failed because Cypress typed before the dev bundle had hydrated the pre-rendered page. |
| Docs | `README.md` | Migration 004, dashboard steps, `npm test`, optional sign-up e2e. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 valid sign-up → logged in | `register.cy.ts` "creates an account…" (with `CYPRESS_REGISTRATION_CODE`) | Passing (e2e against the hosted DB) |
| 2 wrong code rejected, no account | Hook SQL test + `register.cy.ts` "rejects a wrong registration code" | Passing; DB check: no account created |
| 3 duplicate email → generic error | `signUpFailureReason` unit test | Unit-tested |
| 4 field validation | `registrationValidation.test.ts` + `register.cy.ts` field errors | Passing |
| 5 code not in bundle/repo | Not in the bundle. **Deviation by user decision (2026-11-28):** the README publishes the demo code `123456` so the lecturer can register | Not in the bundle; in the README on purpose |

### Verification run
- `npx tsc --noEmit`: OK.
- `npm test`: 11/11 passing.
- Cypress (web, port 8082):
  - register: 2 passing, 2 pending (wrong-code skipped until the hook is enabled, so it can't create a stray account; happy path needs the code).
  - login: 4 passing, 1 needing `CYPRESS_TEST_EMAIL`.
- SQL checks on the hook (in a rolled-back transaction):
  - missing or wrong code → 403;
  - empty name or 51 characters → 400;
  - 50 characters and a valid code → allowed.
- Supabase security advisors: no new findings from 004.

### Technical assumptions
- The hook error message (`invalid_registration_code`) reaches the client in `error.message`, per the Supabase docs ("propagates the error message to the client"). The unit test covers the mapping; the e2e wrong-code test confirms it once the hook is enabled.
- The registration code must be ≥ 6 characters (DB check). This is a technical guard, not a business rule.

### Final verification (2026-11-28, after the dashboard setup)
- The user enabled the hook, turned off "Confirm email", set the minimum password to 8 and set the code.
- Cypress against the hosted DB:
  - register 4/4;
  - login 5/5 (demo account);
  - apiaries 2/4. The 2 failures are pre-existing and unrelated to this story (see below).
- **Bug found and fixed:** the code still ended up in `raw_user_meta_data`, because Supabase Auth writes the metadata again with an UPDATE after the insert.
  - Fix: the strip trigger now also runs `before update of raw_user_meta_data`. Applied to the DB, and the existing row is cleaned.
  - A new sign-up is confirmed clean: no code stored, and the profile name is set.
- `npm test` 11/11, `tsc` OK.

### Open / risks
- Dashboard setup: done by the user.
- **The registration code `123456` is public in the README** (user decision). Anyone reading the repo can create an account, so BR-ACCOUNT-001 only keeps out people who haven't seen the README. Rotate the code (SQL in the README) to close registration again.
- Pre-existing failures in `apiaries.cy.ts` (lines 28, 57): `cy.contains('Owner')` and `cy.contains('No hives yet')` match a hidden copy on the apiary list behind the current screen, because the demo account already has apiaries. These are test-only issues, not caused by Story_001.
- Each happy-path e2e run creates a `cypress-<timestamp>@example.com` account; two exist now.
- With the hook enabled, creating users through the dashboard "Add user" may also be rejected. Use the app's sign-up instead.
- Pre-existing advisor warnings, not from this story: `public.rls_auto_enable()` is executable by `anon` (that function is not in the repo migrations); leaked-password protection is off (Pro feature).
- Port 8081 is used by another program on this PC. Cypress was run against 8082 with `--config baseUrl=http://localhost:8082`.
