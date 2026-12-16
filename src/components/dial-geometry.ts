import type { TimeEvent } from '../domain/prayer-times';

/** Geometry of the Final Design v1.3 dial (viewBox 340 × 310). */
export const DIAL = {
  width: 340,
  height: 310,
  cx: 170,
  cy: 153,
  ring: 110,
  innerRing: 98,
  labelRadius: 136,
  tickOuter: 93,
  tickMajor: 85,
  tickMinor: 90,
  labelFontSize: 10,
} as const;

export const MINUTES_PER_DAY = 1440;

export type Point = { x: number; y: number };

/** Clockwise from the top: midnight at 12 o'clock, noon at 6 o'clock. */
export function pointAt(minute: number, radius: number): Point {
  const angle = (minute / MINUTES_PER_DAY) * 2 * Math.PI;
  return {
    x: DIAL.cx + radius * Math.sin(angle),
    y: DIAL.cy - radius * Math.cos(angle),
  };
}

/** Local clock minutes (with seconds) of an instant in an IANA time zone. */
export function localMinutes(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return get('hour') * 60 + get('minute') + get('second') / 60;
}

/** `end` unwrapped so that it lies on or after `start` (spans midnight). */
export function unwrap(start: number, end: number): number {
  let result = end;
  while (result < start) result += MINUTES_PER_DAY;
  return result;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** SVG path of the clockwise arc from `start` to `end` (minutes). */
export function arcPath(
  start: number,
  end: number,
  radius: number = DIAL.ring,
): string {
  const to = Math.min(unwrap(start, end), start + MINUTES_PER_DAY - 0.01);
  const a = pointAt(start, radius);
  const b = pointAt(to, radius);
  const large = to - start > MINUTES_PER_DAY / 2 ? 1 : 0;
  return `M${round(a.x)} ${round(a.y)} A${radius} ${radius} 0 ${large} 1 ${round(b.x)} ${round(b.y)}`;
}

export type Tick = { from: Point; to: Point; major: boolean };

/** 60 ticks, one every 24 minutes; every fifth (2 hours) is major. */
export function ticks(): Tick[] {
  return Array.from({ length: 60 }, (_, i) => {
    const major = i % 5 === 0;
    return {
      from: pointAt(i * 24, DIAL.tickOuter),
      to: pointAt(i * 24, major ? DIAL.tickMajor : DIAL.tickMinor),
      major,
    };
  });
}

export type LabelInput = { event: TimeEvent; minute: number; text: string };
export type PlacedLabel = LabelInput & {
  dot: Point;
  x: number;
  /** Text baseline. */
  y: number;
  box: { left: number; top: number; right: number; bottom: number };
};

const LABEL_HEIGHT = 12;
const LABEL_GAP = 2;
/** Conservative width estimate for the 10 px system font. */
export function labelWidth(text: string): number {
  return text.length * 6.2 + 2;
}

function boxAt(center: Point, width: number, grow = 1) {
  return {
    left: center.x - width / 2,
    right: center.x + width / 2,
    top: center.y - (LABEL_HEIGHT * grow) / 2,
    bottom: center.y + (LABEL_HEIGHT * grow) / 2,
  };
}

export function overlaps(
  a: PlacedLabel['box'],
  b: PlacedLabel['box'],
  gap = LABEL_GAP,
) {
  return (
    a.left < b.right + gap &&
    b.left < a.right + gap &&
    a.top < b.bottom + gap &&
    b.top < a.bottom + gap
  );
}

/**
 * Places the six labels around the ring at their times and pushes
 * neighbours apart along the circle until no two boxes overlap (Sabah and
 * Güneş are close in summer, Akşam and Yatsı in winter).
 */
export function placeLabels(
  inputs: readonly LabelInput[],
  /** How much larger than the design the text is drawn (12 px minimum on a small dial, NK-108). */
  grow = 1,
): PlacedLabel[] {
  const angles = inputs.map((l) => l.minute);
  const widths = inputs.map((l) => labelWidth(l.text) * grow);
  const order = inputs.map((_, i) => i).sort((a, b) => angles[a] - angles[b]);
  const centre = (i: number) => pointAt(angles[i], DIAL.labelRadius);

  for (let iteration = 0; iteration < 400; iteration++) {
    let moved = false;
    for (let k = 0; k < order.length; k++) {
      const i = order[k];
      const j = order[(k + 1) % order.length];
      if (i === j) continue;
      if (
        overlaps(
          boxAt(centre(i), widths[i], grow),
          boxAt(centre(j), widths[j], grow),
        )
      ) {
        // 2 minutes of arc per step: about 1.2 px at the label radius.
        angles[i] -= 2;
        angles[j] += 2;
        moved = true;
      }
    }
    if (!moved) break;
  }

  return inputs.map((label, i) => {
    const c = centre(i);
    return {
      ...label,
      dot: pointAt(label.minute, DIAL.ring),
      x: c.x,
      y: c.y + 4,
      box: boxAt(c, widths[i], grow),
    };
  });
}
