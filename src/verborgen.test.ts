import { describe, expect, it } from 'vitest'
import { telOnder } from './verborgen'

describe('Nog x timers (§6.2)', () => {
  it('telt regels die voor meer dan de helft onder de rand staan', () => {
    const rows = [0, 60, 120, 180, 240].map((top) => ({ top, bottom: top + 60 }))
    expect(telOnder(rows, 300)).toBe(0)
    expect(telOnder(rows, 200)).toBe(2)
    expect(telOnder(rows, 215)).toBe(1)
  })
})
