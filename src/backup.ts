// Backup van Timer (F18): de bewaarde timers en de instellingen, niet de lopende timers.
import type { BackupConfig } from 'pwa-basis'
import type { TimerDef } from './engine'
import { IS_TEST, KEY_PREFIX } from './storageKey'
import { type Instellingen, STANDAARD_INSTELLINGEN } from './timers'

/**
 * Het Client-ID van Google, voor de backup in Google Drive. Voorlopig dat van Lijstjes (zelfde oorsprong
 * https://steenmetzg.github.io); het venster van Google noemt dan de naam van dat project. Niet geheim.
 */
const CLIENT_ID = '343927118158-nfff51nmvcq8f6mhols7ih3udoieqkb8.apps.googleusercontent.com'

interface Backup {
  app: 'timer'
  versie: 1
  gemaakt: string
  timers: TimerDef[]
  instellingen: Instellingen
}

export function maakBackup(timers: TimerDef[], instellingen: Instellingen, nu: Date): string {
  const b: Backup = { app: 'timer', versie: 1, gemaakt: nu.toISOString(), timers, instellingen }
  return JSON.stringify(b, null, 2)
}

export function inhoudTekst(timers: readonly TimerDef[]): string {
  return timers.length === 1 ? '1 timer' : `${timers.length} timers`
}

function isTimer(t: unknown): t is TimerDef {
  const x = t as TimerDef
  return (
    !!x &&
    typeof x.id === 'string' &&
    typeof x.naam === 'string' &&
    Array.isArray(x.stappen) &&
    x.stappen.length > 0 &&
    x.stappen.every((s) => typeof s?.id === 'string' && typeof s.duurMs === 'number' && s.duurMs > 0) &&
    (x.herhalen === 'doorlopend' || (typeof x.herhalen === 'number' && x.herhalen >= 1))
  )
}

/** Leest een backupbestand; gooit een fout met een melding in gewone taal als het geen backup van Timer is. */
export function leesBackup(tekst: string): { gemaakt: Date | null; timers: TimerDef[]; instellingen: Instellingen } {
  let data: Partial<Backup> | null
  try {
    data = JSON.parse(tekst) as Partial<Backup> | null
  } catch {
    throw new Error('Dit bestand is geen backup van Timer.')
  }
  if (!data || data.app !== 'timer') throw new Error('Dit bestand is geen backup van Timer.')
  if (data.versie !== 1) throw new Error('Deze backup is gemaakt met een onbekende versie van de app.')
  if (!Array.isArray(data.timers) || !data.timers.every(isTimer)) throw new Error('Deze backup is beschadigd.')
  const gemaakt = data.gemaakt ? new Date(data.gemaakt) : null
  return {
    gemaakt: gemaakt && !isNaN(gemaakt.getTime()) ? gemaakt : null,
    timers: data.timers,
    instellingen: { ...STANDAARD_INSTELLINGEN, ...(data.instellingen ?? {}) },
  }
}

export function backupConfig(timers: TimerDef[], instellingen: Instellingen): BackupConfig {
  return {
    app: 'Timer',
    bestand: 'timer',
    voorvoegsel: KEY_PREFIX,
    test: IS_TEST,
    clientId: CLIENT_ID,
    maak: (nu) => maakBackup(timers, instellingen, nu),
    inhoud: () => inhoudTekst(timers),
  }
}
