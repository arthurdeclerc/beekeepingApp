import { ReminderCard } from './ReminderCard';
import { Text } from './primitives/Text';
import { todayIsoDate } from '../utils/hiveActionValidation';
import { isOverdue, splitReminders } from '../utils/reminderValidation';
import type { Reminder } from '../types/Reminder';

interface ReminderListProps {
  reminders: Reminder[];
  // Story_013: contributor+ get Done / Delete on each reminder.
  canManage: boolean;
  onComplete: (reminder: Reminder) => Promise<void>;
  onDelete: (reminder: Reminder) => Promise<void>;
}

/**
 * The reminders of an apiary or hive: open ones first (overdue first), then a "Done" section
 * (Story_012 AC2, Story_013 AC1). Used on the apiary and the hive screen.
 */
export function ReminderList({ reminders, canManage, onComplete, onDelete }: ReminderListProps) {
  const { open, done } = splitReminders(reminders);
  const today = todayIsoDate();
  const actions = (reminder: Reminder) =>
    canManage ? { onComplete: () => onComplete(reminder), onDelete: () => onDelete(reminder) } : {};

  return (
    <>
      {open.map((reminder) => (
        <ReminderCard key={reminder.id} reminder={reminder} isOverdue={isOverdue(reminder, today)} {...actions(reminder)} />
      ))}
      {done.length > 0 && (
        <Text weight="bold" testID="reminders-done-heading">Done</Text>
      )}
      {done.map((reminder) => (
        <ReminderCard key={reminder.id} reminder={reminder} isOverdue={false} {...actions(reminder)} />
      ))}
    </>
  );
}
