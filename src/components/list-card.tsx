import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Type } from '@/constants/theme';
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
  if (diff < minute) return 'just now';
  if (diff < 60 * minute) return `${Math.floor(diff / minute)} min ago`;
  if (diff < 24 * 60 * minute) return `${Math.floor(diff / (60 * minute))} h ago`;
  return new Date(ms).toLocaleDateString();
}

export function ListCard({ list, onOpen, onDelete }: ListCardProps) {
  const total = itemCount(list);
  const ranked = rankedCount(list);
  const progress = total === 0 ? 0 : ranked / total;
  const summary = `${total} item${total === 1 ? '' : 's'} · ${ranked} ranked`;

  return (
    <View style={[styles.card, Shadow]}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${list.title}. ${summary}. Updated ${formatUpdated(list.updatedAt)}.`}
        accessibilityHint="Opens the tier list editor"
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.tierStrip} importantForAccessibility="no-hide-descendants">
          {list.tiers.slice(0, 6).map((t) => (
            <View key={t.id} style={[styles.tierBadge, { backgroundColor: t.color }]}>
              <Text style={styles.tierBadgeText} numberOfLines={1}>
                {t.label.slice(0, 3)}
              </Text>
            </View>
          ))}
          {list.tiers.length > 6 ? <Text style={styles.more}>+{list.tiers.length - 6}</Text> : null}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {list.title}
        </Text>
        <Text style={styles.meta}>
          {summary} · {formatUpdated(list.updatedAt)}
        </Text>
        <View style={styles.progressTrack} importantForAccessibility="no">
          <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      </Pressable>
      <Pressable
        onPress={onDelete}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${list.title}`}
        hitSlop={8}
        style={({ pressed }) => [styles.delete, pressed && { backgroundColor: Colors.dangerSoft }]}
      >
        <Text style={styles.deleteText} importantForAccessibility="no">
          🗑
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  main: { flex: 1, padding: Spacing.lg, gap: Spacing.sm },
  pressed: { backgroundColor: Colors.surfaceMuted },
  tierStrip: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  tierBadge: {
    minWidth: 26,
    height: 22,
    borderRadius: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierBadgeText: { fontSize: 12, fontWeight: '900', color: Colors.tierInk },
  more: { ...Type.small, color: Colors.inkMuted },
  title: { ...Type.heading, fontSize: 19, color: Colors.ink },
  meta: { ...Type.small, color: Colors.inkMuted },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: Colors.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: Colors.primary },
  delete: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1.5,
    borderLeftColor: Colors.border,
  },
  deleteText: { fontSize: 20 },
});
