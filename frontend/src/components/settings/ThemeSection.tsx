/**
 * ThemeSection — second copy of the theme toggle (sidebar footer has
 * the primary one). Redundancy is intentional per Q19 — Settings page
 * is the discoverable home for app-level prefs.
 */
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ThemeSection() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Theme</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground">
          Dark default, light optional. Stored in localStorage under
          <code className="ml-1">home-station-theme</code>. The sidebar
          footer has the same toggle.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setTheme(isDark ? "light" : "dark")}
        >
          {isDark ? (
            <Sun className="size-3.5" aria-hidden />
          ) : (
            <Moon className="size-3.5" aria-hidden />
          )}
          {isDark ? "Light" : "Dark"}
        </Button>
      </CardContent>
    </Card>
  );
}
