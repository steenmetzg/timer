// Aftellen met spraak (F10, F25): de telefoon zegt "5, 4, 3, 2, 1" en eventueel de volgende stap, in het Nederlands.

let stem: SpeechSynthesisVoice | null | undefined

function nederlandseStem(): SpeechSynthesisVoice | null {
  if (stem) return stem
  const stemmen = window.speechSynthesis?.getVoices() ?? []
  stem = stemmen.find((s) => s.lang === 'nl-NL') ?? stemmen.find((s) => s.lang.startsWith('nl')) ?? null
  return stem
}

export function kanSpreken(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function spreek(tekst: string, volume: number): void {
  if (!kanSpreken() || volume <= 0) return
  const u = new SpeechSynthesisUtterance(tekst)
  u.lang = 'nl-NL'
  u.volume = Math.min(1, volume)
  u.rate = 1.1
  const s = nederlandseStem()
  if (s) u.voice = s
  window.speechSynthesis.speak(u)
}
