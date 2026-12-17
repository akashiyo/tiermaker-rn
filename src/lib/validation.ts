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
  if (!title) return 'Donne un titre à ta tier list.';
  if (title.length > LIMITS.titleMax) return `Le titre doit faire moins de ${LIMITS.titleMax + 1} caractères.`;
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
  if (!label) return 'Le nom de l’élément ne peut pas être vide.';
  if (label.length > LIMITS.itemMax) return `Les noms d’éléments doivent faire moins de ${LIMITS.itemMax + 1} caractères.`;
  const key = labelKey(label);
  const ignoreKey = ignoreLabel === undefined ? null : labelKey(ignoreLabel);
  if (key !== ignoreKey && existingLabels.some((l) => labelKey(l) === key)) {
    return `« ${label} » est déjà dans cette liste.`;
  }
  return null;
}

export function validateTierLabel(
  raw: string,
  existingLabels: readonly string[],
  ignoreLabel?: string,
): string | null {
  const label = normalizeLabel(raw);
  if (!label) return 'Le nom du rang ne peut pas être vide.';
  if (label.length > LIMITS.tierLabelMax) return `Les noms de rangs doivent faire moins de ${LIMITS.tierLabelMax + 1} caractères.`;
  const key = labelKey(label);
  const ignoreKey = ignoreLabel === undefined ? null : labelKey(ignoreLabel);
  if (key !== ignoreKey && existingLabels.some((l) => labelKey(l) === key)) {
    return `Il existe déjà un rang « ${label} ».`;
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
    parts.push(`${parsed.duplicates.length} doublon${parsed.duplicates.length > 1 ? 's' : ''}`);
  }
  if (parsed.tooLong.length) {
    parts.push(`${parsed.tooLong.length} de plus de ${LIMITS.itemMax} caractères`);
  }
  if (parsed.overLimit.length) {
    parts.push(`${parsed.overLimit.length} au-delà de la limite de ${LIMITS.maxItems} éléments`);
  }
  return parts.length ? `Seront ignorés : ${parts.join(', ')}.` : null;
}

/**
 * Normalizes a hashtag: drops leading "#", lowercases, turns spaces into "-"
 * and keeps only letters (accents included), digits, "-" and "_".
 * "  #Jeux Vidéo! " -> "jeux-vidéo".
 */
export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLocaleLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]/gu, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Splits free input such as "#films, #séries 2024" into normalized tags. */
export function parseTags(raw: string): string[] {
  return raw.split(/[#,;]/).map(normalizeTag).filter(Boolean);
}

/** Error for adding `raw` to `existing`, or null when it can be added. */
export function validateTag(raw: string, existing: readonly string[]): string | null {
  const tag = normalizeTag(raw);
  if (!tag) return 'Saisis un tag, par exemple #films.';
  if (tag.length > LIMITS.tagMax) return `Un tag doit faire au plus ${LIMITS.tagMax} caractères.`;
  if (existing.some((t) => labelKey(t) === labelKey(tag))) return `#${tag} est déjà ajouté.`;
  if (existing.length >= LIMITS.maxTags) return `Maximum ${LIMITS.maxTags} tags par liste.`;
  return null;
}

/** Normalizes, de-duplicates and caps a tag array (used on save and when repairing stored data). */
export function sanitizeTags(tags: readonly string[]): string[] {
  const result: string[] = [];
  for (const raw of tags) {
    const tag = normalizeTag(raw);
    if (!tag || tag.length > LIMITS.tagMax) continue;
    if (result.some((t) => labelKey(t) === labelKey(tag))) continue;
    result.push(tag);
    if (result.length >= LIMITS.maxTags) break;
  }
  return result;
}
