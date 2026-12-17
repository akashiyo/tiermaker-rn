/** Input limits used by validation and text fields. */
export const LIMITS = {
  titleMax: 60,
  itemMax: 40,
  tierLabelMax: 12,
  maxTiers: 12,
  minTiers: 1,
  maxItems: 200,
  /** Tags: characters per tag (without the #) and tags per list. */
  tagMax: 24,
  maxTags: 10,
} as const;
