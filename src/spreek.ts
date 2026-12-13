// Spraakbegeleiding (F10): de telefoon zegt "5, 4, 3, 2, 1", eventueel de volgende stap en het begin van elke ronde,
// in het Nederlands.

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

/**
 * Zegt eerst `eerste` en na een korte pauze `daarna` ("Interval … ronde 2 van 8 begonnen"). Het eerste deel
 * onderbreekt wat nog gezegd wordt. Niet elke browser geeft een betrouwbaar einde-signaal, dus we kijken zelf wanneer
 * de spraak stil is, met een vangnet van 4 seconden.
 */
export function spreekMetPauze(eerste: string, daarna: string, volume: number, pauzeMs = 350): void {
  if (!kanSpreken() || volume <= 0) return
  const s = window.speechSynthesis
  spreek(eerste, volume, true)
  const begin = Date.now()
  const kijk = window.setInterval(() => {
    const stil = Date.now() - begin > 300 && !s.speaking && !s.pending
    if (stil || Date.now() - begin > 4000) {
      window.clearInterval(kijk)
      window.setTimeout(() => spreek(daarna, volume), pauzeMs)
    }
  }, 100)
}

/** Een stapnaam die de moeite waard is om te noemen: niet leeg en niet "Stap 2" en zo (F10). */
export function eigenStapnaam(naam: string): boolean {
  const n = naam.trim()
  return n !== '' && !/^stap\s*\d+$/i.test(n)
}
