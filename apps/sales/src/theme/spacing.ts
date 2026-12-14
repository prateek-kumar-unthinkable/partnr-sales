/**
 * Spacing scale for `padding`, `gap` and insets. The prototype spaces on a
 * 2-point grid below 12 and a 4-point grid above it.
 */
export const spacing = {
  xxxs: 2,
  xxs: 4,
  xs: 6,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  xxl: 20,
  xxxl: 24,
  huge: 32,
  giant: 40,
} as const;

export type SpacingToken = keyof typeof spacing;

/** Layout rules built on the spacing scale. */
export const layout = {
  /** Left and right padding of every screen. */
  screenGutter: spacing.xl,
  /** Inner padding of a card. */
  cardPadding: spacing.xl,
  /** Space between cards in a list. */
  listGap: spacing.md,
  /** Space between sections of a screen. */
  sectionGap: spacing.xxxl,
} as const;
