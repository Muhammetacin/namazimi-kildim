import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import type { ActivePeriod } from '../domain/active-period';
import {
  TIME_EVENTS,
  type DayPrayerTimes,
  type TimeEvent,
} from '../domain/prayer-times';
import { tokens } from '../theme/tokens';
import {
  arcPath,
  DIAL,
  localMinutes,
  placeLabels,
  pointAt,
  ticks,
  unwrap,
} from './dial-geometry';

type Props = {
  day: DayPrayerTimes;
  period: ActivePeriod;
  now: Date;
  timeZone: string;
  labels: Record<TimeEvent, string>;
  dateText: string;
  timeText: string;
  /** 12-hour times use a smaller font (v1.3). */
  compactTime: boolean;
  /** Text equivalent, e.g. "Öğle Namazı, vaktin bitmesine 1 sa 41 dk". */
  accessibilityLabel: string;
};

const TICKS = ticks();
const c = tokens.colors;

/** The span of the active period in local minutes, or null. */
export function activeSpan(period: ActivePeriod, timeZone: string) {
  const from = period.kind === 'prayer' ? period.start : period.since?.at;
  const to = period.kind === 'prayer' ? period.end : period.next?.at;
  if (!from || !to) return null;
  const start = localMinutes(from, timeZone);
  return { start, end: unwrap(start, localMinutes(to, timeZone)) };
}

/** 24-hour dial of Final Design v1.3, drawn with react-native-svg. */
export function PrayerDial(props: Props) {
  const { day, period, now, timeZone } = props;
  const nowMinute = localMinutes(now, timeZone);
  const span = activeSpan(period, timeZone);
  const placed = placeLabels(
    TIME_EVENTS.flatMap((event) => {
      const at = day[event];
      return at
        ? [
            {
              event,
              minute: localMinutes(at, timeZone),
              text: props.labels[event],
            },
          ]
        : [];
    }),
  );
  const marker = pointAt(nowMinute, DIAL.ring);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={props.accessibilityLabel}
    >
      <Svg
        viewBox={`0 0 ${DIAL.width} ${DIAL.height}`}
        width="100%"
        style={{ aspectRatio: DIAL.width / DIAL.height }}
      >
        <Circle
          cx={DIAL.cx}
          cy={DIAL.cy}
          r={DIAL.ring}
          fill="none"
          stroke={c.dialRing}
          strokeWidth={1.3}
        />
        <Circle
          cx={DIAL.cx}
          cy={DIAL.cy}
          r={DIAL.innerRing}
          fill="none"
          stroke={c.dialInnerRing}
        />
        {TICKS.map((tick, i) => (
          <Line
            key={i}
            x1={tick.from.x}
            y1={tick.from.y}
            x2={tick.to.x}
            y2={tick.to.y}
            stroke={c.dialTick}
            strokeWidth={tick.major ? 1.3 : 0.6}
          />
        ))}
        {span && (
          <>
            <Path
              d={arcPath(span.start, span.end)}
              stroke={c.dialArcTrack}
              strokeWidth={5}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d={arcPath(span.start, unwrap(span.start, nowMinute))}
              stroke={c.primary}
              strokeWidth={5}
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
        {placed.map((label) => (
          <Circle
            key={`dot-${label.event}`}
            cx={label.dot.x}
            cy={label.dot.y}
            r={3}
            fill={c.dialDot}
          />
        ))}
        {placed.map((label) => (
          <SvgText
            key={`label-${label.event}`}
            x={label.x}
            y={label.y}
            fontSize={DIAL.labelFontSize}
            textAnchor="middle"
            fill={c.muted}
          >
            {label.text}
          </SvgText>
        ))}
        <Circle
          cx={marker.x}
          cy={marker.y}
          r={5}
          fill={c.background}
          stroke={c.primary}
          strokeWidth={2}
        />
        <SvgText
          x={DIAL.cx}
          y={129}
          textAnchor="middle"
          fontSize={11}
          fill={c.muted}
        >
          {props.dateText}
        </SvgText>
        <SvgText
          x={DIAL.cx}
          y={175}
          textAnchor="middle"
          fontSize={props.compactTime ? 34 : 46}
          fill={c.text}
        >
          {props.timeText}
        </SvgText>
      </Svg>
    </View>
  );
}
