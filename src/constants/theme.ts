import { Platform } from 'react-native';

/**
 * App-wide design tokens. Change colors here to restyle the whole app.
 * (Tier colors live in ./tiers.ts.)
 */
export const Colors = {
  background: '#FFF7EE',
  surface: '#FFFFFF',
  surfaceMuted: '#F6EEE4',
  border: '#EADFD2',
  ink: '#211B33',
  inkMuted: '#6A6280',
  primary: '#6A4BF0',
  primaryPressed: '#5638D6',
  onPrimary: '#FFFFFF',
  primarySoft: '#ECE7FF',
  danger: '#D6336C',
  dangerSoft: '#FFE3EC',
  success: '#2B8A3E',
  warning: '#B35C00',
  /** Text drawn on top of tier colors (all palette swatches are light). */
  tierInk: '#211B33',
  /** Drop-target highlight. */
  dropHighlight: '#6A4BF0',
  chip: '#FFFFFF',
  chipBorder: '#DDD2C4',
  overlay: 'rgba(33, 27, 51, 0.45)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;

export const FontFamily = Platform.select({
  ios: 'ui-rounded',
  default: undefined,
});

export const Type = {
  hero: { fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: '800' },
  heading: { fontSize: 17, fontWeight: '800' },
  body: { fontSize: 16, fontWeight: '500' },
  label: { fontSize: 14, fontWeight: '700' },
  small: { fontSize: 13, fontWeight: '500' },
} as const;

export const Shadow = Platform.select({
  web: { boxShadow: '0 2px 10px rgba(33,27,51,0.08)' },
  default: {
    shadowColor: '#211B33',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
});

/** Content max width so the layout stays comfortable on tablets/web. */
export const MaxContentWidth = 720;
