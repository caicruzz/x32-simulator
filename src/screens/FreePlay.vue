<script setup lang="ts">
import { x32Compact } from '../console/profile'
import { createConsoleState, type ChannelSource } from '../console/state'
import X32Surface from '../console/X32Surface.vue'
import { useConsoleAudio } from '../useConsoleAudio'
import { LEVEL1_SOURCES } from '../game/level1'
import { useGameText } from '../game/text'

const profile = x32Compact
const sources: ChannelSource[] = LEVEL1_SOURCES
// Free play starts audible: every live channel sent to Main LR, faders and main fader below unity.
const state = createConsoleState(profile, sources, { fader: -5, mainLR: true, mainFader: -10 })
const { playing, busy, error, level, output, toggle } = useConsoleAudio(state, profile, sources)
const { t, channelName } = useGameText()
</script>

<template>
  <main>
    <section class="intro">
      <div>
        <small>{{ t('home.freeKicker') }}</small>
        <h1>{{ t('freePlay.title1') }}<br><em>{{ t('freePlay.title2') }}</em></h1>
        <p>{{ t('freePlay.lead') }}</p>
      </div>
      <aside><small>{{ t('signalPath.labelFree') }}</small><p>{{ t('signalPath.steps') }}<br>{{ t('signalPath.steps2') }}</p></aside>
    </section>
    <div class="toolbar">
      <span>● &nbsp; {{ t('freePlay.toolbar', { console: profile.name }) }}</span>
      <button @click="toggle" :disabled="busy">{{ busy ? t('audio.preparing') : playing ? t('audio.stop') : t('audio.play') }}</button>
    </div>
    <p v-if="error" role="alert">{{ t(error) }}</p>
  </main>
  <X32Surface :state="state" :profile="profile" :level="level" :output="output" />
  <main>
    <section class="tip">
      <p>{{ t('freePlay.songNote') }}</p>
      <h3>{{ t('freePlay.tipTitle') }}</h3>
      <p>{{ t('freePlay.tip1') }}<br>{{ t('freePlay.tip2') }}</p>
      <p>
        <a v-for="s in sources" :key="s.stem" class="stem-link" :href="`audio/${s.stem}.mp3`" download :aria-label="t('freePlay.downloadLabel', { name: channelName(s) })">{{ t('freePlay.download', { name: channelName(s) }) }}</a>
      </p>
    </section>
  </main>
</template>
