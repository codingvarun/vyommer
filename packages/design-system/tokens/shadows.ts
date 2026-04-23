/**
 * Vyommer Design System — Shadow / Elevation Tokens
 *
 * React Native shadow props format.
 * Use `elevation` for Android (integer), and the shadow* props for iOS.
 */

export const shadows = {
  none: {
    shadowColor:   'transparent',
    shadowOffset:  { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius:  0,
    elevation:     0,
  },
  sm: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius:  2,
    elevation:     2,
  },
  md: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius:  8,
    elevation:     4,
  },
  lg: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.20,
    shadowRadius:  16,
    elevation:     8,
  },
  xl: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 16 },
    shadowOpacity: 0.24,
    shadowRadius:  32,
    elevation:     16,
  },
  /** Glow — use for active / highlighted cards in dark mode */
  glow: (color: string) => ({
    shadowColor:   color,
    shadowOffset:  { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius:  16,
    elevation:     8,
  }),
} as const;
