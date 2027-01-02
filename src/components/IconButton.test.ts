import { IconButton } from './IconButton';

jest.mock('./primitives/Icon', () => ({ Icon: jest.fn() }));
jest.mock('../theme/scheme', () => ({ useColors: () => ({}), themedStyles: jest.fn() }));

interface TapHandlers {
  onResponderGrant: (event: object) => void;
  onResponderMove: (event: object) => void;
  onResponderRelease: (event: object) => void;
}

// React Native's own tap logic, which has no type declarations.
const { default: Pressability } = jest.requireActual<{
  default: new (config: object) => { getEventHandlers: () => TapHandlers };
}>('react-native/Libraries/Pressability/Pressability');

/** Story_029: taps with a tiny move on a button that is measured a screen height (900) too high. */
function tapWrongMeasuredButton(inHeader: boolean): jest.Mock {
  const onPress = jest.fn();
  const { props } = IconButton({ icon: 'add', label: 'Test', onPress, inHeader });
  const handlers = new Pressability({
    onPress: props.onPress,
    pressRectOffset: props.pressRetentionOffset,
    android_disableSound: true,
  }).getEventHandlers();
  const measure = (done: (...box: number[]) => void) => done(0, 0, 48, 48, 300, 40 - 900);
  const at = (pageX: number) => ({
    persist: jest.fn(),
    currentTarget: { measure },
    nativeEvent: { pageX, pageY: 60, touches: [], changedTouches: [] },
  });
  handlers.onResponderGrant(at(320));
  handlers.onResponderMove(at(321));
  handlers.onResponderRelease(at(321));
  return onPress;
}

it('counts a tap in the header although the button is measured in the wrong place', () => {
  expect(tapWrongMeasuredButton(true)).toHaveBeenCalledTimes(1);
});

it('still cancels a tap elsewhere when the finger leaves the button', () => {
  expect(tapWrongMeasuredButton(false)).not.toHaveBeenCalled();
});
