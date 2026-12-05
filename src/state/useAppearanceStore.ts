import { create } from 'zustand';
import { getStoredAppearance, storeAppearance } from '../services/appearanceStorage';
import type { AppearancePreference } from '../types/Appearance';

interface AppearanceState {
  // Story_024: the choice in Settings; `system` until the stored choice is loaded.
  preference: AppearancePreference;
  hasLoaded: boolean;
  load: () => Promise<void>;
  setPreference: (preference: AppearancePreference) => Promise<void>;
}

export const useAppearanceStore = create<AppearanceState>((set) => ({
  preference: 'system',
  hasLoaded: false,
  load: async () => set({ preference: await getStoredAppearance(), hasLoaded: true }),
  // The app switches at once; a failure to store it goes to the caller (Settings shows it).
  setPreference: async (preference) => {
    set({ preference });
    await storeAppearance(preference);
  },
}));
