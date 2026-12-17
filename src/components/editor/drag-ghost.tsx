import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { containerLabel } from '@/lib/tierlist';
import type { TierList } from '@/lib/types';

import { useDrag } from './drag-context';
import { ChipFace } from './item-chip';

/** The floating copy of the dragged chip. Position is driven on the UI thread. */
export function DragGhost({ list }: { list: TierList }) {
  const { draggingId, hoverZone, shared } = useDrag();
  const { ghostX, ghostY } = shared;

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: ghostX.get() }, { translateY: ghostY.get() }, { scale: 1.06 }, { rotate: '-3deg' }],
  }));

  const item = draggingId ? list.items[draggingId] : undefined;
  if (!item) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.ghost, style]} importantForAccessibility="no-hide-descendants">
      <ChipFace label={item.label} image={item.image} lifted />
      <View style={[styles.badge, !hoverZone && styles.badgeIdle]}>
        {hoverZone ? <Icon name="arrowForward" size={14} color={Colors.onPrimary} /> : null}
        <Text style={styles.badgeText}>{hoverZone ? containerLabel(list, hoverZone) : 'Relâche pour annuler'}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ghost: { position: 'absolute', left: 0, top: 0, zIndex: 100, alignItems: 'flex-start', gap: 4 },
  badge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  badgeIdle: { backgroundColor: Colors.inkMuted },
  badgeText: { ...Type.small, color: Colors.onPrimary, fontWeight: '800' },
});
