import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Colors } from '@/constants/theme';
import { DEFAULT_TIERS } from '@/constants/tiers';

/**
 * Loading animation that "makes a tier list": tiles rise one by one from the
 * Unranked tray and land in the S–D rows, like a drag, then fade and loop.
 * With Reduce Motion on, it shows the finished table, still.
 */

const CYCLE_MS = 4800;
const BAR_MS = 1600;

const ROW_H = 30;
const GRID = 2;
const TILE = 24;
const LABEL_W = 40;
const TABLE_W = 236;
const TRAY_GAP = 16;
const TRAY_LABEL_H = 14;
const TRAY_LABEL_GAP = 6;
const BAR_W = 120;
const BAR_FILL = 48;

/** Vertical distance from the tray tiles to a tile resting in `row` (layout above, in px). */
function riseFrom(row: number): number {
  const tableH = GRID + 5 * ROW_H + 4 * GRID + GRID;
  const trayTileY = tableH + TRAY_GAP + TRAY_LABEL_H + TRAY_LABEL_GAP + 3;
  const rowTileY = GRID + row * (ROW_H + GRID) + 3;
  return trayTileY - rowTileY;
}

/** Order in which tiles land: [row, slot, delay in ms]. */
const DROPS: readonly [number, number, number][] = [
  [0, 0, 0],
  [1, 0, 450],
  [2, 0, 900],
  [0, 1, 1350],
  [4, 0, 1800],
  [3, 0, 2250],
  [1, 1, 2700],
];

export function TierLoading() {
  const reduceMotion = useReducedMotion();
  const cycle = useSharedValue(0);
  const bar = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    cycle.set(withRepeat(withTiming(1, { duration: CYCLE_MS, easing: Easing.linear }), -1, false));
    bar.set(withRepeat(withTiming(1, { duration: BAR_MS, easing: Easing.inOut(Easing.ease) }), -1, false));
    return () => {
      cancelAnimation(cycle);
      cancelAnimation(bar);
    };
  }, [reduceMotion, cycle, bar]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -BAR_FILL + bar.get() * (BAR_W + BAR_FILL) }],
  }));

  return (
    <View style={styles.wrap} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={styles.table}>
        {DEFAULT_TIERS.map((tier, row) => (
          // Upper rows draw on top: their tiles fly over the rows below.
          <View key={tier.label} style={[styles.row, { zIndex: DEFAULT_TIERS.length - row }]}>
            <View
              style={[
                styles.label,
                { backgroundColor: tier.color },
                row === 0 && styles.labelFirst,
                row === DEFAULT_TIERS.length - 1 && styles.labelLast,
              ]}
            >
              <Text style={styles.labelText}>{tier.label}</Text>
            </View>
            <View style={styles.items}>
              {DROPS.filter(([r]) => r === row).map(([, slot, delay]) => (
                <Tile key={slot} cycle={cycle} row={row} slot={slot} delay={delay} still={reduceMotion} />
              ))}
            </View>
          </View>
        ))}
      </View>
      <View style={styles.tray}>
        <Text style={styles.trayLabel}>NON CLASSÉS</Text>
        <View style={styles.trayStrip}>
          <View style={styles.trayTile} />
          <View style={styles.trayTile} />
          <View style={styles.trayTile} />
        </View>
      </View>
      {reduceMotion ? null : (
        <View style={styles.barTrack}>
          <Animated.View style={[styles.barFill, barStyle]} />
        </View>
      )}
    </View>
  );
}

function Tile({
  cycle,
  row,
  slot,
  delay,
  still,
}: {
  cycle: SharedValue<number>;
  row: number;
  slot: number;
  delay: number;
  still: boolean;
}) {
  const from = riseFrom(row);
  const offset = delay / CYCLE_MS;

  const style = useAnimatedStyle(() => {
    if (still) return { opacity: 1, transform: [] };
    // This tile's own position in the loop, 0..1.
    const t = (cycle.get() - offset + 1) % 1;
    if (t < 0.2) {
      // Flight: rises from the tray, tilted and lifted like a dragged tile.
      const k = 1 - Math.pow(1 - t / 0.2, 3);
      return {
        opacity: Math.min(1, t / 0.05),
        transform: [{ translateY: from * (1 - k) }, { rotate: `${-4 * (1 - k)}deg` }, { scale: 1.08 - 0.08 * k }],
      };
    }
    if (t < 0.82) return { opacity: 1, transform: [] };
    if (t < 0.94) return { opacity: 1 - (t - 0.82) / 0.12, transform: [] };
    return { opacity: 0, transform: [] };
  });

  return <Animated.View style={[styles.tile, { left: 3 + slot * (TILE + 3) }, style]} />;
}

const styles = StyleSheet.create({
  wrap: { width: TABLE_W, alignItems: 'stretch' },
  // Above the tray, which the tiles start from.
  table: { padding: GRID, gap: GRID, backgroundColor: Colors.grid, borderRadius: 6, zIndex: 1 },
  row: { flexDirection: 'row', height: ROW_H, gap: GRID },
  label: { width: LABEL_W, alignItems: 'center', justifyContent: 'center' },
  labelFirst: { borderTopLeftRadius: 4 },
  labelLast: { borderBottomLeftRadius: 4 },
  labelText: { fontSize: 14, fontWeight: '800', color: Colors.tierInk },
  items: { flex: 1, backgroundColor: Colors.rowBackground },
  tile: {
    position: 'absolute',
    top: 3,
    width: TILE,
    height: TILE,
    borderRadius: 3,
    backgroundColor: Colors.tile,
  },
  tray: { marginTop: TRAY_GAP, gap: TRAY_LABEL_GAP },
  trayLabel: {
    height: TRAY_LABEL_H,
    lineHeight: TRAY_LABEL_H,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: Colors.inkMuted,
  },
  trayStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: ROW_H,
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: 6,
  },
  trayTile: { width: TILE, height: TILE, borderRadius: 3, backgroundColor: Colors.tile, opacity: 0.35 },
  barTrack: {
    alignSelf: 'center',
    width: BAR_W,
    height: 3,
    marginTop: 28,
    borderRadius: 999,
    backgroundColor: Colors.primarySoft,
    overflow: 'hidden',
  },
  barFill: { width: BAR_FILL, height: '100%', borderRadius: 999, backgroundColor: Colors.primary },
});
