import { LIMITS } from '../constants/limits.ts';

/** Trims and collapses internal whitespace: "  Big   Mac " -> "Big Mac". */
export function normalizeLabel(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/** Case- and accent-insensitive key used for duplicate detection. */
export function labelKey(label: string): string {
  return normalizeLabel(label)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

export function validateTitle(raw: string): string | null {
  const title = normalizeLabel(raw);
  if (!title) return 'Give your tier list a title.';
  if (title.length > LIMITS.titleMax) return `Keep the title under ${LIMITS.titleMax + 1} characters.`;
  return null;
}

/**
 * Validates a single item label against the labels already in the list.
 * `ignoreLabel` lets a rename keep its own current name.
 */
export function validateItemLabel(
  raw: string,
  existingLabels: readonly string[],
  ignoreLabel?: string,
): string | null {
  const label = normalizeLabel(raw);
  if (!label) return 'Item name can’t be empty.';
  if (label.length > LIMITS.itemMax) return `Keep item names under ${LIMITS.itemMax + 1} characters.`;
  const key = labelKey(label);
  const ignoreKey = ignoreLabel === undefined ? null : labelKey(ignoreLabel);
  if (key !== ignoreKey && existingLabels.some((l) => labelKey(l) === key)) {
    return `“${label}” is already in this list.`;
  }
  return null;
}

export function validateTierLabel(
  raw: string,
  existingLabels: readonly string[],
  ignoreLabel?: string,
): string | null {
  const label = normalizeLabel(raw);
  if (!label) return 'Tier name can’t be empty.';
  if (label.length > LIMITS.tierLabelMax) return `Keep tier names under ${LIMITS.tierLabelMax + 1} characters.`;
  const key = labelKey(label);
  const ignoreKey = ignoreLabel === undefined ? null : labelKey(ignoreLabel);
  if (key !== ignoreKey && existingLabels.some((l) => labelKey(l) === key)) {
    return `There’s already a “${label}” tier.`;
  }
  return null;
}

export interface ParsedItems {
  /** Clean, unique labels ready to add. */
  labels: string[];
  /** Labels skipped because they repeat each other or existing items. */
  duplicates: string[];
  /** Labels skipped because they are too long. */
  tooLong: string[];
  /** Labels skipped because the list would exceed the item limit. */
  overLimit: string[];
}

/**
 * Parses free text (one item per line) into labels, skipping blanks,
 * duplicates (also against `existingLabels`), over-long names, and anything
 * beyond the maximum item count.
 */
export function parseItemInput(text: string, existingLabels: readonly string[] = []): ParsedItems {
  const seen = new Set(existingLabels.map(labelKey));
  const result: ParsedItems = { labels: [], duplicates: [], tooLong: [], overLimit: [] };
  const room = Math.max(0, LIMITS.maxItems - existingLabels.length);

  for (const line of text.split(/\r?\n/)) {
    const label = normalizeLabel(line);
    if (!label) continue;
    if (label.length > LIMITS.itemMax) {
      result.tooLong.push(label);
      continue;
    }
    const key = labelKey(label);
    if (seen.has(key)) {
      result.duplicates.push(label);
      continue;
    }
    if (result.labels.length >= room) {
      result.overLimit.push(label);
      continue;
    }
    seen.add(key);
    result.labels.push(label);
  }
  return result;
}

/** Human summary of what `parseItemInput` skipped, or null if nothing was. */
export function describeSkipped(parsed: ParsedItems): string | null {
  const parts: string[] = [];
  if (parsed.duplicates.length) {
    parts.push(`${parsed.duplicates.length} duplicate${parsed.duplicates.length > 1 ? 's' : ''}`);
  }
  if (parsed.tooLong.length) {
    parts.push(`${parsed.tooLong.length} over ${LIMITS.itemMax} characters`);
  }
  if (parsed.overLimit.length) {
    parts.push(`${parsed.overLimit.length} over the ${LIMITS.maxItems}-item limit`);
  }
  return parts.length ? `Will skip ${parts.join(', ')}.` : null;
}

/**
 * Suggests an item name from an image file name:
 * "my_cool-photo.final.PNG" -> "my cool photo.final". Falls back to `fallback`.
 */
export function labelFromFileName(fileName: string | null | undefined, fallback: string): string {
  if (!fileName) return fallback;
  const base = fileName.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ');
  const clean = normalizeLabel(base).slice(0, LIMITS.itemMax).trim();
  return clean || fallback;
}

/**
 * Returns `raw` (normalized) or, if it clashes with `existingLabels`, the
 * first free "Name (2)", "Name (3)", … that still fits the length limit.
 */
export function makeUniqueLabel(raw: string, existingLabels: readonly string[]): string {
  const base = normalizeLabel(raw).slice(0, LIMITS.itemMax).trim() || 'Item';
  const taken = new Set(existingLabels.map(labelKey));
  if (!taken.has(labelKey(base))) return base;
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`;
    const candidate = `${base.slice(0, LIMITS.itemMax - suffix.length).trim()}${suffix}`;
    if (!taken.has(labelKey(candidate))) return candidate;
  }
}
