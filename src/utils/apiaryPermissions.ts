import type { Apiary, ApiaryRole } from '../types/Apiary';

export const ROLE_LABELS: Record<ApiaryRole, string> = {
  owner: 'Owner',
  administrator: 'Administrator',
  contributor: 'Contributor',
  read_only: 'Read-only',
};

// Mirrors the Row Level Security policies in the database; the database is the real gatekeeper.
export function canEditApiary(role: ApiaryRole): boolean {
  return role === 'owner' || role === 'administrator';
}

export function canDeleteApiary(role: ApiaryRole): boolean {
  return role === 'owner';
}

export function canAddHives(role: ApiaryRole): boolean {
  return role === 'owner' || role === 'administrator' || role === 'contributor';
}

// Story_008, BR-LOG-004: the same roles that edit hives may log actions; read-only may not.
export function canLogActions(role: ApiaryRole): boolean {
  return canAddHives(role);
}

// Story_012, BR-REMIND-002: contributor+ create reminders; read-only members only read them.
export function canManageReminders(role: ApiaryRole): boolean {
  return canAddHives(role);
}

// Story_016, BR-MOVE-001: a hive can move to every other apiary where the user is contributor+
// (and the user must be contributor+ where the hive is now: the caller checks that role).
export function moveTargets(apiaries: Apiary[], currentApiaryId: string): Apiary[] {
  return apiaries.filter((apiary) => apiary.id !== currentApiaryId && canAddHives(apiary.role));
}

// Story_003, BR-MEMBER-001: only the owner invites beekeepers.
export function canInvite(role: ApiaryRole): boolean {
  return role === 'owner';
}

// Story_007, BR-MEMBER-005: every member may leave, except the owner.
export function canLeave(role: ApiaryRole): boolean {
  return role !== 'owner';
}
