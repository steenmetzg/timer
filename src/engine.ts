/**
 * De timer-engine (SPEC §8): alles wordt berekend uit de klok, nooit door tikken op te tellen (F13). Een lopende
 * timer is een klein object dat in localStorage past (F15); waar hij is (aftellen, stap, ronde, resterende tijd)
 * volgt steeds opnieuw uit dat object en het huidige moment. Geen React, zodat dit los te testen is.
 */

export interface Stap {
  id: string
  naam: string
  duurMs: number
}

export type Herhalen = number | 'doorlopend'

export interface TimerDef {
  id: string
  naam: string
  stappen: Stap[]
  herhalen: Herhalen
  schermAan?: boolean
  aftellen?: boolean
  /** Timer met stappen (§6.3); zonder: één stap zonder naam. Ontbreekt het, dan: meer dan één stap. */
  metStappen?: boolean
  /** De stappen van toen "Timer met stappen" werd uitgezet, zodat ze terugkomen als je het weer aanzet. */
  bewaardeStappen?: Stap[]
  /** Aftellen met spraak in plaats van tikjes (F10). */
  spraakAftellen?: boolean
}

export interface Lopend {
  id: string
  /** De bewaarde timer, of geen bij een eenmalige timer (F23). */
  timerId?: string
  /** Een kopie van de timer bij het starten, zodat wijzigen of weggooien hem niet raakt (F7). */
  timer: TimerDef
  /** Tijd die verstreken was vóór `gestartOpMs` (pauzes niet meegeteld). */
  verstrekenMs: number
  /** Het moment waarop de timer (weer) liep; `null` = gepauzeerd. */
  gestartOpMs: number | null
  /** Aftellen vóór de eerste stap (F25), in ms (0 of 5000). */
  aftellenMs: number
  /** Verlengingen per stap: index (ronde × aantal stappen + stap) → extra ms (F9). */
  verlengd: Record<number, number>
  /** Rondes die er tijdens het lopen bij kwamen, of af gingen (negatief) (F9); de timer zelf verandert niet. */
  extraRondes?: number
  /** Bij een afgelopen timer: wanneer hij afliep (F22). */
  klaarOpMs?: number
}

export const AFTELLEN_MS = 5000
/** Hoe lang vóór het einde van een stap de volgende stap wordt genoemd (vóór "5, 4, 3, 2, 1"). */
export const AANKONDIGING_MS = 8500
export const MAX_RONDES = 99
export const MAX_STAP_MS = (23 * 3600 + 59 * 60 + 59) * 1000

export type Positie =
  | { fase: 'aftellen'; resterendMs: number; volgende: Stap }
  | {
      fase: 'stap'
      /** 1-based */
      ronde: number
      /** null bij Doorlopend */
      rondes: number | null
      stapIndex: number
      stap: Stap
      stapDuurMs: number
      resterendMs: number
      volgende: Stap | null
    }
  | { fase: 'klaar'; klaarOpMs: number }

export function rondes(t: TimerDef): number | null {
  return t.herhalen === 'doorlopend' ? null : Math.max(1, Math.min(MAX_RONDES, t.herhalen))
}

/** Het aantal rondes van deze lopende timer, met de rondes die er tijdens het lopen bij kwamen of af gingen (F9). */
export function rondesVan(l: Lopend): number | null {
  const r = rondes(l.timer)
  return r === null ? null : Math.max(1, Math.min(MAX_RONDES, r + (l.extraRondes ?? 0)))
}

/** Heeft de timer een vast aantal rondes, zodat er een ronde bij kan (F9)? Niet bij Eén keer en Doorlopend. */
export function heeftRondes(l: Lopend): boolean {
  const r = rondes(l.timer)
  return r !== null && r > 1
}

export function verstreken(l: Lopend, nu: number): number {
  return l.verstrekenMs + (l.gestartOpMs === null ? 0 : Math.max(0, nu - l.gestartOpMs))
}

export function isGepauzeerd(l: Lopend): boolean {
  return l.gestartOpMs === null
}

function stapDuur(l: Lopend, index: number): number {
  const n = l.timer.stappen.length
  return l.timer.stappen[index % n].duurMs + (l.verlengd[index] ?? 0)
}

/** Totale duur van één doorloop van alle rondes, zonder verlengingen; `null` bij Doorlopend. */
export function totaleDuur(t: TimerDef): number | null {
  const r = rondes(t)
  const ronde = t.stappen.reduce((som, s) => som + s.duurMs, 0)
  return r === null ? null : ronde * r
}

interface Plek {
  index: number
  beginMs: number
}

/**
 * Zoekt de stap (globale index) waarin tijd `t` (na het aftellen) valt. Doorloopt de stappen; bij Doorlopend slaan
 * we hele rondes zonder verlenging in één keer over, zodat dit ook na uren snel blijft.
 */
function zoekPlek(l: Lopend, t: number): Plek | null {
  const n = l.timer.stappen.length
  const r = rondesVan(l)
  const totaal = r === null ? Infinity : r * n
  const rondeDuur = l.timer.stappen.reduce((s, x) => s + x.duurMs, 0)
  const verlengdeIndexen = Object.keys(l.verlengd).map(Number)
  const laatsteVerlengd = verlengdeIndexen.length ? Math.max(...verlengdeIndexen) : -1
  let index = 0
  let begin = 0
  while (index < totaal) {
    if (index % n === 0 && index > laatsteVerlengd && rondeDuur > 0) {
      const heleRondes = Math.floor((t - begin) / rondeDuur)
      const maxRondes = r === null ? heleRondes : Math.min(heleRondes, (totaal - index) / n)
      if (maxRondes > 0) {
        index += maxRondes * n
        begin += maxRondes * rondeDuur
        continue
      }
    }
    const d = stapDuur(l, index)
    if (t < begin + d) return { index, beginMs: begin }
    begin += d
    index++
  }
  return null
}

export function positie(l: Lopend, nu: number): Positie {
  if (l.klaarOpMs !== undefined) return { fase: 'klaar', klaarOpMs: l.klaarOpMs }
  const v = verstreken(l, nu)
  const eerste = l.timer.stappen[0]
  if (v < l.aftellenMs) return { fase: 'aftellen', resterendMs: l.aftellenMs - v, volgende: eerste }
  const t = v - l.aftellenMs
  const plek = zoekPlek(l, t)
  const n = l.timer.stappen.length
  if (!plek) return { fase: 'klaar', klaarOpMs: eindMoment(l) ?? nu }
  const r = rondesVan(l)
  const duur = stapDuur(l, plek.index)
  const laatste = r !== null && plek.index === r * n - 1
  return {
    fase: 'stap',
    ronde: Math.floor(plek.index / n) + 1,
    rondes: r,
    stapIndex: plek.index % n,
    stap: l.timer.stappen[plek.index % n],
    stapDuurMs: duur,
    resterendMs: plek.beginMs + duur - t,
    volgende: laatste ? null : l.timer.stappen[(plek.index + 1) % n],
  }
}

/** Het moment waarop de timer afloopt als hij blijft lopen; `null` bij Doorlopend of gepauzeerd. */
export function eindMoment(l: Lopend): number | null {
  const r = rondesVan(l)
  if (r === null || l.gestartOpMs === null) return null
  const n = l.timer.stappen.length
  let totaal = l.aftellenMs
  for (let i = 0; i < r * n; i++) totaal += stapDuur(l, i)
  return l.gestartOpMs + (totaal - l.verstrekenMs)
}

/** Resterende tijd van de hele timer (alle stappen en rondes), ook als hij gepauzeerd is; Infinity bij Doorlopend. */
export function resterendTotaal(l: Lopend, nu: number): number {
  const eind = eindMoment(l.gestartOpMs === null ? { ...l, gestartOpMs: nu } : l)
  return eind === null ? Infinity : eind - nu
}

/**
 * Volgorde van Nu bezig (§6.2): eerst afgelopen maar nog niet gestopt, dan lopend (wie het eerst klaar is bovenaan),
 * dan gepauzeerd (minste resterende tijd bovenaan), dan gestopt ("klaar"). Bij gelijke stand blijft de volgorde.
 */
export function sorteerNuBezig(lijst: Lopend[], nu: number): Lopend[] {
  const sleutel = (l: Lopend): [number, number] => {
    if (l.klaarOpMs !== undefined) return [3, l.klaarOpMs]
    if (alarmeert(l, nu)) return [0, eindMoment(l) ?? nu]
    if (isGepauzeerd(l)) return [2, resterendTotaal(l, nu)]
    return [1, resterendTotaal(l, nu)]
  }
  return lijst
    .map((l, i) => ({ l, i, k: sleutel(l) }))
    .sort((a, b) => a.k[0] - b.k[0] || (a.k[1] === b.k[1] ? 0 : a.k[1] < b.k[1] ? -1 : 1) || a.i - b.i)
    .map((x) => x.l)
}

let teller = 0
export function nieuwId(): string {
  teller = (teller + 1) % 1_000_000
  return `${Date.now().toString(36)}-${teller.toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function start(timer: TimerDef, nu: number, opties: { timerId?: string } = {}): Lopend {
  return {
    id: nieuwId(),
    timerId: opties.timerId,
    timer: structuredClone(timer),
    verstrekenMs: 0,
    gestartOpMs: nu,
    aftellenMs: timer.aftellen ? AFTELLEN_MS : 0,
    verlengd: {},
  }
}

export function pauzeer(l: Lopend, nu: number): Lopend {
  if (l.gestartOpMs === null || l.klaarOpMs !== undefined) return l
  return { ...l, verstrekenMs: verstreken(l, nu), gestartOpMs: null }
}

export function hervat(l: Lopend, nu: number): Lopend {
  if (l.gestartOpMs !== null || l.klaarOpMs !== undefined) return l
  return { ...l, gestartOpMs: nu }
}

/** Zet de verstreken tijd op `v`, met behoud van lopen of pauze. */
function zetVerstreken(l: Lopend, v: number, nu: number): Lopend {
  return { ...l, verstrekenMs: Math.max(0, v), gestartOpMs: l.gestartOpMs === null ? null : nu }
}

/**
 * Verlengt de huidige stap met `ms` (F9). Na afloop (F11) verlengt hij de laatste stap, zodat de timer nog
 * `ms` loopt. Tijdens het aftellen of bij Doorlopend na afloop gebeurt er niets.
 */
export function verleng(l: Lopend, nu: number, ms = 60_000): Lopend {
  const v = verstreken(l, nu)
  if (l.klaarOpMs === undefined && v < l.aftellenMs) return l
  const plek = l.klaarOpMs === undefined ? zoekPlek(l, v - l.aftellenMs) : null
  if (plek) return { ...l, verlengd: { ...l.verlengd, [plek.index]: (l.verlengd[plek.index] ?? 0) + ms } }
  const r = rondesVan(l)
  if (r === null) return l
  const laatste = r * l.timer.stappen.length - 1
  let totaal = l.aftellenMs
  for (let i = 0; i <= laatste; i++) totaal += stapDuur(l, i)
  const { klaarOpMs: _, ...rest } = l
  return {
    ...rest,
    verlengd: { ...l.verlengd, [laatste]: (l.verlengd[laatste] ?? 0) + ms },
    verstrekenMs: totaal,
    gestartOpMs: nu,
  }
}

/**
 * Eén ronde erbij (F9), tot hoogstens `MAX_RONDES`. Na afloop (F11) begint die extra ronde meteen. Bij Eén keer en
 * Doorlopend gebeurt er niets.
 */
export function rondeErbij(l: Lopend, nu: number): Lopend {
  const r = rondesVan(l)
  if (r === null || !heeftRondes(l) || r >= MAX_RONDES) return l
  const extraRondes = (l.extraRondes ?? 0) + 1
  if (positie(l, nu).fase !== 'klaar') return { ...l, extraRondes }
  let totaal = l.aftellenMs
  for (let i = 0; i < r * l.timer.stappen.length; i++) totaal += stapDuur(l, i)
  const { klaarOpMs: _, ...rest } = l
  return { ...rest, extraRondes, verstrekenMs: totaal, gestartOpMs: nu }
}

/** Kan er `ms` van de huidige stap af (F9)? Alleen als er daarna nog tijd over is. */
export function kanKorter(l: Lopend, nu: number, ms: number): boolean {
  const p = positie(l, nu)
  return p.fase === 'stap' && p.resterendMs > ms
}

/** Kort de huidige stap in met `ms` (F9); is er niet genoeg tijd over, dan gebeurt er niets. */
export function verkort(l: Lopend, nu: number, ms: number): Lopend {
  return kanKorter(l, nu, ms) ? verleng(l, nu, -ms) : l
}

/** Kan er een ronde af (F9)? Niet in de laatste ronde, na afloop, bij Eén keer of bij Doorlopend. */
export function kanRondeEraf(l: Lopend, nu: number): boolean {
  const p = positie(l, nu)
  return heeftRondes(l) && p.fase === 'stap' && p.rondes !== null && p.ronde < p.rondes
}

/** Eén ronde minder (F9); de huidige ronde loopt gewoon door. */
export function rondeEraf(l: Lopend, nu: number): Lopend {
  return kanRondeEraf(l, nu) ? { ...l, extraRondes: (l.extraRondes ?? 0) - 1 } : l
}

/** Hoe lang het eindalarm hoogstens klinkt (F11): 10 seconden bij een timer met rondes, anders 1 minuut. */
export function alarmDuur(l: Lopend): number {
  return heeftRondes(l) ? 10_000 : 60_000
}

/** Klinkt het eindalarm op dit moment nog (F11)? De timer blijft daarna afgelopen staan tot je stopt. */
export function alarmKlinkt(l: Lopend, nu: number): boolean {
  if (!alarmeert(l, nu)) return false
  const p = positie(l, nu)
  return p.fase === 'klaar' && nu - p.klaarOpMs < alarmDuur(l)
}

/** Is de timer afgelopen maar nog niet afgehandeld (het alarm gaat, F11)? */
export function alarmeert(l: Lopend, nu: number): boolean {
  return l.klaarOpMs === undefined && positie(l, nu).fase === 'klaar'
}

/** Naar het begin van de volgende stap (F9). Tijdens het aftellen: aftellen overslaan (F25). */
export function volgendeStap(l: Lopend, nu: number): Lopend {
  const v = verstreken(l, nu)
  if (l.klaarOpMs !== undefined) return l
  if (v < l.aftellenMs) return zetVerstreken(l, l.aftellenMs, nu)
  const plek = zoekPlek(l, v - l.aftellenMs)
  if (!plek) return l
  return zetVerstreken(l, l.aftellenMs + plek.beginMs + stapDuur(l, plek.index), nu)
}

/** Naar het begin van de huidige stap, of de vorige als de huidige net (minder dan 2 s) begon (F9). */
export function vorigeStap(l: Lopend, nu: number): Lopend {
  const v = verstreken(l, nu)
  if (l.klaarOpMs !== undefined || v < l.aftellenMs) return l
  const plek = zoekPlek(l, v - l.aftellenMs)
  if (!plek) return l
  const inStap = v - l.aftellenMs - plek.beginMs
  if (inStap >= 2000 || plek.index === 0) return zetVerstreken(l, l.aftellenMs + plek.beginMs, nu)
  const vorigeBegin = plek.beginMs - stapDuur(l, plek.index - 1)
  return zetVerstreken(l, l.aftellenMs + vorigeBegin, nu)
}

/** Markeert de timer als afgelopen (na het eindalarm), zodat hij als "klaar" blijft staan (F22). */
export function markeerKlaar(l: Lopend, nu: number): Lopend {
  if (l.klaarOpMs !== undefined) return l
  return { ...l, klaarOpMs: eindMoment(l) ?? nu, gestartOpMs: null }
}

/** Opnieuw starten met dezelfde stappen en rondes (F22). */
export function opnieuw(l: Lopend, nu: number): Lopend {
  return { ...start(l.timer, nu, { timerId: l.timerId }), id: l.id }
}

export type Gebeurtenis =
  | { soort: 'tik'; opMs: number; seconde: number }
  | { soort: 'aankondiging'; opMs: number; volgende: Stap; volgendeNr: number }
  | { soort: 'stapKlaar'; opMs: number; volgende: Stap }
  | { soort: 'timerKlaar'; opMs: number }

/**
 * De gebeurtenissen tussen `vanMs` (niet meegeteld) en `totMs` (wel): tikjes in de laatste 5 seconden van een stap
 * en tijdens het aftellen (F10, F25), het einde van een stap en het einde van de timer. Gebruikt om geluiden af te
 * spelen, ook als de app even niet in beeld was (dan alleen de laatste gebeurtenis laten horen).
 */
export function gebeurtenissen(l: Lopend, vanMs: number, totMs: number, opties = { tikjes: true }): Gebeurtenis[] {
  if (l.gestartOpMs === null || l.klaarOpMs !== undefined || totMs <= vanMs) return []
  const uit: Gebeurtenis[] = []
  const tot = verstreken(l, totMs)
  const van = verstreken(l, vanMs)
  const opMs = (v: number) => l.gestartOpMs! + (v - l.verstrekenMs)
  const n = l.timer.stappen.length
  const r = rondesVan(l)
  if (opties.tikjes) {
    for (let s = 1; s <= Math.floor(l.aftellenMs / 1000) - 1; s++) {
      const v = l.aftellenMs - s * 1000
      if (v > van && v <= tot) uit.push({ soort: 'tik', opMs: opMs(v), seconde: s })
    }
  }
  let index = 0
  let begin = l.aftellenMs
  const plek = zoekPlek(l, Math.max(0, van - l.aftellenMs))
  if (plek) {
    index = plek.index
    begin = l.aftellenMs + plek.beginMs
  } else if (van >= l.aftellenMs) return uit
  while (begin <= tot && (r === null || index < r * n)) {
    const eind = begin + stapDuur(l, index)
    if (opties.tikjes) {
      for (let s = 5; s >= 1; s--) {
        const v = eind - s * 1000
        if (v > begin && v > van && v <= tot) uit.push({ soort: 'tik', opMs: opMs(v), seconde: s })
      }
    }
    const laatsteStap = r !== null && index === r * n - 1
    const aankondigMs = eind - AANKONDIGING_MS
    if (!laatsteStap && n > 1 && aankondigMs > begin && aankondigMs > van && aankondigMs <= tot) {
      const nr = ((index + 1) % n) + 1
      uit.push({ soort: 'aankondiging', opMs: opMs(aankondigMs), volgende: l.timer.stappen[nr - 1], volgendeNr: nr })
    }
    if (eind > van && eind <= tot) {
      const laatste = r !== null && index === r * n - 1
      uit.push(
        laatste
          ? { soort: 'timerKlaar', opMs: opMs(eind) }
          : { soort: 'stapKlaar', opMs: opMs(eind), volgende: l.timer.stappen[(index + 1) % n] },
      )
    }
    begin = eind
    index++
  }
  return uit.sort((a, b) => a.opMs - b.opMs)
}

/**
 * Wat de spraakbegeleiding zegt aan het begin van een ronde (F10): de naam van de timer en "ronde 2 van 8 begonnen",
 * bij Doorlopend zonder totaal. `null` bij een timer die maar één keer loopt.
 */
export function rondeTekst(naam: string, ronde: number, rondes: number | null): [string, string] | null {
  if (rondes === 1) return null
  const r = rondes === null ? `ronde ${ronde} begonnen` : `ronde ${ronde} van ${rondes} begonnen`
  const n = naam.trim()
  return n ? [n, r] : ['', r.charAt(0).toUpperCase() + r.slice(1)]
}

/** "6:00", "0:30", "1:05:00"; afgerond naar boven zodat 0:00 pas verschijnt als de tijd echt op is. */
export function formatTijd(ms: number): string {
  const totaal = Math.max(0, Math.ceil(ms / 1000))
  const u = Math.floor(totaal / 3600)
  const m = Math.floor((totaal % 3600) / 60)
  const s = totaal % 60
  const ss = String(s).padStart(2, '0')
  return u > 0 ? `${u}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** De opbouw voor Mijn timers (F5): "8:00", "8 × (0:20 + 0:10)", "Doorlopend (0:30 + 0:30)". */
/** "8 minuten", "1 uur, 30 minuten, 10 seconden" (F5, voor een timer zonder stappen). */
export function tijdInWoorden(ms: number): string {
  const totaal = Math.max(0, Math.round(ms / 1000))
  const u = Math.floor(totaal / 3600)
  const m = Math.floor((totaal % 3600) / 60)
  const sec = totaal % 60
  const delen: string[] = []
  if (u) delen.push(`${u} uur`)
  if (m) delen.push(`${m} ${m === 1 ? 'minuut' : 'minuten'}`)
  if (sec || !delen.length) delen.push(`${sec} ${sec === 1 ? 'seconde' : 'seconden'}`)
  return delen.join(', ')
}

export function opbouw(t: TimerDef): string {
  const stappen =
    t.stappen.length === 1 ? [tijdInWoorden(t.stappen[0].duurMs)] : t.stappen.map((s) => formatTijd(s.duurMs))
  const binnen = stappen.length === 1 ? stappen[0] : `(${stappen.join(' + ')})`
  const r = rondes(t)
  if (r === null) return `Doorlopend ${binnen.startsWith('(') ? binnen : `(${binnen})`}`
  if (r === 1) return stappen.length === 1 ? stappen[0] : stappen.join(' + ')
  return `${r} × ${binnen}`
}

/**
 * Leest een getypte duur (SPEC §6.3): "8" = 8 minuten, "830" = 8:30, "8:30", "1:00:00". `null` als het geen
 * geldige duur is.
 */
export function leesDuur(tekst: string): number | null {
  const t = tekst.trim()
  let s: number
  if (/^\d{1,2}$/.test(t)) s = Number(t) * 60
  else if (/^\d{3,4}$/.test(t)) s = Number(t.slice(0, -2)) * 60 + Number(t.slice(-2))
  else if (/^\d{1,2}:\d{2}$/.test(t)) {
    const [m, sec] = t.split(':').map(Number)
    if (sec > 59) return null
    s = m * 60 + sec
  } else if (/^\d{1,2}:\d{2}:\d{2}$/.test(t)) {
    const [u, m, sec] = t.split(':').map(Number)
    if (m > 59 || sec > 59) return null
    s = u * 3600 + m * 60 + sec
  } else return null
  if (/^\d{3,4}$/.test(t) && Number(t.slice(-2)) > 59) return null
  const ms = s * 1000
  return ms >= 1000 && ms <= MAX_STAP_MS ? ms : null
}
