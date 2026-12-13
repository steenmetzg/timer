import { describe, expect, it } from 'vitest'
import { cijfersNaarMs, leesCijfers, msNaarCijfers, normaliseer, toonCijfers } from './tijdInvoer'

describe('tijd typen van rechts', () => {
  it('toont de cijfers met vaste dubbele punten', () => {
    expect(toonCijfers('')).toBe('')
    expect(toonCijfers('6')).toBe('0:06')
    expect(toonCijfers('600')).toBe('6:00')
    expect(toonCijfers('1230')).toBe('12:30')
    expect(toonCijfers('13000')).toBe('1:30:00')
    expect(toonCijfers('235959')).toBe('23:59:59')
  })
  it('leest wat er in het veld staat: een cijfer erbij of eraf', () => {
    expect(leesCijfers('0:066')).toBe('66')
    expect(leesCijfers('6:000')).toBe('6000')
    expect(leesCijfers('0:0')).toBe('')
    expect(leesCijfers('23:59:591')).toBeNull()
  })
  it('rekent om naar ms en terug', () => {
    expect(cijfersNaarMs('600')).toBe(360_000)
    expect(cijfersNaarMs('13000')).toBe(5_400_000)
    expect(msNaarCijfers(360_000)).toBe('600')
    expect(normaliseer('90')).toBe('130')
  })
})
