import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { tokens } from '../theme/tokens';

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
  return <View style={styles.spacer} />;
}

const styles = StyleSheet.create({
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
});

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
  const [height, setHeight] = useState<number | null>(null);
  const [itemHeight, setItemHeight] = useState<number | null>(null);
  const [moreHeight, setMoreHeight] = useState(0);
  const fits = (room: number) =>
    itemHeight ? Math.max(1, Math.floor((room + gap) / (itemHeight + gap))) : 1;
  let count = items.length;
  if (height !== null && itemHeight) {
    count = Math.min(items.length, fits(height));
    if (count < items.length && more)
      count = Math.min(count, fits(height - moreHeight - gap));
  } else if (height === null) count = Math.min(items.length, 3);
  const shown = items.slice(0, count);
  return (
    <View
      style={[styles.list, { gap }]}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      {shown.map((item, index) => (
        <View
          key={index}
          onLayout={
            index === 0
              ? (event) => setItemHeight(event.nativeEvent.layout.height)
              : undefined
          }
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
