import { version } from 'expo/package.json';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { spacing, useTheme } from '@/theme';

export function WebBadge() {
  const theme = useTheme();

  return (
    <ThemedView style={styles.container}>
      <ThemedText variant="label" color="textMuted" style={styles.versionText}>
        v{version}
      </ThemedText>
      <Image
        source={
          theme.dark
            ? require('@/assets/images/expo-badge-white.png')
            : require('@/assets/images/expo-badge.png')
        }
        style={styles.badgeImage}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.huge,
    alignItems: 'center',
    gap: spacing.sm,
  },
  versionText: {
    textAlign: 'center',
  },
  badgeImage: {
    width: 123,
    aspectRatio: 123 / 24,
  },
});
