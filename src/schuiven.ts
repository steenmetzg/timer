import { useLayoutEffect, useRef } from 'react'

/**
 * Laat een regel die van plek wisselt (bijvoorbeeld na pauzeren, §6.2) rustig naar zijn nieuwe plek schuiven.
 * Regels worden herkend aan `data-id`. Wie minder beweging wil (prefers-reduced-motion), ziet geen animatie.
 */
export function useSchuiven(lijst: HTMLElement | null, volgorde: string, duurMs = 350) {
  const vorige = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    if (!lijst) return
    const rustig = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const nieuw = new Map<string, number>()
    for (const regel of lijst.querySelectorAll<HTMLElement>('[data-id]')) {
      const id = regel.dataset.id!
      const top = regel.offsetTop
      nieuw.set(id, top)
      const oud = vorige.current.get(id)
      if (!rustig && oud !== undefined && oud !== top && typeof regel.animate === 'function') {
        regel.animate([{ transform: `translateY(${oud - top}px)` }, { transform: 'translateY(0)' }], {
          duration: duurMs,
          easing: 'ease-in-out',
        })
      }
    }
    vorige.current = nieuw
  }, [lijst, volgorde, duurMs])
}
