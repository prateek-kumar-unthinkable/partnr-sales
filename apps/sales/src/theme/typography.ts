import type { TextStyle } from 'react-native';

/**
 * Urbanist, embedded at build time by the `expo-font` config plugin in
 * `app.json`. Android registers the family by this name in an XML font
 * resource; iOS reads the same name from the font files. `fontWeight` picks
 * the face.
 *
 * Urbanist has no Devanagari or rupee (₹) glyphs. Both platforms draw those
 * characters with the system font, so Hindi text needs no extra handling.
 */
export const fontFamily = {
  sans: 'Urbanist',
} as const;

/**
 * The only two weights the app bundles. The prototype also uses 300, 500,
 * 600 and 800: 300 and 500 map to regular, 600 and 800 map to bold.
 */
export const fontWeight = {
  regular: '400',
  bold: '700',
} as const;

export type FontWeight = keyof typeof fontWeight;
export type FontWeightValue = (typeof fontWeight)[FontWeight];

/**
 * Every font size is even and at least 12. The prototype's odd and half
 * sizes map to the nearest even size (13.5 → 14, 12.5 → 12, 17 → 18).
 */
export type FontSize = 12 | 14 | 16 | 18 | 20 | 24 | 26 | 40;

/** Line heights are even too. */
export type LineHeight = 16 | 18 | 20 | 22 | 24 | 30 | 44;

/** Digits of equal width, so counts and money line up and do not jitter. */
const TABULAR_NUMBERS: TextStyle['fontVariant'] = ['tabular-nums'];

export type TypographyVariantStyle = {
  fontFamily: (typeof fontFamily)[keyof typeof fontFamily];
  fontWeight: FontWeightValue;
  fontSize: FontSize;
  lineHeight: LineHeight;
  letterSpacing: number;
  textTransform?: TextStyle['textTransform'];
  fontVariant?: TextStyle['fontVariant'];
};

/**
 * The type scale. Text gets its size and weight only from a variant: raw
 * `fontSize`, `fontWeight` and `fontFamily` outside `src/theme` fail lint.
 * Line heights are the prototype's 1.3 to 1.45 ratios, rounded to even points.
 */
export const typography = {
  /** Hero numbers: earnings and performance totals. */
  display: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
    fontVariant: TABULAR_NUMBERS,
  },
  /** Stat-tile numbers: order counts, KPIs. */
  metric: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.26,
    fontVariant: TABULAR_NUMBERS,
  },
  /** Screen titles. */
  title: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.24,
  },
  /** Sub-screen headers and card titles: a mechanic or shop name. */
  heading: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.18,
  },
  /** Text-field input and roomy list rows. */
  bodyLarge: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.regular,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  body: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodyStrong: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  /** Button and chip labels. */
  button: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  /** Secondary lines: area, time, order id, tab labels. */
  caption: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.regular,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0,
  },
  /** Form labels and status tags. */
  label: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
  },
  /** Section headers: "OVERVIEW", "NEEDS ATTENTION". */
  sectionLabel: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 1.12,
    textTransform: 'uppercase',
  },
  /** Small uppercase kickers, ribbons and stat labels: "LAST VISITED". */
  overline: {
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.bold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
  },
} as const satisfies Record<string, TypographyVariantStyle>;

export type TypographyVariant = keyof typeof typography;
