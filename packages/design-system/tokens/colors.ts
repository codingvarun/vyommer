/**
 * Vyommer Design System — Color Tokens
 *
 * Dark-mode-first palette.
 * HSL values chosen for perceptual harmony and easy tinting.
 *
 * Brand hue: 220° (deep space indigo-blue)
 * Accent:    175° (aurora teal-green)
 * Alert:     35°  (amber)
 * Danger:    355° (crimson)
 */

export const colors = {
  // ── Brand / Primary ─────────────────────────────────────────────
  brand: {
    50:  'hsl(220, 80%, 97%)',
    100: 'hsl(220, 75%, 92%)',
    200: 'hsl(220, 72%, 82%)',
    300: 'hsl(220, 68%, 68%)',
    400: 'hsl(220, 65%, 55%)',
    500: 'hsl(220, 70%, 44%)',  // Primary action
    600: 'hsl(220, 72%, 36%)',
    700: 'hsl(220, 74%, 28%)',
    800: 'hsl(220, 76%, 20%)',
    900: 'hsl(220, 78%, 13%)',
  },

  // ── Accent / Aurora ─────────────────────────────────────────────
  accent: {
    50:  'hsl(175, 80%, 95%)',
    100: 'hsl(175, 75%, 85%)',
    200: 'hsl(175, 70%, 70%)',
    300: 'hsl(175, 65%, 55%)',
    400: 'hsl(175, 62%, 42%)',  // Primary accent
    500: 'hsl(175, 65%, 33%)',
    600: 'hsl(175, 68%, 26%)',
    700: 'hsl(175, 70%, 20%)',
  },

  // ── Semantic ─────────────────────────────────────────────────────
  success:  'hsl(145, 63%, 42%)',
  warning:  'hsl(35,  95%, 52%)',
  danger:   'hsl(355, 75%, 52%)',
  info:     'hsl(210, 80%, 55%)',

  // ── Suitability Traffic Light ────────────────────────────────────
  suitability: {
    good:     'hsl(145, 63%, 42%)',  // green
    moderate: 'hsl(35,  95%, 52%)',  // amber
    poor:     'hsl(355, 75%, 52%)',  // red
  },

  // ── Neutral / Surface (dark mode defaults) ───────────────────────
  neutral: {
    0:   'hsl(0, 0%, 100%)',
    50:  'hsl(220, 20%, 98%)',
    100: 'hsl(220, 15%, 93%)',
    200: 'hsl(220, 12%, 82%)',
    300: 'hsl(220, 10%, 65%)',
    400: 'hsl(220,  8%, 48%)',
    500: 'hsl(220,  8%, 34%)',
    600: 'hsl(222, 10%, 23%)',
    700: 'hsl(223, 12%, 17%)',
    800: 'hsl(224, 14%, 12%)',
    850: 'hsl(225, 16%,  9%)',
    900: 'hsl(226, 18%,  7%)',
    950: 'hsl(228, 20%,  5%)',
  },
} as const;

// ── Semantic Theme Layers ─────────────────────────────────────────
export const darkThemeColors = {
  background:       colors.neutral[900],
  surface:          colors.neutral[800],
  surfaceElevated:  colors.neutral[700],
  surfaceOverlay:   colors.neutral[600],
  primary:          colors.brand[400],
  primaryHover:     colors.brand[300],
  accent:           colors.accent[400],
  textPrimary:      colors.neutral[50],
  textSecondary:    colors.neutral[300],
  textTertiary:     colors.neutral[400],
  textDisabled:     colors.neutral[500],
  border:           colors.neutral[700],
  borderSubtle:     colors.neutral[800],
  success:          colors.success,
  warning:          colors.warning,
  danger:           colors.danger,
  info:             colors.info,
} as const;

export const lightThemeColors = {
  background:       colors.neutral[50],
  surface:          colors.neutral[0],
  surfaceElevated:  colors.neutral[100],
  surfaceOverlay:   colors.neutral[200],
  primary:          colors.brand[500],
  primaryHover:     colors.brand[400],
  accent:           colors.accent[400],
  textPrimary:      colors.neutral[900],
  textSecondary:    colors.neutral[600],
  textTertiary:     colors.neutral[500],
  textDisabled:     colors.neutral[400],
  border:           colors.neutral[200],
  borderSubtle:     colors.neutral[100],
  success:          colors.success,
  warning:          colors.warning,
  danger:           colors.danger,
  info:             colors.info,
} as const;

export type ThemeColors = typeof darkThemeColors | typeof lightThemeColors;
