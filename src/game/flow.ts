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
export function flowSteps(state: ConsoleState, profile: ConsoleProfile, s: SignalSnapshot, i: number): FlowStep[] {
  const c = state.channels[i]!
  const inDb = s.inputDb[i] ?? -Infinity
  const [lo, hi] = profile.targetZone
  const fmt = (db: number) => (db <= profile.fader.min ? '−∞' : `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(Math.round(db))} dB`)
  const gainDetail = s.inputClip[i] ? 'Clipping!' : inDb < PRESENT_DB ? 'No signal' : inDb < lo ? 'Too low' : inDb > hi ? 'Hot' : 'Good level'
  const steps: [string, string, string, boolean, boolean?][] = [
    ['stage', c.name, s.playing ? 'Playing' : 'Stopped', s.playing],
    ['gain', 'Gain', gainDetail, inDb > PRESENT_DB, s.inputClip[i] || (inDb > PRESENT_DB && (inDb < lo || inDb > hi))],
    ['fader', 'Fader', c.mute ? 'Muted' : fmt(c.fader), c.fader > profile.fader.min && !c.mute],
    ['mainLR', 'Main LR bus', c.mainLR ? 'Sent' : 'Not sent', c.mainLR],
    ['main', 'Main fader', state.main.mute ? 'Muted' : fmt(state.main.fader), state.main.fader > profile.fader.min && !state.main.mute],
    ['foh', 'FOH speakers', s.outputDb > PRESENT_DB ? 'Sound in the room' : 'Silent', s.outputDb > PRESENT_DB],
  ]
  let open = true
  return steps.map(([id, label, detail, ok, warn]) => {
    const status: FlowStatus = !open ? 'waiting' : ok ? 'flowing' : 'blocked'
    if (!ok) open = false
    return { id, label, detail, status, warn: !!warn && status === 'flowing' }
  })
}
