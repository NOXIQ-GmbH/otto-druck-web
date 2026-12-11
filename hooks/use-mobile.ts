import * as React from "react"

const MOBILE_BREAKPOINT = 768

// Keep the phone layout in sync with app/smartphone.css, including landscape.
export const phoneLayout = "(max-width: 700px), (max-width: 959px) and (max-height: 520px) and (pointer: coarse)"

export function useIsMobile(query = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => {
      setIsMobile(mql.matches)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(mql.matches)
    return () => mql.removeEventListener("change", onChange)
  }, [query])

  return !!isMobile
}
