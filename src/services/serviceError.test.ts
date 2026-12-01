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
});
