import { Image } from 'expo-image';
import { useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors } from '@/constants/theme';
import { imageUri } from '@/lib/item-images';
import type { TierList } from '@/lib/types';

const PREVIEW_ROWS = 5;
const PREVIEW_TILES = 6;

interface ListCoverProps {
  /** Only the tiers (for the miniature) and the cover are needed. */
  list: Pick<TierList, 'tiers' | 'cover'>;
  style?: StyleProp<ViewStyle>;
}

/**
 * 4:3 preview of a list: its cover picture when it has one, otherwise (or if
 * the file can't be loaded) the default miniature of the tier table: colored
 * labels plus one small block per ranked item.
 */
export function ListCover({ list, style }: ListCoverProps) {
  const uri = list.cover ? imageUri(list.cover) : null;
  const [failedUri, setFailedUri] = useState<string | null>(null);

  if (uri !== null && failedUri !== uri) {
    return (
      <View style={[styles.frame, style]} importantForAccessibility="no-hide-descendants">
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          recyclingKey={uri}
          transition={0}
          accessible={false}
          onError={() => setFailedUri(uri)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.frame, styles.thumb, style]} importantForAccessibility="no-hide-descendants">
      {list.tiers.slice(0, PREVIEW_ROWS).map((t) => (
        <View key={t.id} style={styles.thumbRow}>
          <View style={[styles.thumbLabel, { backgroundColor: t.color }]}>
            <Text style={styles.thumbLabelText} numberOfLines={1}>
              {t.label.slice(0, 2)}
            </Text>
          </View>
          <View style={styles.thumbItems}>
            {t.itemIds.slice(0, PREVIEW_TILES).map((id) => (
              <View key={id} style={styles.thumbTile} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 4 / 3, backgroundColor: Colors.grid, overflow: 'hidden' },
  thumb: { padding: 1, gap: 1 },
  thumbRow: { flex: 1, flexDirection: 'row', gap: 1 },
  thumbLabel: { width: '22%', alignItems: 'center', justifyContent: 'center' },
  thumbLabelText: { fontSize: 10, fontWeight: '700', color: Colors.tierInk },
  thumbItems: {
    flex: 1,
    flexDirection: 'row',
    gap: 1,
    padding: 1,
    backgroundColor: Colors.rowBackground,
  },
  thumbTile: { aspectRatio: 1, height: '100%', backgroundColor: Colors.tile, opacity: 0.85 },
});
