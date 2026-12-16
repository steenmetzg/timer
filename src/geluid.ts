// Geluid met de Web Audio API (SPEC §8): korte piepjes, geen geluidsbestanden. Het volume (F17) is een deel van
// het mediavolume van de telefoon.

let ctx: AudioContext | null = null

function context(): AudioContext | null {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** Na een tik van de gebruiker aanroepen, zodat de browser later geluid toestaat. */
export function ontgrendelGeluid(): void {
  context()
}

function piep(freq: number, duur: number, volume: number, wanneer = 0): OscillatorNode | null {
  const c = context()
  if (!c || volume <= 0) return null
  const t = c.currentTime + wanneer
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duur)
  osc.connect(gain).connect(c.destination)
  osc.start(t)
  osc.stop(t + duur + 0.02)
  return osc
}

export function tik(volume: number): void {
  piep(1200, 0.05, volume * 0.35)
}

export function stapSignaal(volume: number, trillen: boolean): void {
  piep(880, 0.18, volume)
  piep(1320, 0.25, volume, 0.2)
  if (trillen) navigator.vibrate?.(200)
}

export type AlarmGeluid = 'klassiek' | 'zacht' | 'bel'

export const ALARM_GELUIDEN: { id: AlarmGeluid; naam: string }[] = [
  { id: 'klassiek', naam: 'Klassiek' },
  { id: 'zacht', naam: 'Zacht' },
  { id: 'bel', naam: 'Belletje' },
]

/** De piepjes van één alarmpatroon (ongeveer 1 seconde), `wanneer` seconden vanaf nu. */
function alarmPatroon(volume: number, geluid: AlarmGeluid, wanneer = 0): (OscillatorNode | null)[] {
  const uit: (OscillatorNode | null)[] = []
  if (geluid === 'zacht') {
    uit.push(piep(660, 0.35, volume * 0.8, wanneer))
    uit.push(piep(880, 0.45, volume * 0.8, wanneer + 0.4))
  } else if (geluid === 'bel') {
    for (let i = 0; i < 3; i++) {
      uit.push(piep(1568, 0.3, volume, wanneer + i * 0.3))
      uit.push(piep(2093, 0.25, volume * 0.5, wanneer + i * 0.3))
    }
  } else {
    for (let i = 0; i < 4; i++) uit.push(piep(i % 2 ? 1046 : 1318, 0.16, volume, wanneer + i * 0.2))
  }
  return uit
}

/** Eén keer het alarmpatroon (ongeveer 1 seconde); de app herhaalt het tot je stopt of na 1 minuut (F11). */
export function alarm(volume: number, trillen: boolean, geluid: AlarmGeluid = 'klassiek'): void {
  alarmPatroon(volume, geluid)
  if (trillen) navigator.vibrate?.([300, 150, 300])
}

/*
 * Het alarm vooruit inplannen (O2). Staat het scherm uit, dan laat de telefoon de app soms nauwelijks of niet meer
 * draaien, maar geluid dat al op de klok van de geluidskaart staat, speelt wel op tijd. Daarom zetten we het hele
 * alarm (elke 1,5 seconde, 1 minuut lang) al klaar zodra een timer loopt, en halen we het weg bij pauze, stoppen,
 * verlengen enzovoort.
 */
const plannen = new Map<string, { sleutel: string; piepjes: OscillatorNode[] }>()

export function planAlarm(
  id: string,
  opMs: number,
  volume: number,
  geluid: AlarmGeluid,
  elkeMs: number,
  duurMs: number,
): void {
  const sleutel = `${opMs}|${volume}|${geluid}`
  if (plannen.get(id)?.sleutel === sleutel) return
  annuleerAlarm(id)
  const c = context()
  if (!c || volume <= 0) return
  const piepjes: OscillatorNode[] = []
  const vanaf = (opMs - Date.now()) / 1000
  for (let k = 0; k * elkeMs < duurMs; k++) {
    const wanneer = vanaf + (k * elkeMs) / 1000
    if (wanneer < 0) continue
    for (const p of alarmPatroon(volume, geluid, wanneer)) if (p) piepjes.push(p)
  }
  plannen.set(id, { sleutel, piepjes })
}

export function annuleerAlarm(id: string): void {
  const plan = plannen.get(id)
  if (!plan) return
  for (const p of plan.piepjes) {
    try {
      p.stop()
      p.disconnect()
    } catch {
      // al afgelopen
    }
  }
  plannen.delete(id)
}

/** Alle geplande alarmen weghalen behalve die van deze timers. */
export function houdAlarmen(ids: Set<string>): void {
  for (const id of [...plannen.keys()]) if (!ids.has(id)) annuleerAlarm(id)
}

export function heeftAlarmPlan(id: string): boolean {
  return plannen.has(id)
}

/** De geluidskaart weer laten lopen als de browser hem stilzette. */
export function houdGeluidWakker(): void {
  if (ctx?.state === 'suspended') void ctx.resume()
}
