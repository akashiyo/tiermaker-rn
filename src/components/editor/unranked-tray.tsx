import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { type TierList, UNRANKED } from '@/lib/types';

import { useDrag } from './drag-context';
import { ItemChip } from './item-chip';

/** Fixed bottom tray holding items not yet placed in a tier. */
export function UnrankedTray({ list, onAddItems }: { list: TierList; onAddItems: () => void }) {
  const drag = useDrag();
  const insets = useSafeAreaInsets();
  const isHover = drag.hoverZone === UNRANKED;
  const ids = list.unrankedIds;

  return (
    <View
      ref={(view) => drag.registerZone(UNRANKED, view)}
      collapsable={false}
      style={[styles.tray, { paddingBottom: Math.max(insets.bottom, Spacing.md) }, isHover && styles.trayHover]}
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Unranked <Text style={styles.count}>· {ids.length}</Text>
        </Text>
        <Text
          style={styles.add}
          onPress={onAddItems}
          accessibilityRole="button"
          accessibilityLabel="Add or edit items"
          suppressHighlighting
        >
          ＋ Items
        </Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.items}
        scrollEnabled={drag.scroll.enabled}
        nestedScrollEnabled
      >
        {ids.length === 0 ? (
          <Text style={styles.empty}>
            {Object.keys(list.items).length === 0
              ? 'No items yet. Tap “＋ Items” to add some.'
              : isHover
                ? 'Drop here to unrank'
                : '🎉 Everything is ranked! Drag items here to unrank them.'}
          </Text>
        ) : (
          ids.map((id) => {
            const item = list.items[id];
            return item ? <ItemChip key={id} item={item} containerLabel="unranked" /> : null;
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tray: {
    backgroundColor: Colors.surfaceMuted,
    borderTopWidth: 2,
    borderColor: Colors.border,
    borderTopLeftRadius: Radius.lg + 4,
    borderTopRightRadius: Radius.lg + 4,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  trayHover: { borderColor: Colors.dropHighlight, backgroundColor: Colors.primarySoft },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...Type.heading, color: Colors.ink },
  count: { color: Colors.inkMuted, fontWeight: '600' },
  add: { ...Type.label, color: Colors.primary, paddingVertical: Spacing.xs, paddingHorizontal: Spacing.sm },
  scroll: { maxHeight: 168 },
  items: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingBottom: Spacing.xs, minHeight: 48 },
  empty: { ...Type.small, color: Colors.inkMuted, paddingVertical: Spacing.sm },
});
