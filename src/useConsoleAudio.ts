import { onBeforeUnmount, ref, watch } from 'vue'
import { Mixer } from './audio'
import type { ConsoleProfile } from './console/profile'
import type { ChannelSource, ConsoleState } from './console/state'

/**
 * Connects a console state to a real Web Audio mixer: loads the stems, keeps every
 * control in sync with the audio graph and exposes meter sources. Shared by free play
 * and the levels. Audio can only start from a user gesture, so call start() from a click.
 */
export function useConsoleAudio(state: ConsoleState, profile: ConsoleProfile, sources: ChannelSource[],
  { loop = true, loopRegion }: { loop?: boolean; /** Loop only this part of the song, [start, end] seconds. */ loopRegion?: readonly [number, number] } = {},
) {
  /** `error` holds a message key, so the screen shows it in the current language. */
  const playing = ref(false), busy = ref(false), error = ref('')
  let mixer: Mixer | undefined

  // Meters pull levels straight from the audio graph each frame, outside Vue reactivity.
  const level = (i: number) => (mixer && mixer.channels[i] ? mixer.peak(mixer.channels[i]!.meter) : 0)
  const output = (side: number) => (mixer ? mixer.peak(mixer.output[side]!) : 0)

  function sync() {
    if (!mixer) return
    mixer.channels.forEach((_, i) => {
      const c = state.channels[i]!
      mixer!.setGain(i, c.gain); mixer!.setFader(i, c.fader); mixer!.setMute(i, c.mute); mixer!.setMainAssign(i, c.mainLR)
    })
    mixer.setMaster(state.main.fader); mixer.setMainMute(state.main.mute)
  }
  watch(state, sync, { deep: true })

  async function start() {
    if (playing.value || busy.value) return
    busy.value = true; error.value = ''
    try {
      if (!mixer) {
        mixer = new Mixer(sources.length, { sourceTrimDb: profile.sourceTrimDb, faderFloorDb: profile.fader.min })
        await mixer.context.resume()
        await Promise.all(sources.map(async ({ stem }, i) => {
          const response = await fetch(`${import.meta.env.BASE_URL}audio/${stem}.mp3`)
          if (!response.ok) throw Error('Audio download failed')
          mixer!.channels[i]!.buffer = await mixer!.context.decodeAudioData(await response.arrayBuffer())
        }))
        sync()
      }
      await mixer.start(() => { playing.value = false }, { loop, loopRegion, offset: loopRegion?.[0] ?? 0 })
      playing.value = true
    } catch {
      mixer?.dispose(); mixer = undefined
      error.value = 'audio.error'
    } finally { busy.value = false }
  }
  function stop() { mixer?.stop(); playing.value = false }
  const toggle = () => (playing.value ? stop() : start())
  const chime = () => mixer?.chime()
  onBeforeUnmount(() => { mixer?.dispose(); mixer = undefined })

  return { playing, busy, error, level, output, start, stop, toggle, chime }
}
