# Analysis: WI-001-final-app

Status: **APPROVED** by Arthur on 2026-11-28. All blocking questions were resolved in the grill-me session (`grill-me.md`).
Template: `.adf/templates/analysis_template_v1.0.md`.

---

## 1. Purpose & Scope

### Naming Conventions
Follows the template table. Area codes: `ACCOUNT`, `MEMBER`, `MOVE`, `LOG`, `BATCH`, `REMIND`, `HONEY`, `STOCK`.

### 1.1 Purpose
Close the gap between the app idea (`.adf/sources/Idea mobile app.pdf`) and the current app. Apiaries, roles and hives with queen details already exist. The day-to-day beekeeping work is still on paper: what was done at a hive, by whom, when to come back, and how much honey was harvested and is left in jars.

### 1.2 Business Objective
Replace paper inspection cards and notebooks for beekeepers who share apiaries, so that:
- every member sees who did what and when per hive;
- follow-up work is not forgotten;
- extracted honey is traceable from jar to lot to hive and apiary, and the jar stock is known.

### 1.3 In Scope
- Self-registration protected by a registration code (new, DEC-002).
- (3) Invite beekeepers per apiary with a role, accept/decline, and member management.
- (6) Move a hive to another apiary with its full history.
- (8) Quick-entry action log per hive.
- (9) Batch action for selected hives of one apiary.
- (10) Reminders: manual, and suggested after certain actions, with per-user default intervals.
- (11) Honey harvest per hive (kg, lot number) and jarring into jars.
- (12) Honey inventory dashboard: jars by honey type and harvest year, filterable per source apiary, with stock removal.

### 1.4 Out of Scope
- Honey webshop / selling, prices (OQ-014).
- Colony weight monitoring (OQ-014).
- Offline data entry and sync (OQ-014).
- Inviting someone to all apiaries at once (OQ-002).
- Push notifications to other members' devices (OQ-011).
- Email delivery of invitations or registration codes (the owner shares these personally).
- Deleting a single hive (no such capability exists or is requested; OQ-016).
- Already delivered and unchanged: login, apiary CRUD, roles + RLS, apiary switcher, hive create/edit, queen details.

### 1.5 Actors & Stakeholders
| Actor / Stakeholder | Description |
| --- | --- |
| `OWNER` | Created the apiary. Can do everything, incl. delete the apiary, invite and manage members. Owns the honey from their apiaries. |
| `ADMINISTRATOR` | Member who may edit the apiary, hives, logs (all entries) and reminders. Cannot invite. |
| `CONTRIBUTOR` | Member who may add/edit hives, log actions, manage reminders, harvest and jar honey. |
| `READ_ONLY` | Member who may only view. |
| `INVITEE` | Person with a pending invitation (with or without an account yet). |
| `REGISTRAR` | Arthur, the app maintainer. Knows and changes the registration code. Not an in-app role. |
| Client (father) | Real user and test user. |
| Lecturer | Grades the final native app (deadline 2027-01-03). |

### 1.6 Assumptions
None. Derived decisions are recorded as `DEC-*` in section 9.

### 1.7 Constraints
- Final deliverable: native Android `.apk` (or iOS `.ipa`) on Toledo before 2027-01-03 23:59.
- The existing role model and permissions (README role table) stay valid.
- Existing data rules:
  - Hive name is unique within an apiary.
  - Deleting an apiary deletes its hives.
- Authorization and the registration code are enforced server-side (Row Level Security / server checks), not only in the app.
- No email delivery is available.

### 1.8 Dependencies
- Existing entities `Apiary`, `ApiaryMember`, `Hive`, `Queen` (migrations 001-003).
- Supabase Auth (email + password accounts).
- Device notification permission for local reminder notifications (INT-REMIND-001).

### 1.9 Source Material
- `.adf/sources/Idea mobile app.pdf` (scope items 1-12).
- Local notes `beekeeping app.txt` (early notes; not in the repo because it holds credentials).
- `README.md` (roadmap, role table).
- `supabase/migrations/001-003`.
- `.adf/project-context.md`.
- `.adf/work-items/WI-001-final-app/grill-me.md` (decisions of 2026-11-28).

---

## 2. Domain Model

### 2.1 Domain Overview
```text
User ──< ApiaryMember >── Apiary ──< Hive ──< HiveAction (type HONEY_HARVEST = HoneyHarvest)
 │                          │          └──< HiveLocationChange
 │                          ├──< Invitation (by email)
 │                          └──< Reminder (hive or apiary)
 ├── ReminderDefault (per action type)
 └── (as owner) JarSize, Jarring ──< JarringSource >── HoneyHarvest
                         └──< StockRemoval
RegistrationCode (single, server-side)
```

### 2.2 Persistent Entities

#### ENT-001 `Invitation`
- **Purpose:** pending access to one apiary with one role for an email address.
- **Attributes:** `apiary`, `email` (normalised to lowercase), `role` (`ADMINISTRATOR` | `CONTRIBUTOR` | `READ_ONLY`), `invitedBy`, `createdAt`, `status` (`InvitationStatus`: `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED`).
- **Lifecycle:** `PENDING` → `ACCEPTED` (creates `ApiaryMember`) | `DECLINED` (by invitee) | `CANCELLED` (by owner).
- **Invariants:**
  - INV-MEMBER-001: at most one `PENDING` invitation per apiary + email.
  - INV-MEMBER-002: role `OWNER` is never invitable.

#### ENT-002 `HiveLocationChange`
- **Purpose:** history of where a hive stood.
- **Attributes:** `hive`, `fromApiary`, `toApiary`, `movedBy`, `movedAt`.

#### ENT-003 `HiveAction`
- **Purpose:** one logged action on one hive.
- **Attributes:**
  - Common: `hive`, `type` (`HiveActionType`), `actionDate`, `author`, `note` (optional), `createdAt`, `updatedAt`.
  - Type-specific details:

| `HiveActionType` | Details |
| --- | --- |
| `VARROA_TREATMENT` | `product`, `dose` |
| `FEEDING` | `feedType`, `amount` |
| `SUPER_CHANGE` | `direction` (`ADDED` / `REMOVED`), `count` |
| `INSPECTION` | `isQueenSeen`, `isBroodSeen` (eggs/brood), `temperament` (`CALM` / `NERVOUS` / `AGGRESSIVE`) |
| `HONEY_HARVEST` | see ENT-005 |
| `NOTE` | note text required |

- **Field formats:** OQ-017 (deferred to story level). Examples: is `dose` free text or a number + unit; is `feedType` a list?

#### ENT-004 `Reminder`
- **Purpose:** follow-up task with a due date.
- **Attributes:** target (`hive` or `apiary`, exactly one), `title`, `dueDate`, `createdBy`, `sourceAction` (optional), `isDone`, `doneBy`, `doneAt`.
- **Lifecycle:** open → done (stays visible as done) | deleted.

#### ENT-004b `ReminderDefault`
- **Purpose:** a user's default follow-up interval per action type.
- **Attributes:** `user`, `actionType`, `days`.
- **Initial values:** `VARROA_TREATMENT` 14, `FEEDING` 7, `INSPECTION` 9.

#### ENT-005 `HoneyHarvest` (= `HiveAction` of type `HONEY_HARVEST`)
- **Attributes:** `hive`, `apiary` (at harvest time), `harvestDate`, `kg`, `honeyType` (`HoneyType`: `SPRING`, `SUMMER`, `HEATHER`, `FOREST`, `OTHER`), `lotNumber`, `owner` (owner of the apiary at harvest time).
- **Invariants:**
  - INV-HONEY-001: `lotNumber` has the format `YEAR-NN` (2 to 5 digits after the year, Story_038), is unique per owner, and is generated in sequence per owner per year. It may be edited and must stay unique.
  - INV-HONEY-002: `kg` > 0.

#### ENT-006 `JarSize`
- **Purpose:** an owner's list of jar sizes in grams.
- **Initial values:** 250, 450, 500, 1000.
- **Rule:** the owner adds and removes sizes. A size cannot be removed while jars of that size are in stock: OQ-018.

#### ENT-007 `Jarring`
- **Purpose:** filling jars from 1..n harvests.
- **Attributes:** `owner`, `jarringDate`, `honeyType`, `harvestYear`, sources (`JarringSource`: harvest + kg used), lines (jar size + count).
- **Invariants:**
  - INV-HONEY-003: all source harvests have the same `owner`, `honeyType` and harvest year.
  - INV-HONEY-004: kg used per harvest ≤ the harvest's remaining kg.

#### ENT-008 `StockRemoval`
- **Attributes:** `owner`, jar size, honey type, harvest year, `count`, `reason` (`RemovalReason`: `SOLD`, `GIFT`, `OWN_USE`, `BROKEN`), `removedBy`, `removedAt`.
- **Invariants:**
  - INV-STOCK-001: the count removed ≤ the jars in stock for that size + type + year.
  - Which jarring the removal comes from (needed for lot traceability): OQ-019.

#### ENT-010 `Profile`
- **Purpose:** the display name shown as author (DEC-005).
- **Attributes:** `user`, `displayName` (required for new accounts; empty for older accounts, then email is shown).

#### ENT-009 `RegistrationCode`
- **Purpose:** single secret that a new user must enter to register.
- **Rule:** stored server-side only. Changed by the `REGISTRAR` in the database.

---

## 3. Functional Capabilities

Notation: **Contributor+** = `OWNER`, `ADMINISTRATOR`, `CONTRIBUTOR` of the apiary.

### CAP-001 `RegisterAccount`
- **Actors:** a new user (not logged in).
- **Flow:** enter email + password + registration code → the account is created → the user is logged in → pending invitations for that email are shown.
- **Business rules:**
  - BR-ACCOUNT-001: registration fails unless the code equals the current `RegistrationCode`. Checked server-side.
  - BR-ACCOUNT-002: email must be unique among accounts. Password rules: see OQ-020.
- **Alternative flows:**
  - AF-ACCOUNT-001: wrong code → error. No account is created and the response does not reveal whether the email exists.

### CAP-002 `InviteBeekeeper`
- **Actors:** `OWNER` only (BR-MEMBER-001).
- **Flow:** on an apiary, enter an email + role → a `PENDING` `Invitation` is stored.
- **Business rules:**
  - BR-MEMBER-002: invitations are per apiary only.
  - BR-MEMBER-003: inviting an email that is already a member of the apiary is rejected.
  - BR-MEMBER-004: the email may belong to no account yet. The invitation then waits for registration.

### CAP-003 `RespondToInvitation`
- **Actors:** the `INVITEE` (logged in with the invited email).
- **Flow:** an "Invitations" block at the top of the apiaries list shows the pending invitations (apiary name, role, invited by) → accept (becomes `ApiaryMember` with that role, apiary appears in the list) or decline.

### CAP-004 `ManageMembers`
- **Actors:** `OWNER` (change role, remove member, cancel a pending invitation); any non-owner member (leave the apiary).
- **Business rules:**
  - BR-MEMBER-005: the owner cannot leave, be removed or lose the `OWNER` role.
  - BR-MEMBER-006: the owner sees the list of members and pending invitations of the apiary.

### CAP-005 `MoveHive`
- **Actors:** a user who is Contributor+ in both the source and the target apiary (BR-MOVE-001).
- **Flow:** choose the target apiary → the hive moves → a `HiveLocationChange` is recorded.
- **Business rules:**
  - BR-MOVE-002: if the target apiary already has a hive with the same name, the move is blocked with a message to rename the hive first.
  - BR-MOVE-003: the full history moves with the hive (action log, honey harvests, location history). It is visible to members of the current apiary only. Members of the old apiary lose access.
  - BR-MOVE-004: honey harvests keep the apiary and owner of the moment of harvest, for traceability.
  - Whether open reminders on the hive move along: OQ-021.

### CAP-006 `LogHiveAction`
- **Actors:** Contributor+.
- **Flow:** on a hive, pick an action type, fill in the details, date (default today) and an optional note, then save.
- **Business rules:**
  - BR-LOG-001: the author and the creation time are recorded automatically.
  - BR-LOG-002: the author may edit and delete their own entries.
  - BR-LOG-003: `OWNER` and `ADMINISTRATOR` may edit and delete any entry.
  - BR-LOG-004: `READ_ONLY` members see the log but cannot change it.
  - BR-LOG-005: after saving `VARROA_TREATMENT`, `FEEDING` or `INSPECTION`, the app suggests a follow-up reminder (CAP-008).
  - BR-LOG-006: saving `HONEY_HARVEST` is CAP-010.

### CAP-007 `LogBatchAction`
- **Actors:** Contributor+ of the apiary.
- **Flow:** on an apiary, pick an action type, fill it in once; all hives are pre-selected and the user can untick some → save.
- **Business rules:**
  - BR-BATCH-001: saving creates one separate `HiveAction` per selected hive.
  - BR-BATCH-002: `HONEY_HARVEST` is not available as a batch action.
  - BR-BATCH-003: at least one hive must be selected.
  - BR-BATCH-004: the follow-up suggestion after a batch action creates ONE reminder for the apiary.

### CAP-008 `ScheduleReminder`
- **Actors:** Contributor+.
- **Flow (suggested):** after BR-LOG-005, the app proposes `actionDate + ReminderDefault.days` with a title → the user accepts, changes the date or skips.
- **Flow (manual):** create a reminder with a title and due date on a hive or an apiary.
- **Business rules:**
  - BR-REMIND-001: on its due date, a local notification is shown on the device that created the reminder. Other members only see it in the in-app list.
  - BR-REMIND-002: the in-app list shows upcoming and overdue reminders per apiary. Done reminders stay visible with who and when.

### CAP-009 `CompleteReminder`
- **Actors:** Contributor+.
- **Flow:** mark a reminder as done (records `doneBy`, `doneAt`) or delete it.

### CAP-009b `ManageReminderDefaults`
- **Actors:** any logged-in user, for their own settings.
- **Flow:** a settings screen shows the default days per action type; the user changes them and saves.
- **Rule:** BR-REMIND-003: days must be a whole number ≥ 1 (OQ-022 for an upper limit).

### CAP-010 `RecordHoneyHarvest`
- **Actors:** Contributor+.
- **Flow:** on a hive, log `HONEY_HARVEST` with date, kg and honey type → a lot number is generated (INV-HONEY-001) and shown. It is editable.

### CAP-011 `JarHoney`
- **Actors:** the `OWNER`, or Contributor+ for harvests from that apiary (BR-STOCK-001).
- **Flow:** pick 1..n harvests (same owner, type and year) with remaining kg → enter kg used per harvest and the jars filled (size + count) → save. Stock increases.
- **Business rules:**
  - INV-HONEY-003 and INV-HONEY-004 apply.
  - Whether the filled weight must match the kg used: OQ-023.

### CAP-012 `RemoveJars`
- **Actors:** as CAP-011.
- **Flow:** pick size + type + year, enter a count and a reason → save. Stock decreases (INV-STOCK-001).

### CAP-013 `ManageJarSizes`
- **Actors:** `OWNER` (for their own list).
- **Flow:** add a size in grams (whole number > 0, no duplicates) or remove one.

### CAP-014 `ViewHoneyInventory`
- **Actors:**
  - `OWNER`: sees the stock of all apiaries they own.
  - Contributor+ members: see the stock of the apiaries where they are Contributor+ (BR-STOCK-002).
- **Flow:** jar counts grouped by honey type and harvest year (and jar size). Filter per source apiary. Traceability shows which lots and hives a jarring came from.
- **Business rules:**
  - BR-STOCK-003: honey records stay when an apiary is deleted (OQ-015). They are then shown with a "deleted apiary/hive" label and remain the owner's stock.
  - How the per-apiary filter works for a jarring that mixes apiaries: OQ-024.

---

## 4. Validation & Error Behaviour
- Follow the existing pattern: field validation in forms before saving; server constraints and RLS as the last line; errors mapped to readable messages (`src/utils/errorMessages.ts`).
- Error categories: validation (missing or invalid field), authorization (role not allowed), conflict (duplicate name on move, duplicate invitation, duplicate lot number, kg over the remaining amount, removing more jars than in stock), network.
- Batch action (BR-BATCH-001): all entries are saved, or none (no partial batch).

## 5. Security & Data Protection
- **5.1 Authentication:** email + password. Registration requires the server-checked code (BR-ACCOUNT-001).
- **5.2 Authorization:** per capability, as listed in section 3. Enforced server-side.
- **5.3 Sensitive data:**
  - The registration code is never sent to the app or stored in the repo.
  - An invitee's email is visible to the owner of that apiary.
  - Members see each other's names/emails as authors: OQ-025 (what is shown as author).
- **5.4 Audit:** author and time on actions, moves, reminder completion, stock removal.
- **5.5 Deletion (OQ-015):**
  - Apiary delete → hives, logs, reminders, invitations and members are deleted.
  - Honey harvests, jarrings and stock removals are kept for the owner.

## 6. Integrations & External Dependencies
- INT-REMIND-001: local device notifications on the due date. The app asks for notification permission. If the permission is denied, the reminder still appears in the in-app list.

## 7. Business Events
`AccountRegistered`, `BeekeeperInvited`, `InvitationAccepted`, `InvitationDeclined`, `InvitationCancelled`, `MemberRoleChanged`, `MemberRemoved`, `MemberLeft`, `HiveMoved`, `HiveActionLogged`, `BatchActionLogged`, `ReminderScheduled`, `ReminderCompleted`, `HoneyHarvested`, `HoneyJarred`, `JarsRemoved`.

## 8. Non-Functional Requirements
- NFR-USAB-001: quick entry at the hive. Logging a common action takes one form on one screen, with today as the default date.
- NFR-PLAT-001: works on Android (final `.apk`), and keeps working on the web PWA and iOS. iOS build: see project context open question 2.
- NFR-SEC-001: all rules in section 5 are enforced server-side.
- No measurable performance targets were given.

---

## 9. Open Questions & Decisions

| ID | Question / Decision | Status | Decision / Answer | Owner |
| --- | --- | --- | --- | --- |
| DEC-001 | Work item covers all open idea items 3, 6, 8-12 | RESOLVED | Yes | Arthur |
| DEC-002 | Self-registration | RESOLVED | Yes, with email + password + one secret registration code, checked server-side, changeable in the database | Arthur |
| DEC-003 | Honey harvest log entry = honey extraction record | RESOLVED | One entry; it appears in the hive log | Arthur |
| DEC-005 | Users have a display name (`Profile`) | RESOLVED | Required at sign-up, editable in Settings, email as fallback; shown as author everywhere | Arthur |
| DEC-004 | A harvest carries the honey type | RESOLVED | Derived from INV-HONEY-003: jarring groups by type, so the type is set at harvest | Arthur (confirm) |
| OQ-001 | How to invite? | RESOLVED | By email; a pending invitation that the invitee accepts or declines in the Invitations block on the home screen; also for emails without an account yet | Arthur |
| OQ-002 | Invite to all apiaries at once? | RESOLVED | No, per apiary | Arthur |
| OQ-003 | Member management? | RESOLVED | Owner: change role, remove member, cancel invite. Member: leave | Arthur |
| OQ-004 | Who invites? | RESOLVED | Owner only | Arthur |
| OQ-005 | Who moves; name clash? | RESOLVED | Contributor+ in both apiaries; a name clash blocks the move | Arthur |
| OQ-006 | History on move? | RESOLVED | Everything moves; only members of the current apiary see it | Arthur |
| OQ-007 | Action types? | RESOLVED | Varroa treatment, feeding, super change, inspection, honey harvest, note | Arthur |
| OQ-008 | Who logs / edits? | RESOLVED | Contributor+ logs; the author edits/deletes own; owner/admin edit/delete all | Arthur |
| OQ-009 | Batch? | RESOLVED | All hives ticked, can untick; one entry per hive; no harvest | Arthur |
| OQ-010 | Automated reminders? | RESOLVED | Suggested after varroa (14 d), feeding (7 d), inspection (9 d); per-user default days in settings | Arthur |
| OQ-011 | Reminder delivery? | RESOLVED | In-app list for all members + local notification on the creating device; contributor+ create/complete; done stays visible | Arthur |
| OQ-012 | Honey recording? | RESOLVED | Harvest in kg with type and lot `YEAR-NN`; jarring from 1..n harvests (same type/year), kg check blocks going over; per-owner jar sizes (default 250/450/500/1000 g); removal with a reason | Arthur |
| OQ-013 | Inventory visibility? | RESOLVED | Owner's stock; contributor+ handle and see the stock of their apiaries | Arthur |
| OQ-014 | Out of scope? | RESOLVED | Webshop, weight monitoring, offline: out | Arthur |
| OQ-015 | Data on delete? | RESOLVED | Logs and reminders are deleted; honey records are kept | Arthur |
| OQ-016 | Single-hive delete? | DEFERRED | Not requested; no such capability today | Arthur |
| OQ-017 | Exact field formats per action type (free text vs. lists, units) | RESOLVED | Varroa product + dose: free text. Feeding type: list (sugar syrup, fondant, honey, pollen, other) + amount number with unit (L, kg). Super count: whole number 1-5 | Arthur |
| OQ-018 | Remove a jar size that still has stock? | RESOLVED | Removing a size only hides it for new jarrings; existing stock stays visible | Arthur |
| OQ-019 | Stock removal: which jarring/lot does it come from (traceability of removed jars)? | SUPERSEDED | Was: by size + type + year only. Now (CR-003, Arthur 2026-12-05): a removal comes from one jarring | Arthur |
| OQ-020 | Password rules for registration (min. length)? | RESOLVED | Minimum 8 characters | Arthur |
| OQ-021 | Do open reminders on a hive move along with the hive? | RESOLVED | Yes, open hive reminders move with the hive | Arthur |
| OQ-022 | Upper limit for default reminder days? | RESOLVED | Default days 1-365 | Arthur |
| OQ-023 | Must jars filled (count × size) match the kg used? | RESOLVED | Jar weight (count x size) must be <= kg used; the difference is shown as info | Arthur |
| OQ-024 | Per-apiary filter for a jarring that mixes apiaries? | RESOLVED | A mixed jarring shows under every contributing apiary, labelled "mixed"; no split totals | Arthur |
| OQ-025 | What is shown as author: email or a display name (no profile name exists yet)? | RESOLVED | Display name: required at sign-up, editable in Settings, email as fallback when empty (DEC-005) | Arthur |

OQ-017 to OQ-025 were resolved during story writing (2026-11-28).

## 10. Traceability
| Analysis ID | Source Requirement | Related Architecture | Related Epic / Story | Related Test |
| --- | --- | --- | --- | --- |
| CAP-001 | DEC-002 (grill-me) | — | — | — |
| CAP-002, CAP-003, CAP-004 | Idea item 3 | — | — | — |
| CAP-005 | Idea items 5, 6 | — | — | — |
| CAP-006 | Idea item 8 | — | — | — |
| CAP-007 | Idea item 9 | — | — | — |
| CAP-008, CAP-009, CAP-009b | Idea item 10 | — | — | — |
| CAP-010, CAP-011 | Idea item 11 | — | — | — |
| CAP-012, CAP-013, CAP-014 | Idea item 12 | — | — | — |
