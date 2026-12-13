import { useCallback, useEffect, useState } from 'react'

/**
 * Hoeveel regels van een scrollende lijst onder de onderkant buiten beeld staan (§6.2: "Nog 3 timers"). Een regel
 * telt als buiten beeld als minder dan de helft te zien is.
 */
export function telOnder(rows: readonly { top: number; bottom: number }[], bottom: number): number {
  return rows.filter((r) => (r.top + r.bottom) / 2 > bottom).length
}

/** Houdt bij hoeveel regels (`li`) in de scrollende lijst onder de rand staan; `verder` scrolt een stuk omlaag. */
export function useVerborgenOnder(lijst: HTMLElement | null, wijziging: unknown) {
  const [onder, setOnder] = useState(0)
  const meet = useCallback(() => {
    if (!lijst) return setOnder(0)
    const rand = lijst.getBoundingClientRect().bottom
    const rows = [...lijst.querySelectorAll<HTMLElement>(':scope > li')].map((r) => r.getBoundingClientRect())
    setOnder(telOnder(rows, rand))
  }, [lijst])
  useEffect(() => {
    const raam = requestAnimationFrame(meet)
    if (!lijst) return () => cancelAnimationFrame(raam)
    lijst.addEventListener('scroll', meet, { passive: true })
    window.addEventListener('resize', meet)
    return () => {
      lijst.removeEventListener('scroll', meet)
      cancelAnimationFrame(raam)
      window.removeEventListener('resize', meet)
    }
  }, [lijst, meet, wijziging])
  const verder = () => lijst?.scrollBy({ top: lijst.clientHeight * 0.8, behavior: 'smooth' })
  return { onder, verder }
}
