import { describe, expect, it } from 'vitest'
import { begrijp, leesGetal } from './spraakTimer'

const min = (m: number) => m * 60_000
const sec = (s: number) => s * 1000

describe('spraak: timer maken (F3, AC16)', () => {
  it('pasta 8 minuten', () => {
    expect(begrijp('pasta 8 minuten')).toEqual({
      soort: 'maak',
      naam: 'Pasta',
      stappen: [{ naam: '', duurMs: min(8) }],
      herhalen: 1,
    })
  })
  it('thee vier minuten', () => {
    expect(begrijp('Thee vier minuten.')).toMatchObject({ naam: 'Thee', stappen: [{ duurMs: min(4) }] })
  })
  it('interval 8 keer 30 seconden werk 30 seconden rust', () => {
    expect(begrijp('interval 8 keer 30 seconden werk 30 seconden rust')).toEqual({
      soort: 'maak',
      naam: 'Interval',
      stappen: [
        { naam: 'Werk', duurMs: sec(30) },
        { naam: 'Rust', duurMs: sec(30) },
      ],
      herhalen: 8,
    })
  })
  it('met de naam van de stap ervoor', () => {
    expect(begrijp('interval acht keer werk 20 seconden rust 10 seconden')).toMatchObject({
      herhalen: 8,
      stappen: [
        { naam: 'Werk', duurMs: sec(20) },
        { naam: 'Rust', duurMs: sec(10) },
      ],
    })
  })
  it('8x en doorlopend', () => {
    expect(begrijp('planken 3x 1 minuut')).toMatchObject({
      naam: 'Planken',
      herhalen: 3,
      stappen: [{ duurMs: min(1) }],
    })
    expect(begrijp('ademen doorlopend 4 seconden in 4 seconden uit')).toMatchObject({
      herhalen: 'doorlopend',
      stappen: [
        { naam: 'In', duurMs: sec(4) },
        { naam: 'Uit', duurMs: sec(4) },
      ],
    })
  })
  it('samengestelde duur', () => {
    expect(begrijp('eieren 6 minuten en 30 seconden')).toMatchObject({ stappen: [{ duurMs: sec(390) }] })
    expect(begrijp('rijst 1 uur 5 minuten')).toMatchObject({ stappen: [{ duurMs: min(65) }] })
    expect(begrijp('pizza 8:30')).toMatchObject({ stappen: [{ duurMs: sec(510) }] })
  })
  it('zonder naam: naam leeg', () => {
    expect(begrijp('5 minuten')).toMatchObject({ soort: 'maak', naam: '' })
  })
  it('zonder duur: null', () => {
    expect(begrijp('pasta')).toBeNull()
  })
})

describe('spraak: eenmalige timer (F23, AC17)', () => {
  it('start timer van 6 minuten', () => {
    expect(begrijp('start timer van 6 minuten')).toEqual({
      soort: 'start',
      naam: 'Timer',
      stappen: [{ naam: '', duurMs: min(6) }],
      herhalen: 1,
    })
  })
  it('zet een timer op 10 minuten', () => {
    expect(begrijp('Zet een timer op tien minuten')).toMatchObject({
      soort: 'start',
      naam: 'Timer',
      stappen: [{ duurMs: min(10) }],
    })
  })
  it('begin een timer van anderhalve minuut', () => {
    expect(begrijp('begin een timer van anderhalve minuut')).toMatchObject({ stappen: [{ duurMs: sec(90) }] })
  })
  it('een kwartier en een half uur', () => {
    expect(begrijp('start een kwartier')).toMatchObject({ stappen: [{ duurMs: min(15) }] })
    expect(begrijp('zet een timer op een half uur')).toMatchObject({ stappen: [{ duurMs: min(30) }] })
    expect(begrijp('start timer van een minuut')).toMatchObject({ stappen: [{ duurMs: min(1) }] })
  })
  it('start pasta 10 minuten', () => {
    expect(begrijp('start pasta 10 minuten')).toMatchObject({
      soort: 'start',
      naam: 'Pasta',
      stappen: [{ duurMs: min(10) }],
    })
  })
})

describe('getallen', () => {
  it('woorden', () => {
    expect(leesGetal('vijfentwintig')).toBe(25)
    expect(leesGetal('negentien')).toBe(19)
    expect(leesGetal('1,5')).toBe(1.5)
  })
})
