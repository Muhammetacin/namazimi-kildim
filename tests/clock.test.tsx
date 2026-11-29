import { act, render, screen } from '@testing-library/react-native';
import { AppState, Text } from 'react-native';
import {
  ClockProvider,
  msUntilNextMinute,
  useNow,
} from '../src/services/clock';

function Show() {
  const now = useNow();
  return <Text>{now.toISOString()}</Text>;
}

test('time until the next whole minute', () => {
  expect(msUntilNextMinute(new Date('2026-11-28T12:00:59.250Z'))).toBe(750);
  expect(msUntilNextMinute(new Date('2026-11-28T12:00:00.000Z'))).toBe(60000);
});

test('updates at each minute boundary and on return to the foreground', () => {
  jest.useFakeTimers();
  let current = new Date('2026-11-28T12:00:30.000Z');
  const listeners: ((state: string) => void)[] = [];
  const spy = jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_type, listener) => {
      listeners.push(listener as (state: string) => void);
      return { remove: jest.fn() } as never;
    });
  try {
    render(
      <ClockProvider clock={() => current}>
        <Show />
      </ClockProvider>,
    );
    expect(screen.getByText('2026-11-28T12:00:30.000Z')).toBeTruthy();

    current = new Date('2026-11-28T12:01:00.000Z');
    act(() => jest.advanceTimersByTime(30_000));
    expect(screen.getByText('2026-11-28T12:01:00.000Z')).toBeTruthy();

    // Background for an hour: no timers ran, the foreground event refreshes.
    current = new Date('2026-11-28T13:05:10.000Z');
    act(() => listeners.forEach((l) => l('active')));
    expect(screen.getByText('2026-11-28T13:05:10.000Z')).toBeTruthy();
  } finally {
    spy.mockRestore();
    jest.useRealTimers();
  }
});
