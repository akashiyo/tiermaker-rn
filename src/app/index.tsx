import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListCard } from '@/components/list-card';
import { SaveStatus } from '@/components/save-status';
import { Button } from '@/components/ui/button';
import { StateView } from '@/components/ui/state-view';
import { APP_TAGLINE } from '@/constants/app';
import { Colors, MaxContentWidth, Spacing, Type } from '@/constants/theme';
import { confirmAsync } from '@/lib/confirm';
import type { TierList } from '@/lib/types';
import { useTierLists } from '@/state/tier-lists-context';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status, loadError, loadErrorIsCorrupt, lists, reload, startFresh, deleteList, saveState } =
    useTierLists();

  const openNew = () => router.push('/new');

  const confirmDelete = async (list: TierList) => {
    const ok = await confirmAsync({
      title: `Delete “${list.title}”?`,
      message: 'This permanently removes the list from this device. It can’t be undone.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (ok) deleteList(list.id);
  };

  if (status === 'loading') {
    return <StateView kind="loading" title="Loading your lists…" />;
  }

  if (status === 'error') {
    return (
      <StateView
        kind="error"
        title="Couldn’t load your lists"
        message={loadError ?? undefined}
        actions={
          <>
            <Button label="Try again" onPress={reload} />
            {loadErrorIsCorrupt ? (
              <Button
                label="Start fresh (keeps a backup)"
                variant="danger"
                onPress={async () => {
                  const ok = await confirmAsync({
                    title: 'Start with an empty library?',
                    message:
                      'The unreadable data will be copied to a backup slot on this device, then your list library will be empty.',
                    confirmText: 'Start fresh',
                    destructive: true,
                  });
                  if (ok) await startFresh();
                }}
              />
            ) : null}
          </>
        }
      />
    );
  }

  const sorted = [...lists].sort((a, b) => b.updatedAt - a.updatedAt);
  // Two-column grid; pad odd counts with an empty cell so cards stay equal width.
  const cells: (TierList | null)[] = sorted.length % 2 === 1 ? [...sorted, null] : sorted;

  return (
    <View style={styles.root}>
      <FlatList
        data={cells}
        keyExtractor={(l, index) => l?.id ?? `spacer-${index}`}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }, sorted.length === 0 && styles.flexGrow]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              My tier lists
            </Text>
            <Text style={styles.tagline}>{APP_TAGLINE}</Text>
            {saveState === 'error' ? <SaveStatus /> : null}
          </View>
        }
        ListEmptyComponent={
          <StateView
            kind="empty"
            emoji="🏆"
            title="No tier lists yet"
            message="Create your first list. Rank fruits, movies, snacks, anything."
            actions={<Button label="Create a tier list" icon="＋" onPress={openNew} />}
          />
        }
        renderItem={({ item }) =>
          item ? (
            <ListCard
              list={item}
              onOpen={() => router.push({ pathname: '/list/[id]', params: { id: item.id } })}
              onDelete={() => void confirmDelete(item)}
            />
          ) : (
            <View style={styles.spacer} />
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      />
      {sorted.length > 0 ? (
        <View style={[styles.fabWrap, { bottom: insets.bottom + Spacing.lg }]} pointerEvents="box-none">
          <Button label="New tier list" icon="＋" onPress={openNew} style={styles.fab} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: {
    paddingHorizontal: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  flexGrow: { flexGrow: 1 },
  header: { paddingTop: Spacing.sm, paddingBottom: Spacing.lg, gap: Spacing.xs },
  sectionTitle: { ...Type.hero, color: Colors.ink },
  tagline: { ...Type.small, color: Colors.inkMuted },
  columns: { gap: Spacing.md },
  spacer: { flex: 1 },
  fabWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  fab: {
    paddingHorizontal: Spacing.xl,
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
