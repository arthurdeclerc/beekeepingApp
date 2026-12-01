import { create } from 'zustand';
import { getPendingInvitations, inviteBeekeeper } from '../services/invitationService';
import { messageForError } from '../utils/errorMessages';
import type { InvitableRole, Invitation } from '../types/Invitation';

interface InvitationState {
  // Pending invitations per apiary id; a missing key means not loaded yet.
  pendingByApiary: Record<string, Invitation[]>;
  error: string | undefined;
  loadPending: (apiaryId: string) => Promise<void>;
  invite: (apiaryId: string, email: string, role: InvitableRole) => Promise<void>;
  reset: () => void;
}

export const useInvitationStore = create<InvitationState>((set, get) => ({
  pendingByApiary: {},
  error: undefined,
  // Story_003: load an apiary's pending invitations (owner only; others get none).
  loadPending: async (apiaryId) => {
    set({ error: undefined });
    try {
      const pending = await getPendingInvitations(apiaryId);
      set((state) => ({ pendingByApiary: { ...state.pendingByApiary, [apiaryId]: pending } }));
    } catch (error) {
      set({ error: messageForError(error) });
    }
  },
  // Story_003: invite, then reload so the new invitation shows in the pending list.
  invite: async (apiaryId, email, role) => {
    await inviteBeekeeper(apiaryId, email, role);
    await get().loadPending(apiaryId);
  },
  reset: () => set({ pendingByApiary: {}, error: undefined }),
}));
