import type { ConsoleProfile } from '../console/profile'
import type { ConsoleState } from '../console/state'

/** Measured levels, sampled a few times a second for display. */
export interface SignalSnapshot { playing: boolean; inputDb: number[]; inputClip: boolean[]; outputDb: number }

export type FlowStatus = 'flowing' | 'blocked' | 'waiting'
export interface FlowStep { id: string; label: string; detail: string; status: FlowStatus; warn?: boolean }

const PRESENT_DB = -60

/**
 * The signal path for one channel, stage to speakers. Steps light up as far as the
 * signal actually gets; the first closed stage is 'blocked' and everything after it waits.
 */
export function flowSteps(
  state: ConsoleState, profile: ConsoleProfile, s: SignalSnapshot, i: number,
  /** Translator for labels; `name` is the channel's display name. */
  t: (key: string) => string, name: string,
): FlowStep[] {
  const c = state.channels[i]!
  const inDb = s.inputDb[i] ?? -Infinity
  const [lo, hi] = profile.targetZone
  const fmt = (db: number) => (db <= profile.fader.min ? '−∞' : `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(Math.round(db))} dB`)
  const gainDetail = t(s.inputClip[i] ? 'flow.clipping' : inDb < PRESENT_DB ? 'flow.noSignal' : inDb < lo ? 'flow.tooLow' : inDb > hi ? 'flow.hot' : 'flow.good')
  const steps: [string, string, string, boolean, boolean?][] = [
    ['stage', name, t(s.playing ? 'flow.playing' : 'flow.stopped'), s.playing],
    ['gain', t('flow.gain'), gainDetail, inDb > PRESENT_DB, s.inputClip[i] || (inDb > PRESENT_DB && (inDb < lo || inDb > hi))],
    ['fader', t('flow.fader'), c.mute ? t('flow.muted') : fmt(c.fader), c.fader > profile.fader.min && !c.mute],
    ['mainLR', t('flow.mainLR'), t(c.mainLR ? 'flow.sent' : 'flow.notSent'), c.mainLR],
    ['main', t('flow.main'), state.main.mute ? t('flow.muted') : fmt(state.main.fader), state.main.fader > profile.fader.min && !state.main.mute],
    ['foh', t('flow.foh'), t(s.outputDb > PRESENT_DB ? 'flow.sound' : 'flow.silent'), s.outputDb > PRESENT_DB],
  ]
  let open = true
  return steps.map(([id, label, detail, ok, warn]) => {
    const status: FlowStatus = !open ? 'waiting' : ok ? 'flowing' : 'blocked'
    if (!ok) open = false
    return { id, label, detail, status, warn: !!warn && status === 'flowing' }
  })
}
