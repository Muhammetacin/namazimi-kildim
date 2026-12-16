import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { CONFIRM_MS, TrackingSquare } from '../src/components/TrackingSquare';
import { prayerFeedback } from '../src/services/feedback';

jest.mock('../src/services/feedback', () => ({
  ...jest.requireActual('../src/services/feedback'),
  prayerFeedback: { confirm: jest.fn() },
}));

function opacity() {
  return StyleSheet.flatten(screen.getByTestId('tracking-fill').props.style)
    .opacity;
}

function Harness({ recorded }: { recorded: boolean }) {
  return (
    <TrackingSquare label="Sabah" recorded={recorded} onPress={() => {}} />
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

test('marking gives a haptic tap and animates within 400 ms (NK-086)', async () => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  const view = render(<Harness recorded={false} />);
  await act(async () => {});
  fireEvent.press(screen.getByRole('checkbox'));
  expect(prayerFeedback.confirm).toHaveBeenCalledTimes(1);
  view.rerender(<Harness recorded />);
  expect(opacity()).toBe(0);
  expect(CONFIRM_MS).toBeLessThanOrEqual(400);
  await act(async () => {
    jest.advanceTimersByTime(CONFIRM_MS + 50);
  });
  expect(opacity()).toBe(1);
});

test('with reduce motion the circle is filled at once', async () => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
  const view = render(<Harness recorded={false} />);
  await act(async () => {});
  view.rerender(<Harness recorded />);
  await act(async () => {});
  expect(opacity()).toBe(1);
});
