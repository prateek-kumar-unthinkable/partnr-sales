/**
 * Raw colour values taken from the rendered prototype, all solid. Components
 * never use these directly: they read semantic roles from `colors.ts` through
 * the theme, so a palette change or a dark theme never touches a call site.
 * This file is the only place a colour literal may appear.
 *
 * Within a hue, a higher number is darker. Off-grid numbers (neutral80,
 * blue125) are stops of the prototype's gradients that sit between two
 * steps of the scale.
 */
export const palette = {
  white: '#ffffff',
  black: '#000000',

  neutral50: '#f6f7f9',
  neutral75: '#f4f6f9',
  neutral80: '#f4f5f7',
  neutral100: '#f1f3f6',
  neutral150: '#e9ecf1',
  neutral200: '#e5e7eb',
  neutral210: '#e4e6ea',
  neutral250: '#e1e3e8',
  neutral400: '#9ca3af',
  neutral500: '#6b7280',
  neutral550: '#5a5e68',
  neutral700: '#3b3f48',
  neutral710: '#3a3e48',
  neutral800: '#1c1f27',
  neutral900: '#111318',
  neutral950: '#0d0f14',

  blue20: '#f3f6ff',
  blue25: '#f3f6fd',
  blue50: '#eef3fd',
  blue100: '#eaf0fc',
  blue125: '#e8eefb',
  blue150: '#e6eeff',
  blue500: '#3b6fd6',
  blue550: '#2d5bb5',
  blue600: '#2450a3',
  blue700: '#1d4590',
  blue800: '#163a7f',
  blue900: '#0f2b61',

  yellow75: '#fff3cc',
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
