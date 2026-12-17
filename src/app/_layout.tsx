import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ConfirmHost } from '@/components/ui/confirm-host';
import { APP_NAME } from '@/constants/app';
import { Colors } from '@/constants/theme';
import { TierListsProvider } from '@/state/tier-lists-context';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <TierListsProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerTransparent: false,
            headerStyle: { backgroundColor: Colors.background },
            headerShadowVisible: false,
            headerTintColor: Colors.primary,
            headerTitleStyle: { color: Colors.ink, fontWeight: '800' },
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ title: APP_NAME }} />
          <Stack.Screen name="new" options={{ title: 'Nouvelle tier list', presentation: 'modal' }} />
          <Stack.Screen name="list/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="list/[id]/items" options={{ title: 'Modifier les éléments' }} />
        </Stack>
        <ConfirmHost />
      </TierListsProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
});
