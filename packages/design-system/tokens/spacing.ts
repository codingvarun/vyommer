/**
 * Vyommer Design System — Spacing Tokens
 *
 * 4px base grid. T-shirt sizes map to multiples of 4.
 */

/** All spacing values in pixels */
export const spacing = {
  0:    0,
  px:   1,
  0.5:  2,
  1:    4,
  1.5:  6,
  2:    8,
  2.5:  10,
  3:    12,
  3.5:  14,
  4:    16,
  5:    20,
  6:    24,
  7:    28,
  8:    32,
  9:    36,
  10:   40,
  12:   48,
  14:   56,
  16:   64,
  20:   80,
  24:   96,
  28:   112,
  32:   128,
  36:   144,
  40:   160,
  48:   192,
  56:   224,
  64:   256,
} as const;

/** Semantic layout spacing aliases */
export const layout = {
  screenPaddingH:   spacing[4],   // 16px — standard screen horizontal padding
  screenPaddingV:   spacing[6],   // 24px — standard screen vertical padding
  cardPadding:      spacing[4],   // 16px
  cardGap:          spacing[3],   // 12px — gap between cards
  sectionGap:       spacing[6],   // 24px — gap between sections
  componentGap:     spacing[2],   // 8px  — gap between related elements
  iconSize: {
    sm:   spacing[4],   // 16px
    md:   spacing[5],   // 20px
    lg:   spacing[6],   // 24px
    xl:   spacing[8],   // 32px
    xxl:  spacing[10],  // 40px
  },
  tabBarHeight:       56,
  statusBarHeight:    44,  // Safe default; use SafeAreaInsets
  bottomInsetHeight:  34,  // iOS home indicator
} as const;
