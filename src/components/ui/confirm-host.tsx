import { useEffect, useState, useSyncExternalStore } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';
import { confirmStore } from '@/lib/confirm';

import { Button } from './button';
import { Icon } from './icon';

/**
 * Renders the dialogs requested with `confirmAsync`. Mount one at the root,
 * plus one inside anything presented above it (modal screens, dialogs), with
 * `active` set while that container is visible: the most recently activated
 * host shows the dialog, so it always appears on top.
 */
export function ConfirmHost({ active = true }: { active?: boolean }) {
  const [hostId] = useState(confirmStore.allocateHostId);
  useEffect(() => {
    if (!active) return;
    confirmStore.activateHost(hostId);
    return () => confirmStore.deactivateHost(hostId);
  }, [active, hostId]);

  // Read everything from the snapshot (not from the store directly) so React
  // Compiler's memoization re-renders when a question arrives.
  const { request, last, topHost } = useSyncExternalStore(
    confirmStore.subscribe,
    confirmStore.getSnapshot,
    confirmStore.getSnapshot,
  );
  const visible = request !== null && topHost === hostId;
  // Keeps its content while the dialog fades out.
  const content = last;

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
              <Icon
                name={content.icon}
                size={26}
                color={content.destructive ? Colors.danger : Colors.primary}
              />
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {content.title}
            </Text>
            {content.message ? <Text style={styles.message}>{content.message}</Text> : null}
            {/* Stacked full-width buttons: long French labels never get cut off. */}
            <View style={styles.buttons}>
              <Button
                label={content.confirmText}
                variant={content.destructive ? 'destructive' : 'primary'}
                onPress={() => confirmStore.settle(true)}
              />
              <Button label={content.cancelText} variant="secondary" onPress={cancel} />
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
  title: { ...Type.title, color: Colors.ink, textAlign: 'center' },
  message: { ...Type.body, color: Colors.inkMuted, textAlign: 'center' },
  buttons: { gap: Spacing.sm, alignSelf: 'stretch', marginTop: Spacing.sm },
});
