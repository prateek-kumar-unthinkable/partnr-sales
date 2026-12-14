import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useTheme } from './theme-provider';
import { themeNames, themes, type Theme, type ThemeName } from './themes';

type NamedStyles = { readonly [name: string]: ViewStyle | TextStyle | ImageStyle };

/**
 * Declares a component's styles from the theme, once, at module level:
 *
 * ```tsx
 * const useStyles = createStyles((theme) => ({
 *   card: { backgroundColor: theme.colors.surface, padding: theme.layout.cardPadding },
 * }));
 *
 * function Card() {
 *   const styles = useStyles();
 *   return <View style={styles.card} />;
 * }
 * ```
 *
 * Each theme's stylesheet is built when the module loads, so rendering only
 * picks one: no allocation per render and a stable style identity.
 */
export function createStyles<T extends NamedStyles>(
  factory: (theme: Theme) => T,
): () => T {
  const sheets = Object.fromEntries(
    themeNames.map((name) => [name, StyleSheet.create(factory(themes[name]))]),
  ) as Record<ThemeName, T>;

  return function useStyles() {
    return sheets[useTheme().name];
  };
}
