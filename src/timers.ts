import { leesJson, schrijfJson } from 'pwa-basis'
import { type Lopend, type TimerDef, nieuwId } from './engine'
import type { AlarmGeluid } from './geluid'
import { KEY_PREFIX } from './storageKey'

// Opslag (SPEC §8). Elke sleutel begint met "timer-" (AC13).
export const TIMERS_KEY = `${KEY_PREFIX}data`
export const LOPEND_KEY = `${KEY_PREFIX}lopend`
export const INSTELLINGEN_KEY = `${KEY_PREFIX}instellingen`

export const KLAAR_ZICHTBAAR_MS = 60 * 60 * 1000

export interface Instellingen {
  alarmGeluid: AlarmGeluid
  /** 0.1 tot 1: deel van het mediavolume (F17). */
  volume: number
  trillen: boolean
  schermAanStandaard: boolean
  spraak: boolean
  meldingen: boolean
}

export const STANDAARD_INSTELLINGEN: Instellingen = {
  alarmGeluid: 'klassiek',
  volume: 0.8,
  trillen: true,
  schermAanStandaard: true,
  spraak: true,
  meldingen: false,
}

/** De voorbeeldtimers bij een nieuwe installatie (F6). */
export function voorbeeldTimers(): TimerDef[] {
  return [
    {
      id: nieuwId(),
      naam: 'Eitje zacht',
      stappen: [{ id: nieuwId(), naam: '', duurMs: 360_000 }],
      herhalen: 1,
      schermAan: true,
    },
    {
      id: nieuwId(),
      naam: 'Interval 30/30',
      stappen: [
        { id: nieuwId(), naam: 'Werk', duurMs: 30_000 },
        { id: nieuwId(), naam: 'Rust', duurMs: 30_000 },
      ],
      herhalen: 8,
      schermAan: true,
    },
  ]
}

export function laadTimers(): TimerDef[] {
  const t = leesJson<TimerDef[] | null>(TIMERS_KEY, null)
  if (t === null) {
    const voorbeeld = voorbeeldTimers()
    schrijfJson(TIMERS_KEY, voorbeeld)
    return voorbeeld
  }
  return t
}

export function bewaarTimers(t: TimerDef[]): void {
  schrijfJson(TIMERS_KEY, t)
}

export function laadLopend(): Lopend[] {
  return leesJson<Lopend[]>(LOPEND_KEY, [])
}

export function bewaarLopend(l: Lopend[]): void {
  schrijfJson(LOPEND_KEY, l)
}

export function laadInstellingen(): Instellingen {
  return { ...STANDAARD_INSTELLINGEN, ...leesJson<Partial<Instellingen>>(INSTELLINGEN_KEY, {}) }
}

export function bewaarInstellingen(i: Instellingen): void {
  schrijfJson(INSTELLINGEN_KEY, i)
}

/** Een naam die al bestaat (hoofdletters tellen niet mee), behalve de timer zelf. */
export function naamBestaat(timers: TimerDef[], naam: string, eigenId?: string): boolean {
  const n = naam.trim().toLocaleLowerCase('nl')
  return timers.some((t) => t.id !== eigenId && t.naam.trim().toLocaleLowerCase('nl') === n)
}

/** Een timer met stappen: zo gezet, of anders meer dan één stap of een stap met een naam. */
export function heeftStappen(t: TimerDef): boolean {
  return t.metStappen ?? (t.stappen.length > 1 || (t.stappen.length === 1 && t.stappen[0].naam.trim() !== ''))
}
