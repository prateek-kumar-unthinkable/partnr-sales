import { Platform } from 'react-native';

/**
 * Starter-screen layout constants. They belong to the starter tabs and go
 * away when the navigation work replaces those screens.
 */

/** Height the native tab bar covers at the bottom of a scrolling screen. */
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;

/** Widest a content column grows on large screens and the web. */
export const MaxContentWidth = 800;
