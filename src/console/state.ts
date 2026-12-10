import { reactive } from 'vue'
import type { ConsoleProfile } from './profile'

export interface ChannelState {
  number: number
  name: string
  /** Scribble-strip colour. */
  color: string
  /** Stem file name in public/audio, or undefined for an empty channel. */
  stem?: string
  gain: number
  fader: number
  mainLR: boolean
  mute: boolean
}

export interface ConsoleState {
  channels: ChannelState[]
  main: { fader: number; mute: boolean }
  /** Selected channel index, or 'main'. Gain and Main LR edits apply to it. */
  selected: number | 'main'
}

export interface ChannelSource { name: string; color: string; stem: string; gain?: number }

/** Build a console with the given sources on the first channels and the rest of the layer empty. */
export function createConsoleState(
  profile: ConsoleProfile,
  sources: ChannelSource[],
  init: Partial<Pick<ChannelState, 'fader' | 'mainLR' | 'mute'>> & { mainFader?: number } = {},
): ConsoleState {
  const channels = Array.from({ length: profile.stripsPerLayer }, (_, i): ChannelState => {
    const source = sources[i]
    return {
      number: i + 1,
      name: source?.name ?? `Ch${String(i + 1).padStart(2, '0')}`,
      color: source?.color ?? '#3a3b3f',
      stem: source?.stem,
      gain: source?.gain ?? profile.gain.defaultValue,
      fader: init.fader ?? profile.fader.min,
      mainLR: init.mainLR ?? true,
      mute: init.mute ?? false,
    }
  })
  return reactive({ channels, main: { fader: init.mainFader ?? profile.fader.min, mute: false }, selected: 0 })
}

/** Channels that carry audio (have a stem). */
export const liveChannels = (state: ConsoleState) => state.channels.filter(c => c.stem)

/** True when a channel's signal can reach the main speakers, judging the console settings only. */
export function reachesMain(state: ConsoleState, profile: ConsoleProfile, index: number) {
  const c = state.channels[index]
  if (!c?.stem) return false
  const open = (db: number) => db > profile.fader.min
  return open(c.fader) && c.mainLR && !c.mute && open(state.main.fader) && !state.main.mute
}

export function selectedChannel(state: ConsoleState) {
  return state.selected === 'main' ? undefined : state.channels[state.selected]
}
