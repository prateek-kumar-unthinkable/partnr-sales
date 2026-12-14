/**
 * Shadows as CSS strings for the `boxShadow` style, which React Native draws
 * the same way on iOS and Android.
 */
export type ShadowRoles = {
  /** Resting cards and list rows. */
  card: string;
  /** Small inner panels inside a card. */
  subtle: string;
  /** Primary action buttons: a soft drop and an inner top highlight. */
  primaryAction: string;
  /** Round floating icon buttons over content. */
  floating: string;
  /** Dialogs and celebration cards. */
  overlay: string;
};

export type ShadowRole = keyof ShadowRoles;

export const lightShadows = {
  card: '0px 1px 2px 0px rgba(17, 19, 24, 0.03), 0px 8px 20px -16px rgba(17, 19, 24, 0.18)',
  subtle: '0px 2px 6px 0px rgba(0, 0, 0, 0.04)',
  primaryAction: '0px 6px 16px -10px rgba(0, 0, 0, 0.6), inset 0px 1px 0px 0px rgba(255, 255, 255, 0.12)',
  floating: '0px 8px 20px -12px rgba(36, 80, 163, 0.35)',
  overlay: '0px 18px 40px -24px rgba(10, 20, 50, 0.35)',
} as const satisfies ShadowRoles;
