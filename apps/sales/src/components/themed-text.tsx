import { Text, type TextProps } from 'react-native';

import { createStyles, type ColorRole, type TypographyVariant } from '@/theme';

export type ThemedTextProps = TextProps & {
  /** A step of the type scale. Defaults to `body`. */
  variant?: TypographyVariant;
  /** A colour role. Defaults to `textPrimary`. */
  color?: ColorRole;
};

export function ThemedText({
  style,
  variant = 'body',
  color = 'textPrimary',
  ...rest
}: ThemedTextProps) {
  const variants = useVariantStyles();
  const colors = useColorStyles();

  return <Text style={[variants[variant], colors[color], style]} {...rest} />;
}

const useVariantStyles = createStyles((theme) => theme.typography);

const useColorStyles = createStyles(
  (theme) =>
    Object.fromEntries(
      Object.entries(theme.colors).map(([role, color]) => [role, { color }]),
    ) as Record<ColorRole, { color: string }>,
);
