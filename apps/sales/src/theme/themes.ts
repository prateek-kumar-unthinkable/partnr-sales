import type { Theme as NavigationTheme } from 'expo-router';

import { lightColors, lightGradients, type ColorRoles, type GradientRoles } from './colors';
import { motion } from './motion';
import { radii } from './radii';
import { lightShadows, type ShadowRoles } from './shadows';
import { sizes } from './sizes';
import { layout, spacing } from './spacing';
import { fontFamily, fontWeight, typography } from './typography';

/**
 * Only a light theme exists: the prototype has no dark design. To add one,
 * add its name here, fill in a `Theme` for it below and pick it in
 * `ThemeProvider`. Call sites read roles, so none of them change.
 */
export type ThemeName = 'light';

export type Theme = {
  name: ThemeName;
  /** Tells the system and the navigation library whether the theme is dark. */
  dark: boolean;
  colors: ColorRoles;
  gradients: GradientRoles;
  shadows: ShadowRoles;
  typography: typeof typography;
  spacing: typeof spacing;
  layout: typeof layout;
  radii: typeof radii;
  sizes: typeof sizes;
  motion: typeof motion;
  /** The same theme in the shape Expo Router's navigators expect. */
  navigation: NavigationTheme;
};

function navigationThemeFor(colors: ColorRoles, dark: boolean): NavigationTheme {
  return {
    dark,
    colors: {
      primary: colors.brand,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      notification: colors.danger,
    },
    fonts: {
      regular: { fontFamily: fontFamily.sans, fontWeight: fontWeight.regular },
      medium: { fontFamily: fontFamily.sans, fontWeight: fontWeight.regular },
      bold: { fontFamily: fontFamily.sans, fontWeight: fontWeight.bold },
      heavy: { fontFamily: fontFamily.sans, fontWeight: fontWeight.bold },
    },
  };
}

const LIGHT_IS_DARK = false;

export const lightTheme: Theme = {
  name: 'light',
  dark: LIGHT_IS_DARK,
  colors: lightColors,
  gradients: lightGradients,
  shadows: lightShadows,
  typography,
  spacing,
  layout,
  radii,
  sizes,
  motion,
  navigation: navigationThemeFor(lightColors, LIGHT_IS_DARK),
};

export const themes = {
  light: lightTheme,
} as const satisfies Record<ThemeName, Theme>;

export const themeNames = Object.keys(themes) as ThemeName[];
