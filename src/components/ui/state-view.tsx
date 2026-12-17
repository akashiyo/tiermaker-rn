import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing, Type } from '@/constants/theme';

interface StateViewProps {
  kind: 'loading' | 'empty' | 'error';
  emoji?: string;
  title: string;
  message?: string;
  actions?: ReactNode;
}

/** Centered loading / empty / error placeholder. */
export function StateView({ kind, emoji, title, message, actions }: StateViewProps) {
  return (
    <View style={styles.wrap} accessibilityLiveRegion={kind === 'error' ? 'assertive' : 'polite'}>
      {kind === 'loading' ? (
        <ActivityIndicator size="large" color={Colors.primary} accessibilityLabel="Chargement" />
      ) : (
        <Text style={styles.emoji} importantForAccessibility="no" accessibilityElementsHidden>
          {emoji ?? (kind === 'error' ? '⚠️' : '✨')}
        </Text>
      )}
      <Text style={[styles.title, kind === 'error' && { color: Colors.danger }]} accessibilityRole="header">
        {title}
      </Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.md,
  },
  emoji: { fontSize: 56 },
  title: { ...Type.title, color: Colors.ink, textAlign: 'center' },
  message: { ...Type.body, color: Colors.inkMuted, textAlign: 'center', maxWidth: 360 },
  actions: { marginTop: Spacing.md, gap: Spacing.md, alignSelf: 'stretch', maxWidth: 360, width: '100%', alignItems: 'stretch' },
});
