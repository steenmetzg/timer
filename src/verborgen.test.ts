import { describe, expect, it } from 'vitest'
import { telVerborgen } from './verborgen'

describe('lipjes boven en onder een lijst (§6.2)', () => {
  it('telt regels die voor meer dan de helft buiten beeld staan', () => {
    const rows = [0, 60, 120, 180, 240].map((top) => ({ top, bottom: top + 60 }))
    expect(telVerborgen(rows, 0, 300)).toEqual({ boven: 0, onder: 0 })
    expect(telVerborgen(rows, 0, 200)).toEqual({ boven: 0, onder: 2 })
    expect(telVerborgen(rows, 100, 215)).toEqual({ boven: 2, onder: 1 })
  })
})
