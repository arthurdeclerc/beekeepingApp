# Story execution tracker: WI-001-final-app

| LineId | StoryId | Title | Epic | Status |
| --- | --- | --- | --- | --- |
| 1 | Story_001 | Register an account with a registration code | A Account & Profile | Done |
| 2 | Story_002 | Change my display name in Settings | A Account & Profile | Done |
| 3 | Story_008 | Log a note on a hive and view the hive log | C Hive log | Done |
| 4 | Story_009 | Log varroa treatment, feeding, super change and inspection | C Hive log | Done |
| 5 | Story_010 | Edit and delete log entries | C Hive log | Done |
| 6 | Story_011 | Log one action for several hives of an apiary at once | C Hive log | Done |
| 7 | Story_003 | Owner invites a beekeeper to an apiary | B Shared apiaries | Done |
| 8 | Story_004 | Invitee accepts or declines an invitation | B Shared apiaries | Done |
| 9 | Story_005 | Owner sees members and changes a member's role | B Shared apiaries | Done |
| 10 | Story_006 | Owner removes a member or cancels an invitation | B Shared apiaries | Done |
| 11 | Story_007 | Member leaves an apiary | B Shared apiaries | Done |
| 12 | Story_012 | Create a reminder and see an apiary's reminders | D Reminders | Done |
| 13 | Story_013 | Complete or delete a reminder | D Reminders | Done |
| 14 | Story_014 | Get a follow-up reminder suggestion after logging | D Reminders | Done |
| 15 | Story_015 | Set my default follow-up days per action type | D Reminders | Done |
| 16 | Story_017 | Record a honey harvest on a hive | F Honey | Done |
| 17 | Story_018 | Manage my jar sizes | F Honey | Done |
| 18 | Story_019 | Jar honey from one or more harvests | F Honey | Done |
| 19 | Story_020 | View the honey inventory | F Honey | Done |
| 20 | Story_016 | Move a hive to another apiary with its history | E Moving hives | Done |
| 21 | Story_023 | Restyle the whole app with one consistent look | G Look and feel | Done |
| 22 | Story_024 | Dark mode that follows the phone, with an override in Settings | G Look and feel | Done |
| 23 | Story_028 | See what a role may do when picking it | B Shared apiaries | Done |
| 24 | Story_027 | Stay logged in on my phone until I log out | A Account & Profile | Done |
| 25 | Story_022 | Remove jars from a jarring (sold, given away, ...) | F Honey | Done |
| 26 | Story_025 | Edit or delete a jarring | F Honey | Done |
| 27 | Story_026 | Edit or undo a jar removal | F Honey | Done |
| 28 | Story_021 | Get a phone notification when a reminder is due | D Reminders | Done |
| 29 | Story_030 | Open or refresh any page of the web app | H Release and reliability | Done |
| 30 | Story_029 | Install HiveMind on an Android phone | H Release and reliability | Doing |
| 31 | Story_031 | See what went wrong when a page cannot load, and try again | H Release and reliability | Done |
| 32 | Story_032 | Log out completely, also without network | A Account & Profile | Done |
| 33 | Story_033 | Log out on this device only | A Account & Profile | Done |
| 34 | Story_035 | Get the reminder notification while the app is open | D Reminders | Done |
| 35 | Story_036 | No more notifications for an apiary I left or deleted | D Reminders | Done |
| 36 | Story_037 | Choose again when a harvest was used up while I was jarring | F Honey | Done |
| 37 | Story_038 | Every accepted lot number leaves room for the next harvest | F Honey | Done |
| 38 | Story_034 | A failed connection does not count as a wrong password | A Account & Profile | Done |
| 39 | Story_040 | See the right date for something done just after midnight | C Hive log | Done |
| 40 | Story_039 | Read correct texts on the honey screens | F Honey | Done |
| 41 | Story_041 | No second save after a lost connection | F Honey | Done |

Order rationale:
- Account and name first: every other story shows authors.
- The hive log is the core value for the client, ahead of sharing.
- Sharing next, then reminders (they build on the log), then honey.
- The move comes last in the MVP because it carries the log, reminders and harvests along.
- The restyle (CR-001) comes right after the MVP and before the nice-to-haves, so the final `.apk` gets the new look. Nice-to-haves built later reuse it.
- Dark mode (CR-002) follows the restyle: it adds a dark set to the colour roles Story_023 defines.
- User feedback round 1 (CR-003..005, 2026-12-05) comes before the remaining nice-to-have: the role explanation first (small), then staying logged in (affects every phone user), then the honey corrections in dependency order (022 → 025 → 026).
- Nice-to-have last.
- App review (CR-006, 2026-12-22):
  - first what stops others from using the app: the 404s on the live site (small), then the Android build, early enough to fix what the phone shows;
  - then loading errors and logout, then the notifications (these need the `.apk`), then honey, then the small ones;
  - 029 to 031 matter most for the deadline. Whatever is not done by then can be left out without breaking anything;
  - after the last story, build the `.apk` again and repeat the checklist of Story_029 before the upload. Toledo shows two dates (2026-12-31 on "Deadlines", 2027-01-03 on the assignment) and allows one attempt.
