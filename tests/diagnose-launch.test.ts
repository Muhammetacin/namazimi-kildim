import { Platform, Settings } from 'react-native';
import { diagnoseRequested } from '../src/services/diagnose-launch';

// The native SettingsManager does not exist in Jest.
jest.mock('react-native/Libraries/Settings/NativeSettingsManager', () => ({
  __esModule: true,
  default: {
    getConstants: () => ({ settings: {} }),
    setValues: jest.fn(),
    deleteValues: jest.fn(),
  },
}));

afterEach(() => jest.restoreAllMocks());

test('only the iOS launch argument opens the diagnostics screen', () => {
  const get = jest.spyOn(Settings, 'get');
  get.mockReturnValue('YES');
  expect(diagnoseRequested()).toBe(Platform.OS === 'ios');
  get.mockReturnValue(undefined);
  expect(diagnoseRequested()).toBe(false);
  get.mockImplementation(() => {
    throw new Error('unavailable');
  });
  expect(diagnoseRequested()).toBe(false);
});
