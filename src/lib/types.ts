/**
 * Core data model for Rank It!.
 *
 * A tier list owns a dictionary of items, an ordered list of tiers (each
 * holding ordered item ids), and an ordered "unranked" pool. Every item id
 * appears in exactly one container — `repairTierList` enforces that.
 */

export type ListId = string;
export type TierId = string;
export type ItemId = string;

/** Special container id for the pool of items not yet placed in a tier. */
export const UNRANKED = 'unranked';
export type UnrankedId = typeof UNRANKED;

/** Where an item can live: a tier or the unranked pool. */
export type ContainerId = TierId | UnrankedId;

export interface TierItem {
  id: ItemId;
  /** Always present: used as the accessible name and as the fallback when there's no image. */
  label: string;
  /**
   * Optional picture shown in the tile instead of the label. This is a bare
   * file *name* inside the app's item-images folder (see lib/item-images.ts),
   * never an absolute path, because app container paths change on iOS updates.
   */
  image?: string;
}

/** Input for adding an item: a label, optionally with an imported image. */
export interface NewItem {
  label: string;
  image?: string;
}

export interface Tier {
  id: TierId;
  label: string;
  /** Hex color, e.g. "#FF7A7A". Always paired with the visible label text. */
  color: string;
  itemIds: ItemId[];
}

export interface TierList {
  id: ListId;
  title: string;
  tiers: Tier[];
  unrankedIds: ItemId[];
  items: Record<ItemId, TierItem>;
  /**
   * Hashtags used to filter lists on the home screen, stored normalized and
   * without the "#" (e.g. "jeux-vidéo"). Unique, at most LIMITS.maxTags.
   */
  tags: string[];
  /**
   * Optional cover picture shown on the home card instead of the tier-table
   * miniature. Bare file name in the item-images folder, like TierItem.image.
   */
  cover?: string;
  /** Epoch milliseconds. */
  createdAt: number;
  /** Epoch milliseconds. Bumped on every edit. */
  updatedAt: number;
}

/** A tier template used when creating lists (no id, no items). */
export interface TierPreset {
  label: string;
  color: string;
}
