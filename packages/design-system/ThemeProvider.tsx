/**
 * Vyommer Design System — ThemeProvider
 *
 * Provides dark/light mode context throughout the React Native app.
 * Defaults to dark mode (space/night theme) and can follow the
 * system preference or be forced via the `forcedColorScheme` prop.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import { darkThemeColors, lightThemeColors, type ThemeColors } from './tokens/colors';
import { fontFamilies, fontSizes, fontWeights, lineHeights, letterSpacings, textStyles } from './tokens/typography';
import { spacing, layout } from './tokens/spacing';
import { radii } from './tokens/radii';
import { shadows } from './tokens/shadows';

// ── Theme type ────────────────────────────────────────────────────

export type ColorScheme = 'dark' | 'light';

export interface Theme {
  colorScheme: ColorScheme;
  colors: ThemeColors;
  fonts: typeof fontFamilies;
  fontSizes: typeof fontSizes;
  fontWeights: typeof fontWeights;
  lineHeights: typeof lineHeights;
  letterSpacings: typeof letterSpacings;
  textStyles: typeof textStyles;
  spacing: typeof spacing;
  layout: typeof layout;
  radii: typeof radii;
  shadows: typeof shadows;
}

// ── Context ───────────────────────────────────────────────────────

interface ThemeContextValue {
  theme: Theme;
  colorScheme: ColorScheme;
  toggleColorScheme: () => void;
  setColorScheme: (scheme: ColorScheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ── Provider ──────────────────────────────────────────────────────

interface ThemeProviderProps {
  children: ReactNode;
  /** Override the system preference. Pass undefined to follow system. */
  forcedColorScheme?: ColorScheme;
}

export function ThemeProvider({ children, forcedColorScheme }: ThemeProviderProps) {
  const systemScheme = useColorScheme();

  // Only tracks the user's in-app manual toggle.
  // forcedColorScheme (a prop) is NOT stored in state — it's used directly
  // in the derived value below to avoid a redundant render cycle.
  const [manualScheme, setManualScheme] = useState<ColorScheme | null>(null);

  const colorScheme: ColorScheme =
    forcedColorScheme ??     // Prop wins outright
    manualScheme ??          // In-app toggle second
    (systemScheme === 'light' ? 'light' : 'dark'); // System last; default dark

  const theme: Theme = useMemo(
    () => ({
      colorScheme,
      colors:        colorScheme === 'dark' ? darkThemeColors : lightThemeColors,
      fonts:         fontFamilies,
      fontSizes,
      fontWeights,
      lineHeights,
      letterSpacings,
      textStyles,
      spacing,
      layout,
      radii,
      shadows,
    }),
    [colorScheme],
  );

  // useCallback so the function reference is stable across renders and
  // can be safely listed as a dependency in consumer components.
  const toggleColorScheme = useCallback(
    () => setManualScheme(colorScheme === 'dark' ? 'light' : 'dark'),
    [colorScheme]
  );

  const setColorScheme = useCallback(
    (scheme: ColorScheme) => setManualScheme(scheme),
    [],
  );

  const value = useMemo(
    () => ({ theme, colorScheme, toggleColorScheme, setColorScheme }),
    [theme, colorScheme, toggleColorScheme, setColorScheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// ── Hook ──────────────────────────────────────────────────────────

/**
 * Access the current theme inside any React Native component.
 *
 * @example
 * const { theme, toggleColorScheme } = useTheme();
 * <View style={{ backgroundColor: theme.colors.background }} />
 */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
}
