import { type ReactNode, useCallback, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { PromptForm } from '@/components/ui/prompt-form';
import { Sheet } from '@/components/ui/sheet';
import { LIMITS } from '@/constants/limits';
import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { colorName, TIER_PALETTE } from '@/constants/tiers';
import { confirmAsync } from '@/lib/confirm';
import {
  addTier,
  findContainer,
  itemLabels,
  moveItem,
  moveTier,
  rankedCount,
  recolorTier,
  removeItem,
  removeTier,
  renameItem,
  renameList,
  renameTier,
  resetPlacements,
} from '@/lib/tierlist';
import { type ContainerId, type ItemId, type TierId, type TierList, UNRANKED } from '@/lib/types';
import { validateItemLabel, validateTierLabel, validateTitle } from '@/lib/validation';

export type EditorSheetState =
  | { kind: 'menu' }
  | { kind: 'renameList' }
  | { kind: 'addTier' }
  | { kind: 'tier'; tierId: TierId }
  | { kind: 'item'; itemId: ItemId }
  | null;

interface EditorSheetProps {
  state: EditorSheetState;
  list: TierList;
  setState: (state: EditorSheetState) => void;
  update: (updater: (list: TierList) => TierList) => void;
  onEditItems: () => void;
  onDeleteList: () => void;
}

/**
 * The editor's single bottom sheet. Its content switches by `state.kind`
 * (one native Modal at a time is more reliable than stacking them).
 */
export function EditorSheet({ state, list, setState, update, onEditItems, onDeleteList }: EditorSheetProps) {
  const dirty = useRef(false);
  const setDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);

  const close = () => {
    dirty.current = false;
    setState(null);
  };

  const requestClose = async () => {
    if (dirty.current) {
      const discard = await confirmAsync({
        title: 'Discard your changes?',
        message: 'What you typed hasn’t been saved.',
        confirmText: 'Discard',
        cancelText: 'Keep editing',
        destructive: true,
      });
      if (!discard) return;
    }
    close();
  };

  const tier = state?.kind === 'tier' ? list.tiers.find((t) => t.id === state.tierId) : undefined;
  const item = state?.kind === 'item' ? list.items[state.itemId] : undefined;
  // If the tier/item vanished (e.g. deleted), there's nothing to show.
  const visible =
    state !== null && !(state.kind === 'tier' && !tier) && !(state.kind === 'item' && !item);

  let title = '';
  let body: ReactNode = null;

  if (state?.kind === 'menu') {
    title = 'List options';
    body = (
      <MenuBody
        list={list}
        onRename={() => setState({ kind: 'renameList' })}
        onAddTier={() => setState({ kind: 'addTier' })}
        onEditItems={() => {
          close();
          onEditItems();
        }}
        onReset={async () => {
          const ok = await confirmAsync({
            title: 'Move all items back to Unranked?',
            message: 'Your tiers stay; every item returns to the Unranked tray.',
            confirmText: 'Reset',
            destructive: true,
          });
          if (ok) {
            update(resetPlacements);
            close();
          }
        }}
        onDelete={() => {
          close();
          onDeleteList();
        }}
      />
    );
  } else if (state?.kind === 'renameList') {
    title = 'Rename list';
    body = (
      <PromptForm
        key="renameList"
        label="Title"
        initialValue={list.title}
        maxLength={LIMITS.titleMax}
        validate={validateTitle}
        onDirtyChange={setDirty}
        onCancel={close}
        onSubmit={(v) => {
          update((l) => renameList(l, v));
          close();
        }}
      />
    );
  } else if (state?.kind === 'addTier') {
    title = 'Add a tier';
    const atMax = list.tiers.length >= LIMITS.maxTiers;
    body = atMax ? (
      <Text style={styles.note}>You’ve reached the maximum of {LIMITS.maxTiers} tiers.</Text>
    ) : (
      <PromptForm
        key="addTier"
        label="Tier name"
        placeholder="e.g. F, Meh, Top 3"
        initialValue=""
        maxLength={LIMITS.tierLabelMax}
        confirmLabel="Add tier"
        validate={(v) => validateTierLabel(v, list.tiers.map((t) => t.label))}
        onDirtyChange={setDirty}
        onCancel={close}
        onSubmit={(v) => {
          update((l) => addTier(l, v));
          close();
        }}
      />
    );
  } else if (state?.kind === 'tier' && tier) {
    const index = list.tiers.findIndex((t) => t.id === tier.id);
    title = `Edit tier “${tier.label}”`;
    body = (
      <>
        <PromptForm
          key={`tier-${tier.id}`}
          label="Tier name"
          initialValue={tier.label}
          maxLength={LIMITS.tierLabelMax}
          confirmLabel="Save name"
          autoFocus={false}
          validate={(v) =>
            validateTierLabel(
              v,
              list.tiers.map((t) => t.label),
              tier.label,
            )
          }
          onDirtyChange={setDirty}
          onSubmit={(v) => update((l) => renameTier(l, tier.id, v))}
        />
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Color</Text>
          <View style={styles.swatches} accessibilityRole="radiogroup">
            {TIER_PALETTE.map((swatch) => {
              const selected = swatch.color.toLowerCase() === tier.color.toLowerCase();
              return (
                <Pressable
                  key={swatch.color}
                  onPress={() => update((l) => recolorTier(l, tier.id, swatch.color))}
                  accessibilityRole="radio"
                  accessibilityLabel={swatch.name}
                  accessibilityState={{ selected, checked: selected }}
                  style={[styles.swatch, { backgroundColor: swatch.color }, selected && styles.swatchSelected]}
                >
                  {selected ? <Text style={styles.swatchCheck}>✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.note}>Selected: {colorName(tier.color)}</Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Position</Text>
          <View style={styles.rowButtons}>
            <Button
              label="Move up"
              icon="↑"
              variant="secondary"
              size="sm"
              disabled={index <= 0}
              onPress={() => update((l) => moveTier(l, tier.id, -1))}
              style={styles.flex}
            />
            <Button
              label="Move down"
              icon="↓"
              variant="secondary"
              size="sm"
              disabled={index >= list.tiers.length - 1}
              onPress={() => update((l) => moveTier(l, tier.id, 1))}
              style={styles.flex}
            />
          </View>
        </View>
        <Button
          label="Delete tier"
          variant="danger"
          disabled={list.tiers.length <= LIMITS.minTiers}
          accessibilityHint={list.tiers.length <= LIMITS.minTiers ? 'A list needs at least one tier' : undefined}
          onPress={async () => {
            const n = tier.itemIds.length;
            const ok = await confirmAsync({
              title: `Delete tier “${tier.label}”?`,
              message: n > 0 ? `Its ${n} item${n === 1 ? '' : 's'} will move back to Unranked.` : undefined,
              confirmText: 'Delete',
              destructive: true,
            });
            if (ok) {
              update((l) => removeTier(l, tier.id));
              close();
            }
          }}
        />
      </>
    );
  } else if (state?.kind === 'item' && item) {
    const current = findContainer(list, item.id);
    title = item.label;
    const moveTo = (to: ContainerId) => {
      update((l) => moveItem(l, item.id, to));
      close();
    };
    body = (
      <>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Move to</Text>
          <View style={styles.targets}>
            {list.tiers.map((t) => (
              <TargetButton
                key={t.id}
                label={t.label}
                color={t.color}
                a11yLabel={`Tier ${t.label}`}
                current={current === t.id}
                onPress={() => moveTo(t.id)}
              />
            ))}
            <TargetButton
              label="Unranked"
              color={Colors.surfaceMuted}
              a11yLabel="Unranked"
              current={current === UNRANKED}
              onPress={() => moveTo(UNRANKED)}
              wide
            />
          </View>
        </View>
        <PromptForm
          key={`item-${item.id}`}
          label="Rename item"
          initialValue={item.label}
          maxLength={LIMITS.itemMax}
          confirmLabel="Save name"
          autoFocus={false}
          validate={(v) => validateItemLabel(v, itemLabels(list), item.label)}
          onDirtyChange={setDirty}
          onSubmit={(v) => update((l) => renameItem(l, item.id, v))}
        />
        <Button
          label="Delete item"
          variant="danger"
          onPress={async () => {
            const ok = await confirmAsync({
              title: `Delete “${item.label}”?`,
              message: 'This removes it from the list.',
              confirmText: 'Delete',
              destructive: true,
            });
            if (ok) {
              update((l) => removeItem(l, item.id));
              close();
            }
          }}
        />
      </>
    );
  }

  return (
    <Sheet visible={visible} title={title} onRequestClose={requestClose}>
      {body}
    </Sheet>
  );
}

function MenuBody({
  list,
  onRename,
  onAddTier,
  onEditItems,
  onReset,
  onDelete,
}: {
  list: TierList;
  onRename: () => void;
  onAddTier: () => void;
  onEditItems: () => void;
  onReset: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.menu}>
      <Button label="Rename list" icon="✎" variant="secondary" onPress={onRename} />
      <Button label="Add or edit items" icon="☰" variant="secondary" onPress={onEditItems} />
      <Button
        label="Add a tier"
        icon="＋"
        variant="secondary"
        onPress={onAddTier}
        disabled={list.tiers.length >= LIMITS.maxTiers}
      />
      <Button
        label="Reset all to Unranked"
        icon="↺"
        variant="secondary"
        onPress={onReset}
        disabled={rankedCount(list) === 0}
      />
      <Button label="Delete list" icon="🗑" variant="danger" onPress={onDelete} />
    </View>
  );
}

function TargetButton({
  label,
  color,
  a11yLabel,
  current,
  onPress,
  wide,
}: {
  label: string;
  color: string;
  a11yLabel: string;
  current: boolean;
  onPress: () => void;
  wide?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={current}
      accessibilityRole="button"
      accessibilityLabel={current ? `${a11yLabel}, current` : `Move to ${a11yLabel}`}
      accessibilityState={{ disabled: current, selected: current }}
      style={({ pressed }) => [
        styles.target,
        wide && styles.targetWide,
        { backgroundColor: color },
        current && styles.targetCurrent,
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={styles.targetText} numberOfLines={1}>
        {label}
      </Text>
      {current ? <Text style={styles.targetHere}>current</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: { gap: Spacing.md },
  section: { gap: Spacing.sm },
  sectionTitle: { ...Type.label, color: Colors.ink },
  note: { ...Type.small, color: Colors.inkMuted },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSelected: { borderColor: Colors.ink, borderWidth: 3 },
  swatchCheck: { fontSize: 18, fontWeight: '900', color: Colors.tierInk },
  rowButtons: { flexDirection: 'row', gap: Spacing.md },
  flex: { flex: 1 },
  targets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  target: {
    minWidth: 56,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  targetWide: { borderColor: Colors.border },
  targetCurrent: { borderColor: Colors.ink, borderStyle: 'dashed' },
  targetText: { ...Type.heading, color: Colors.tierInk },
  targetHere: { fontSize: 10, fontWeight: '700', color: Colors.tierInk },
});
