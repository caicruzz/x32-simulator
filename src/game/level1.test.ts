import { describe, expect, it } from 'vitest'
import { x32Compact as profile } from '../console/profile'
import { createConsoleState } from '../console/state'
import { flowSteps } from './flow'
import { gainGood, level1, LEVEL1_SOURCES, postFaderDb } from './level1'
import { completeStage, completedStages, loadProgress, PROGRESS_KEY, resetLevel, restartStage, saveProgress } from './progress'
import { StageRunner } from './runner'
import { SignalMonitor } from './signal'
import type { ObjectiveContext } from './types'
import { i18n } from '../i18n'

const t = (key: string) => i18n.global.t(key)

const amp = (db: number) => 10 ** (db / 20)
function setup(inputsDb: number[], outputDb = -20) {
  const state = createConsoleState(profile, LEVEL1_SOURCES)
  const signal = new SignalMonitor()
  const gains = state.channels.map(c => c.gain)
  for (let t = 0; t <= 1500; t += 50) signal.push(t, inputsDb.map(amp), [amp(outputDb), amp(outputDb)], gains)
  const ctx: ObjectiveContext = { state, profile, signal, playing: true, answers: {} }
  return ctx
}

describe('level 1', () => {
  it('has unique objective ids and a message key for each', () => {
    const ids = level1.stages.flatMap(s => s.objectives.map(o => o.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const o of level1.stages.flatMap(s => s.objectives)) expect(o.msg).toBeTruthy()
  })

  it('gives every objective except quizzes numbered steps', () => {
    for (const o of level1.stages.flatMap(s => s.objectives)) {
      if (o.quiz) expect(o.steps, o.id).toBeUndefined()
      else expect(o.steps?.length, o.id).toBeGreaterThan(0)
    }
  })

  it('stage 1 starts silent: faders down, nothing sent, gain preset good', () => {
    const ctx = setup([-12, -12, -12, -12])
    new StageRunner(level1.stages[0]!, 0).start(ctx.state, profile)
    for (const [i, c] of ctx.state.channels.slice(0, 4).entries()) {
      expect(c.fader).toBe(profile.fader.min); expect(c.mainLR).toBe(false); expect(c.gain).toBe(LEVEL1_SOURCES[i]!.gain)
    }
    expect(ctx.state.main.fader).toBe(profile.fader.min)
  })

  it('judges gain by the target zone and clipping', () => {
    expect(gainGood(setup([-12]), 0)).toBe(true)
    expect(gainGood(setup([-30]), 0)).toBe(false)
    expect(gainGood(setup([0]), 0)).toBe(false)
  })

  it('judges gain on the loudest recent passage, so a quiet section does not fail it', () => {
    const ctx = setup([-12])
    const gains = ctx.state.channels.map(c => c.gain)
    for (let t = 1550; t <= 9000; t += 50) ctx.signal.push(t, [amp(-35)], [amp(-20), amp(-20)], gains)
    expect(ctx.signal.inputPeakDb(0)).toBeCloseTo(-35)
    expect(gainGood(ctx, 0)).toBe(true)
  })

  it('ignores peaks while the audio is still catching up with a gain change', () => {
    const ctx = setup([-12])
    const gains = ctx.state.channels.map(c => c.gain)
    gains[0]! -= 20
    // The meter still reads the old level for a moment after the knob moved.
    ctx.signal.push(1550, [amp(-12)], [amp(-20), amp(-20)], gains)
    ctx.state.channels[0]!.gain -= 20
    expect(ctx.signal.inputLevelDb(0, ctx.state.channels[0]!.gain)).toBeCloseTo(-32)
  })

  it('reflects a gain change at once, without waiting for the window to roll over', () => {
    const ctx = setup([-12])
    ctx.state.channels[0]!.gain -= 20
    expect(ctx.signal.inputLevelDb(0, ctx.state.channels[0]!.gain)).toBeCloseTo(-32)
    expect(gainGood(ctx, 0)).toBe(false)
  })

  it('post-fader level is silent unless the channel reaches the bus', () => {
    const ctx = setup([-12])
    const v = ctx.state.channels[0]!
    v.fader = -5; v.mainLR = false
    expect(postFaderDb(ctx, 0)).toBe(-Infinity)
    v.mainLR = true
    expect(postFaderDb(ctx, 0)).toBeCloseTo(-17)
  })

  it('walks the singer stage to completion with the right moves', () => {
    const ctx = setup([-12, -12, -12, -12])
    const stage = level1.stages[0]!
    const r = new StageRunner(stage, 0)
    r.start(ctx.state, profile)
    let t = 0
    const run = (ms: number) => { const events = []; for (const end = t + ms; t <= end; t += 50) events.push(...r.tick(t, ctx)); return events }
    run(3000); expect(r.current?.id).toBe('vocal-fader')
    ctx.state.channels[0]!.fader = 0; run(1200); expect(r.current?.id).toBe('vocal-send')
    ctx.state.channels[0]!.mainLR = true; run(1200); expect(r.current?.id).toBe('main-up')
    ctx.state.main.fader = -5
    expect(run(1200).some(e => e.type === 'stage-complete')).toBe(true)
  })

  it('fault stage breaks one thing at a time', () => {
    const ctx = setup([-12, -12, -12, -12])
    const r = new StageRunner(level1.stages.find(s => s.id === 'faults')!, 0)
    r.start(ctx.state, profile)
    expect(ctx.state.channels[1]!.mainLR).toBe(false)
    expect(ctx.state.channels[2]!.gain).toBe(LEVEL1_SOURCES[2]!.gain)
  })
})

describe('signal flow', () => {
  it('lights up to the first closed stage', () => {
    const state = createConsoleState(profile, LEVEL1_SOURCES, { fader: 0, mainLR: false, mainFader: -5 })
    const steps = flowSteps(state, profile, { playing: true, inputDb: [-12], inputClip: [false], outputDb: -Infinity }, 0, t, 'Vocal')
    expect(steps.map(s => s.status)).toEqual(['flowing', 'flowing', 'flowing', 'blocked', 'waiting', 'waiting'])
  })
  it('warns on clipping', () => {
    const state = createConsoleState(profile, LEVEL1_SOURCES, { fader: 0, mainLR: true, mainFader: -5 })
    const steps = flowSteps(state, profile, { playing: true, inputDb: [0], inputClip: [true], outputDb: -3 }, 0, t, 'Vocal')
    expect(steps[1]).toMatchObject({ detail: 'Clipping!', warn: true, status: 'flowing' })
    expect(steps.at(-1)!.status).toBe('flowing')
  })
})

describe('progress', () => {
  it('round-trips through storage and ignores bad data', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    expect(loadProgress(storage).levels).toEqual({})
    let p = completeStage(loadProgress(storage), 'level-1', 'singer')
    p = completeStage(p, 'level-1', 'singer')
    saveProgress(p, storage)
    expect(completedStages(loadProgress(storage), 'level-1')).toEqual(['singer'])
    store.set(PROGRESS_KEY, '{not json')
    expect(loadProgress(storage).levels).toEqual({})
  })

  it('replaying a stage unmarks it, and replaying a finished level clears it', () => {
    let p = completeStage(completeStage(loadProgress(undefined), 'level-1', 'singer'), 'level-1', 'gain')
    p = restartStage(p, 'level-1', 'singer')
    expect(completedStages(p, 'level-1')).toEqual(['gain'])
    expect(restartStage(p, 'level-1', 'singer')).toBe(p)
    p = resetLevel({ ...p, welcomed: true }, 'level-1')
    expect(completedStages(p, 'level-1')).toEqual([])
    expect(p.welcomed).toBe(true)
  })
})
