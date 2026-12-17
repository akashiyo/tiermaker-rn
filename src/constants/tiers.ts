import type { TierPreset } from '../lib/types.ts';

/**
 * Named swatches offered in the tier color picker. Names are shown to
 * screen readers so color is never the only cue. All swatches are light
 * enough for dark label text (see `Colors.tierInk`).
 */
export const TIER_PALETTE: readonly { name: string; color: string }[] = [
  { name: 'Coral', color: '#FF7A7A' },
  { name: 'Tangerine', color: '#FFB86B' },
  { name: 'Sunshine', color: '#FFE066' },
  { name: 'Mint', color: '#8CE99A' },
  { name: 'Sky', color: '#74C0FC' },
  { name: 'Lavender', color: '#B197FC' },
  { name: 'Bubblegum', color: '#F7A1C4' },
  { name: 'Seafoam', color: '#63E6BE' },
  { name: 'Sand', color: '#E9D8A6' },
  { name: 'Pebble', color: '#CED4DA' },
];

/** Tiers every new list starts with. Edit to change the defaults. */
export const DEFAULT_TIERS: readonly TierPreset[] = [
  { label: 'S', color: '#FF7A7A' },
  { label: 'A', color: '#FFB86B' },
  { label: 'B', color: '#FFE066' },
  { label: 'C', color: '#8CE99A' },
  { label: 'D', color: '#74C0FC' },
];

export function colorName(color: string): string {
  const match = TIER_PALETTE.find((s) => s.color.toLowerCase() === color.toLowerCase());
  return match ? match.name : 'Custom color';
}
