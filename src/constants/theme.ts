import { Platform } from 'react-native';

/**
 * App-wide design tokens. Change colors here to restyle the whole app.
 * (Tier colors live in ./tiers.ts.)
 *
 * Look: dark "tier table" style — near-black page, black grid lines between
 * rows, pastel tier labels with black text, square item tiles.
 */
export const Colors = {
  background: '#1A1A17',
  surface: '#262624',
  surfaceMuted: '#30302D',
  border: '#3D3D39',
  ink: '#F2F2F0',
  inkMuted: '#A6A69E',
  /** Accent: soft violet, readable on the warm dark background. */
  primary: '#A78BFA',
  primaryPressed: '#8E6FF2',
  /** Dark text on the light accent (contrast ≈ 7:1). */
  onPrimary: '#17141F',
  primarySoft: 'rgba(167, 139, 250, 0.16)',
  danger: '#FF6B6B',
  dangerPressed: '#E85C5C',
  dangerSoft: 'rgba(255, 107, 107, 0.16)',
  success: '#7BD88F',
  warning: '#FFC46B',
  /** Text drawn on top of tier colors (all palette swatches are light). */
  tierInk: '#000000',
  /** Grid lines between tier rows and around the table. */
  grid: '#000000',
  /** Background of the item area of a tier row. */
  rowBackground: '#1A1A17',
  /** Per-row control column (settings, move up, move down). */
  controls: '#000000',
  controlsInk: '#E6E6E6',
  /** Drop-target highlight. */
  dropHighlight: '#FFFFFF',
  dropTint: 'rgba(255, 255, 255, 0.08)',
  /** Item tiles. */
  tile: '#F2F2F2',
  tileInk: '#111111',
  overlay: 'rgba(0, 0, 0, 0.72)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/**
 * Corner radii, used consistently: `sm` badges, `md` inputs and small tiles,
 * `lg` cards and dialogs, `pill` every button. (Item tiles and the tier table
 * stay square on purpose: that's the "tier table" look.)
 */
export const Radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

/** Item tile edge length (tiles are square). */
export const TILE_SIZE = 72;
/** Tier label column width / minimum row height. */
export const TIER_LABEL_WIDTH = 84;
export const ROW_MIN_HEIGHT = 84;

export const Type = {
  hero: { fontSize: 28, fontWeight: '800' },
  title: { fontSize: 20, fontWeight: '800' },
  heading: { fontSize: 16, fontWeight: '800' },
  body: { fontSize: 16, fontWeight: '500' },
  label: { fontSize: 14, fontWeight: '700' },
  small: { fontSize: 13, fontWeight: '500' },
} as const;

export const Shadow = Platform.select({
  web: { boxShadow: '0 2px 10px rgba(0,0,0,0.5)' },
  default: {
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
});

/** Content max width so the layout stays comfortable on tablets/web. */
export const MaxContentWidth = 720;
