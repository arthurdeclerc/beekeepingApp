import { create } from 'zustand';
import {
  acceptInvitation,
  cancelInvitation,
  declineInvitation,
  getMyInvitations,
  getOwnerInvitations,
  inviteBeekeeper,
} from '../services/invitationService';
import { useApiaryStore } from './useApiaryStore';
import { messageForError } from '../utils/errorMessages';
import type { InvitableRole, Invitation, MyInvitation } from '../types/Invitation';

interface InvitationState {
  // Open and declined invitations per apiary id (owner view); a missing key means not loaded yet.
  pendingByApiary: Record<string, Invitation[]>;
  // The signed-in user's own pending invitations (Story_004).
  myInvitations: MyInvitation[];
  error: string | undefined;
  loadPending: (apiaryId: string) => Promise<void>;
  invite: (apiaryId: string, email: string, role: InvitableRole) => Promise<void>;
  loadMine: () => Promise<void>;
  accept: (invitationId: string) => Promise<void>;
  decline: (invitationId: string) => Promise<void>;
  cancel: (apiaryId: string, invitationId: string) => Promise<void>;
  reset: () => void;
}

export const useInvitationStore = create<InvitationState>((set, get) => ({
  pendingByApiary: {},
  myInvitations: [],
  error: undefined,
  // Story_003: load an apiary's pending invitations (owner only; others get none).
  loadPending: async (apiaryId) => {
    set({ error: undefined });
    try {
      const pending = await getOwnerInvitations(apiaryId);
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
  // Story_004: load the signed-in user's invitations; a failure leaves the block empty.
  loadMine: async () => {
    try {
      set({ myInvitations: await getMyInvitations() });
    } catch {
      set({ myInvitations: [] });
    }
  },
  // Story_004: accept, then reload the apiary list (the new apiary appears) and the invitations.
  accept: async (invitationId) => {
    await acceptInvitation(invitationId);
    await Promise.all([useApiaryStore.getState().loadApiaries(), get().loadMine()]);
  },
  // Story_004: decline, then reload the invitations.
  decline: async (invitationId) => {
    await declineInvitation(invitationId);
    await get().loadMine();
  },
  // Story_006: the owner cancels an invitation, then the apiary's list reloads.
  cancel: async (apiaryId, invitationId) => {
    await cancelInvitation(invitationId);
    await get().loadPending(apiaryId);
  },
  reset: () => set({ pendingByApiary: {}, myInvitations: [], error: undefined }),
}));
