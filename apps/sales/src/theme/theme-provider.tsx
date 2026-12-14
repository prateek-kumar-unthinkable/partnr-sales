import { ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { createContext, use, type PropsWithChildren } from 'react';

import { themes, type Theme } from './themes';

const ThemeContext = createContext<Theme>(themes.light);

/**
 * Provides the app theme to components and to Expo Router's navigators.
 * Mount it once, at the root layout.
 */
export function ThemeProvider({ children }: PropsWithChildren) {
  // Light only for now. A dark theme would be chosen here from the colour
  // scheme, and nothing below this provider would change.
  const theme = themes.light;

  return (
    <ThemeContext value={theme}>
      <NavigationThemeProvider value={theme.navigation}>{children}</NavigationThemeProvider>
    </ThemeContext>
  );
}

/** The active theme: colours, type, spacing, radii, shadows and motion. */
export function useTheme(): Theme {
  return use(ThemeContext);
}
