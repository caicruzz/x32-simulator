import type { ConsoleProfile } from '../console/profile'
import type { ConsoleState } from '../console/state'
import type { SignalMonitor } from './signal'

export interface ObjectiveContext {
  state: ConsoleState
  profile: ConsoleProfile
  signal: SignalMonitor
  playing: boolean
  /** Quiz answers by objective id. */
  answers: Record<string, string>
}

export interface ShowMeTools {
  /** Smoothly move a value, e.g. a fader, so the learner sees the control travel. */
  animate(get: () => number, set: (v: number) => void, target: number, ms?: number): Promise<void>
  wait(ms: number): Promise<void>
}

export interface Quiz { question: string; options: { id: string; text: string }[]; answer: string; explain: string }

export interface Objective {
  id: string
  /** The instruction, one sentence. */
  title: string
  /** One sentence of why. */
  why: string
  /** Shown when the objective completes: what just happened. */
  learned: string
  /** Shown after a delay without progress, or on request. */
  hint: string
  /** Control ids to glow while the hint is showing. */
  highlight: (ctx: ObjectiveContext) => string[]
  check: (ctx: ObjectiveContext) => boolean
  /** How long the check must hold continuously, so sweeping a control through the target doesn't count. */
  holdMs?: number
  /** Changes made to the console when this objective starts (e.g. a fault to find). */
  setup?: (state: ConsoleState, profile: ConsoleProfile) => void
  showMe?: (ctx: ObjectiveContext, tools: ShowMeTools) => Promise<void> | void
  quiz?: Quiz
}

export interface Stage {
  id: string
  title: string
  /** One or two sentences shown before the first objective. */
  intro: string
  /** Puts the console in this stage's starting state. */
  init: (state: ConsoleState, profile: ConsoleProfile) => void
  objectives: Objective[]
  /** Delay before hints appear by themselves. */
  hintDelayMs?: number
}

export interface Level {
  id: string
  number: number
  title: string
  summary: string
  stages: Stage[]
  /** Terms recapped at the end of the level. */
  terms: { term: string; meaning: string }[]
}
