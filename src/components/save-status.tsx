import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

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
        <Icon name="warning" size={18} color={Colors.danger} />
        <Text style={styles.errorText} numberOfLines={2}>
          Impossible d’enregistrer vos dernières modifications.{saveError ? ` ${saveError}` : ''}
        </Text>
        <Button
          label="Réessayer"
          variant="destructive"
          size="sm"
          accessibilityLabel="Réessayer l’enregistrement"
          onPress={retrySave}
        />
      </View>
    );
  }

  const text = saveState === 'saving' ? 'Enregistrement…' : saveState === 'saved' ? 'Enregistré sur cet appareil' : 'Toutes les modifications sont enregistrées';
  return (
    <View style={styles.pill} accessibilityLiveRegion="polite">
      {saveState === 'saved' ? <Icon name="check" size={14} color={Colors.success} /> : null}
      <Text style={[styles.pillText, saveState === 'saved' && { color: Colors.success }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingVertical: 2, paddingHorizontal: Spacing.md },
  pillText: { ...Type.small, color: Colors.inkMuted },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  error: { backgroundColor: Colors.dangerSoft },
  errorText: { ...Type.small, color: Colors.danger, fontWeight: '700', flex: 1 },
});
