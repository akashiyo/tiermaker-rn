import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ListCover } from '@/components/list-cover';
import { Button } from '@/components/ui/button';
import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { confirmAsync } from '@/lib/confirm';
import { imagesSupported, pickCoverImage } from '@/lib/item-images';
import { errorText } from '@/lib/storage';
import type { TierList } from '@/lib/types';

interface CoverEditorProps {
  /** Tiers (for the default preview) and current cover. */
  list: Pick<TierList, 'tiers' | 'cover'>;
  /** Called with the new stored file name, or undefined to remove the cover. */
  onChange: (cover: string | undefined) => void;
}

/** Live preview of the home card picture + Choose / Change / Remove cover. */
export function CoverEditor({ list, onChange }: CoverEditorProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!imagesSupported) {
    return <Text style={styles.note}>La couverture peut être ajoutée dans les apps iOS et Android.</Text>;
  }

  const choose = async () => {
    setError(null);
    setBusy(true);
    try {
      const name = await pickCoverImage();
      if (name) onChange(name);
    } catch (e) {
      setError(`Impossible d’ajouter cette image. ${errorText(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirmAsync({
      title: 'Retirer la couverture ?',
      message: 'La carte de la liste affichera de nouveau l’aperçu par défaut.',
      confirmText: 'Retirer',
      destructive: true,
      icon: 'delete',
    });
    if (ok) onChange(undefined);
  };

  return (
    <View style={styles.wrap}>
      <View
        style={styles.preview}
        accessible
        accessibilityLabel={list.cover ? 'Couverture actuelle' : 'Aperçu par défaut : miniature du classement'}
      >
        <ListCover list={list} />
        {busy ? (
          <View style={styles.busy}>
            <ActivityIndicator color={Colors.ink} accessibilityLabel="Ajout de la couverture" />
          </View>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Button
          label={list.cover ? 'Changer la couverture' : 'Choisir une couverture'}
          icon="image"
          variant="secondary"
          size="sm"
          onPress={() => void choose()}
          disabled={busy}
          style={styles.flex}
        />
        {list.cover ? (
          <Button label="Retirer" variant="danger" size="sm" onPress={() => void remove()} disabled={busy} />
        ) : null}
      </View>
      <Text style={styles.note}>
        {list.cover
          ? 'Cette image s’affiche sur la carte de la liste, à l’accueil.'
          : 'Sans couverture, la carte affiche la miniature du classement, comme ci-dessus.'}
      </Text>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  // Same width as a home card on a phone, so the preview is true to size.
  preview: { width: '60%', maxWidth: 240, alignSelf: 'center', borderRadius: Radius.md, overflow: 'hidden' },
  busy: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1 },
  note: { ...Type.small, color: Colors.inkMuted },
  error: { ...Type.small, color: Colors.danger, fontWeight: '700' },
});
