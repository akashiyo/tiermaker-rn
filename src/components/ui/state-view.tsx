import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Type } from '@/constants/theme';

import { Icon, type IconName } from './icon';

interface StateViewProps {
  kind: 'loading' | 'empty' | 'error';
  icon?: IconName;
  title: string;
  message?: string;
  actions?: ReactNode;
}

/** Centered loading / empty / error placeholder. */
export function StateView({ kind, icon, title, message, actions }: StateViewProps) {
  return (
    <View style={styles.wrap} accessibilityLiveRegion={kind === 'error' ? 'assertive' : 'polite'}>
      {kind === 'loading' ? (
        <ActivityIndicator size="large" color={Colors.primary} accessibilityLabel="Chargement" />
      ) : (
        <View style={[styles.iconWrap, { backgroundColor: kind === 'error' ? Colors.dangerSoft : Colors.primarySoft }]}>
          <Icon
            name={icon ?? (kind === 'error' ? 'warning' : 'sparkles')}
            size={36}
            color={kind === 'error' ? Colors.danger : Colors.primary}
          />
        </View>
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
  iconWrap: { width: 80, height: 80, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  title: { ...Type.title, color: Colors.ink, textAlign: 'center' },
  message: { ...Type.body, color: Colors.inkMuted, textAlign: 'center', maxWidth: 360 },
  actions: { marginTop: Spacing.md, gap: Spacing.md, alignSelf: 'stretch', maxWidth: 360, width: '100%', alignItems: 'stretch' },
});
