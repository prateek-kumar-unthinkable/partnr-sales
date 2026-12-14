/** Corner radii. Pair every radius with `borderCurve: 'continuous'`. */
export const radii = {
  /** Status tags and badges. */
  xs: 6,
  /** Cards, list rows and sheets. */
  sm: 8,
  /** Buttons and chips. */
  md: 10,
  /** Text fields and search bars. */
  lg: 12,
  /** The bottom bar and large floating panels. */
  xl: 20,
  /** Pills and circles: half of any height this app uses. */
  pill: 999,
} as const;

export type RadiusToken = keyof typeof radii;
