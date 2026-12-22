import { LoadingScreen } from './LoadingScreen';
import { useApiaryStore } from '../state/useApiaryStore';
import { useHiveStore } from '../state/useHiveStore';

interface ApiaryLoadingScreenProps {
  // Only for screens that also need this apiary's hives.
  hivesOf?: string;
}

/**
 * Story_031: shown by the apiary and hive screens while the apiaries (and hives) are not loaded.
 * "Try again" loads only what is still missing.
 */
export function ApiaryLoadingScreen({ hivesOf }: ApiaryLoadingScreenProps) {
  const { hasLoaded, error: apiariesError, loadApiaries } = useApiaryStore();
  const areHivesMissing = useHiveStore((state) => hivesOf !== undefined && state.hivesByApiary[hivesOf] === undefined);
  const hivesError = useHiveStore((state) => state.error);
  const loadHives = useHiveStore((state) => state.loadHives);

  const retry = () => {
    if (!hasLoaded) void loadApiaries();
    if (hivesOf !== undefined && areHivesMissing) void loadHives(hivesOf);
  };

  return (
    <LoadingScreen
      error={(hasLoaded ? undefined : apiariesError) ?? (areHivesMissing ? hivesError : undefined)}
      onRetry={retry}
    />
  );
}
