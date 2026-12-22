import { Alert } from './Alert';
import { StyledButton } from './StyledButton';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { useColors } from '../theme/scheme';

interface LoadErrorProps {
  message: string;
  onRetry: () => void;
  testID?: string;
}

/** Story_031: what went wrong while loading, with a button to load again. */
export function LoadError({ message, onRetry, testID = 'load-error' }: LoadErrorProps) {
  const colors = useColors();
  return (
    <Stack gap="md">
      <Alert testID={testID}>
        <Text size="sm" color={colors.danger}>{message}</Text>
      </Alert>
      <StyledButton label="Try again" variant="secondary" onPress={onRetry} testID={`${testID}-retry`} />
    </Stack>
  );
}
