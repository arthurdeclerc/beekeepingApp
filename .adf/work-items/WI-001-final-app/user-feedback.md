# User feedback: WI-001-final-app

Feedback from the first users of the app, passed on by Arthur. Each point becomes a change request
(CR) with one or more stories in `stories.md`; the order is in `story-execution-tracker.md`.

## Round 1 (2026-12-05)

Original text (Dutch, as received):

> jars kunnen verwijderen en echt per 1 van een harvest als in verkocht of weggegeven en ook als ik het mis heb ingegeven wil ik een edit en een delete
>
> niet altijd auto uitlog op app
>
> als ik op een rol klik op iemand uit te nodigen daar onder uitleg wat die kan doen.

| CR | Feedback (in English) | Decision (Arthur, 2026-12-05) | Stories |
| --- | --- | --- | --- |
| CR-003 | Remove jars, one at a time if needed, from a specific harvest (sold, given away). When something was entered wrongly, edit and delete it. | Jars are removed **per jarring** (so per lot), which replaces OQ-019 ("no lot choice"). A jarring can be edited and deleted; a removal can be edited and undone. Deleting a jarring is not possible while jars of it have been removed. | Story_022 (reworked), Story_025, Story_026 |
| CR-004 | The app logs out by itself; it shouldn't. | Stay logged in on the phone **until the user logs out**, also after weeks without use and without network at the hive. First find out why the session is lost now. | Story_027 |
| CR-005 | When picking a role while inviting someone, explain below it what that role can do. | Show the explanation on the invite screen **and** at the role picker on the members screen, from one shared text per role. | Story_028 |
