import { Stack, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DragProvider, useDrag } from '@/components/editor/drag-context';
import { DragGhost } from '@/components/editor/drag-ghost';
import { EditorSheet, type EditorSheetState } from '@/components/editor/editor-sheet';
import { TierRow } from '@/components/editor/tier-row';
import { UnrankedTray } from '@/components/editor/unranked-tray';
import { SaveStatus } from '@/components/save-status';
import { Button } from '@/components/ui/button';
import { StateView } from '@/components/ui/state-view';
import { LIMITS } from '@/constants/limits';
import { Colors, MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { confirmAsync } from '@/lib/confirm';
import { moveItem, moveTier } from '@/lib/tierlist';
import type { TierList } from '@/lib/types';
import { useTierLists } from '@/state/tier-lists-context';

export default function EditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { status, getList, updateList, deleteList, saveState } = useTierLists();
  const [sheet, setSheet] = useState<EditorSheetState>(null);
  const [deleting, setDeleting] = useState(false);
  const list = id ? getList(id) : undefined;

  const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // Edits autosave instantly; only warn if the last save failed.
  const disablePrevention = usePreventRemove(saveState === 'error' && !deleting, ({ repeat }) => {
    void confirmAsync({
      title: 'Your latest changes aren’t saved',
      message:
        'Saving to this device failed. If you leave, the changes stay in memory and you can retry from the home screen, but they’ll be lost if the app is closed.',
      confirmText: 'Leave anyway',
      cancelText: 'Stay',
      destructive: true,
    }).then((leave) => {
      if (leave) repeat();
    });
  });

  if (status === 'loading' || deleting) {
    return <StateView kind="loading" title="Opening list…" />;
  }

  if (!list) {
    return (
      <>
        <Stack.Screen options={{ title: 'Not found' }} />
        <StateView
          kind="error"
          emoji="🔍"
          title="List not found"
          message={status === 'error' ? 'Your lists couldn’t be loaded.' : 'It may have been deleted.'}
          actions={<Button label="Back to my lists" onPress={goHome} />}
        />
      </>
    );
  }

  const update = (updater: (l: TierList) => TierList) => updateList(list.id, updater);

  const onDeleteList = async () => {
    const ok = await confirmAsync({
      title: `Delete “${list.title}”?`,
      message: 'This permanently removes the list from this device. It can’t be undone.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    setDeleting(true);
    disablePrevention();
    deleteList(list.id);
    goHome();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable
              onPress={() => setSheet({ kind: 'menu' })}
              accessibilityRole="button"
              accessibilityLabel="List options"
              hitSlop={10}
              style={({ pressed }) => [styles.headerButton, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.headerButtonText}>Options</Text>
            </Pressable>
          ),
        }}
      />
      <DragProvider
        list={list}
        onDrop={(itemId, to, index) => update((l) => moveItem(l, itemId, to, index))}
        onPressItem={(itemId) => setSheet({ kind: 'item', itemId })}
      >
        <EditorBody
          list={list}
          onEditTier={(tierId) => setSheet({ kind: 'tier', tierId })}
          onMoveTier={(tierId, direction) => update((l) => moveTier(l, tierId, direction))}
          onAddTier={() => setSheet({ kind: 'addTier' })}
          onEditItems={() => router.push({ pathname: '/list/[id]/items', params: { id: list.id } })}
        />
      </DragProvider>
      <EditorSheet
        state={sheet}
        list={list}
        setState={setSheet}
        update={update}
        onEditItems={() => router.push({ pathname: '/list/[id]/items', params: { id: list.id } })}
        onDeleteList={() => void onDeleteList()}
      />
    </>
  );
}

function EditorBody({
  list,
  onEditTier,
  onMoveTier,
  onAddTier,
  onEditItems,
}: {
  list: TierList;
  onEditTier: (tierId: string) => void;
  onMoveTier: (tierId: string, direction: -1 | 1) => void;
  onAddTier: () => void;
  onEditItems: () => void;
}) {
  const { attachRoot, onRootLayout, scroll } = useDrag();
  const { attach, attachViewport, enabled, onScroll, onContentSizeChange, onLayout } = scroll;

  return (
    <View ref={(v) => attachRoot(v)} onLayout={() => onRootLayout()} collapsable={false} style={styles.root}>
      <SaveStatus />
      <View
        ref={(v) => attachViewport(v)}
        collapsable={false}
        style={styles.viewport}
        onLayout={(e) => onLayout(e)}
      >
        <ScrollView
          ref={(v) => attach(v)}
          scrollEnabled={enabled}
          onScroll={(e) => onScroll(e)}
          scrollEventThrottle={16}
          onContentSizeChange={(w, h) => onContentSizeChange(w, h)}
          contentContainerStyle={styles.content}
        >
          <Text style={styles.title} accessibilityRole="header" numberOfLines={2}>
            {list.title}
          </Text>
          <Text style={styles.hint}>Long-press an item to drag it. Tap it to move, rename or delete.</Text>
          <View style={styles.table}>
            {list.tiers.map((tier, index) => (
              <TierRow
                key={tier.id}
                tier={tier}
                list={list}
                isFirst={index === 0}
                isLast={index === list.tiers.length - 1}
                onEditTier={() => onEditTier(tier.id)}
                onMoveUp={() => onMoveTier(tier.id, -1)}
                onMoveDown={() => onMoveTier(tier.id, 1)}
              />
            ))}
          </View>
          {list.tiers.length < LIMITS.maxTiers ? (
            <Pressable
              onPress={onAddTier}
              accessibilityRole="button"
              accessibilityLabel="Add a tier"
              style={({ pressed }) => [styles.addTier, pressed && { backgroundColor: Colors.surfaceMuted }]}
            >
              <Text style={styles.addTierText}>＋ Add a row</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>
      <UnrankedTray list={list} onAddItems={onEditItems} />
      <DragGhost list={list} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  viewport: { flex: 1 },
  content: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  title: { ...Type.title, color: Colors.ink, textAlign: 'center', paddingHorizontal: Spacing.lg },
  hint: { ...Type.small, color: Colors.inkMuted, textAlign: 'center', marginTop: 2, marginBottom: Spacing.md, paddingHorizontal: Spacing.lg },
  // Edge-to-edge tier table with black grid lines.
  table: { borderLeftWidth: 2, borderRightWidth: 2, borderColor: Colors.grid },
  addTier: {
    minHeight: 44,
    marginTop: Spacing.md,
    marginHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTierText: { ...Type.label, color: Colors.ink },
  headerButton: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs },
  headerButtonText: { ...Type.label, fontSize: 16, color: Colors.primary },
});
