# Project Context: HiveMind (beekeeping app)

Last updated: 2026-11-28 by `adf-context`.

## Business context
- **Problem:** two beekeepers (student and father) share hives over several apiaries. Paper inspection cards get damaged, nobody sees who did what, and queen status, colony weight and honey stock are not recorded centrally.
- **Target users:** hobby and small-scale beekeepers, and associations that share apiaries.
- **Client:** the student's father (real user, available for user testing).
- **Course:** UCLL Mobile Applications (MBI51j), lecturer Niels Jacobs. Grade: 10/20 assignments, 10/20 written exam.
- **Deadlines:**
  - PWA assignment (done, GitHub link submitted).
  - Final native app: upload `.apk` (Android) or `.ipa` (iOS) on Toledo before **2027-01-03 23:59**.
  - Written exam: January 2027 (date TBD).
- Course sessions still to come: 2026-12-01 user testing + application testing, 2026-12-08 classroom build (apply user feedback), 2026-12-15 build/deploy + release management.

## Functional context
Source of truth for the scope: `.adf/sources/Idea mobile app.pdf` (12 scope items). Status per the README roadmap:

| # | Scope item (idea doc) | Status |
|---|---|---|
| 1-2 | Owner creates/manages apiaries with profile (name, address, notes) | Done |
| 3 | Invite beekeepers per apiary with a role (administrator, contributor, read-only) | Roles + RLS done, **invite flow not built** |
| 4 | Switch between apiaries with one click | Done (`ApiarySwitcher`) |
| 5 | Hive belongs to exactly one apiary | Done |
| 6 | Move hives between apiaries, keep history | Not built |
| 7 | Hive data: type, name, queen (birth year + marking colour, breed, marked/clipped/mated) | Done |
| 8 | Quick-entry action log per hive (varroa, feeding, supers, harvest) | Not built |
| 9 | Batch action on all hives of an apiary | Not built |
| 10 | Reminders for follow-up inspections/tasks | Not built |
| 11 | Honey extraction linked to hive + apiary (lot traceability) | Not built |
| 12 | Honey jar inventory dashboard, filter per apiary | Not built |

Mentioned in early notes, not in the idea doc: colony weight monitoring, honey webshop (optional).

## Technical context
- **App:** this repository (GitHub `arthurdeclerc/beekeepingApp`, one branch + PR per feature or story).
- **Stack:** Expo SDK 52, React Native 0.76 (new architecture), React 18.3, TypeScript, Expo Router 4 (file-based routes in `app/`), Zustand 5 (`src/state`), Supabase JS 2 (auth + hosted PostgreSQL), `expo-secure-store` for session storage.
- **Platforms:** Android, iOS and web (PWA with `public/sw.js` + manifest, hosted on Vercel: https://beekeeping-app-seven.vercel.app).
- **Native build:** EAS (`eas.json`: development / preview / production profiles). The final deliverable needs an Android `.apk` (preview profile, internal distribution).
- **Layers:**
  - `app/` screens (routes) → `src/state` Zustand stores → `src/services` (only place that calls Supabase) → Supabase.
  - `src/components/primitives` base UI components (with Storybook stories); feature components in `src/components`.
  - `src/types` domain types, `src/utils` pure helpers (permissions, queen colour, hive types, error messages), `src/theme/theme.ts` shared tokens.
- **Data model** (`supabase/migrations`, run manually in the SQL editor in order):
  - `apiaries`, `apiary_members` (enum `apiary_role`: owner, administrator, contributor, read_only), `hives` (with queen columns).
  - Authorization is enforced with Row Level Security per role; the client mirrors it in `src/utils/apiaryPermissions.ts` for the UI only.
- **Conventions** (from README "Project Rules"):
  - Keep the folder structure; folders may be added.
  - Build UI on `src/components/primitives`.
  - Fully typed: no `null`, no `as` without a comment, no `never`.
  - No API calls in components; everything goes through `src/services`.
  - Styles in `*.styles.ts` next to the component; shared values in `src/theme/theme.ts`.
- **Testing:** Cypress end-to-end tests (`cypress/e2e`: login, apiaries) against `http://localhost:8081`, test credentials via `CYPRESS_TEST_EMAIL` / `CYPRESS_TEST_PASSWORD`. Storybook for base components. **No unit test runner** (e.g. Jest) is set up yet.
- **Secrets:** Supabase URL + publishable key in `.env` (template `.env.example`). Never the service_role key.

## Open questions (all skippable)
1. ~~Which open scope items are in?~~ Resolved: all, see WI-001 analysis.
2. Is iOS needed, or is an Android `.apk` enough for the final upload?
3. ~~Unit tests?~~ Resolved: add `jest-expo` (ADR007).
4. ~~Offline?~~ Resolved: out of scope (WI-001 OQ-014).
