import { View, type ViewProps } from 'react-native';

import { createStyles, type ColorRole } from '@/theme';

export type ThemedViewProps = ViewProps & {
  /** A colour role for the background. Defaults to `background`. */
  background?: ColorRole;
};

export function ThemedView({ style, background = 'background', ...rest }: ThemedViewProps) {
  const backgrounds = useBackgroundStyles();

  return <View style={[backgrounds[background], style]} {...rest} />;
}

const useBackgroundStyles = createStyles(
  (theme) =>
    Object.fromEntries(
      Object.entries(theme.colors).map(([role, color]) => [role, { backgroundColor: color }]),
    ) as Record<ColorRole, { backgroundColor: string }>,
);
