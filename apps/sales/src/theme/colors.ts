import { palette } from './palette';

/**
 * Semantic colour roles. Components ask for a role ("textMuted", "dangerTint"),
 * never for a raw palette value, so each theme only has to fill in this shape.
 */
export type ColorRoles = {
  /** Screen background. */
  background: string;
  /** Grouped sections and quiet panels that sit on the background. */
  backgroundSubtle: string;
  /** Cards, sheets and list rows. */
  surface: string;
  /** Chips, segmented-control tracks, neutral tags and round icon buttons. */
  surfaceMuted: string;
  /** Text fields and search bars. */
  surfaceInput: string;

  textPrimary: string;
  /** Body copy and metadata. */
  textSecondary: string;
  /** Labels, captions, placeholders, footnotes and inactive tab labels. */
  textMuted: string;
  /**
   * Disabled text and decoration only (dots, separators, inactive icons).
   * About 2.5:1 on white, too faint for text people must read: placeholders,
   * footnotes and any other readable text use `textMuted`.
   */
  textFaint: string;
  /** Text on dark or brand fills. */
  textInverse: string;
  /** Brand-blue text: counts, links and emphasis. */
  textBrand: string;

  /** Card and list-row outlines. */
  border: string;
  /** Outlines of controls: secondary buttons, chips and text fields. */
  borderStrong: string;
  /** Hairlines between rows and facts inside a card. */
  divider: string;

  /** Primary action fill. Also the solid fallback of `gradients.primaryAction`. */
  primary: string;
  /** The one-pixel edge around a primary action. */
  primaryBorder: string;
  onPrimary: string;
  /** Secondary action fill. Also the solid fallback of `gradients.secondaryAction`. */
  secondary: string;
  onSecondary: string;

  /** Partnr blue: the order button, selected chips, brand badges. */
  brand: string;
  brandTint: string;
  onBrand: string;

  /** Partnr yellow: incentives, highlights and celebrations. */
  accent: string;
  accentTint: string;
  /** Readable gold text on white or on `accentTint`. */
  accentText: string;
  onAccent: string;

  success: string;
  successTint: string;
  warning: string;
  warningTint: string;
  danger: string;
  dangerTint: string;
  info: string;
  infoTint: string;
};

export type ColorRole = keyof ColorRoles;

export const lightColors = {
  background: palette.white,
  backgroundSubtle: palette.neutral50,
  surface: palette.white,
  surfaceMuted: palette.neutral100,
  surfaceInput: palette.neutral75,

  textPrimary: palette.neutral900,
  textSecondary: palette.neutral700,
  textMuted: palette.neutral500,
  textFaint: palette.neutral400,
  textInverse: palette.white,
  textBrand: palette.blue800,

  border: palette.neutral150,
  borderStrong: palette.neutral250,
  divider: palette.neutral200,

  primary: palette.neutral800,
  primaryBorder: palette.neutral550,
  onPrimary: palette.white,
  secondary: palette.white,
  onSecondary: palette.neutral900,

  brand: palette.blue800,
  brandTint: palette.blue100,
  onBrand: palette.white,

  accent: palette.yellow400,
  accentTint: palette.yellow100,
  accentText: palette.gold700,
  onAccent: palette.neutral900,

  success: palette.green600,
  successTint: palette.green50,
  warning: palette.orange700,
  warningTint: palette.orange50,
  danger: palette.red600,
  dangerTint: palette.red50,
  info: palette.blue600,
  infoTint: palette.blue50,
} as const satisfies ColorRoles;

/**
 * Gradients as CSS strings for the `experimental_backgroundImage` style.
 * Pair each with its solid fallback colour role on `backgroundColor`.
 */
export type GradientRoles = {
  primaryAction: string;
  secondaryAction: string;
  brandAction: string;
  screenHeader: string;
  highlight: string;
};

export type GradientRole = keyof GradientRoles;

export const lightGradients = {
  primaryAction: `radial-gradient(120% 160% at 50% 50%, ${palette.neutral950} 0%, ${palette.neutral800} 45%, ${palette.neutral710} 100%)`,
  secondaryAction: `radial-gradient(120% 170% at 50% 50%, ${palette.white} 0%, ${palette.neutral80} 55%, ${palette.neutral210} 100%)`,
  brandAction: `radial-gradient(120% 160% at 50% 30%, ${palette.blue550} 0%, ${palette.blue700} 45%, ${palette.blue800} 75%, ${palette.blue900} 100%)`,
  screenHeader: `linear-gradient(180deg, ${palette.blue125} 0%, ${palette.blue25} 41%, ${palette.white} 100%)`,
  highlight: `linear-gradient(110deg, ${palette.blue150} 0%, ${palette.blue20} 48%, ${palette.yellow75} 100%)`,
} as const satisfies GradientRoles;
