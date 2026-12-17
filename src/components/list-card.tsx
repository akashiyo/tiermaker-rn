import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { itemCount, rankedCount } from '@/lib/tierlist';
import type { TierList } from '@/lib/types';

interface ListCardProps {
  list: TierList;
  onOpen: () => void;
  onDelete: () => void;
}

function formatUpdated(ms: number): string {
  const diff = Date.now() - ms;
  const minute = 60_000;
  if (diff < minute) return 'à l’instant';
  if (diff < 60 * minute) return `il y a ${Math.floor(diff / minute)} min`;
  if (diff < 24 * 60 * minute) return `il y a ${Math.floor(diff / (60 * minute))} h`;
  return new Date(ms).toLocaleDateString('fr-FR');
}

const PREVIEW_ROWS = 5;
const PREVIEW_TILES = 6;

/**
 * Grid card: a thumbnail that is a miniature of the tier table (colored
 * labels + one small block per ranked item), with the title underneath.
 */
export function ListCard({ list, onOpen, onDelete }: ListCardProps) {
  const total = itemCount(list);
  const ranked = rankedCount(list);
  const summary = `${total} élément${total > 1 ? 's' : ''} · ${ranked} classé${ranked > 1 ? 's' : ''}`;
  const rows = list.tiers.slice(0, PREVIEW_ROWS);

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${list.title}. ${summary}. Modifiée ${formatUpdated(list.updatedAt)}.`}
        accessibilityHint="Ouvre l’éditeur de tier list"
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.thumb} importantForAccessibility="no-hide-descendants">
          {rows.map((t) => (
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
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={2}>
            {list.title}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {summary}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatUpdated(list.updatedAt)}
          </Text>
        </View>
      </Pressable>
      <Pressable
        onPress={onDelete}
        accessibilityRole="button"
        accessibilityLabel={`Supprimer ${list.title}`}
        hitSlop={8}
        style={({ pressed }) => [styles.delete, pressed && { backgroundColor: Colors.danger }]}
      >
        <Text style={styles.deleteText} importantForAccessibility="no">
          ✕
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  main: { flex: 1 },
  pressed: { opacity: 0.75 },
  thumb: {
    aspectRatio: 4 / 3,
    backgroundColor: Colors.grid,
    padding: 1,
    gap: 1,
  },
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
  text: { padding: Spacing.sm, gap: 2 },
  title: { ...Type.label, fontSize: 15, color: Colors.ink },
  meta: { fontSize: 12, color: Colors.inkMuted },
  delete: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});
