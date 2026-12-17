import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';

import { Icon } from './icon';

interface TagChipProps {
  /** Tag without "#"; pass `text` instead for a non-tag chip such as "Toutes". */
  tag?: string;
  text?: string;
  /** Shown after the label, e.g. how many lists use the tag. */
  count?: number;
  selected?: boolean;
  /** Makes the chip a button (filter, open editor). */
  onPress?: () => void;
  /** Adds a small remove button. */
  onRemove?: () => void;
  accessibilityLabel?: string;
  size?: 'md' | 'sm';
}

/** "#tag" pill used on the home filter bar, list cards, the editor and the tag editor. */
export function TagChip({ tag, text, count, selected, onPress, onRemove, accessibilityLabel, size = 'md' }: TagChipProps) {
  const label = text ?? `#${tag}`;
  const content = (
    <>
      <Text style={[styles.text, size === 'sm' && styles.textSmall, selected && styles.textSelected]} numberOfLines={1}>
        {label}
        {count !== undefined ? <Text style={[styles.count, selected && styles.textSelected]}> {count}</Text> : null}
      </Text>
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Retirer ${label}`}
          hitSlop={10}
          style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
        >
          <Icon name="close" size={12} color={Colors.primary} />
        </Pressable>
      ) : null}
    </>
  );

  const style = [styles.chip, size === 'sm' && styles.chipSmall, selected && styles.chipSelected];
  if (!onPress) {
    return (
      <View style={style} accessible={!onRemove} accessibilityLabel={accessibilityLabel ?? label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [...style, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 34,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: Colors.primarySoft,
  },
  chipSmall: { minHeight: 22, paddingHorizontal: Spacing.sm, borderWidth: 0 },
  chipSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pressed: { opacity: 0.75 },
  text: { ...Type.label, color: Colors.primary },
  textSmall: { fontSize: 12 },
  textSelected: { color: Colors.onPrimary },
  count: { fontWeight: '500', opacity: 0.75 },
  remove: {
    width: 18,
    height: 18,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -Spacing.xs,
  },
  removePressed: { backgroundColor: Colors.primarySoft },
});
