import { useEffect, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

/**
 * Every screen fits the window without scrolling (owner decision
 * 2026-11-30). Below this height spacing tightens; scrolling remains only
 * as a fallback for very large text or tiny windows.
 */
export const COMPACT_HEIGHT = 800;

/** Spacing for the current window height. */
export function useFit() {
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_HEIGHT;
  return {
    compact,
    gap: compact ? tokens.spacing.sm : tokens.spacing.md,
    padding: compact ? tokens.spacing.sm : tokens.spacing.md,
  };
}

/** Width used until the first layout (tests, first frame). */
const FALLBACK_WIDTH = 300;

/**
 * Takes the height left on the screen and gives its child the largest width
 * that keeps `aspect` (width / height) inside it. With `minHeight` the box
 * never collapses below that height: then the page scrolls (fallback).
 */
export function FitBox({
  aspect,
  minHeight = 0,
  maxWidth = Number.POSITIVE_INFINITY,
  grow = 1,
  align = 'centre',
  children,
}: {
  aspect: number;
  minHeight?: number;
  maxWidth?: number;
  /** Share of the leftover height compared with other growing parts. */
  grow?: number;
  /** `top`: the child sits at the top of the box instead of the middle. */
  align?: 'centre' | 'top';
  children: (width: number) => ReactNode;
}) {
  const styles = useStyles();
  const [box, setBox] = useState<{ width: number; height: number } | null>(
    null,
  );
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBox((current) =>
      current && current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };
  const width = box
    ? Math.floor(Math.min(box.width, box.height * aspect, maxWidth))
    : Math.min(FALLBACK_WIDTH, maxWidth);
  return (
    <View
      style={[styles.box, { minHeight, flexGrow: grow }]}
      onLayout={onLayout}
    >
      {/* Absolute, so the child never makes the box taller than the room
          the layout gave it (native layout would otherwise grow the box). */}
      <View
        style={[styles.centre, align === 'top' && styles.top]}
        pointerEvents="box-none"
      >
        {width > 0 ? children(width) : null}
      </View>
    </View>
  );
}

/** Takes the height left on the screen (pushes what follows down). */
export function Spacer() {
  const styles = useStyles();
  return <View style={styles.spacer} />;
}

const useStyles = makeStyles((c) => ({
  box: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  centre: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { justifyContent: 'flex-start' },
  spacer: { flexGrow: 1 },
  list: { flexGrow: 1, flexShrink: 1, flexBasis: 0, overflow: 'hidden' },
}));

/**
 * Shows as many items as fit in the height left on the screen, never a
 * scrolling list. `more` is shown under the list when items were left out.
 */
export function FitList<T>({
  items,
  gap = tokens.spacing.sm,
  renderItem,
  more,
}: {
  items: readonly T[];
  gap?: number;
  renderItem: (item: T) => ReactNode;
  more?: ReactNode;
}) {
  const styles = useStyles();
  const [height, setHeight] = useState<number | null>(null);
  // Measured heights per shown item: titles can wrap to two lines.
  const [heights, setHeights] = useState<Record<number, number>>({});
  // New results: measure again (keep the typical height as a first guess).
  useEffect(() => {
    setHeights((current): Record<number, number> =>
      current[0] ? { 0: current[0] } : {},
    );
  }, [items]);
  // Room for the "more" line before it was measured (one or two lines).
  const [moreHeight, setMoreHeight] = useState(36);
  const typical = heights[0] ?? 64;
  const sizeOf = (index: number) => heights[index] ?? typical;
  let count = Math.min(items.length, 3);
  if (height !== null) {
    count = 0;
    let used = 0;
    for (let i = 0; i < items.length; i += 1) {
      const next = used + (i > 0 ? gap : 0) + sizeOf(i);
      const rest = i + 1 < items.length && more ? gap + moreHeight : 0;
      if (next + rest > height && i > 0) break;
      used = next;
      count = i + 1;
    }
  }
  const shown = items.slice(0, count);
  return (
    <View
      style={[styles.list, { gap }]}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      {shown.map((item, index) => (
        <View
          key={index}
          onLayout={(event) => {
            const measured = event.nativeEvent.layout.height;
            setHeights((current) =>
              current[index] === measured
                ? current
                : { ...current, [index]: measured },
            );
          }}
        >
          {renderItem(item)}
        </View>
      ))}
      {count < items.length && more ? (
        <View
          onLayout={(event) => setMoreHeight(event.nativeEvent.layout.height)}
        >
          {more}
        </View>
      ) : null}
    </View>
  );
}
