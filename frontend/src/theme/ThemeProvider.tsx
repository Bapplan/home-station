/**
 * ThemeProvider — wraps next-themes for the dashboard shell.
 *
 * - Dark default per redesign-spec Q3.
 * - `attribute="class"` toggles `.dark` on <html>, matching the
 *   `@custom-variant dark (&:is(.dark *))` rule in index.css.
 * - Persisted to localStorage under `home-station-theme` so the same
 *   key cannot collide with other local apps on localhost.
 */
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      storageKey="home-station-theme"
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
