import type { TierPreset } from '../lib/types.ts';

/**
 * Named swatches offered in the row settings dialog. Names are shown to
 * screen readers so color is never the only cue. All swatches are light
 * pastels so black label text (`Colors.tierInk`) stays readable.
 */
export const TIER_PALETTE: readonly { name: string; color: string }[] = [
  { name: 'Rouge', color: '#FF7F7F' },
  { name: 'Orange', color: '#FFBF7F' },
  { name: 'Doré', color: '#FFDF7F' },
  { name: 'Jaune', color: '#FFFF7F' },
  { name: 'Citron vert', color: '#BFFF7F' },
  { name: 'Vert', color: '#7FFF7F' },
  { name: 'Cyan', color: '#7FFFFF' },
  { name: 'Ciel', color: '#7FBFFF' },
  { name: 'Bleu', color: '#7F7FFF' },
  { name: 'Rose', color: '#FF7FFF' },
  { name: 'Violet', color: '#BF7FBF' },
  { name: 'Gris', color: '#CFCFCF' },
];

/** Tiers every new list starts with. Edit to change the defaults. */
export const DEFAULT_TIERS: readonly TierPreset[] = [
  { label: 'S', color: '#FF7F7F' },
  { label: 'A', color: '#FFBF7F' },
  { label: 'B', color: '#FFDF7F' },
  { label: 'C', color: '#FFFF7F' },
  { label: 'D', color: '#BFFF7F' },
];

export function colorName(color: string): string {
  const match = TIER_PALETTE.find((s) => s.color.toLowerCase() === color.toLowerCase());
  return match ? match.name : 'Couleur personnalisée';
}
