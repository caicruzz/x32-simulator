<script setup lang="ts">
import { x32Compact } from '../console/profile'
import { createConsoleState, type ChannelSource } from '../console/state'
import X32Surface from '../console/X32Surface.vue'
import { useConsoleAudio } from '../useConsoleAudio'
import { LEVEL1_SOURCES } from '../game/level1'

const profile = x32Compact
const sources: ChannelSource[] = LEVEL1_SOURCES
// Free play starts audible: every live channel sent to Main LR, faders and main fader below unity.
const state = createConsoleState(profile, sources, { fader: -5, mainLR: true, mainFader: -10 })
const { playing, busy, error, level, output, toggle } = useConsoleAudio(state, profile, sources)
</script>

<template>
  <main>
    <section class="intro">
      <div>
        <small>FREE PLAY</small>
        <h1>Your console.<br><em>Your mix.</em></h1>
        <p>No objectives, no hints. Everything is routed to the main speakers. Experiment freely.</p>
      </div>
      <aside><small>THE SIGNAL PATH</small><p>Source → Gain → Channel fader<br>→ Main LR bus → Main fader → FOH</p></aside>
    </section>
    <div class="toolbar">
      <span>● &nbsp; Free play · {{ profile.name }} style console · Headphones or studio monitors recommended</span>
      <button @click="toggle" :disabled="busy">{{ busy ? 'Preparing audio…' : playing ? '■ Stop' : '▶ Play the band' }}</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
  </main>
  <X32Surface :state="state" :profile="profile" :level="level" :output="output" />
  <main>
    <section class="tip">
      <p>96-second original practice song, looping · Synthetic vocal melody, guitar, bass and drums · Start with low speaker volume.</p>
      <h3>→ Start with the signal.</h3>
      <p>Press SELECT on a channel, then use GAIN to set its input level and MAIN LR BUS to send it to the main speakers.<br>Each channel fader sets its part of the mix; the MAIN fader sets the level reaching the room.</p>
      <p>
        <a v-for="s in sources" :key="s.stem" class="stem-link" :href="`audio/${s.stem}.wav`" download :aria-label="`Download ${s.name} practice track`">↓ {{ s.name }} WAV</a>
      </p>
    </section>
  </main>
</template>
