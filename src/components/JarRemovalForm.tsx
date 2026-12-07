import { useState } from 'react';
import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { ToggleChip } from './ToggleChip';
import { InputField } from './primitives/InputField';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';
import { jarsLeft } from '../utils/honeyInventory';
import { REMOVAL_REASONS, REMOVAL_REASON_LABELS, validateJarRemovalForm } from '../utils/jarRemovalValidation';
import type { JarRemovalForm as Form, JarRemovalFormErrors } from '../utils/jarRemovalValidation';
import type { JarRemovalInput, Jarring } from '../types/Jarring';

interface JarRemovalFormProps {
  jarring: Jarring;
  onRemove: (input: JarRemovalInput) => Promise<void>;
  onClose: () => void;
}

/**
 * Story_022: takes jars out of one jarring. Only sizes with jars left can be chosen; with one such
 * size it is chosen already. The count starts at 1 ("one at a time"). A server error (e.g. someone
 * removed the last jars first) stays in the form; the inventory is reloaded by the store.
 */
export function JarRemovalForm({ jarring, onRemove, onClose }: JarRemovalFormProps) {
  const colors = useColors();
  const sizes = jarsLeft(jarring).filter((line) => line.left > 0);
  const [form, setForm] = useState<Form>({
    grams: sizes.length === 1 ? sizes[0].grams : undefined,
    countText: '1',
    reason: undefined,
  });
  const [errors, setErrors] = useState<JarRemovalFormErrors>({});
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  const handleRemove = async () => {
    setFormError(undefined);
    const result = validateJarRemovalForm(jarring.id, form, sizes);
    setErrors(result.errors);
    if (result.input === undefined) return;
    setIsSaving(true);
    try {
      await onRemove(result.input);
      onClose();
    } catch (error) {
      setFormError(messageForError(error));
      setIsSaving(false);
    }
  };

  return (
    <Stack gap="sm" testID={`removal-form-${jarring.id}`}>
      <Text weight="bold">Jar size</Text>
      <Row gap="sm" wrap>
        {sizes.map((size) => (
          <ToggleChip
            key={size.grams}
            label={`${size.grams} g · ${size.left} left`}
            isActive={form.grams === size.grams}
            disabled={isSaving}
            onPress={() => setForm((current) => ({ ...current, grams: size.grams }))}
            role="radio"
            testID={`removal-size-${size.grams}`}
          />
        ))}
      </Row>
      {errors.grams !== undefined && <Text size="sm" color={colors.danger}>{errors.grams}</Text>}
      <InputField
        label="Number of jars"
        value={form.countText}
        onChangeText={(countText) => setForm((current) => ({ ...current, countText }))}
        keyboardType="number-pad"
        maxLength={5}
        error={errors.count}
        editable={!isSaving}
        testID="removal-count-input"
      />
      <Text weight="bold">Reason</Text>
      <Row gap="sm" wrap>
        {REMOVAL_REASONS.map((reason) => (
          <ToggleChip
            key={reason}
            label={REMOVAL_REASON_LABELS[reason]}
            isActive={form.reason === reason}
            disabled={isSaving}
            onPress={() => setForm((current) => ({ ...current, reason }))}
            role="radio"
            testID={`removal-reason-${reason}`}
          />
        ))}
      </Row>
      {errors.reason !== undefined && <Text size="sm" color={colors.danger}>{errors.reason}</Text>}
      {formError !== undefined && (
        <Alert testID="removal-error">
          <Text size="sm" color={colors.danger}>{formError}</Text>
        </Alert>
      )}
      <StyledButton label="Remove jars" onPress={() => void handleRemove()} isLoading={isSaving} testID="confirm-remove-jars" />
      <StyledButton label="Cancel" variant="secondary" onPress={onClose} disabled={isSaving} testID="cancel-remove-jars" />
    </Stack>
  );
}
