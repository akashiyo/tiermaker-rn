import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, TILE_SIZE } from '@/constants/theme';
import { imageUri } from '@/lib/item-images';
import type { TierItem } from '@/lib/types';

import { useDrag } from './drag-context';

/** Long-press duration (ms) before a chip lifts for dragging. */
export const DRAG_DELAY_MS = 220;

interface ItemChipProps {
  item: TierItem;
  /** e.g. "Rang S" or "Non classé" — announced to screen readers. */
  containerLabel: string;
}

interface ChipFaceProps {
  label: string;
  /** Stored image file name; when set (and loadable) the tile shows the picture. */
  image?: string;
  lifted?: boolean;
  /** Edge length; defaults to TILE_SIZE. */
  size?: number;
}

/**
 * Square tile, shared by real items, the floating drag ghost, and previews.
 * With an image: the picture fills the square (center-cropped, "cover").
 * Without one, or if the file can't be loaded: the item's name.
 */
export function ChipFace({ label, image, lifted, size = TILE_SIZE }: ChipFaceProps) {
  const uri = image ? imageUri(image) : null;
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = uri !== null && failedUri !== uri;
  const small = size < TILE_SIZE;

  return (
    <View style={[styles.tile, { width: size, height: size }, showImage && styles.tileImage, lifted && styles.lifted]}>
      {showImage ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          recyclingKey={uri}
          transition={0}
          accessible={false}
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <Text
          style={[styles.text, small && styles.textSmall]}
          numberOfLines={small ? 3 : 4}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {label}
        </Text>
      )}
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
        accessibilityHint="Ouvre les options pour déplacer, renommer ou supprimer. Tu peux aussi faire un appui long et glisser."
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'activate') pressItem(itemId);
        }}
      >
        <ChipFace label={item.label} image={item.image} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  tile: {
    padding: 4,
    overflow: 'hidden',
    backgroundColor: Colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifted: {
    borderWidth: 2,
    borderColor: Colors.dropHighlight,
    shadowColor: '#000000',
    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  tileImage: { padding: 0, backgroundColor: Colors.surfaceMuted },
  textSmall: { fontSize: 10, lineHeight: 12 },
  text: { fontSize: 13, lineHeight: 16, fontWeight: '700', color: Colors.tileInk, textAlign: 'center' },
  placeholder: { opacity: 0.25 },
});
