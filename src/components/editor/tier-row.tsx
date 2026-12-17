import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { colorName } from '@/constants/tiers';
import type { Tier, TierList } from '@/lib/types';

import { useDrag } from './drag-context';
import { ItemChip } from './item-chip';

interface TierRowProps {
  tier: Tier;
  list: TierList;
  onEditTier: () => void;
}

export function TierRow({ tier, list, onEditTier }: TierRowProps) {
  const drag = useDrag();
  const isHover = drag.hoverZone === tier.id;
  const count = tier.itemIds.length;

  return (
    <View
      ref={(view) => drag.registerZone(tier.id, view)}
      collapsable={false}
      style={[styles.row, isHover && styles.rowHover]}
    >
      <Pressable
        onPress={onEditTier}
        accessibilityRole="button"
        accessibilityLabel={`Tier ${tier.label}, ${colorName(tier.color)}, ${count} item${count === 1 ? '' : 's'}`}
        accessibilityHint="Edit this tier’s name, color, or position"
        style={({ pressed }) => [styles.label, { backgroundColor: tier.color }, pressed && styles.labelPressed]}
      >
        <Text
          style={[styles.labelText, tier.label.length > 3 && styles.labelTextLong]}
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {tier.label}
        </Text>
        <Text style={styles.editHint} importantForAccessibility="no" accessibilityElementsHidden>
          ✎
        </Text>
      </Pressable>
      <View style={styles.items}>
        {count === 0 ? (
          <Text style={[styles.empty, isHover && styles.emptyHover]} importantForAccessibility="no">
            {isHover ? 'Drop here' : 'Empty'}
          </Text>
        ) : (
          tier.itemIds.map((id) => {
            const item = list.items[id];
            return item ? <ItemChip key={id} item={item} containerLabel={`in tier ${tier.label}`} /> : null;
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    minHeight: 76,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  rowHover: {
    borderColor: Colors.dropHighlight,
    backgroundColor: Colors.primarySoft,
  },
  label: {
    width: 76,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xs,
  },
  labelPressed: { opacity: 0.8 },
  labelText: { fontSize: 28, fontWeight: '900', color: Colors.tierInk, textAlign: 'center' },
  labelTextLong: { fontSize: 15 },
  editHint: { position: 'absolute', right: 5, bottom: 3, fontSize: 11, color: Colors.tierInk, opacity: 0.55 },
  items: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
  },
  empty: { ...Type.small, color: Colors.inkMuted, opacity: 0.6, paddingHorizontal: Spacing.xs },
  emptyHover: { color: Colors.primary, opacity: 1, fontWeight: '800' },
});
