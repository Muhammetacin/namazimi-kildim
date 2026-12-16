/** Light palette: Final Design v1.3 (paper and emerald). */
export const palette = {
  background: '#F5EEE3',
  primary: '#086347',
  text: '#40362B',
  muted: '#786A56',
  inactive: '#E5DACA',
  /** Ring of an empty tracking circle: 3 : 1 on paper and cards (NK-101). */
  emptyRing: '#8E7D62',
  border: '#DED2C0',
  selected: '#E2E9DA',
  progress: '#BFD1B5',
  stepBorder: '#B9AB96',
  stepLine: '#CDBEAA',
  white: '#FFFFFF',
  /** Water accent of the abdest guide (NK-080): 4.3:1 on paper. */
  water: '#0E7C86',
  /** Destructive action ("Tüm verileri sil", 2026-11-30). */
  danger: '#B3261E',
  /** Kerahat arcs on the dial (NK-078): ≥ 3:1 against paper and card. */
  kerahat: '#B3261E',
  /** Final Design v1.3 card tone (NK-034). */
  card: '#FBF7F0',
  activeRow: '#EEF4E8',
  activeRowBorder: '#D5E3CB',
  rowBorder: '#E5DACA',
  dialRing: '#CDBEAA',
  dialInnerRing: '#E5DACA',
  dialTick: '#A29580',
  dialDot: '#A29177',
  dialArcTrack: '#B8CBB4',
  /** Segmented control track (Hafta/Ay/Yıl). */
  segment: '#E8DFD2',
  /** Selected city card border (v1.3). */
  cityActiveBorder: '#86A76F',
  /** Toggle track when off; inputs and selects (v1.3). */
  toggleOff: '#D6C9B6',
  inputBorder: '#D8CBB8',
  /** Heatmap scale for 0–5 recorded prayers (Final Design v1.3). */
  heat0: '#E5DACA',
  heat1: '#D0DEC8',
  heat2: '#A7C6A3',
  heat3: '#78AC83',
  // NK-098: one step darker than v1.3 (#39875D), so white digits meet AA.
  heat4: '#36835A',
  heat5: '#086347',
} as const;

export type Palette = { readonly [K in keyof typeof palette]: string };

/**
 * Dark palette (NK-091, draft shown to the owner 2026-12-16): dark
 * green-black paper, lighter emerald so it reads on dark. `white` is the
 * text on emerald buttons, so it is dark ink here. Contrast checked in
 * `tests/palette.test.ts`.
 */
export const darkPalette: Palette = {
  background: '#111A16',
  primary: '#4CC28F',
  text: '#ECE4D6',
  muted: '#A99D8A',
  inactive: '#2A3530',
  emptyRing: '#7D8A82',
  border: '#2E3A34',
  selected: '#1F3329',
  progress: '#2F6249',
  stepBorder: '#5C6A62',
  stepLine: '#3A4740',
  water: '#4FC3CD',
  kerahat: '#F2726A',
  white: '#0B1410',
  danger: '#F08A80',
  card: '#18231E',
  activeRow: '#1C2E25',
  activeRowBorder: '#2F4A3B',
  rowBorder: '#26312C',
  dialRing: '#3A4740',
  dialInnerRing: '#26312C',
  dialTick: '#7D8A82',
  dialDot: '#8C9A91',
  dialArcTrack: '#2F4A3B',
  segment: '#1E2924',
  cityActiveBorder: '#4CC28F',
  toggleOff: '#3A4740',
  inputBorder: '#34413A',
  heat0: '#2A3530',
  heat1: '#24402F',
  heat2: '#285539',
  heat3: '#2F6B4F',
  heat4: '#4FAE7E',
  heat5: '#7FD6A8',
};
