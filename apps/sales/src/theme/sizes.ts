/** Fixed component dimensions from the prototype. */
export const sizes = {
  /** Smallest tappable height and width, per platform guidelines. */
  minTouchTarget: 44,
  /** Full-size buttons. */
  buttonHeight: 44,
  /** Small buttons. */
  buttonHeightSmall: 40,
  /** Filter chips. */
  chipHeight: 36,
  /** Text fields and search bars. */
  inputHeight: 48,
  /** Status tags. */
  tagHeight: 24,
  /** Round icon buttons. */
  iconButton: 40,
  iconSmall: 16,
  icon: 20,
  iconLarge: 24,
  borderWidth: 1,
  borderWidthThick: 2,
} as const;

export type SizeToken = keyof typeof sizes;
