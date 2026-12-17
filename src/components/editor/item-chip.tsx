import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import type { TierItem } from '@/lib/types';

import { useDrag } from './drag-context';

/** Long-press duration (ms) before a chip lifts for dragging. */
export const DRAG_DELAY_MS = 220;

interface ItemChipProps {
  item: TierItem;
  /** e.g. "Tier S" or "Unranked" — announced to screen readers. */
  containerLabel: string;
}

/** Visual chip, shared by real chips and the floating drag ghost. */
export function ChipFace({ label, lifted }: { label: string; lifted?: boolean }) {
  return (
    <View style={[styles.chip, lifted && styles.lifted]}>
      <Text style={styles.text} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

/**
 * A draggable item. Long-press then move to drag; a quick tap opens the
 * item's options (move / rename / delete), which is also what screen reader
 * users get via the "activate" action, so dragging is never required.
 */
export function ItemChip({ item, containerLabel }: ItemChipProps) {
  const drag = useDrag();
  const { ghostX, ghostY, offsetX, offsetY, originX, originY, owner } = drag.shared;
  const { begin, move, end, pressItem } = drag;
  const itemId = item.id;
  const isDragging = drag.draggingId === itemId;

  const pan = usePanGesture({
    activateAfterLongPress: DRAG_DELAY_MS,
    onActivate: (e) => {
      'worklet';
      if (owner.get() !== '') return; // another chip is already being dragged
      owner.set(itemId);
      offsetX.set(e.x + originX.get());
      offsetY.set(e.y + originY.get());
      ghostX.set(e.absoluteX - offsetX.get());
      ghostY.set(e.absoluteY - offsetY.get());
      scheduleOnRN(begin, itemId, e.absoluteX, e.absoluteY);
    },
    onUpdate: (e) => {
      'worklet';
      if (owner.get() !== itemId) return;
      ghostX.set(e.absoluteX - offsetX.get());
      ghostY.set(e.absoluteY - offsetY.get());
      scheduleOnRN(move, e.absoluteX, e.absoluteY);
    },
    onFinalize: (e) => {
      'worklet';
      if (owner.get() !== itemId) return;
      owner.set('');
      scheduleOnRN(end, e.absoluteX, e.absoluteY, e.canceled);
    },
  });

  const tap = useTapGesture({
    onActivate: () => {
      'worklet';
      scheduleOnRN(pressItem, itemId);
    },
  });

  const gesture = useExclusiveGestures(pan, tap);

  // Safety net: if this chip unmounts mid-drag, release the drag lock so
  // other chips can still be dragged.
  useEffect(
    () => () => {
      if (owner.get() === itemId) {
        owner.set('');
        end(0, 0, true);
      }
    },
    [owner, itemId, end],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View
        ref={(view) => drag.registerChip(itemId, view)}
        collapsable={false}
        style={isDragging && styles.placeholder}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${item.label}, ${containerLabel}`}
        accessibilityHint="Opens options to move, rename, or delete. You can also long-press and drag."
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'activate') pressItem(itemId);
        }}
      >
        <ChipFace label={item.label} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    maxWidth: 220,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.chip,
    borderWidth: 1.5,
    borderColor: Colors.chipBorder,
    justifyContent: 'center',
  },
  lifted: {
    borderColor: Colors.primary,
    shadowColor: '#211B33',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  text: { ...Type.label, color: Colors.ink },
  placeholder: { opacity: 0.25 },
});
