# Architecture: HiveMind

Work item: WI-001-final-app (analysis approved 2026-11-28). Last updated 2026-11-28 by `adf-architecture`.

## 1. Baseline (unchanged)
The architecture already in the codebase stays the baseline. There is no redesign and no new framework.

| Concern | Choice | Source |
| --- | --- | --- |
| Client | Expo SDK 52 / React Native 0.76 / TypeScript, Expo Router 4 | existing |
| State | Zustand store per feature (`src/state/use<Feature>Store.ts`) | existing |
| Data access | `src/services/<feature>Service.ts` only; parse every row (`parseHive` pattern); `ServiceError` mapping | existing |
| Backend | Supabase Auth + Postgres, RLS per apiary role | existing |
| Server-side rules | RLS for simple CRUD, security-definer RPCs for multi-row rules | **ADR001** |
| Migrations | Numbered SQL files in `supabase/migrations`, run in order in the SQL editor | existing |
| Hosting/build | Web PWA on Vercel; native via EAS (`preview` profile → Android `.apk`) | existing |

Diagrams:
- [C4-1-system-context.drawio](C4-1-system-context.drawio)
- [C4-2-containers.drawio](C4-2-containers.drawio)

## 2. Decisions
| ADR | Decision | Status |
| --- | --- | --- |
| [ADR001](ADR001-business-rules-in-database.md) | Business rules in the database: RLS + RPC functions, no Edge Functions | Accepted |
| [ADR002](ADR002-registration-code.md) | Registration code checked by the `before_user_created` auth hook; email confirmation off | Accepted, spike R1 |
| [ADR003](ADR003-invitations-by-email.md) | Invitations matched on the JWT email; member actions via RPC | Accepted |
| [ADR004](ADR004-hive-action-storage.md) | `hive_actions` (type + jsonb details); honey harvests in their own table that survives deletion | Accepted |
| [ADR005](ADR005-honey-stock-ledger.md) | Honey stock as a ledger with computed views; jarring/removal through RPC | Accepted |
| [ADR006](ADR006-reminders-local-notifications.md) | Reminders in the DB; local notifications with `expo-notifications` | Accepted (new dependency) |
| [ADR007](ADR007-unit-tests-jest-expo.md) | Unit tests with `jest-expo` next to Cypress | Accepted (2026-11-28) |

## 3. Impacted components per capability
New files follow the existing layout. Names are indicative; the stories fix them.

| Capability | Migration | Service | Store | Screens / components |
| --- | --- | --- | --- | --- |
| CAP-001 RegisterAccount + DEC-005 profile | `004_registration.sql` (private code table, auth hook fn, `profiles` table with display_name filled from sign-up metadata; read by co-members via RLS) | `authService.signUp` | `useAuthStore` | `app/register.tsx`, link from `login.tsx` |
| CAP-002..004 Members | `005_invitations.sql` (table, RLS, RPCs, member-list fn) | `memberService.ts` | `useMemberStore.ts` | Invitations block on `app/(app)/index.tsx`; `apiary/[id]/members.tsx` |
| CAP-005 MoveHive | `006_hive_moves.sql` (location table, `move_hive` RPC) | `hiveService.moveHive` | `useHiveStore` | Move action on hive edit/detail |
| CAP-006/007 Log + batch | `007_hive_actions.sql` (enum, table, checks, RLS, `log_batch_action` RPC) | `hiveActionService.ts` | `useHiveActionStore.ts` | Hive detail with log; `hive/[hiveId]/log/new.tsx`; `apiary/[id]/batch.tsx`; `ActionForm` per type |
| CAP-008/009 Reminders | `008_reminders.sql` (reminders, reminder_defaults) | `reminderService.ts`, `notificationService.ts` (only file that uses expo-notifications) | `useReminderStore.ts` | Reminder list per apiary; suggestion prompt after logging; `settings.tsx` |
| CAP-010..014 Honey | `009_honey.sql` (harvests, lot fn/trigger, jar sizes, jarrings, removals, views, RPCs) | `honeyService.ts` | `useHoneyStore.ts` | Harvest form (log type); `honey/index.tsx` (dashboard); `honey/jar.tsx`; `honey/remove.tsx`; jar sizes in settings |

Cross-cutting changes:
- `src/types`: new domain types. Use the analysis names exactly: `Invitation`, `HiveAction` (a union with one variant per action type), `Reminder`, `HoneyHarvest`, `Jarring`, `StockRemoval`, `JarSize`.
- `src/utils/apiaryPermissions.ts`: new helpers for the client-side UI hints (`canLogActions`, `canManageMembers`, `canMoveHive`). The server remains the authority.
- `serviceError.ts` / `errorMessages.ts`: new reasons for the RPC errors (conflict, not_allowed, insufficient_kg, insufficient_stock, wrong_code).
- Navigation: a "Honey" and a "Settings" entry from the home screen.

## 4. Interfaces (RPC contract outline)
All RPCs run as the caller (`auth.uid()`) and raise `P0001` with a fixed message key that the service maps to `ServiceError`.

| RPC | Input | Rule refs |
| --- | --- | --- |
| `accept_invitation` / `decline_invitation` | invitation id | CAP-003 |
| `cancel_invitation`, `change_member_role`, `remove_member`, `leave_apiary` | ids, role | BR-MEMBER-005 |
| `apiary_members_with_email` | apiary id | BR-MEMBER-006 |
| `move_hive` | hive id, target apiary id | BR-MOVE-001..004 |
| `log_batch_action` | apiary id, hive ids[], type, details, date, note | BR-BATCH-001..003 |
| `create_jarring` | sources [{harvest, kg}], lines [{grams, count}], date | INV-HONEY-003/004 |
| `remove_jars` | grams, type, year, count, reason | INV-STOCK-001 |

## 5. Security non-negotiables (checked)
- [x] Every write path is guarded by RLS or by an RPC that checks the role (NFR-SEC-001).
- [x] The registration code is only in a non-exposed schema and never in the app bundle or the repo (ADR002).
- [x] The service_role key is never used in the app (existing rule, `.env` only holds the publishable key).
- [x] No secrets in `.adf/` or the migrations. The code value is set by hand in the dashboard after the migration.
- [x] Email confirmation off (R2): risk accepted by Arthur on 2026-11-28.
- **Workspace note:** the local notes file `beekeeping app.txt` (outside the repo, not committed) holds plain-text passwords. Remove them and rotate the DB password.

## 6. Guideline compliance
- README "Project Rules" are followed:
  - keep the folders;
  - build on the primitives;
  - fully typed, no `null` in TS (DB nulls are mapped to `undefined` in the parsers);
  - no API calls in components;
  - styles in `*.styles.ts`.
- No company architecture guideline exists. Logged as risk R6.

## 7. Risks & open technical questions
| ID | Risk / question | Mitigation |
| --- | --- | --- |
| R1 | The `before_user_created` hook is unavailable on the plan, or the signUp metadata is not in the payload | Spike first. Fallback: ADR002 option 2 (Edge Function) |
| R2 | With email confirmation off, someone with the code can register with another person's email and see their pending invitations | ACCEPTED by Arthur 2026-11-28 (closed registration code). |
| R3 | `expo-notifications` setup on Android (channel, permission on Android 13+) and testing needs a real device or a dev build | Test on the client's phone early. The web shows the list only |
| R4 | Scope size vs. deadline 2027-01-03 (16 capabilities, honey is the biggest) | Story-writer defines an MVP batch and a nice-to-have batch |
| R5 | Migrations run by hand: easy to forget one on the hosted DB | Keep the README migration list updated per story |
| R6 | No external architecture guideline | README project rules act as the guideline |
| R7 | Open analysis details (OQ-017..025) may change table shapes slightly (e.g. OQ-019 adds `jarring_id`) | Settle them in the stories before writing the migration of that area |
