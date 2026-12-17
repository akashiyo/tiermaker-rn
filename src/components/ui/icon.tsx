import { SymbolView, type SymbolViewProps } from 'expo-symbols';
// The regular Material weight is the one expo-symbols always bundles: reuse it to avoid shipping a second ~1 MB font.
import regular from 'expo-symbols/androidWeights/regular';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

import { Colors } from '@/constants/theme';

/**
 * Every icon used in the app, by meaning. Each maps to an SF Symbol (iOS)
 * and a Material Symbol (Android and web), via expo-symbols.
 * Add an entry here rather than using emoji or text glyphs in the UI.
 */
const ICONS = {
  add: { ios: 'plus', android: 'add' },
  close: { ios: 'xmark', android: 'close' },
  edit: { ios: 'pencil', android: 'edit' },
  check: { ios: 'checkmark', android: 'check' },
  delete: { ios: 'trash', android: 'delete' },
  image: { ios: 'photo', android: 'image' },
  addImage: { ios: 'photo.badge.plus', android: 'add_photo_alternate' },
  search: { ios: 'magnifyingglass', android: 'search' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning' },
  question: { ios: 'questionmark', android: 'question_mark' },
  settings: { ios: 'gearshape.fill', android: 'settings' },
  chevronUp: { ios: 'chevron.up', android: 'keyboard_arrow_up' },
  chevronDown: { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  list: { ios: 'list.bullet', android: 'format_list_bulleted' },
  reset: { ios: 'arrow.counterclockwise', android: 'restart_alt' },
  trophy: { ios: 'trophy', android: 'trophy' },
  sparkles: { ios: 'sparkles', android: 'auto_awesome' },
  arrowForward: { ios: 'arrow.right', android: 'arrow_forward' },
  tag: { ios: 'number', android: 'tag' },
  filter: { ios: 'line.3.horizontal.decrease', android: 'filter_list' },
} as const satisfies Record<string, { ios: SFName; android: MaterialName }>;

type SymbolName = Exclude<SymbolViewProps['name'], string>;
type SFName = NonNullable<SymbolName['ios']>;
type MaterialName = NonNullable<SymbolName['android']>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}

/** Decorative icon (hidden from screen readers: label the control that contains it). */
export function Icon({ name, size = 20, color = Colors.ink, style }: IconProps) {
  const { ios, android } = ICONS[name];
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      size={size}
      tintColor={color}
      weight={{ ios: 'semibold', android: regular }}
      style={style}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    />
  );
}
