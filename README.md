<a id="readme-top"></a>

<div align="center">
  <img src="public/icons/icon-192.png" alt="HiveMind logo" width="96" height="96">

  <h1>HiveMind</h1>

  <p>
    Apiary manager for beekeepers: one owner, several apiaries, every hive in one place.
    <br />
    <a href="https://beekeeping-app-seven.vercel.app"><strong>Open the live demo »</strong></a>
  </p>
</div>

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About The Project</a></li>
    <li><a href="#built-with">Built With</a></li>
    <li><a href="#live-demo">Live Demo</a></li>
    <li><a href="#target-audience">Target Audience</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#competitors">Competitors</a></li>
    <li><a href="#getting-started">Getting Started</a></li>
    <li><a href="#run">Run</a></li>
    <li><a href="#tests">Tests</a></li>
    <li><a href="#project-rules">Project Rules</a></li>
  </ol>
</details>

## About The Project

Beekeepers often keep their hive records in a notebook, a spreadsheet or their head. That works for one apiary,
but not when you have hives in several places or share an apiary with other beekeepers.

HiveMind keeps it all in one place:

- **Apiaries**: create, edit and delete apiaries with an address and notes.
- **Hives**: add hives to an apiary and pick the hive type (Dadant, Langstroth, Simplex, ...).
- **Queen details**: birth year with the international marking colour, breed, and whether the queen is marked,
  clipped and mated.
- **Roles per apiary**: every apiary has an owner. Members are an administrator, contributor or read-only, and the
  database (Row Level Security) decides what each role may do:

  | Role          | View | Add and edit hives | Edit apiary | Delete apiary |
  | ------------- | :--: | :----------------: | :---------: | :-----------: |
  | Owner         |  ✅  |         ✅         |     ✅      |      ✅       |
  | Administrator |  ✅  |         ✅         |     ✅      |               |
  | Contributor   |  ✅  |         ✅         |             |               |
  | Read-only     |  ✅  |                    |             |               |

HiveMind runs on iOS, Android and the web. The web version is a Progressive Web App: you can install it on your
phone or desktop from the browser, and the app shell keeps working without a connection.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Built With

- [Expo](https://expo.dev) / [React Native](https://reactnative.dev) (iOS, Android and web from one codebase)
- [Expo Router](https://docs.expo.dev/router/introduction/) (file-based navigation)
- [Supabase](https://supabase.com) (authentication with JWT and a hosted PostgreSQL database)
- [Zustand](https://zustand.docs.pmnd.rs) (state management)
- [Cypress](https://www.cypress.io) (end-to-end tests)
- [Storybook](https://storybook.js.org) (base components)
- [Vercel](https://vercel.com) (hosting of the web app)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Live Demo

**https://beekeeping-app-seven.vercel.app**

Log in with the demo account:

| Email | Password |
| ----- | -------- |
| `hivemind.demo1688@example.com` | `zLQxaPcLhXQMPg4Q` |

The demo account already has a few apiaries and hives. The database is hosted on Supabase.

To create your own account, use **Create account** on the login screen with registration code `123456`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Target Audience

- **Hobby and small-scale beekeepers** with a handful of hives spread over one or more apiaries, who want their
  records on their phone instead of in a notebook.
- **Beekeeping associations** that share apiaries between members and want to agree on who may change what.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Roadmap

- [x] Log in with email and password (Supabase Auth)
- [x] Stay logged in until you log out, also when the app opens without network
- [x] Create an account with a registration code
- [x] Settings: change your display name
- [x] Apiaries: create, edit and delete
- [x] Roles per apiary, enforced by Row Level Security
- [x] Hives: add to an apiary and edit
- [x] Queen details: birth year and marking colour, breed, marked, clipped, mated
- [x] Installable PWA with a service worker
- [x] Invite beekeepers to an apiary by email, with a role (owner only)
- [x] Accept or decline invitations (shown at the top of your apiaries)
- [x] Members screen for the owner: see members and change their roles
- [x] An explanation of what each role may do, under the role choice when inviting or changing a role
- [x] Remove members and cancel invitations (owner)
- [x] Leave an apiary you were invited to
- [x] Hive log: dated notes per hive, with author
- [x] Log varroa treatments, feedings, supers and inspections (queen, brood, temperament)
- [x] Edit and delete log entries (author, or owner/administrator)
- [x] Batch: log one action for several hives of an apiary at once
- [x] Reminders on a hive or a whole apiary, overdue ones first
- [x] Follow-up reminder suggested after a varroa treatment (14 days), feeding (7) or inspection (9)
- [x] Settings: your own follow-up days per action type
- [x] Phone notification on a reminder's due date, on the phone that created it, at a time you set in Settings (08:00 by default)
- [x] Honey harvest per hive (kg, honey type) with an automatic lot number per owner
- [x] Settings: your own jar sizes (starts with 250, 450, 500 and 1000 g)
- [x] Jar honey from one or more harvests (same honey type and year), with the kg left per harvest
- [x] Honey inventory: jars per honey type, year and size, per owner, with a filter per apiary and the lots and hives of each jarring
- [x] Remove jars from a jarring (sold, gift, own use, broken), with who and when, and the jars left per jarring
- [x] Edit a jarring (date, kg per harvest, jars per size) or delete it; the kg go back to the harvests
- [x] Change a jar removal (count, reason) or undo it; the jars go back in the stock
- [x] Move a hive to another apiary with its log, harvests and reminders, with a location history
- [x] New look: smoke grey and honey, with Bricolage Grotesque titles and Atkinson Hyperlegible text (fonts under the SIL Open Font License, in `assets/fonts`)
- [x] Dark mode: follows the phone (or browser), with System / Light / Dark in Settings, remembered on the device
- [ ] Offline use: enter data without a connection and sync it later

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Competitors

| App | What it is | How HiveMind is different |
| --- | ---------- | ------------------------- |
| [HiveTracks](https://hivetracks.com) | Beekeeping assistant for iOS and Android with hive health tracking, tasks and a bee weather forecast. Free base app with a paid subscription. | Free, and it runs in the browser as a PWA, so there is nothing to install from an app store. |
| [Apiary Book](https://www.apiarybook.com) | Record-keeping app for colonies, inspections and treatments, with a freemium model. | Built around sharing apiaries: every apiary has an owner and members with clear roles. |
| [BeeKeepPal](https://beekeeppal.com) | Cloud platform for hobby and commercial beekeepers with inspections, reports, a task scheduler and a financial tracker. Limited free tier, paid Pro plan. | Smaller and simpler: focused on apiaries, hives and queens for hobby beekeepers and associations. |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Getting Started

### Prerequisites

- Node.js 18 or newer and npm
- A free [Supabase](https://supabase.com) project

### Installation

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the Supabase project URL and publishable key
   (Supabase dashboard > Project Settings > API Keys). Never use the secret / service_role key.
3. Create the database: open the Supabase **SQL Editor** and run the migrations in `supabase/migrations` once,
   in this order:
   1. `001_apiaries.sql` (apiaries, members and roles)
   2. `002_hives.sql` (hives)
   3. `003_hive_queen.sql` (queen details)
   4. `004_registration.sql` (sign-up with a registration code, display names)
   5. `005_profile_update.sql` (change your own display name)
   6. `006_hive_actions.sql` (log per hive: notes)
   7. `007_action_types.sql` (varroa treatment, feeding, supers, inspection)
   8. `008_edit_hive_actions.sql` (edit and delete log entries)
   9. `009_batch_actions.sql` (log one action for several hives at once)
   10. `010_invitations.sql` (the owner invites beekeepers by email)
   11. `011_respond_invitations.sql` (accept or decline an invitation)
   12. `012_members.sql` (members overview and role changes)
   13. `013_remove_member.sql` (remove a member, cancel an invitation)
   14. `014_leave_apiary.sql` (a member leaves an apiary)
   15. `015_reminders.sql` (reminders on a hive or an apiary)
   16. `016_complete_reminders.sql` (mark reminders as done, delete them)
   17. `017_reminder_defaults.sql` (your own follow-up days per action type)
   18. `018_honey_harvests.sql` (honey harvests with lot numbers)
   19. `019_jar_sizes.sql` (jar sizes per user, with the four defaults)
   20. `020_jarrings.sql` (jarring honey into jars, with the kg checks)
   21. `021_honey_inventory.sql` (the honey inventory per role)
   22. `022_hive_moves.sql` (move a hive to another apiary, location history)
   23. `023_jar_removals.sql` (remove jars from a jarring, the jars left in the inventory)
   24. `024_edit_jarrings.sql` (edit and delete a jarring)
   25. `025_edit_jar_removals.sql` (change or undo a jar removal)
   26. `026_lot_number_limit.sql` (lot numbers of at most 5 digits after the year)
4. Finish the sign-up setup in the Supabase dashboard (see the header of `004_registration.sql`):
   - Authentication > Hooks > *Before User Created* > Postgres > `public.hook_check_registration_code`
   - Authentication > Sign In / Providers > Email: turn off *Confirm email*, minimum password length 8
   - Set the registration code in the SQL Editor (the live demo uses `123456`):
     `insert into private.registration_code (code) values ('...') on conflict (id) do update set code = excluded.code;`
5. Create an account in the app with *Create account* and the registration code.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Run

- `npm run web` runs the app in the browser (quick check; validate on a phone regularly).
- `npx expo start --tunnel` runs it on a phone with Expo Go (the tunnel is needed on Eduroam).
- `npx expo export -p web` builds the web app (with the service worker) into `dist/`.

### Android app (`.apk`)

Built in the cloud by [EAS](https://docs.expo.dev/build/setup/), with a free Expo account:

1. `npx eas-cli@latest login`
2. `npx eas-cli@latest init` (only the first time: links the project and adds its `projectId` to `app.json`; commit that)
3. `npx eas-cli@latest build --platform android --profile preview` gives a link to the `.apk`.

EAS skips files in `.gitignore`, so the build does not get your `.env`. Either add the two `EXPO_PUBLIC_…` variables
to the EAS project, or keep an `.easignore` that does not list `.env`. Without them the app cannot reach Supabase.

## Tests

Unit tests (Jest, `jest-expo`):

```
npm test
```

End-to-end tests with Cypress, with the app running on `http://localhost:8081`:

```
CYPRESS_TEST_EMAIL=you@example.com CYPRESS_TEST_PASSWORD=... npm run cypress:run

# optional: also run the real sign-up test (creates a new account each run)
CYPRESS_REGISTRATION_CODE=... npm run cypress:run
```

## Project Rules

- Keep the folder structure; folders may be added.
- UI is built on the base components in `src/components/primitives`.
- Everything is typed: no `null`, no `as` without a comment, no `never`.
- No API calls in components: everything goes through `src/services`.
- Styling lives in `*.styles.ts` files next to the component (or in `src/styles`); shared values in `src/theme/theme.ts`.

<p align="right">(<a href="#readme-top">back to top</a>)</p>
