import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Spacing, TILE_SIZE, Type } from '@/constants/theme';
import { type TierList, UNRANKED } from '@/lib/types';

import { useDrag } from './drag-context';
import { ItemChip } from './item-chip';

/** Item pool under the tier table, holding items not yet placed in a tier. */
export function UnrankedTray({ list, onAddItems }: { list: TierList; onAddItems: () => void }) {
  const drag = useDrag();
  const insets = useSafeAreaInsets();
  const isHover = drag.hoverZone === UNRANKED;
  const ids = list.unrankedIds;

  return (
    <View
      ref={(view) => drag.registerZone(UNRANKED, view)}
      collapsable={false}
      style={[styles.tray, { paddingBottom: Math.max(insets.bottom, Spacing.sm) }, isHover && styles.trayHover]}
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Non classés · {ids.length}
        </Text>
        <Text
          style={styles.add}
          onPress={onAddItems}
          accessibilityRole="button"
          accessibilityLabel="Ajouter ou modifier des éléments"
          suppressHighlighting
        >
          ＋ Éléments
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
              ? 'Aucun élément pour l’instant. Touche « ＋ Éléments » pour en ajouter.'
              : isHover
                ? 'Dépose ici pour déclasser'
                : 'Tout est classé. Glisse des éléments ici pour les déclasser.'}
          </Text>
        ) : (
          ids.map((id) => {
            const item = list.items[id];
            return item ? <ItemChip key={id} item={item} containerLabel="non classé" /> : null;
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tray: {
    backgroundColor: Colors.background,
    borderTopWidth: 2,
    borderColor: Colors.grid,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.xs,
  },
  trayHover: { backgroundColor: Colors.surface, borderColor: Colors.dropHighlight },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  title: { ...Type.small, color: Colors.inkMuted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  add: { ...Type.label, color: Colors.primary, paddingVertical: Spacing.xs, paddingHorizontal: Spacing.sm },
  // Two rows of tiles visible; scroll for more.
  scroll: { maxHeight: TILE_SIZE * 2 + 6 },
  items: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, minHeight: TILE_SIZE },
  empty: { ...Type.small, color: Colors.inkMuted, paddingVertical: Spacing.md, paddingHorizontal: 2 },
});
