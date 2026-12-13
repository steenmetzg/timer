import { useCallback, useEffect, useState } from 'react'

/** Hoeveel regels boven en onder de rand van een scrollende lijst buiten beeld staan (§6.2, zoals Lijstjes F29). */
export interface Verborgen {
  boven: number
  onder: number
}

/** Een regel telt als buiten beeld als minder dan de helft te zien is. */
export function telVerborgen(rows: readonly { top: number; bottom: number }[], top: number, bottom: number): Verborgen {
  let boven = 0
  let onder = 0
  for (const r of rows) {
    const midden = (r.top + r.bottom) / 2
    if (midden < top) boven++
    else if (midden > bottom) onder++
  }
  return { boven, onder }
}

/** Houdt bij hoeveel regels (`li`) van de lijst boven en onder buiten beeld staan, en scrolt een stuk. */
export function useVerborgen(lijst: HTMLElement | null, wijziging: unknown) {
  const [v, setV] = useState<Verborgen>({ boven: 0, onder: 0 })
  const meet = useCallback(() => {
    if (!lijst) return setV({ boven: 0, onder: 0 })
    const b = lijst.getBoundingClientRect()
    const rows = [...lijst.querySelectorAll<HTMLElement>(':scope > li')].map((r) => r.getBoundingClientRect())
    const n = telVerborgen(rows, b.top, b.bottom)
    setV((oud) => (oud.boven === n.boven && oud.onder === n.onder ? oud : n))
  }, [lijst])
  useEffect(() => {
    const raam = requestAnimationFrame(meet)
    if (!lijst) return () => cancelAnimationFrame(raam)
    lijst.addEventListener('scroll', meet, { passive: true })
    window.addEventListener('resize', meet)
    return () => {
      cancelAnimationFrame(raam)
      lijst.removeEventListener('scroll', meet)
      window.removeEventListener('resize', meet)
    }
  }, [lijst, meet, wijziging])
  const scrol = (richting: 1 | -1) => lijst?.scrollBy({ top: richting * lijst.clientHeight * 0.8, behavior: 'smooth' })
  return { ...v, omhoog: () => scrol(-1), omlaag: () => scrol(1) }
}
