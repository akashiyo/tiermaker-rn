import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { normalizeLabel } from '@/lib/validation';

import { Button } from './button';
import { TextField } from './text-field';

export interface PromptFormProps {
  label: string;
  initialValue: string;
  maxLength: number;
  confirmLabel?: string;
  placeholder?: string;
  autoFocus?: boolean;
  /** Returns an error message, or null when the value is acceptable. */
  validate: (value: string) => string | null;
  onSubmit: (value: string) => void;
  onCancel?: () => void;
  /** Reports whether the text differs from `initialValue` (for discard guards). */
  onDirtyChange?: (dirty: boolean) => void;
}

/** A single text field with Save/Cancel, used inside sheets. */
export function PromptForm({
  label,
  initialValue,
  maxLength,
  confirmLabel = 'Enregistrer',
  placeholder,
  autoFocus = true,
  validate,
  onSubmit,
  onCancel,
  onDirtyChange,
}: PromptFormProps) {
  const [value, setValue] = useState(initialValue);
  const [touched, setTouched] = useState(false);
  const error = validate(value);
  const dirty = normalizeLabel(value) !== normalizeLabel(initialValue);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const submit = () => {
    setTouched(true);
    if (error) return;
    onDirtyChange?.(false);
    onSubmit(normalizeLabel(value));
  };

  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        value={value}
        onChangeText={(t) => {
          setValue(t);
          setTouched(true);
        }}
        maxLength={maxLength}
        showCount
        autoFocus={autoFocus}
        placeholder={placeholder}
        returnKeyType="done"
        onSubmitEditing={submit}
        error={touched ? error : null}
      />
      <View style={styles.buttons}>
        {onCancel ? <Button label="Annuler" variant="secondary" onPress={onCancel} style={styles.flex} /> : null}
        <Button label={confirmLabel} onPress={submit} disabled={touched && !!error} style={styles.flex} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.lg },
  buttons: { flexDirection: 'row', gap: Spacing.md },
  flex: { flex: 1 },
});
