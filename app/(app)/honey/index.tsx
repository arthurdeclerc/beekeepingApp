import { useCallback, useEffect, useState } from 'react';
import { Stack as RouterStack, router } from 'expo-router';
import { useAuthStore } from '../../../src/state/useAuthStore';
import { useJarringStore } from '../../../src/state/useJarringStore';
import { ConfirmAction } from '../../../src/components/ConfirmAction';
import { JarRemovalForm } from '../../../src/components/JarRemovalForm';
import { LoadError } from '../../../src/components/LoadError';
import { StyledButton } from '../../../src/components/StyledButton';
import { ToggleChip } from '../../../src/components/ToggleChip';
import { Badge } from '../../../src/components/primitives/Badge';
import { Card } from '../../../src/components/primitives/Card';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { Row } from '../../../src/components/primitives/Row';
import { Screen } from '../../../src/components/primitives/Screen';
import { Skeleton } from '../../../src/components/primitives/Skeleton';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { useColors } from '../../../src/theme/scheme';
import { messageForError } from '../../../src/utils/errorMessages';
import { localIsoDate } from '../../../src/utils/hiveActionValidation';
import { HONEY_TYPE_LABELS } from '../../../src/utils/honeyHarvestValidation';
import { apiaryFilterOptions, filterByApiary, isMixed, jarsLeft, jarsText, stockByOwner } from '../../../src/utils/honeyInventory';
import { REMOVAL_REASON_LABELS } from '../../../src/utils/jarRemovalValidation';
import type { Jarring, JarringSource } from '../../../src/types/Jarring';

/** "Lot 2026-01 · Hive A · Garden · 15 kg", with "(deleted)" after a deleted hive or apiary. */
function sourceLabel(source: JarringSource): string {
  const hive = source.hiveDeleted ? `${source.hiveName} (deleted)` : source.hiveName;
  const apiary = source.apiaryId === undefined ? `${source.apiaryName} (deleted)` : source.apiaryName;
  return `Lot ${source.lotNumber} · ${hive} · ${apiary} · ${source.kgUsed} kg`;
}

/** "30 × 500 g", or "29 of 30 × 500 g left" once jars of that size were removed (Story_022). */
function lineLabel({ grams, filled, left }: { grams: number; filled: number; left: number }): string {
  return left === filled ? `${filled} × ${grams} g` : `${left} of ${filled} × ${grams} g left`;
}

/**
 * One jarring with its jars, lots and hives (Story_020 AC4); "mixed" when it took honey from
 * several apiaries. Story_022: the jars left per size, its removals (reason, who, when) and
 * "Remove jars" while jars are left. Every jarring here may be changed by the user: honey_inventory
 * only returns jarrings of which they are owner or contributor+ (BR-STOCK-001), never to read-only.
 * Story_025: "Edit jarring" when the user may jar all of its harvests (canEdit).
 * Story_026: "Change" on a removal opens its form (count, reason) with "Undo removal". One form is
 * open at a time: 'new' for removing jars, or the id of the removal being changed.
 */
function JarringCard({ jarring }: { jarring: Jarring }) {
  const colors = useColors();
  const { removeJars, updateJarRemoval, deleteJarRemoval } = useJarringStore();
  const [openForm, setOpenForm] = useState<string | undefined>(undefined);
  const isRemoving = openForm === 'new';
  const closeForm = () => setOpenForm(undefined);
  const left = jarsLeft(jarring);
  const hasJarsLeft = left.some((line) => line.left > 0);
  return (
    <Card testID={`jarring-card-${jarring.id}`}>
      <Stack gap="sm" padding="md">
        <Row gap="sm" justify="space-between">
          <Row gap="sm">
            <Text weight="bold">
              {HONEY_TYPE_LABELS[jarring.honeyType]} {jarring.harvestYear}
            </Text>
            {isMixed(jarring) && <Badge label="mixed" variant="warning" />}
          </Row>
          <Text size="sm" color={colors.textMuted}>{jarring.jarringDate}</Text>
        </Row>
        <Text weight="medium" testID={`jars-left-${jarring.id}`}>{left.map(lineLabel).join(', ')}</Text>
        {jarring.sources.map((source) => (
          <Text key={source.lotNumber} size="sm" color={colors.textMuted}>
            {sourceLabel(source)}
          </Text>
        ))}
        {jarring.removals.map((removal) => (
          <Stack key={removal.id} gap="sm">
            <Row gap="sm" justify="space-between">
              <Stack flex={1}>
                <Text size="sm" color={colors.textMuted} testID={`removal-${removal.id}`}>
                  {removal.count} × {removal.grams} g {REMOVAL_REASON_LABELS[removal.reason].toLowerCase()} · by{' '}
                  {removal.removedByName} on {localIsoDate(removal.removedAt)}
                </Text>
              </Stack>
              {openForm === undefined && (
                <StyledButton
                  label="Change"
                  variant="secondary"
                  onPress={() => setOpenForm(removal.id)}
                  testID={`change-removal-${removal.id}`}
                />
              )}
            </Row>
            {openForm === removal.id && (
              <>
                <JarRemovalForm
                  jarring={jarring}
                  removal={removal}
                  onSave={(input) => updateJarRemoval(removal.id, input.count, input.reason)}
                  onClose={closeForm}
                />
                <ConfirmAction
                  label="Undo removal"
                  question={`Undo removing ${removal.count} × ${removal.grams} g?`}
                  detail="The jars are back in the stock."
                  confirmLabel="Yes, undo"
                  onConfirm={async () => {
                    await deleteJarRemoval(removal.id);
                    closeForm();
                  }}
                  testID={`undo-removal-${removal.id}`}
                />
              </>
            )}
          </Stack>
        ))}
        {jarring.canEdit && openForm === undefined && (
          <StyledButton
            label="Edit jarring"
            variant="secondary"
            onPress={() => router.push(`/honey/jarring/${jarring.id}`)}
            testID={`edit-jarring-${jarring.id}`}
          />
        )}
        {isRemoving ? (
          <JarRemovalForm jarring={jarring} onSave={removeJars} onClose={closeForm} />
        ) : (
          hasJarsLeft &&
          openForm === undefined && (
            <StyledButton
              label="Remove jars"
              variant="secondary"
              onPress={() => setOpenForm('new')}
              testID={`remove-jars-${jarring.id}`}
            />
          )
        )}
      </Stack>
    </Card>
  );
}

/**
 * Story_020: the honey inventory (CAP-014). Stock per owner by honey type, year and jar size
 * (agreed 2026-12-04: a heading per owner when it isn't only the user's own honey), a filter per
 * source apiary that applies to the totals and the jarrings (agreed 2026-12-04; mixed jarrings
 * count whole, OQ-024), and the jarrings with their lots and hives. Story_022: the totals count the
 * jars left, and jars can be removed per jarring; Story_026: a removal can be changed or undone. What the user may see is
 * decided by honey_inventory (BR-STOCK-002). "Jar honey" opens the Story_019 screen.
 */
export default function HoneyScreen() {
  const userId = useAuthStore((state) => state.user?.id);
  const { inventory, loadInventory } = useJarringStore();
  const [apiary, setApiary] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = useState(true);

  const load = useCallback(() => {
    setError(undefined);
    setIsRefreshing(true);
    loadInventory()
      .catch((loadError: unknown) => setError(messageForError(loadError)))
      .finally(() => setIsRefreshing(false));
  }, [loadInventory]);

  useEffect(load, [load]);

  const options = apiaryFilterOptions(inventory ?? []);
  // A filter on an apiary that is no longer in the list (e.g. after a refresh) falls back to all.
  const activeApiary = options.some((option) => option.key === apiary) ? apiary : undefined;
  const shown = filterByApiary(inventory ?? [], activeApiary);
  const stock = stockByOwner(shown, userId);
  const showOwners = stock.some((owner) => owner.ownerId !== userId);

  return (
    <Screen padding="lg" refreshing={isRefreshing && inventory !== undefined} onRefresh={load}>
      <RouterStack.Screen options={{ title: 'Honey' }} />
      <Stack gap="md">
        <StyledButton label="Jar honey" onPress={() => router.push('/honey/jar')} testID="jar-honey-button" />
        {error !== undefined && <LoadError message={error} onRetry={load} testID="honey-error" />}
        {inventory === undefined && isRefreshing && <Skeleton height={120} borderRadius={12} />}
        {inventory === undefined ? (
          // Story_041: a change was saved but the stock could not be loaded after it.
          error === undefined &&
          !isRefreshing && (
            <LoadError message="Your change is saved, but the stock could not be loaded." onRetry={load} testID="honey-stale" />
          )
        ) : inventory.length === 0 ? (
          <EmptyState title="No jars yet" description="Jarred honey from your apiaries shows up here." />
        ) : (
          <>
            {options.length > 1 && (
              <Row gap="sm" wrap>
                <ToggleChip
                  label="All apiaries"
                  isActive={activeApiary === undefined}
                  disabled={false}
                  onPress={() => setApiary(undefined)}
                  role="radio"
                  testID="honey-filter-all"
                />
                {options.map((option) => (
                  <ToggleChip
                    key={option.key}
                    label={option.label}
                    isActive={option.key === activeApiary}
                    disabled={false}
                    onPress={() => setApiary(option.key)}
                    role="radio"
                    testID={`honey-filter-${option.label}`}
                  />
                ))}
              </Row>
            )}
            <Text size="lg" weight="bold">Stock</Text>
            {stock.map((owner) => (
              <Stack key={owner.ownerId} gap="sm" testID={`stock-${owner.ownerId}`}>
                {showOwners && <Text weight="bold">{owner.ownerId === userId ? 'Your honey' : owner.ownerName}</Text>}
                {owner.rows.map((row) => (
                  <Row key={`${row.honeyType}-${row.harvestYear}-${row.grams}`} justify="space-between">
                    <Text>
                      {HONEY_TYPE_LABELS[row.honeyType]} {row.harvestYear} · {row.grams} g
                    </Text>
                    <Text weight="bold" testID={`stock-${row.honeyType}-${row.harvestYear}-${row.grams}`}>
                      {jarsText(row.count)}
                    </Text>
                  </Row>
                ))}
              </Stack>
            ))}
            <Text size="lg" weight="bold">Jarrings</Text>
            {shown.map((jarring) => (
              <JarringCard key={jarring.id} jarring={jarring} />
            ))}
          </>
        )}
      </Stack>
    </Screen>
  );
}
