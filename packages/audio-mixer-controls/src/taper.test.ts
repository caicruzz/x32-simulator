import { describe, expect, it } from 'vitest'
import { breakpointTaper, linearTaper, quantize, consoleFaderTaper } from './taper'

describe('linearTaper', () => {
  const t = linearTaper(-60, 6)
  it('maps ends and clamps', () => {
    expect(t.toValue(0)).toBe(-60)
    expect(t.toValue(1)).toBe(6)
    expect(t.toValue(2)).toBe(6)
    expect(t.toPosition(-100)).toBe(0)
  })
  it('round-trips', () => {
    for (const v of [-60, -24, -12, 0, 6]) expect(t.toValue(t.toPosition(v))).toBeCloseTo(v)
  })
})

describe('consoleFaderTaper', () => {
  it('puts the scale marks at the four-segment law positions', () => {
    expect(consoleFaderTaper.toValue(1)).toBe(10)
    expect(consoleFaderTaper.toValue(0.75)).toBeCloseTo(0)
    expect(consoleFaderTaper.toValue(0.5)).toBeCloseTo(-10)
    expect(consoleFaderTaper.toValue(0.25)).toBeCloseTo(-30)
    expect(consoleFaderTaper.toValue(0.0625)).toBeCloseTo(-60)
    expect(consoleFaderTaper.toValue(0)).toBe(-90)
  })
  it('round-trips across every segment', () => {
    for (const v of [-90, -75, -60, -45, -30, -20, -10, -5, 0, 5, 10]) expect(consoleFaderTaper.toValue(consoleFaderTaper.toPosition(v))).toBeCloseTo(v)
  })
  it('gives the top half of travel to −10..+10 dB', () => {
    expect(consoleFaderTaper.toPosition(-10)).toBeCloseTo(0.5)
    expect(consoleFaderTaper.toPosition(0)).toBeCloseTo(0.75)
  })
})

describe('breakpointTaper validation', () => {
  it('rejects points that do not span 0..1 or do not rise', () => {
    expect(() => breakpointTaper([{ position: 0.1, value: 0 }, { position: 1, value: 1 }])).toThrow()
    expect(() => breakpointTaper([{ position: 0, value: 1 }, { position: 1, value: 0 }])).toThrow()
  })
})

describe('quantize', () => {
  it('rounds without floating-point noise', () => {
    expect(quantize(-12.34, 0.1)).toBe(-12.3)
    expect(quantize(0.1 + 0.2, 0.1)).toBe(0.3)
    expect(quantize(4.6, 1)).toBe(5)
  })
})
