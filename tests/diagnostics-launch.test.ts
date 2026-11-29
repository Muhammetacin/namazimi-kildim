import { Platform, Settings } from 'react-native';
import { diagnosticsRequested } from '../src/services/diagnostics-launch';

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
  expect(diagnosticsRequested()).toBe(Platform.OS === 'ios');
  get.mockReturnValue(undefined);
  expect(diagnosticsRequested()).toBe(false);
  get.mockImplementation(() => {
    throw new Error('unavailable');
  });
  expect(diagnosticsRequested()).toBe(false);
});
