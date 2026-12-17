import { usePreventRemove, useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChipFace } from "@/components/editor/item-chip";
import { ItemComposer } from "@/components/item-composer";
import { CoverEditor } from "@/components/cover-editor";
import { TagEditor } from "@/components/tag-editor";
import { Button } from "@/components/ui/button";
import { ConfirmHost } from "@/components/ui/confirm-host";
import { IconButton } from "@/components/ui/icon-button";
import { TextField } from "@/components/ui/text-field";
import { LIMITS } from "@/constants/limits";
import { SAMPLE_PACKS, type SamplePack } from "@/constants/samples";
import {
  Colors,
  MaxContentWidth,
  Radius,
  Spacing,
  Type,
} from "@/constants/theme";
import { DEFAULT_TIERS } from "@/constants/tiers";
import { confirmAsync } from "@/lib/confirm";
import { deleteItemImages, imagesSupported } from "@/lib/item-images";
import type { NewItem } from "@/lib/types";
import {
  describeSkipped,
  parseItemInput,
  parseTags,
  validateTitle,
} from "@/lib/validation";
import { useTierLists } from "@/state/tier-lists-context";
import { useDismissed } from "@/state/use-dismissed";

export default function NewListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { createList, status } = useTierLists();

  const [title, setTitle] = useState("");
  /** Items added so far, each a name with an optional picture (already copied into app storage). */
  const [items, setItems] = useState<NewItem[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  /** Cover file already copied into app storage (deleted if replaced or discarded). */
  const [cover, setCover] = useState<string | undefined>(undefined);
  const [composerDirty, setComposerDirty] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const samples = useDismissed("sample-packs");

  const labels = items.map((i) => i.label);
  const titleError = validateTitle(title);
  const itemsError = items.length === 0 ? "Ajoute au moins un élément." : null;
  const atLimit = items.length >= LIMITS.maxItems;
  const bulk = parseItemInput(bulkText, labels);
  const bulkSkipped = describeSkipped(bulk);
  const dirty =
    !done &&
    (title.trim() !== "" ||
      items.length > 0 ||
      tags.length > 0 ||
      tagDraft.trim() !== "" ||
      !!cover ||
      composerDirty ||
      bulkText.trim() !== "");

  // Never silently drop what the user typed when they swipe/back out.
  const disablePrevention = usePreventRemove(dirty, ({ repeat }) => {
    void confirmAsync({
      title: "Abandonner cette nouvelle liste ?",
      message: "Le titre et les éléments n’ont pas encore été enregistrés.",
      confirmText: "Abandonner",
      cancelText: "Continuer l’édition",
      destructive: true,
    }).then((discard) => {
      if (!discard) return;
      deleteItemImages(
        [...items.map((i) => i.image), cover].filter((n): n is string => !!n),
      );
      repeat();
    });
  });

  const addItem = (item: NewItem) => {
    setItems((prev) => [...prev, item]);
    setCreateError(null);
  };

  const changeCover = (next: string | undefined) => {
    // Not saved anywhere yet, so the replaced file can go right away.
    if (cover && cover !== next) deleteItemImages([cover]);
    setCover(next);
  };

  // Default preview (no cover): the starting tiers, still empty.
  const previewTiers = DEFAULT_TIERS.map((t) => ({
    id: t.label,
    label: t.label,
    color: t.color,
    itemIds: [],
  }));

  const removeItem = (label: string) => {
    const item = items.find((i) => i.label === label);
    setItems((prev) => prev.filter((i) => i.label !== label));
    if (item?.image) deleteItemImages([item.image]);
  };

  const addBulk = () => {
    if (bulk.labels.length === 0) return;
    setItems((prev) => [...prev, ...bulk.labels.map((label) => ({ label }))]);
    setBulkText("");
  };

  const applySample = (pack: SamplePack) => {
    if (!title.trim()) setTitle(pack.title);
    const parsed = parseItemInput(pack.items.join("\n"), labels);
    setItems((prev) => [...prev, ...parsed.labels.map((label) => ({ label }))]);
  };

  const create = () => {
    setSubmitted(true);
    if (titleError || itemsError) return;
    if (composerDirty) {
      setCreateError(
        "Un élément est en cours de saisie : ajoute-le ou efface son nom avant de créer la liste.",
      );
      return;
    }
    // A tag typed but not yet added is kept too (extras are dropped by the limit).
    const list = createList({
      title,
      itemLabels: items,
      tags: [...tags, ...parseTags(tagDraft)],
      cover,
    });
    if (!list) {
      setCreateError(
        "Vos listes enregistrées n’ont pas pu être chargées, rien ne peut être enregistré pour le moment. Revenez en arrière et réessayez.",
      );
      return;
    }
    setDone(true);
    disablePrevention();
    // Replace so "back" from the editor returns home, not to this form.
    router.replace({ pathname: "/list/[id]", params: { id: list.id } });
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xxl },
        ]}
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

        <TagEditor
          tags={tags}
          onChange={setTags}
          draft={tagDraft}
          onDraftChange={setTagDraft}
        />

        {imagesSupported ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Couverture (facultatif)</Text>
            <CoverEditor
              list={{ tiers: previewTiers, cover }}
              onChange={changeCover}
            />
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Éléments · {items.length}
          </Text>
          {items.length > 0 ? (
            <View style={styles.itemGrid}>
              {items.map((it) => (
                <View key={it.label}>
                  <ChipFace label={it.label} image={it.image} size={64} />
                  <IconButton
                    icon="close"
                    variant="dangerSolid"
                    size={24}
                    accessibilityLabel={`Retirer ${it.label}`}
                    onPress={() => removeItem(it.label)}
                    style={styles.itemRemove}
                  />
                </View>
              ))}
            </View>
          ) : (
            <Text
              style={[
                styles.hint,
                submitted && itemsError ? styles.error : null,
              ]}
            >
              {submitted && itemsError
                ? itemsError
                : "Aucun élément pour l’instant. Ajoute-les un par un ci-dessous."}
            </Text>
          )}
        </View>

        <ItemComposer
          existingLabels={labels}
          onAdd={addItem}
          atLimit={atLimit}
          onDirtyChange={setComposerDirty}
        />

        <View style={styles.section}>
          <Button
            label={
              bulkOpen
                ? "Masquer l’ajout rapide"
                : "Ajout rapide : plusieurs noms d’un coup"
            }
            icon={bulkOpen ? "chevronUp" : "chevronDown"}
            variant="ghost"
            size="sm"
            onPress={() => setBulkOpen((o) => !o)}
          />
          {bulkOpen ? (
            <>
              <TextField
                label="Noms — un par ligne (sans image)"
                placeholder={"Crêpes\nGaufres\nCroissant"}
                value={bulkText}
                onChangeText={setBulkText}
                multiline
                autoCapitalize="sentences"
                editable={!atLimit}
                hint={
                  bulk.labels.length > 0
                    ? `${bulk.labels.length} élément${bulk.labels.length > 1 ? "s" : ""} prêt${bulk.labels.length > 1 ? "s" : ""}.${bulkSkipped ? ` ${bulkSkipped}` : ""}`
                    : (bulkSkipped ??
                      "Ce sera possible d'ajouter une image à chacun plus tard.")
                }
              />
              <Button
                label="Ajouter ces noms"
                variant="secondary"
                onPress={addBulk}
                disabled={bulk.labels.length === 0}
              />
            </>
          ) : null}
        </View>

        {samples.dismissed === false ? (
          <View style={styles.samplesCard}>
            <View style={styles.samplesHeader}>
              <Text style={[styles.sectionTitle, styles.flex]}>
                Besoin d’idées ? Ajoute un pack d’exemples
              </Text>
              <IconButton
                icon="close"
                size={32}
                accessibilityLabel="Masquer les packs d’exemples"
                onPress={samples.dismiss}
              />
            </View>
            <View style={styles.packs}>
              {SAMPLE_PACKS.map((pack) => (
                <Pressable
                  key={pack.id}
                  onPress={() => applySample(pack)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ajouter les éléments d’exemple : ${pack.name}`}
                  style={({ pressed }) => [
                    styles.pack,
                    pressed && styles.packPressed,
                  ]}
                >
                  <Text style={styles.packText}>{pack.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : samples.dismissed === true ? (
          <Button
            label="Afficher les packs d’exemples"
            icon="sparkles"
            variant="ghost"
            size="sm"
            onPress={samples.restore}
            style={styles.samplesRestore}
          />
        ) : null}

        <View
          style={styles.tiersPreview}
          accessible
          accessibilityLabel={`Commence avec les rangs ${DEFAULT_TIERS.map((t) => t.label).join(", ")}. Tu pourras les modifier plus tard.`}
        >
          {DEFAULT_TIERS.map((t) => (
            <View
              key={t.label}
              style={[styles.tierBadge, { backgroundColor: t.color }]}
            >
              <Text style={styles.tierBadgeText}>{t.label}</Text>
            </View>
          ))}
          <Text style={styles.tiersNote}>
            Les rangs sont modifiables sur chaque liste.
          </Text>
        </View>

        {createError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {createError}
          </Text>
        ) : null}

        <Button
          label="Créer la tier list"
          onPress={create}
          disabled={
            status !== "ready" || (submitted && (!!titleError || !!itemsError))
          }
        />
      </ScrollView>
      {/* This screen is presented modally: its confirmations must render inside it. */}
      <ConfirmHost />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  content: {
    padding: Spacing.xl,
    gap: Spacing.xl,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
  section: { gap: Spacing.sm },
  sectionTitle: { ...Type.label, color: Colors.ink },
  samplesCard: {
    gap: Spacing.sm,
    padding: Spacing.md,
    paddingTop: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  samplesHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginRight: -Spacing.xs,
  },
  samplesRestore: { alignSelf: "flex-start" },
  flex: { flex: 1 },
  packs: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  pack: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 40,
    justifyContent: "center",
    borderRadius: Radius.pill,
    backgroundColor: Colors.primarySoft,
  },
  packPressed: { opacity: 0.7 },
  packText: { ...Type.label, color: Colors.primary },
  tiersPreview: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  tierBadge: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  tierBadgeText: { fontWeight: "900", color: Colors.tierInk },
  tiersNote: {
    ...Type.small,
    color: Colors.inkMuted,
    marginLeft: Spacing.xs,
    flexShrink: 1,
  },
  error: { ...Type.small, color: Colors.danger, fontWeight: "700" },
  hint: { ...Type.small, color: Colors.inkMuted },
  itemGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  itemRemove: { position: "absolute", top: -6, right: -6 },
});
