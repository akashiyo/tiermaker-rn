import { useEffect, useState, useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { confirmStore } from '@/lib/confirm';

import { Button } from './button';

/**
 * Renders the dialogs requested with `confirmAsync`. Mount one at the root,
 * plus one inside anything presented natively above it (modal screens,
 * dialogs): only the most recently mounted host shows the dialog.
 */
export function ConfirmHost() {
  const [hostId] = useState(confirmStore.allocateHostId);
  useEffect(() => {
    confirmStore.registerHost(hostId);
    return () => confirmStore.unregisterHost(hostId);
  }, [hostId]);

  useSyncExternalStore(confirmStore.subscribe, confirmStore.getVersion, confirmStore.getVersion);
  const request = confirmStore.getRequest();
  const visible = request !== null && confirmStore.topHost() === hostId;
  // Keeps its content while the dialog fades out.
  const content = confirmStore.getLastRequest();

  const cancel = () => confirmStore.settle(false);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cancel} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={cancel}
          accessibilityRole="button"
          accessibilityLabel={content?.cancelText ?? 'Annuler'}
        >
          <View style={styles.backdrop} />
        </Pressable>
        {content ? (
          <View style={styles.dialog} accessibilityViewIsModal accessibilityRole="alert">
            <View
              style={[styles.icon, { backgroundColor: content.destructive ? Colors.dangerSoft : Colors.primarySoft }]}
              importantForAccessibility="no-hide-descendants"
            >
              <Text style={[styles.iconText, { color: content.destructive ? Colors.danger : Colors.primary }]}>
                {content.destructive ? '!' : '?'}
              </Text>
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {content.title}
            </Text>
            {content.message ? <Text style={styles.message}>{content.message}</Text> : null}
            <View style={styles.buttons}>
              <Button label={content.cancelText} variant="secondary" onPress={cancel} style={styles.flex} />
              <Button
                label={content.confirmText}
                variant={content.destructive ? 'destructive' : 'primary'}
                onPress={() => confirmStore.settle(true)}
                style={styles.flex}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.lg },
  backdrop: { flex: 1, backgroundColor: Colors.overlay },
  dialog: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.md,
    alignItems: 'center',
  },
  icon: { width: 52, height: 52, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 26, fontWeight: '900' },
  title: { ...Type.title, color: Colors.ink, textAlign: 'center' },
  message: { ...Type.body, color: Colors.inkMuted, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: Spacing.md, alignSelf: 'stretch', marginTop: Spacing.sm },
  flex: { flex: 1 },
});
