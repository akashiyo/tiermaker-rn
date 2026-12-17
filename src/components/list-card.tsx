import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ListCover } from '@/components/list-cover';
import { IconButton } from '@/components/ui/icon-button';
import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { itemCount, rankedCount } from '@/lib/tierlist';
import type { TierList } from '@/lib/types';

interface ListCardProps {
  list: TierList;
  onOpen: () => void;
  onDelete: () => void;
}

function formatUpdated(ms: number): string {
  const diff = Date.now() - ms;
  const minute = 60_000;
  if (diff < minute) return 'à l’instant';
  if (diff < 60 * minute) return `il y a ${Math.floor(diff / minute)} min`;
  if (diff < 24 * 60 * minute) return `il y a ${Math.floor(diff / (60 * minute))} h`;
  return new Date(ms).toLocaleDateString('fr-FR');
}

/**
 * Grid card: the list's cover picture, or by default a miniature of the tier
 * table (see ListCover), with the title underneath.
 */
export function ListCard({ list, onOpen, onDelete }: ListCardProps) {
  const total = itemCount(list);
  const ranked = rankedCount(list);
  const summary = `${total} élément${total > 1 ? 's' : ''} · ${ranked} classé${ranked > 1 ? 's' : ''}`;
  const tagText = list.tags.map((t) => `#${t}`).join(' ');

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${list.title}. ${summary}.${tagText ? ` Tags : ${tagText}.` : ''} Modifiée ${formatUpdated(list.updatedAt)}.`}
        accessibilityHint="Ouvre l’éditeur de tier list"
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <ListCover list={list} />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={2}>
            {list.title}
          </Text>
          {tagText ? (
            <Text style={styles.tags} numberOfLines={1}>
              {tagText}
            </Text>
          ) : null}
          <Text style={styles.meta} numberOfLines={1}>
            {summary}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatUpdated(list.updatedAt)}
          </Text>
        </View>
      </Pressable>
      <IconButton
        icon="close"
        variant="overlay"
        size={32}
        accessibilityLabel={`Supprimer ${list.title}`}
        onPress={onDelete}
        style={styles.delete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  main: { flex: 1 },
  pressed: { opacity: 0.75 },
  text: { padding: Spacing.sm, gap: 2 },
  title: { ...Type.label, fontSize: 15, color: Colors.ink },
  meta: { fontSize: 12, color: Colors.inkMuted },
  tags: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  delete: { position: 'absolute', top: 6, right: 6 },
});
