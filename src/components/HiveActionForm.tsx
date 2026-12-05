import { useState } from 'react';
import { View } from 'react-native';
import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { ToggleChip } from './ToggleChip';
import { InputField } from './primitives/InputField';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';
import {
  ACTION_TYPES,
  ACTION_TYPE_LABELS,
  FEED_TYPES,
  FEED_TYPE_LABELS,
  TEMPERAMENTS,
  TEMPERAMENT_LABELS,
} from '../utils/hiveActionLabels';
import {
  MAX_DETAIL_TEXT_LENGTH,
  MAX_NOTE_LENGTH,
  emptyActionForm,
  todayIsoDate,
  validateActionForm,
} from '../utils/hiveActionValidation';
import type { ActionForm, ActionFormErrors } from '../utils/hiveActionValidation';
import { styles } from './HiveActionForm.styles';
import type { HiveActionInput } from '../types/HiveAction';

interface HiveActionFormProps {
  // Editing passes the entry (toActionForm); a new entry starts as a note dated today.
  initialValues?: ActionForm;
  // Story_010: the type of an existing entry cannot change.
  isTypeLocked?: boolean;
  submitLabel?: string;
  // Story_011: the batch screen disables saving while no hive is selected.
  isSubmitDisabled?: boolean;
  onSubmit: (input: HiveActionInput) => Promise<void>;
}

/**
 * One quick form for every log entry (Story_009, NFR-USAB-001): pick a type, fill in its
 * fields, one save button. The date defaults to today. Validation: validateActionForm.
 * Story_010 reuses it for editing, with the entry's values and the type locked.
 */
export function HiveActionForm({
  initialValues,
  isTypeLocked = false,
  submitLabel = 'Save entry',
  isSubmitDisabled = false,
  onSubmit,
}: HiveActionFormProps) {
  const colors = useColors();
  const [form, setForm] = useState<ActionForm>(initialValues ?? emptyActionForm(todayIsoDate()));
  const [errors, setErrors] = useState<ActionFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  const update = (changes: Partial<ActionForm>) => setForm((current) => ({ ...current, ...changes }));

  const handleSave = async () => {
    setFormError(undefined);
    const result = validateActionForm(form);
    setErrors(result.errors);
    if (result.input === undefined) return;

    setIsSaving(true);
    try {
      await onSubmit(result.input);
    } catch (error) {
      setFormError(messageForError(error));
      setIsSaving(false);
    }
  };

  return (
    <Stack gap="md">
      <Stack gap="sm">
        <Text weight="medium">Type</Text>
        <View style={styles.chipRow} accessibilityRole="radiogroup">
          {ACTION_TYPES.map((option) => (
            <ToggleChip
              key={option}
              label={ACTION_TYPE_LABELS[option]}
              isActive={option === form.type}
              disabled={isSaving || (isTypeLocked && option !== form.type)}
              onPress={() => update({ type: option })}
              role="radio"
              testID={`action-type-${option}`}
            />
          ))}
        </View>
      </Stack>

      <InputField
        label="Date"
        value={form.actionDate}
        onChangeText={(actionDate) => update({ actionDate })}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        error={errors.actionDate}
        editable={!isSaving}
        testID="entry-date-input"
      />

      {form.type === 'varroa_treatment' && (
        <>
          <InputField
            label="Product"
            value={form.product}
            onChangeText={(product) => update({ product })}
            placeholder="Apivar"
            maxLength={MAX_DETAIL_TEXT_LENGTH}
            error={errors.product}
            editable={!isSaving}
            testID="varroa-product-input"
          />
          <InputField
            label="Dose"
            value={form.dose}
            onChangeText={(dose) => update({ dose })}
            placeholder="2 strips"
            maxLength={MAX_DETAIL_TEXT_LENGTH}
            error={errors.dose}
            editable={!isSaving}
            testID="varroa-dose-input"
          />
        </>
      )}

      {form.type === 'feeding' && (
        <>
          <Stack gap="sm">
            <Text weight="medium">Feed</Text>
            <View style={styles.chipRow} accessibilityRole="radiogroup">
              {FEED_TYPES.map((option) => (
                <ToggleChip
                  key={option}
                  label={FEED_TYPE_LABELS[option]}
                  isActive={option === form.feedType}
                  disabled={isSaving}
                  onPress={() => update({ feedType: option })}
                  role="radio"
                  testID={`feed-type-${option}`}
                />
              ))}
            </View>
          </Stack>
          <InputField
            label="Amount"
            value={form.amountText}
            onChangeText={(amountText) => update({ amountText })}
            placeholder="2"
            keyboardType="decimal-pad"
            maxLength={6}
            error={errors.amount}
            editable={!isSaving}
            testID="feed-amount-input"
          />
          <View style={styles.chipRow} accessibilityRole="radiogroup">
            <ToggleChip
              label="L"
              isActive={form.unit === 'l'}
              disabled={isSaving}
              onPress={() => update({ unit: 'l' })}
              role="radio"
              testID="feed-unit-l"
            />
            <ToggleChip
              label="kg"
              isActive={form.unit === 'kg'}
              disabled={isSaving}
              onPress={() => update({ unit: 'kg' })}
              role="radio"
              testID="feed-unit-kg"
            />
          </View>
        </>
      )}

      {form.type === 'super_change' && (
        <>
          <View style={styles.chipRow} accessibilityRole="radiogroup">
            <ToggleChip
              label="Added"
              isActive={form.direction === 'added'}
              disabled={isSaving}
              onPress={() => update({ direction: 'added' })}
              role="radio"
              testID="super-added"
            />
            <ToggleChip
              label="Removed"
              isActive={form.direction === 'removed'}
              disabled={isSaving}
              onPress={() => update({ direction: 'removed' })}
              role="radio"
              testID="super-removed"
            />
          </View>
          <InputField
            label="Number of supers"
            value={form.countText}
            onChangeText={(countText) => update({ countText })}
            keyboardType="number-pad"
            maxLength={1}
            error={errors.count}
            editable={!isSaving}
            testID="super-count-input"
          />
        </>
      )}

      {form.type === 'inspection' && (
        <>
          <View style={styles.chipRow}>
            <ToggleChip
              label="Queen seen"
              isActive={form.isQueenSeen}
              disabled={isSaving}
              onPress={() => update({ isQueenSeen: !form.isQueenSeen })}
              role="checkbox"
              testID="inspection-queen-seen"
            />
            <ToggleChip
              label="Eggs/brood seen"
              isActive={form.isBroodSeen}
              disabled={isSaving}
              onPress={() => update({ isBroodSeen: !form.isBroodSeen })}
              role="checkbox"
              testID="inspection-brood-seen"
            />
          </View>
          <Stack gap="sm">
            <Text weight="medium">Temperament</Text>
            <View style={styles.chipRow} accessibilityRole="radiogroup">
              {TEMPERAMENTS.map((option) => (
                <ToggleChip
                  key={option}
                  label={TEMPERAMENT_LABELS[option]}
                  isActive={option === form.temperament}
                  disabled={isSaving}
                  onPress={() => update({ temperament: option })}
                  role="radio"
                  testID={`temperament-${option}`}
                />
              ))}
            </View>
          </Stack>
        </>
      )}

      <InputField
        label={form.type === 'note' ? 'Note' : 'Note (optional)'}
        value={form.note}
        onChangeText={(note) => update({ note })}
        placeholder="What did you see or do?"
        multiline
        maxLength={MAX_NOTE_LENGTH}
        error={errors.note}
        editable={!isSaving}
        testID="entry-note-input"
      />

      {formError !== undefined && (
        <Alert testID="entry-error">
          <Text size="sm" color={colors.danger}>{formError}</Text>
        </Alert>
      )}

      <StyledButton
        label={submitLabel}
        onPress={() => void handleSave()}
        isLoading={isSaving}
        disabled={isSubmitDisabled}
        testID="save-entry-button"
      />
    </Stack>
  );
}
