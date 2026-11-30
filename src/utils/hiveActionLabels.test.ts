import { actionSummary } from './hiveActionLabels';
import type { HiveAction } from '../types/HiveAction';

// Story_009: details shown in the hive log.
const base = { id: 'a', actionDate: '2026-11-30', note: '', authorName: 'A', createdAt: '', canManage: false };

describe('actionSummary', () => {
  it('summarises each type', () => {
    const actions: [HiveAction, string][] = [
      [{ ...base, type: 'note' }, ''],
      [{ ...base, type: 'varroa_treatment', details: { product: 'Apivar', dose: '2 strips' } }, 'Apivar · 2 strips'],
      [{ ...base, type: 'feeding', details: { feedType: 'sugar_syrup', amount: 2.5, unit: 'l' } }, '2.5 L sugar syrup'],
      [{ ...base, type: 'super_change', details: { direction: 'added', count: 1 } }, '1 super added'],
      [{ ...base, type: 'super_change', details: { direction: 'removed', count: 2 } }, '2 supers removed'],
      [
        { ...base, type: 'inspection', details: { isQueenSeen: true, isBroodSeen: false, temperament: 'calm' } },
        'Queen seen · no eggs/brood seen · calm',
      ],
    ];
    actions.forEach(([action, summary]) => expect(actionSummary(action)).toBe(summary));
  });
});
