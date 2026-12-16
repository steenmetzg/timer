import { afterEach, describe, expect, it, vi } from 'vitest'

class NepNode {
  connect(x: unknown) {
    return x
  }
  disconnect() {}
}
const gestart: number[] = []
const gestopt: number[] = []
class NepOsc extends NepNode {
  type = ''
  frequency = { value: 0 }
  start(t: number) {
    gestart.push(t)
  }
  stop(t?: number) {
    if (t === undefined) gestopt.push(1)
  }
}
class NepGain extends NepNode {
  gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }
}
class NepContext {
  currentTime = 100
  state = 'running'
  destination = {}
  createOscillator() {
    return new NepOsc()
  }
  createGain() {
    return new NepGain()
  }
  resume() {
    return Promise.resolve()
  }
}

describe('alarm vooruit inplannen (O2)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('zet het hele alarm op de klok van de geluidskaart en haalt het weg bij een wijziging', async () => {
    vi.stubGlobal('AudioContext', NepContext)
    const { planAlarm, heeftAlarmPlan, houdAlarmen } = await import('./geluid')
    const nu = Date.now()
    planAlarm('a', nu + 10_000, 0.8, 'klassiek', 1500, 60_000)
    // 40 keer het patroon van 4 piepjes, het eerste 10 seconden vanaf nu.
    expect(gestart).toHaveLength(160)
    expect(Math.min(...gestart)).toBeCloseTo(110, 1)
    expect(heeftAlarmPlan('a')).toBe(true)
    // Dezelfde planning nog eens: niets nieuws.
    planAlarm('a', nu + 10_000, 0.8, 'klassiek', 1500, 60_000)
    expect(gestart).toHaveLength(160)
    // Verlengd: de oude piepjes weg, nieuwe erbij.
    planAlarm('a', nu + 20_000, 0.8, 'klassiek', 1500, 60_000)
    expect(gestopt).toHaveLength(160)
    expect(gestart).toHaveLength(320)
    houdAlarmen(new Set())
    expect(heeftAlarmPlan('a')).toBe(false)
    expect(gestopt).toHaveLength(320)
  })
})
