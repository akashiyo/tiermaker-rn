import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChipFace } from '@/components/editor/item-chip';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { LIMITS } from '@/constants/limits';
import { SAMPLE_PACKS, type SamplePack } from '@/constants/samples';
import { Colors, MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { DEFAULT_TIERS } from '@/constants/tiers';
import { confirmAsync } from '@/lib/confirm';
import { deleteItemImages, imagesSupported, pickManyItemImages } from '@/lib/item-images';
import { errorText } from '@/lib/storage';
import type { NewItem } from '@/lib/types';
import { describeSkipped, makeUniqueLabel, parseItemInput, validateTitle } from '@/lib/validation';
import { useTierLists } from '@/state/tier-lists-context';

export default function NewListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { createList, status } = useTierLists();

  const [title, setTitle] = useState('');
  const [itemsText, setItemsText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  /** Image items picked so far (files are already copied into app storage). */
  const [imageItems, setImageItems] = useState<NewItem[]>([]);
  const [importing, setImporting] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const imageLabels = imageItems.map((i) => i.label);
  // Text lines that repeat an image's name are skipped like any duplicate.
  const parsed = parseItemInput(itemsText, imageLabels);
  const titleError = validateTitle(title);
  const totalItems = parsed.labels.length + imageItems.length;
  const itemsError = totalItems === 0 ? 'Ajoute au moins un élément : saisis des noms (un par ligne) ou ajoute des images.' : null;
  const skipped = describeSkipped(parsed);
  const dirty = !done && (title.trim() !== '' || itemsText.trim() !== '' || imageItems.length > 0);

  // Never silently drop what the user typed when they swipe/back out.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    void confirmAsync({
      title: 'Abandonner cette nouvelle liste ?',
      message: 'Le titre et les éléments n’ont pas encore été enregistrés.',
      confirmText: 'Abandonner',
      cancelText: 'Continuer l’édition',
      destructive: true,
    }).then((discard) => {
      if (!discard) return;
      deleteItemImages(imageItems.map((i) => i.image).filter((n): n is string => !!n));
      repeat();
    });
  });

  const addImages = async () => {
    setImageError(null);
    setImporting(true);
    try {
      const room = LIMITS.maxItems - totalItems;
      const imported = await pickManyItemImages(room, imageItems.length + 1);
      const taken = [...parsed.labels, ...imageLabels];
      const added = imported.map(({ image, suggestedLabel }) => {
        const label = makeUniqueLabel(suggestedLabel, taken);
        taken.push(label);
        return { label, image };
      });
      setImageItems((prev) => [...prev, ...added]);
    } catch (e) {
      setImageError(`Impossible d’ajouter les images. ${errorText(e)}`);
    } finally {
      setImporting(false);
    }
  };

  const removeImageItem = (image: string | undefined) => {
    setImageItems((prev) => prev.filter((i) => i.image !== image));
    if (image) deleteItemImages([image]);
  };

  const applySample = (pack: SamplePack) => {
    if (!title.trim()) setTitle(pack.title);
    const existing = parseItemInput(itemsText).labels;
    const merged = parseItemInput(pack.items.join('\n'), existing).labels;
    setItemsText([...existing, ...merged].join('\n'));
  };

  const create = () => {
    setSubmitted(true);
    if (titleError || itemsError) return;
    const list = createList({ title, itemLabels: [...imageItems, ...parsed.labels] });
    if (!list) {
      setCreateError('Vos listes enregistrées n’ont pas pu être chargées, rien ne peut être enregistré pour le moment. Revenez en arrière et réessayez.');
      return;
    }
    setDone(true);
    disablePrevention();
    // Replace so "back" from the editor returns home, not to this form.
    router.replace({ pathname: '/list/[id]', params: { id: list.id } });
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxl }]}
        keyboardShouldPersistTaps="handled"
      >
        <TextField
          label="Titre"
          placeholder="ex. Meilleurs petits-déjeuners"
          value={title}
          onChangeText={setTitle}
          maxLength={LIMITS.titleMax}
          showCount
          returnKeyType="next"
          error={submitted ? titleError : null}
        />

        <TextField
          label="Noms des éléments — un par ligne"
          placeholder={'Crêpes\nGaufres\nCroissant'}
          value={itemsText}
          onChangeText={setItemsText}
          multiline
          autoCapitalize="sentences"
          error={submitted ? itemsError : null}
          hint={
            parsed.labels.length > 0
              ? `${parsed.labels.length} élément${parsed.labels.length > 1 ? 's' : ''} prêt${parsed.labels.length > 1 ? 's' : ''}.${skipped ? ` ${skipped}` : ''}`
              : `Jusqu’à ${LIMITS.maxItems} éléments, ${LIMITS.itemMax} caractères chacun.`
          }
        />

        {imagesSupported ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Images</Text>
            <Text style={styles.hint}>
              Chaque photo devient un élément, nommé d’après son fichier. Elle s’affiche en image dans sa case ; le nom
              sert de secours et peut être modifié plus tard.
            </Text>
            {imageItems.length > 0 ? (
              <View style={styles.imageGrid}>
                {imageItems.map((it) => (
                  <View key={it.image ?? it.label}>
                    <ChipFace label={it.label} image={it.image} size={64} />
                    <Pressable
                      onPress={() => removeImageItem(it.image)}
                      accessibilityRole="button"
                      accessibilityLabel={`Retirer l’image ${it.label}`}
                      hitSlop={8}
                      style={styles.imageRemove}
                    >
                      <Text style={styles.imageRemoveText}>✕</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
            <Button
              label={importing ? 'Ajout des images…' : imageItems.length ? 'Ajouter d’autres images' : 'Ajouter des images depuis la galerie'}
              icon="🖼"
              variant="secondary"
              onPress={() => void addImages()}
              disabled={importing || totalItems >= LIMITS.maxItems}
            />
            {imageError ? (
              <Text style={styles.error} accessibilityRole="alert">
                {imageError}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Besoin d’idées ? Ajoute un pack d’exemples</Text>
          <View style={styles.packs}>
            {SAMPLE_PACKS.map((pack) => (
              <Pressable
                key={pack.id}
                onPress={() => applySample(pack)}
                accessibilityRole="button"
                accessibilityLabel={`Ajouter les éléments d’exemple : ${pack.name}`}
                style={({ pressed }) => [styles.pack, pressed && styles.packPressed]}
              >
                <Text style={styles.packText}>
                  {pack.emoji} {pack.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.tiersPreview} accessible accessibilityLabel={`Commence avec les rangs ${DEFAULT_TIERS.map((t) => t.label).join(', ')}. Tu pourras les modifier plus tard.`}>
          {DEFAULT_TIERS.map((t) => (
            <View key={t.label} style={[styles.tierBadge, { backgroundColor: t.color }]}>
              <Text style={styles.tierBadgeText}>{t.label}</Text>
            </View>
          ))}
          <Text style={styles.tiersNote}>Commence avec ces rangs — modifiables à tout moment.</Text>
        </View>

        {createError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {createError}
          </Text>
        ) : null}

        <Button
          label="Créer la tier list"
          onPress={create}
          disabled={status !== 'ready' || (submitted && (!!titleError || !!itemsError))}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: {
    padding: Spacing.xl,
    gap: Spacing.xl,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  section: { gap: Spacing.sm },
  sectionTitle: { ...Type.label, color: Colors.ink },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  pack: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
  },
  packPressed: { opacity: 0.7 },
  packText: { ...Type.label, color: Colors.primary },
  tiersPreview: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  tierBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tierBadgeText: { fontWeight: '900', color: Colors.tierInk },
  tiersNote: { ...Type.small, color: Colors.inkMuted, marginLeft: Spacing.xs, flexShrink: 1 },
  error: { ...Type.small, color: Colors.danger, fontWeight: '700' },
  hint: { ...Type.small, color: Colors.inkMuted },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  imageRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageRemoveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
});
