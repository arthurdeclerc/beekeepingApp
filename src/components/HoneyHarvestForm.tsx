import { useState } from 'react';
import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { ToggleChip } from './ToggleChip';
import { InputField } from './primitives/InputField';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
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
  // Story_019: kg already in jars; above 0 fixes the honey type and year.
  kgUsed?: number;
}

/**
 * Story_017: date, kg and honey type of a harvest, plus the lot number when editing.
 * Validation: validateHarvestForm. A lot number the owner already uses is shown on the field (AC3).
 * Story_019: a harvest in jars keeps its honey type and year, and kg can't go below the kg used.
 */
export function HoneyHarvestForm({ initialValues, isEditing, submitLabel, onSubmit, kgUsed = 0 }: HoneyHarvestFormProps) {
  const colors = useColors();
  const jarred = kgUsed > 0 ? { kgUsed, year: initialValues.harvestDate.slice(0, 4) } : undefined;
  const [form, setForm] = useState<HarvestForm>(initialValues);
  const [errors, setErrors] = useState<HarvestFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  const update = (changes: Partial<HarvestForm>) => setForm((current) => ({ ...current, ...changes }));

  const handleSave = async () => {
    setFormError(undefined);
    const result = validateHarvestForm(form, isEditing, jarred);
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
              disabled={isSaving || jarred !== undefined}
              onPress={() => update({ honeyType: option })}
              role="radio"
              testID={`honey-type-${option}`}
            />
          ))}
        </Row>
      </Stack>
      {jarred !== undefined && (
        <Text size="sm" color={colors.textMuted} testID="harvest-in-jars">
          {jarred.kgUsed} kg of this harvest is in jars, so the honey type and year stay as they are.
        </Text>
      )}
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
