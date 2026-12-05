import type { Apiary, ApiaryRole } from '../types/Apiary';
import type { InvitableRole } from '../types/Invitation';

export const ROLE_LABELS: Record<ApiaryRole, string> = {
  owner: 'Owner',
  administrator: 'Administrator',
  contributor: 'Contributor',
  read_only: 'Read-only',
};

/**
 * Story_028 (CR-005): what each role may do, shown under the role choice when inviting or changing a
 * member's role. Keep in line with the checks below and the RLS policies (analysis role table,
 * BR-LOG-003/004, BR-MEMBER-001, BR-STOCK-002): the owner trusts this text when giving access.
 */
export const ROLE_EXPLANATIONS: Record<InvitableRole, string> = {
  administrator:
    "Can do everything a contributor can, and also edit the apiary and change or delete anyone's log entries. Can't invite or manage members.",
  contributor:
    'Can add and edit hives, log actions, manage reminders, and harvest and jar honey. Can only change their own log entries.',
  read_only: "Can view the apiary, its hives, log and reminders, but can't change anything and doesn't see the honey stock.",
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
