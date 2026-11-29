/** Expected results of the on-device city search check (see app/diagnose.tsx). */
export type CitySearchProbe = {
  search(
    query: string,
  ): { name: string; countryCode: string; timeZone: string } | undefined;
  nearest(latitude: number, longitude: number): { name: string } | null;
};

export function checkCitySearch(probe: CitySearchProbe): boolean {
  const istanbul = probe.search('ISTANBUL');
  const brussels = probe.search('Brüksel');
  return (
    istanbul?.name === 'Istanbul' &&
    istanbul.timeZone === 'Europe/Istanbul' &&
    brussels?.countryCode === 'BE' &&
    probe.search('sanliurfa')?.name === 'Şanlıurfa' &&
    probe.nearest(51.11, 3.71)?.name === 'Evergem'
  );
}
