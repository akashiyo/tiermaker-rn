/**
 * Pure, immutable operations on a TierList. Every function returns a new
 * list (or the same list when nothing changed) and never mutates input.
 * UI code should only change lists through these helpers.
 */
import { DEFAULT_TIERS, TIER_PALETTE } from '../constants/tiers.ts';
import { createId } from './ids.ts';
import {
  type ContainerId,
  type ItemId,
  type NewItem,
  type Tier,
  type TierId,
  type TierItem,
  type TierList,
  type TierPreset,
  UNRANKED,
} from './types.ts';
import { labelKey, normalizeLabel, sanitizeTags } from './validation.ts';

/** Safe image file names only (no paths), e.g. "img_lx2k9a01f3k2zq.jpg". */
export const IMAGE_NAME_PATTERN = /^[A-Za-z0-9_-]+\.(jpe?g|png|webp)$/i;

function touch(list: TierList, now = Date.now()): TierList {
  return { ...list, updatedAt: Math.max(now, list.updatedAt + 1) };
}

export function createTierList(input: {
  title: string;
  /** Plain labels, or labels with an imported image. */
  itemLabels: readonly (string | NewItem)[];
  tiers?: readonly TierPreset[];
  tags?: readonly string[];
  /** Stored cover image file name. */
  cover?: string;
  now?: number;
}): TierList {
  const now = input.now ?? Date.now();
  const items: Record<ItemId, TierItem> = {};
  const unrankedIds: ItemId[] = [];
  for (const entry of input.itemLabels) {
    const id = createId('item');
    const { label, image } = typeof entry === 'string' ? { label: entry, image: undefined } : entry;
    items[id] = image ? { id, label: normalizeLabel(label), image } : { id, label: normalizeLabel(label) };
    unrankedIds.push(id);
  }
  return {
    id: createId('list'),
    title: normalizeLabel(input.title),
    tiers: (input.tiers ?? DEFAULT_TIERS).map((t) => ({
      id: createId('tier'),
      label: normalizeLabel(t.label),
      color: t.color,
      itemIds: [],
    })),
    unrankedIds,
    items,
    tags: sanitizeTags(input.tags ?? []),
    ...(input.cover ? { cover: input.cover } : {}),
    createdAt: now,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------- queries

export function findContainer(list: TierList, itemId: ItemId): ContainerId | null {
  if (list.unrankedIds.includes(itemId)) return UNRANKED;
  const tier = list.tiers.find((t) => t.itemIds.includes(itemId));
  return tier ? tier.id : null;
}

export function containerItemIds(list: TierList, containerId: ContainerId): ItemId[] {
  if (containerId === UNRANKED) return list.unrankedIds;
  return list.tiers.find((t) => t.id === containerId)?.itemIds ?? [];
}

export function containerLabel(list: TierList, containerId: ContainerId): string {
  if (containerId === UNRANKED) return 'Non classés';
  const tier = list.tiers.find((t) => t.id === containerId);
  return tier ? `Rang ${tier.label}` : 'Inconnu';
}

export function itemCount(list: TierList): number {
  return Object.keys(list.items).length;
}

export function rankedCount(list: TierList): number {
  return list.tiers.reduce((sum, t) => sum + t.itemIds.length, 0);
}

export function itemLabels(list: TierList): string[] {
  return Object.values(list.items).map((i) => i.label);
}

/** Items in display order: tiers top to bottom, then unranked. */
export function orderedItems(list: TierList): { item: TierItem; containerId: ContainerId }[] {
  const out: { item: TierItem; containerId: ContainerId }[] = [];
  for (const tier of list.tiers) {
    for (const id of tier.itemIds) {
      const item = list.items[id];
      if (item) out.push({ item, containerId: tier.id });
    }
  }
  for (const id of list.unrankedIds) {
    const item = list.items[id];
    if (item) out.push({ item, containerId: UNRANKED });
  }
  return out;
}

/** First palette color not used by a tier, or the least-used one. */
export function nextTierColor(list: TierList): string {
  const used = new Map<string, number>();
  for (const t of list.tiers) used.set(t.color.toLowerCase(), (used.get(t.color.toLowerCase()) ?? 0) + 1);
  let best = TIER_PALETTE[0].color;
  let bestCount = Infinity;
  for (const swatch of TIER_PALETTE) {
    const count = used.get(swatch.color.toLowerCase()) ?? 0;
    if (count < bestCount) {
      best = swatch.color;
      bestCount = count;
    }
  }
  return best;
}

// ---------------------------------------------------------------- list

export function renameList(list: TierList, title: string): TierList {
  const clean = normalizeLabel(title);
  if (!clean || clean === list.title) return list;
  return touch({ ...list, title: clean });
}

/** Sets (or with `undefined`, removes) the list's cover image file name. */
export function setCover(list: TierList, cover: string | undefined): TierList {
  if (list.cover === cover) return list;
  if (cover) return touch({ ...list, cover });
  const { cover: _removed, ...rest } = list;
  return touch(rest);
}

/** Replaces the list's tags (normalized, de-duplicated, capped). */
export function setTags(list: TierList, tags: readonly string[]): TierList {
  const clean = sanitizeTags(tags);
  if (clean.length === list.tags.length && clean.every((t, i) => t === list.tags[i])) return list;
  return touch({ ...list, tags: clean });
}

/** Every tag used across `lists`, with how many lists use it: most used first, then alphabetical. */
export function tagCounts(lists: readonly TierList[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const list of lists) {
    for (const tag of list.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'fr'));
}

/** Lists carrying `tag` (all lists when `tag` is null). */
export function filterByTag(lists: readonly TierList[], tag: string | null): TierList[] {
  if (!tag) return [...lists];
  const key = labelKey(tag);
  return lists.filter((l) => l.tags.some((t) => labelKey(t) === key));
}

/** Moves every item back to the unranked pool, keeping tier order. */
export function resetPlacements(list: TierList): TierList {
  if (rankedCount(list) === 0) return list;
  const ranked = list.tiers.flatMap((t) => t.itemIds);
  return touch({
    ...list,
    tiers: list.tiers.map((t) => ({ ...t, itemIds: [] })),
    unrankedIds: [...ranked, ...list.unrankedIds],
  });
}

// ---------------------------------------------------------------- items

/** Adds items (plain labels, or labels with an image) to the end of Unranked. */
export function addItems(list: TierList, entries: readonly (string | NewItem)[]): TierList {
  if (entries.length === 0) return list;
  const items = { ...list.items };
  const newIds: ItemId[] = [];
  for (const entry of entries) {
    const id = createId('item');
    const { label, image } = typeof entry === 'string' ? { label: entry, image: undefined } : entry;
    items[id] = image ? { id, label: normalizeLabel(label), image } : { id, label: normalizeLabel(label) };
    newIds.push(id);
  }
  return touch({ ...list, items, unrankedIds: [...list.unrankedIds, ...newIds] });
}

export function renameItem(list: TierList, itemId: ItemId, label: string): TierList {
  const item = list.items[itemId];
  const clean = normalizeLabel(label);
  if (!item || !clean || clean === item.label) return list;
  return touch({ ...list, items: { ...list.items, [itemId]: { ...item, label: clean } } });
}

/** Sets (or with `undefined`, removes) an item's image file name. */
export function setItemImage(list: TierList, itemId: ItemId, image: string | undefined): TierList {
  const item = list.items[itemId];
  if (!item || item.image === image) return list;
  const next: TierItem = image ? { ...item, image } : { id: item.id, label: item.label };
  return touch({ ...list, items: { ...list.items, [itemId]: next } });
}

/** Every image file name referenced by `lists` (item pictures and list covers). */
export function referencedImages(lists: readonly TierList[]): Set<string> {
  const names = new Set<string>();
  for (const list of lists) {
    if (list.cover) names.add(list.cover);
    for (const item of Object.values(list.items)) if (item.image) names.add(item.image);
  }
  return names;
}

export function removeItem(list: TierList, itemId: ItemId): TierList {
  if (!list.items[itemId]) return list;
  const items = { ...list.items };
  delete items[itemId];
  return touch({
    ...list,
    items,
    unrankedIds: list.unrankedIds.filter((id) => id !== itemId),
    tiers: list.tiers.map((t) =>
      t.itemIds.includes(itemId) ? { ...t, itemIds: t.itemIds.filter((id) => id !== itemId) } : t,
    ),
  });
}

/**
 * Moves an item into `to` at `index` (position among the target's items
 * *excluding* the moved item). Omit `index` to append. Works within the
 * same container to reorder.
 */
export function moveItem(list: TierList, itemId: ItemId, to: ContainerId, index?: number): TierList {
  const from = findContainer(list, itemId);
  if (from === null) return list;
  if (to !== UNRANKED && !list.tiers.some((t) => t.id === to)) return list;

  const without = (ids: ItemId[]) => ids.filter((id) => id !== itemId);
  const targetBase = without(containerItemIds(list, to));
  const at = index === undefined ? targetBase.length : Math.max(0, Math.min(index, targetBase.length));

  if (from === to) {
    const current = containerItemIds(list, to);
    if (current.indexOf(itemId) === at) return list; // no-op
  }

  const inserted = [...targetBase.slice(0, at), itemId, ...targetBase.slice(at)];
  const unrankedIds =
    to === UNRANKED ? inserted : from === UNRANKED ? without(list.unrankedIds) : list.unrankedIds;
  const tiers = list.tiers.map((t) => {
    if (t.id === to) return { ...t, itemIds: inserted };
    if (t.id === from) return { ...t, itemIds: without(t.itemIds) };
    return t;
  });
  return touch({ ...list, tiers, unrankedIds });
}

// ---------------------------------------------------------------- tiers

export function addTier(list: TierList, label: string, color?: string): TierList {
  const tier: Tier = {
    id: createId('tier'),
    label: normalizeLabel(label),
    color: color ?? nextTierColor(list),
    itemIds: [],
  };
  return touch({ ...list, tiers: [...list.tiers, tier] });
}

export function renameTier(list: TierList, tierId: TierId, label: string): TierList {
  const clean = normalizeLabel(label);
  if (!clean) return list;
  let changed = false;
  const tiers = list.tiers.map((t) => {
    if (t.id !== tierId || t.label === clean) return t;
    changed = true;
    return { ...t, label: clean };
  });
  return changed ? touch({ ...list, tiers }) : list;
}

export function recolorTier(list: TierList, tierId: TierId, color: string): TierList {
  let changed = false;
  const tiers = list.tiers.map((t) => {
    if (t.id !== tierId || t.color === color) return t;
    changed = true;
    return { ...t, color };
  });
  return changed ? touch({ ...list, tiers }) : list;
}

/** Removes a tier; its items go to the front of the unranked pool. */
export function removeTier(list: TierList, tierId: TierId): TierList {
  const tier = list.tiers.find((t) => t.id === tierId);
  if (!tier) return list;
  return touch({
    ...list,
    tiers: list.tiers.filter((t) => t.id !== tierId),
    unrankedIds: [...tier.itemIds, ...list.unrankedIds],
  });
}

export function moveTier(list: TierList, tierId: TierId, direction: -1 | 1): TierList {
  const index = list.tiers.findIndex((t) => t.id === tierId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= list.tiers.length) return list;
  const tiers = [...list.tiers];
  [tiers[index], tiers[target]] = [tiers[target], tiers[index]];
  return touch({ ...list, tiers });
}

// ---------------------------------------------------------------- storage safety

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * Turns unknown stored data into a consistent TierList, or null if it is
 * unusable. Guarantees every item lives in exactly one container: dangling
 * ids are dropped, duplicates keep their first placement, and orphaned
 * items are appended to Unranked so nothing is ever lost.
 */
export function repairTierList(raw: unknown): TierList | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id) return null;

  const items: Record<ItemId, TierItem> = {};
  if (isRecord(raw.items)) {
    for (const [key, value] of Object.entries(raw.items)) {
      if (isRecord(value) && typeof value.label === 'string' && normalizeLabel(value.label)) {
        const image =
          typeof value.image === 'string' && IMAGE_NAME_PATTERN.test(value.image) ? value.image : undefined;
        items[key] = image
          ? { id: key, label: normalizeLabel(value.label), image }
          : { id: key, label: normalizeLabel(value.label) };
      }
    }
  }

  const placed = new Set<ItemId>();
  const claim = (ids: unknown) =>
    stringArray(ids).filter((id) => {
      if (!items[id] || placed.has(id)) return false;
      placed.add(id);
      return true;
    });

  const tierIds = new Set<TierId>();
  const tiers: Tier[] = [];
  if (Array.isArray(raw.tiers)) {
    for (const t of raw.tiers) {
      if (!isRecord(t) || typeof t.id !== 'string' || !t.id || t.id === UNRANKED || tierIds.has(t.id)) continue;
      tierIds.add(t.id);
      tiers.push({
        id: t.id,
        label: typeof t.label === 'string' && normalizeLabel(t.label) ? normalizeLabel(t.label) : '?',
        color: typeof t.color === 'string' && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : TIER_PALETTE[9].color,
        itemIds: claim(t.itemIds),
      });
    }
  }

  const unrankedIds = claim(raw.unrankedIds);
  for (const id of Object.keys(items)) {
    if (!placed.has(id)) unrankedIds.push(id);
  }

  const now = Date.now();
  const createdAt = typeof raw.createdAt === 'number' ? raw.createdAt : now;
  return {
    id: raw.id,
    title: typeof raw.title === 'string' && normalizeLabel(raw.title) ? normalizeLabel(raw.title) : 'Liste sans titre',
    tiers,
    unrankedIds,
    items,
    // Lists saved before tags existed simply get none.
    tags: sanitizeTags(stringArray(raw.tags)),
    ...(typeof raw.cover === 'string' && IMAGE_NAME_PATTERN.test(raw.cover) ? { cover: raw.cover } : {}),
    createdAt,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : createdAt,
  };
}
