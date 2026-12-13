import { MAX_STAP_MS, formatTijd } from './engine'

// Tijd typen met cijfers van rechts (§6.3): je typt alleen cijfers, de dubbele punten staan er al.
// 6-0-0 wordt 6:00, 1-3-0-0-0 wordt 1:30:00. Hoogstens zes cijfers (u:mm:ss), tot 23:59:59.

export const MAX_CIJFERS = 6

/** Alleen de cijfers, zonder nullen vooraan, hoogstens zes. `null` als het er te veel zijn. */
export function leesCijfers(invoer: string): string | null {
  const c = invoer.replace(/\D/g, '').replace(/^0+/, '')
  return c.length > MAX_CIJFERS ? null : c
}

/** "" → "", "6" → "0:06", "600" → "6:00", "13000" → "1:30:00". */
export function toonCijfers(c: string): string {
  if (!c) return ''
  const p = c.padStart(3, '0')
  if (p.length <= 4) return `${p.slice(0, -2)}:${p.slice(-2)}`
  return `${p.slice(0, -4)}:${p.slice(-4, -2)}:${p.slice(-2)}`
}

/** De duur in ms; seconden of minuten boven 59 tellen gewoon door ("90" = 1:30). */
export function cijfersNaarMs(c: string): number {
  const p = c.padStart(6, '0')
  return (Number(p.slice(0, 2)) * 3600 + Number(p.slice(2, 4)) * 60 + Number(p.slice(4, 6))) * 1000
}

export function msNaarCijfers(ms: number): string {
  if (ms <= 0) return ''
  return formatTijd(Math.min(ms, MAX_STAP_MS)).replace(/\D/g, '').replace(/^0+/, '')
}

/** Netjes maken na het typen: "90" wordt "130" (1:30). */
export function normaliseer(c: string): string {
  return c ? msNaarCijfers(cijfersNaarMs(c)) : ''
}
