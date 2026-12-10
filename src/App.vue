<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { Mixer } from './audio'
import { x32Compact } from './console/profile'
import { createConsoleState, type ChannelSource } from './console/state'
import X32Surface from './console/X32Surface.vue'

const profile = x32Compact
// Gains put each stem's peaks around −12 dBFS on the input meter (stems arrive at mic level).
const sources: ChannelSource[] = [
  { name: 'Vocal', color: '#2f6dff', stem: 'vocal', gain: 43 },
  { name: 'Guitar', color: '#f0a531', stem: 'guitar', gain: 35 },
  { name: 'Bass', color: '#a44df0', stem: 'bass', gain: 37 },
  { name: 'Drums', color: '#2fc65a', stem: 'drums', gain: 34 },
]
// Free play starts audible: every live channel sent to Main LR, faders and main fader below unity.
const state = createConsoleState(profile, sources, { fader: -5, mainLR: true, mainFader: -10 })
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

async function toggle() {
  if (playing.value) { stop(); return }
  busy.value = true; error.value = ''
  try {
    if (!mixer) {
      const live = sources.length
      mixer = new Mixer(live, { sourceTrimDb: profile.sourceTrimDb, faderFloorDb: profile.fader.min })
      await mixer.context.resume()
      await Promise.all(sources.map(async ({ stem }, i) => {
        const response = await fetch(`${import.meta.env.BASE_URL}audio/${stem}.wav`)
        if (!response.ok) throw Error('Audio download failed')
        mixer!.channels[i]!.buffer = await mixer!.context.decodeAudioData(await response.arrayBuffer())
      }))
      sync()
    }
    await mixer.start(() => { playing.value = false })
    playing.value = true
  } catch {
    mixer?.dispose(); mixer = undefined
    error.value = 'Audio could not start. Please try again.'
  } finally { busy.value = false }
}
function stop() { mixer?.stop(); playing.value = false }
onBeforeUnmount(() => mixer?.dispose())
</script>

<template>
  <main>
    <header><strong>▥ &nbsp; FIRST MIX</strong><span>01 / THE BASICS</span></header>
    <section class="intro">
      <div>
        <small>FOUR CHANNELS. ONE DESTINATION.</small>
        <h1>From the stage.<br><em>To the room.</em></h1>
        <p>Follow the sound into the mixer. Balance your channels.<br>Bring the mix to the front of house.</p>
      </div>
      <aside><small>TODAY’S SIGNAL PATH</small><p>Source → Gain → Channel fader<br>→ Main LR bus → Main fader → FOH</p></aside>
    </section>
    <div class="toolbar">
      <span>● &nbsp; Free play · {{ profile.name }} style console · Headphones or studio monitors recommended</span>
      <button @click="toggle" :disabled="busy">{{ busy ? 'Preparing audio…' : playing ? '■ Stop' : '▶ Start training' }}</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
  </main>
  <X32Surface :state="state" :profile="profile" :level="level" :output="output" />
  <main>
    <section class="tip">
      <p>96-second original practice song · Synthetic vocal melody, guitar, bass and drums · Start with low speaker volume.</p>
      <h3>→ Start with the signal.</h3>
      <p>Press SELECT on a channel, then use GAIN to set its input level and MAIN LR BUS to send it to the main speakers.<br>Each channel fader sets its part of the mix; the MAIN fader sets the level reaching the room.</p>
      <p>
        <a v-for="s in sources" :key="s.stem" class="stem-link" :href="`audio/${s.stem}.wav`" download :aria-label="`Download ${s.name} practice track`">↓ {{ s.name }} WAV</a>
      </p>
    </section>
    <footer>FIRST MIX / FOUNDATIONS <span>Audio stays in your browser</span></footer>
  </main>
</template>
