import { forwardRef } from 'react';
import { StyleSheet, Text, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string | null;
  /** Shows "12/40" under the field when set. */
  showCount?: boolean;
}

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { label, error, hint, showCount, maxLength, value, style, multiline, ...rest },
  ref,
) {
  const helper = error ?? hint;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label} nativeID={`${label}-label`}>
        {label}
      </Text>
      <TextInput
        ref={ref}
        value={value}
        maxLength={maxLength}
        multiline={multiline}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint ?? undefined}
        placeholderTextColor={Colors.inkMuted}
        keyboardAppearance="dark"
        selectionColor={Colors.primary}
        style={[styles.input, multiline && styles.multiline, !!error && styles.inputError, style]}
        {...rest}
      />
      {(helper || showCount) && (
        <View style={styles.helperRow}>
          <Text
            style={[styles.helper, !!error && styles.errorText]}
            accessibilityLiveRegion={error ? 'polite' : 'none'}>
            {helper ?? ''}
          </Text>
          {showCount && maxLength ? (
            <Text style={styles.helper} importantForAccessibility="no">
              {(value ?? '').length}/{maxLength}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  label: { ...Type.label, color: Colors.ink },
  input: {
    ...Type.body,
    color: Colors.ink,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
  multiline: {
    minHeight: 140,
    textAlignVertical: 'top',
  },
  inputError: { borderColor: Colors.danger },
  helperRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  helper: { ...Type.small, color: Colors.inkMuted, flexShrink: 1 },
  errorText: { color: Colors.danger, fontWeight: '700' },
});
