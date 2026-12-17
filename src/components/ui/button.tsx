import { Pressable, type PressableProps, StyleSheet, Text, type ViewStyle } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';

import { Icon, type IconName } from './icon';

/** `danger` is outlined (secondary destructive action); `destructive` is solid (confirms a deletion). */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'destructive';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  /** Optional leading icon. Hidden from screen readers. */
  icon?: IconName;
  size?: 'md' | 'sm';
  style?: ViewStyle;
}

export function Button({
  label,
  variant = 'primary',
  icon,
  size = 'md',
  style,
  disabled,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  const palette = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={size === 'sm' ? 6 : 0}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' && styles.small,
        { backgroundColor: pressed ? palette.pressed : palette.bg, borderColor: palette.border },
        variant === 'primary' && !disabled && styles.raised,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 20} color={palette.fg} /> : null}
      <Text style={[styles.text, size === 'sm' && styles.smallText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const VARIANTS: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: Colors.primary, pressed: Colors.primaryPressed, fg: Colors.onPrimary, border: Colors.primary },
  secondary: { bg: Colors.surfaceMuted, pressed: Colors.primarySoft, fg: Colors.ink, border: Colors.border },
  ghost: { bg: 'transparent', pressed: Colors.primarySoft, fg: Colors.primary, border: 'transparent' },
  danger: { bg: 'transparent', pressed: Colors.dangerSoft, fg: Colors.danger, border: Colors.danger },
  destructive: { bg: Colors.danger, pressed: Colors.dangerPressed, fg: Colors.onPrimary, border: Colors.danger },
};

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  small: {
    minHeight: 36,
    paddingHorizontal: Spacing.lg,
  },
  text: {
    ...Type.label,
    fontSize: 16,
    letterSpacing: 0.2,
  },
  smallText: {
    fontSize: 14,
  },
  // Soft violet glow under the main call-to-action.
  raised: {
    shadowColor: Colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
