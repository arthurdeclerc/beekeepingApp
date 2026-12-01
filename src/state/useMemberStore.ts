import { create } from 'zustand';
import { changeMemberRole, getMembers, removeMember as removeMemberService } from '../services/memberService';
import { messageForError } from '../utils/errorMessages';
import type { InvitableRole } from '../types/Invitation';
import type { Member } from '../types/Member';

interface MemberState {
  // Members per apiary id; a missing key means not loaded yet.
  membersByApiary: Record<string, Member[]>;
  error: string | undefined;
  loadMembers: (apiaryId: string) => Promise<void>;
  changeRole: (apiaryId: string, userId: string, role: InvitableRole) => Promise<void>;
  removeMember: (apiaryId: string, userId: string) => Promise<void>;
  reset: () => void;
}

export const useMemberStore = create<MemberState>((set, get) => ({
  membersByApiary: {},
  error: undefined,
  // Story_005: load the members of an apiary (owner only).
  loadMembers: async (apiaryId) => {
    set({ error: undefined });
    try {
      const members = await getMembers(apiaryId);
      set((state) => ({ membersByApiary: { ...state.membersByApiary, [apiaryId]: members } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  // Story_005: change a role, then reload so the list shows what the server stored.
  changeRole: async (apiaryId, userId, role) => {
    await changeMemberRole(apiaryId, userId, role);
    await get().loadMembers(apiaryId);
  },
  // Story_006: remove a member, then reload the list.
  removeMember: async (apiaryId, userId) => {
    await removeMemberService(apiaryId, userId);
    await get().loadMembers(apiaryId);
  },
  reset: () => set({ membersByApiary: {}, error: undefined }),
}));
