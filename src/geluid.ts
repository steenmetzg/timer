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

function piep(freq: number, duur: number, volume: number, wanneer = 0): void {
  const c = context()
  if (!c || volume <= 0) return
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
}

export function tik(volume: number): void {
  piep(1200, 0.05, volume * 0.35)
}

export function stapSignaal(volume: number, trillen: boolean): void {
  piep(880, 0.18, volume)
  piep(1320, 0.25, volume, 0.2)
  if (trillen) navigator.vibrate?.(200)
}

/** Eén keer het alarmpatroon (ongeveer 1 seconde); de app herhaalt het tot je stopt of na 1 minuut (F11). */
export function alarm(volume: number, trillen: boolean): void {
  for (let i = 0; i < 4; i++) piep(i % 2 ? 1046 : 1318, 0.16, volume, i * 0.2)
  if (trillen) navigator.vibrate?.([300, 150, 300])
}
