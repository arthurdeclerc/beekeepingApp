import { LoadError } from './LoadError';
import { Screen } from './primitives/Screen';
import { Skeleton } from './primitives/Skeleton';

interface LoadingScreenProps {
  // Set once loading failed; undefined while it is still busy.
  error: string | undefined;
  onRetry: () => void;
}

/** Story_031: a whole screen whose data is not there yet: a loading block, or the error with a retry. */
export function LoadingScreen({ error, onRetry }: LoadingScreenProps) {
  return (
    <Screen padding="lg">
      {error === undefined ? <Skeleton height={120} borderRadius={12} /> : <LoadError message={error} onRetry={onRetry} />}
    </Screen>
  );
}
