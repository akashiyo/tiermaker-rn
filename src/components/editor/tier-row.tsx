import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, ROW_MIN_HEIGHT, TIER_LABEL_WIDTH } from '@/constants/theme';
import { colorName } from '@/constants/tiers';
import type { Tier, TierList } from '@/lib/types';

import { useDrag } from './drag-context';
import { ItemChip } from './item-chip';

interface TierRowProps {
  tier: Tier;
  list: TierList;
  isFirst: boolean;
  isLast: boolean;
  onEditTier: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

/**
 * One row of the tier table: colored label cell | item tiles | controls
 * column (settings, move up, move down). Rows are separated by black grid lines.
 */
export function TierRow({ tier, list, isFirst, isLast, onEditTier, onMoveUp, onMoveDown }: TierRowProps) {
  const drag = useDrag();
  const isHover = drag.hoverZone === tier.id;
  const count = tier.itemIds.length;

  return (
    <View
      ref={(view) => drag.registerZone(tier.id, view)}
      collapsable={false}
      style={[styles.row, isLast && styles.rowLast]}
    >
      <Pressable
        onPress={onEditTier}
        accessibilityRole="button"
        accessibilityLabel={`Rang ${tier.label}, ${colorName(tier.color)}, ${count} élément${count > 1 ? 's' : ''}`}
        accessibilityHint="Ouvre les réglages de la ligne"
        style={({ pressed }) => [styles.label, { backgroundColor: tier.color }, pressed && styles.pressed]}
      >
        <Text
          style={[styles.labelText, tier.label.length > 2 && styles.labelTextLong]}
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {tier.label}
        </Text>
      </Pressable>

      <View style={[styles.items, isHover && styles.itemsHover]}>
        {tier.itemIds.map((id) => {
          const item = list.items[id];
          return item ? <ItemChip key={id} item={item} containerLabel={`dans le rang ${tier.label}`} /> : null;
        })}
      </View>

      <View style={styles.controls}>
        <ControlButton icon="settings" label={`Réglages du rang ${tier.label}`} onPress={onEditTier} big />
        <ControlButton icon="chevronUp" label={`Monter le rang ${tier.label}`} onPress={onMoveUp} disabled={isFirst} />
        <ControlButton icon="chevronDown" label={`Descendre le rang ${tier.label}`} onPress={onMoveDown} disabled={isLast} />
      </View>
    </View>
  );
}

function ControlButton({
  icon,
  label,
  onPress,
  disabled,
  big,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  big?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={{ left: 6, right: 6 }}
      style={({ pressed }) => [styles.control, pressed && styles.controlPressed]}
    >
      <Icon
        name={icon}
        size={big ? 22 : 18}
        color={Colors.controlsInk}
        style={disabled ? styles.controlDisabled : undefined}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    minHeight: ROW_MIN_HEIGHT,
    borderTopWidth: 2,
    borderColor: Colors.grid,
    backgroundColor: Colors.rowBackground,
  },
  rowLast: { borderBottomWidth: 2 },
  label: {
    width: TIER_LABEL_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  pressed: { opacity: 0.8 },
  labelText: { fontSize: 24, fontWeight: '500', color: Colors.tierInk, textAlign: 'center' },
  labelTextLong: { fontSize: 15 },
  items: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    gap: 2,
    padding: 2,
  },
  itemsHover: { backgroundColor: Colors.dropTint },
  controls: {
    width: 40,
    backgroundColor: Colors.controls,
    justifyContent: 'center',
    paddingVertical: 2,
  },
  control: { flex: 1, minHeight: 26, alignItems: 'center', justifyContent: 'center' },
  controlPressed: { backgroundColor: '#2A2A2A' },
  controlDisabled: { opacity: 0.25 },
});
