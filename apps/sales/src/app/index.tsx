import * as Device from 'expo-device';
import { Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedIcon } from '@/components/animated-icon';
import { HintRow } from '@/components/hint-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth } from '@/constants/layout';
import { radii, spacing } from '@/theme';

function getDevMenuHint() {
  if (Platform.OS === 'web') {
    return <ThemedText variant="body">use browser devtools</ThemedText>;
  }
  if (Device.isDevice) {
    return (
      <ThemedText variant="body">
        shake device or press <ThemedText variant="label">m</ThemedText> in terminal
      </ThemedText>
    );
  }
  const shortcut = Platform.OS === 'android' ? 'cmd+m (or ctrl+m)' : 'cmd+d';
  return (
    <ThemedText variant="body">
      press <ThemedText variant="label">{shortcut}</ThemedText>
    </ThemedText>
  );
}

export default function HomeScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.heroSection}>
          <AnimatedIcon />
          <ThemedText variant="title" style={styles.title}>
            Welcome to&nbsp;Expo
          </ThemedText>
        </ThemedView>

        <ThemedText variant="label" style={styles.code}>
          get started
        </ThemedText>

        <ThemedView background="surfaceMuted" style={styles.stepContainer}>
          <HintRow
            title="Try editing"
            hint={<ThemedText variant="label">src/app/index.tsx</ThemedText>}
          />
          <HintRow title="Dev tools" hint={getDevMenuHint()} />
          <HintRow
            title="Fresh start"
            hint={<ThemedText variant="label">npm run reset-project</ThemedText>}
          />
        </ThemedView>

        {Platform.OS === 'web' && <WebBadge />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.xl,
    paddingBottom: BottomTabInset + spacing.xl,
    maxWidth: MaxContentWidth,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: spacing.xxxl,
    gap: spacing.xxxl,
  },
  title: {
    textAlign: 'center',
  },
  code: {
    textTransform: 'uppercase',
  },
  stepContainer: {
    gap: spacing.xl,
    alignSelf: 'stretch',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
    borderRadius: radii.xl,
  },
});
