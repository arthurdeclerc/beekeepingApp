# Stories: WI-001-final-app

Sources:
- `analysis.md` (approved, all OQs resolved)
- `../../architecture/architecture.md`
- ADR001-ADR007

Generated 2026-11-28 by `story-writer`.

**Delivery contexts:**
- **MVP**: must be in the final `.apk` (deadline 2027-01-03).
- **Nice-to-have**: built if time allows.
- **Change Request**: added after the first backlog was written (CR-001: restyle the whole app; CR-002: dark mode; Arthur 2026-12-04). CR-003 to CR-005: user feedback round 1 (2026-12-05, see `user-feedback.md`). CR-006: problems found in the app review of 2026-12-22 (code, database, hosted site and Cypress; Story_029 to Story_040).

**Layer tags** (from architecture): `DB` (migration: table, RLS, RPC), `Service`, `State`, `UI`, `Native` (device APIs), `Test`.

**Definition of Done (every story):**
- The migration file is added to `supabase/migrations` and listed in the README.
- Services parse every row (no unchecked casts).
- Rules are enforced server-side (NFR-SEC-001).
- Unit tests (jest-expo) cover the new pure logic. A Cypress spec covers the happy flow where the story marks it.
- In-code docs reference the Story id.
- The story is committed and pushed on its own branch.

---

# MVP

## Epic A: Account & Profile
- **Purpose:** let new beekeepers create an account safely and show who they are.
- **Scope:** sign-up with registration code; display name.
- **Out of scope:** password reset, email confirmation.
- **Sources:** CAP-001, DEC-002, DEC-005, BR-ACCOUNT-001..002, AF-ACCOUNT-001, OQ-020, OQ-025, ENT-009, ENT-010, ADR002, ADR007.

### Story_001: Register an account with a registration code
- **Epic:** A | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** None
- **Description:** As a new beekeeper, I want to create an account with my email, password, display name and the registration code I got from Arthur, so that I can use HiveMind without someone creating my account by hand.
- **Deliverables:**
  - A "Create account" screen reachable from the login screen.
  - Server-side code check via the `before_user_created` hook; the code itself is set only in the dashboard.
  - A profile with the display name.
  - After sign-up the user is logged in and lands on the apiaries list.
  - jest-expo test setup (`npm test`), per ADR007.
- **Business rules:**
  - BR-ACCOUNT-001: the code must match the stored registration code.
  - BR-ACCOUNT-002: unique email.
  - Password ≥ 8 characters (OQ-020).
  - Display name is required (DEC-005).
- **Acceptance criteria:**
  1. Given a valid email, password (≥ 8), display name and the correct code, when I submit, then my account exists, I am logged in and I see the apiaries list.
  2. Given a wrong code, when I submit, then I see "Invalid registration code" and no account is created.
  3. Given an email that is already registered, when I submit, then I see an error that does not reveal anything beyond "could not create account" (AF-ACCOUNT-001).
  4. Given empty fields or a password shorter than 8, the form shows field errors and does not submit.
  5. The registration code does not appear in the app bundle or the repository.
- **Test scenarios:**
  - Happy sign-up (Cypress).
  - Wrong code.
  - Duplicate email.
  - Short password, empty name (unit: form validation).
  - Code rotated in the DB → the old code fails.
- **Regression:** Yes.
- **Traceability:** CAP-001, DEC-002, DEC-005, BR-ACCOUNT-001/002, AF-ACCOUNT-001, OQ-020.
- **Demo:** create a new account with the code; show the wrong code being rejected.
- **Value:** beekeepers can join without manual account work.
- **Out of scope:** email confirmation (off, R2 accepted), password reset.
- **Spike first:** R1. Verify the hook is available and receives the sign-up metadata; otherwise fall back to ADR002 option 2 and inform the user.

### Story_002: Change my display name in Settings
- **Epic:** A | **Context:** MVP | **Layers:** DB, Service, State, UI | **Dependencies:** Story_001
- **Description:** As a beekeeper, I want to set or change my display name in Settings, so that others see who did what (also for accounts created before sign-up existed).
- **Deliverables:** a Settings screen reachable from the home screen, with a display name field. The email is shown as fallback wherever a name is missing.
- **Business rules:** DEC-005. The name is required when saving (not empty after trimming).
- **Acceptance criteria:**
  1. When I save a new name, then it is shown as author on my entries afterwards.
  2. An account without a name is shown by its email.
  3. Saving an empty name is rejected with a field error.
- **Test scenarios:** change name; old account fallback; empty name (unit).
- **Regression:** No.
- **Traceability:** DEC-005, OQ-025.
- **Demo:** change the name and see it in Settings.
- **Value:** recognizable authors.

## Epic B: Shared apiaries
- **Purpose:** the owner shares an apiary with other beekeepers, with roles.
- **Scope:** invite, respond, manage members, leave.
- **Sources:** idea item 3, CAP-002..004, BR-MEMBER-001..006, INV-MEMBER-001..002, OQ-001..004, ADR003.

### Story_003: Owner invites a beekeeper to an apiary
- **Epic:** B | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** None
- **Description:** As an apiary owner, I want to invite a beekeeper by email with a role, so that we can work on the same apiary.
- **Deliverables:** an "Invite" form on the apiary (email + role: administrator, contributor or read-only), and a list of pending invitations for the owner.
- **Business rules:**
  - BR-MEMBER-001: owner only.
  - BR-MEMBER-002: per apiary.
  - BR-MEMBER-003: an existing member cannot be invited.
  - BR-MEMBER-004: the email may have no account yet.
  - INV-MEMBER-001: at most one pending invitation per apiary + email.
  - INV-MEMBER-002: the owner role cannot be invited.
  - The email is stored in lowercase.
- **Acceptance criteria:**
  1. As owner, when I invite `x@y.be` as contributor, then a pending invitation appears in my apiary's invitations list.
  2. Inviting the same email again while one is pending is rejected.
  3. Inviting a current member is rejected.
  4. An administrator, contributor or read-only member does not see the invite option, and the server rejects the call.
  5. An email without an account can be invited.
- **Test scenarios:**
  - Happy invite (Cypress).
  - Duplicate pending invitation.
  - Already a member.
  - Non-owner (server rejects).
  - Invalid email format (unit).
  - Uppercase email is normalised.
- **Regression:** Yes.
- **Traceability:** CAP-002, OQ-001, OQ-002, OQ-004.
- **Demo:** invite a contributor; see the invitation pending.
- **Value:** sharing an apiary starts.
- **Out of scope:** email sending; inviting to all apiaries at once.

### Story_004: Invitee accepts or declines an invitation
- **Epic:** B | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_003 (Story_001 for invitees without an account)
- **Description:** As an invited beekeeper, I want to see my invitations at the top of my apiaries list and accept or decline them, so that I get access only when I want it.
- **Deliverables:** an "Invitations" block on the home screen (apiary name, role, invited by) with Accept/Decline buttons; the `accept_invitation` and `decline_invitation` RPCs.
- **Business rules:** CAP-003. Matching is on the account email (ADR003). Accept creates a member with the invited role.
- **Acceptance criteria:**
  1. Given a pending invitation for my email, when I log in, then I see it in the Invitations block.
  2. When I accept, then the apiary appears in my list with the invited role, and the invitation disappears.
  3. When I decline, then it disappears, I get no access, and the owner sees it as declined.
  4. An invitation sent before I registered is shown after my first login.
  5. I cannot accept an invitation that was sent to another email (server rejects).
- **Test scenarios:**
  - Accept (Cypress, two accounts).
  - Decline.
  - Invitation before sign-up.
  - Cancelled invitation can't be accepted.
  - Foreign invitation id rejected.
- **Regression:** Yes.
- **Traceability:** CAP-003, OQ-001.
- **Demo:** second account accepts and sees the shared apiary.
- **Value:** two beekeepers share live data.

### Story_005: Owner sees members and changes a member's role
- **Epic:** B | **Context:** MVP | **Layers:** DB, Service, State, UI | **Dependencies:** Story_004
- **Description:** As an apiary owner, I want to see who has access with which role and change a role, so that I control who may change what.
- **Deliverables:** a Members screen (name/email, role) showing the members and the pending invitations; a role picker per member.
- **Business rules:**
  - BR-MEMBER-005: the owner row cannot be changed.
  - BR-MEMBER-006: the owner sees the members and pending invitations.
  - Roles: administrator, contributor, read-only.
- **Acceptance criteria:**
  1. The owner sees every member with their display name (email fallback) and role.
  2. When the owner changes a contributor to read-only, then that member can no longer add hives (server enforced).
  3. The owner's own row has no role picker; the server rejects changing it.
  4. Non-owners do not see the role controls.
- **Test scenarios:** change role and verify permissions; owner row protected; non-owner call rejected.
- **Regression:** Yes.
- **Traceability:** CAP-004, OQ-003.
- **Demo:** demote a member to read-only and show that the add-hive button is gone for them.
- **Value:** access control in practice.

### Story_006: Owner removes a member or cancels an invitation
- **Epic:** B | **Context:** MVP | **Layers:** DB, Service, UI | **Dependencies:** Story_005
- **Description:** As an apiary owner, I want to remove a member or cancel a pending invitation, so that people who should no longer have access lose it.
- **Deliverables:** remove and cancel actions with a confirmation dialog on the Members screen.
- **Business rules:** BR-MEMBER-005 (the owner can't be removed). A cancelled invitation can no longer be accepted.
- **Acceptance criteria:**
  1. After removal, the apiary disappears from the removed user's list and the user has no data access (server).
  2. A cancelled invitation disappears for the invitee and cannot be accepted.
  3. Removing the owner is impossible.
- **Test scenarios:** remove member; cancel invitation; accept after cancel fails; owner protected.
- **Regression:** Yes.
- **Traceability:** CAP-004, OQ-003.
- **Demo:** remove a member; their access is gone.
- **Value:** access can be revoked.

### Story_007: Member leaves an apiary
- **Epic:** B | **Context:** MVP | **Layers:** DB, Service, UI | **Dependencies:** Story_004
- **Description:** As a member (not the owner), I want to leave an apiary, so that it no longer shows up in my list.
- **Deliverables:** a "Leave apiary" action with confirmation, for non-owners.
- **Business rules:** BR-MEMBER-005 (the owner cannot leave).
- **Acceptance criteria:**
  1. After leaving, the apiary is gone from my list and I have no access.
  2. The owner does not see a leave option; the server rejects it for the owner.
- **Test scenarios:** leave; owner blocked.
- **Regression:** No.
- **Traceability:** CAP-004, OQ-003.
- **Demo:** leave a shared apiary.
- **Value:** members control their own list.

## Epic C: Hive log
- **Purpose:** replace paper cards. Who did what and when, per hive.
- **Scope:** log entries per hive, edit/delete, batch per apiary.
- **Sources:** idea items 8-9, CAP-006, CAP-007, BR-LOG-001..006, BR-BATCH-001..004, OQ-007..009, OQ-017, ADR004.

### Story_008: Log a note on a hive and view the hive log
- **Epic:** C | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_002 (author name)
- **Description:** As a contributor, I want to write a dated note on a hive and see the hive's log, so that everyone knows what happened at that hive.
- **Deliverables:**
  - A hive detail/log screen with entries, newest first (date, type, author, note).
  - An "Add entry" form, with type `NOTE` in this story.
  - The `hive_actions` table with RLS (ADR004), built so that later types plug in.
- **Business rules:**
  - BR-LOG-001: author and time are recorded automatically.
  - BR-LOG-004: read-only members only view.
  - The date defaults to today.
  - A `NOTE` requires text.
- **Acceptance criteria:**
  1. As a contributor, when I save a note, then it appears at the top of the hive log with my display name and the date.
  2. A read-only member sees the log but has no add button; the server rejects an insert.
  3. A note with empty text is rejected.
  4. A member of another apiary cannot read this hive's log.
- **Test scenarios:**
  - Add note (Cypress).
  - Read-only blocked.
  - Empty note.
  - Parse function unit tests (the valid row and the invalid row).
- **Regression:** Yes.
- **Traceability:** CAP-006, BR-LOG-001/004, NFR-USAB-001.
- **Demo:** write a note on a hive; the second account sees it.
- **Value:** the first digital hive card.

### Story_009: Log varroa treatment, feeding, super change and inspection
- **Epic:** C | **Context:** MVP | **Layers:** DB, Service, UI, Test | **Dependencies:** Story_008
- **Description:** As a contributor, I want to log the common beekeeping actions with their specific fields in one quick form, so that the details are recorded the same way every time.
- **Deliverables:** type picker plus a form per type, shown in the log with a short summary.
- **Business rules (OQ-017):**
  - `VARROA_TREATMENT`: product and dose, both free text and required.
  - `FEEDING`: feed type from a list (sugar syrup, fondant, honey, pollen, other) + amount (number > 0) + unit (L, kg).
  - `SUPER_CHANGE`: direction (added or removed) + count (whole number 1-5).
  - `INSPECTION`: queen seen (yes/no), eggs or brood seen (yes/no), temperament (calm, nervous or aggressive).
  - Every type takes an optional note.
- **Acceptance criteria:**
  1. Each of the four types can be saved with valid fields and shows in the log with its details.
  2. Invalid fields are blocked in the form and rejected by the DB checks: missing product, amount ≤ 0, super count 0 or 6.
  3. One screen, one save button, date defaulting to today (NFR-USAB-001).
- **Test scenarios:**
  - Each type happy path.
  - Boundary values (count 1 and 5 ok; 0 and 6 rejected).
  - Unit tests for the detail validators and parsers per type.
- **Regression:** Yes.
- **Traceability:** CAP-006, OQ-007, OQ-017.
- **Demo:** log a feeding of 2 L sugar syrup and an inspection.
- **Value:** structured, comparable hive history.

### Story_010: Edit and delete log entries
- **Epic:** C | **Context:** MVP | **Layers:** DB, Service, UI | **Dependencies:** Story_009
- **Description:** As the author of an entry, or as owner/administrator, I want to correct or remove a log entry, so that mistakes don't stay in the history.
- **Deliverables:** edit and delete on a log entry, with a delete confirmation.
- **Business rules:**
  - BR-LOG-002: the author edits and deletes their own entries.
  - BR-LOG-003: owner and administrator edit and delete any entry.
  - `updatedAt` is set on edit.
- **Acceptance criteria:**
  1. The author can edit and delete their own entry.
  2. A contributor cannot edit or delete someone else's entry (no buttons; the server rejects).
  3. The owner and administrators can edit and delete any entry.
- **Test scenarios:** the author, another contributor, the admin and the owner each try to edit and delete.
- **Regression:** Yes.
- **Traceability:** CAP-006, OQ-008.
- **Demo:** fix a typo in my entry; the admin deletes a wrong entry.
- **Value:** trustworthy log.

### Story_011: Log one action for several hives of an apiary at once
- **Epic:** C | **Context:** MVP | **Layers:** DB, Service, UI, Test | **Dependencies:** Story_009
- **Description:** As a contributor, I want to log one action for all (or selected) hives of an apiary in one go, so that "fed all hives with 2 L syrup" takes one entry form.
- **Deliverables:** a batch screen on the apiary: pick a type (no honey harvest), fill it in once, hives pre-ticked with untick possible; the `log_batch_action` RPC.
- **Business rules:**
  - BR-BATCH-001: one entry per selected hive, all or nothing.
  - BR-BATCH-002: no harvest.
  - BR-BATCH-003: at least one hive.
  - Same field rules as Story_009.
- **Acceptance criteria:**
  1. With 5 hives ticked, saving creates 5 entries, visible in each hive's log.
  2. Unticked hives get no entry.
  3. With 0 hives ticked, saving is disabled and the server rejects it.
  4. If saving fails, no hive gets an entry.
  5. Honey harvest is not offered.
- **Test scenarios:** all hives; subset; none; server failure leaves no entries; read-only blocked.
- **Regression:** Yes.
- **Traceability:** CAP-007, OQ-009.
- **Demo:** feed a whole apiary in one action.
- **Value:** saves time at the apiary.

## Epic D: Reminders
- **Purpose:** follow-up work is not forgotten.
- **Sources:** idea item 10, CAP-008, CAP-009, CAP-009b, BR-REMIND-001..003, OQ-010, OQ-011, OQ-021, OQ-022, ADR006.

### Story_012: Create a reminder and see an apiary's reminders
- **Epic:** D | **Context:** MVP | **Layers:** DB, Service, State, UI | **Dependencies:** Story_008
- **Description:** As a contributor, I want to create a reminder (title + due date) on a hive or a whole apiary and see the apiary's reminders, so that we all know what is planned.
- **Deliverables:**
  - The `reminders` table with RLS.
  - A reminders list per apiary (overdue first, then upcoming).
  - A create form with a hive-or-apiary choice.
  - Hive reminders also visible on the hive screen.
- **Business rules:** contributor+ create; all members read; exactly one target (hive or apiary).
- **Acceptance criteria:**
  1. A contributor creates a reminder on a hive and on the apiary; both appear in the apiary list.
  2. Overdue reminders are visually marked and listed first.
  3. Read-only members see the list but cannot create.
- **Test scenarios:** create hive reminder; create apiary reminder; overdue sorting (unit); read-only blocked.
- **Regression:** Yes.
- **Traceability:** CAP-008 (manual flow), BR-REMIND-002.
- **Demo:** plan "Check queen" for next week on hive 3.
- **Value:** a shared to-do list per apiary.

### Story_013: Complete or delete a reminder
- **Epic:** D | **Context:** MVP | **Layers:** DB, Service, UI | **Dependencies:** Story_012
- **Description:** As a contributor, I want to mark a reminder as done or delete it, so that the list shows what is still open and who finished what.
- **Deliverables:** "Done" and "Delete" actions. Done reminders stay visible (greyed) with who and when.
- **Business rules:** CAP-009; contributor+ only.
- **Acceptance criteria:**
  1. Marking done records my name and the time and moves the reminder to the done section.
  2. Deleting removes it for everyone.
  3. Read-only members cannot complete or delete.
- **Test scenarios:** complete; delete; read-only blocked.
- **Regression:** No.
- **Traceability:** CAP-009, BR-REMIND-002.
- **Demo:** tick off a reminder.
- **Value:** a clear status of follow-ups.

### Story_014: Get a follow-up reminder suggestion after logging
- **Epic:** D | **Context:** MVP | **Layers:** Service, State, UI, Test | **Dependencies:** Story_009, Story_011, Story_012
- **Description:** As a contributor, I want the app to suggest a follow-up reminder after a varroa treatment, feeding or inspection, so that I don't have to remember to plan it.
- **Deliverables:**
  - After saving these types, a prompt offering a reminder with the date `actionDate + default days` and a pre-filled title.
  - Accept, change the date, or skip.
  - Defaults are 14/7/9, or the user's own values once Story_015 exists.
- **Business rules:**
  - BR-LOG-005.
  - BR-BATCH-004: after a batch action, ONE reminder for the apiary.
  - No suggestion after a note, a super change or a harvest.
- **Acceptance criteria:**
  1. After logging a varroa treatment on 2026-12-01, the suggestion shows 2026-12-15.
  2. Accepting creates the reminder on that hive; skipping creates nothing.
  3. After a batch feeding, accepting creates one apiary reminder.
  4. No prompt after a note or a super change.
- **Test scenarios:**
  - Unit: date calculation per type, including the month and year boundary.
  - Accept, skip, change date.
  - Batch → apiary reminder.
- **Regression:** Yes.
- **Traceability:** CAP-008 (suggested flow), OQ-010, BR-BATCH-004.
- **Demo:** log a treatment and accept the suggested check two weeks later.
- **Value:** the "automated reminders" from the idea document.

### Story_015: Set my default follow-up days per action type
- **Epic:** D | **Context:** MVP | **Layers:** DB, Service, UI, Test | **Dependencies:** Story_002, Story_014
- **Description:** As a beekeeper, I want to change how many days later each follow-up is suggested, so that suggestions match my own routine.
- **Deliverables:** a section in Settings with days per type (varroa, feeding, inspection), saved per user (`reminder_defaults`).
- **Business rules:** whole number 1-365 (OQ-022). When no value is saved, the defaults 14/7/9 apply.
- **Acceptance criteria:**
  1. After I set feeding to 10, the next feeding suggestion is 10 days later.
  2. 0 and 366 are rejected.
  3. Another user still gets their own values.
- **Test scenarios:** change and verify the suggestion; bounds 1 and 365 accepted, 0 and 366 rejected (unit); per-user isolation.
- **Regression:** No.
- **Traceability:** CAP-009b, OQ-010, OQ-022.
- **Demo:** change the feeding default and log a feeding.
- **Value:** personal routine.

## Epic E: Moving hives
- **Sources:** idea items 5-6, CAP-005, BR-MOVE-001..004, OQ-005, OQ-006, OQ-021, ADR001.

### Story_016: Move a hive to another apiary with its history
- **Epic:** E | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_008 (log to carry), Story_012 (reminders to carry), Story_017 (harvests keep their apiary)
- **Description:** As a contributor in two apiaries, I want to move a hive from one to the other, so that migratory beekeeping (orchards, heather) keeps the hive's full history.
- **Deliverables:**
  - A "Move hive" action: pick a target among the apiaries where I'm contributor+.
  - The `move_hive` RPC.
  - A location history list on the hive.
- **Business rules:**
  - BR-MOVE-001: contributor+ in both apiaries.
  - BR-MOVE-002: a name clash in the target blocks the move.
  - BR-MOVE-003: log and harvests move with the hive; old apiary members lose access.
  - BR-MOVE-004: harvests keep their original apiary.
  - OQ-021: open hive reminders move too.
- **Acceptance criteria:**
  1. After the move, the hive appears in the target apiary with all log entries and open reminders, and the location history shows from → to, date and who.
  2. A member of only the old apiary no longer sees the hive.
  3. If the target already has a hive with that name, the move is blocked with "Rename the hive first".
  4. A user who is read-only in the target cannot move (no option; the server rejects).
  5. Existing harvests still show their original apiary.
- **Test scenarios:** happy move (Cypress); name clash; role missing in target; old member loses access; reminder moves.
- **Regression:** Yes.
- **Traceability:** CAP-005, OQ-005, OQ-006, OQ-021.
- **Demo:** move a hive to the "Heide" apiary and show its log is intact.
- **Value:** history follows the colony.

## Epic F: Honey
- **Purpose:** traceable honey from hive to jar, and a known stock.
- **Sources:** idea items 11-12, CAP-010..014, DEC-003, DEC-004, INV-HONEY-001..004, INV-STOCK-001, BR-STOCK-001..003, OQ-012, OQ-013, OQ-015, OQ-018, OQ-023, OQ-024, ADR004, ADR005.

### Story_017: Record a honey harvest on a hive
- **Epic:** F | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_008
- **Description:** As a contributor, I want to log a honey harvest (kg and honey type) on a hive and get a lot number, so that every kilo of honey is traceable to its hive and apiary.
- **Deliverables:**
  - A `HONEY_HARVEST` entry type in the hive log, backed by `honey_harvests` (ADR004).
  - An automatic lot number `YEAR-NN` per owner, editable.
  - Harvests survive deletion of the apiary.
- **Business rules:**
  - DEC-003, DEC-004.
  - INV-HONEY-001: lot number format and unique per owner.
  - INV-HONEY-002: kg > 0.
  - Honey type from the list: spring, summer, heather, forest, other.
  - The owner is the apiary's owner at harvest time.
  - Contributor+ only.
- **Acceptance criteria:**
  1. The first harvest of 2026 by an owner gets lot `2026-01` and the next `2026-02`, also across that owner's apiaries.
  2. The harvest shows in the hive log with kg, type and lot.
  3. Changing a lot number to an existing one is rejected.
  4. kg 0 or negative is rejected.
  5. After the apiary is deleted, the harvest still exists, labelled with the deleted hive and apiary names (OQ-015, BR-STOCK-003).
- **Test scenarios:**
  - Unit: lot format and sequence (01..99, year change).
  - Happy harvest (Cypress).
  - Duplicate lot.
  - kg bounds.
  - Apiary delete keeps the harvest.
- **Regression:** Yes.
- **Traceability:** CAP-010, OQ-012, OQ-015.
- **Demo:** harvest 18 kg summer honey from hive 2 → lot 2026-01.
- **Value:** lot traceability (idea item 11).

### Story_018: Manage my jar sizes
- **Epic:** F | **Context:** MVP | **Layers:** DB, Service, UI | **Dependencies:** Story_002 (Settings)
- **Description:** As an owner, I want a list of the jar sizes I use, so that jarring only offers my sizes.
- **Deliverables:** jar sizes in Settings: the defaults 250/450/500/1000 g are seeded; add a size (grams); remove a size.
- **Business rules:**
  - The list is per owner (BR on ENT-006).
  - Whole number > 0, no duplicates.
  - OQ-018: removing a size only hides it for new jarrings; existing stock stays visible.
- **Acceptance criteria:**
  1. A new owner sees 250/450/500/1000 g.
  2. Adding 330 g makes it available in jarring.
  3. Adding a duplicate or 0 is rejected.
  4. After removing 450 g, it is no longer offered, but existing 450 g stock is still listed.
- **Test scenarios:** defaults; add; duplicate; remove with stock.
- **Regression:** No.
- **Traceability:** CAP-013, OQ-012c, OQ-018.
- **Demo:** add a 330 g jar.
- **Value:** the jar list fits the beekeeper.

### Story_019: Jar honey from one or more harvests
- **Epic:** F | **Context:** MVP | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_017, Story_018
- **Description:** As a contributor, I want to record that I filled jars from one or more harvests, so that the jar stock is known and each jar is traceable to its lots.
- **Deliverables:**
  - A jarring screen: pick harvests with remaining kg (same owner, type and year), enter kg used per harvest, add lines (size + count).
  - The `create_jarring` RPC.
  - Remaining kg shown per harvest.
- **Business rules:**
  - INV-HONEY-003: same owner, type and year.
  - INV-HONEY-004: kg used ≤ remaining.
  - OQ-023: jar weight (Σ count × size) ≤ kg used; the difference is shown as info.
  - BR-STOCK-001: owner, or contributor+ of the harvest's apiary.
- **Acceptance criteria:**
  1. From lot 2026-01 (18 kg), jarring 30 × 500 g with 15 kg used leaves 3 kg remaining, and the stock shows 30 jars of summer 2026, 500 g.
  2. Using more kg than remaining is rejected.
  3. Jars weighing more than the kg used are rejected; less is allowed, with the difference shown.
  4. Mixing a summer and a spring harvest, or two years, is not possible.
  5. Two harvests from different apiaries can be combined; the jarring lists both lots.
- **Test scenarios:**
  - Unit: remaining kg and weight check calculations.
  - Happy single source.
  - Multi-source mixed apiaries.
  - Over remaining.
  - Over weight.
  - Type and year mismatch.
  - Two users jarring the same harvest at once (server lock, ADR005).
- **Regression:** Yes.
- **Traceability:** CAP-011, OQ-012a/f/g, OQ-023.
- **Demo:** jar a harvest into 500 g jars and see the remaining kg.
- **Value:** stock with traceability.

### Story_020: View the honey inventory
- **Epic:** F | **Context:** MVP | **Layers:** DB, Service, State, UI | **Dependencies:** Story_019
- **Description:** As an owner, I want an overview of my jars by honey type, harvest year and size, filterable per source apiary, so that I know what I have left over the whole operation.
- **Deliverables:**
  - A "Honey" dashboard from the home screen: totals per type, year and size (stock view, ADR005).
  - A filter per source apiary.
  - A drill-down to jarrings with their lots and hives.
- **Business rules:**
  - OQ-013 / BR-STOCK-002: the owner sees all of their own stock; a contributor+ member sees the stock from apiaries where they are contributor+.
  - OQ-024: a mixed jarring shows under every contributing apiary, labelled "mixed", with no split totals.
  - BR-STOCK-003: deleted apiaries show a label.
- **Acceptance criteria:**
  1. The owner sees the correct totals after jarrings (and removals, once Story_021 exists).
  2. Filtering on apiary X shows only jarrings with a source from X; mixed ones are labelled.
  3. A contributor sees only the stock linked to their apiaries; a read-only member sees no honey dashboard data.
  4. The drill-down shows lot numbers and hive names of a jarring.
- **Test scenarios:** totals (unit on the aggregation mapping); filter; mixed label; role visibility; deleted apiary label.
- **Regression:** Yes.
- **Traceability:** CAP-014, idea item 12, OQ-013, OQ-024.
- **Demo:** the dashboard shows 30 × 500 g summer 2026; filter per apiary.
- **Value:** the honey stock is no longer kept in a notebook.

---

# Nice-to-have

## Epic D: Reminders (continued)

### Story_021: Get a phone notification when a reminder is due
- **Epic:** D | **Context:** Nice-to-have | **Layers:** Native, Service, UI | **Dependencies:** Story_012, Story_013
- **Description:** As the beekeeper who created a reminder, I want a notification on my phone on the due date, so that I don't need to open the app to remember.
- **Deliverables:**
  - `expo-notifications` (ADR006), with a permission request and an Android channel.
  - Schedule on create; reschedule on date change; cancel on done or delete.
  - Web: no notification.
- **Business rules:** BR-REMIND-001 (only on the creating device), INT-REMIND-001 (permission denied → list only).
- **Acceptance criteria:**
  1. A reminder due today at the configured time triggers a notification on the creating Android device.
  2. Completing or deleting it before the due date means no notification.
  3. With the permission denied, the app works normally without notifications.
  4. Other members' devices get nothing.
- **Test scenarios:** manual test on a real Android device (the `.apk`); permission denied; cancel flow. Unit test for the reminderId → notificationId map.
- **Regression:** No (manual).
- **Traceability:** CAP-008, BR-REMIND-001, INT-REMIND-001, OQ-011.
- **Demo:** set a reminder for in 1 minute (test hook) and see the notification.
- **Value:** reminders reach you.
- **Decisions (Arthur, 2026-12-08):**
  - the time of day is chosen in Settings, per device (like Appearance), 08:00 by default; changing it moves the notifications already scheduled;
  - a reminder whose notification moment has already passed when it is created (due today after that time, or overdue) gets no notification.

## Epic F: Honey (continued)

### Story_022: Remove jars from a jarring (sold, given away, ...)
- **Epic:** F | **Context:** Change Request (CR-003, user feedback 2026-12-05; was Nice-to-have) | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_020
- **Description:** As an owner or contributor, I want to take jars out of stock from a specific jarring, one at a time if needed, with a reason, so that the inventory matches reality and I know which harvest each sold or given jar came from.
- **Deliverables:**
  - "Remove jars" on a jarring in the Honey screen: jar size (one of the jarring's sizes), count (1 or more), reason.
  - The `remove_jars` RPC; `stock_removals` gets a `jarring_id` (the shape ADR005 foresaw for a removal per jarring).
  - Per jarring: the jars left per size, and its removals (reason, who, when).
  - The stock totals subtract the removals (replaces the `shortcut:` in `stockByOwner`).
- **Business rules:**
  - INV-STOCK-001, per jarring and size: the count must not exceed the jars of that size left in that jarring.
  - Reasons: sold, gift, own use, broken.
  - OQ-019 superseded (Arthur, 2026-12-05, CR-003): a removal always comes from one jarring, so its lots and hives stay known.
  - BR-STOCK-001 roles: the owner, or contributor+ of the jarring's source apiaries; read-only never.
- **Acceptance criteria:**
  1. From a jarring of 30 × 500 g, removing 1 jar as "sold" leaves 29 in that jarring and in the stock totals.
  2. Removing more than the jars of that size left in that jarring is rejected, also when another jarring of the same type, year and size still has jars.
  3. The removal is listed on its jarring with reason, who and when.
  4. A read-only member can't remove jars: no button, and the RPC refuses.
- **Test scenarios:**
  - Unit: jars left per size of a jarring; totals with removals.
  - SQL (rolled back): over stock, roles, two removals at once (row lock, ADR005).
  - Cypress: remove 1 jar as sold; over stock rejected.
- **Regression:** Yes.
- **Traceability:** CR-003, CAP-012, OQ-012e, OQ-019 (superseded).
- **Demo:** sell 1 jar of lot 2026-01 and see 29 left.
- **Value:** correct stock over time, with each sold jar traceable to its harvest.

### Story_025: Edit or delete a jarring
- **Epic:** F | **Context:** Change Request (CR-003) | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_019, Story_022
- **Description:** As an owner or contributor, I want to edit or delete a jarring I entered wrongly, so that the stock and the kg left on my harvests are right again.
- **Deliverables:**
  - From a jarring in the Honey screen: an edit screen (date, jar lines, kg used per source) and a delete with confirmation.
  - `update_jarring` and `delete_jarring` RPCs, in one transaction with the same row locks as `create_jarring`.
- **Business rules:**
  - The same checks as Story_019: kg used ≤ kg left on the harvest (plus what this jarring already used), jar weight ≤ kg used.
  - A jar line can't go below the jars of that size already removed (Story_022).
  - Deleting gives all kg back to the source harvests and takes the jars out of the stock. Not allowed while removals exist on the jarring: undo those first (Story_026) (Arthur, 2026-12-05).
  - BR-STOCK-001: the same roles as for jarring.
- **Acceptance criteria:**
  1. Changing 30 × 500 g into 28 × 500 g shows 28 jars in the stock.
  2. Changing the kg used from 15 to 14 gives 1 kg back to the harvest; using more than is left is rejected, and so are jars weighing more than the kg used.
  3. Deleting a jarring gives its kg back to its harvests and removes its jars from the stock.
  4. Deleting a jarring with removals is refused with a message to undo them first; lowering a size below its removed jars is refused.
  5. A read-only member can't edit or delete a jarring.
- **Test scenarios:**
  - Unit: the edit form's validation (reuses the jarring checks).
  - SQL (rolled back): each rule above, and roles.
  - Cypress: edit the count; delete and see the kg back on the harvest.
- **Regression:** Yes.
- **Traceability:** CR-003, CAP-011, INV-HONEY-004, OQ-023.
- **Demo:** fix a jarring entered as 30 instead of 28 jars; delete a test jarring.
- **Value:** a typo no longer leaves the stock wrong.
- **Decision (Arthur, 2026-12-07, OQ-030):** the source harvests of a jarring don't change when editing; only the kg per source. To use other harvests, delete the jarring and jar again.

### Story_026: Edit or undo a jar removal
- **Epic:** F | **Context:** Change Request (CR-003) | **Layers:** DB, Service, State, UI, Test | **Dependencies:** Story_022
- **Description:** As an owner or contributor, I want to change or undo a removal I entered wrongly, so that the jars come back in the stock or the reason and count are right.
- **Deliverables:**
  - On a removal in a jarring: edit (count, reason) and undo (delete, with confirmation).
  - `update_jar_removal` and `delete_jar_removal` RPCs.
- **Business rules:**
  - INV-STOCK-001: a new count must not exceed the jars left plus this removal's own count.
  - BR-STOCK-001 roles, as for removing jars.
- **Acceptance criteria:**
  1. Undoing a removal of 1 "sold" jar brings the jarring back from 29 to 30, also in the totals.
  2. Changing a removal from 1 to 3 jars leaves 27; a count above what is left is rejected.
  3. Changing the reason from "sold" to "gift" shows the new reason.
  4. A read-only member can't edit or undo a removal.
- **Test scenarios:**
  - SQL (rolled back): over stock on edit, roles.
  - Cypress: undo a removal; edit the count.
- **Regression:** Yes.
- **Traceability:** CR-003, INV-STOCK-001.
- **Demo:** undo a jar marked as sold by mistake.
- **Value:** mistakes in the stock are easy to fix.

# Change Request

## Epic G: Look and feel
- **Purpose:** one consistent, readable look on every screen of the app.
- **Scope:** visual styling only: colours, typography, spacing, and the look of shared elements (buttons, cards, form fields, alerts, badges, empty and loading states, headers). No new screens, no flow or behaviour changes, no data changes.
- **Sources:** Arthur's requests (CR-001 restyle, CR-002 dark mode, 2026-12-04); NFR-PLAT-001 (Android, web PWA); NFR-USAB-001 (quick entry at the hive); architecture §6 (build on the primitives, styles in `*.styles.ts`, shared values in `src/theme/theme.ts`).

### Story_023: Restyle the whole app with one consistent look
- **Epic:** G | **Context:** Change Request (CR-001) | **Layers:** UI, Test | **Dependencies:** Story_016 (the last MVP screen must exist first)
- **Description:** As a beekeeper using HiveMind, I want every screen to share one modern, clean and consistent look, so that the app feels like one finished product and is easy to read and use at the hive.
- **Decision (Arthur, 2026-12-04, OQ-026):** a more modern, cleaner ("strakker") design: a new direction, not a light touch-up of the current look. Calm surfaces, clear hierarchy and generous whitespace; the honey identity may stay as an accent.
- **Deliverables:**
  - A new, modern style guide in `src/theme/theme.ts`: colours, text sizes, spacing, radius and shadows, as named tokens. Colours are named by role (background, surface, text, muted, primary, danger, border), so Story_024 can add a dark set with the same names.
  - The primitives and shared components (`src/components/primitives`, StyledButton, ToggleChip, Alert, cards, forms) restyled on those tokens, so the screens change through them.
  - Every screen brought in line: login, register, home (apiaries), apiary, members, invite, hive, log and harvest forms, reminders, batch, honey, jar honey, settings.
  - Hard-coded colours and inline style objects in screens and components moved to the tokens or to `*.styles.ts` files. The theme is the only place for colour values; data colours like the queen marking colours stay where they are.
- **Business rules / constraints:**
  - Styling only: every flow, text, role check and `testID` stays the same.
  - No new UI framework or component library (architecture: no new framework); reuse the primitives.
  - No `.styles.ts` file inside `app/` (Expo Router treats it as a route).
  - Accessibility does not regress: text contrast at least 4.5:1 (3:1 for large text) and touch targets at least 48 px (`touchTarget`).
- **Acceptance criteria:**
  1. Given any two screens, the same kind of element (primary button, secondary button, card, section heading, form field with error, error alert, empty state, loading skeleton) looks the same on both.
  2. Outside `src/theme/theme.ts`, no screen or component defines its own colour values (data colours such as queen marking colours excepted).
  3. All text meets the contrast ratio above and every tappable element is at least 48 px high.
  4. Every screen fits a 375 px wide phone screen without horizontal scrolling or clipped text, and still looks right on a wide web window.
  5. Nothing behaves differently: the full Cypress suite and all unit tests pass without changing what they assert.
- **Test scenarios:**
  - Full Cypress suite and `npm test` as the regression check (behaviour unchanged).
  - Manual visual pass over every screen on web at 375 px and at desktop width, with screenshots before and after for the PR.
  - Manual check on Android (the `.apk`).
  - Contrast check of the new palette (text, muted text, text on primary, danger).
  - Search for colour values outside the theme (AC2).
- **Regression:** Yes (the existing suite guards the behaviour; no new spec needed).
- **Traceability:** CR-001 (Arthur, 2026-12-04), NFR-PLAT-001, NFR-USAB-001, architecture §6 guideline compliance.
- **Demo:** walk through login → apiary → hive → log entry → honey on a phone and show the same look everywhere.
- **Value:** the final `.apk` looks finished and consistent, which matters for the client and the course assessment.
- **Out of scope:** new screens or navigation, changed texts or flows, app icon and splash screen, dark mode (Story_024), the honey and reminder nice-to-haves.
- **Resolved:** OQ-026 modern, cleaner design (see Decision); OQ-027 dark mode becomes its own story (Story_024); OQ-028 custom fonts (Arthur, 2026-12-05): Bricolage Grotesque Bold for titles and Atkinson Hyperlegible for text, as OFL font files in `assets/fonts`, loaded with the installed `expo-font`. Direction (Arthur, 2026-12-05): "smoke and honey": cool smoke-grey ground, honey only for the main action, ink for selection.

### Story_024: Dark mode that follows the phone, with an override in Settings
- **Epic:** G | **Context:** Change Request (CR-002) | **Layers:** State, UI, Test | **Dependencies:** Story_023 (the restyle defines the colour roles that get a dark set)
- **Description:** As a beekeeper, I want the app to be dark or light like my phone, and to override that in the app's Settings, so that it is comfortable to read in the evening and matches my preference.
- **Deliverables:**
  - A dark colour set in `src/theme/theme.ts` with the same role names as the light set from Story_023.
  - The app follows the phone's appearance setting (light or dark) by default and switches live when the phone setting changes.
  - In Settings, an "Appearance" choice: **System** (default), **Light**, **Dark**. Light or Dark overrides the phone setting until the user picks System again.
  - The choice is remembered on the device across app restarts (installed AsyncStorage; `app.json` already has `userInterfaceStyle: automatic`).
  - All screens, the status bar and the navigation headers use the active colour set; also on the web PWA, following the browser or OS setting.
- **Business rules / constraints:**
  - Default is System: without a choice, the phone decides (Arthur, 2026-12-04).
  - An in-app choice of Light or Dark always wins over the phone setting.
  - Both colour sets meet the contrast rule of Story_023 (text at least 4.5:1).
  - No new dependency; data colours (queen marking colours, honey type badges) stay recognisable on the dark background.
- **Acceptance criteria:**
  1. Given Appearance = System and the phone in dark mode, when the app opens, then every screen is dark; when the phone switches to light, the app follows without a restart.
  2. Given the phone in dark mode, when the user picks Light in Settings, then the app is light, and stays light after a restart.
  3. Given the phone in light mode, when the user picks Dark, then the app is dark, and stays dark after a restart.
  4. When the user picks System again, the app follows the phone again.
  5. In dark mode, all text meets 4.5:1 contrast and no screen shows a light-only element (white card, black text on a dark background, unreadable status bar).
- **Test scenarios:**
  - Unit test for the pure choice logic: (stored preference, system scheme) → active scheme, including "no preference stored" and an unknown stored value (falls back to System).
  - Cypress: pick Dark and Light in Settings and check that the screen background changes and the choice survives a reload; System on the web follows the browser setting.
  - Manual on Android (`.apk`): switch the phone setting with Appearance = System, then override in the app and restart.
  - Contrast check of the dark palette.
- **Regression:** Yes (Settings choice and persistence in Cypress).
- **Traceability:** CR-002 (Arthur, 2026-12-04), NFR-PLAT-001, Story_023 colour roles.
- **Demo:** turn on dark mode on the phone and the app follows; set Light in Settings and the app stays light.
- **Value:** comfortable use in low light and respect for the user's phone preference.
- **Out of scope:** a custom accent colour or other themes, scheduled (time-based) dark mode, dark app icon or splash screen.
- **Resolved:** OQ-029 per device (Arthur, 2026-12-05): the choice is stored with the installed AsyncStorage, no migration.
- **Decision (Arthur, 2026-12-05):** `expo-system-ui` is added after all (exception to "no new dependency"). On Android, `userInterfaceStyle: automatic` only takes effect with it in the build, and it colours the root view behind the screens, so no white flash shows between screens in dark mode.

---

## Epic A: Account & Profile (continued)

### Story_027: Stay logged in on my phone until I log out
- **Epic:** A | **Context:** Change Request (CR-004, user feedback 2026-12-05) | **Layers:** Service, Native, Test | **Dependencies:** none
- **Description:** As a beekeeper, I want to stay logged in on my phone until I log out myself, so that I don't have to log in again at the hive.
- **Deliverables:**
  - Find out why the session is lost on the phone now. Places to look:
    - the token refresh when the app comes back after a long time;
    - a refresh without network at the hive;
    - the chunked SecureStore write in `secureStorage.ts`, which removes the old session before writing the new one;
    - the Supabase session settings (JWT expiry, refresh token rotation and reuse interval).
  - Fix the cause in the services layer, not per screen.
- **Business rules:**
  - The session has no time limit: only the user's own logout ends it, or the server when the session is really revoked (password change, account deleted) (Arthur, 2026-12-05).
  - A network error never logs the user out.
  - The tokens stay in SecureStore; logout still clears them.
- **Acceptance criteria:**
  1. After closing the app and opening it again the next day (the access token has expired), the user is still logged in.
  2. Opening the app without network does not log out; once online, the data loads again.
  3. Logging out still logs out, also after a restart.
  4. If the app is killed while the session is being saved, the user is still logged in at the next start.
- **Test scenarios:**
  - Unit: the storage adapter keeps a readable session when a save is interrupted.
  - Manual on the `.apk`: next day, airplane mode, more than an hour in the background.
  - Cypress: the login and logout specs still pass (web).
- **Regression:** Yes (login specs) + manual.
- **Traceability:** CR-004, NFR-SEC-001 (tokens in SecureStore), NFR-USAB-001.
- **Demo:** open the app the day after, without logging in.
- **Value:** no login prompt at the hive with gloves on.

## Epic B: Shared apiaries (continued)

### Story_028: See what a role may do when picking it
- **Epic:** B | **Context:** Change Request (CR-005, user feedback 2026-12-05) | **Layers:** UI, Test | **Dependencies:** Story_003, Story_005
- **Description:** As an owner, I want to read what a role may do when I pick it, so that I give each beekeeper the right access.
- **Deliverables:**
  - One explanation per invitable role (administrator, contributor, read-only), next to `ROLE_LABELS` in `apiaryPermissions.ts`.
  - Shown right below the role choice on the invite screen, and below each member's role picker on the members screen (Arthur, 2026-12-05).
- **Business rules:**
  - The texts match what the roles may really do (the role table in the analysis and the RLS policies): administrator edits the apiary and all log entries; contributor adds hives, logs, reminders and honey, and edits their own log entries; read-only only views.
- **Acceptance criteria:**
  1. Picking a role on the invite screen shows its explanation right below the choice; picking another role changes the text.
  2. On the members screen, each member's role picker shows the explanation of the selected role.
  3. The explanation is text that screen readers read, not only a colour or icon.
- **Test scenarios:**
  - Unit: every invitable role has an explanation.
  - Cypress: on the invite screen, switching the role changes the explanation.
- **Regression:** Yes.
- **Traceability:** CR-005, Story_003, Story_005, BR-MEMBER roles.
- **Demo:** pick "Read-only" and read that this person can only view.
- **Value:** fewer wrong roles, fewer questions to the owner.

## Epic H: Release and reliability
- **Purpose:** the app can be installed and opened everywhere it is handed in, and is honest when something fails to load.
- **Scope:** the installable Android app, the hosted web app, and loading failures on every screen. No new features and no offline mode (OQ-014).
- **Sources:** app review 2026-12-22 (CR-006); analysis §1.7 (final `.apk`), §4 (network errors); NFR-PLAT-001; architecture §1 and R3.

### Story_029: Install HiveMind on an Android phone
- **Epic:** H | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** Native, Test | **Dependencies:** none
- **Description:** As a beekeeper, I want to install HiveMind on my Android phone, so that I can use it at the hive without a browser.
- **Deliverables:**
  - An `.apk` from the EAS `preview` profile. Now missing: `android.package` in `app.json` and the link to an EAS project (`projectId`). The slug and scheme are still the starter values (`ucll-mobile-starter`, `ucllstarter`).
  - The checks that could only be done on a phone so far, written down in `development-summary.md`: Story_021 (notifications) and Story_027 (staying logged in).
- **Business rules:**
  - The final deliverable is an Android `.apk` (analysis §1.7).
  - The package name cannot change later without the phone seeing it as a different app.
- **Acceptance criteria:**
  1. The `.apk` installs on a real Android phone and shows the name HiveMind and its own icon.
  2. The demo account can log in and sees "Garden", so the build has the Supabase settings.
  3. Creating an apiary, a hive and a log entry works, and they are still there after closing and reopening the app.
  4. The Android back button goes to the previous screen.
  5. The manual scenarios of Story_021 and Story_027 are run and their result is noted. A failure becomes a fix in the related story below or a new one.
- **Test scenarios:**
  - Manual on a real phone: the five criteria above, in light and dark mode.
  - `npx expo-doctor` shows no new problems.
- **Regression:** No (manual checklist, repeated for the final build)
- **Traceability:** CR-006, analysis §1.7, NFR-PLAT-001, architecture R3, Story_021, Story_027.
- **Demo:** install the file on a phone and log in.
- **Value:** without this there is nothing to hand in; Android has never been tested.
- **Out of scope:** Google Play, iOS, and the upload to Toledo. Arthur uploads the file himself: only one attempt is allowed.
- **Decision (Arthur, 2026-12-22):** the package name is `be.arthurdeclerc.hivemind` (OQ-031).

### Story_030: Open or refresh any page of the web app
- **Epic:** H | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** UI, Test | **Dependencies:** none
- **Description:** As a user of the web app, I want to refresh a page or open it from a link, so that I get that page and not a 404.
- **Deliverables:**
  - Every route of the app opens directly on the hosted site. `vercel.json` now covers only four apiary and hive routes.
  - The leftover starter page `/details/[id]` is removed, with the starter code nothing uses (`itemService.ts`, `ItemCard.tsx`, `types/Item.ts`).
- **Acceptance criteria:**
  1. Opening each of these directly on the hosted site returns the page: `/login`, `/register`, `/settings`, `/honey/jar`, `/honey/jarring/<id>`, and below an apiary: members, invite, batch, new reminder, hive detail, move, new and edit log entry, new and edit harvest.
  2. The pages that work today (`/`, `/honey`, `/apiary/<id>`, and the new and edit pages) still work.
  3. Refreshing while logged in keeps the user on the same page.
  4. A URL that is no page of the app still gives a not-found page.
- **Test scenarios:**
  - On the Vercel preview of the PR: request every route and check the status code.
  - Unit: every route file in `app/` is reachable through a static page or a rewrite, so a new screen cannot be forgotten.
  - Cypress: the full suite still passes. It runs on the dev server, which does not use `vercel.json`, so it cannot catch this problem itself.
- **Regression:** Yes (unit)
- **Traceability:** CR-006, NFR-PLAT-001 (web PWA).
- **Demo:** refresh the login page on the live site.
- **Value:** the lecturer and other testers do not run into a 404.

### Story_031: See what went wrong when a page cannot load, and try again
- **Epic:** H | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** State, UI, Test | **Dependencies:** none
- **Description:** As a beekeeper with a bad connection, I want to see that loading failed and try again, so that I do not wait forever or think my data is gone.
- **Deliverables:**
  - An error message with a "Try again" button, as the home screen already has, on every screen that needs apiaries, hives, log entries or harvests that did not load: apiary detail, hive detail, hive edit, move, batch, new reminder, log edit, harvest edit.
  - A readable title in the header while loading and after a failure.
- **Business rules:**
  - "Not found" is only shown when the data was loaded and the item is not in it.
  - A network error never looks like deleted data (analysis §4, network category).
- **Acceptance criteria:**
  1. When the hives cannot be loaded, the hive detail and hive edit screens show the error and "Try again" instead of a loading block that never ends.
  2. When the apiaries cannot be loaded, the apiary and hive screens show the error, not "Apiary not found" or "Hive not found".
  3. "Try again" shows the page once the connection is back.
  4. An apiary that really does not exist, or that the user cannot access, still shows "not found".
  5. The header never shows a file path such as `apiary/[id]/index`.
- **Test scenarios:**
  - Cypress with a blocked request: hives fail, apiaries fail, then retry with the network back.
  - Cypress: an unknown apiary id gives "not found".
  - Supabase retries a failed request by itself first, so wait for the message rather than a fixed time.
- **Regression:** Yes
- **Traceability:** CR-006, analysis §4, NFR-USAB-001.
- **Demo:** turn the network off, open a hive, turn it on and tap "Try again".
- **Value:** honest feedback at the hive, where the connection is often bad.
- **Out of scope:** Offline use and showing older data (OQ-014).

## Epic A: Account & Profile (continued)

### Story_032: Log out completely, also without network
- **Epic:** A | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** Service, State, Test | **Dependencies:** Story_021, Story_027
- **Description:** As a beekeeper who shares a phone, I want logging out to always work completely, so that the next person gets nothing of mine.
- **Deliverables:**
  - Logging out always finishes its local clean-up: session, loaded data, display name and planned notifications. Now a network error stops it halfway: the login screen appears, but the notifications stay planned.
  - The same clean-up when the session ends in another way (revoked by the server).
- **Business rules:**
  - The next person on this phone must not get the previous user's reminders (Story_021).
  - A network error alone never logs the user out (Story_027); only the user's own tap or the server does.
- **Acceptance criteria:**
  1. Without network, tapping log out leads to the login screen and does not raise an error.
  2. After that, no notification of the previous user appears on the phone.
  3. The same holds when the access token had already expired.
  4. After reopening the app, the user is still logged out.
  5. The next user never sees the previous user's display name.
- **Test scenarios:**
  - Unit: logout with a failing server call still clears the stores and cancels the notifications.
  - Cypress: log out with the logout request blocked, then reload and expect the login screen.
  - Manual on the `.apk`: plan a reminder, log out in airplane mode, wait for the notification time.
- **Regression:** Yes
- **Traceability:** CR-006, Story_021 (logout rule), Story_027 AC3, NFR-SEC-001.
- **Demo:** log out in airplane mode without an error.
- **Value:** privacy on a shared phone.

### Story_033: Log out on this device only
- **Epic:** A | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** Service, Test | **Dependencies:** Story_032
- **Description:** As a beekeeper with a phone and a computer, I want logging out on one to leave the other logged in, so that I do not have to log in again at the hive.
- **Deliverables:**
  - Logging out ends only the session of the device it is done on. Now it ends the user's sessions on every device.
- **Business rules:**
  - Logout still removes the tokens from the device it is done on (Story_027).
- **Acceptance criteria:**
  1. A user logged in on two devices who logs out on one stays logged in on the other, also after that one renews its token.
  2. The device that logged out needs the password again.
- **Test scenarios:**
  - Cypress: the logout request asks to end this session only.
  - Manual: log in on the phone and the web, log out on the web, use the phone more than an hour later.
- **Regression:** Yes
- **Traceability:** CR-006, CR-004, Story_027.
- **Demo:** log out on the web while the phone stays logged in.
- **Value:** logging out on a computer no longer logs out the phone at the hive.
- **Out of scope:** A "log out everywhere" button.
- **Open questions:** none. OQ-032 confirmed by Arthur on 2026-12-22.

### Story_034: A failed connection does not count as a wrong password
- **Epic:** A | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** UI, Test | **Dependencies:** none
- **Description:** As a beekeeper with a bad connection, I want a failed login caused by the network to be treated as such, so that I am not locked out and do not have to type my password again.
- **Deliverables:**
  - The login screen treats wrong credentials and connection errors differently.
- **Business rules:**
  - Five wrong passwords still lock the form for 30 seconds.
- **Acceptance criteria:**
  1. After five connection errors, the user can try again at once.
  2. After a connection error the typed password is still there, and the message says it is the connection.
  3. After five wrong passwords the form is locked for 30 seconds, and the password is cleared each time, as now.
- **Test scenarios:**
  - Cypress: blocked login request five times, then a successful login.
  - Cypress: the existing wrong-credentials test still passes.
- **Regression:** Yes
- **Traceability:** CR-006, analysis §4, NFR-USAB-001.
- **Demo:** tap "Log in" without network, then again with network.
- **Value:** no needless typing or waiting with gloves on.

## Epic D: Reminders (continued)

### Story_035: Get the reminder notification while the app is open
- **Epic:** D | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** Native, Test | **Dependencies:** Story_021, Story_029
- **Description:** As a beekeeper, I want a due reminder to show up while I am using the app, so that I do not miss it.
- **Deliverables:**
  - Notifications also show in the open app after a restart. Now this is only switched on once a reminder is planned in the same app run.
  - On Android 13 and later, the permission question appears when the first reminder is created. Check the order: Android needs the notification channel first.
- **Business rules:**
  - BR-REMIND-001 (only on the creating device), INT-REMIND-001 (permission denied means list only).
  - The web app still never touches the notification module.
- **Acceptance criteria:**
  1. After closing and reopening the app, a reminder planned earlier shows its notification while the app is open.
  2. On a fresh install on Android 13 or later, creating the first reminder asks for permission, and that reminder notifies.
  3. With the permission denied the app works as before.
- **Test scenarios:**
  - Manual on the `.apk`: the three criteria. First confirm the problem on the phone; it was found by reading the code.
  - Unit: the existing notification tests still pass.
- **Regression:** No (manual)
- **Traceability:** CR-006, CAP-008, BR-REMIND-001, INT-REMIND-001, ADR006.
- **Demo:** restart the app, wait for the time, see the notification.
- **Value:** reminders reach you, also while you work in the app.

### Story_036: No more notifications for an apiary I left or deleted
- **Epic:** D | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** Native, State, Test | **Dependencies:** Story_021
- **Description:** As a beekeeper, I want no reminders for an apiary I no longer have, so that I am not sent to work that is not mine.
- **Deliverables:**
  - Leaving or deleting an apiary on this phone cancels the notifications this phone planned for that apiary and its hives.
- **Business rules:**
  - Notifications of other apiaries stay planned.
- **Acceptance criteria:**
  1. After leaving an apiary, its reminders no longer notify on this phone.
  2. The same after deleting an apiary.
  3. Reminders of other apiaries still notify.
- **Test scenarios:**
  - Unit: only the notifications of the given apiary are cancelled, including those on its hives.
  - Manual on the `.apk`: plan reminders in two apiaries, delete one.
- **Regression:** Yes (unit)
- **Traceability:** CR-006, CAP-004, CAP-008, analysis §5.5, ADR006.
- **Demo:** delete an apiary with a reminder and see that nothing appears.
- **Value:** no confusing reminders.
- **Out of scope:** Being removed by the owner, or a reminder completed on another device: this phone does not know that at that moment (known limit of ADR006).

## Epic F: Honey (continued)

### Story_037: Choose again when a harvest was used up while I was jarring
- **Epic:** F | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** UI, Test | **Dependencies:** Story_019
- **Description:** As a beekeeper, I want to continue jarring when someone else just used up a harvest I had picked, so that I do not have to start over.
- **Deliverables:**
  - A picked harvest that is no longer available is dropped from the selection after the list reloads. Now it stays selected but is no longer shown, so it cannot be unticked and saving keeps failing.
- **Business rules:**
  - INV-HONEY-003 and INV-HONEY-004 stay enforced by the database.
- **Acceptance criteria:**
  1. When a picked harvest is used up by someone else, saving shows the message that it is no longer available, and the harvest is no longer selected.
  2. The other picked harvests and the jar counts are kept, and saving again works when they are valid.
  3. When no harvest is left in the selection, the form asks to pick one.
- **Test scenarios:**
  - Unit: dropping unavailable harvests from the form keeps the rest.
  - Cypress: change the list of available harvests between opening the form and saving. First confirm the problem; it was found by reading the code.
- **Regression:** Yes
- **Traceability:** CR-006, CAP-011, INV-HONEY-004.
- **Demo:** use up a harvest in a second browser, then save in the first.
- **Value:** two people can jar at the same time.

### Story_038: Every accepted lot number leaves room for the next harvest
- **Epic:** F | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** DB, UI, Test | **Dependencies:** Story_017
- **Description:** As an owner, I want one odd lot number never to block new harvests, so that everyone can keep recording honey.
- **Deliverables:**
  - A migration that limits the part after the year to the length the app already allows (at most 5 digits), with the same limit in the form check.
  - The automatic numbering keeps working up to that limit.
- **Business rules:**
  - INV-HONEY-001: `YEAR-NN`, unique per owner, generated in sequence, editable.
  - The rule is enforced in the database (ADR001), because the app field can be bypassed.
- **Acceptance criteria:**
  1. Changing a lot number to `2026-99999999999` is refused by the database.
  2. After the highest allowed number was used by hand, a new harvest is still saved or gives a readable message, and other years are not affected.
  3. Normal numbers such as `2026-01` and `2026-120` still work, and existing harvests are unchanged.
- **Test scenarios:**
  - SQL in a rolled-back transaction: the refused value, the highest value followed by a new harvest, and the normal sequence.
  - Unit: the form accepts 5 digits and refuses 6.
  - Check the existing lot numbers before adding the constraint.
- **Regression:** Yes
- **Traceability:** CR-006, INV-HONEY-001, ADR001, Story_017.
- **Demo:** save a harvest after a high lot number.
- **Value:** one mistake or a malicious member cannot stop the honey records for a year.

### Story_039: Read correct texts on the honey screens
- **Epic:** F | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** UI, Test | **Dependencies:** Story_019, Story_020
- **Description:** As a beekeeper, I want the honey screens to say the right thing, so that I know what I have and what I can do.
- **Deliverables:**
  - "1 jar" instead of "1 jars", in the inventory and in the "only … left" message.
  - When an owner has no jar sizes, the text depends on who reads it: the owner can add them in Settings, a member has to ask the owner.
- **Business rules:**
  - Only the owner manages the jar sizes (CAP-013).
- **Acceptance criteria:**
  1. A stock of one shows "1 jar"; other counts show "jars".
  2. An owner without jar sizes reads that they can add them in Settings.
  3. A contributor in an apiary of such an owner reads that the owner has to add them.
- **Test scenarios:**
  - Unit: the count text for 0, 1 and 2.
  - Cypress: the inventory spec checks "1 jar".
- **Regression:** Yes
- **Traceability:** CR-006, CAP-011, CAP-013, CAP-014.
- **Demo:** show an inventory line with one jar.
- **Value:** no advice that cannot be followed.

## Epic C: Hive log (continued)

### Story_040: See the right date for something done just after midnight
- **Epic:** C | **Context:** Change Request (CR-006, app review 2026-12-22) | **Layers:** UI, Test | **Dependencies:** none
- **Description:** As a beekeeper, I want to see the date on my own clock, so that the history is right.
- **Deliverables:**
  - The date of a completed reminder, a hive move and a jar removal is shown in the time zone of the device. Now it is the UTC date, which is a day early between midnight and 1 or 2 a.m. in Belgium.
- **Business rules:**
  - Dates the user picks (action date, due date, harvest date) are calendar dates and do not change.
- **Acceptance criteria:**
  1. Something done at 00:30 Belgian time shows that day's date, in summer and in winter.
  2. Dates picked by the user are shown as before.
- **Test scenarios:**
  - Unit: a time just after midnight in the Brussels time zone, in summer and winter time.
- **Regression:** Yes (unit)
- **Traceability:** CR-006, BR-REMIND-002, CAP-005, CAP-012.
- **Demo:** the unit test; by hand only after midnight.
- **Value:** a history that can be trusted.

## Epic F: Honey (continued)

### Story_041: No second save after a lost connection
- **Epic:** F | **Context:** Change Request (CR-006, found while building Story_034; Arthur asked on 2026-12-27 for all needed changes before the one `.apk`) | **Layers:** State, UI, Test | **Dependencies:** Story_019, Story_022
- **Description:** As a beekeeper, I want to know that my change was saved when the connection drops right after it, so that I do not jar or remove the same jars twice.
- **Deliverables:**
  - A failed reload after a saved change of the honey stock or the jar sizes, or after creating an apiary, is no longer shown as a failed save.
- **Business rules:**
  - A save that really failed is still reported.
- **Acceptance criteria:**
  1. When jars were removed but the stock can't be loaded after it, the app says the change is saved and offers to load again.
  2. The same after filling jars, changing or deleting a jarring, and changing or undoing a removal.
  3. A jar size that was added or removed shows in the list, also when the list can't be loaded again.
  4. A new apiary that was saved is never reported as failed because reading it back failed.
- **Test scenarios:**
  - Unit: save succeeds and reload fails; save fails.
  - Cypress: the reload after removing one jar fails; after loading again exactly one jar is gone.
- **Regression:** Yes
- **Traceability:** CR-006, INV-STOCK-001, CAP-011, CAP-013, CAP-014.
- **Demo:** the Cypress test.
- **Value:** a stock that can be trusted, also at a hive with bad reception.

---

## Open questions
- Story_021: all resolved (time per device in Settings, 08:00 by default; no notification once that moment has passed).
- Story_023: all resolved (OQ-026, OQ-027, OQ-028).
- Story_024: all resolved (OQ-029 per device).
- Story_025: all resolved (OQ-030: the harvests stay, only the kg per source changes).
- Story_029: resolved (OQ-031: `be.arthurdeclerc.hivemind`).
- Story_033: OQ-032, should logging out end only the session on that device? **Confirmed by Arthur on 2026-12-22: yes**, in line with CR-004.
- No other open product questions. All analysis OQs are resolved.

## Reviewability notes
- Story_031 touches eight screens with the same small change. If the diff is too heavy, split into 031a (apiaries and hives) and 031b (log entries and harvests).
- Story_019 (jarring) is the largest story. It is kept as one because the kg checks and the multi-source selection form one behavior. If the review is too heavy, split into 019a (single harvest) and 019b (multi-source).
- Story_023 (restyle) touches every screen. To keep the review focused, the theme and the shared components change first, so most screens change through them. If the diff is still too heavy, split into 023a (theme and shared components) and 023b (screen-specific fixes).
