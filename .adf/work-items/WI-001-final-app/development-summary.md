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
  - apiaries 4/4 after the spec fix (see below).
- **Bug found and fixed:** the code still ended up in `raw_user_meta_data`, because Supabase Auth writes the metadata again with an UPDATE after the insert.
  - Fix: the strip trigger now also runs `before update of raw_user_meta_data`. Applied to the DB, and the existing row is cleaned.
  - A new sign-up is confirmed clean: no code stored, and the profile name is set.
- `npm test` 11/11, `tsc` OK.

### Open / risks
- Dashboard setup: done by the user.
- **The registration code `123456` is public in the README** (user decision). Anyone reading the repo can create an account, so BR-ACCOUNT-001 only keeps out people who haven't seen the README. Rotate the code (SQL in the README) to close registration again.
- Pre-existing failures in `apiaries.cy.ts`: **fixed** in a follow-up commit.
  - Hidden list text was matched → now `:visible`.
  - A field error was clipped by the scroll view → now `scrollIntoView`.
  - A Latin-1 byte for `·` → now UTF-8.
  - The full suite now passes: 13/13.
- Each happy-path e2e run creates a `cypress-<timestamp>@example.com` account; two exist now.
- With the hook enabled, creating users through the dashboard "Add user" may also be rejected. Use the app's sign-up instead.
- Pre-existing advisor warnings, not from this story: `public.rls_auto_enable()` is executable by `anon` (that function is not in the repo migrations); leaked-password protection is off (Pro feature).
- Port 8081 is used by another program on this PC. Cypress was run against 8082 with `--config baseUrl=http://localhost:8082`.

---

## Story_002: Change my display name in Settings
Branch: `story-002-display-name` (from `main` after PR #12). Date: 2026-11-29.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/005_profile_update.sql` | Update policy: only your own profile, and never an empty name (DEC-005). Column grant on `display_name` only. **Applied to the hosted project.** |
| Utils | `src/utils/displayName.ts` | `nameOrEmail`: shows the email when no name is set (AC2). |
| Utils | `src/utils/registrationValidation.ts` | `validateDisplayName`, now shared by sign-up and Settings. |
| Service | `src/services/profileService.ts` | `getMyDisplayName`, `updateMyDisplayName`. Rows are parsed, errors go through `toServiceError`. |
| State | `src/state/useAuthStore.ts` | `displayName`, `loadDisplayName`, `saveDisplayName`; `user.name` is kept in step; cleared on logout. |
| UI | `app/(app)/settings.tsx` (new), `app/(app)/index.tsx` | Settings screen (name field, "Others see you as", Saved / error). Settings icon next to Log out. |
| Tests | `src/utils/displayName.test.ts`, `cypress/e2e/settings.cy.ts` | 4 unit tests; 2 e2e tests. |
| Docs | `README.md` | Migration 005, roadmap. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 a saved name is shown as author afterwards | Stored in `profiles`, which Story_008 reads for authors. Shown in "Others see you as" now. e2e: save, reload, name kept | Passing. The author display itself arrives with Story_008 (no entries exist yet) |
| 2 an account without a name is shown by its email | `nameOrEmail` unit test; "Others see you as" uses it | Passing |
| 3 an empty name is rejected with a field error | Unit test + e2e field error. The server rejects it too (SQL test: 42501) | Passing |

### Verification
- `npm test`: 15/15. `tsc`: OK.
- Cypress (hosted DB, demo account): settings 2/2, apiaries 4/4, login 5/5.
- SQL, as the demo user (rolled back):
  - an empty name is rejected by RLS;
  - updating another user's profile changes 0 rows.
- Advisors: no new findings.

### Notes
- The e2e test leaves the demo account named **"Demo Beekeeper"**.
- Technical assumption: the current user's name lives in `useAuthStore` next to the session, not in a separate store, because it belongs to the signed-in user.
