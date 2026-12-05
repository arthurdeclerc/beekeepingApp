import { useState } from 'react';
import { Alert } from './Alert';
import { IconButton } from './IconButton';
import { StyledButton } from './StyledButton';
import { InputField } from './primitives/InputField';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';
import { messageForError } from '../utils/errorMessages';
import { validateJarSize } from '../utils/jarSizeValidation';

interface JarSizeListProps {
  sizes: number[];
  onAdd: (grams: number) => Promise<void>;
  onRemove: (grams: number) => Promise<void>;
}

/**
 * Story_018: the user's jar sizes in Settings; jarring (Story_019) only offers these.
 * Add checks validateJarSize first (AC3). Remove needs no confirmation: a size can be added
 * again, and existing stock keeps its grams (OQ-018). One change at a time (isBusy).
 */
export function JarSizeList({ sizes, onAdd, onRemove }: JarSizeListProps) {
  const colors = useColors();
  const [text, setText] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [isBusy, setIsBusy] = useState(false);

  // Runs one add or remove; a server error shows above the add field.
  const run = async (change: () => Promise<void>) => {
    if (isBusy) return;
    setFormError(undefined);
    setIsBusy(true);
    try {
      await change();
    } catch (error) {
      setFormError(messageForError(error));
    } finally {
      setIsBusy(false);
    }
  };

  const handleAdd = () => {
    const check = validateJarSize(text, sizes);
    setFieldError(check.error);
    if (check.grams === undefined) return;
    const { grams } = check;
    void run(async () => {
      await onAdd(grams);
      setText('');
    });
  };

  return (
    <Stack gap="md">
      <Stack gap="sm">
        <Text size="lg" weight="bold">Jar sizes</Text>
        <Text size="sm" color={colors.textMuted}>
          Jarring honey offers these sizes. Removing a size keeps the jars you already have.
        </Text>
      </Stack>
      {sizes.length === 0 && (
        <Text size="sm" color={colors.textMuted} testID="jar-sizes-empty">No jar sizes yet.</Text>
      )}
      {sizes.map((grams) => (
        <Row key={grams} justify="space-between">
          <Text testID={`jar-size-${grams}`}>{grams} g</Text>
          <IconButton
            icon="close"
            label={`Remove ${grams} g`}
            onPress={() => void run(() => onRemove(grams))}
            testID={`remove-jar-size-${grams}`}
          />
        </Row>
      ))}
      <InputField
        label="New jar size (grams)"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setFieldError(undefined);
        }}
        keyboardType="number-pad"
        // shortcut: up to 999999 g keeps it far below the database integer limit.
        maxLength={6}
        error={fieldError}
        editable={!isBusy}
        testID="jar-size-input"
      />
      {formError !== undefined && (
        <Alert testID="jar-size-error">
          <Text size="sm" color={colors.danger}>{formError}</Text>
        </Alert>
      )}
      <StyledButton label="Add jar size" onPress={handleAdd} isLoading={isBusy} testID="add-jar-size-button" />
    </Stack>
  );
}
