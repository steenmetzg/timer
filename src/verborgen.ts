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
  /** Past de lijst niet in zijn vak? Dan blijft de regel eronder staan, ook onderaan, zodat niets verspringt. */
  const [scrolt, setScrolt] = useState(false)
  const meet = useCallback(() => {
    if (!lijst) {
      setOnder(0)
      setScrolt(false)
      return
    }
    const rand = lijst.getBoundingClientRect().bottom
    const rows = [...lijst.querySelectorAll<HTMLElement>(':scope > li')].map((r) => r.getBoundingClientRect())
    setOnder(telOnder(rows, rand))
    setScrolt(lijst.scrollHeight > lijst.clientHeight + 1)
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
  const naarBoven = () => lijst?.scrollTo({ top: 0, behavior: 'smooth' })
  return { onder, scrolt, verder, naarBoven }
}
