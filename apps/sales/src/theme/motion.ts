/**
 * Motion timing from the prototype. Durations are in milliseconds. Easings are
 * cubic-bezier control points, ready for `Easing.bezier(...motion.easing.out)`
 * in Reanimated or `cubic-bezier()` in CSS transitions.
 */
export const duration = {
  /** Press feedback. */
  instant: 140,
  /** Colour and opacity changes. */
  fast: 160,
  /** Small layout changes: a chip selecting, a row expanding. */
  base: 200,
  /** Sheets and panels entering. */
  slow: 260,
  /** Progress fills and celebrations. */
  emphasis: 700,
} as const;

export type DurationToken = keyof typeof duration;

type CubicBezier = readonly [x1: number, y1: number, x2: number, y2: number];

export const easing = {
  /** CSS `ease`. */
  standard: [0.25, 0.1, 0.25, 1],
  /** Fast start, long settle: the default for things entering. */
  out: [0.23, 1, 0.32, 1],
  /** Moving between two resting places. */
  inOut: [0.45, 0, 0.15, 1],
  /** Bottom sheets and drawers. */
  drawer: [0.32, 0.72, 0, 1],
} as const satisfies Record<string, CubicBezier>;

export type EasingToken = keyof typeof easing;

export const motion = { duration, easing } as const;
