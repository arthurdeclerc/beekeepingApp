import { toServiceError } from './serviceError';
import type { PostgrestError } from '@supabase/supabase-js';

const pgError = (code: string, message = ''): PostgrestError =>
  ({ code, message, details: '', hint: '', name: 'PostgrestError' }) as PostgrestError; // test double

describe('toServiceError', () => {
  it('maps database errors to reasons the screens explain', () => {
    expect(toServiceError(pgError('42501')).reason).toBe('forbidden');
    expect(toServiceError(pgError('23505')).reason).toBe('duplicate');
    expect(toServiceError(pgError('23514')).reason).toBe('invalid');
  });

  // Story_011: rules raised by our own functions, e.g. log_batch_action's 'no_hives_selected'.
  it('maps raised rule errors to invalid', () => {
    expect(toServiceError(pgError('P0001', 'no_hives_selected')).reason).toBe('invalid');
  });

  // Story_003: invite errors get their own reason.
  it('recognises invite rule errors', () => {
    expect(toServiceError(pgError('P0001', 'already_member')).reason).toBe('already_member');
    expect(toServiceError(pgError('P0001', 'already_invited')).reason).toBe('already_invited');
    expect(toServiceError(pgError('42501', 'not_owner')).reason).toBe('forbidden');
    expect(toServiceError(pgError('P0001', 'invitation_not_found')).reason).toBe('not_found');
  });

  // Story_019: create_jarring lost the race for a harvest's remaining kg.
  it('recognises over_remaining and keeps other jarring rules as invalid', () => {
    expect(toServiceError(pgError('P0001', 'over_remaining')).reason).toBe('over_remaining');
    expect(toServiceError(pgError('P0001', 'over_weight')).reason).toBe('invalid');
    expect(toServiceError(pgError('42501', 'not_allowed')).reason).toBe('forbidden');
  });

  // Story_022: remove_jars lost the race for a jarring's jars.
  it('recognises over_stock and keeps other removal rules as invalid', () => {
    expect(toServiceError(pgError('P0001', 'over_stock')).reason).toBe('over_stock');
    expect(toServiceError(pgError('P0001', 'unknown_jar_size')).reason).toBe('invalid');
  });

  // Story_025: delete_jarring refuses while jars were removed.
  it('recognises jarring_has_removals', () => {
    expect(toServiceError(pgError('P0001', 'jarring_has_removals')).reason).toBe('has_removals');
    expect(toServiceError(pgError('P0001', 'below_removed')).reason).toBe('invalid');
  });

  // Story_026: the removal was undone by someone else.
  it('maps removal_not_found to not_found', () => {
    expect(toServiceError(pgError('P0001', 'removal_not_found')).reason).toBe('not_found');
  });
});
