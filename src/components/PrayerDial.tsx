import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import type { ActivePeriod } from '../domain/active-period';
import { kerahatWindows } from '../domain/kerahat';
import {
  TIME_EVENTS,
  type DayPrayerTimes,
  type TimeEvent,
} from '../domain/prayer-times';
import { makeStyles, useColors } from '../theme/theme';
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
  /** Fixed width (from FitBox); otherwise the full available width. */
  width?: number;
};

/** Active prayer arc: thicker and emerald, so it reads at a glance (NK-087). */
export const ARC_WIDTH = 8;

/** Kerahat arcs run just outside the ring, inside the labels. */
const KERAHAT_RADIUS = DIAL.ring + 9;

/** Width / height of the dial, for FitBox. */
export const DIAL_ASPECT = DIAL.width / DIAL.height;

const TICKS = ticks();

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
  const styles = useStyles();
  const c = useColors();
  const { day, period, now, timeZone } = props;
  const nowMinute = localMinutes(now, timeZone);
  const span = activeSpan(period, timeZone);
  const kerahat = kerahatWindows(day);
  const marker = pointAt(nowMinute, DIAL.ring);
  const [width, setWidth] = useState(0);
  const scale = width / DIAL.width;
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
    // Labels drawn at 12 px on a small dial need more room (NK-108).
    scale > 0 ? Math.max(1, MIN_FONT_SIZE / (DIAL.labelFontSize * scale)) : 1,
  );

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={props.accessibilityLabel}
      style={props.width ? { width: props.width } : styles.full}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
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
        {/* Kerahat times as red arcs just outside the ring, always shown
            (owner decision 2026-12-01, NK-078). */}
        {kerahat.map((window) => (
          <Path
            key={`kerahat-${window.kind}`}
            testID={`kerahat-${window.kind}`}
            d={arcPath(
              localMinutes(window.start, timeZone),
              localMinutes(window.end, timeZone),
              KERAHAT_RADIUS,
            )}
            stroke={c.kerahat}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
        ))}
        {span && (
          <>
            <Path
              d={arcPath(span.start, span.end)}
              stroke={c.dialArcTrack}
              strokeWidth={ARC_WIDTH}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d={arcPath(span.start, unwrap(span.start, nowMinute))}
              stroke={c.primary}
              strokeWidth={ARC_WIDTH}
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
        <Circle
          cx={marker.x}
          cy={marker.y}
          r={7}
          fill={c.background}
          stroke={c.primary}
          strokeWidth={3}
        />
      </Svg>
      {/*
        Text is drawn by React Native on top of the SVG: SVG text does not
        shape Arabic on Android. The layer is LTR so the dial is never
        mirrored (it is a clock); the text itself keeps its own direction.
      */}
      {width > 0 && (
        <View pointerEvents="none" style={styles.layer}>
          {placed.map((label) => (
            <DialText
              key={`label-${label.event}`}
              x={label.x}
              y={label.y}
              size={DIAL.labelFontSize}
              scale={scale}
              color={c.muted}
            >
              {label.text}
            </DialText>
          ))}
          <DialText
            x={DIAL.cx}
            y={129}
            size={11}
            scale={scale}
            color={c.muted}
            box={DIAL.innerRing * 2 - 20}
          >
            {props.dateText}
          </DialText>
          <DialText
            x={DIAL.cx}
            y={175}
            size={props.compactTime ? 34 : 46}
            scale={scale}
            color={c.text}
          >
            {props.timeText}
          </DialText>
        </View>
      )}
    </View>
  );
}

/** Smallest text in the app (NK-108). */
export const MIN_FONT_SIZE = 12;

/** Text centred on (x, baseline y) in dial units, like SVG text-anchor middle. */
function DialText({
  x,
  y,
  size,
  scale,
  color,
  children,
  box = 200,
}: {
  box?: number;
  x: number;
  y: number;
  size: number;
  scale: number;
  color: string;
  children: string;
}) {
  // Never below the smallest readable size, also on a small dial (NK-108).
  const fontSize = Math.max(MIN_FONT_SIZE, size * scale);
  // With this line height the baseline sits about 0.925 em below the top.
  return (
    <Text
      numberOfLines={1}
      style={{
        position: 'absolute',
        left: (x - box / 2) * scale,
        top: y * scale - fontSize * 0.925,
        width: box * scale,
        fontSize,
        lineHeight: fontSize * 1.25,
        color,
        textAlign: 'center',
      }}
    >
      {children}
    </Text>
  );
}

const useStyles = makeStyles((c) => ({
  layer: { ...StyleSheet.absoluteFillObject, direction: 'ltr' },
  full: { width: '100%' },
}));
