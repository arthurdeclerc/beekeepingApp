import { ServiceError } from '../services/serviceError';

export function messageForError(error: unknown): string {
  if (error instanceof ServiceError) {
    switch (error.reason) {
      case 'network':
        return 'No connection. Check your internet and try again.';
      case 'forbidden':
        return 'You do not have permission to do that.';
      case 'not_found':
        return 'This item no longer exists.';
      case 'invalid':
        return 'Some of the values are not allowed. Check the fields and try again.';
      case 'duplicate':
        return 'That name is already in use here. Choose another one.';
      case 'already_member':
        return 'This beekeeper is already a member of this apiary.';
      case 'already_invited':
        return 'This email already has a pending invitation for this apiary.';
      case 'over_remaining':
        return 'Some of this honey was just jarred by someone else. Check the kg left and try again.';
      case 'over_stock':
        return 'This jarring has fewer jars of that size left. Check the jars left and try again.';
      case 'has_removals':
        return 'Jars of this jarring were removed. Undo those removals first.';
      case 'unknown':
        break;
    }
  }
  return 'Something went wrong. Please try again.';
}
