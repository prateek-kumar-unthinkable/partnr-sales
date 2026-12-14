/**
 * Raw colour values taken from the rendered prototype. Components never use
 * these directly: they read semantic roles from `colors.ts` through the theme,
 * so a palette change or a dark theme never touches a call site.
 */
export const palette = {
  white: '#ffffff',
  black: '#000000',

  neutral50: '#f6f7f9',
  neutral75: '#f4f6f9',
  neutral100: '#f1f3f6',
  neutral150: '#e9ecf1',
  neutral200: '#e5e7eb',
  neutral250: '#e1e3e8',
  neutral400: '#9ca3af',
  neutral500: '#6b7280',
  neutral550: '#5a5e68',
  neutral700: '#3b3f48',
  neutral800: '#1c1f27',
  neutral900: '#111318',

  blue50: '#eef3fd',
  blue100: '#eaf0fc',
  blue500: '#3b6fd6',
  blue600: '#2450a3',
  blue700: '#1d4590',
  blue800: '#163a7f',
  blue900: '#0f2b61',

  yellow100: '#fff0c7',
  yellow400: '#f9d648',
  gold700: '#8a6000',

  green50: '#e3f5ec',
  green600: '#17895c',

  orange50: '#fdeee2',
  orange700: '#b4561a',

  red50: '#fdeeec',
  red600: '#c8423b',
} as const;

export type PaletteColor = keyof typeof palette;
