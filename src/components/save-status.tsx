import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { useTierLists } from '@/state/tier-lists-context';

/**
 * Small autosave indicator. Turns into a red banner with "Retry" when
 * writing to device storage fails, so unsaved edits are never hidden.
 */
export function SaveStatus() {
  const { saveState, saveError, retrySave } = useTierLists();

  if (saveState === 'error') {
    return (
      <View style={[styles.banner, styles.error]} accessibilityLiveRegion="assertive" accessibilityRole="alert">
        <Text style={styles.errorText} numberOfLines={2}>
          ⚠️ Couldn’t save your latest changes.{saveError ? ` ${saveError}` : ''}
        </Text>
        <Pressable
          onPress={retrySave}
          accessibilityRole="button"
          accessibilityLabel="Retry saving"
          hitSlop={8}
          style={({ pressed }) => [styles.retry, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const text = saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? '✓ Saved on this device' : 'All changes saved';
  return (
    <View style={styles.pill} accessibilityLiveRegion="polite">
      <Text style={[styles.pillText, saveState === 'saved' && { color: Colors.success }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'center', paddingVertical: 2, paddingHorizontal: Spacing.md },
  pillText: { ...Type.small, color: Colors.inkMuted },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  error: { backgroundColor: Colors.dangerSoft },
  errorText: { ...Type.small, color: Colors.danger, fontWeight: '700', flex: 1 },
  retry: { backgroundColor: Colors.danger, borderRadius: Radius.pill, paddingHorizontal: Spacing.md, paddingVertical: 6 },
  retryText: { ...Type.label, color: Colors.onPrimary },
});
