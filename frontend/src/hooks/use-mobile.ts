import * as React from "react"

/**
 * Sidebar collapse breakpoint.
 *
 * shadcn's generated default was 768 (md). Per redesign-spec Q9 the
 * dashboard sidebar collapses to a Sheet drawer below `lg` (1024) so
 * narrow desktops + tablets get the full mobile shell.
 */
const MOBILE_BREAKPOINT = 1024

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
