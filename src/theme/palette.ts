export const palette = {
  background: '#F5EEE3',
  primary: '#086347',
  text: '#40362B',
  muted: '#786A56',
  inactive: '#E5DACA',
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
