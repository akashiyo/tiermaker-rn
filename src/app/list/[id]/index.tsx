import {
  Stack,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { DragProvider, useDrag } from "@/components/editor/drag-context";
import { DragGhost } from "@/components/editor/drag-ghost";
import {
  EditorSheet,
  type EditorSheetState,
} from "@/components/editor/editor-sheet";
import { TierRow } from "@/components/editor/tier-row";
import { UnrankedTray } from "@/components/editor/unranked-tray";
import { SaveStatus } from "@/components/save-status";
import { Button } from "@/components/ui/button";
import { StateView } from "@/components/ui/state-view";
import { TagChip } from "@/components/ui/tag-chip";
import { useToast } from "@/components/ui/toast";
import { LIMITS } from "@/constants/limits";
import { Colors, MaxContentWidth, Spacing, Type } from "@/constants/theme";
import { confirmAsync } from "@/lib/confirm";
import { moveItem, moveTier } from "@/lib/tierlist";
import type { TierList } from "@/lib/types";
import { useTierLists } from "@/state/tier-lists-context";

export default function EditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { status, getList, updateList, deleteList, saveState } = useTierLists();
  const [sheet, setSheet] = useState<EditorSheetState>(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();
  const list = id ? getList(id) : undefined;

  const goHome = () =>
    router.canGoBack() ? router.back() : router.replace("/");

  // Edits autosave instantly; only warn if the last save failed.
  const disablePrevention = usePreventRemove(
    saveState === "error" && !deleting,
    ({ repeat }) => {
      void confirmAsync({
        title: "Vos dernières modifications ne sont pas enregistrées",
        message:
          "L’enregistrement sur cet appareil a échoué. Si vous quittez, les modifications restent en mémoire et vous pourrez réessayer depuis l’accueil, mais elles seront perdues si l’app est fermée.",
        confirmText: "Quitter quand même",
        cancelText: "Rester",
        destructive: true,
      }).then((leave) => {
        if (leave) repeat();
      });
    },
  );

  if (status === "loading" || deleting) {
    return <StateView kind="loading" title="Ouverture de la liste…" />;
  }

  if (!list) {
    return (
      <>
        <Stack.Screen options={{ title: "Introuvable" }} />
        <StateView
          kind="error"
          icon="search"
          title="Liste introuvable"
          message={
            status === "error"
              ? "Vos listes n’ont pas pu être chargées."
              : "Elle a peut-être été supprimée."
          }
          actions={<Button label="Retour à mes listes" onPress={goHome} />}
        />
      </>
    );
  }

  const update = (updater: (l: TierList) => TierList) =>
    updateList(list.id, updater);

  const onDeleteList = async () => {
    const ok = await confirmAsync({
      title: `Supprimer « ${list.title} » ?`,
      message:
        "La liste sera définitivement supprimée de cet appareil. Cette action est irréversible.",
      confirmText: "Supprimer",
      destructive: true,
      icon: "delete",
    });
    if (!ok) return;
    setSheet(null);
    setDeleting(true);
    disablePrevention();
    deleteList(list.id);
    goHome();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => (
            <Button
              label="Options"
              icon="more"
              variant="ghost"
              size="sm"
              accessibilityLabel="Options de la liste"
              onPress={() => setSheet({ kind: "menu" })}
            />
          ),
        }}
      />
      <DragProvider
        list={list}
        onDrop={(itemId, to, index) =>
          update((l) => moveItem(l, itemId, to, index))
        }
        onPressItem={(itemId) => setSheet({ kind: "item", itemId })}
      >
        <EditorBody
          list={list}
          onEditTier={(tierId) => setSheet({ kind: "tier", tierId })}
          onMoveTier={(tierId, direction) =>
            update((l) => moveTier(l, tierId, direction))
          }
          onAddTier={() => setSheet({ kind: "addTier" })}
          onEditTags={() => setSheet({ kind: "tags" })}
          onEditItems={() =>
            router.push({
              pathname: "/list/[id]/items",
              params: { id: list.id },
            })
          }
        />
      </DragProvider>
      <EditorSheet
        state={sheet}
        list={list}
        setState={setSheet}
        update={update}
        onEditItems={() =>
          router.push({ pathname: "/list/[id]/items", params: { id: list.id } })
        }
        onDeleteList={() => void onDeleteList()}
        onNotify={toast.show}
      />
      {toast.node}
    </>
  );
}

function EditorBody({
  list,
  onEditTier,
  onMoveTier,
  onAddTier,
  onEditTags,
  onEditItems,
}: {
  list: TierList;
  onEditTier: (tierId: string) => void;
  onMoveTier: (tierId: string, direction: -1 | 1) => void;
  onAddTier: () => void;
  onEditTags: () => void;
  onEditItems: () => void;
}) {
  const { attachRoot, onRootLayout, scroll } = useDrag();
  const {
    attach,
    attachViewport,
    enabled,
    onScroll,
    onContentSizeChange,
    onLayout,
  } = scroll;

  return (
    <View
      ref={(v) => attachRoot(v)}
      onLayout={() => onRootLayout()}
      collapsable={false}
      style={styles.root}
    >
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
          <Text
            style={styles.title}
            accessibilityRole="header"
            numberOfLines={2}
          >
            {list.title}
          </Text>
          <View style={styles.tags}>
            {list.tags.map((tag) => (
              <TagChip
                key={tag}
                tag={tag}
                size="sm"
                onPress={onEditTags}
                accessibilityLabel={`Tag #${tag}, modifier les tags`}
              />
            ))}
            <TagChip
              text={list.tags.length ? "Modifier" : "+ Ajouter des tags"}
              size="sm"
              onPress={onEditTags}
              accessibilityLabel={
                list.tags.length ? "Modifier les tags" : "Ajouter des tags"
              }
            />
          </View>
          <Text style={styles.hint}>
            Appui long = glisser. Appui simple = modifier.
          </Text>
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
            <Button
              label="Ajouter une ligne"
              icon="add"
              variant="secondary"
              accessibilityLabel="Ajouter un rang"
              onPress={onAddTier}
              style={styles.addTier}
            />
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
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
  title: {
    ...Type.title,
    color: Colors.ink,
    textAlign: "center",
    paddingHorizontal: Spacing.lg,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.lg,
  },
  hint: {
    ...Type.small,
    color: Colors.inkMuted,
    textAlign: "center",
    marginTop: 2,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  // Edge-to-edge tier table with black grid lines.
  table: { borderLeftWidth: 2, borderRightWidth: 2, borderColor: Colors.grid },
  addTier: { marginTop: Spacing.md, marginHorizontal: Spacing.lg },
});
