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

/** Text lives in the objective's messages: `question`, `options.<id>` and `explain`. */
export interface Quiz { options: string[]; answer: string }

/** Values for an objective repeated per channel: its number and source (stem) id. */
export interface ChannelVars { n: number; source: string }

/**
 * One action within an objective. Its text is `steps.<id>` in the objective's messages, with printed
 * console labels in double brackets, e.g. `Press [[SELECT]] on channel 1`.
 */
export interface Step {
  id: string
  /** Whether this action is done now. Without it, the step counts as done only when the objective is. */
  done?: (ctx: ObjectiveContext) => boolean
  /** Control id the on-console callout points at. Defaults to the objective's first highlighted control. */
  target?: (ctx: ObjectiveContext) => string | undefined
}

export interface Objective {
  id: string
  /**
   * Message key holding the objective's text: `title` (the instruction, one sentence), `why`
   * (one sentence), `learned` (shown on completion) and `hint` (shown after a delay or on request).
   */
  msg: string
  /** Placeholder values when the text is shared between channels. */
  vars?: ChannelVars
  /** Control ids to glow while the hint is showing. */
  highlight: (ctx: ObjectiveContext) => string[]
  check: (ctx: ObjectiveContext) => boolean
  /** How long the check must hold continuously, so sweeping a control through the target doesn't count. */
  holdMs?: number
  /** Changes made to the console when this objective starts (e.g. a fault to find). */
  setup?: (state: ConsoleState, profile: ConsoleProfile) => void
  showMe?: (ctx: ObjectiveContext, tools: ShowMeTools) => Promise<void> | void
  quiz?: Quiz
  /** The actions the learner takes, in order, shown as a numbered list. Quizzes have none. */
  steps?: Step[]
}

export interface Stage {
  id: string
  /** Message key holding `title` and `intro` (one or two sentences shown before the first objective). */
  msg: string
  /** Puts the console in this stage's starting state. */
  init: (state: ConsoleState, profile: ConsoleProfile) => void
  objectives: Objective[]
  /** Delay before hints appear by themselves. */
  hintDelayMs?: number
  /** How long the hint must have been showing before "Show me" appears. */
  showMeDelayMs?: number
}

export interface Level {
  id: string
  number: number
  /** Message key holding `title`, `summary` and `terms.<id>.{term,meaning}`. */
  msg: string
  stages: Stage[]
  /** Ids of the terms recapped at the end of the level, in order. */
  terms: string[]
}
