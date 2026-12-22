import { useApiaryStore } from './useApiaryStore';
import { getApiaries } from '../services/apiaryService';
import { ServiceError } from '../services/serviceError';
import type { Apiary } from '../types/Apiary';

const apiary: Apiary = {
  id: 'a1',
  name: 'Heide',
  address: '',
  notes: '',
  role: 'owner',
  createdAt: '2026-12-01T10:00:00Z',
};

jest.mock('../services/apiaryService', () => ({
  createApiary: jest.fn(() => Promise.resolve(apiary)),
  getApiaries: jest.fn(),
}));
jest.mock('../services/memberService', () => ({ leaveApiary: jest.fn() }));

// Bug found during Story_011: a list reload that finished while creating already contained the
// new apiary, and createApiary added it a second time (it showed twice in the apiary switcher).
describe('useApiaryStore.createApiary', () => {
  it('does not add an apiary that is already in the list', async () => {
    useApiaryStore.setState({ apiaries: [apiary] });
    await useApiaryStore.getState().createApiary({ name: 'Heide', address: '', notes: '' });
    expect(useApiaryStore.getState().apiaries).toHaveLength(1);
  });

  it('adds a new apiary in name order', async () => {
    useApiaryStore.setState({ apiaries: [{ ...apiary, id: 'z', name: 'Zuid' }] });
    await useApiaryStore.getState().createApiary({ name: 'Heide', address: '', notes: '' });
    expect(useApiaryStore.getState().apiaries.map((item) => item.name)).toEqual(['Heide', 'Zuid']);
  });
});

// Story_007: after leaving, the apiary is no longer in the member's list.
describe('useApiaryStore.leaveApiary', () => {
  it('removes the apiary from the list', async () => {
    useApiaryStore.setState({ apiaries: [apiary, { ...apiary, id: 'z', name: 'Zuid' }] });
    await useApiaryStore.getState().leaveApiary('a1');
    expect(useApiaryStore.getState().apiaries.map((item) => item.id)).toEqual(['z']);
  });
});

// Story_031: screens show "not found" only after a successful load, so a network error must not
// count as one.
describe('useApiaryStore.loadApiaries', () => {
  beforeEach(() => useApiaryStore.getState().reset());

  it('stays "not loaded" with an error when loading fails, and recovers on the next try', async () => {
    jest.mocked(getApiaries).mockRejectedValueOnce(new ServiceError('network')).mockResolvedValueOnce([apiary]);

    await useApiaryStore.getState().loadApiaries();
    expect(useApiaryStore.getState()).toMatchObject({ hasLoaded: false, isLoading: false, apiaries: [] });
    expect(useApiaryStore.getState().error).toContain('No connection');

    await useApiaryStore.getState().loadApiaries();
    expect(useApiaryStore.getState()).toMatchObject({ hasLoaded: true, error: undefined, apiaries: [apiary] });
  });

  it('keeps the loaded list when a later reload fails', async () => {
    jest.mocked(getApiaries).mockResolvedValueOnce([apiary]).mockRejectedValueOnce(new ServiceError('network'));
    await useApiaryStore.getState().loadApiaries();
    await useApiaryStore.getState().loadApiaries();
    expect(useApiaryStore.getState()).toMatchObject({ hasLoaded: true, apiaries: [apiary] });
  });
});
