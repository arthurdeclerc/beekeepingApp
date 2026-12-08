import type { PostgrestError } from '@supabase/supabase-js';

export type ServiceErrorReason =
  | 'network'
  | 'forbidden'
  | 'not_found'
  | 'invalid'
  | 'duplicate'
  // Story_003: raised by invite_beekeeper (BR-MEMBER-003, INV-MEMBER-001).
  | 'already_member'
  | 'already_invited'
  // Story_019: raised by create_jarring when another jarring used the honey first (INV-HONEY-004).
  | 'over_remaining'
  // Story_022: raised by remove_jars when the jarring has fewer jars of that size left (INV-STOCK-001).
  | 'over_stock'
  // Story_025: raised by delete_jarring while the jarring has removals (undo them first).
  | 'has_removals'
  | 'unknown';

export class ServiceError extends Error {
  readonly reason: ServiceErrorReason;

  constructor(reason: ServiceErrorReason) {
    // Never put server details in the message; screens show their own friendly text.
    super(reason);
    this.name = 'ServiceError';
    this.reason = reason;
  }
}

export function toServiceError(error: PostgrestError): ServiceError {
  if (error.code === '42501') return new ServiceError('forbidden'); // row level security
  if (error.code === 'PGRST116') return new ServiceError('not_found');
  if (error.code === '23505') return new ServiceError('duplicate'); // unique
  if (error.code === '23514' || error.code === '22001') return new ServiceError('invalid'); // check / length
  if (error.code === 'P0001') {
    // Rules raised by our own functions; a few get their own explanation.
    if (error.message === 'already_member') return new ServiceError('already_member');
    if (error.message === 'already_invited') return new ServiceError('already_invited');
    if (error.message === 'invitation_not_found') return new ServiceError('not_found');
    if (error.message === 'over_remaining') return new ServiceError('over_remaining');
    if (error.message === 'over_stock') return new ServiceError('over_stock');
    if (error.message === 'jarring_has_removals') return new ServiceError('has_removals');
    if (error.message === 'removal_not_found') return new ServiceError('not_found');
    return new ServiceError('invalid');
  }
  if (/fetch|network/i.test(error.message)) return new ServiceError('network');
  return new ServiceError('unknown');
}
