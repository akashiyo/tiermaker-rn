import { Pressable, type PressableProps, StyleSheet, Text, type ViewStyle } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  /** Optional leading symbol, e.g. "+". Hidden from screen readers. */
  icon?: string;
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
        disabled && styles.disabled,
        style,
      ]}
      {...rest}>
      <Text
        style={[styles.text, size === 'sm' && styles.smallText, { color: palette.fg }]}
        numberOfLines={1}>
        {icon ? (
          <Text accessibilityElementsHidden importantForAccessibility="no">
            {icon}{' '}
          </Text>
        ) : null}
        {label}
      </Text>
    </Pressable>
  );
}

const VARIANTS: Record<ButtonVariant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: Colors.primary, pressed: Colors.primaryPressed, fg: Colors.onPrimary, border: Colors.primary },
  secondary: { bg: Colors.surfaceMuted, pressed: Colors.border, fg: Colors.ink, border: Colors.border },
  ghost: { bg: 'transparent', pressed: Colors.primarySoft, fg: Colors.primary, border: 'transparent' },
  danger: { bg: Colors.dangerSoft, pressed: 'rgba(255, 107, 107, 0.3)', fg: Colors.danger, border: Colors.danger },
};

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  small: {
    minHeight: 36,
    paddingHorizontal: Spacing.md,
  },
  text: {
    ...Type.label,
    fontSize: 16,
  },
  smallText: {
    fontSize: 14,
  },
  disabled: {
    opacity: 0.45,
  },
});
