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

---

## Story_008: Log a note on a hive and view the hive log
Branch: `story-008-hive-log` (from `main` after PR #13). Date: 2026-11-30.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/006_hive_actions.sql` | Enum `hive_action_type` (`note`; Story_009 adds values). Table `hive_actions`: type, date (default today), note, `details` jsonb (ADR004), author (default and forced to `auth.uid()`, BR-LOG-001), with a check that a note can't be empty. RLS: members read (AC4); owner/admin/contributor insert (BR-LOG-004). Function `hive_log(hive)`: newest first, author name with email fallback (DEC-005), membership check inside. **Applied to the hosted project.** |
| Types | `src/types/HiveAction.ts` | `HiveAction`, `HiveActionType`, `NoteInput`. |
| Utils | `src/utils/hiveActionValidation.ts` | `todayIsoDate`, `isValidIsoDate`, `validateNote` (1-2000 characters). |
| Utils | `src/utils/apiaryPermissions.ts` | `canLogActions`. |
| Service | `src/services/hiveActionService.ts` | `getHiveLog` (RPC), `addNote`, `parseHiveAction`. |
| State | `src/state/useHiveActionStore.ts` | Log per hive; reloads after adding; reset on logout. |
| UI | `app/(app)/apiary/[id]/hive/[hiveId]/index.tsx` (new) | Hive screen: card, Edit hive (contributor+), Add entry (contributor+), log. |
| UI | `app/(app)/apiary/[id]/hive/[hiveId]/log/new.tsx` (new) | Note form (date defaults to today, note). |
| UI | `src/components/HiveActionCard.tsx` (new), `app/(app)/apiary/[id]/index.tsx` | Log entry card. Tapping a hive now opens the hive screen for every member (it used to go straight to edit, contributor+ only). |
| Tests | `src/services/hiveActionService.test.ts`, `src/utils/hiveActionValidation.test.ts`, `cypress/e2e/hiveLog.cy.ts`, `cypress/e2e/apiaries.cy.ts` | 10 new unit tests; new e2e spec; the hive edit test now goes via the hive screen. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 a note shows at the top with my name and the date | `hiveLog.cy.ts`: two notes, newest first, "by Demo Beekeeper"; SQL: `hive_log` returns the author name | Passing |
| 2 read-only sees the log, has no add button, and the server rejects an insert | Button hidden via `canLogActions`; SQL as a read-only member: log visible (1 row), insert rejected (42501) | Server verified in SQL. No e2e yet: inviting a second account arrives with Story_003/004 |
| 3 an empty note is rejected | Unit (`validateNote`), e2e field error, SQL check (23514) | Passing |
| 4 a member of another apiary cannot read the log | SQL as a non-member: `hive_log` 0 rows, table 0 rows | Passing |
| extra: the author can't be forged | SQL: insert with `author_id` → 42501 (no column grant) | Passing |

### Verification
- `npm test`: 25/25. `tsc` (app + Cypress project files): OK.
- Cypress (hosted DB): apiaries 4/4, hiveLog 1/1, login 5/5, register 4/4, settings 2/2: **16/16**.
- Advisors: the only new item is `hive_log` being callable by signed-in users. That is intended; the function checks membership itself.

### Technical assumptions / notes
- The date is a text field (YYYY-MM-DD, validated), so no date-picker dependency is added. Today's date is pre-filled.
- Authors that later delete their account are shown as "Former member" (`author_id` set to null on delete).
- `hive_log` shows co-members' **email** as author when they have no display name (DEC-005). Members can see each other's email this way.

---

## Story_009: Log varroa treatment, feeding, super change and inspection
Branch: `story-009-action-types` (stacked on Story_008, which is merged in PR #14). Date: 2026-11-30.

### Agreed limits (user, 2026-11-30)
- Varroa product and dose: free text, 1-100 characters.
- Feeding amount: > 0 and ≤ 100, at most 2 decimals.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/007_action_types.sql` | 4 enum values. `hive_action_details_valid(type, details)` checks exactly the allowed keys and values per type (OQ-017 + the limits above). Check constraint on `hive_actions`. **Applied to the hosted project.** |
| Types | `src/types/HiveAction.ts` | Discriminated union `ActionDetails` / `HiveAction` / `HiveActionInput`; `NoteInput` is replaced. |
| Service | `src/services/hiveActionService.ts` | `parseActionDetails` (per type, snake → camel), `toDetailsColumn`, `addAction` (replaces `addNote`). |
| Utils | `src/utils/hiveActionValidation.ts` | `validateActionForm` (all types, returns the typed input), `parseFeedAmount`, `parseSuperCount`. |
| Utils | `src/utils/hiveActionLabels.ts` (new) | Labels and `actionSummary` for the log card. |
| UI | `src/components/HiveActionForm.tsx` (+ `.styles.ts`, new) | One form: type chips, fields per type, optional note, one save button, date defaults to today. |
| UI | `src/components/ToggleChip.tsx` (+ `.styles.ts`, new) | Moved out of `HiveForm` unchanged, so both forms use it. |
| UI | `src/components/HiveActionCard.tsx`, `app/(app)/apiary/[id]/hive/[hiveId]/log/new.tsx`, `.../[hiveId]/index.tsx` | The card shows type label + summary; the screen uses the form; empty-state text updated. |
| State | `src/state/useHiveActionStore.ts` | `addAction`. |
| Tests | `src/services/hiveActionService.test.ts`, `src/utils/hiveActionValidation.test.ts`, `src/utils/hiveActionLabels.test.ts`, `cypress/e2e/hiveLog.cy.ts` | 34 unit tests in total; new e2e test for all 4 types including boundaries. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 each type saved and shown with its details | e2e: varroa, feeding, supers and inspection saved; summaries checked in the log | Passing |
| 2 invalid fields blocked in the form and rejected by the DB (missing product, amount ≤ 0, count 0/6) | Unit (form) + e2e (form errors) + 20 SQL cases on `hive_action_details_valid` (0, 6, 1.5, 100.01, 3 decimals, wrong types/keys → false; 1, 5, 100 → true) | Passing |
| 3 one screen, one save button, date defaults to today | `HiveActionForm`; e2e checks the date field | Passing |

### Verification
- `npm test`: 34/34. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **17/17**: apiaries 4, hiveLog 2, login 5, register 4, settings 2.

### Notes
- The DB check compares the type as text, so the enum values and the constraint can go in one migration.
- An existing entry's type and details can't be edited yet; that is Story_010.

### Follow-up fix in the same PR (2026-11-30): missing back button
- **Bug (reported by the user):** after a page refresh or a deep link, the apiary screen had no back button. The `(app)` stack then held only that one screen.
- **Fix:** `app/(app)/_layout.tsx` exports `unstable_settings = { initialRouteName: 'index' }`, so the apiary list is always underneath.
- **Test:** `apiaries.cy.ts` "keeps a back button after the page is reloaded" (reload → back → list). Reproduced first: the back link was missing before the fix and present after.
- Full Cypress suite: **18/18**. The local Cypress binary had to be reinstalled (`npx cypress install`) because its cache folder had been deleted outside the project.

---

## Story_010: Edit and delete log entries
Branch: `story-010-edit-log-entries` (from `main` after PR #15). Date: 2026-11-30.

### Decisions (user, 2026-11-30)
- BR-LOG-002 and BR-LOG-004 conflicted for an author who later became read-only. Decision: **read-only never edits**. Authors may manage their own entries only while contributor or higher.
- The **type of an entry is fixed** when editing; only date, details and note change. A wrong type means delete and log again.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/008_edit_hive_actions.sql` | `updated_at` + trigger. `can_manage_hive_action(author, hive)`: owner/admin always; author only as contributor. Update and delete policies use it. Column grant `update (action_date, note, details)` only, so type, hive and author can't change. `hive_log` now returns `can_manage`. **Applied to the hosted project.** |
| Types | `src/types/HiveAction.ts` | `canManage`. |
| Service | `src/services/hiveActionService.ts` | Parser reads `can_manage`; `updateAction`, `deleteAction` (0 rows → `forbidden`). |
| Utils | `src/utils/hiveActionValidation.ts` | `emptyActionForm`, `toActionForm` (entry → form). |
| State | `src/state/useHiveActionStore.ts` | `updateAction`, `deleteAction` (reload the log). |
| UI | `src/components/HiveActionForm.tsx` | `initialValues`, `isTypeLocked`, `submitLabel`. |
| UI | `src/components/HiveActionCard.tsx`, `.../[hiveId]/index.tsx` | Entries you may manage can be tapped ("tap to edit"). |
| UI | `app/(app)/apiary/[id]/hive/[hiveId]/log/[actionId]/edit.tsx` (new) | Edit form + delete with confirmation; a "can't change" screen otherwise. |
| Tests | `hiveActionService.test.ts`, `hiveActionValidation.test.ts` (round trip for all 5 types), `cypress/e2e/hiveLog.cy.ts`, `cypress/e2e/apiaries.cy.ts` | 36 unit tests; e2e edit + delete. The hive test's cleanup now checks that the apiary is really deleted (it used to leave test apiaries behind). |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the author edits and deletes their own entry | e2e: feeding 2 → 3.5 L, then deleted; SQL: contributor edits own (1 row) | Passing |
| 2 a contributor can't touch someone else's entry (no buttons; server rejects) | `can_manage` false → card not tappable, edit screen refuses; SQL: edit/delete other's entry → 0 rows | Passing (UI e2e with a second account follows with Story_003/004) |
| 3 owner and administrators edit/delete any entry | SQL: admin edits the owner's entry (1 row), owner deletes the contributor's entry (1 row) | Passing |
| extra: read-only never edits, the type can't change | SQL: read-only edit/delete own → 0 rows; `update type` → 42501 | Passing |

### Verification
- `npm test`: 36/36. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **19/19**.
- SQL role matrix (rolled back): see the AC table; `updated_at` changes on edit.

---

## Story_011: Log one action for several hives of an apiary at once
Branch: `story-011-batch-action` (from `main` after PR #16). Date: 2026-12-01.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/009_batch_actions.sql` | `log_batch_action(apiary, hive_ids, type, date, note, details)`, **security invoker**, so RLS applies per row. One statement → all or nothing (BR-BATCH-001). Rejects an empty selection (BR-BATCH-003) and hives of another apiary. Harvests are not `hive_actions` (ADR004), so they can't be batched (BR-BATCH-002). **Applied to the hosted project.** |
| Service | `src/services/hiveActionService.ts`, `src/services/serviceError.ts` | `logBatchAction`; `P0001` (rules raised by our functions) → `invalid`. |
| State | `src/state/useHiveActionStore.ts` | `logBatch` forgets the cached logs of the affected hives, so they reload. |
| UI | `app/(app)/apiary/[id]/batch.tsx` (new), `app/(app)/apiary/[id]/index.tsx` | Batch screen: hive chips, all ticked, untick possible, "x of y hives selected", the log form with "Log for N hives"; disabled with 0 selected. "Log for several hives" button for contributor+ when the apiary has hives. |
| UI | `src/components/StyledButton.tsx`, `src/components/HiveActionForm.tsx` | `disabled` / `isSubmitDisabled`. |
| Tests | `src/services/serviceError.test.ts` (new), `cypress/e2e/batch.cy.ts` (new) | Error mapping; e2e batch on 2 of 3 hives + disabled with none. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 N hives ticked → N entries, visible per hive | SQL: 3 hives → 3 entries; e2e: entries visible in hive A and B | Passing |
| 2 unticked hives get no entry | SQL: subset of 2 → the 3rd hive has 0; e2e: hive C "No entries yet" | Passing |
| 3 0 ticked → disabled, and the server rejects | e2e: button `aria-disabled`; SQL: empty → `no_hives_selected` | Passing |
| 4 failure → no hive gets an entry | SQL: invalid details (amount 0) → 23514 for the whole call; a foreign hive id → `hive_not_in_apiary` | Passing |
| 5 honey harvest not offered | Harvests are a separate table (ADR004); not an action type | By design |
| read-only blocked | SQL: read-only → 42501; no batch button (`canLogActions`) | Passing |

### Found and fixed along the way
- **Bug: an apiary could show twice** (seen as two identical chips in the apiary switcher). A list reload that finished while saving already contained the new apiary, and `createApiary` added it again. `useHiveStore.createHive` had the same race. Both now replace instead of append. Regression unit test: `src/state/useApiaryStore.test.ts`.
- **Flaky e2e on a slow connection:** `cypress.config.js` `defaultCommandTimeout` 4 s → 10 s (the specs use the hosted DB). Clicks after navigation now wait for the right screen; confirmations scroll into view; the reload test cleans up via its URL.

### Verification
- `npm test`: 40/40. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **20/20** (after Supabase responded normally again; earlier runs failed on 10+ s requests).

---

## Story_003: Owner invites a beekeeper to an apiary
Branch: `story-003-invite` (from `main` after PR #17). Date: 2026-12-01.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/010_invitations.sql` | `apiary_invitations` (email in lowercase with a format check, role never owner, status, unique pending per apiary + email). RLS: only the owner reads. `invite_beekeeper(apiary, email, role)` (security definer, because the member check needs `auth.users`) raises `not_owner` (42501), `already_member`, `already_invited`, `invalid_email`, `invalid_role`. No direct insert grant. **Applied to the hosted project.** |
| Types | `src/types/Invitation.ts` | `Invitation`, `InvitableRole`, `InvitationStatus`. |
| Service | `src/services/invitationService.ts`, `src/services/serviceError.ts`, `src/utils/errorMessages.ts` | `getPendingInvitations`, `inviteBeekeeper`, `parseInvitation`; reasons `already_member` / `already_invited` with their own messages. |
| Utils | `src/utils/invitationValidation.ts`, `src/utils/apiaryPermissions.ts` | `INVITABLE_ROLES`, `validateInviteEmail`, `canInvite` (owner). |
| State | `src/state/useInvitationStore.ts` | Pending per apiary; reload after inviting; reset on logout. |
| UI | `app/(app)/apiary/[id]/invite.tsx` (new), `app/(app)/apiary/[id]/index.tsx` | Invite form (email + role chips) and the pending list; "Invite beekeeper" button for the owner only. |
| Tests | `src/services/invitationService.test.ts`, `src/services/serviceError.test.ts`, `cypress/e2e/invite.cy.ts` | Parser, email validation, error mapping; e2e invite flow. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 invite → a pending invitation in the list | e2e: "New.Beekeeper@Example.com" as administrator shows as `new.beekeeper@example.com` / Administrator; SQL: stored lowercase, status pending | Passing |
| 2 the same email again → rejected | e2e error message; SQL `already_invited` (also with different case) | Passing |
| 3 a current member → rejected | e2e (owner's own email); SQL `already_member` | Passing |
| 4 non-owners: no option, and the server rejects | `canInvite` hides the button; SQL as administrator: `not_owner`, and sees 0 invitations | Passing (UI with a 2nd account follows in Story_004) |
| 5 an email without an account can be invited | e2e and SQL (`new.beekeeper@example.com` has no account) | Passing |
| extra: the owner role can't be invited | SQL `invalid_role`; DB check | Passing |

### Verification
- `npm test`: 45/45. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **21/21**.
- After the run: no test apiaries or invitations left (one `cypress-…` account from the sign-up test).
- Advisors: the only new item is `invite_beekeeper` being callable by signed-in users. That is intended; the function checks the owner role itself.

---

## Story_004: Invitee accepts or declines an invitation
Branch: `story-004-respond-invitation` (from `main` after PR #18). Date: 2026-12-01.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/011_respond_invitations.sql` | `responded_at`. `my_invitations()`: the caller's pending invitations matched on `auth.jwt()->>'email'`, with apiary name, role and inviter (name or email). `accept_invitation(id)`: locks the row, checks it is pending and for the caller's email, adds the member with the invited role, marks it accepted. `decline_invitation(id)`: marks it declined. Anything else → `invitation_not_found` (reveals nothing). **Applied to the hosted project.** |
| Types | `src/types/Invitation.ts` | `MyInvitation`. |
| Service | `src/services/invitationService.ts`, `src/services/serviceError.ts` | `getMyInvitations`, `acceptInvitation`, `declineInvitation`, `parseMyInvitation`; `getPendingInvitations` → `getOwnerInvitations` (pending + declined, AC3); `invitation_not_found` → `not_found`. |
| State | `src/state/useInvitationStore.ts` | `myInvitations`, `loadMine`, `accept` (reloads apiaries), `decline`. |
| UI | `src/components/InvitationCard.tsx` (new), `app/(app)/index.tsx` | "Invitations" block at the top of the home screen: apiary, "X invites you as <role>", Accept / Decline. Loads with the list and on pull-to-refresh. |
| UI | `app/(app)/apiary/[id]/invite.tsx` | The owner's list shows declined invitations with a "Declined" badge. |
| Tests | `src/services/invitationService.test.ts`, `src/services/serviceError.test.ts`, `cypress/e2e/respondInvitation.cy.ts` (new) | Parser + mapping; **two-account e2e**: invite before sign-up → register → accept + decline → the owner sees Declined. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 a pending invitation shows after login | e2e: the Invitations block shows both, "Demo Beekeeper invites you as contributor" | Passing |
| 2 accept → the apiary appears with the role, the invitation disappears | e2e: the apiary in the list, opens as Contributor, no invite button; SQL: member row with role, status accepted | Passing |
| 3 decline → gone, no access, the owner sees declined | e2e: the block disappears, the apiary is not listed, the owner's invite screen shows "Declined"; SQL: 0 member rows | Passing |
| 4 an invitation from before sign-up shows at the first login | e2e: invited first, then registered | Passing |
| 5 can't accept an invitation for another email | SQL: the owner accepts someone else's → `invitation_not_found`; a cancelled one → `invitation_not_found` | Passing |

### Verification
- `npm test`: 47/47. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **22/22**.
- After the run: only Garden, 0 invitations; `cypress-…` accounts are left by the sign-up tests (4).

---

## Story_005: Owner sees members and changes a member's role
Branch: `story-005-members` (from `main` after PR #19). Date: 2026-12-01.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/012_members.sql` | `apiary_members_overview(apiary)`: members with name (display name, else email), role and `is_me`, owner first; owner only (`not_owner`, 42501). `change_member_role(apiary, user, role)`: owner only, never the owner row (`owner_role_fixed`), never to owner (`invalid_role`), `member_not_found`. **Applied to the hosted project.** |
| Types / service / state | `src/types/Member.ts`, `src/services/memberService.ts`, `src/state/useMemberStore.ts` | `Member`, `getMembers`, `changeMemberRole`, `parseMember`; the store reloads after a change; reset on logout. |
| UI | `app/(app)/apiary/[id]/members.tsx` (new) | Members with a role badge and role chips (not on the owner row, "(you)" on your own row), "Invite beekeeper", and the invitations. |
| UI | `src/components/OwnerInvitationList.tsx` (new), `app/(app)/apiary/[id]/invite.tsx`, `app/(app)/apiary/[id]/index.tsx` | The invitation list is shared by the Invite and Members screens. The apiary screen has one **Members** button for the owner (it replaces "Invite beekeeper"; the invite screen is reached via Members). |
| Tests | `src/services/memberService.test.ts`, `cypress/e2e/members.cy.ts` (new), `cypress/e2e/invite.cy.ts`, `cypress/e2e/respondInvitation.cy.ts` | Parser; **two-account e2e** demote → no "Add hive"; the invite specs go via Members. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the owner sees every member with name and role | e2e: "Demo Beekeeper (you) · Owner", "Cypress Member · Contributor"; SQL overview | Passing |
| 2 contributor → read-only: can no longer add hives (server) | e2e: after the change the member sees "Read-only" and no Add hive button; SQL: insert hive → 42501 | Passing |
| 3 the owner row has no picker; the server rejects changing it | e2e: no role chips on the owner row; SQL `owner_role_fixed` | Passing |
| 4 non-owners don't see the role controls | e2e: the member has no Members button; the screen refuses non-owners; SQL `not_owner` for an administrator | Passing |
| extra: nobody becomes owner | SQL `invalid_role` | Passing |

### Verification
- `npm test`: 49/49. `tsc` app + Cypress: OK.
- Cypress (hosted DB): all 9 specs passed (23 tests). In the last full run, `login` and `members` hit a network error ("No connection", a request over 10 s). Both passed on the immediate rerun.
- The failed run left `Invite test apiary` and `Members test apiary` behind in the demo account (cleanup is at the end of each test).

---

## Story_006: Owner removes a member or cancels an invitation
Branch: `story-006-remove-member` (from `main` after PR #20). Date: 2026-12-01.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/013_remove_member.sql` | `remove_member(apiary, user)`: owner only, never the owner (`owner_cannot_be_removed`), `member_not_found`. `cancel_invitation(id)`: owner only, only pending, status `cancelled`. A cancelled invitation can't be accepted (`accept_invitation` takes pending only). **Applied to the hosted project.** |
| Service / state | `src/services/memberService.ts`, `src/services/invitationService.ts`, `src/state/useMemberStore.ts`, `src/state/useInvitationStore.ts` | `removeMember`, `cancelInvitation`; the stores reload afterwards. |
| UI | `src/components/ConfirmAction.tsx` (new) | A button that opens a confirmation with Yes / Keep and shows a server error. |
| UI | `app/(app)/apiary/[id]/members.tsx`, `src/components/OwnerInvitationList.tsx` | "Remove from apiary" on every non-owner member; "Cancel invitation" on pending invitations (Members screen only). |
| Tests | `cypress/e2e/removeMember.cy.ts` (new), `cypress/e2e/members.cy.ts` | Three-account e2e. The specs with helpers are now modules (`export {}`), so their helpers don't clash. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 after removal: the apiary is gone from the member's list, no data access | e2e: the removed member doesn't see it in the list and its URL shows no apiary; SQL: apiary 1 → 0 rows, hives 0 rows | Passing |
| 2 a cancelled invitation disappears and can't be accepted | e2e: cancelled before sign-up → no Invitations block after registering; SQL: accepting a cancelled invitation → `invitation_not_found` | Passing |
| 3 removing the owner is impossible | e2e: no remove button on the owner row; SQL: `owner_cannot_be_removed`; an administrator → `not_owner` | Passing |
| confirmation dialog | e2e: "Keep" keeps the member, "Yes, remove" removes | Passing |

### Verification
- `npm test`: 49/49. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **24/24** in one run.
- After the run: only Garden, 0 invitations; 7 `cypress-…` accounts from the sign-up tests.

---

## Story_007: Member leaves an apiary
Branch: `story-007-leave-apiary` (from `main` after PR #21). Date: 2026-12-01.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/014_leave_apiary.sql` | `leave_apiary(apiary)`: deletes only the caller's own membership; `owner_cannot_leave` (BR-MEMBER-005), `not_a_member`. **Applied to the hosted project.** |
| Service / state | `src/services/memberService.ts`, `src/state/useApiaryStore.ts` | `leaveApiary`; the store drops the apiary from the list. |
| Utils | `src/utils/apiaryPermissions.ts` | `canLeave` (everyone but the owner). |
| UI | `app/(app)/apiary/[id]/index.tsx` | "Leave apiary" with confirmation (`ConfirmAction`) for non-owners; afterwards back to the list. |
| Tests | `src/state/useApiaryStore.test.ts`, `cypress/e2e/leaveApiary.cy.ts` (new) | Store unit test; two-account e2e. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 after leaving: gone from my list, no access | e2e: back on the list without the apiary, its URL shows no apiary, the owner no longer sees the member; SQL: 1 → 0 rows | Passing |
| 2 the owner sees no leave option; the server rejects it | e2e: no leave button for the owner; SQL `owner_cannot_leave` | Passing |

### Verification
- `npm test`: 50/50. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **25/25** in one run.
- After the run: only Garden, 0 invitations; 6 `cypress-…` accounts from the sign-up tests.
- **Epic B (Shared apiaries) is complete** with this story.

## Story_012: Create a reminder and see an apiary's reminders
Branch: `story-012-reminders` (from `main` after PR #22). Date: 2026-12-01.

Decisions asked (2026-12-01): title 1-100 characters; any valid due date (a past date is overdue at once);
the list is a "Reminders" section above "Hives" on the apiary screen; each reminder shows its creator.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/015_reminders.sql` | `reminders` table: exactly one of `hive_id` / `apiary_id` (check), title 1-100, `created_by` = signed-in user. RLS: members read, contributor+ insert. `apiary_reminders(apiary)` returns the apiary's own reminders plus those of its current hives, with hive and creator names (security definer, membership check). A hive reminder only stores the hive, so it follows a moved hive (OQ-021). **Applied to the hosted project.** |
| Types | `src/types/Reminder.ts` | `Reminder`, `ReminderInput` (hive undefined = whole apiary). |
| Service | `src/services/reminderService.ts` | `parseReminder`, `getApiaryReminders`, `addReminder`. |
| State | `src/state/useReminderStore.ts`, `src/state/useAuthStore.ts` | Reminders per apiary, sorted; reset on logout. |
| Utils | `src/utils/reminderValidation.ts`, `src/utils/apiaryPermissions.ts` | `validateReminderForm`, `isOverdue`, `sortReminders` (overdue first); `canManageReminders` (contributor+). |
| UI | `src/components/ReminderCard.tsx`, `app/(app)/apiary/[id]/reminder/new.tsx`, `app/(app)/apiary/[id]/index.tsx`, `app/(app)/apiary/[id]/hive/[hiveId]/index.tsx` | Card with "Overdue" badge + red date; create form with "Whole apiary" or a hive (preselected from the hive screen); Reminders section on the apiary screen; the hive screen shows its own reminders. |
| Tests | `src/utils/reminderValidation.test.ts`, `src/services/reminderService.test.ts`, `cypress/e2e/reminders.cy.ts` (new), `cypress/support/commands.ts`, 7 existing specs | Unit tests; e2e for both targets, overdue order and read-only. New `cy.onScreen()` query: the longer apiary screen made `:visible` fail on scrolled-away elements, so the specs use it for the apiary name, members and delete buttons. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 a contributor creates a hive and an apiary reminder; both in the apiary list | e2e (owner); SQL: insert both, `apiary_reminders` returns both | Passing |
| 2 overdue reminders are marked and listed first | unit `sortReminders`, `isOverdue`; e2e: overdue hive reminder first with "Overdue" | Passing |
| 3 read-only members see the list but cannot create | e2e: read-only member sees the reminder, no add button; SQL: read-only and outsider insert → RLS error, outsider reads 0 rows | Passing |

### Verification
- SQL (rolled back): owner inserts both targets; read-only member reads both; read-only/outsider insert rejected (42501); both targets / blank / 101-character title rejected (23514); outsider reads 0.
- `npm test`: 58/58. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **27/27** in one run.
- Advisors: only the known warnings, plus `apiary_reminders` (our own security definer; checks membership).
- Not tested: Android (web only). No notifications yet: they come with Story_021 (ADR006).


---

## Story_013: Complete or delete a reminder
Branch: `story-013-complete-reminder` (from `main` after PR #23). Date: 2026-12-02.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/016_complete_reminders.sql` | `done_by`, `done_at` on `reminders` (done = `done_at` set). `reminder_apiary(hive, apiary)` helper. Delete policy contributor+ (AC2/AC3). `complete_reminder(id)`: contributor+ only (`not_allowed`, 42501), records the caller and the time, `reminder_not_found` when it doesn't exist or is already done. `apiary_reminders` now also returns `done_by_name` and `done_at`. **Applied to the hosted project.** |
| Types / service | `src/types/Reminder.ts`, `src/services/reminderService.ts` | `doneByName`, `doneAt`; `completeReminder`, `deleteReminder` (0 rows → `forbidden`). |
| Utils | `src/utils/reminderValidation.ts` | `splitReminders`: open (overdue first) and done (most recently finished first). |
| State | `src/state/useReminderStore.ts` | `completeReminder`, `deleteReminder` (reload afterwards). |
| UI | `src/components/ReminderCard.tsx`, `src/components/ReminderList.tsx` (new), the apiary and hive screens | Card: "Mark as done", "Delete reminder" (with confirmation), done state (greyed title, "Done" badge, "Done by … on …"). The list shows open reminders, then a "Done" section; both screens use it. |
| Tests | `src/services/reminderService.test.ts`, `src/utils/reminderValidation.test.ts`, `cypress/e2e/reminders.cy.ts` | Unit tests for the done fields and `splitReminders`; e2e: complete + delete, and read-only has no buttons. |
| Test fix | `cypress/support/commands.ts` + 5 specs | New `cy.acceptInvitation(name)`: clicks Accept and waits until the invitation card is gone. Before, specs waited for the apiary name, which the invitation card also shows, so they sometimes logged out before the accept had finished (`removeMember.cy.ts` failed that way once). |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 done records my name and the time and moves to the done section | e2e: "Done by Demo Beekeeper on …" under "Done", listed last; SQL: a contributor completes → `done_by_name` set; completing twice → `reminder_not_found` | Passing |
| 2 delete removes it for everyone | e2e: "Keep" keeps it, "Yes, delete" removes it; SQL: a contributor deletes 1 row | Passing |
| 3 read-only can't complete or delete | e2e: no Done/Delete buttons for the read-only member; SQL: read-only delete → 0 rows, complete → `not_allowed` | Passing |

### Verification
- `npm test`: 61/61. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **28/28** in one run (after the `acceptInvitation` fix).
- Advisors: only the known warnings, plus `complete_reminder` and `reminder_apiary` (own security-definer functions; `complete_reminder` checks the role; `reminder_apiary` only maps a hive to its apiary id and is needed by the delete policy).
- Not built: undoing "done" (not in the story). Not tested: Android (web only).

## Story_014: Get a follow-up reminder suggestion after logging
Branch: `story-014-reminder-suggestion` (from `main` after PR #24). Date: 2026-12-02. No migration.

Decisions asked (2026-12-02): the suggestion is the existing "New reminder" screen, pre-filled, with a
"Skip" button; titles per type: "Check varroa after treatment", "Check food stores", "Next inspection".

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Utils | `src/utils/reminderSuggestion.ts` (new) | `addDays` (calendar days over month/year/leap boundaries), `suggestFollowUp(type, date)`: 14/7/9 days + title, undefined for note and supers (BR-LOG-005). Story_015 will replace the fixed days with the user's defaults. |
| UI | `app/(app)/apiary/[id]/hive/[hiveId]/log/new.tsx`, `app/(app)/apiary/[id]/batch.tsx` | After saving a type with a follow-up, `router.replace` to the reminder screen with the suggestion (hive preselected; after a batch no hive, so ONE apiary reminder, BR-BATCH-004). Otherwise back as before. |
| UI | `app/(app)/apiary/[id]/reminder/new.tsx` | Accepts `title` / `dueDate` params: pre-fills the form, shows "Entry saved. Plan a follow-up reminder?" and a "Skip" button. Accept = "Save reminder"; the date (and title, target) can be changed first. |
| Accessibility fix | `src/components/ToggleChip.tsx`, `src/components/ApiarySwitcher.tsx` | react-native-web 0.19 ignores `accessibilityState`, so screen readers on web never heard which chip or apiary tab was chosen. Now `aria-checked` (chips) and `aria-selected` (tabs). Found while writing the e2e check for the preselected target. |
| Tests | `src/utils/reminderSuggestion.test.ts` (new), `cypress/e2e/reminderSuggestion.cy.ts` (new), `cypress/e2e/hiveLog.cy.ts`, `cypress/e2e/batch.cy.ts` | Unit tests; e2e for accept, change date, skip, no prompt, batch; the existing specs now press "Skip" after varroa/feeding/inspection. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 varroa on 2026-12-01 suggests 2026-12-15 | unit `suggestFollowUp`; e2e: date field shows 2026-12-15 | Passing |
| 2 accept creates the reminder on that hive; skip creates nothing | e2e: accept → hive reminder; change date → saved with the new date; skip after feeding → still 2 reminders | Passing |
| 3 batch feeding + accept → one apiary reminder | e2e: 2 hives fed on 2026-12-25 → one "Whole apiary" reminder on 2027-01-01 | Passing |
| 4 no prompt after a note or a super change | unit; e2e: back on the hive screen, no suggestion | Passing |

### Verification
- `npm test`: 64/64. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **30/30** in one run.
- No migration, so no SQL tests or new advisor findings.
- Not changed: `StyledButton` still sets `busy` via `accessibilityState` (also ignored on web; its disabled state does reach the DOM). Not tested: Android (web only).

## Story_015: Set my default follow-up days per action type
Branch: `story-015-reminder-defaults` (from `main` after PR #25). Date: 2026-12-03. No open questions:
the story fixes the range (1-365) and the defaults (14/7/9).

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/017_reminder_defaults.sql` | `reminder_defaults (user_id, action_type, days)`: only varroa/feeding/inspection, days 1-365 (check), `user_id` from the session. RLS: read/insert/update own rows only (AC3). No row = default. **Applied to the hosted project.** |
| Types | `src/types/Reminder.ts` | `FollowUpType`, `ReminderDefaults`. |
| Utils | `src/utils/reminderSuggestion.ts` | `DEFAULT_FOLLOW_UP_DAYS`, `FOLLOW_UP_TYPES`, `isFollowUpType`; `suggestFollowUp` takes the user's days; `parseFollowUpDays` and `validateFollowUpDays` (1-365, whole numbers). |
| Service | `src/services/reminderService.ts` | `parseReminderDefaults` (rows over 14/7/9), `getMyReminderDefaults`, `saveMyReminderDefaults` (one upsert for all three). |
| State | `src/state/useReminderStore.ts` | `defaults`, `loadDefaults`, `saveDefaults`; reset on logout. |
| UI | `src/components/ReminderDefaultsForm.tsx` (new), `app/(app)/settings.tsx` | "Follow-up reminders" section in Settings: three fields, one save. |
| UI | `app/(app)/apiary/[id]/hive/[hiveId]/log/new.tsx`, `app/(app)/apiary/[id]/batch.tsx` | Load the user's days on open and pass them to `suggestFollowUp`; if loading fails, 14/7/9 still apply. |
| Tests | `src/utils/reminderSuggestion.test.ts`, `src/services/reminderService.test.ts`, `cypress/e2e/reminderDefaults.cy.ts` (new) | Unit tests for bounds, validation, parsing and the suggestion with own days; e2e: 0/366 rejected, 10 saved and used for the next feeding suggestion. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 feeding set to 10 → next feeding suggestion 10 days later | unit `suggestFollowUp` with defaults; e2e: saved 10, reload keeps it, feeding on 2026-12-01 suggests 2026-12-11 | Passing |
| 2 0 and 366 are rejected | unit `parseFollowUpDays` (1 and 365 accepted); e2e error message; SQL check constraint (23514) | Passing |
| 3 another user keeps their own values | SQL: the other user sees only their own row and cannot write a row for someone else (42501) | Passing |

### Verification
- SQL (rolled back): upsert insert + update, bounds 1 and 365 OK, 0 / 366 / `note` rejected, per-user isolation.
- `npm test`: 69/69. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **31/31** in one run. The new spec sets feeding back to 7 days at the end.
- Advisors: nothing new (plain RLS, no security-definer function).
- **Epic D (Reminders) MVP is complete** with this story; only Story_021 (phone notification, nice-to-have) is left.
- Not tested: Android (web only).

## Story_017: Record a honey harvest on a hive
Branch: `story-017-honey-harvest` (from `main` after PR #26). Date: 2026-12-03.

Decisions asked (2026-12-03): kg 0 < x <= 100 with 2 decimals; after 99 the lot number continues
with 3 digits (2026-100); date, kg, honey type and lot number can be changed and a harvest can be
deleted, with the same rights as other log entries (Story_019 will lock jarred harvests); an edited
lot number must be YYYY-NN with the harvest year.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/018_honey_harvests.sql` | `honey_type` enum; `honey_harvests` (ADR004): `hive_id`/`apiary_id` `on delete set null` + name snapshots, `owner_id` = apiary owner at harvest time, kg 0-100 (2 decimals), lot `YYYY-NN` of the harvest year, unique per owner. Trigger `prepare_honey_harvest` (security definer) fills owner, snapshots, author and the next lot number under an advisory lock per owner (no `lpad`: it would cut 100 to "10"). RLS: owner or hive members read; contributor+ add; edit/delete via `can_manage_hive_action`. `hive_harvests(hive)` for the log. **Applied to the hosted project.** |
| Types | `src/types/HoneyHarvest.ts` (new) | `HoneyType`, `HoneyHarvest` (`type: 'honey_harvest'`), `HoneyHarvestInput`, `HiveLogEntry`. |
| Utils | `src/utils/honeyHarvestValidation.ts` (new) | Labels, `isValidLotNumber`, `validateHarvestForm` (kg reuses `parseFeedAmount`: the same 0-100 / 2-decimal rule), `toHarvestForm`, `mergeHiveLog`. |
| Service / state | `src/services/honeyHarvestService.ts`, `src/state/useHoneyHarvestStore.ts` (new), `src/state/useAuthStore.ts` | Parse, load, add, update, delete; reset on logout. |
| UI | `src/components/HoneyHarvestCard.tsx`, `src/components/HoneyHarvestForm.tsx`, `app/(app)/apiary/[id]/hive/[hiveId]/harvest/new.tsx`, `.../harvest/[harvestId]/edit.tsx`, the hive screen | "Add honey harvest" on the hive (contributor+); the log merges entries and harvests by date; a harvest card shows kg, type, lot and author; tap to edit or delete. A duplicate lot shows on the lot field. |
| Tests | `src/utils/honeyHarvestValidation.test.ts`, `src/services/honeyHarvestService.test.ts`, `cypress/e2e/honeyHarvest.cy.ts` (new), `cypress/e2e/reminderSuggestion.cy.ts` | Unit tests; e2e for a harvest, the next lot, bad kg and a duplicate lot. The Story_014 spec used `cy.contains(':visible', …).parents(…)`, which broke once the taller hive screen scrolled the card out of view; it now filters the on-screen cards. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 first harvest of the year 2026-01, next 2026-02, across the owner's apiaries | SQL: 2026-01 (Garden), 2026-02 (second apiary), 2027-01 for a new year, 2026-99 → 2026-100; e2e: the second harvest gets the next number | Passing |
| 2 harvest in the hive log with kg, type and lot | e2e: "18 kg summer honey · lot 2031-…", by Demo Beekeeper; unit `mergeHiveLog` | Passing |
| 3 changing a lot to an existing one is rejected | SQL 23505; e2e: "You already use this lot number" | Passing |
| 4 kg 0 or negative is rejected | unit (0, -1, 100.01, 3 decimals); SQL check (0 and 100.01); e2e for 0 | Passing |
| 5 after deleting the apiary the harvest still exists with the hive and apiary names | SQL: ids become null, names stay. Shown in the inventory once Story_020 exists. | Passing (DB) |

### Verification
- SQL (rolled back): AC1/AC5 above; duplicate lot 23505; lot with another year 23514; kg 0 and 100.01 23514; read-only insert 42501; read-only reads the harvest in the log but updates/deletes 0 rows and `can_manage` is false.
- `npm test`: 78/78. `tsc` app + Cypress: OK.
- Cypress (hosted DB): **32/32** in one run.
- Advisors: `prepare_honey_harvest` is a trigger function with execute revoked; `hive_harvests` is our own security definer with a membership check.
- Not tested: Android (web only). The e2e uses the year 2031 so it never takes a real lot number, and deletes its harvests before the apiary (harvests survive an apiary delete).

## Story_018: Manage my jar sizes
Branch: `story-018-jar-sizes` (from `main` after PR #27). Date: 2026-12-04.

Decision asked (2026-12-04): every user gets the defaults 250/450/500/1000 g from the start and can
change them in Settings. So they are seeded at sign-up instead of at the first own apiary
(ADR005 updated). Existing accounts were backfilled.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/019_jar_sizes.sql` | `jar_sizes` (owner_id from `auth.uid()`, grams > 0, primary key (owner, grams) = no duplicates). RLS: a user reads, adds and removes only their own sizes; no update grant. Trigger `users_seed_jar_sizes` (security definer, execute revoked) seeds the defaults at sign-up; backfill for existing users. **Applied to the hosted project.** |
| Utils | `src/utils/jarSizeValidation.ts` (new) | `validateJarSize`: whole number, > 0, not in the list yet, with a message per case. |
| Service / state | `src/services/jarSizeService.ts`, `src/state/useJarSizeStore.ts` (new), `src/state/useAuthStore.ts`, `src/services/index.ts` | `parseJarSizes`, load (sorted), add, remove (`not_found` when nothing was removed); reload after each change; reset on logout. |
| UI | `src/components/JarSizeList.tsx` (new), `app/(app)/settings.tsx` | "Jar sizes" under the follow-up days: the list with a remove button per size, and a field + "Add jar size". Remove has no confirmation: a size can be added again and stock keeps its grams. |
| Docs | `ADR005-honey-stock-ledger.md`, README | Seeding moment; roadmap and migration list. |
| Tests | `src/utils/jarSizeValidation.test.ts`, `src/services/jarSizeService.test.ts`, `cypress/e2e/jarSizes.cy.ts` (new), `cypress/e2e/settings.cy.ts` | Unit tests for validation and the parser; e2e for AC1-AC4; the Story_002 spec scrolls to "Saved." now that Settings is longer. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 a new owner sees 250/450/500/1000 g | SQL: sign-up trigger seeds them, every existing user has 4; e2e: a new `cypress-jars-…` account sees all four | Passing |
| 2 adding 330 g makes it available in jarring | SQL + e2e: 330 g is added and kept after a reload. Jarring offers the list once Story_019 exists. | Passing (list) |
| 3 a duplicate or 0 is rejected | unit (0, duplicate, decimals, signs, text); SQL 23505 and 23514; e2e for 500 and 0 | Passing |
| 4 after removing 450 g it is not offered; existing 450 g stock is still listed | SQL + e2e: 450 g is gone after a reload. Stock stays by design: jarring lines store the grams, not a link to `jar_sizes` (ADR005). Checked once Story_019/020 exist. | Passing (list) |

### Verification
- SQL (rolled back, as the demo owner): sees 250/450/500/1000; adds 330; removes 450; removing another user's sizes deletes 0 rows; duplicate 500 → 23505; 0 → 23514; insert with another `owner_id` → 42501; update → 42501. A new `auth.users` row gets the four defaults.
- `npm test`: 97/97. `tsc` app + Cypress: OK.
- Cypress (hosted DB): new spec 2/2; full suite 33/34. The one failure was `settings.cy.ts`: Settings now scrolls, and after clicking Save the "Saved." text sat above the view. Fixed with `scrollIntoView()`; Settings, jar size and follow-up day specs then 5/5.
- Not tested: Android (web only). AC2/AC4 for jarring and stock wait for Story_019/020.

## Story_019: Jar honey from one or more harvests
Branch: `story-019-jarring` (from `main` after PR #28). Date: 2026-12-04.

Decisions asked (2026-12-04):
- Start point: a honey button on the home screen opens "Jar honey" (it becomes the honey overview in Story_020).
- A harvest that is (partly) in jars can't be deleted; its kg can't drop below the kg used; its honey type and year stay fixed; the lot number stays editable.
- The jarring date is today by default and can be changed.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/020_jarrings.sql` | `jarrings`, `jarring_sources` (kg_used), `jarring_lines` (grams, count) per ADR005; owner-only read (Story_020 widens it), no direct writes. `create_jarring(date, sources, lines)` (security definer): checks the input shape, locks the source harvests `for update` in id order, then BR-STOCK-001 (42501), INV-HONEY-003 (`jarring_mixed`), INV-HONEY-004 (`over_remaining`), the owner's jar sizes (`unknown_jar_size`) and OQ-023 (`over_weight`). `jarrable_harvests()` (remaining kg > 0, with owner name), `jar_sizes_of(owner)` (the owner's sizes for someone who may jar their honey). Trigger `guard_jarred_harvest` for the edit rules. `hive_harvests` also returns `kg_used`. The harvest foreign key in `jarring_sources` is `deferrable initially deferred`: otherwise deleting an account failed (its harvests were deleted before the cascade removed its jarrings). **Applied to the hosted project** (as `020_jarrings` + `020_jarrings_deferred_harvest_fk`; the file has both). |
| Types / utils | `src/types/Jarring.ts`, `src/utils/jarringValidation.ts` (new) | `JarrableHarvest`, `JarringInput`; `canJarTogether`, `jarringTotals` (in whole grams, no float errors), `validateJarringForm`. |
| Service / state | `src/services/jarringService.ts`, `src/state/useJarringStore.ts` (new), `serviceError.ts`, `errorMessages.ts`, `useAuthStore.ts`, `services/index.ts` | Parse, load harvests, load an owner's sizes, create (reload after). New reason `over_remaining` for losing the race on a harvest. Reset on logout. |
| UI | `app/(app)/honey/jar.tsx` (new), `app/(app)/index.tsx` | Honey button on home. Jar screen: date, harvests as checkbox chips with kg left (after the first choice only those of the same owner/type/year), kg per chosen harvest, a jar count per owner jar size, an info line "In jars: x kg of y kg used · z kg not in jars", save → "Saved: n jars." and the new kg left. |
| Harvest lock | `src/types/HoneyHarvest.ts`, `honeyHarvestService.ts`, `honeyHarvestValidation.ts`, `HoneyHarvestForm.tsx`, `harvest/[harvestId]/edit.tsx` | `kgUsed` on a harvest; for a harvest in jars the form locks the honey type, checks kg >= used and the same year, and the edit screen shows "can't be deleted" instead of the delete button. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 lot 2026-01 (18 kg): 30 x 500 g from 15 kg leaves 3 kg; stock 30 jars summer 2026 500 g | SQL: remaining 3.00, line "500g x30 summer 2031"; unit; e2e: "3 kg left". The stock list itself is Story_020. | Passing |
| 2 more kg than remaining is rejected | SQL `over_remaining` (18.01 of 18); unit; e2e "Only 18 kg left in this harvest." | Passing |
| 3 heavier jars rejected; lighter allowed with the difference shown | SQL `over_weight` (31 x 500 g from 15 kg) and 4.5 kg from 5 kg saved; unit; e2e error text and "0.5 kg not in jars" | Passing |
| 4 summer + spring or two years can't be mixed | SQL `jarring_mixed` for both; unit; e2e: the spring lot disappears after choosing summer | Passing |
| 5 two harvests from different apiaries combine; the jarring lists both lots | SQL: sources "2031-01 Garden + 2031-02 SQL test apiary 019"; e2e: both kg left go down. Listing the lots in the stock is Story_020. | Passing |

### Verification
- SQL (rolled back): the AC cases above; outsider → 42501; contributor of the other apiary only sees and jars that harvest, sees the owner's jar sizes, reads no jarrings; read-only → 42501; duplicate harvest in the sources → `invalid_jarring`; unknown size 330 → `unknown_jar_size`; edit kg 14.99 below 15 used → `harvest_kg_below_used`; type or year change → `harvest_jarred`; kg down to exactly the used kg and a new lot number → allowed; delete → 23503; deleting an account with jarrings → everything gone.
- Concurrency (ADR005): `create_jarring` locks the harvests `for update`, so a second jarring waits and then sees the kg used by the first. Not tested with two live sessions (the SQL tool runs one session).
- `npm test`: 115/115. `tsc` app + Cypress: OK.
- Cypress (hosted DB): new spec 1/1 (own `cypress-jarring-…` account); full suite **35/35** in one run.
- Advisors: only the new RPCs `create_jarring`, `jarrable_harvests`, `jar_sizes_of` (our own security definer functions, each checks rights itself); the helpers `can_jar_honey`, `harvest_kg_used` and the trigger function are not callable.
- Not tested: Android (web only).

## Story_020: View the honey inventory
Branch: `story-020-honey-inventory` (from `main` after PR #29). Date: 2026-12-04.

Decisions asked (2026-12-04):
- Totals per owner: someone who sees honey of more than one owner, or of another owner, gets a heading per owner. With only their own honey there is no heading.
- The apiary filter applies to the totals and the jarrings. A mixed jarring counts whole (OQ-024).

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/021_honey_inventory.sql` | `honey_inventory()` (security definer): one row per visible jarring with owner name, lines and sources (lot, hive, apiary, kg used, deleted flags) as JSON. Visible: own jarrings, plus jarrings with a source harvest from an apiary where the caller is contributor+ (BR-STOCK-002); read-only members get nothing. The tables stay owner-readable only. **Applied to the hosted project.** |
| Types / utils | `src/types/Jarring.ts`, `src/utils/honeyInventory.ts` (new) | `Jarring`, `JarringSource`; `isMixed`, `apiaryFilterOptions` (deleted apiaries labelled, keyed by name), `filterByApiary`, `stockByOwner` (per owner → type/year/size; own first; newest year first). |
| Service / state | `src/services/jarringService.ts`, `src/state/useJarringStore.ts` | `parseJarring` (+ lines and sources), `getHoneyInventory`; `inventory` + `loadInventory` in the store, also reloaded after a jarring. |
| UI | `app/(app)/honey/index.tsx` (new), `app/(app)/index.tsx` | The home honey button now opens **Honey**: "Jar honey" button, apiary filter chips (when there is more than one apiary), stock per owner, and jarring cards (date, type/year, jars, one line per lot with hive, apiary and kg; "mixed" badge; "(deleted)" labels). Pull to refresh. |
| Tests | `src/utils/honeyInventory.test.ts`, `src/services/jarringService.test.ts`, `cypress/e2e/honeyInventory.cy.ts` (new), `cypress/e2e/jarring.cy.ts` | Unit tests for the aggregation, filter, mixed label and parser; e2e with owner, contributor and read-only accounts. The jarring spec now opens Jar honey via the Honey screen. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the owner sees the correct totals after jarrings | unit `stockByOwner`; e2e: 30 jars summer 2026 500 g, 18 jars 250 g. Removals are subtracted once Story_022 exists (`shortcut:` comment in `stockByOwner`). | Passing |
| 2 filter on apiary X shows only jarrings with a source from X; mixed labelled | unit `filterByApiary`/`isMixed`; e2e: filter on B leaves 1 card with "mixed" and only the 250 g total | Passing |
| 3 a contributor sees only stock linked to their apiaries; read-only sees nothing | SQL: contributor of B sees only the mixed jarring, reads 0 rows from the tables directly; read-only of C sees nothing; e2e: contributor sees 18 x 250 g under the owner's name and no 500 g; read-only sees "No jars yet" | Passing |
| 4 the drill-down shows lot numbers and hive names | e2e: "Lot 2026-01 · Hive A · Honey apiary A … · 15 kg"; SQL sources JSON | Passing |
| BR-STOCK-003 deleted apiary label | SQL: `apiary_id` null and `hive_deleted` true after deleting the apiary; e2e: filter "… (deleted)" and "Hive B (deleted) · … (deleted)" | Passing |

### Verification
- SQL (rolled back): as above, with three apiaries (Garden, a contributor apiary and a read-only apiary that is deleted afterwards).
- `npm test`: 126/126. `tsc` app + Cypress: OK.
- Cypress (hosted DB): new spec 1/1 (3 own `cypress-honey…` accounts); full suite **36/36** in one run.
- Advisors: only the new `honey_inventory` (our own security definer function with its own role check).
- Not tested: Android (web only).

## Story_016: Move a hive to another apiary with its history
Branch: `story-016-move-hive` (from `main` after PR #30). Date: 2026-12-04.

No open functional questions: OQ-005, OQ-006, OQ-021 and BR-MOVE-001..004 settle the rules. All history moves (done reminders too), because the log, harvests and reminders only store `hive_id`.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/022_hive_moves.sql` | `hive_moves` (snapshot of from/to apiary names, mover, time; RLS on, no client grants). `move_hive(hive, target)` (security definer): locks the hive, needs contributor+ in both apiaries (`not_allowed`, 42501), rejects the same apiary, a name clash fails on `unique (apiary_id, name)` (23505). `hive_locations(hive)`: the history with the mover's display name, for members of the hive's current apiary. `hive_harvests` also returns `harvested_in` (the harvest's own apiary name, only when it differs from the hive's current apiary). **Applied to the hosted project** (`022_hive_moves`, `022_hive_moves_harvested_in`). |
| Types / service / state | `src/types/Hive.ts`, `src/types/HoneyHarvest.ts`, `src/services/hiveService.ts`, `src/services/honeyHarvestService.ts`, `src/state/useHiveStore.ts` | `HiveMove`; `parseHiveMove`, `getHiveLocations`, `moveHive` (`duplicate` / `forbidden` errors); harvest `harvestedIn`; store `locationsByHive`, `loadLocations`, `moveHive` (reloads the hives of both apiaries and the history). |
| Utils | `src/utils/apiaryPermissions.ts` | `moveTargets(apiaries, current)`: the other apiaries where the user is contributor+ (BR-MOVE-001). |
| UI | `app/(app)/apiary/[id]/hive/[hiveId]/move.tsx` (new), `.../index.tsx`, `src/components/HoneyHarvestCard.tsx` | "Move hive" button (contributor+ here and at least one target), move screen with target chips; a name clash says "Rename the hive first". After the move the stack is reset and the hive opens in the target. The hive screen shows a "Locations" list (from → to, date, by). A harvest from before a move shows "Harvested in <apiary>". |
| Tests | `src/services/hiveService.test.ts` (new), `src/utils/apiaryPermissions.test.ts` (new), `src/services/honeyHarvestService.test.ts`, `src/utils/honeyHarvestValidation.test.ts`, `cypress/e2e/moveHive.cy.ts` (new), `cypress/e2e/reminders.cy.ts` | Parser, `moveTargets`, `harvested_in`; e2e with an owner and a member account. The reminders spec waits with `cy.onScreen` now. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the hive appears in the target with its log and open reminders; the history shows from → to, date and who | SQL: hive in the target, log 1, reminder still there, `hive_locations` "Garden -> Heide by Demo Beekeeper", today; e2e: note, reminder, "A → B" and "by Cypress Move Owner" on the hive in B | Passing |
| 2 a member of only the old apiary no longer sees the hive | SQL: hive, log, history and reminder rows 0 for that member; e2e: the member of A sees only Hive 2 and "Hive not found" on the old URL | Passing |
| 3 a name clash is blocked with "Rename the hive first" | SQL: 23505; e2e: Hive 2 to an apiary with a Hive 2 shows the message | Passing |
| 4 read-only in the target: no option, the server rejects | unit `moveTargets`; SQL: `not_allowed` (read-only in the target, and read-only in the source); e2e: contributor in A + read-only in B has no "Move hive" | Passing |
| 5 harvests still show their original apiary | SQL: `apiary_id`/`apiary_name` unchanged, `harvested_in` = Garden after the move (empty before); e2e: "Harvested in <A>" | Passing |

### Verification
- SQL (rolled back): happy move with log, reminder and harvest; old-only member; name clash; read-only in target; read-only in source; same apiary.
- `npm test`: 134/134. `tsc` app + Cypress: OK.
- Cypress (hosted DB): new spec 1/1 (own `cypress-move…` accounts, because harvests survive deleting an apiary); full suite 36/37 in one run: `reminders.cy.ts` waited for "Add entry", which the new "Move hive" button pushed below the scroll edge; fixed (`cy.onScreen`) and rerun 3/3, so **37/37**.
- Advisors: the new `move_hive` and `hive_locations` (our own security definer functions with their own role checks), and INFO `rls_enabled_no_policy` on `hive_moves` (intended: read only through `hive_locations`).
- Not tested: Android (web only); two moves of the same hive at the same moment (the row lock is in place).

## Story_023: Restyle the whole app with one consistent look
Branch: `story-023-restyle` (from `main` after PR #32). Date: 2026-12-05.

Decisions (Arthur, 2026-12-05): direction A "smoke and honey" (chosen from two mock-ups), and OQ-028 custom fonts. No migration (styling only).

### Design
- **Colour:** cool smoke-grey ground (`#ECEEEA`), white surfaces, ink text (`#1D2420`). Honey (`#F2B01E`) is kept for the main action on a screen only (primary button, + button), so "what to tap" stands out at the hive. A chosen chip or apiary is ink with white text: selection never looks like an action. Colours are named by role (`background`, `surface`, `text`, `textMuted`, `primary`, `selected`, `danger`, …) for Story_024's dark set.
- **Type:** Bricolage Grotesque Bold for screen titles, headings, card titles and button labels; Atkinson Hyperlegible (made for legibility) for all other text. Rule in `Text`: bold at size lg and up is a heading.
- **Shape:** flat (no shadows); radius follows hierarchy (badge 6, control 10, card 14, chip pill). The + button is a flat honeycomb cell, the one bold shape, matching the logo. An empty state is a dashed outline, like an empty frame.
- **Layout:** screen content is a centred column of max. 640 px, so a wide web window doesn't stretch buttons and cards.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Theme | `src/theme/theme.ts` | New role-named colours, `fonts`, `fontSize`, `spacing` (xs..xl), `radius` (sm..pill). The only place for colour values. |
| Fonts | `assets/fonts/*.ttf` + OFL licences, `app/_layout.tsx` | Three static font files (~190 KB) loaded with the installed `expo-font`; the app waits for them (or starts with the system font if loading fails). Status bar `dark` (the app is light-only until Story_024). |
| Primitives | `Text`, `Card`, `Badge` (+ new `Badge.styles.ts`), `InputField`, `EmptyState`, `Skeleton`, `Screen` | Text families per weight; cards 1 px hairline; badge text colour per variant; fields keep one border width in every state (no layout jump), outline 3:1; field labels the same size as chip-group labels; content column. |
| Components | `StyledButton`, `ToggleChip`, `ApiarySwitcher` (shares ToggleChip's chip styles), `Alert`, `FloatingActionButton`, `QueenColorDot` (+ `QueenColorDot.styles.ts`) | Primary honey / secondary grey outline; ink selection; hexagon + button (`MaterialCommunityIcons` from the installed `@expo/vector-icons`); queen dot style out of the component. |
| Screens | `app/**` (16 files), `src/components/layout.styles.ts` (new) | Inline `style={{ flex: 1 }}` / spacer moved to shared `layout.fill` / `layout.fabSpacer` (no `.styles.ts` in `app/`). Header titles in the display face. No texts, flows, role checks or `testID`s changed. |
| Web | `app/+html.tsx`, `public/manifest.json` | Browser theme colour from the theme / the new background. |
| Tests | `src/utils/contrast.ts` + `contrast.test.ts` (new), `cypress/e2e/batch.cy.ts`, `cypress/e2e/reminderSuggestion.cy.ts` | WCAG contrast ratio; every text pair of the palette ≥ 4.5:1, field outlines ≥ 3:1 (reused by Story_024 for the dark set). Two specs find the hive Save button with `cy.onScreen` instead of `:visible` (it now sits below the scroll edge); what they assert is unchanged. |
| Docs | `stories.md`, tracker, README roadmap, `screenshots/story-023/` | OQ-028 and the direction recorded; before/after screenshots at 375 px. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the same kind of element looks the same on every screen | All styling sits in the primitives and shared components; screens only use them. Visual pass at 375 px over login, register, apiaries, apiary, members, hive, hive edit, new entry (with a field error), batch, reminder, harvest, jar honey, settings. | Passing (manual) |
| 2 no colour values outside `theme.ts` | `grep` for `#hex` / `rgb(` in `app/` and `src/` (stories, tests and `queenColor.ts` data colours excepted): no hits. No `style={{` left. | Passing |
| 3 contrast ≥ 4.5:1 (3:1 large) and touch targets ≥ 48 px | `contrast.test.ts` (15 text pairs + field outline); buttons and fields 52 px, chips 48 px (were 40), + button 68 px | Passing |
| 4 fits 375 px; looks right on a wide window | Visual pass at 375 × 812 and 1280 × 800 (centred 640 px column) | Passing (manual) |
| 5 nothing behaves differently | `npm test` 152/152 and Cypress 37/37; no assertion changed (two selectors, see Tests) | Passing |

### Verification
- `npm test`: 152/152 (18 new contrast tests). `tsc` app + Cypress: OK.
- Cypress (hosted DB): full suite 34/37 in one run: `batch.cy.ts` and `reminderSuggestion.cy.ts` looked for the hive form's Save button with `:visible`, and the taller fields and chips put it below the scroll edge. Switched to `cy.onScreen` (same element, same click, same assertions; as in Story_016) and reran both: 3/3, so **37/37**.
- Not tested: Android (web only): fonts on the `.apk`, and whether the hexagon glyph sits centred on a real phone. Storybook stories not opened.
- Deviation: the story lists shadow tokens; the design is flat on purpose, so there are none (`theme.ts` says so). Splash screen and app icon keep the old cream background (out of scope).

## Story_024: Dark mode that follows the phone, with an override in Settings
Branch: `story-024-dark-mode` (from `main` after PR #33). Date: 2026-12-05.

Decisions (Arthur, 2026-12-05): OQ-029 the choice is remembered **per device** (AsyncStorage, no migration); `expo-system-ui` is added (see Deviations). No migration.

### Design
- **Dark set:** the same roles as the light set, on a smoke-green near-black ground (`#171D1A`) with slightly lighter surfaces (`#212824`), so cards still lift without shadows. Honey stays the same honey (`#F2B01E`, ink text on it), so the main action looks the same in both sets. Selection flips to light ink with dark text. Badges and success/danger use dark tinted grounds with light text.
- **How a component gets its colours:** `themedStyles((colors) => StyleSheet.create({...}))` in the `*.styles.ts` builds the light and the dark sheet once, at import, and returns a `useStyles()` hook that picks the active one. Components that pass a colour as a prop use `useColors()`. Switching costs nothing; no sheet is made per render.
- **Active scheme:** `resolveScheme(preference, systemScheme)` (pure, unit-tested): Light or Dark wins; System follows the phone, and anything other than `dark` counts as light.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Theme | `src/theme/theme.ts` | `colors` split into `lightColors` and `darkColors` (type `ColorPalette`, same role names). |
| Scheme | `src/theme/scheme.ts` (new) | `useActiveScheme`, `useColors`, `themedStyles`. Reads the system setting with `useSyncExternalStore` on RN `Appearance` (see Notes). |
| Choice | `src/types/Appearance.ts`, `src/utils/appearance.ts` (+ test), `src/services/appearanceStorage.ts`, `src/state/useAppearanceStore.ts` (all new) | `system` / `light` / `dark`; parsed from storage (unknown → System); stored under `hivemind.appearance`; reading never throws (falls back to System). |
| Settings | `src/components/AppearanceSetting.tsx` (+ `.styles.ts`), `app/(app)/settings.tsx` | "Appearance" with three radio chips (`appearance-system/light/dark`); applies at once; a failed save shows an error, the switch itself still happens. |
| Root | `app/_layout.tsx` | Loads the choice before the first screen (no flash in the wrong colours); status bar icons follow the set; `expo-system-ui` sets the root background. |
| Styles | All `*.styles.ts` with colours (Alert, ApiaryForm, HiveForm, StyledButton, ToggleChip, Badge, Card, EmptyState, InputField, Screen, Skeleton, Text, QueenColorDot) | Converted to `themedStyles`. `Badge.styles.ts` returns the sheet and the text colours; `dotStyle` takes the palette. |
| Components and screens | ~40 files in `src/components` and `app/**` | `colors.x` props now come from `useColors()`. Navigation header colours too. No texts, flows or `testID`s changed. |
| Divider | `src/components/primitives/Divider.tsx` + `Divider.styles.ts` (new) | Had no colour, so it was invisible; now a hairline in `border`. |
| Honey | `app/(app)/honey/index.tsx` | The jarring card had no inner padding (text against the edge, seen by Arthur). Now padded like every other card, with the honey type as title and the date small on the right, as on the harvest card. |
| Logo | `assets/logo-dark.png` (new), `src/components/Logo.tsx` | The logo's dark lettering was unreadable on the dark ground; a copy with light lettering is used in dark. |
| Web | `app/+html.tsx` | Page background and browser theme colour follow `prefers-color-scheme` before the app loads. |
| Dependency | `package.json` | `expo-system-ui ~4.0.9` (`npx expo install`). |
| Tests | `src/utils/appearance.test.ts` (new), `src/utils/contrast.test.ts`, `cypress/e2e/appearance.cy.ts` (new) | Choice logic; the contrast rules now run for both sets; e2e for override, persistence and System. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 System + dark phone → dark; follows a switch without a restart | `appearance.cy.ts` "System is the default…" (emulated `prefers-color-scheme` dark, then light while the page stays open); `resolveScheme` unit tests | Passing (web) |
| 2 dark phone + Light → light, also after a restart | `appearance.cy.ts` "Dark and Light override…" (reload with the system on dark) | Passing (web) |
| 3 light phone + Dark → dark, also after a restart | `appearance.cy.ts` "Dark and Light override…" | Passing (web) |
| 4 System again → follows the phone | `appearance.cy.ts` "System is the default…" (Light, then System on a dark system) | Passing (web) |
| 5 dark: text ≥ 4.5:1, no light-only element | `contrast.test.ts` over the dark set (15 text pairs + field outline ≥ 3:1); visual pass in dark at 375 px over login, apiaries, apiary, members, hive, hive edit, batch, honey, jar honey, settings | Passing |

### Verification
- `npm test`: 174/174 (22 new: choice logic and the dark contrast set). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `appearance.cy.ts` 2/2; full suite **39/39** in one run.
- Browser pane: with System, switching the emulated scheme dark ↔ light while on Settings repaints chips, fields and text without a reload.
- Not tested: Android (web only): the status bar icons, `expo-system-ui` and the phone's own dark-mode switch need a manual check on the `.apk`.

### Notes and deviations
- **New dependency `expo-system-ui`** (Arthur, 2026-12-05), against the story's "no new dependency": without it Android ignores `userInterfaceStyle` in a build, and the root view behind the screens stays white.
- **`useSyncExternalStore` instead of `useColorScheme`:** on web, react-native-web's `useColorScheme` keeps a copy per component and re-subscribes on every render; components that re-rendered during a switch missed it and kept the old colours (seen on chips and fields). Reading `Appearance.getColorScheme()` through `useSyncExternalStore` can't go stale.
- **Cypress:** `Cypress.automation(...)` runs when it is called, not in the command queue, so the spec calls it inside `cy.then`; otherwise every emulation of a test happens at once, before the first visit.
- Splash screen and app icon stay light (out of scope).

## Story_028: See what a role may do when picking it
Branch: `story-028-role-explanation` (from `main` after PR #35). Date: 2026-12-05. Source: user feedback round 1 (CR-005). No migration (UI only).

Decision (Arthur, 2026-12-05): the explanation shows on the invite screen and on the members screen.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Texts | `src/utils/apiaryPermissions.ts` | `ROLE_EXPLANATIONS` per invitable role, next to `ROLE_LABELS` and the permission checks they describe, so a rule change and its text sit together. |
| Invite | `app/(app)/apiary/[id]/invite.tsx` | The chosen role's explanation right below the role chips (`invite-role-explanation`). |
| Members | `app/(app)/apiary/[id]/members.tsx` | Below each member's role picker, the explanation of their current role (`member-<name>-role-explanation`); not for the owner, who has no picker. |
| Tests | `src/utils/apiaryPermissions.test.ts`, `cypress/e2e/invite.cy.ts`, `cypress/e2e/members.cy.ts` | Every invitable role has its own text; the text follows the chosen role on both screens. |

The texts, checked against the analysis role table, BR-LOG-003/004, BR-MEMBER-001 and BR-STOCK-002:
- Administrator: everything a contributor can, and also edit the apiary and change or delete anyone's log entries; can't invite or manage members.
- Contributor: add and edit hives, log actions, manage reminders, harvest and jar honey; only change their own log entries.
- Read-only: view the apiary, its hives, log and reminders; can't change anything and doesn't see the honey stock.

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 invite: explanation below the choice, changes with the role | `invite.cy.ts` (contributor default, read-only, administrator) | Passing |
| 2 members: explanation of the selected role per member | `members.cy.ts` (contributor, then read-only after the change) | Passing |
| 3 readable by screen readers | Plain `Text` right after the radio chips, no icon or colour only | Passing (by construction) |

### Verification
- `npm test`: 175/175 (1 new). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `invite.cy.ts` + `members.cy.ts` 2/2; full suite **39/39** in one run.
- Visual check of the invite screen in the browser pane.
- Not tested: Android (web only), and a real screen reader.

## Story_027: Stay logged in on my phone until I log out
Branch: `story-027-stay-logged-in` (from `main` after PR #36). Date: 2026-12-05. Source: user feedback round 1 (CR-004). No migration.

Input (Arthur, 2026-12-05): users notice it "after a while not using the app".

### Cause
After a while unused, the access token (1 hour) has expired, so at start-up supabase-js first renews it. When that fails because there is no network yet (phone just woken, no coverage at the hive), supabase-js keeps the session in storage, but reports the start-up session (`INITIAL_SESSION`) as missing. `watchSession` turned that into "logged out", so the app showed the login screen. Users then logged in again, which looks like being logged out. Verified with `session.cy.ts`: it fails on the old `watchSession` (login screen) and passes with the fix.

Also found while looking, and fixed (AC4): the native session storage (`secureStorage.ts`) deleted the old session before writing the new one on every token refresh. If the app stopped in between, or something read the session at that moment, there was no session.

Checked and fine: supabase-js keeps the session on network errors during a refresh and only removes it when the server refuses the refresh token. The app itself only logs out through the logout button.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Session events | `src/services/authService.ts` | `watchSession`: a missing start-up session falls back to the user of the session still stored on the device (`parseStoredUser`); supabase-js renews the token once the network is back. Every other event works as before; `SIGNED_OUT` (own logout, or the server refusing the refresh token) still logs out. A later event wins over a running lookup. |
| Storage key | `src/services/supabaseClient.ts` | `SESSION_STORAGE_KEY`, the key supabase-js already used by default, written out so `authService` can read it. Same value, so nobody is logged out by the update. |
| Native storage | `src/services/secureStorage.ts` | Each save writes the chunks under a new generation, then switches the pointer (`<key>.chunks` = `generation:count`), then deletes the old chunks. Operations run one at a time. The old format (pointer = count) is still read and moves to the new format on the next save, so an app update keeps users logged in. |
| Tests | `src/services/secureStorage.test.ts` (new), `src/services/authService.test.ts`, `cypress/e2e/session.cy.ts` (new) | Interrupted save, read during a save, old format, damaged chunks; stored-user parsing and the start-up fallback; e2e with an expired token and a failing, then working, refresh. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 still logged in the next day (expired token) | `session.cy.ts` (expired stored token, refresh succeeds, apiaries load) | Passing (web) |
| 2 no logout without network; data loads once online | `session.cy.ts` (refresh fails with a network error: stays on the apiaries screen); `authService.test.ts` (start-up fallback) | Passing (web) |
| 3 logout still logs out, also after a restart | `session.cy.ts` (logout, reload stays on login); `authService.test.ts` (`SIGNED_OUT` with a stored session) | Passing |
| 4 killed while saving: still logged in | `secureStorage.test.ts` (interrupted save keeps the previous session; reads during a save never see "no session") | Passing (unit) |

### Verification
- `npm test`: 191/191 (16 new). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `session.cy.ts` 1/1; on the old `watchSession` it fails on the login screen (checked, then restored); full suite 37/40 in one run: the Metro dev server ran out of memory before the last two specs (`session.cy.ts`, `settings.cy.ts`), which then had no server; after a restart both passed (3/3), so **40/40**.
- Not tested: Android. To check on the `.apk`: log in, leave the app for more than an hour (or a night), open it in airplane mode (should stay on the apiaries, with "No connection" for the data), then with network (data loads after pulling down or opening a screen).

### Notes
- While offline at start-up, data screens show their usual connection error; they load again by pulling down or opening a screen once the network is back. No automatic reload was added.
- `shortcut:` in `secureStorage.ts`: if the app stops right after the pointer switch, the old chunks stay behind (a few KB, unused).


## Story_022: Remove jars from a jarring (sold, given away, ...)
Branch: `story-022-remove-jars` (from `main` after PR #37). Date: 2026-12-07. Source: user feedback round 1 (CR-003). Migration `023_jar_removals.sql`.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/023_jar_removals.sql` | `stock_removals` (ADR005) with `jarring_id`, `grams`, `count`, `reason` (enum sold/gift/own_use/broken), `removed_by`, `removed_at`. `remove_jars` RPC: locks the jarring row, checks the role, the size and INV-STOCK-001 per jarring and size. `can_manage_jarring` (owner, or contributor+ of a source apiary) now decides both who sees a jarring in `honey_inventory` and who may remove jars, so the two can't drift apart. `honey_inventory` also returns each jarring's removals (who: display name, email, or "Former member"). |
| Types | `src/types/Jarring.ts` | `RemovalReason`, `JarRemoval`, `JarRemovalInput`; `Jarring.removals`. |
| Service | `src/services/jarringService.ts`, `serviceError.ts`, `src/utils/errorMessages.ts` | `parseRemoval` (in `parseJarring`), `removeJars`; new reason `over_stock` with its own message (someone took the jars first). |
| State | `src/state/useJarringStore.ts` | `removeJars`: reloads the inventory afterwards, and also after `over_stock` so the form shows what is really left. |
| Logic | `src/utils/honeyInventory.ts`, `src/utils/jarRemovalValidation.ts` (new) | `jarsLeft` (lines minus removals per size); `stockByOwner` counts the jars left (replaces the `shortcut:`). Form validation, reasons and labels. |
| UI | `src/components/JarRemovalForm.tsx` (new), `app/(app)/honey/index.tsx` | Per jarring: "29 of 30 × 500 g left", its removals ("1 × 500 g sold · by … on …") and "Remove jars" while jars are left. The form: a size chip per size with jars left (pre-chosen when there is one), count (starts at 1), reason chips. |
| Tests | `jarRemovalValidation.test.ts` (new), `honeyInventory.test.ts`, `jarringService.test.ts`, `serviceError.test.ts`, `cypress/e2e/removeJars.cy.ts` (new) | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 remove 1 of 30 as sold: 29 in the jarring and the totals | SQL (rolled back); `honeyInventory.test.ts` (`jarsLeft`, `stockByOwner` with removals); `removeJars.cy.ts` | Passing |
| 2 more than left in that jarring rejected, also when another jarring of the same type/year/size has jars | SQL: second jarring with 6 × 500 g, removing from the empty one → `over_stock`; `jarRemovalValidation.test.ts`; `removeJars.cy.ts` (30 of 29) | Passing |
| 3 the removal is listed with reason, who and when | SQL (`honey_inventory.removals`); `jarringService.test.ts`; `removeJars.cy.ts` | Passing |
| 4 read-only: no button, RPC refuses | SQL: read-only member and non-member → `not_allowed`, read-only sees 0 jarrings; contributor may. No button: read-only members get no jarrings at all (`honeyInventory.cy.ts`, Story_020) | Passing |

### Verification
- SQL (hosted, each in `begin; … rollback;`, as the demo owner and as a second account): happy path 1 + 29 (exactly to 0); `over_stock`; `unknown_jar_size` (250 g on a 500 g jarring); `invalid_removal` (count 0); roles as above; a contributor can't read `stock_removals` directly (0 rows), only through `honey_inventory`.
- `npm test`: 209/209 (26 suites). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `removeJars.cy.ts` 1/1; full suite **41/41** in one run.
- Advisors: only the known ones (`remove_jars` is one of our own security-definer RPCs; it checks the role itself).
- Not tested: two removals at the very same moment (the row lock on the jarring, as in `create_jarring`, ADR005, is not exercised by a concurrent test); Android.

### Notes
- A removal is always taken "now"; there is no removal date field (the story asks for who and when).
- Stock rows that reach 0 jars still show "0 jars".
- Undoing or editing a removal is Story_026; deleting a jarring with removals will be refused by Story_025.

## Story_025: Edit or delete a jarring
Branch: `story-025-edit-jarring` (from `main` after PR #38). Date: 2026-12-07. Source: user feedback round 1 (CR-003). Migration `024_edit_jarrings.sql`.

Decision (Arthur, 2026-12-07, OQ-030): the harvests of a jarring stay; only the kg per harvest changes. To use other harvests, delete the jarring and jar again.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/024_edit_jarrings.sql` | `update_jarring` (date, kg per source, jar lines; a size left out is dropped) and `delete_jarring`. Both lock the jarring first (like `remove_jars`), then the harvests in id order (like `create_jarring`), so they wait for each other and can't deadlock. Same checks as jarring: kg ≤ kg left + what this jarring used, jar weight ≤ kg used, the owner's sizes (or a size the jarring already has). New: same harvests only (OQ-030), no size below its removed jars (`below_removed`), no delete while removals exist (`jarring_has_removals`). Roles: `can_edit_jarring` = the caller may jar every source harvest (as `create_jarring` asks). `honey_inventory` adds per source the harvest id and the kg left on it, and per jarring `can_edit`. |
| Types / service | `src/types/Jarring.ts`, `src/services/jarringService.ts`, `serviceError.ts`, `src/utils/errorMessages.ts` | `harvestId`, `kgLeft`, `canEdit`; `updateJarring`, `deleteJarring`; reason `has_removals` with its own message. |
| State | `src/state/useJarringStore.ts` | `updateJarring`, `deleteJarring`; both reload the inventory. |
| Logic | `src/utils/jarringValidation.ts` | `validateJarringForm` now takes only what it checks of a harvest (`HarvestLimits`), so the edit form reuses it. `toJarringForm`, `validateJarringEdit` (kg limit = kg left + kg this jarring used; no size below its removed jars). |
| UI | `app/(app)/honey/jarring/[jarringId].tsx` (new), `app/(app)/honey/index.tsx` | Edit screen in the style of the jar screen: date, kg per harvest (with the kg left), jars per size (owner's sizes plus the jarring's), the same totals line; delete with confirmation, or a text "undo those removals first" when jars were removed. "Edit jarring" on a card when `canEdit`. |
| Tests | `jarringValidation.test.ts`, `jarringService.test.ts`, `honeyInventory.test.ts`, `serviceError.test.ts`, `cypress/e2e/editJarring.cy.ts` (new) | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 30 → 28 × 500 g shows 28 in the stock | SQL; `validateJarringEdit`; `editJarring.cy.ts` | Passing |
| 2 15 → 14 kg gives 1 kg back; more than left and too heavy jars rejected | SQL (kg left 3 → 4 after the edit; exactly 18 kg allowed, 18.01 `over_remaining`; `over_weight`); unit; Cypress (too heavy rejected; 4 kg left after the edit and a delete) | Passing |
| 3 delete gives the kg back and removes the jars | SQL (2 kg back); Cypress (second jarring deleted: 1 card, 28 jars, 4 kg left) | Passing |
| 4 delete with removals refused; size below removed refused | SQL (`jarring_has_removals`, `below_removed`); unit; Cypress (no delete button but the text; count 1 with 2 removed rejected) | Passing |
| 5 read-only can't edit or delete | SQL (read-only member: update and delete `not_allowed`; contributor of the source apiary may edit); read-only members get no jarrings at all (Story_020) | Passing |

### Verification
- SQL (hosted, each in `begin; … rollback;`, as the demo owner and a second account): all rules above, plus another harvest swapped in → `invalid_jarring` (OQ-030). The helper functions (`can_edit_jarring`, `lock_jarring_for_edit`) can't be called by `anon` or `authenticated`; the two RPCs only by `authenticated`.
- `npm test`: 217/217. `tsc` app + Cypress: OK.
- Cypress (hosted DB): `editJarring.cy.ts` 1/1; full suite **42/42** in one run.
- Not tested: an edit and a removal or jarring at the very same moment (the locks); Android.

### Notes
- The kg limit per harvest in the form uses the kg left when the Honey screen was loaded; when someone used the honey in between, the server refuses with the "jarred by someone else" message.
- A mixed jarring that a user sees through one apiary but can't jar from all its harvests shows no "Edit jarring" (as for jarring itself); that user can still remove jars (Story_022).

## Story_026: Edit or undo a jar removal
Branch: `story-026-edit-removal` (from `main` after PR #39). Date: 2026-12-08. Source: user feedback round 1 (CR-003). Migration `025_edit_jar_removals.sql`.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `supabase/migrations/025_edit_jar_removals.sql` | `update_jar_removal` (count, reason; the size stays) and `delete_jar_removal` (undo). Both lock the removal's jarring like `remove_jars` (helper `lock_removal_jarring`, not callable by users) and use the same roles (`can_manage_jarring`). INV-STOCK-001: a new count ≤ the jars of that size minus the jarring's other removals of it. |
| Service | `src/services/jarringService.ts`, `serviceError.ts` | `updateJarRemoval`, `deleteJarRemoval`; `removal_not_found` maps to `not_found` ("This item no longer exists"). |
| State | `src/state/useJarringStore.ts` | `updateJarRemoval`, `deleteJarRemoval`. The reload-after-change (and the reload on `over_stock`) of `removeJars` is now one local `changeStock`, used by all three. |
| Logic | `src/utils/jarRemovalValidation.ts` | `removalLimits`: a new removal gets the sizes with jars left; a changed removal only its own size, with the jars left plus its own count. The form validation is reused unchanged. |
| UI | `src/components/JarRemovalForm.tsx`, `app/(app)/honey/index.tsx` | The remove form takes an optional removal: then it shows its size as text (no chips), starts with its count and reason, and saves the change. On the card each removal gets "Change", which opens that form with "Undo removal" (confirmation). One form is open per card at a time. |
| Tests | `jarRemovalValidation.test.ts`, `serviceError.test.ts`, `cypress/e2e/editRemoval.cy.ts` (new) | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 undo a removal of 1 sold: back from 29 to 30, also in the totals | SQL; `editRemoval.cy.ts` (after an edit to 3: undo → 30 jars, no removal left) | Passing |
| 2 1 → 3 jars leaves 27; above what is left rejected | SQL (with another removal of 2: 28 allowed, 29 `over_stock`; count 0 `invalid_removal`); `removalLimits` unit; Cypress (31 rejected, 3 → 27 jars) | Passing |
| 3 reason sold → gift shows the new reason | SQL; Cypress ("3 × 500 g gift") | Passing |
| 4 read-only can't edit or undo | SQL (read-only member: both `not_allowed`; contributor may do both); read-only members see no jarrings (Story_020) | Passing |

### Verification
- SQL (hosted, each in `begin; … rollback;`, as the demo owner and a second account): the cases above.
- `npm test`: 220/220. `tsc` app + Cypress: OK.
- Cypress (hosted DB): `editRemoval.cy.ts` 1/1 (it deletes its jarring at the end); full suite **43/43** in one run.
- Not tested: concurrent changes (the jarring lock); Android.

### Notes
- A removal keeps its "removed at" time and "by" when changed; the list shows who first removed the jars.

## Story_021: Get a phone notification when a reminder is due
Branch: `story-021-reminder-notifications`. Date: 2026-12-08. Nice-to-have. No migration. New dependency `expo-notifications` (~0.29.14, SDK 52, installed with `npx expo install`), as ADR006 foresaw.

Decisions (Arthur, 2026-12-08): the time of day is set in Settings, per device, 08:00 by default; a reminder whose notification moment has already passed when it is created gets no notification.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Logic | `src/utils/reminderNotification.ts` (new) | Default 08:00, parsing the stored time, validating the Settings field (HH:MM), the notification moment (due date at that time, local time zone) and "only a moment still to come". |
| Native | `src/services/reminderNotifications.ts` (new) | The only place that calls `expo-notifications`. Schedules a date notification on the `reminders` Android channel (created once per run, with a handler so it also shows while the app is open); asks permission once and does nothing when it is denied (INT-REMIND-001) or on web. Keeps the map reminderId → notification (id, title, text, due date) in AsyncStorage (ADR006); a damaged map counts as empty. Cancels one, cancels all (logout), and moves all to a new time. |
| Service | `src/services/reminderService.ts` | `addReminder` returns the new reminder's id (insert … `select('id')`; the existing read policy allows it). |
| State | `src/state/useReminderStore.ts`, `src/state/useAuthStore.ts` | After a reminder is saved: schedule (title = reminder title, text = hive name or "Whole apiary" · due today). After done or delete: cancel. Notification errors never fail the reminder action. `notificationTime` with load/save. Logout cancels all notifications on the phone. |
| UI | `src/components/NotificationTimeSetting.tsx` (new), `app/(app)/settings.tsx` | "Reminder notifications" in Settings: a time field (HH:MM) and Save. On web a line says notifications come on the phone app only. |
| Tests | `reminderNotification.test.ts`, `reminderNotifications.test.ts` (new), `cypress/e2e/settings.cy.ts` | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 a reminder due today at the configured time notifies on the creating Android device | `notificationDate` / `shouldNotify` unit tests; scheduling code | Unit passing; **device test still to do** (needs the `.apk`) |
| 2 completed or deleted before the due date: no notification | `completeReminder` / `deleteReminder` cancel via the stored map; map parser unit tests | Unit passing; device test still to do |
| 3 permission denied: the app works without notifications | `hasPermission` returns false, nothing is scheduled, errors are swallowed; reminder specs pass unchanged | Passing (web); device test still to do |
| 4 other members' devices get nothing | Notifications are only scheduled locally, by the device that saved the reminder (ADR006) | By design |

### Verification
- `npm test`: 244/244 (24 new). `tsc` app + Cypress: OK.
- Cypress (hosted DB, web): `settings.cy.ts` 3/3 (the first run hit a Supabase request of more than 10 s in the `beforeEach`; the rerun passed), `reminders.cy.ts` 3/3, `reminderSuggestion.cy.ts` 2/2; full suite **43/43** in one run.
- **Not tested: Android.** As the story says, this needs a manual test with the `.apk` on a real phone:
  1. Settings → set the time to a few minutes from now → Save.
  2. Create a reminder due today → allow notifications when asked → the notification comes at that time, also with the app closed.
  3. Create another one due today, mark it done → no notification.
  4. Deny the permission (Android settings) → creating reminders still works.

### Notes
- `shortcut:` in `useReminderStore.ts`: a reminder done or deleted on another device (or by another member) still notifies on the creating phone, because that phone only cancels what it did itself. Upgrade: on loading an apiary's reminders, cancel the notifications of the ones that are done or gone.
- Logout cancels all scheduled notifications on the phone (privacy: the next person on the phone must not get them). Logging in again does not bring them back.
- Android may deliver the notification a few minutes late when the phone is idle (inexact alarm); no exact-alarm permission was added.

## Story_030: Open or refresh any page of the web app
Branch: `story-030-open-any-page` (on top of `stories-app-review`, PR #42). Date: 2026-12-22. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Hosting | `vercel.json` | `cleanUrls` makes Vercel serve `login.html` as `/login`, so pages without an id need no rule. One rewrite per page with an id in its path (15, was 4). Specific paths come before `:hiveId`. |
| Clean-up | `app/(app)/details/[id].tsx`, `ItemCard.tsx`, `itemService.ts`, `types/Item.ts` (removed) | Starter code nothing used; `/details/x` was a placeholder page. |
| Tests | `src/utils/hostedRoutes.test.ts` (new) | Reads the screens in `app/` and checks that each one with an id is rewritten to its own page, so a new screen cannot be forgotten. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 every page opens directly | `hostedRoutes.test.ts` | Passing (unit + preview) |
| 2 pages that worked still work | same | Passing (unit + preview) |
| 3 refreshing while logged in stays on the page | every route serves its own page; opening pages by URL while logged in was seen working on the dev server | Passing in parts; not tried logged in on the hosted site |
| 4 an unknown URL gives not found | `hostedRoutes.test.ts` (no rewrite matches) | Passing (unit + preview) |

### Verification
- `npm test`: 266/266 (19 new). `tsc` app: OK. `expo export` lists one HTML file per route; the rewrites match those names.
- Vercel preview (2026-12-22): all 22 routes return 200 with their own page; `/details/x`, `/nope` and `/apiary/x/nope` return 404; `/sw.js` and `/manifest.json` still work. Logged out, `/register` opens and a hive page leads to the login screen.
- Cypress not run: it uses the dev server, which does not read `vercel.json`, and only unused code was removed.

## Story_029: Install HiveMind on an Android phone (configuration only)
Branch: `story-029-android-app`. Date: 2026-12-22. Change request CR-006. Arthur asked not to build the `.apk` yet (2026-12-22); the phone test is in the last section. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Native | `app.json` | `android.package` `be.arthurdeclerc.hivemind` (OQ-031), which an Android build needs. Slug and scheme are `hivemind` instead of the starter values; nothing in the code uses them. |
| Docs | `README.md` | How to build the `.apk`, and why the build needs the Supabase settings. |

`eas.json` is unchanged: the `preview` profile (internal distribution) already gives an `.apk`.

### Verification
- `npx expo config --type introspect`: name HiveMind, the new package name, portrait.
- `npx expo export --platform android`: the JavaScript bundles for Android and contains the Supabase URL.
- `expo-notifications` declares the Android 13 notification permission itself, so no extra configuration is needed for it.
- `npx expo-doctor`: 17/18, same as before (the `storybook` script name). `npm test`: 266/266. `tsc`: OK.
- Not checked: the native build itself, and anything on a phone.

### Still to do (all acceptance criteria)
1. Link the EAS project (`eas init`) and build the `.apk`.
2. On a real phone: AC1 to AC5 of the story, in light and dark mode, including the manual checks of Story_021 and Story_027.

## Story_031: See what went wrong when a page cannot load, and try again
Branch: `story-031-loading-errors`. Date: 2026-12-22. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| State | `src/state/useApiaryStore.ts` | `hasLoaded` is now only true after a **successful** load. It was also true after a failed one, so screens said "not found" on a network error. |
| UI | `src/components/LoadError.tsx` (new) | The error with a "Try again" button, taken from the home screen, which now uses it too. |
| UI | `src/components/LoadingScreen.tsx`, `ApiaryLoadingScreen.tsx` (new) | A whole screen that is loading or failed. The second one is for screens that need the apiaries (and hives) and reloads only what is missing. |
| Screens | apiary: detail, edit, members, invite, batch, new reminder, new hive; hive: detail, edit, move; edit log entry; edit harvest | Use the shared loading screen. The hives, reminders and log blocks inside a page also got "Try again". An apiary that does not exist is reported before its hives are awaited. |
| Navigation | `app/(app)/_layout.tsx` | Default title "HiveMind" until a screen sets its own, instead of the file path. |
| Tests | `useApiaryStore.test.ts`, `cypress/e2e/loadingErrors.cy.ts` (new) | See below. |

Wider than the story's list: apiary edit, members, invite and new hive share the same loading code and would otherwise have kept loading forever.

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 hives fail: error and "Try again" | Cypress: hive detail, edit, move, batch, new reminder, apiary detail | Passing |
| 2 apiaries fail: error, not "not found" | Cypress; unit test of the store | Passing |
| 3 "Try again" shows the page once online | Cypress, in each failing scenario | Passing |
| 4 a really unknown apiary still says "not found" | Cypress | Passing |
| 5 the header never shows a file path | Cypress, on every error and "not found" page | Passing |

### Verification
- `npm test`: 268/268 (2 new). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `loadingErrors.cy.ts` 5/5; full suite **49/49** in one run.
- Not tested: Android; a real bad connection (the failures are simulated per request).

### Notes
- supabase-js retries a failed request a few times first, so the error shows after several seconds.
- Not changed: on the hive page, reminders and the location history that fail to load are left out without a message.

## Story_032: Log out completely, also without network
Branch: `story-032-complete-logout`. Date: 2026-12-22. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Service | `src/services/authService.ts` | `logout` always removes the session from the device and no longer fails on a server or network error. With an expired token the server is skipped: supabase-js would first try to renew the token and then keep the session stored. |
| State | `src/state/useAuthStore.ts` | One `clearUserData` (all stores and the planned notifications) for both ways a session ends: the user's logout and the server ending it. Before, the second one left the notifications and the display name. |
| Tests | `authService.test.ts`, `useAuthStore.test.ts` (new), `cypress/e2e/session.cy.ts` | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 logout without network reaches the login screen, no error | Unit; Cypress with the logout request blocked | Passing |
| 2 no notification of the previous user afterwards | Unit: the cancel call is made on every way out. On a phone: not tested | Partly: manual test on the `.apk` open |
| 3 the same with an expired token | Unit; Cypress with the token renewal blocked | Passing |
| 4 still logged out after reopening | Cypress, both cases | Passing (web) |
| 5 no display name of the previous user | Unit | Passing |

### Verification
- `npm test`: 276/276 (8 new). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `session.cy.ts` 3/3 (2 new); full suite **51/51** in one run.
- Not tested: Android, including the story's manual test (plan a reminder, log out in airplane mode, wait for the time). Do it with the `.apk` of Story_029.

### Notes
- After a logout that did not reach the server, the session stays valid there, but its tokens are gone from the device.

## Story_033: Log out on this device only
Branch: `story-033-logout-this-device`. Date: 2026-12-22. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Service | `src/services/authService.ts` | `signOut` with scope `local`: only this device's session ends. The default ended the user's sessions on every device. |
| Tests | `authService.test.ts`, `cypress/e2e/session.cy.ts` | See below. |
| Analysis | `stories.md` | OQ-032 confirmed by Arthur on 2026-12-22. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the other device stays logged in, also after renewing its token | Cypress: a second session renews its token after the logout | Passing |
| 2 the device that logged out needs the password again | Cypress: login screen, and the server refuses its old refresh token | Passing |

### Verification
- `npm test`: 276/276 (one test extended). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `session.cy.ts` 4/4 (1 new); full suite **52/52** in one run.
- Not tested: a real phone next to the web app (the second device is a login at the auth API).

### Notes
- There is no "log out everywhere" button (out of scope), so a lost phone stays logged in.

## Story_036: No more notifications for an apiary I left or deleted
Branch: `story-036-cancel-apiary-notifications`. Date: 2026-12-22. Change request CR-006. No migration, no new dependency. Done before Story_035, which needs the `.apk` to confirm its problem first.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| State | `src/state/useApiaryStore.ts` | Deleting and leaving first read the apiary's reminders (its own and those of its hives) and afterwards cancel their notifications on this device. |
| Tests | `useApiaryStore.test.ts` | See below. |

The stored notifications don't know their apiary, and a hive reminder moves with its hive. Asking the server right before the removal is therefore correct after a move, and also works for notifications planned before this change.

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 no notifications after leaving | Unit: apiary and hive reminder cancelled | Passing; on a phone: open |
| 2 the same after deleting | Unit | Passing; on a phone: open |
| 3 other apiaries still notify | Unit: the other notification stays planned | Passing; on a phone: open |

### Verification
- `npm test`: 280/280 (4 new, also: a failed delete keeps the notifications). `tsc`: OK.
- Cypress (hosted DB): full suite **52/52** in one run. It covers deleting and leaving, not the notifications: the web app has none.
- Not tested: Android, including the story's manual test (plan reminders in two apiaries, delete one).

### Notes
- If only reading the reminders fails, the apiary is still removed but its notifications stay planned (`shortcut:` comment in the store).
- Known limit (ADR006): being removed by the owner, or a reminder completed on another device, does not cancel the notification here.

## Story_037: Choose again when a harvest was used up while I was jarring
Branch: `story-037-harvest-used-up`. Date: 2026-12-22. Change request CR-006. No migration, no new dependency.

The problem was confirmed first with the new Cypress scenario on the old code: the used-up harvest was no longer shown but still counted ("1 kg of 3 kg used"), and saving kept failing.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Logic | `src/utils/jarringValidation.ts` | `dropGoneHarvests`: the form without the chosen harvests that are no longer in the list. The other kg and the jars stay; without any harvest left the jars go too, as when unticking the last one. |
| Screen | `app/(app)/honey/jar.tsx` | Drops them before saving and after a refused save. The list now also reloads when a harvest was deleted or the access is gone, not only when the honey was used. The message also shows when no honey is left at all; before, only "No honey to jar" was shown. |
| Tests | `jarringValidation.test.ts`, `cypress/e2e/jarring.cy.ts` | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 the message, and the harvest is no longer selected | Cypress | Passing |
| 2 the other harvests and the jars stay, saving again works | Unit; Cypress | Passing |
| 3 without a harvest the form asks to pick one | Unit | Passing |

### Verification
- `npm test`: 283/283 (3 new). `tsc` app + Cypress: OK.
- Cypress (hosted DB): `jarring.cy.ts` 1/1 (extended: the honey is used up by a second request while the form is open); full suite **52/52** in one run.
- Not tested: Android; a deleted harvest or lost access (same code path).

### Notes
- When someone used only a part of the harvest, it stays selected and the message asks to check the kg left, as before.

## Story_038: Every accepted lot number leaves room for the next harvest
Branch: `story-038-lot-number-limit`. Date: 2026-12-22. Change request CR-006. Migration `026_lot_number_limit.sql` (applied to the hosted project). No new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| DB | `026_lot_number_limit.sql` | The part after the year has 2 to 5 digits. When 99999 is taken, the numbering uses the lowest free number of that year; with the limit alone, the next harvest would get 100000 and be refused. Normal numbering (highest + 1) is unchanged. |
| Logic | `src/utils/honeyHarvestValidation.ts` | The same limit in the form, named in the message. |
| Docs | `analysis.md` (INV-HONEY-001), `README.md` | The limit and the migration. |
| Tests | `honeyHarvestValidation.test.ts` | 2 to 5 digits accepted, 1 and 6 refused. |

Existing lot numbers were checked before adding the constraint: one harvest (`2026-01`), which fits.

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 `YEAR-99999999999` is refused by the database | SQL as the demo owner: check violation, also for 6 digits | Passing |
| 2 after the highest number a new harvest is still saved, other years unaffected | SQL: after `2041-99999` come `2041-03` and `2041-04` (about 70 ms each); 2042 starts at 01 | Passing |
| 3 normal numbers still work, existing harvests unchanged | SQL: 01, 02, 03, and 121 after 120; unit; Cypress `honeyHarvest.cy.ts` | Passing |

### Verification
- SQL in rolled-back transactions, before and after applying the migration.
- `npm test`: 284/284 (1 new). `tsc`: OK.
- Cypress (hosted DB): full suite **52/52** in one run.
- Security advisors: only the known ones.
- Not tested: Android.

## Story_034: A failed connection does not count as a wrong password
Branch: `story-034-login-connection` (stacked on Story_038, PR #50). Date: 2026-12-22. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Screen | `app/login.tsx` | After a connection error the typed password stays and the attempt is not counted. Every other error works as before. |
| Tests | `cypress/e2e/login.cy.ts` | See below. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 after five connection errors the user can try again at once | Cypress: five blocked requests, then a successful login | Passing |
| 2 the password stays and the message says it is the connection | Cypress: checked after each of the five | Passing |
| 3 five wrong passwords lock the form, the password is cleared each time | Cypress with a faked server answer | Passing; the 30 seconds themselves are not waited for (unchanged code) |

### Verification
- `npm test`: 284/284. `tsc` app + Cypress: OK.
- Cypress (hosted DB): `login.cy.ts` 7/7 (2 new); full suite **54/54** in one run.
- Not tested: Android; a real bad connection.

## Story_040: See the right date for something done just after midnight
Branch: `story-040-local-dates`. Date: 2026-12-27. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Logic | `src/utils/hiveActionValidation.ts` | `localIsoDate`: the date of a server timestamp on the device's clock, built on the existing `todayIsoDate`. |
| UI | `src/components/ReminderCard.tsx`, hive detail, `app/(app)/honey/index.tsx` | A completed reminder, a hive move and a jar removal use it. They cut the date out of the UTC timestamp before. |
| Tests | `jest.globalSetup.js` (new), `package.json`, `hiveActionValidation.test.ts` | The unit tests run in the Brussels time zone on every computer. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 00:30 Belgian time shows that day, summer and winter | Unit: both, and just before midnight; also run with the computer set to UTC | Passing |
| 2 dates picked by the user are shown as before | Unchanged code: only the three timestamps were touched; Cypress | Passing |

### Verification
- `npm test`: 286/286 (2 new). `tsc`: OK.
- Cypress (hosted DB): 54/54. The connection was very slow that day (600 ms on average to 1.1.1.1), so five tests timed out at first and passed on a rerun; `jarSizes.cy.ts` only after the 330 g size that its interrupted run had left in the demo account was removed.
- Not tested: Android; by hand after midnight. The source of Hermes (the Android JS engine) accepts the 6-decimal timestamps of Supabase.

## Story_039: Read correct texts on the honey screens
Branch: `story-039-honey-texts`. Date: 2026-12-27. Change request CR-006. No migration, no new dependency.

### Changes
| Area | File | What / why |
| --- | --- | --- |
| Logic | `src/utils/honeyInventory.ts` | `jarsText`: "1 jar", "2 jars". |
| Logic | `jarRemovalValidation.ts`, `jarringValidation.ts` | The "only … left" and "already removed" messages use it. |
| UI | `app/(app)/honey/index.tsx`, `honey/jar.tsx` | The stock and the "Saved" message use it. Without jar sizes the owner is sent to Settings; someone else reads that they have to ask the owner, by name. |
| UI | `app/(app)/honey/jar.tsx` | The jar sizes are loaded each time a first harvest is chosen. They were kept until the app restarted, so a size just added in Settings did not show up and the advice could not be followed. |

### Acceptance criteria traceability
| AC | Covered by | Status |
| --- | --- | --- |
| 1 "1 jar", other counts "jars" | Unit: 0, 1 and 2. Cypress `honeyInventory.cy.ts`: stock and "Saved" | Passing |
| 2 owner without sizes is sent to Settings | Cypress `honeyInventory.cy.ts`, also: the added size shows up without a restart | Passing |
| 3 contributor has to ask the owner | Cypress `honeyInventory.cy.ts` | Passing |

### Verification
- `npm test`: 287/287 (1 new). `tsc`: OK.
- Cypress (hosted DB): all 54 tests pass, `honeyInventory.cy.ts` extended. Not in one run: two tests lost the connection ("No connection") and passed on a rerun. Run with a 45 s command timeout because of the slow connection.
- Not tested: Android.

## Story_035 and Story_041: last changes before the `.apk`
Branch: `story-035-041-before-apk`. Date: 2026-12-27. Change request CR-006. No migration, no new dependency. Together in one branch: Arthur wants to build one `.apk`, with every needed change in it.

### Changes
| Story | File | What / why |
| --- | --- | --- |
| 035 | `src/services/reminderNotifications.ts`, `useReminderStore.ts`, `app/_layout.tsx` | The notification setup runs when the app starts instead of when a reminder is planned, so earlier reminders also show in the open app. The Android channel is made before the permission question. |
| 035 | `app.json`, `assets/notification-icon.png` (new) | The logo as a white silhouette. Without its own icon Android shows a plain white shape for every notification. |
| 029 | `eas.json` | The `preview` build uses Node 22, which `@supabase/supabase-js` requires, and skips the Cypress download. |
| 041 | `src/state/useJarringStore.ts`, `useJarSizeStore.ts` | Only the save itself can fail the save. After a failed reload the old stock is dropped, and a jar size is changed in the list on the device. |
| 041 | `src/services/apiaryService.ts` | Creating an apiary takes one request instead of two, so a connection that drops in between no longer leads to a second apiary. |
| 041 | `app/(app)/honey/index.tsx` | "Your change is saved, but the stock could not be loaded." with "Try again". A load error on this screen has that button too. |

### Acceptance criteria traceability
| Story, AC | Covered by | Status |
| --- | --- | --- |
| 035, 1 shows in the open app after a restart | Setup runs at app start; unit: web is skipped, runs once | **On a phone: open** |
| 035, 2 asks for permission at the first reminder on Android 13+ | Unit: channel before the question, then the notification is planned | Unit passing; **on a phone: open** |
| 035, 3 works without permission | Unchanged: nothing is planned | On a phone: open |
| 041, 1 removed jars | Unit; Cypress `removeJars.cy.ts` | Passing |
| 041, 2 other stock changes | Unit for filling jars; the others use the same reload | Passing |
| 041, 3 jar sizes | Unit for adding | Passing |
| 041, 4 one apiary | There is no second request any more; every Cypress spec that creates an apiary | Passing |

### Verification
- `npm test`: 294/294 (7 new). `tsc`: OK. The Android JavaScript bundle builds.
- Cypress (hosted DB): **54/54** with the final code, in three runs. An earlier round had four failures: three requests that hung longer than 45 s, and a mistake in the new test.
- The problems of Story_035 were found by reading the code. They were not confirmed on a phone first, as the story asked, because that would take a second `.apk`.

### Notes
- When the connection drops during the save itself, the app can't know whether it arrived and shows an error. Check the stock before saving again.

## Story_029: first test of the `.apk` on a phone
Branch: `story-029-android-fonts`. Date: 2027-01-02. Change request CR-006. **Done:** Arthur tested the second `.apk` on his phone.

### Found on the phone
The first `.apk` (EAS build `4e0b6c51`) started and showed the apiaries, but every icon was missing and the system typeface was used. The + button and the header buttons are icons, so they could not be seen. The + button still worked when tapped blindly.

### Cause
- On Android `expo-asset` unpacks a font to a file and asks `expo-file-system` whether it may write there. Without that module the answer is no, so every font fails to load. The icons are fonts too.
- npm had put `expo-file-system` in `node_modules/expo/node_modules`. Expo's autolinking doesn't look there, so the module was not in the `.apk`. Checked in the `.apk` itself: the fonts are in it, the module is not.
- The web app doesn't use the module, so Vercel and Cypress could not show this.

The header buttons also did not react to a tap, even on the right place. That is a second cause: `react-native-screens` 4.4.0 (the version of Expo SDK 52) reports buttons in the native header a screen height too high on Android with the new architecture ([issue 2219](https://github.com/software-mansion/react-native-screens/issues/2219), fixed in 4.6.0). The smallest finger movement then counts as leaving the button and the tap is lost.

### Changes
| File | What / why |
| --- | --- |
| `package.json`, `package-lock.json` | `expo-file-system` as a direct dependency: the same version, now where the build finds it. |
| `src/components/IconButton.tsx`, `app/(app)/index.tsx` | `inHeader` keeps a tap on a header button although its place is reported wrong. No upgrade of `react-native-screens`: Expo SDK 52 pins 4.4. |
| `src/components/IconButton.test.ts` (new) | A tap with a small move on a wrongly measured button, through React Native's own tap logic. |
| `src/androidModules.test.ts` (new) | Fails when npm nests the module again, or when someone removes it as unused. |

### Verification
- Expo autolinking for Android lists `expo-file-system`; before it did not.
- `npm test`: 297/297 (3 new). `tsc`: OK. `npx expo install --check`: up to date.
- Cypress: 54/54 on web. The header fault itself only exists on Android.
- The second `.apk` (EAS build `f5f4b831`, from `main` at `3637b6f`) contains the module, all five fonts and the header fix; the first one missed the module and the fix.
- On a real Android phone, Arthur, 2027-01-02, after going through the checklist: "everything works". The checklist: icons, + button and typeface; Honey and Settings with a normal tap; a notification at the set time, with the app closed and with the app open after a restart; harvest, jarring and removing jars; light and dark; log out and in again. The keyboard and the Android back button were fine in the first `.apk`.
- Not on the checklist: refusing the notification permission (Story_035 AC3), and a second phone model.

### Final file
`application-f5f4b831-4fc3-4c1c-89a3-6c59f85e70a7.apk`. Arthur uploads it to Toledo himself.
