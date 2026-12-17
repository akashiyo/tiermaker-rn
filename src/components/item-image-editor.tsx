import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ChipFace } from '@/components/editor/item-chip';
import { Button } from '@/components/ui/button';
import { Colors, Spacing, Type } from '@/constants/theme';
import { confirmAsync } from '@/lib/confirm';
import { imagesSupported, pickItemImage } from '@/lib/item-images';
import { errorText } from '@/lib/storage';

interface ItemImageEditorProps {
  label: string;
  image?: string;
  /** Called with the new stored file name, or undefined to remove the image. */
  onChange: (image: string | undefined) => void;
}

/** Preview + Choose/Change/Remove image controls for one item. */
export function ItemImageEditor({ label, image, onChange }: ItemImageEditorProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!imagesSupported) {
    return <Text style={styles.note}>Les images peuvent être ajoutées dans les apps iOS et Android.</Text>;
  }

  const choose = async () => {
    setError(null);
    setBusy(true);
    try {
      const name = await pickItemImage();
      if (name) onChange(name);
    } catch (e) {
      setError(`Impossible d’ajouter cette image. ${errorText(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirmAsync({
      title: 'Retirer l’image ?',
      message: `La case affichera le nom « ${label} » à la place.`,
      confirmText: 'Retirer',
      destructive: true,
      icon: 'delete',
    });
    if (ok) onChange(undefined);
  };

  return (
    <View style={styles.row}>
      <View accessible accessibilityLabel={image ? `Image actuelle de ${label}` : `Aucune image, affiche le nom ${label}`}>
        <ChipFace label={label} image={image} size={88} />
        {busy ? (
          <View style={styles.busy}>
            <ActivityIndicator color={Colors.ink} accessibilityLabel="Ajout de l’image" />
          </View>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Button
          label={image ? 'Changer l’image' : 'Choisir une image'}
          icon="image"
          variant="secondary"
          size="sm"
          onPress={() => void choose()}
          disabled={busy}
        />
        {image ? (
          <Button label="Retirer l’image" variant="danger" size="sm" onPress={() => void remove()} disabled={busy} />
        ) : (
          <Text style={styles.note}>Sans image, la case affiche le nom.</Text>
        )}
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  busy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flex: 1, gap: Spacing.sm },
  note: { ...Type.small, color: Colors.inkMuted },
  error: { ...Type.small, color: Colors.danger, fontWeight: '700' },
});
