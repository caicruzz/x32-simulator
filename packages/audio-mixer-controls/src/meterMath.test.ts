import { describe, expect, it } from 'vitest'
import { MeterState, toDb } from './meterMath'

const opts = { peakHoldMs: 1000, clipLatchMs: 2000, releaseDbPerSecond: 20, clipDb: -0.1 }
const lin = (db: number) => 10 ** (db / 20)

describe('toDb', () => {
  it('converts linear peaks', () => {
    expect(toDb(1)).toBeCloseTo(0)
    expect(toDb(0.5)).toBeCloseTo(-6.02, 1)
    expect(toDb(0)).toBe(-Infinity)
  })
})

describe('MeterState', () => {
  it('rises instantly and falls at the release rate', () => {
    const m = new MeterState(opts)
    expect(m.update(lin(-6), 0).displayDb).toBeCloseTo(-6)
    expect(m.update(0, 500).displayDb).toBeCloseTo(-16)
  })
  it('holds the peak, then lets it follow the bar', () => {
    const m = new MeterState(opts)
    m.update(lin(-3), 0)
    expect(m.update(lin(-20), 900).holdDb).toBeCloseTo(-3)
    const late = m.update(lin(-20), 1100)
    expect(late.holdDb).toBeCloseTo(late.displayDb)
  })
  it('latches the clip light for the latch time', () => {
    const m = new MeterState(opts)
    expect(m.update(lin(0.5), 0).clipped).toBe(true)
    expect(m.update(lin(-30), 1900).clipped).toBe(true)
    expect(m.update(lin(-30), 2100).clipped).toBe(false)
  })
  it('reports the target zone', () => {
    const m = new MeterState(opts, [-18, -6])
    expect(m.update(lin(-12), 0).inZone).toBe(true)
    expect(m.update(lin(-3), 10).inZone).toBe(false)
    expect(new MeterState(opts).update(lin(-12), 0).inZone).toBe(false)
  })
})
