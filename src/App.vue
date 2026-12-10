<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { Mixer } from './audio'
import { ConsoleFader, ConsoleKnob, LevelMeter, SkinProvider, formatDb } from './controls'

const names = ['Vocal', 'Guitar', 'Bass', 'Drums'], colors = ['#8acbbb', '#e5ba83', '#b9a6db', '#8cb8dc']
const gains = ref([0, 0, 0, 0]), faders = ref([-12, -12, -12, -12]), master = ref(-12), playing = ref(false)
const busy = ref(false), error = ref('')
let mixer: Mixer | undefined

const faderDb = formatDb(-60)
const gainDb = (v: number) => (v === 0 ? '0 dB' : formatDb(-Infinity)(v))

// Meters pull levels straight from the audio graph each frame, outside Vue reactivity.
const inputLevel = (i: number) => () => (mixer ? mixer.peak(mixer.channels[i]!.meter) : 0)
const outputLevel = (i: number) => () => (mixer ? mixer.peak(mixer.output[i]!) : 0)

function sync() {
  if (!mixer) return
  gains.value.forEach((v, i) => mixer!.setGain(i, v))
  faders.value.forEach((v, i) => mixer!.setFader(i, v))
  mixer.setMaster(master.value)
}
watch([gains, faders, master], sync, { deep: true })

async function toggle() {
  if (playing.value) { stop(); return }
  busy.value = true; error.value = ''
  try {
    if (!mixer) {
      mixer = new Mixer()
      await mixer.context.resume()
      await Promise.all(['vocal', 'guitar', 'bass', 'drums'].map(async (name, i) => {
        const response = await fetch(`${import.meta.env.BASE_URL}audio/${name}.wav`)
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
  <SkinProvider>
    <main>
      <header><strong>▥ &nbsp; FIRST MIX</strong><span>01 / THE BASICS</span></header>
      <section class="intro">
        <div>
          <small>FOUR CHANNELS. ONE DESTINATION.</small>
          <h1>From the stage.<br><em>To the room.</em></h1>
          <p>Follow the sound into the mixer. Balance your channels.<br>Bring the mix to the front of house.</p>
        </div>
        <aside><small>TODAY’S SIGNAL PATH</small><p>Source → Gain → Channel fader<br>→ Main L/R → Master → FOH</p></aside>
      </section>
      <section class="console">
        <div class="toolbar">
          <span>● &nbsp; Your first mix</span>
          <button @click="toggle" :disabled="busy">{{ busy ? 'Preparing audio…' : playing ? '■ Stop' : '▶ Start training' }}</button>
        </div>
        <div class="strips">
          <article v-for="(name, i) in names" :key="name" :style="{ '--accent': colors[i] }">
            <small>0{{ i + 1 }} / INPUT</small>
            <h2>{{ name }}</h2>
            <div class="gain">
              <span class="gain-label">INPUT GAIN <b>{{ gainDb(gains[i]!) }}</b></span>
              <div class="gain-row">
                <ConsoleKnob v-model="gains[i]!" :label="`${name} gain`" :control-id="`ch${i + 1}.gain`" :min="-24" :max="24" :default-value="0" :step="1" :resolution="1" :size="52" :format="gainDb" />
                <p>Level entering the channel</p>
              </div>
            </div>
            <div class="track">
              <ConsoleFader v-model="faders[i]!" :label="`${name} fader`" :control-id="`ch${i + 1}.fader`" :min="-60" :max="6" :default-value="0" :step="1" :resolution="1" :format="faderDb" />
              <LevelMeter :source="inputLevel(i)" :label="`${name} input level`" :control-id="`ch${i + 1}.meter`" />
            </div>
            <h3>{{ faderDb(faders[i]!) }}</h3>
            <small>CHANNEL FADER</small>
            <div class="route">→ MAIN L/R <a :href="`audio/${name.toLowerCase()}.wav`" download :aria-label="`Download ${name} practice track`">↓ WAV</a></div>
          </article>
          <article class="master" style="--accent:#e4e5e8">
            <small>STEREO OUT</small>
            <h2>Main L/R</h2>
            <div class="gain"><span class="gain-label">FRONT OF HOUSE</span><p>All four channels combine here.<br>Control the level for the room.</p></div>
            <div class="track">
              <ConsoleFader v-model="master" label="Master fader" control-id="main.fader" :min="-60" :max="6" :default-value="0" :step="1" :resolution="1" :format="faderDb" />
              <LevelMeter v-for="side in [0, 1]" :key="side" :source="outputLevel(side)" :label="side ? 'Right output' : 'Left output'" :control-id="side ? 'main.meterR' : 'main.meterL'" />
            </div>
            <h3>{{ faderDb(master) }}</h3>
            <small>MASTER FADER</small>
            <div class="route">→ FOH SPEAKERS</div>
          </article>
        </div>
      </section>
      <p v-if="error" role="alert">{{ error }}</p>
      <section class="tip">
        <p>96-second original practice song · Synthetic vocal melody, guitar, bass and drums · Start with low speaker volume.</p>
        <h3>→ Start with the signal.</h3>
        <p>Gain sets the input level. Each channel fader controls its contribution to the mix.<br>The master fader controls the combined sound reaching your speakers.</p>
      </section>
      <footer>FIRST MIX / FOUNDATIONS <span>Audio stays in your browser</span></footer>
    </main>
  </SkinProvider>
</template>
