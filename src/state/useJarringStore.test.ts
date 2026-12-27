import { useJarringStore } from './useJarringStore';
import { useJarSizeStore } from './useJarSizeStore';
import { addJarSize, getMyJarSizes } from '../services/jarSizeService';
import { createJarring, getHoneyInventory, getJarrableHarvests, removeJars } from '../services/jarringService';
import { ServiceError } from '../services/serviceError';

jest.mock('../services/jarringService', () => ({
  createJarring: jest.fn(() => Promise.resolve()),
  removeJars: jest.fn(() => Promise.resolve()),
  getHoneyInventory: jest.fn(),
  getJarrableHarvests: jest.fn(),
}));
jest.mock('../services/jarSizeService', () => ({
  addJarSize: jest.fn(() => Promise.resolve()),
  removeJarSize: jest.fn(() => Promise.resolve()),
  getMyJarSizes: jest.fn(),
}));

const jarring = { jarringDate: '2026-08-01', sources: [], lines: [] };
const removal = { jarringId: 'j1', grams: 500, count: 1, reason: 'sold' as const };

// Story_041: a lost connection right after saving must not look like a failed save.
describe('saved, but the reload fails', () => {
  beforeEach(() => {
    const offline = new ServiceError('network');
    jest.mocked(getHoneyInventory).mockRejectedValue(offline);
    jest.mocked(getJarrableHarvests).mockRejectedValue(offline);
    jest.mocked(getMyJarSizes).mockRejectedValue(offline);
    useJarringStore.setState({ inventory: [], harvests: [] });
  });

  it('jarring succeeds, the old stock is dropped and the harvests stay', async () => {
    await expect(useJarringStore.getState().createJarring(jarring)).resolves.toBeUndefined();
    expect(useJarringStore.getState().inventory).toBeUndefined();
    expect(useJarringStore.getState().harvests).toEqual([]);
  });

  it('removing jars succeeds and the old stock is dropped', async () => {
    await expect(useJarringStore.getState().removeJars(removal)).resolves.toBeUndefined();
    expect(useJarringStore.getState().inventory).toBeUndefined();
  });

  it('a new jar size shows in order', async () => {
    useJarSizeStore.setState({ sizes: [250, 500] });
    await useJarSizeStore.getState().addSize(330);
    expect(useJarSizeStore.getState().sizes).toEqual([250, 330, 500]);
  });
});

it('a failed save still reaches the screen and keeps the stock', async () => {
  useJarringStore.setState({ inventory: [] });
  jest.mocked(createJarring).mockRejectedValueOnce(new ServiceError('network'));
  jest.mocked(removeJars).mockRejectedValueOnce(new ServiceError('network'));
  jest.mocked(addJarSize).mockRejectedValueOnce(new ServiceError('network'));
  await expect(useJarringStore.getState().createJarring(jarring)).rejects.toThrow();
  await expect(useJarringStore.getState().removeJars(removal)).rejects.toThrow();
  await expect(useJarSizeStore.getState().addSize(330)).rejects.toThrow();
  expect(useJarringStore.getState().inventory).toEqual([]);
});
