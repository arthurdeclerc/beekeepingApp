# Grill-me log: WI-001-final-app

Started 2026-11-28. Answers by Arthur (owner/client side).

| OQ | Question | Answer |
| --- | --- | --- |
| OQ-014 | Out of scope? | Webshop, weight monitoring and offline sync are all OUT. |
| OQ-001 | How to invite? | Owner enters an email. The invitee gets a pending invitation and must accept or decline it in the app. |
| OQ-001a | Email without account? | The invitation is stored per email and shows up once an account with that email logs in. |
| OQ-001b | Where does the invitee see invitations? | In an "Invitations" block at the top of the apiaries list (home screen). |
| OQ-001c (new) | Self-registration? | Yes. Sign-up needs email + password + a registration code that only Arthur knows and hands out. |
| OQ-001d (new) | Code type? | One secret code, checked on the server, changeable by Arthur in the database. |
| OQ-002 | Invite to all apiaries at once? | No, per apiary only. |
| OQ-003 | Member management? | The owner can change a role, remove a member and cancel a pending invitation. A member can leave. |
| OQ-004 | Who may invite? | Only the owner. |
| OQ-005 | Who may move a hive; name clash? | Contributor+ in both apiaries. A name clash blocks the move and asks to rename the hive first. |
| OQ-006 | History on move? | All history moves with the hive (logs, extractions, past locations). Only members of the current apiary see it. |
| OQ-015 | Data on delete? | Logs and reminders are deleted. Honey extractions and jar stock are kept (shown as "deleted hive"). |
| OQ-007 | Action types? | Varroa treatment, feeding, add/remove super, inspection, honey harvest, free note. |
| OQ-007a | Harvest vs extraction? | One entry: logging a harvest is the extraction record. |
| OQ-008a | Who logs? | Contributor+. |
| OQ-008b | Edit/delete? | The author edits/deletes their own entries. Owner and admin can edit and delete all entries. |
| OQ-009 | Batch? | All hives ticked, can untick; one entry per hive. Harvest is excluded from batch. |
| OQ-010 | Automated reminders? | Suggested after an action: varroa 14 d, feeding 7 d, inspection 9 d. The user changes the defaults in a per-user setting. |
| OQ-011 | Delivery? | In-app list + a local notification on the creating device. Contributor+ create, complete and delete. Done reminders stay visible (who, when). |
| OQ-011a | Reminder target? | Hive or apiary. A follow-up after a batch action is one reminder for the apiary. |
| OQ-012a | Honey flow? | Harvest in kg per hive, then jarring into jars. |
| OQ-012b | Honey types? | Fixed list (spring, summer, heather, forest, other). |
| OQ-012c | Jar sizes? | Defaults 250/450/500/1000 g. The owner can add and remove sizes (list per owner). |
| OQ-012d | Lot number? | Auto-generated YEAR-NN per owner, editable. |
| OQ-012e | Stock out? | Remove jars with a reason (sold/gift/own use/broken); no prices. |
| OQ-012f | Mix harvests in one jarring? | Yes, the jarring keeps the list of lots (same type and year). |
| OQ-012g | Kg check? | Yes: show the remaining kg and block going over. |
| OQ-013 | Inventory? | The owner's stock over all owned apiaries. Contributor+ members handle and see the stock of their apiaries. |
