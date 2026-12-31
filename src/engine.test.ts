import { describe, expect, it } from 'vitest'
import {
  type TimerDef,
  alarmKlinkt,
  alarmeert,
  eindMoment,
  formatTijd,
  gebeurtenissen,
  hervat,
  leesDuur,
  markeerKlaar,
  opbouw,
  opnieuw,
  pauzeer,
  positie,
  rondeEraf,
  rondeErbij,
  rondeTekst,
  sorteerNuBezig,
  start,
  totaleDuur,
  verkort,
  verleng,
  volgendeStap,
  vorigeStap,
} from './engine'

const s = (sec: number) => sec * 1000
const eitje: TimerDef = { id: 'e', naam: 'Eitje zacht', stappen: [{ id: 'a', naam: '', duurMs: s(360) }], herhalen: 1 }
const interval: TimerDef = {
  id: 'i',
  naam: 'Interval',
  stappen: [
    { id: 'w', naam: 'Werk', duurMs: s(20) },
    { id: 'r', naam: 'Rust', duurMs: s(10) },
  ],
  herhalen: 8,
}
const T0 = 1_000_000

describe('engine', () => {
  it('AC2: start op 6:00 en telt af; +1 min maakt er 7:00 van', () => {
    const l = start(eitje, T0)
    const p = positie(l, T0)
    expect(p.fase === 'stap' && formatTijd(p.resterendMs)).toBe('6:00')
    const p2 = positie(l, T0 + s(1))
    expect(p2.fase === 'stap' && formatTijd(p2.resterendMs)).toBe('5:59')
    const v = verleng(l, T0 + s(1))
    const p3 = positie(v, T0 + s(1))
    expect(p3.fase === 'stap' && formatTijd(p3.resterendMs)).toBe('6:59')
  })

  it('AC4: Werk, Rust, … ronde 1 t/m 8, totaal 4:00, daarna klaar', () => {
    expect(totaleDuur(interval)).toBe(s(240))
    const l = start(interval, T0)
    const at = (sec: number) => positie(l, T0 + s(sec))
    expect(at(0)).toMatchObject({
      fase: 'stap',
      ronde: 1,
      rondes: 8,
      stap: { naam: 'Werk' },
      volgende: { naam: 'Rust' },
    })
    expect(at(20)).toMatchObject({ fase: 'stap', ronde: 1, stap: { naam: 'Rust' } })
    expect(at(30)).toMatchObject({ fase: 'stap', ronde: 2, stap: { naam: 'Werk' } })
    expect(at(235)).toMatchObject({ fase: 'stap', ronde: 8, stap: { naam: 'Rust' }, volgende: null })
    expect(at(240)).toMatchObject({ fase: 'klaar', klaarOpMs: T0 + s(240) })
    expect(eindMoment(l)).toBe(T0 + s(240))
  })

  it('AC5: Doorlopend begint na de laatste stap weer bij de eerste, ook na uren', () => {
    const l = start({ ...interval, herhalen: 'doorlopend' }, T0)
    expect(positie(l, T0 + s(240))).toMatchObject({ fase: 'stap', ronde: 9, rondes: null, stap: { naam: 'Werk' } })
    expect(positie(l, T0 + s(3600 * 10 + 25))).toMatchObject({ fase: 'stap', ronde: 1201, stap: { naam: 'Rust' } })
    expect(eindMoment(l)).toBeNull()
  })

  it('AC7: pauzeren houdt de tijd vast, doorgaan gaat verder vanaf dezelfde tijd', () => {
    let l = start(eitje, T0)
    l = pauzeer(l, T0 + s(60))
    const p = positie(l, T0 + s(3600))
    expect(p.fase === 'stap' && formatTijd(p.resterendMs)).toBe('5:00')
    l = hervat(l, T0 + s(3600))
    const p2 = positie(l, T0 + s(3610))
    expect(p2.fase === 'stap' && formatTijd(p2.resterendMs)).toBe('4:50')
    // Het object is JSON (F15): opslaan en teruglezen geeft hetzelfde.
    expect(JSON.parse(JSON.stringify(l))).toEqual(l)
  })

  it('AC8: na 5 minuten weg is een timer van 3 × 1:00 afgelopen', () => {
    const l = start({ ...eitje, stappen: [{ id: 'a', naam: '', duurMs: s(60) }], herhalen: 3 }, T0)
    expect(positie(l, T0 + s(300)).fase).toBe('klaar')
  })

  it('volgende en vorige stap', () => {
    let l = start(interval, T0)
    l = volgendeStap(l, T0 + s(5))
    expect(positie(l, T0 + s(5))).toMatchObject({ stap: { naam: 'Rust' }, ronde: 1 })
    expect(positie(l, T0 + s(5)).fase === 'stap' && positie(l, T0 + s(5))).toMatchObject({ resterendMs: s(10) })
    // Binnen 2 s na het begin: naar de vorige stap; later: naar het begin van de huidige.
    l = vorigeStap(l, T0 + s(6))
    expect(positie(l, T0 + s(6))).toMatchObject({ stap: { naam: 'Werk' }, ronde: 1, resterendMs: s(20) })
    l = vorigeStap(l, T0 + s(10))
    expect(positie(l, T0 + s(10))).toMatchObject({ stap: { naam: 'Werk' }, resterendMs: s(20) })
  })

  it('F25/AC20: aftellen 5 s vóór de eerste stap, met tikjes; overslaan begint meteen', () => {
    const l = start({ ...interval, aftellen: true }, T0)
    expect(positie(l, T0 + s(2))).toMatchObject({ fase: 'aftellen', resterendMs: s(3), volgende: { naam: 'Werk' } })
    expect(positie(l, T0 + s(5))).toMatchObject({ fase: 'stap', stap: { naam: 'Werk' }, resterendMs: s(20) })
    const tikken = gebeurtenissen(l, T0, T0 + s(5)).filter((g) => g.soort === 'tik')
    expect(tikken.map((g) => (g.opMs - T0) / 1000)).toEqual([1, 2, 3, 4])
    const o = volgendeStap(l, T0 + s(1))
    expect(positie(o, T0 + s(1))).toMatchObject({ fase: 'stap', stap: { naam: 'Werk' }, resterendMs: s(20) })
    expect(start(interval, T0).aftellenMs).toBe(0)
  })

  it('AC6: gebeurtenissen: tikjes in de laatste 5 s, einde stap, einde timer', () => {
    const l = start({ ...interval, herhalen: 1 }, T0)
    const g = gebeurtenissen(l, T0, T0 + s(30))
    expect(g.map((x) => [x.soort, (x.opMs - T0) / 1000])).toEqual([
      ['aankondiging', 11.5],
      ['tik', 15],
      ['tik', 16],
      ['tik', 17],
      ['tik', 18],
      ['tik', 19],
      ['stapKlaar', 20],
      ['tik', 25],
      ['tik', 26],
      ['tik', 27],
      ['tik', 28],
      ['tik', 29],
      ['timerKlaar', 30],
    ])
    expect(gebeurtenissen(l, T0 + s(20), T0 + s(21))).toEqual([])
    expect(g[0]).toMatchObject({ volgende: { naam: 'Rust' }, volgendeNr: 2 })
    expect(g[1]).toMatchObject({ seconde: 5 })
    expect(gebeurtenissen(l, T0, T0 + s(30), { tikjes: false }).map((x) => x.soort)).toEqual([
      'aankondiging',
      'stapKlaar',
      'timerKlaar',
    ])
  })

  it('F22: klaar en opnieuw', () => {
    let l = start(eitje, T0)
    l = markeerKlaar(l, T0 + s(400))
    expect(positie(l, T0 + s(500))).toEqual({ fase: 'klaar', klaarOpMs: T0 + s(360) })
    const o = opnieuw(l, T0 + s(500))
    expect(o.id).toBe(l.id)
    expect(positie(o, T0 + s(500))).toMatchObject({ fase: 'stap', resterendMs: s(360) })
  })

  it('wijzigen van de bewaarde timer raakt de lopende niet', () => {
    const def = structuredClone(eitje)
    const l = start(def, T0)
    def.stappen[0].duurMs = s(1)
    expect(positie(l, T0)).toMatchObject({ resterendMs: s(360) })
  })
})

describe('weergave en invoer', () => {
  it('rondeTekst: naam en "ronde x van y begonnen", zonder totaal bij Doorlopend, niets bij één keer (F10)', () => {
    expect(rondeTekst('Interval', 2, 8)).toEqual(['Interval', 'ronde 2 van 8 begonnen'])
    expect(rondeTekst('Interval', 4, null)).toEqual(['Interval', 'ronde 4 begonnen'])
    expect(rondeTekst(' ', 1, 3)).toEqual(['', 'Ronde 1 van 3 begonnen'])
    expect(rondeTekst('Pasta', 1, 1)).toBeNull()
  })

  it('formatTijd', () => {
    expect(formatTijd(s(360))).toBe('6:00')
    expect(formatTijd(s(30))).toBe('0:30')
    expect(formatTijd(1)).toBe('0:01')
    expect(formatTijd(0)).toBe('0:00')
    expect(formatTijd(s(3900))).toBe('1:05:00')
  })
  it('opbouw (F5)', () => {
    expect(opbouw(eitje)).toBe('6 minuten')
    expect(opbouw({ ...eitje, stappen: [{ id: 'a', naam: '', duurMs: s(5410) }] })).toBe(
      '1 uur, 30 minuten, 10 seconden',
    )
    expect(opbouw({ ...eitje, stappen: [{ id: 'a', naam: '', duurMs: s(61) }], herhalen: 3 })).toBe(
      '3 × 1 minuut, 1 seconde',
    )
    expect(opbouw(interval)).toBe('8 × (0:20 + 0:10)')
    expect(opbouw({ ...interval, herhalen: 1 })).toBe('0:20 + 0:10')
    expect(opbouw({ ...interval, herhalen: 'doorlopend' })).toBe('Doorlopend (0:20 + 0:10)')
  })
  it('leesDuur (§6.3): "8", "830", "8:30", "1:00:00"', () => {
    expect(leesDuur('8')).toBe(s(480))
    expect(leesDuur('830')).toBe(s(510))
    expect(leesDuur('8:30')).toBe(s(510))
    expect(leesDuur('1:00:00')).toBe(s(3600))
    expect(leesDuur('0')).toBeNull()
    expect(leesDuur('8:75')).toBeNull()
    expect(leesDuur('875')).toBeNull()
    expect(leesDuur('abc')).toBeNull()
  })
})

describe('verlengen na afloop (F11)', () => {
  const t: TimerDef = { id: 'p', naam: 'Pasta', stappen: [{ id: 's', naam: '', duurMs: 480_000 }], herhalen: 1 }
  it('+1 min bij het alarm laat de timer nog 1:00 lopen', () => {
    const l = start(t, 0)
    expect(alarmeert(l, 481_000)).toBe(true)
    const v = verleng(l, 490_000)
    expect(alarmeert(v, 490_000)).toBe(false)
    const p = positie(v, 490_000)
    expect(p.fase === 'stap' && p.resterendMs).toBe(60_000)
    expect(eindMoment(v)).toBe(550_000)
  })
  it('+1 min na stoppen van het alarm start hem weer', () => {
    const k = markeerKlaar(start(t, 0), 500_000)
    const v = verleng(k, 600_000)
    expect(v.klaarOpMs).toBeUndefined()
    expect(positie(v, 630_000).fase).toBe('stap')
  })

  it('Nu bezig: afgelopen, dan lopend op eindtijd, dan gepauzeerd, dan klaar', () => {
    const def = (id: string, sec: number): TimerDef => ({
      ...eitje,
      id,
      naam: id,
      stappen: [{ id: 'a', naam: '', duurMs: s(sec) }],
    })
    const nu = T0 + s(100)
    const lang = { ...start(def('lang', 3600), T0), id: 'lang' }
    const kort = { ...start(def('kort', 300), T0), id: 'kort' }
    const af = { ...start(def('af', 60), T0), id: 'af' }
    const pauzeKort = { ...pauzeer(start(def('pk', 200), T0), T0 + s(10)), id: 'pk' }
    const pauzeLang = { ...pauzeer(start(def('pl', 900), T0), T0 + s(10)), id: 'pl' }
    const klaar = { ...markeerKlaar(start(def('k', 30), T0), T0 + s(40)), id: 'k' }
    const volgorde = sorteerNuBezig([klaar, pauzeLang, lang, pauzeKort, kort, af], nu).map((l) => l.id)
    expect(volgorde).toEqual(['af', 'kort', 'lang', 'pk', 'pl', 'k'])
  })
})

describe('een ronde erbij (F9, AC23)', () => {
  const eind = T0 + s(240)
  it('tijdens het lopen: 1 van 9, eindtijd een ronde later, stap loopt door', () => {
    const l = rondeErbij(start(interval, T0), T0 + s(5))
    expect(positie(l, T0 + s(5))).toMatchObject({ ronde: 1, rondes: 9, resterendMs: s(15) })
    expect(eindMoment(l)).toBe(eind + s(30))
    expect(interval.herhalen).toBe(8)
  })
  it('gepauzeerd blijft gepauzeerd', () => {
    const l = rondeErbij(pauzeer(start(interval, T0), T0 + s(5)), T0 + s(50))
    expect(positie(l, T0 + s(90))).toMatchObject({ rondes: 9, resterendMs: s(15) })
  })
  it('na afloop, ook na Stoppen, begint ronde 9 meteen, zonder oude gebeurtenissen', () => {
    const l = verleng(start(interval, T0), T0, s(10))
    const klaar = eind + s(10)
    const nu = klaar + s(20)
    for (const af of [l, markeerKlaar(l, nu)]) {
      const v = rondeErbij(af, nu)
      expect(positie(v, nu)).toMatchObject({ fase: 'stap', ronde: 9, rondes: 9, resterendMs: s(20) })
      expect(gebeurtenissen(v, nu - 250, nu + 250)).toEqual([])
      expect(eindMoment(v)).toBe(nu + s(30))
      expect(positie(opnieuw(v, nu), nu)).toMatchObject({ ronde: 1, rondes: 8 })
    }
  })
  it('niet bij Eén keer, Doorlopend of 99 rondes', () => {
    for (const herhalen of [1, 99, 'doorlopend'] as const) {
      const l = start({ ...interval, herhalen }, T0)
      expect(rondeErbij(l, T0)).toBe(l)
    }
  })
})

describe('hoe lang het alarm klinkt (F11, AC24)', () => {
  it('10 seconden bij rondes, anders 1 minuut; de timer blijft afgelopen', () => {
    const r = start(interval, T0)
    const eindR = T0 + s(240)
    expect(alarmKlinkt(r, eindR + s(9))).toBe(true)
    expect(alarmKlinkt(r, eindR + s(10))).toBe(false)
    expect(alarmeert(r, eindR + s(10))).toBe(true)
    const e = start(eitje, T0)
    const eindE = T0 + s(360)
    expect(alarmKlinkt(e, eindE + s(59))).toBe(true)
    expect(alarmKlinkt(e, eindE + s(60))).toBe(false)
    expect(alarmKlinkt(markeerKlaar(r, eindR + s(1)), eindR + s(2))).toBe(false)
  })
})

describe('tijd en rondes eraf (F9, AC25)', () => {
  it('kort alleen de huidige stap in, ook gepauzeerd', () => {
    const l = verkort(start(interval, T0), T0 + s(5), s(10))
    expect(positie(l, T0 + s(5))).toMatchObject({ stap: { naam: 'Werk' }, ronde: 1, resterendMs: s(5) })
    expect(positie(l, T0 + s(10))).toMatchObject({ stap: { naam: 'Rust' }, resterendMs: s(10) })
    expect(eindMoment(l)).toBe(T0 + s(230))
    const p = verkort(pauzeer(start(eitje, T0), T0 + s(60)), T0 + s(90), s(30))
    expect(positie(p, T0 + s(100))).toMatchObject({ resterendMs: s(270) })
  })
  it('niet als er niet meer dan die tijd over is, en niet na afloop', () => {
    const l = start(interval, T0)
    expect(verkort(l, T0 + s(10), s(10))).toBe(l)
    expect(verkort(l, T0, s(30))).toBe(l)
    expect(verkort(l, T0 + s(241), s(10))).toBe(l)
  })
  it('inkorten tot onder 5 seconden laat geen gemiste tikjes alsnog horen', () => {
    const nu = T0 + s(7)
    const l = verkort(start(interval, T0), nu, s(10))
    expect(gebeurtenissen(l, nu, nu + 900)).toEqual([])
    expect(gebeurtenissen(l, nu, nu + s(1))).toMatchObject([{ soort: 'tik', seconde: 2 }])
  })
  it('een ronde eraf tot de huidige ronde de laatste is', () => {
    const nu = T0 + s(6 * 30 + 5)
    const l = rondeEraf(start(interval, T0), nu)
    expect(positie(l, nu)).toMatchObject({ ronde: 7, rondes: 7, resterendMs: s(15) })
    expect(eindMoment(l)).toBe(T0 + s(210))
    expect(rondeEraf(l, nu)).toBe(l)
    expect(positie(rondeErbij(l, nu), nu)).toMatchObject({ rondes: 8 })
    expect(positie(opnieuw(l, nu), nu)).toMatchObject({ rondes: 8 })
  })
  it('blijft een timer met rondes als er nog maar één over is; niet bij Eén keer of Doorlopend', () => {
    const l = rondeEraf(start({ ...interval, herhalen: 2 }, T0), T0)
    expect(positie(l, T0)).toMatchObject({ ronde: 1, rondes: 1 })
    expect(positie(rondeErbij(l, T0 + s(40)), T0 + s(40))).toMatchObject({ ronde: 2, rondes: 2 })
    for (const herhalen of [1, 'doorlopend'] as const) {
      const x = start({ ...interval, herhalen }, T0)
      expect(rondeEraf(x, T0)).toBe(x)
    }
  })
})
