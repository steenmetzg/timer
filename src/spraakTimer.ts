/**
 * Een ingesproken timer begrijpen (F3, F23). Voorbeelden:
 * - "pasta 8 minuten" → timer Pasta, één stap van 8:00 (maken, nog niet bewaren)
 * - "interval 8 keer 30 seconden werk 30 seconden rust" → Interval, Werk 0:30 + Rust 0:30, 8 keer
 * - "start timer van 6 minuten", "zet een timer op 10 minuten", "begin een timer van anderhalve minuut" → meteen
 *   een eenmalige timer starten
 * Welke zinnen er nog meer komen: O1.
 */
import type { Herhalen } from './engine'
import { MAX_RONDES, MAX_STAP_MS } from './engine'

export interface IngesprokenStap {
  naam: string
  duurMs: number
}

export interface Ingesproken {
  /** "start": meteen starten (F23); "maak": invullen in Timer bewerken (F3). */
  soort: 'start' | 'maak'
  naam: string
  stappen: IngesprokenStap[]
  herhalen: Herhalen
}

const EENHEDEN: Record<string, number> = {
  een: 1,
  één: 1,
  twee: 2,
  drie: 3,
  vier: 4,
  vijf: 5,
  zes: 6,
  zeven: 7,
  acht: 8,
  negen: 9,
}
const GETALLEN: Record<string, number> = {
  ...EENHEDEN,
  tien: 10,
  elf: 11,
  twaalf: 12,
  dertien: 13,
  veertien: 14,
  vijftien: 15,
  zestien: 16,
  zeventien: 17,
  achttien: 18,
  negentien: 19,
}
const TIENTALLEN: Record<string, number> = {
  twintig: 20,
  dertig: 30,
  veertig: 40,
  vijftig: 50,
  zestig: 60,
  zeventig: 70,
  tachtig: 80,
  negentig: 90,
}

/** Een getal als cijfers of woord: "8", "1.5", "acht", "vijfentwintig", "anderhalf", "half". */
export function leesGetal(woord: string): number | null {
  const w = woord.replace(',', '.')
  if (/^\d+(\.\d+)?$/.test(w)) return Number(w)
  if (w in GETALLEN) return GETALLEN[w]
  if (w in TIENTALLEN) return TIENTALLEN[w]
  if (w === 'anderhalf' || w === 'anderhalve') return 1.5
  if (w === 'half' || w === 'halve' || w === 'halfuur') return 0.5
  const m =
    /^(een|één|twee|drie|vier|vijf|zes|zeven|acht|negen)[eë]n(twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)$/.exec(
      w,
    )
  if (m) return EENHEDEN[m[1]] + TIENTALLEN[m[2]]
  return null
}

function eenheidMs(woord: string): number | null {
  if (/^(uur|uren|u)$/.test(woord)) return 3_600_000
  if (/^(minuut|minuten|min|minuutje|minuutjes)$/.test(woord)) return 60_000
  if (/^(seconde|seconden|sec|s|secondes)$/.test(woord)) return 1000
  if (/^kwartier$/.test(woord)) return 900_000
  return null
}

const HERHAAL = /^(keer|maal|x|rondes|ronden|rondjes)$/
const START = /^(start|starten|zet|begin)$/
const VULWOORDEN = new Set(['een', 'de', 'het', 'timer', 'van', 'op', 'voor', 'met', 'en', 'nieuwe', 'maak'])

function woorden(tekst: string): string[] {
  return tekst
    .toLocaleLowerCase('nl')
    .replace(/(\d)\s*[x×]\b/g, '$1 x')
    .replace(/(\d+):(\d{2})/g, (_, m: string, s: string) => `${m} minuten ${Number(s)} seconden`)
    .replace(/[.!?;"]/g, ' ')
    .replace(/,(?!\d)/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

/** Leest vanaf `i` een duur, zoals "8 minuten", "1 minuut en 30 seconden", "een kwartier", "half uur". */
function leesDuur(w: string[], i: number): { ms: number; eind: number } | null {
  let ms = 0
  let j = i
  let gevonden = false
  while (j < w.length) {
    let k = j
    if (gevonden && w[k] === 'en') k++
    let getal = leesGetal(w[k] ?? '')
    if (getal === 1 && w[k] === 'een' && eenheidMs(w[k + 1] ?? '') === null && w[k + 1] !== 'half') getal = null
    let eenheid: number | null
    if (getal !== null && (w[k + 1] === 'half' || w[k + 1] === 'halve') && eenheidMs(w[k + 2] ?? '') !== null) {
      // "een half uur"
      eenheid = eenheidMs(w[k + 2])
      ms += 0.5 * eenheid!
      j = k + 3
      gevonden = true
      continue
    }
    if (getal === null && eenheidMs(w[k] ?? '') === 900_000) {
      ms += 900_000
      j = k + 1
      gevonden = true
      continue
    }
    if (getal === null) break
    eenheid = eenheidMs(w[k + 1] ?? '')
    if (eenheid === null) break
    ms += getal * eenheid
    j = k + 2
    gevonden = true
  }
  return gevonden ? { ms: Math.round(ms), eind: j } : null
}

const hoofdletter = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('nl') + s.slice(1) : s)

function naamVan(w: string[]): string {
  const x = [...w]
  while (x.length && VULWOORDEN.has(x[0])) x.shift()
  while (x.length && VULWOORDEN.has(x[x.length - 1])) x.pop()
  return hoofdletter(x.join(' '))
}

/**
 * Begrijpt een ingesproken zin; `null` als er geen duur in zit. Een naam die de app niet hoorde is leeg; bij "start"
 * wordt dat "Timer".
 */
export function begrijp(tekst: string): Ingesproken | null {
  let w = woorden(tekst)
  const start = w.length > 0 && START.test(w[0])
  if (start) w = w.slice(1)

  // De naam: alles vóór het eerste getal of de eerste duur.
  let i = 0
  while (i < w.length && leesGetal(w[i]) === null && eenheidMs(w[i]) !== 900_000 && w[i] !== 'doorlopend') i++
  const naam = naamVan(w.slice(0, i))

  let herhalen: Herhalen = 1
  if (w[i] === 'doorlopend') {
    herhalen = 'doorlopend'
    i++
  } else if (leesGetal(w[i] ?? '') !== null && HERHAAL.test(w[i + 1] ?? '')) {
    herhalen = Math.max(1, Math.min(MAX_RONDES, Math.round(leesGetal(w[i])!)))
    i += 2
  }

  // De stappen: een duur met daarna (of, als er woorden vóór de eerste duur staan, daarvóór) de naam van de stap.
  const stappen: IngesprokenStap[] = []
  const losseWoorden: string[] = []
  let naamVooraf = false
  let begin = true
  while (i < w.length) {
    const d = leesDuur(w, i)
    if (d) {
      if (naamVooraf || (begin && losseWoorden.length > 0)) {
        naamVooraf = true
        stappen.push({ naam: naamVan(losseWoorden), duurMs: d.ms })
        losseWoorden.length = 0
      } else {
        if (stappen.length && losseWoorden.length) stappen[stappen.length - 1].naam = naamVan(losseWoorden)
        losseWoorden.length = 0
        stappen.push({ naam: '', duurMs: d.ms })
      }
      begin = false
      i = d.eind
    } else {
      if (w[i] === 'doorlopend') herhalen = 'doorlopend'
      else if (!VULWOORDEN.has(w[i]) || losseWoorden.length) losseWoorden.push(w[i])
      i++
    }
  }
  if (!naamVooraf && stappen.length && losseWoorden.length) {
    const n = naamVan(losseWoorden)
    if (/^(doorlopend|herhalen)$/.test(n.toLocaleLowerCase('nl'))) herhalen = 'doorlopend'
    else stappen[stappen.length - 1].naam = n
  }

  const geldig = stappen.filter((s) => s.duurMs >= 1000 && s.duurMs <= MAX_STAP_MS)
  if (geldig.length === 0) return null
  if (start) {
    return {
      soort: 'start',
      naam: naam || 'Timer',
      stappen: geldig.slice(0, 1).map((s) => ({ ...s, naam: '' })),
      herhalen: 1,
    }
  }
  return { soort: 'maak', naam, stappen: geldig, herhalen }
}

/** Kiest uit wat Chrome mogelijk verstond (beste eerst) de eerste zin die de app begrijpt. */
export function begrijpBeste(alternatieven: string[]): { tekst: string; uitkomst: Ingesproken } | null {
  for (const tekst of alternatieven) {
    const uitkomst = begrijp(tekst)
    if (uitkomst) return { tekst, uitkomst }
  }
  return null
}
