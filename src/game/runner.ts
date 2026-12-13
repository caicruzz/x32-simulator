import type { Objective, ObjectiveContext, Stage } from './types'

export type RunnerEvent =
  | { type: 'objective-complete'; objective: Objective; index: number }
  | { type: 'stage-complete' }

export const DEFAULT_HINT_DELAY_MS = 20000
export const DEFAULT_HOLD_MS = 1000
/** How long the hint must have been showing before "Show me" is offered, so learners try first. */
export const DEFAULT_SHOW_ME_DELAY_MS = 30000

/**
 * Walks one stage's objectives in order. Pure and clock-driven: call tick() every
 * frame with the current time and context; it reports completions.
 */
export class StageRunner {
  index = 0
  done = false
  private holdStart: number | undefined
  private startedAt: number
  /** When the learner pressed Hint for the current objective, if they did. */
  private hintRequestedAt: number | undefined

  constructor(public stage: Stage, now: number) { this.startedAt = now }

  /** Put the console in the stage's starting state and set up the first objective. */
  start(state: ObjectiveContext['state'], profile: ObjectiveContext['profile']) {
    this.stage.init(state, profile)
    this.current?.setup?.(state, profile)
  }

  get current(): Objective | undefined { return this.stage.objectives[this.index] }

  /** Holding progress 0..1 for the current objective (for a progress ring). */
  holdProgress(now: number) {
    const o = this.current
    if (!o || this.holdStart === undefined) return 0
    return Math.min(1, (now - this.holdStart) / (o.holdMs ?? DEFAULT_HOLD_MS))
  }

  /** When the hint for the current objective appears: on request, or by itself after the stage's delay. */
  private hintAt() {
    const auto = this.startedAt + (this.stage.hintDelayMs ?? DEFAULT_HINT_DELAY_MS)
    return this.hintRequestedAt === undefined ? auto : Math.min(auto, this.hintRequestedAt)
  }
  hintVisible(now: number) { return now >= this.hintAt() }
  requestHint(now: number) { if (!this.hintVisible(now)) this.hintRequestedAt = now }
  /** "Show me" is offered only once the hint has been up for a while, so learners try the hint first. */
  showMeAvailable(now: number) { return now - this.hintAt() >= (this.stage.showMeDelayMs ?? DEFAULT_SHOW_ME_DELAY_MS) }

  tick(now: number, ctx: ObjectiveContext): RunnerEvent[] {
    const o = this.current
    if (this.done || !o) return []
    if (!o.check(ctx)) { this.holdStart = undefined; return [] }
    this.holdStart ??= now
    if (now - this.holdStart < (o.holdMs ?? DEFAULT_HOLD_MS)) return []
    const events: RunnerEvent[] = [{ type: 'objective-complete', objective: o, index: this.index }]
    this.index++
    this.holdStart = undefined
    this.startedAt = now
    this.hintRequestedAt = undefined
    if (this.index >= this.stage.objectives.length) { this.done = true; events.push({ type: 'stage-complete' }) }
    else this.current?.setup?.(ctx.state, ctx.profile)
    return events
  }
}
