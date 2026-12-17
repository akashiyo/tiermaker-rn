import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChipFace } from '@/components/editor/item-chip';
import { ItemImageEditor } from '@/components/item-image-editor';
import { SaveStatus } from '@/components/save-status';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { StateView } from '@/components/ui/state-view';
import { TextField } from '@/components/ui/text-field';
import { TextPromptSheet } from '@/components/ui/text-prompt-sheet';
import { LIMITS } from '@/constants/limits';
import { Colors, MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { confirmAsync } from '@/lib/confirm';
import { imagesSupported, pickManyItemImages } from '@/lib/item-images';
import { errorText } from '@/lib/storage';
import {
  addItems,
  containerLabel,
  itemCount,
  itemLabels,
  orderedItems,
  removeItem,
  renameItem,
  setItemImage,
} from '@/lib/tierlist';
import type { ItemId, NewItem, TierList } from '@/lib/types';
import { describeSkipped, makeUniqueLabel, parseItemInput, validateItemLabel } from '@/lib/validation';
import { useTierLists } from '@/state/tier-lists-context';

export default function EditItemsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status, getList, updateList } = useTierLists();
  const list = id ? getList(id) : undefined;

  const [draft, setDraft] = useState('');
  const [renaming, setRenaming] = useState<ItemId | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [imageFor, setImageFor] = useState<ItemId | null>(null);
  const [importing, setImporting] = useState(false);

  // Typed-but-not-added items count as unsaved edits.
  usePreventRemove(draft.trim() !== '', ({ repeat }) => {
    void confirmAsync({
      title: 'Discard items you haven’t added?',
      message: 'Tap “Add items” to keep them.',
      confirmText: 'Discard',
      cancelText: 'Keep editing',
      destructive: true,
    }).then((discard) => {
      if (discard) repeat();
    });
  });

  if (status === 'loading') return <StateView kind="loading" title="Loading…" />;
  if (!list) {
    return (
      <StateView
        kind="error"
        emoji="🔍"
        title="List not found"
        actions={<Button label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      />
    );
  }

  const update = (updater: (l: TierList) => TierList) => updateList(list.id, updater);
  const existing = itemLabels(list);
  const parsed = parseItemInput(draft, existing);
  const skipped = describeSkipped(parsed);
  const atLimit = itemCount(list) >= LIMITS.maxItems;
  const rows = orderedItems(list);
  const renamingItem = renaming ? list.items[renaming] : undefined;
  const imageItem = imageFor ? list.items[imageFor] : undefined;

  /** Pick several photos; each becomes a new Unranked item named after its file. */
  const addImages = async () => {
    setNotice(null);
    setImporting(true);
    try {
      const room = LIMITS.maxItems - itemCount(list);
      const imported = await pickManyItemImages(room, itemCount(list) + 1);
      if (imported.length === 0) return;
      const taken = [...existing];
      const entries: NewItem[] = imported.map(({ image, suggestedLabel }) => {
        const label = makeUniqueLabel(suggestedLabel, taken);
        taken.push(label);
        return { label, image };
      });
      update((l) => addItems(l, entries));
      setNotice(
        `Added ${entries.length} image${entries.length === 1 ? '' : 's'} to Unranked. Names come from the file names; tap ✎ to rename.`,
      );
    } catch (e) {
      setNotice(`Couldn’t add images. ${errorText(e)}`);
    } finally {
      setImporting(false);
    }
  };

  const add = () => {
    if (parsed.labels.length === 0) {
      setNotice(skipped ?? 'Type at least one new item, one per line.');
      return;
    }
    update((l) => addItems(l, parsed.labels));
    setNotice(
      `Added ${parsed.labels.length} item${parsed.labels.length === 1 ? '' : 's'} to Unranked.${
        skipped ? ` Skipped ${skipped.replace(/^Will skip /, '')}` : ''
      }`,
    );
    setDraft('');
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: `Items · ${list.title}` }} />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxl }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <SaveStatus />
            <TextField
              label="Add items — one per line"
              placeholder={'New item\nAnother item'}
              value={draft}
              onChangeText={(t) => {
                setDraft(t);
                setNotice(null);
              }}
              multiline
              style={styles.addInput}
              editable={!atLimit}
              hint={
                atLimit
                  ? `This list has reached the ${LIMITS.maxItems}-item limit.`
                  : parsed.labels.length > 0
                    ? `${parsed.labels.length} new item${parsed.labels.length === 1 ? '' : 's'}.${skipped ? ` ${skipped}` : ''}`
                    : skipped
              }
            />
            <Button label="Add items" icon="＋" onPress={add} disabled={atLimit || draft.trim() === ''} />
            {imagesSupported ? (
              <Button
                label={importing ? 'Adding images…' : 'Add images from photos'}
                icon="🖼"
                variant="secondary"
                onPress={() => void addImages()}
                disabled={atLimit || importing}
              />
            ) : null}
            {notice ? (
              <Text style={styles.notice} accessibilityLiveRegion="polite">
                {notice}
              </Text>
            ) : null}
            <Text style={styles.sectionTitle} accessibilityRole="header">
              {rows.length} item{rows.length === 1 ? '' : 's'}
            </Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No items yet. Add some above.</Text>}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item: { item, containerId } }) => {
          const where = containerLabel(list, containerId);
          return (
            <View style={styles.row}>
              <Pressable
                onPress={() => setImageFor(item.id)}
                accessibilityRole="button"
                accessibilityLabel={item.image ? `Change image for ${item.label}` : `Add image to ${item.label}`}
                disabled={!imagesSupported}
                style={({ pressed }) => pressed && { opacity: 0.7 }}
              >
                <ChipFace label={item.label} image={item.image} size={48} />
              </Pressable>
              <View style={styles.rowText}>
                <Text style={styles.itemLabel} numberOfLines={2}>
                  {item.label}
                </Text>
                <Text style={styles.itemWhere}>{where}</Text>
              </View>
              <Pressable
                onPress={() => setRenaming(item.id)}
                accessibilityRole="button"
                accessibilityLabel={`Rename ${item.label}`}
                hitSlop={6}
                style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: Colors.primarySoft }]}
              >
                <Text style={styles.iconText}>✎</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  const ok = await confirmAsync({
                    title: `Delete “${item.label}”?`,
                    message: 'This removes it from the list.',
                    confirmText: 'Delete',
                    destructive: true,
                  });
                  if (ok) update((l) => removeItem(l, item.id));
                }}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.label}`}
                hitSlop={6}
                style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: Colors.dangerSoft }]}
              >
                <Text style={[styles.iconText, { color: Colors.danger }]}>✕</Text>
              </Pressable>
            </View>
          );
        }}
      />
      <Sheet visible={!!imageItem} title={imageItem ? `Image · ${imageItem.label}` : ''} onRequestClose={() => setImageFor(null)}>
        {imageItem ? (
          <ItemImageEditor
            label={imageItem.label}
            image={imageItem.image}
            onChange={(image) => update((l) => setItemImage(l, imageItem.id, image))}
          />
        ) : null}
      </Sheet>
      <TextPromptSheet
        visible={!!renamingItem}
        title="Rename item"
        label="Item name"
        initialValue={renamingItem?.label ?? ''}
        maxLength={LIMITS.itemMax}
        validate={(v) => validateItemLabel(v, existing, renamingItem?.label)}
        onSubmit={(v) => {
          if (renaming) update((l) => renameItem(l, renaming, v));
          setRenaming(null);
        }}
        onClose={() => setRenaming(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: {
    padding: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { gap: Spacing.md, marginBottom: Spacing.md },
  addInput: { minHeight: 96 },
  notice: { ...Type.small, color: Colors.success, fontWeight: '700' },
  sectionTitle: { ...Type.heading, color: Colors.ink, marginTop: Spacing.sm },
  empty: { ...Type.body, color: Colors.inkMuted, textAlign: 'center', padding: Spacing.xl },
  separator: { height: Spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  rowText: { flex: 1, gap: 2 },
  itemLabel: { ...Type.body, fontWeight: '700', color: Colors.ink },
  itemWhere: { ...Type.small, color: Colors.inkMuted },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 18, fontWeight: '800', color: Colors.primary },
});
