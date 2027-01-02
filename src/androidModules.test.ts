import { existsSync } from 'fs';
import { join } from 'path';

// Story_029: nothing imports expo-file-system, but on Android expo-asset needs it to unpack the fonts,
// and the icons are fonts too. Only modules at this level end up in the .apk, so npm must not nest it.
it('keeps expo-file-system where the Android build finds it', () => {
  expect(existsSync(join(__dirname, '../node_modules/expo-file-system/expo-module.config.json'))).toBe(true);
});
