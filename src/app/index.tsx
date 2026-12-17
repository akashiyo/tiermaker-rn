import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListCard } from '@/components/list-card';
import { SaveStatus } from '@/components/save-status';
import { Button } from '@/components/ui/button';
import { StateView } from '@/components/ui/state-view';
import { TagChip } from '@/components/ui/tag-chip';
import { APP_TAGLINE } from '@/constants/app';
import { Colors, MaxContentWidth, Spacing, Type } from '@/constants/theme';
import { confirmAsync } from '@/lib/confirm';
import { filterByTag, tagCounts } from '@/lib/tierlist';
import type { TierList } from '@/lib/types';
import { useTierLists } from '@/state/tier-lists-context';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status, loadError, loadErrorIsCorrupt, lists, reload, startFresh, deleteList, saveState } =
    useTierLists();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const openNew = () => router.push('/new');

  const confirmDelete = async (list: TierList) => {
    const ok = await confirmAsync({
      title: `Supprimer « ${list.title} » ?`,
      message: 'La liste sera définitivement supprimée de cet appareil. Cette action est irréversible.',
      confirmText: 'Supprimer',
      destructive: true,
      icon: 'delete',
    });
    if (ok) deleteList(list.id);
  };

  if (status === 'loading') {
    return <StateView kind="loading" title="Chargement de vos listes…" />;
  }

  if (status === 'error') {
    return (
      <StateView
        kind="error"
        title="Impossible de charger vos listes"
        message={loadError ?? undefined}
        actions={
          <>
            <Button label="Réessayer" onPress={reload} />
            {loadErrorIsCorrupt ? (
              <Button
                label="Repartir de zéro (avec sauvegarde)"
                variant="danger"
                onPress={async () => {
                  const ok = await confirmAsync({
                    title: 'Repartir avec une bibliothèque vide ?',
                    message:
                      'Les données illisibles seront copiées dans un emplacement de sauvegarde sur cet appareil, puis votre bibliothèque sera vidée.',
                    confirmText: 'Repartir de zéro',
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
  const tags = tagCounts(lists);
  // If the selected tag no longer exists (list deleted or untagged), show everything.
  const activeTag = selectedTag && tags.some((t) => t.tag === selectedTag) ? selectedTag : null;
  const shown = filterByTag(sorted, activeTag);
  // Two-column grid; pad odd counts with an empty cell so cards stay equal width.
  const cells: (TierList | null)[] = shown.length % 2 === 1 ? [...shown, null] : shown;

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
              Mes tier lists
            </Text>
            <Text style={styles.tagline}>{APP_TAGLINE}</Text>
            {saveState === 'error' ? <SaveStatus /> : null}
            {tags.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filters}
                style={styles.filterBar}
                accessibilityLabel="Filtrer par tag"
              >
                <TagChip
                  text="Toutes"
                  count={lists.length}
                  selected={activeTag === null}
                  onPress={() => setSelectedTag(null)}
                  accessibilityLabel={`Toutes les listes, ${lists.length}`}
                />
                {tags.map(({ tag, count }) => (
                  <TagChip
                    key={tag}
                    tag={tag}
                    count={count}
                    selected={activeTag === tag}
                    // Tapping the active tag again clears the filter.
                    onPress={() => setSelectedTag(activeTag === tag ? null : tag)}
                    accessibilityLabel={`Filtrer par #${tag}, ${count} liste${count > 1 ? 's' : ''}`}
                  />
                ))}
              </ScrollView>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <StateView
            kind="empty"
            icon="trophy"
            title="Aucune tier list pour l’instant"
            message="Crée ta première liste. Classe des fruits, des films, des snacks, tout ce que tu veux."
            actions={<Button label="Créer une tier list" icon="add" onPress={openNew} />}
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
          <Button label="Nouvelle tier list" icon="add" onPress={openNew} style={styles.fab} />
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
  filterBar: { marginTop: Spacing.md, marginHorizontal: -Spacing.lg },
  filters: { gap: Spacing.sm, paddingHorizontal: Spacing.lg },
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
