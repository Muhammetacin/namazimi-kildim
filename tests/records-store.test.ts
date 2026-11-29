import { createPrayerRecordRepository } from '../src/application/prayer-record-repository';
import { createPrayerTracking } from '../src/application/prayer-tracking';
import { localDate } from '../src/domain/local-date';
import { createMemoryStorage } from '../src/infrastructure/storage/memory-storage';
import { createRecordsStore } from '../src/services/records-store';

function setup(now = '2026-11-28T12:00:00Z') {
  const storage = createMemoryStorage();
  const repo = createPrayerRecordRepository(storage);
  const tracking = createPrayerTracking({
    records: repo,
    now: () => new Date(now),
    timeZone: () => 'Europe/Brussels',
  });
  return { repo, store: createRecordsStore(repo, () => tracking) };
}

const d = localDate('2026-11-28');

test('loads, marks and undoes, notifying subscribers', async () => {
  const { repo, store } = setup();
  const listener = jest.fn();
  store.subscribe(listener);
  expect(store.get(d).status).toBe('loading');
  await store.load(d);
  expect(store.get(d)).toEqual({ status: 'ready', prayers: new Set() });
  await store.mark(d, 'dhuhr');
  await store.mark(d, 'dhuhr');
  expect([...store.get(d).prayers]).toEqual(['dhuhr']);
  await expect(repo.range(d, d)).resolves.toHaveLength(1);
  await store.toggle(d, 'dhuhr');
  expect(store.get(d).prayers.size).toBe(0);
  await expect(repo.range(d, d)).resolves.toHaveLength(0);
  expect(listener).toHaveBeenCalled();
});

test('a rejected write (future date) reverts the optimistic update', async () => {
  const { store } = setup();
  const tomorrow = localDate('2026-11-29');
  await store.load(tomorrow);
  await expect(store.toggle(tomorrow, 'fajr')).rejects.toMatchObject({
    reason: 'futureDate',
  });
  expect(store.get(tomorrow).prayers.size).toBe(0);
});
