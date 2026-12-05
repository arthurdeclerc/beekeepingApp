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
| 22 | Story_024 | Dark mode that follows the phone, with an override in Settings | G Look and feel | ToDo |
| 23 | Story_021 | Get a phone notification when a reminder is due | D Reminders | ToDo |
| 24 | Story_022 | Remove jars from stock | F Honey | ToDo |

Order rationale:
- Account and name first: every other story shows authors.
- The hive log is the core value for the client, ahead of sharing.
- Sharing next, then reminders (they build on the log), then honey.
- The move comes last in the MVP because it carries the log, reminders and harvests along.
- The restyle (CR-001) comes right after the MVP and before the nice-to-haves, so the final `.apk` gets the new look. Nice-to-haves built later reuse it.
- Dark mode (CR-002) follows the restyle: it adds a dark set to the colour roles Story_023 defines.
- Nice-to-have last.
