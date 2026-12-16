// Proef voor O2: zolang er een timer loopt, speelt de app via een gewoon audio-element een heel zacht, onhoorbaar
// laag toontje in een lus. De telefoon ziet de app dan als "speelt geluid af", net als een muziekapp, en laat hem met
// het scherm uit doordraaien, zodat tikjes, spraak en alarm op tijd klinken.
import { useEffect } from 'react'

const RATE = 8000

/** Een WAV van 2 seconden: 25 Hz op -66 dB, voor de telefoon net niet stil, voor het oor niet te horen. */
function bijnaStil(): string {
  const n = RATE * 2
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const tekst = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  tekst(0, 'RIFF')
  v.setUint32(4, 36 + n * 2, true)
  tekst(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true)
  v.setUint32(28, RATE * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  tekst(36, 'data')
  v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(16 * Math.sin((2 * Math.PI * 25 * i) / RATE)), true)
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

let audio: HTMLAudioElement | null = null

function element(): HTMLAudioElement | null {
  if (audio) return audio
  if (typeof Audio === 'undefined' || typeof URL.createObjectURL !== 'function') return null
  audio = new Audio(bijnaStil())
  audio.loop = true
  return audio
}

/** Achtergrondgeluid aan zolang `aan`; `titel` staat dan op het vergrendelscherm. */
export function useAchtergrond(aan: boolean, titel: string): void {
  useEffect(() => {
    if (!aan) return
    const a = element()
    if (!a) return
    const speel = () => {
      try {
        void a.play()?.catch(() => {})
      } catch {
        // geen geluid mogelijk
      }
    }
    speel()
    // Lukte het niet (nog geen tik), dan bij de volgende tik opnieuw.
    document.addEventListener('pointerdown', speel)
    return () => {
      document.removeEventListener('pointerdown', speel)
      try {
        a.pause()
      } catch {
        // al gestopt
      }
    }
  }, [aan])

  useEffect(() => {
    if (!aan || !('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return
    navigator.mediaSession.metadata = new MediaMetadata({ title: titel, artist: 'Timer' })
  }, [aan, titel])
}
