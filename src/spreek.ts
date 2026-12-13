// Aftellen met spraak (F10): de telefoon zegt "5, 4, 3, 2, 1" en eventueel de volgende stap, in het Nederlands.

let stem: SpeechSynthesisVoice | null = null
let opgewarmd = false

function nederlandseStem(): SpeechSynthesisVoice | null {
  if (stem) return stem
  const stemmen = window.speechSynthesis.getVoices()
  stem = stemmen.find((s) => s.lang === 'nl-NL') ?? stemmen.find((s) => s.lang.startsWith('nl')) ?? null
  return stem
}

export function kanSpreken(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

/**
 * Na een tik van de gebruiker: de stemmen laden en de spraak één keer stil laten werken, zodat het eerste cijfer
 * niet te laat komt.
 */
export function warmSpraakOp(): void {
  if (opgewarmd || !kanSpreken()) return
  opgewarmd = true
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    stem = null
    nederlandseStem()
  })
  nederlandseStem()
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  u.lang = 'nl-NL'
  window.speechSynthesis.speak(u)
}

/** Spreekt de tekst uit. Met `onderbreek` stopt eerst wat nog gezegd wordt, zodat een cijfer niet achteraan komt. */
export function spreek(tekst: string, volume: number, onderbreek = false): void {
  if (!kanSpreken() || volume <= 0) return
  const s = window.speechSynthesis
  if (onderbreek && (s.speaking || s.pending)) s.cancel()
  const u = new SpeechSynthesisUtterance(tekst)
  u.lang = 'nl-NL'
  u.volume = Math.min(1, volume)
  u.rate = 1.05
  const v = nederlandseStem()
  if (v) u.voice = v
  s.speak(u)
}

/** Een stapnaam die de moeite waard is om te noemen: niet leeg en niet "Stap 2" en zo (F10). */
export function eigenStapnaam(naam: string): boolean {
  const n = naam.trim()
  return n !== '' && !/^stap\s*\d+$/i.test(n)
}
