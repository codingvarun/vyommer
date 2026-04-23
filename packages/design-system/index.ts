/**
 * @vyommer/design-system
 *
 * Central export for all design tokens and the ThemeProvider.
 */

// Tokens
export * from './tokens/colors';
export * from './tokens/typography';
export * from './tokens/spacing';
export * from './tokens/radii';
export * from './tokens/shadows';

// Theme
export { ThemeProvider, useTheme } from './ThemeProvider';
export type { Theme, ColorScheme } from './ThemeProvider';
