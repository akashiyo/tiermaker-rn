import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CoverEditor } from '@/components/cover-editor';
import { ItemImageEditor } from '@/components/item-image-editor';
import { TagEditor } from '@/components/tag-editor';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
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
  rankedCount,
  recolorTier,
  removeItem,
  removeTier,
  renameItem,
  renameList,
  renameTier,
  resetPlacements,
  setCover,
  setItemImage,
  setTags,
} from '@/lib/tierlist';
import { type ContainerId, type ItemId, type TierId, type TierList, UNRANKED } from '@/lib/types';
import { parseTags, validateItemLabel, validateTierLabel, validateTitle } from '@/lib/validation';

export type EditorSheetState =
  | { kind: 'menu' }
  | { kind: 'renameList' }
  | { kind: 'tags' }
  | { kind: 'cover' }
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
  /** Shows a short confirmation once a change is saved. */
  onNotify: (message: string) => void;
}

/**
 * The editor's single bottom sheet. Its content switches by `state.kind`
 * (one native Modal at a time is more reliable than stacking them).
 */
export function EditorSheet({ state, list, setState, update, onEditItems, onDeleteList, onNotify }: EditorSheetProps) {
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
        title: 'Abandonner vos modifications ?',
        message: 'Ce que vous avez saisi n’a pas été enregistré.',
        confirmText: 'Abandonner',
        cancelText: 'Continuer l’édition',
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
    title = 'Options de la liste';
    body = (
      <MenuBody
        list={list}
        onRename={() => setState({ kind: 'renameList' })}
        onEditTags={() => setState({ kind: 'tags' })}
        onEditCover={() => setState({ kind: 'cover' })}
        onAddTier={() => setState({ kind: 'addTier' })}
        onEditItems={() => {
          close();
          onEditItems();
        }}
        onReset={async () => {
          const ok = await confirmAsync({
            title: 'Remettre tous les éléments en non classés ?',
            message: 'Les rangs sont conservés ; chaque élément retourne dans la zone des non classés.',
            confirmText: 'Réinitialiser',
            destructive: true,
            icon: 'reset',
          });
          if (ok) {
            update(resetPlacements);
            close();
          }
        }}
        // Ask while the dialog is still open; the screen closes it once confirmed.
        onDelete={onDeleteList}
      />
    );
  } else if (state?.kind === 'tags') {
    title = 'Tags de la liste';
    body = (
      <TagsBody
        tags={list.tags}
        onChange={(tags) => update((l) => setTags(l, tags))}
        onDirtyChange={setDirty}
        onDone={(changed) => {
          close();
          if (changed) onNotify('Tags enregistrés');
        }}
      />
    );
  } else if (state?.kind === 'cover') {
    title = 'Couverture';
    body = (
      <>
        <CoverEditor
          list={list}
          // Saved right away; the live preview is the confirmation.
          onChange={(cover) => update((l) => setCover(l, cover))}
        />
        <Button label="Terminé" onPress={close} />
      </>
    );
  } else if (state?.kind === 'renameList') {
    title = 'Renommer la liste';
    body = (
      <PromptForm
        key="renameList"
        label="Titre"
        initialValue={list.title}
        maxLength={LIMITS.titleMax}
        validate={validateTitle}
        onDirtyChange={setDirty}
        onCancel={close}
        onSubmit={(v) => {
          update((l) => renameList(l, v));
          close();
          onNotify('Liste renommée');
        }}
      />
    );
  } else if (state?.kind === 'addTier') {
    title = 'Ajouter une ligne';
    const atMax = list.tiers.length >= LIMITS.maxTiers;
    body = atMax ? (
      <Text style={styles.note}>Tu as atteint le maximum de {LIMITS.maxTiers} rangs.</Text>
    ) : (
      <PromptForm
        key="addTier"
        label="Nom du rang"
        placeholder="ex. F, Bof, Top 3"
        initialValue=""
        maxLength={LIMITS.tierLabelMax}
        confirmLabel="Ajouter la ligne"
        validate={(v) => validateTierLabel(v, list.tiers.map((t) => t.label))}
        onDirtyChange={setDirty}
        onCancel={close}
        onSubmit={(v) => {
          update((l) => addTier(l, v));
          close();
          onNotify(`Ligne « ${v} » ajoutée`);
        }}
      />
    );
  } else if (state?.kind === 'tier' && tier) {
    title = 'Réglages de la ligne';
    body = (
      <>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Couleur de fond de l’étiquette</Text>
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
                  {selected ? <Icon name="check" size={20} color={Colors.tierInk} /> : null}
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.note}>Sélectionnée : {colorName(tier.color)}</Text>
        </View>
        <PromptForm
          key={`tier-${tier.id}`}
          label="Texte de l’étiquette"
          initialValue={tier.label}
          maxLength={LIMITS.tierLabelMax}
          confirmLabel="Enregistrer l’étiquette"
          autoFocus={false}
          validate={(v) =>
            validateTierLabel(
              v,
              list.tiers.map((t) => t.label),
              tier.label,
            )
          }
          onDirtyChange={setDirty}
          onSubmit={(v) => {
            update((l) => renameTier(l, tier.id, v));
            close();
            onNotify('Étiquette enregistrée');
          }}
        />
        <Button
          label="Supprimer la ligne"
          variant="danger"
          disabled={list.tiers.length <= LIMITS.minTiers}
          accessibilityHint={list.tiers.length <= LIMITS.minTiers ? 'Une liste doit avoir au moins un rang' : undefined}
          onPress={async () => {
            const n = tier.itemIds.length;
            const ok = await confirmAsync({
              title: `Supprimer le rang « ${tier.label} » ?`,
              message: n > 0 ? `${n > 1 ? 'Ses' : 'Son'} ${n} élément${n > 1 ? 's' : ''} ${n > 1 ? 'retourneront' : 'retournera'} dans les non classés.` : undefined,
              confirmText: 'Supprimer',
              destructive: true,
              icon: 'delete',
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
          <Text style={styles.sectionTitle}>Image</Text>
          <ItemImageEditor
            label={item.label}
            image={item.image}
            onChange={(image) => update((l) => setItemImage(l, item.id, image))}
          />
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Déplacer vers</Text>
          <View style={styles.targets}>
            {list.tiers.map((t) => (
              <TargetButton
                key={t.id}
                label={t.label}
                color={t.color}
                a11yLabel={`Rang ${t.label}`}
                current={current === t.id}
                onPress={() => moveTo(t.id)}
              />
            ))}
            <TargetButton
              label="Non classés"
              color={Colors.surfaceMuted}
              a11yLabel="Non classés"
              current={current === UNRANKED}
              onPress={() => moveTo(UNRANKED)}
              wide
            />
          </View>
        </View>
        <PromptForm
          key={`item-${item.id}`}
          label="Nom (affiché s’il n’y a pas d’image)"
          initialValue={item.label}
          maxLength={LIMITS.itemMax}
          confirmLabel="Enregistrer le nom"
          autoFocus={false}
          validate={(v) => validateItemLabel(v, itemLabels(list), item.label)}
          onDirtyChange={setDirty}
          onSubmit={(v) => {
            update((l) => renameItem(l, item.id, v));
            close();
            onNotify('Nom enregistré');
          }}
        />
        <Button
          label="Supprimer l’élément"
          variant="danger"
          onPress={async () => {
            const ok = await confirmAsync({
              title: `Supprimer « ${item.label} » ?`,
              message: 'Il sera retiré de la liste.',
              confirmText: 'Supprimer',
              destructive: true,
              icon: 'delete',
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
  onEditTags,
  onEditCover,
  onAddTier,
  onEditItems,
  onReset,
  onDelete,
}: {
  list: TierList;
  onRename: () => void;
  onEditTags: () => void;
  onEditCover: () => void;
  onAddTier: () => void;
  onEditItems: () => void;
  onReset: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.menu}>
      <Button label="Renommer la liste" icon="edit" variant="secondary" onPress={onRename} />
      <Button
        label={list.tags.length ? `Modifier les tags (${list.tags.length})` : 'Ajouter des tags'}
        icon="tag"
        variant="secondary"
        onPress={onEditTags}
      />
      <Button
        label={list.cover ? 'Changer la couverture' : 'Ajouter une couverture'}
        icon="image"
        variant="secondary"
        onPress={onEditCover}
      />
      <Button label="Ajouter ou modifier des éléments" icon="list" variant="secondary" onPress={onEditItems} />
      <Button
        label="Ajouter une ligne"
        icon="add"
        variant="secondary"
        onPress={onAddTier}
        disabled={list.tiers.length >= LIMITS.maxTiers}
      />
      <Button
        label="Tout remettre en non classés"
        icon="reset"
        variant="secondary"
        onPress={onReset}
        disabled={rankedCount(list) === 0}
      />
      <Button label="Supprimer la liste" icon="delete" variant="danger" onPress={onDelete} />
    </View>
  );
}

/** Tag editor inside the dialog: changes apply immediately; "Terminé" also adds any typed tag. */
function TagsBody({
  tags,
  onChange,
  onDirtyChange,
  onDone,
}: {
  tags: readonly string[];
  onChange: (tags: string[]) => void;
  onDirtyChange: (dirty: boolean) => void;
  onDone: (changed: boolean) => void;
}) {
  const [draft, setDraft] = useState('');
  const [initial] = useState(() => tags.join(' '));

  useEffect(() => {
    onDirtyChange(draft.trim() !== '');
  }, [draft, onDirtyChange]);

  const done = () => {
    const pending = parseTags(draft);
    const next = pending.length ? [...tags, ...pending] : [...tags];
    if (pending.length) onChange(next);
    onDirtyChange(false);
    onDone(next.join(' ') !== initial);
  };

  return (
    <>
      <TagEditor tags={tags} onChange={onChange} draft={draft} onDraftChange={setDraft} />
      <Button label="Terminé" onPress={done} />
    </>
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
      accessibilityLabel={current ? `${a11yLabel}, actuel` : `Déplacer vers ${a11yLabel}`}
      accessibilityState={{ disabled: current, selected: current }}
      style={({ pressed }) => [
        styles.target,
        wide && styles.targetWide,
        { backgroundColor: color },
        current && styles.targetCurrent,
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={[styles.targetText, wide && styles.targetTextOnDark]} numberOfLines={1}>
        {label}
      </Text>
      {current ? <Text style={[styles.targetHere, wide && styles.targetTextOnDark]}>actuel</Text> : null}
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
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSelected: { borderColor: Colors.ink, borderWidth: 3 },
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
  targetCurrent: { borderColor: Colors.ink, borderStyle: 'dashed', opacity: 0.85 },
  targetText: { ...Type.heading, color: Colors.tierInk },
  targetTextOnDark: { color: Colors.ink },
  targetHere: { fontSize: 10, fontWeight: '700', color: Colors.tierInk },
});
