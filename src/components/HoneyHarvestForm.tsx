import { useState } from 'react';
import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { ToggleChip } from './ToggleChip';
import { InputField } from './primitives/InputField';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { colors } from '../theme/theme';
import { ServiceError } from '../services/serviceError';
import { messageForError } from '../utils/errorMessages';
import { HONEY_TYPES, HONEY_TYPE_LABELS, validateHarvestForm } from '../utils/honeyHarvestValidation';
import type { HarvestForm, HarvestFormErrors } from '../utils/honeyHarvestValidation';
import type { HoneyHarvestInput } from '../types/HoneyHarvest';

interface HoneyHarvestFormProps {
  initialValues: HarvestForm;
  // Editing shows the lot number; a new harvest gets the next one from the server.
  isEditing: boolean;
  submitLabel: string;
  onSubmit: (input: HoneyHarvestInput) => Promise<void>;
}

/**
 * Story_017: date, kg and honey type of a harvest, plus the lot number when editing.
 * Validation: validateHarvestForm. A lot number the owner already uses is shown on the field (AC3).
 */
export function HoneyHarvestForm({ initialValues, isEditing, submitLabel, onSubmit }: HoneyHarvestFormProps) {
  const [form, setForm] = useState<HarvestForm>(initialValues);
  const [errors, setErrors] = useState<HarvestFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  const update = (changes: Partial<HarvestForm>) => setForm((current) => ({ ...current, ...changes }));

  const handleSave = async () => {
    setFormError(undefined);
    const result = validateHarvestForm(form, isEditing);
    setErrors(result.errors);
    if (result.input === undefined) return;
    setIsSaving(true);
    try {
      await onSubmit(result.input);
    } catch (error) {
      if (error instanceof ServiceError && error.reason === 'duplicate') {
        setErrors({ lotNumber: 'You already use this lot number. Choose another one.' });
      } else {
        setFormError(messageForError(error));
      }
      setIsSaving(false);
    }
  };

  return (
    <Stack gap="md">
      <InputField
        label="Date"
        value={form.harvestDate}
        onChangeText={(harvestDate) => update({ harvestDate })}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        error={errors.harvestDate}
        editable={!isSaving}
        testID="harvest-date-input"
      />
      <InputField
        label="Honey (kg)"
        value={form.kgText}
        onChangeText={(kgText) => update({ kgText })}
        placeholder="18"
        keyboardType="decimal-pad"
        maxLength={6}
        error={errors.kg}
        editable={!isSaving}
        testID="harvest-kg-input"
      />
      <Stack gap="sm">
        <Text weight="medium">Honey type</Text>
        <Row gap="sm" wrap>
          {HONEY_TYPES.map((option) => (
            <ToggleChip
              key={option}
              label={HONEY_TYPE_LABELS[option]}
              isActive={option === form.honeyType}
              disabled={isSaving}
              onPress={() => update({ honeyType: option })}
              role="radio"
              testID={`honey-type-${option}`}
            />
          ))}
        </Row>
      </Stack>
      {isEditing ? (
        <InputField
          label="Lot number"
          value={form.lotNumber}
          onChangeText={(lotNumber) => update({ lotNumber })}
          placeholder="2026-01"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          error={errors.lotNumber}
          editable={!isSaving}
          testID="harvest-lot-input"
        />
      ) : (
        <Text size="sm" color={colors.textMuted}>The lot number is given when you save. You can change it later.</Text>
      )}

      {formError !== undefined && (
        <Alert testID="harvest-error">
          <Text size="sm" color={colors.danger}>{formError}</Text>
        </Alert>
      )}

      <StyledButton
        label={submitLabel}
        onPress={() => void handleSave()}
        isLoading={isSaving}
        testID="save-harvest-button"
      />
    </Stack>
  );
}
