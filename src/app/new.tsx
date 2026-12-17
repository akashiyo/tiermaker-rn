import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { LIMITS } from '@/constants/limits';
import { SAMPLE_PACKS, type SamplePack } from '@/constants/samples';
import { Colors, MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { DEFAULT_TIERS } from '@/constants/tiers';
import { confirmAsync } from '@/lib/confirm';
import { describeSkipped, parseItemInput, validateTitle } from '@/lib/validation';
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

  const parsed = parseItemInput(itemsText);
  const titleError = validateTitle(title);
  const itemsError = parsed.labels.length === 0 ? 'Add at least one item (one per line).' : null;
  const skipped = describeSkipped(parsed);
  const dirty = !done && (title.trim() !== '' || itemsText.trim() !== '');

  // Never silently drop what the user typed when they swipe/back out.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    void confirmAsync({
      title: 'Discard this new list?',
      message: 'Your title and items haven’t been saved yet.',
      confirmText: 'Discard',
      cancelText: 'Keep editing',
      destructive: true,
    }).then((discard) => {
      if (discard) repeat();
    });
  });

  const applySample = (pack: SamplePack) => {
    if (!title.trim()) setTitle(pack.title);
    const existing = parseItemInput(itemsText).labels;
    const merged = parseItemInput(pack.items.join('\n'), existing).labels;
    setItemsText([...existing, ...merged].join('\n'));
  };

  const create = () => {
    setSubmitted(true);
    if (titleError || itemsError) return;
    const list = createList({ title, itemLabels: parsed.labels });
    if (!list) {
      setCreateError('Your saved lists haven’t loaded, so nothing can be saved right now. Go back and try again.');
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
          label="Title"
          placeholder="e.g. Best breakfast foods"
          value={title}
          onChangeText={setTitle}
          maxLength={LIMITS.titleMax}
          showCount
          returnKeyType="next"
          error={submitted ? titleError : null}
        />

        <TextField
          label="Items — one per line"
          placeholder={'Pancakes\nWaffles\nCroissant'}
          value={itemsText}
          onChangeText={setItemsText}
          multiline
          autoCapitalize="sentences"
          error={submitted ? itemsError : null}
          hint={
            parsed.labels.length > 0
              ? `${parsed.labels.length} item${parsed.labels.length === 1 ? '' : 's'} ready.${skipped ? ` ${skipped}` : ''}`
              : `Up to ${LIMITS.maxItems} items, ${LIMITS.itemMax} characters each.`
          }
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Need ideas? Add a sample pack</Text>
          <View style={styles.packs}>
            {SAMPLE_PACKS.map((pack) => (
              <Pressable
                key={pack.id}
                onPress={() => applySample(pack)}
                accessibilityRole="button"
                accessibilityLabel={`Add sample items: ${pack.name}`}
                style={({ pressed }) => [styles.pack, pressed && styles.packPressed]}
              >
                <Text style={styles.packText}>
                  {pack.emoji} {pack.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.tiersPreview} accessible accessibilityLabel={`Starts with tiers ${DEFAULT_TIERS.map((t) => t.label).join(', ')}. You can change them later.`}>
          {DEFAULT_TIERS.map((t) => (
            <View key={t.label} style={[styles.tierBadge, { backgroundColor: t.color }]}>
              <Text style={styles.tierBadgeText}>{t.label}</Text>
            </View>
          ))}
          <Text style={styles.tiersNote}>Starts with these tiers — edit them anytime.</Text>
        </View>

        {createError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {createError}
          </Text>
        ) : null}

        <Button
          label="Create tier list"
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
});
