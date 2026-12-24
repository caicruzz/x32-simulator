import { describe, expect, it } from 'vitest'
import { StageRunner } from './runner'
import { SignalMonitor } from './signal'
import type { ObjectiveContext, Stage } from './types'
import { x32Compact } from '../console/profile'
import { createConsoleState } from '../console/state'

const ctx = (): ObjectiveContext => ({
  state: createConsoleState(x32Compact, [{ name: 'Vocal', color: '#00f', stem: 'vocal' }]),
  profile: x32Compact, signal: new SignalMonitor(), playing: true, answers: {},
})
const obj = (id: string, check: (c: ObjectiveContext) => boolean, extra = {}) =>
  ({ id, msg: id, highlight: () => [], check, ...extra })

describe('StageRunner', () => {
  it('requires the check to hold for holdMs before completing', () => {
    let ok = false
    const stage: Stage = { id: 's', msg: '', init: () => {}, objectives: [obj('a', () => ok, { holdMs: 1000 })] }
    const r = new StageRunner(stage, 0), c = ctx()
    expect(r.tick(0, c)).toEqual([])
    ok = true
    expect(r.tick(100, c)).toEqual([])
    expect(r.holdProgress(600)).toBeCloseTo(0.5)
    ok = false; r.tick(700, c)
    ok = true; r.tick(800, c)
    expect(r.tick(1700, c)).toEqual([])
    expect(r.tick(1800, c).map(e => e.type)).toEqual(['objective-complete', 'stage-complete'])
    expect(r.done).toBe(true)
  })

  it('runs objectives in order and calls setup on the next one', () => {
    const c = ctx()
    const stage: Stage = { id: 's', msg: '', init: () => {}, objectives: [
      obj('a', () => true, { holdMs: 0 }),
      obj('b', x => x.state.main.mute, { holdMs: 0, setup: (s: ObjectiveContext['state']) => { s.main.mute = true } }),
    ] }
    const r = new StageRunner(stage, 0)
    expect(r.tick(0, c)[0]).toMatchObject({ type: 'objective-complete', index: 0 })
    expect(c.state.main.mute).toBe(true)
    expect(r.current?.id).toBe('b')
    expect(r.tick(1, c).map(e => e.type)).toEqual(['objective-complete', 'stage-complete'])
  })

  it('shows hints after the delay or on request, and resets per objective', () => {
    const stage: Stage = { id: 's', msg: '', init: () => {}, hintDelayMs: 1000, objectives: [obj('a', () => false), obj('b', () => false)] }
    const r = new StageRunner(stage, 0)
    expect(r.hintVisible(500)).toBe(false)
    expect(r.hintVisible(1000)).toBe(true)
    const r2 = new StageRunner(stage, 0); r2.requestHint(1)
    expect(r2.hintVisible(1)).toBe(true)
  })

  it('offers Show me only after the hint has been up for showMeDelayMs', () => {
    const stage: Stage = { id: 's', msg: '', init: () => {}, hintDelayMs: 1000, showMeDelayMs: 500,
      objectives: [obj('a', () => true, { holdMs: 0 }), obj('b', () => false)] }
    // Asked for the hint early: Show me follows the request.
    const r = new StageRunner(stage, 0)
    expect(r.showMeAvailable(100)).toBe(false)
    r.requestHint(100)
    expect(r.showMeAvailable(599)).toBe(false)
    expect(r.showMeAvailable(600)).toBe(true)
    // Never asked: Show me follows the hint that appeared by itself.
    const r2 = new StageRunner(stage, 0)
    expect(r2.showMeAvailable(1499)).toBe(false)
    expect(r2.showMeAvailable(1500)).toBe(true)
    // Asking again once the hint is up doesn't push Show me back.
    r2.requestHint(1400)
    expect(r2.showMeAvailable(1500)).toBe(true)
    // The gate resets with each objective.
    r2.tick(2000, ctx())
    expect(r2.current?.id).toBe('b')
    expect(r2.showMeAvailable(2100)).toBe(false)
    expect(r2.showMeAvailable(3500)).toBe(true)
  })
})

describe('SignalMonitor', () => {
  it('reports the loudest recent peak and forgets old frames', () => {
    const m = new SignalMonitor(1000)
    m.push(0, [0.5], [0.1, 0.1])
    m.push(500, [0.1], [0.2, 0.1])
    expect(m.inputPeakDb(0)).toBeCloseTo(-6.02, 1)
    m.push(1600, [0.1], [0.1, 0.1])
    expect(m.inputPeakDb(0)).toBeCloseTo(-20)
    expect(m.outputPresent()).toBe(true)
  })
  it('detects clipping and warm-up', () => {
    const m = new SignalMonitor(2000)
    m.push(0, [1], [0])
    expect(m.inputClipped(0)).toBe(true)
    expect(m.warm(500)).toBe(false)
    m.push(600, [0.1], [0])
    expect(m.warm(500)).toBe(true)
  })
})
