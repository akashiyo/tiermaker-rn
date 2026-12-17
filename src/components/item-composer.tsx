import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type TextInputInstance, View } from 'react-native';

import { ChipFace } from '@/components/editor/item-chip';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { LIMITS } from '@/constants/limits';
import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { deleteItemImages, imagesSupported, pickItemImage } from '@/lib/item-images';
import { errorText } from '@/lib/storage';
import type { NewItem } from '@/lib/types';
import { normalizeLabel, validateItemLabel } from '@/lib/validation';

interface ItemComposerProps {
  /** Labels already taken (the list's items, or the items drafted so far). */
  existingLabels: readonly string[];
  onAdd: (item: NewItem) => void;
  /** True when the list cannot take more items. */
  atLimit?: boolean;
  /** Reports whether a name or image is typed/picked but not added yet. */
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * The default way to add an item: a name (required) plus an optional picture.
 * The tile shows the picture when there is one, otherwise the name.
 */
export function ItemComposer({ existingLabels, onAdd, atLimit = false, onDirtyChange }: ItemComposerProps) {
  const [name, setName] = useState('');
  const [image, setImage] = useState<string | undefined>(undefined);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const nameRef = useRef<TextInputInstance>(null);

  const error = validateItemLabel(name, existingLabels);
  const showError = attempted || name.trim() !== '';
  const dirty = name.trim() !== '' || !!image;

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const chooseImage = async () => {
    setImageError(null);
    setBusy(true);
    try {
      const picked = await pickItemImage();
      if (!picked) return;
      if (image) deleteItemImages([image]); // replaced before being added
      setImage(picked);
    } catch (e) {
      setImageError(`Impossible d’ajouter cette image. ${errorText(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const removeImage = () => {
    if (image) deleteItemImages([image]);
    setImage(undefined);
  };

  const add = () => {
    setAttempted(true);
    if (error || atLimit) return;
    onAdd(image ? { label: normalizeLabel(name), image } : { label: normalizeLabel(name) });
    // The image file now belongs to the new item: just forget it here.
    setName('');
    setImage(undefined);
    setAttempted(false);
    setImageError(null);
    nameRef.current?.focus();
  };

  if (atLimit) {
    return <Text style={styles.note}>Cette liste a atteint la limite de {LIMITS.maxItems} éléments.</Text>;
  }

  const preview = normalizeLabel(name) || 'Nom';

  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        Nouvel élément
      </Text>
      <View style={styles.row}>
        {imagesSupported ? (
          <Pressable
            onPress={() => void chooseImage()}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={image ? 'Changer l’image' : 'Choisir une image (facultatif)'}
            style={({ pressed }) => pressed && { opacity: 0.75 }}
          >
            <ChipFace label={preview} image={image} />
            {!image ? (
              <View style={styles.badge} importantForAccessibility="no-hide-descendants">
                <Icon name="addImage" size={15} color={Colors.onPrimary} />
              </View>
            ) : null}
            {busy ? (
              <View style={styles.busy}>
                <ActivityIndicator color={Colors.ink} />
              </View>
            ) : null}
          </Pressable>
        ) : (
          <ChipFace label={preview} />
        )}
        <View style={styles.fields}>
          <TextField
            ref={nameRef}
            label="Nom"
            placeholder="ex. Croissant"
            value={name}
            onChangeText={setName}
            maxLength={LIMITS.itemMax}
            returnKeyType="done"
            submitBehavior="submit"
            onSubmitEditing={add}
            error={showError ? error : null}
          />
        </View>
      </View>
      {imagesSupported ? (
        <View style={styles.imageActions}>
          <Button
            label={image ? 'Changer l’image' : 'Ajouter une image (facultatif)'}
            icon="image"
            variant="secondary"
            size="sm"
            onPress={() => void chooseImage()}
            disabled={busy}
            style={styles.flex}
          />
          {image ? <Button label="Retirer" variant="danger" size="sm" onPress={removeImage} disabled={busy} /> : null}
        </View>
      ) : null}
      <Text style={styles.note}>
        {image ? 'La case affichera l’image ; le nom sert de libellé.' : 'Sans image, la case affiche le nom.'}
      </Text>
      {imageError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {imageError}
        </Text>
      ) : null}
      <Button label="Ajouter l’élément" icon="add" onPress={add} disabled={busy || (attempted && !!error)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  title: { ...Type.label, color: Colors.ink },
  row: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  fields: { flex: 1 },
  badge: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busy: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageActions: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1 },
  note: { ...Type.small, color: Colors.inkMuted },
  error: { ...Type.small, color: Colors.danger, fontWeight: '700' },
});
