import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

export type Clock = () => Date;

const ClockContext = createContext<Clock>(() => new Date());

/** Injects the clock; tests pass a fixed or controllable one. */
export function ClockProvider({
  clock,
  children,
}: {
  clock?: Clock;
  children: ReactNode;
}) {
  return (
    <ClockContext.Provider value={clock ?? (() => new Date())}>
      {children}
    </ClockContext.Provider>
  );
}

export function useClock(): Clock {
  return useContext(ClockContext);
}

/** Milliseconds until the next whole minute (at least 1 ms). */
export function msUntilNextMinute(now: Date): number {
  return 60000 - (now.getTime() % 60000) || 60000;
}

/**
 * The current time, updated at every minute boundary and whenever the app
 * returns to the foreground (timers do not run in the background).
 */
export function useNow(): Date {
  const clock = useClock();
  const [now, setNow] = useState(clock);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const current = clock();
      setNow(current);
      timer = setTimeout(schedule, msUntilNextMinute(current));
    };
    schedule();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        clearTimeout(timer);
        schedule();
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [clock]);

  return now;
}
