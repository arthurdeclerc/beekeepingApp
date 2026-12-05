import { Image, useWindowDimensions } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { getLogoSize } from './Logo.styles';
import { useActiveScheme } from '../theme/scheme';

const logo: ImageSourcePropType = require('../../assets/logo.png');
// Story_024: the same logo with light lettering, readable on the dark background.
const logoDark: ImageSourcePropType = require('../../assets/logo-dark.png');

export function Logo() {
  const { width, height } = useWindowDimensions();
  const scheme = useActiveScheme();
  return (
    <Image
      source={scheme === 'dark' ? logoDark : logo}
      style={getLogoSize(width, height)}
      resizeMode="contain"
      accessibilityLabel="HiveMind Apiary Manager"
    />
  );
}
