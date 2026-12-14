import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExternalLink } from '@/components/external-link';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Collapsible } from '@/components/ui/collapsible';
import { WebBadge } from '@/components/web-badge';
import { BottomTabInset, MaxContentWidth } from '@/constants/layout';
import { radii, spacing, useTheme } from '@/theme';

export default function TabTwoScreen() {
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + spacing.xl,
  };
  const theme = useTheme();

  const contentPlatformStyle = Platform.select({
    android: {
      paddingTop: insets.top,
      paddingLeft: insets.left,
      paddingRight: insets.right,
      paddingBottom: insets.bottom,
    },
    web: {
      paddingTop: spacing.giant,
      paddingBottom: spacing.xxxl,
    },
  });

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.colors.background }]}
      contentInset={insets}
      contentContainerStyle={[styles.contentContainer, contentPlatformStyle]}>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.titleContainer}>
          <ThemedText variant="title">Explore</ThemedText>
          <ThemedText style={styles.centerText} color="textMuted">
            This starter app includes example{'\n'}code to help you get started.
          </ThemedText>

          <ExternalLink href="https://docs.expo.dev" asChild>
            <Pressable style={({ pressed }) => pressed && styles.pressed}>
              <ThemedView background="surfaceMuted" style={styles.linkButton}>
                <ThemedText variant="body">Expo documentation</ThemedText>
                <SymbolView
                  tintColor={theme.colors.textPrimary}
                  name={{ ios: 'arrow.up.right.square', android: 'link', web: 'link' }}
                  size={12}
                />
              </ThemedView>
            </Pressable>
          </ExternalLink>
        </ThemedView>

        <ThemedView style={styles.sectionsWrapper}>
          <Collapsible title="File-based routing">
            <ThemedText variant="body">
              This app has two screens: <ThemedText variant="label">src/app/index.tsx</ThemedText> and{' '}
              <ThemedText variant="label">src/app/explore.tsx</ThemedText>
            </ThemedText>
            <ThemedText variant="body">
              The layout file in <ThemedText variant="label">src/app/_layout.tsx</ThemedText> sets up
              the tab navigator.
            </ThemedText>
            <ExternalLink href="https://docs.expo.dev/router/introduction">
              <ThemedText variant="bodyStrong" color="textBrand">Learn more</ThemedText>
            </ExternalLink>
          </Collapsible>

          <Collapsible title="Android, iOS, and web support">
            <ThemedView background="surfaceMuted" style={styles.collapsibleContent}>
              <ThemedText variant="body">
                You can open this project on Android, iOS, and the web. To open the web version,
                press <ThemedText variant="bodyStrong">w</ThemedText> in the terminal running this
                project.
              </ThemedText>
              <Image
                source={require('@/assets/images/tutorial-web.png')}
                style={styles.imageTutorial}
              />
            </ThemedView>
          </Collapsible>

          <Collapsible title="Images">
            <ThemedText variant="body">
              For static images, you can use the <ThemedText variant="label">@2x</ThemedText> and{' '}
              <ThemedText variant="label">@3x</ThemedText> suffixes to provide files for different
              screen densities.
            </ThemedText>
            <Image source={require('@/assets/images/react-logo.png')} style={styles.imageReact} />
            <ExternalLink href="https://reactnative.dev/docs/images">
              <ThemedText variant="bodyStrong" color="textBrand">Learn more</ThemedText>
            </ExternalLink>
          </Collapsible>

          <Collapsible title="Light and dark mode components">
            <ThemedText variant="body">
              This template has light and dark mode support. The{' '}
              <ThemedText variant="label">useColorScheme()</ThemedText> hook lets you inspect what the
              user&apos;s current color scheme is, and so you can adjust UI colors accordingly.
            </ThemedText>
            <ExternalLink href="https://docs.expo.dev/develop/user-interface/color-themes/">
              <ThemedText variant="bodyStrong" color="textBrand">Learn more</ThemedText>
            </ExternalLink>
          </Collapsible>

          <Collapsible title="Animations">
            <ThemedText variant="body">
              This template includes an example of an animated component. The{' '}
              <ThemedText variant="label">src/components/ui/collapsible.tsx</ThemedText> component uses
              the powerful <ThemedText variant="label">react-native-reanimated</ThemedText> library to
              animate opening this hint.
            </ThemedText>
          </Collapsible>
        </ThemedView>
        {Platform.OS === 'web' && <WebBadge />}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  container: {
    maxWidth: MaxContentWidth,
    flexGrow: 1,
  },
  titleContainer: {
    gap: spacing.xl,
    alignItems: 'center',
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.giant,
  },
  centerText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  linkButton: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    justifyContent: 'center',
    gap: spacing.xxs,
    alignItems: 'center',
  },
  sectionsWrapper: {
    gap: spacing.huge,
    paddingHorizontal: spacing.xxxl,
    paddingTop: spacing.xl,
  },
  collapsibleContent: {
    alignItems: 'center',
  },
  imageTutorial: {
    width: '100%',
    aspectRatio: 296 / 171,
    borderRadius: radii.lg,
    marginTop: spacing.sm,
  },
  imageReact: {
    width: 100,
    height: 100,
    alignSelf: 'center',
  },
});
