import { Pressable, type PressableProps, StyleSheet, type ViewStyle } from 'react-native';

import { Colors, Radius } from '@/constants/theme';

import { Icon, type IconName } from './icon';

export type IconButtonVariant = 'default' | 'accent' | 'danger' | 'overlay' | 'dangerSolid';

interface IconButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  /** Hidden from screen readers: pass accessibilityLabel. */
  icon: IconName;
  accessibilityLabel: string;
  variant?: IconButtonVariant;
  /** Diameter in px. Defaults to 44 (minimum comfortable touch target). */
  size?: number;
  style?: ViewStyle;
}

const PALETTE: Record<IconButtonVariant, { bg: string; pressed: string; fg: string }> = {
  default: { bg: 'transparent', pressed: Colors.surfaceMuted, fg: Colors.inkMuted },
  accent: { bg: 'transparent', pressed: Colors.primarySoft, fg: Colors.primary },
  danger: { bg: 'transparent', pressed: Colors.dangerSoft, fg: Colors.danger },
  overlay: { bg: 'rgba(0, 0, 0, 0.65)', pressed: Colors.danger, fg: '#FFFFFF' },
  dangerSolid: { bg: Colors.danger, pressed: Colors.dangerPressed, fg: Colors.onPrimary },
};

/** Round icon-only button, used for close / rename / delete controls everywhere. */
export function IconButton({ icon, variant = 'default', size = 44, style, hitSlop, ...rest }: IconButtonProps) {
  const palette = PALETTE[variant];
  // Keep the touch area at least 44 px even for small visual sizes.
  const slop = hitSlop ?? Math.max(0, Math.ceil((44 - size) / 2));
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={slop}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, backgroundColor: pressed ? palette.pressed : palette.bg },
        pressed && styles.pressed,
        style,
      ]}
      {...rest}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={palette.fg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.94 }] },
});
