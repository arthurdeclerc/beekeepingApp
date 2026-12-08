# ADR006: Reminders in the database, notifications scheduled locally with expo-notifications

- Status: Accepted (adds a dependency)
- Analysis refs: CAP-008, CAP-009, CAP-009b, BR-REMIND-001..003, INT-REMIND-001, OQ-011

## Decision
- **Storage:**
  - `reminders` table with exactly one of hive_id / apiary_id (check constraint), title, due_date, created_by, source_action_id, is_done, done_by, done_at. RLS: read by members, write by contributor+.
  - `reminder_defaults` table per user and action type. The defaults 14/7/9 apply when a row is missing.
- **Notification:**
  - On the creating device, the app schedules a local notification for the due date with `expo-notifications` (SDK 52 compatible version, installed via `npx expo install`).
  - The app keeps a map reminderId → notificationId in AsyncStorage, so it can cancel the notification when the reminder is done, deleted or its date changes.
  - Web: no notification, list only.
  - Permission denied: list only (INT-REMIND-001).
  - Time of day (Arthur, 2026-12-08, Story_021): set in Settings per device (AsyncStorage), 08:00 by default; a changed time moves the scheduled notifications. A moment that has already passed gets no notification.
  - The map also keeps title, text and due date, so the notifications can be moved to a new time.

## Alternatives
- Remote push to all members (Expo push + server): out of scope (OQ-011).
- No notifications: rejected by the user.

## Consequences
- A new runtime dependency (justified by INT-REMIND-001).
- An Android notification channel must be configured.
- A notification only fires on the device that created the reminder, as decided.
