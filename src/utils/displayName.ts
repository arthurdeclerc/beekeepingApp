/**
 * The name to show for a person (DEC-005, Story_002): their display name, or their email when
 * they have not set one yet (accounts created before sign-up existed have an empty name).
 */
export function nameOrEmail(displayName: string, email: string): string {
  const name = displayName.trim();
  return name === '' ? email : name;
}
