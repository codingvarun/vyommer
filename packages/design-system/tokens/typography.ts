/**
 * Vyommer Design System — Typography Tokens
 *
 * Headings: Space Grotesk (Google Fonts) — geometric, premium
 * Body:     Inter (Google Fonts) — legible, modern
 *
 * Scale: 4-step modular scale (1.25 ratio) anchored at 16px base
 */

export const fontFamilies = {
  heading: 'SpaceGrotesk',
  body:    'Inter',
  mono:    'SpaceMono',
} as const;

/** Font size tokens in pixels (sp on Android, pts on iOS via React Native) */
export const fontSizes = {
  xxs:   10,
  xs:    12,
  sm:    14,
  md:    16,   // Base / body default
  lg:    18,
  xl:    20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
  '6xl': 60,
} as const;

export const fontWeights = {
  regular:   '400',
  medium:    '500',
  semibold:  '600',
  bold:      '700',
  extrabold: '800',
} as const;

export const lineHeights = {
  tight:   1.2,
  snug:    1.35,
  normal:  1.5,
  relaxed: 1.65,
  loose:   2.0,
} as const;

export const letterSpacings = {
  tighter: -0.5,
  tight:   -0.25,
  normal:   0,
  wide:     0.25,
  wider:    0.5,
  widest:   1.0,
} as const;

/** Pre-composed text style presets */
export const textStyles = {
  displayLg:   { fontFamily: fontFamilies.heading, fontSize: fontSizes['5xl'], fontWeight: fontWeights.bold,      lineHeight: fontSizes['5xl'] * lineHeights.tight },
  displayMd:   { fontFamily: fontFamilies.heading, fontSize: fontSizes['4xl'], fontWeight: fontWeights.bold,      lineHeight: fontSizes['4xl'] * lineHeights.tight },
  h1:          { fontFamily: fontFamilies.heading, fontSize: fontSizes['3xl'], fontWeight: fontWeights.bold,      lineHeight: fontSizes['3xl'] * lineHeights.snug },
  h2:          { fontFamily: fontFamilies.heading, fontSize: fontSizes['2xl'], fontWeight: fontWeights.semibold,  lineHeight: fontSizes['2xl'] * lineHeights.snug },
  h3:          { fontFamily: fontFamilies.heading, fontSize: fontSizes.xl,    fontWeight: fontWeights.semibold,  lineHeight: fontSizes.xl    * lineHeights.snug },
  h4:          { fontFamily: fontFamilies.heading, fontSize: fontSizes.lg,    fontWeight: fontWeights.medium,    lineHeight: fontSizes.lg    * lineHeights.normal },
  bodyLg:      { fontFamily: fontFamilies.body,    fontSize: fontSizes.lg,    fontWeight: fontWeights.regular,   lineHeight: fontSizes.lg    * lineHeights.normal },
  bodyMd:      { fontFamily: fontFamilies.body,    fontSize: fontSizes.md,    fontWeight: fontWeights.regular,   lineHeight: fontSizes.md    * lineHeights.normal },
  bodySm:      { fontFamily: fontFamilies.body,    fontSize: fontSizes.sm,    fontWeight: fontWeights.regular,   lineHeight: fontSizes.sm    * lineHeights.relaxed },
  label:       { fontFamily: fontFamilies.body,    fontSize: fontSizes.sm,    fontWeight: fontWeights.medium,    lineHeight: fontSizes.sm    * lineHeights.normal },
  caption:     { fontFamily: fontFamilies.body,    fontSize: fontSizes.xs,    fontWeight: fontWeights.regular,   lineHeight: fontSizes.xs    * lineHeights.normal },
  overline:    { fontFamily: fontFamilies.body,    fontSize: fontSizes.xxs,   fontWeight: fontWeights.semibold,  lineHeight: fontSizes.xxs   * lineHeights.normal, letterSpacing: letterSpacings.widest },
  mono:        { fontFamily: fontFamilies.mono,    fontSize: fontSizes.sm,    fontWeight: fontWeights.regular,   lineHeight: fontSizes.sm    * lineHeights.normal },
} as const;
