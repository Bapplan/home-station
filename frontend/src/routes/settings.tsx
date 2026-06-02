/**
 * /settings — Q19 operator-level settings page.
 *
 * Sections (vertical stack, no tabs per Q19):
 *   Theme — toggle, mirrored from sidebar footer.
 *   Scanner schedules — list + inline edit of django-q2 intervals.
 *   External mounts — read-only display of compose volumes.
 *   API tokens — Q15 stub variant until Phase 12.3 lands DRF tokens.
 *   About — version, commit, spec / docs links.
 */
import { ThemeSection } from "@/components/settings/ThemeSection";
import { SchedulesSection } from "@/components/settings/SchedulesSection";
import { MountsSection } from "@/components/settings/MountsSection";
import { ApiTokensStubSection } from "@/components/settings/ApiTokensStubSection";
import { AboutSection } from "@/components/settings/AboutSection";

export default function SettingsRoute() {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Operator controls — theme, scanner schedules, mount paths,
          token management, and version info.
        </p>
      </header>

      <ThemeSection />
      <SchedulesSection />
      <MountsSection />
      <ApiTokensStubSection />
      <AboutSection />
    </section>
  );
}
